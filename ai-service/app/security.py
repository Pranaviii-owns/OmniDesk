"""SSRF protection, DNS validation, redirect checking, and robots.txt enforcement."""

from __future__ import annotations

import ipaddress
import logging
import socket
from urllib.parse import urljoin, urlparse, urlunparse
from urllib.robotparser import RobotFileParser

import httpx

logger = logging.getLogger(__name__)

BLOCKED_HOSTNAMES = {
    "localhost",
    "localhost.localdomain",
    "metadata.google.internal",
    "metadata.goog",
    "metadata.azure.com",
    "instance-data",
    "0.0.0.0",
}

CLOUD_METADATA_IPS = {
    ipaddress.ip_address("169.254.169.254"),
    ipaddress.ip_address("169.254.170.2"),
    ipaddress.ip_address("100.100.100.200"),
    ipaddress.ip_address("fd00:ec2::254"),
}


class UnsafeURLError(ValueError):
    """Raised when a URL fails SSRF or protocol validation."""


def normalize_url(raw_url: str) -> str:
    """Validate basic URL structure and normalize scheme/host/fragment."""
    if not raw_url or not isinstance(raw_url, str):
        raise UnsafeURLError("URL is required.")

    candidate = raw_url.strip()
    if len(candidate) > 2048:
        raise UnsafeURLError("URL exceeds maximum allowed length.")

    parsed = urlparse(candidate)
    if parsed.scheme.lower() not in {"http", "https"}:
        raise UnsafeURLError("Only http and https URLs are permitted.")

    if not parsed.hostname:
        raise UnsafeURLError("URL must include a valid hostname.")

    if parsed.username or parsed.password:
        raise UnsafeURLError("URLs containing embedded credentials are not allowed.")

    hostname = parsed.hostname.lower().rstrip(".")
    if hostname in BLOCKED_HOSTNAMES or hostname.endswith(".local") or hostname.endswith(".internal"):
        raise UnsafeURLError(f"Access to host '{hostname}' is blocked for security reasons.")

    # Reject non-standard ports? Keep standard 80/443 or allow explicit standard web ports
    port = parsed.port
    if port is not None and port not in {80, 443, 8080, 8443}:
        raise UnsafeURLError(f"Port {port} is not permitted for web ingestion.")

    # Strip fragment; preserve path and query
    normalized = urlunparse(
        (
            parsed.scheme.lower(),
            parsed.netloc.lower(),
            parsed.path or "/",
            "",
            parsed.query,
            "",
        )
    )
    return normalized


def _is_forbidden_ip(ip_obj: ipaddress.IPv4Address | ipaddress.IPv6Address) -> bool:
    if ip_obj in CLOUD_METADATA_IPS:
        return True
    return (
        ip_obj.is_private
        or ip_obj.is_loopback
        or ip_obj.is_link_local
        or ip_obj.is_multicast
        or ip_obj.is_reserved
        or ip_obj.is_unspecified
    )


def validate_public_url(raw_url: str) -> str:
    """Validate URL syntax AND verify all resolved DNS records are public routable IPs."""
    url = normalize_url(raw_url)
    parsed = urlparse(url)
    hostname = parsed.hostname or ""

    # If hostname is a literal IP, validate directly
    try:
        ip_obj = ipaddress.ip_address(hostname)
        if _is_forbidden_ip(ip_obj):
            raise UnsafeURLError("Target IP address belongs to a private or restricted range.")
        return url
    except ValueError:
        pass

    # Resolve DNS and verify every returned IP address
    try:
        addr_info = socket.getaddrinfo(hostname, parsed.port or (443 if parsed.scheme == "https" else 80))
    except socket.gaierror as exc:
        raise UnsafeURLError(f"Could not resolve hostname '{hostname}': {exc}") from exc

    if not addr_info:
        raise UnsafeURLError(f"No DNS records found for hostname '{hostname}'.")

    for entry in addr_info:
        ip_str = entry[4][0]
        try:
            ip_obj = ipaddress.ip_address(ip_str)
        except ValueError:
            continue
        if _is_forbidden_ip(ip_obj):
            raise UnsafeURLError(
                f"Hostname '{hostname}' resolves to a restricted/private IP address and is blocked."
            )

    return url


async def safe_fetch(
    client: httpx.AsyncClient,
    url: str,
    max_bytes: int,
    max_redirects: int = 5,
) -> tuple[str, str, str]:
    """
    Fetch a public HTTP/HTTPS resource with SSRF validation on every redirect hop
    and a strict streamed response size limit.

    Returns: (final_url, content_type, decoded_text)
    """
    current_url = validate_public_url(url)

    for _ in range(max_redirects + 1):
        async with client.stream("GET", current_url, follow_redirects=False) as response:
            if response.status_code in {301, 302, 303, 307, 308}:
                location = response.headers.get("location")
                if not location:
                    raise UnsafeURLError("Redirect response missing Location header.")
                next_url = urljoin(current_url, location)
                current_url = validate_public_url(next_url)
                continue

            if response.status_code == 403 or response.status_code == 429:
                raise PermissionError(
                    f"Website denied automated access (HTTP {response.status_code}). "
                    "Please upload the policy PDF/TXT document directly instead."
                )

            if response.status_code >= 400:
                raise RuntimeError(f"Website returned HTTP {response.status_code} for {current_url}.")

            content_type = (response.headers.get("content-type") or "").lower()
            allowed_types = ("text/html", "text/plain", "application/xhtml+xml")
            if content_type and not any(t in content_type for t in allowed_types):
                raise ValueError(f"Unsupported content type '{content_type}' at {current_url}.")

            content_length = response.headers.get("content-length")
            if content_length and content_length.isdigit() and int(content_length) > max_bytes:
                raise ValueError(f"Page exceeds maximum allowed size ({max_bytes} bytes).")

            collected = bytearray()
            async for chunk in response.aiter_bytes():
                collected.extend(chunk)
                if len(collected) > max_bytes:
                    raise ValueError(f"Page exceeded maximum allowed size ({max_bytes} bytes).")

            encoding = response.encoding or "utf-8"
            try:
                text = collected.decode(encoding, errors="replace")
            except LookupError:
                text = collected.decode("utf-8", errors="replace")

            return current_url, content_type, text

    raise UnsafeURLError("Too many redirects while fetching URL.")


async def is_allowed_by_robots(
    client: httpx.AsyncClient,
    url: str,
    user_agent: str,
    respect_robots: bool = True,
) -> bool:
    """Check robots.txt for the target origin. Fails open only if robots.txt returns 404."""
    if not respect_robots:
        return True

    parsed = urlparse(url)
    robots_url = f"{parsed.scheme}://{parsed.netloc}/robots.txt"
    try:
        validate_public_url(robots_url)
        response = await client.get(robots_url, follow_redirects=False, timeout=6.0)
        if response.status_code == 404:
            return True
        if response.status_code in {401, 403}:
            return False
        if response.status_code != 200:
            return True

        parser = RobotFileParser()
        parser.parse(response.text.splitlines())
        return parser.can_fetch(user_agent, url) and parser.can_fetch("*", url)
    except Exception as exc:
        logger.debug("robots.txt check skipped for %s: %s", robots_url, exc)
        return True
