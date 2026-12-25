"""Safe, robots.txt-respecting, depth/page/size-limited policy page crawler."""

from __future__ import annotations

import logging
import re
from collections import deque
from dataclasses import dataclass
from typing import List, Set, Tuple
from urllib.parse import urldefrag, urljoin, urlparse

import httpx
from bs4 import BeautifulSoup

from app.config import Settings
from app.security import UnsafeURLError, is_allowed_by_robots, normalize_url, safe_fetch, validate_public_url
from app.services.document_parser import clean_text, compute_content_hash

logger = logging.getLogger(__name__)

POLICY_KEYWORDS = (
    "policy",
    "policies",
    "return",
    "refund",
    "cancel",
    "cancellation",
    "shipping",
    "delivery",
    "warranty",
    "exchange",
    "terms",
    "condition",
    "privacy",
    "faq",
    "help",
    "support",
    "customer",
    "pricing",
    "billing",
    "payment",
    "charge",
    "fee",
    "replacement",
    "sla",
    "security",
)

SKIP_EXTENSIONS = (
    ".jpg", ".jpeg", ".png", ".gif", ".svg", ".webp", ".ico",
    ".mp4", ".mp3", ".wav", ".avi", ".mov",
    ".zip", ".tar", ".gz", ".rar", ".exe", ".dmg",
    ".css", ".js", ".json", ".xml", ".woff", ".woff2", ".ttf",
)


@dataclass
class CrawledPage:
    url: str
    title: str
    text: str
    content_hash: str


def _same_domain(root_host: str, candidate_host: str) -> bool:
    r = root_host.lower().lstrip("www.")
    c = candidate_host.lower().lstrip("www.")
    return c == r or c.endswith("." + r)


def _policy_score(url: str, anchor_text: str) -> int:
    combined = f"{url.lower()} {anchor_text.lower()}"
    score = 0
    for kw in POLICY_KEYWORDS:
        if kw in combined:
            score += 2 if kw in url.lower() else 1
    return score


def _extract_html_text_and_links(html: str, base_url: str, root_host: str) -> Tuple[str, str, List[Tuple[int, str]]]:
    soup = BeautifulSoup(html, "lxml")
    title = clean_text(soup.title.string) if soup.title and soup.title.string else ""

    # Remove non-content elements
    for tag in soup(["script", "style", "noscript", "svg", "iframe", "form"]):
        tag.decompose()

    # Collect prioritized policy links before stripping nav/footer (since policies are often in footer!)
    candidates: List[Tuple[int, str]] = []
    seen_hrefs: Set[str] = set()
    for a in soup.find_all("a", href=True):
        href = a["href"].strip()
        if not href or href.startswith(("#", "mailto:", "tel:", "javascript:")):
            continue
        absolute, _ = urldefrag(urljoin(base_url, href))
        parsed = urlparse(absolute)
        if parsed.scheme.lower() not in {"http", "https"} or not parsed.hostname:
            continue
        if not _same_domain(root_host, parsed.hostname):
            continue
        path_lower = parsed.path.lower()
        if any(path_lower.endswith(ext) for ext in SKIP_EXTENSIONS):
            continue
        if absolute in seen_hrefs:
            continue
        seen_hrefs.add(absolute)
        anchor_text = a.get_text(" ", strip=True)
        score = _policy_score(absolute, anchor_text)
        if score > 0:
            candidates.append((score, absolute))

    # Prefer main content container when available
    main_container = soup.find("main") or soup.find("article") or soup.find(attrs={"role": "main"}) or soup.body or soup
    text_source = main_container.get_text("\n", strip=True)
    text = clean_text(text_source)

    # Deduplicate repetitive whitespace or tiny fragments
    text = re.sub(r"(\n.{1,3}){4,}", "\n", text)
    candidates.sort(key=lambda item: item[0], reverse=True)
    return title, text, candidates


async def crawl_policy_pages(
    start_url: str,
    settings: Settings,
    max_pages: int | None = None,
    max_depth: int | None = None,
) -> tuple[List[CrawledPage], int, List[str]]:
    """
    Crawl the seed URL and prioritized same-domain policy/FAQ/support pages.
    Returns: (pages, duplicates_skipped, warnings)
    """
    limit_pages = min(max_pages or settings.max_crawl_pages, 25)
    limit_depth = min(max_depth if max_depth is not None else settings.max_crawl_depth, 3)

    normalized_start = validate_public_url(start_url)
    root_host = urlparse(normalized_start).hostname or ""

    pages: List[CrawledPage] = []
    warnings: List[str] = []
    visited: Set[str] = set()
    content_hashes: Set[str] = set()
    duplicates_skipped = 0

    queue: deque[Tuple[str, int]] = deque([(normalized_start, 0)])
    headers = {
        "User-Agent": settings.crawler_user_agent,
        "Accept": "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
    }
    timeout = httpx.Timeout(settings.request_timeout_seconds, connect=8.0)

    async with httpx.AsyncClient(headers=headers, timeout=timeout) as client:
        while queue and len(pages) < limit_pages:
            current_url, depth = queue.popleft()
            try:
                norm_url = normalize_url(current_url)
            except UnsafeURLError:
                continue
            if norm_url in visited:
                continue
            visited.add(norm_url)

            allowed = await is_allowed_by_robots(
                client, norm_url, settings.crawler_user_agent, settings.respect_robots_txt
            )
            if not allowed:
                warnings.append(f"Skipped '{norm_url}' because robots.txt disallows automated access.")
                continue

            try:
                final_url, content_type, body = await safe_fetch(
                    client,
                    norm_url,
                    max_bytes=settings.max_page_size_bytes,
                    max_redirects=settings.max_redirects,
                )
            except PermissionError as exc:
                warnings.append(str(exc))
                if depth == 0:
                    raise
                continue
            except UnsafeURLError as exc:
                warnings.append(str(exc))
                if depth == 0:
                    raise
                continue
            except Exception as exc:
                logger.warning("Failed fetching %s: %s", norm_url, exc)
                warnings.append(f"Could not fetch '{norm_url}': {exc}")
                if depth == 0:
                    raise
                continue

            visited.add(final_url)

            if "text/plain" in content_type:
                title = urlparse(final_url).path.rsplit("/", 1)[-1] or final_url
                text = clean_text(body)
                links: List[Tuple[int, str]] = []
            else:
                title, text, links = _extract_html_text_and_links(body, final_url, root_host)

            if len(text) < 80:
                if depth == 0:
                    warnings.append(
                        f"'{final_url}' contained very little readable text (it may require JavaScript rendering)."
                    )
                continue

            c_hash = compute_content_hash(text)
            if c_hash in content_hashes:
                duplicates_skipped += 1
                continue
            content_hashes.add(c_hash)

            pages.append(
                CrawledPage(
                    url=final_url,
                    title=title or final_url,
                    text=text,
                    content_hash=c_hash,
                )
            )

            if depth < limit_depth:
                # Queue top prioritized policy links
                for _score, link_url in links[: max(6, limit_pages)]:
                    if link_url not in visited:
                        queue.append((link_url, depth + 1))

    if not pages:
        raise ValueError(
            "No readable policy content could be extracted from this website. "
            "It may block automated access or require JavaScript rendering. "
            "Try providing a direct policy/FAQ URL or uploading a PDF/TXT document."
        )

    return pages, duplicates_skipped, warnings
