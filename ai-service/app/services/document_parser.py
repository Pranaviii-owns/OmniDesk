"""Document parsing, cleaning, normalization, deduplication hashing, and error detection."""

from __future__ import annotations

import hashlib
import io
import re
from dataclasses import dataclass
from typing import List, Optional

from pypdf import PdfReader
from pypdf.errors import PdfReadError


class DocumentParseError(ValueError):
    """Raised for unsupported, corrupted, empty, or password-protected documents."""


@dataclass
class ExtractedSection:
    text: str
    page_number: Optional[int] = None
    title: Optional[str] = None


def clean_text(raw: str) -> str:
    """Normalize whitespace, remove control characters, and collapse noisy lines."""
    if not raw:
        return ""
    # Replace null bytes and non-printable control characters (keep newline & tab)
    cleaned = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", " ", raw)
    # Normalize line endings
    cleaned = cleaned.replace("\r\n", "\n").replace("\r", "\n")
    # Collapse horizontal whitespace
    cleaned = re.sub(r"[ \t]+", " ", cleaned)
    # Trim each line and remove excessive blank lines
    lines = [line.strip() for line in cleaned.split("\n")]
    cleaned = "\n".join(lines)
    cleaned = re.sub(r"\n{3,}", "\n\n", cleaned)
    return cleaned.strip()


def compute_content_hash(text: str) -> str:
    """Return a deterministic SHA-256 hash of normalized text for duplicate detection."""
    normalized = re.sub(r"\s+", " ", text.lower()).strip()
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()


def parse_pdf_bytes(data: bytes, filename: str) -> List[ExtractedSection]:
    if not data or len(data) < 10:
        raise DocumentParseError(f"'{filename}' is empty or invalid.")

    if not data.lstrip().startswith(b"%PDF-"):
        raise DocumentParseError(f"'{filename}' is not a valid PDF file.")

    try:
        reader = PdfReader(io.BytesIO(data))
    except PdfReadError as exc:
        raise DocumentParseError(f"'{filename}' appears to be corrupted: {exc}") from exc
    except Exception as exc:
        raise DocumentParseError(f"Unable to read PDF '{filename}': {exc}") from exc

    if reader.is_encrypted:
        try:
            decrypted = reader.decrypt("")
            if not decrypted:
                raise DocumentParseError(
                    f"'{filename}' is password-protected. Please upload an unlocked PDF."
                )
        except DocumentParseError:
            raise
        except Exception as exc:
            raise DocumentParseError(
                f"'{filename}' is password-protected and cannot be processed."
            ) from exc

    sections: List[ExtractedSection] = []
    for idx, page in enumerate(reader.pages, start=1):
        try:
            raw_text = page.extract_text() or ""
        except Exception:
            raw_text = ""
        cleaned = clean_text(raw_text)
        if cleaned:
            sections.append(ExtractedSection(text=cleaned, page_number=idx, title=filename))

    if not sections:
        raise DocumentParseError(
            f"No readable text was found in '{filename}'. "
            "If it is a scanned image PDF, please run OCR or upload a text-based document."
        )

    return sections


def parse_docx_bytes(data: bytes, filename: str) -> List[ExtractedSection]:
    if not data:
        raise DocumentParseError(f"'{filename}' is empty.")

    try:
        from docx import Document as DocxDocument
        doc = DocxDocument(io.BytesIO(data))
    except ImportError as exc:
        raise DocumentParseError(
            "DOCX parsing requires 'python-docx' to be installed in the AI service environment."
        ) from exc
    except Exception as exc:
        raise DocumentParseError(f"'{filename}' is corrupted or not a valid DOCX document.") from exc

    paragraphs: List[str] = []
    for p in doc.paragraphs:
        if p.text and p.text.strip():
            paragraphs.append(p.text.strip())

    # Include table content (common in policies, fee schedules, SLA tables)
    for table in doc.tables:
        for row in table.rows:
            row_text = " | ".join(cell.text.strip() for cell in row.cells if cell.text.strip())
            if row_text:
                paragraphs.append(row_text)

    combined = clean_text("\n\n".join(paragraphs))
    if not combined:
        raise DocumentParseError(f"No readable text was found in '{filename}'.")

    return [ExtractedSection(text=combined, page_number=1, title=filename)]


def parse_text_bytes(data: bytes, filename: str) -> List[ExtractedSection]:
    if not data:
        raise DocumentParseError(f"'{filename}' is empty.")

    decoded: Optional[str] = None
    for enc in ("utf-8-sig", "utf-8", "latin-1"):
        try:
            decoded = data.decode(enc)
            break
        except UnicodeDecodeError:
            continue

    if decoded is None:
        raise DocumentParseError(f"Could not decode text file '{filename}'.")

    cleaned = clean_text(decoded)
    if not cleaned:
        raise DocumentParseError(f"No readable text was found in '{filename}'.")

    return [ExtractedSection(text=cleaned, page_number=1, title=filename)]


def parse_document(data: bytes, filename: str, max_bytes: int) -> List[ExtractedSection]:
    """Dispatch document extraction by file extension with size and integrity checks."""
    if len(data) > max_bytes:
        raise DocumentParseError(
            f"'{filename}' exceeds the maximum allowed size of {max_bytes // (1024 * 1024)} MB."
        )

    lower_name = (filename or "").lower()
    if lower_name.endswith(".pdf"):
        return parse_pdf_bytes(data, filename)
    if lower_name.endswith(".docx"):
        return parse_docx_bytes(data, filename)
    if lower_name.endswith((".txt", ".md", ".csv")):
        return parse_text_bytes(data, filename)

    raise DocumentParseError(
        f"Unsupported file type for '{filename}'. Allowed formats: PDF, DOCX, TXT, MD."
    )
