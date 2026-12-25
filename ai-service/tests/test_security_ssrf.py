import pytest

from app.security import UnsafeURLError, normalize_url, validate_public_url


@pytest.mark.parametrize(
    "bad_url",
    [
        "file:///etc/passwd",
        "ftp://example.com/policy.txt",
        "http://localhost:8000/health",
        "http://127.0.0.1/admin",
        "http://169.254.169.254/latest/meta-data/",
        "http://10.0.0.5/internal",
        "http://192.168.1.1/",
        "http://172.16.0.1/",
        "http://metadata.google.internal/computeMetadata/v1/",
        "https://user:pass@example.com/secret",
        "http://example.com:22/",
    ],
)
def test_ssrf_blocks_dangerous_urls(bad_url):
    with pytest.raises(UnsafeURLError):
        validate_public_url(bad_url)


def test_normalize_url_strips_fragment():
    assert normalize_url("HTTPS://Example.COM/Policy#returns") == "https://example.com/Policy"
