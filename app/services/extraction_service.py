from pathlib import Path

import fitz
import pdfplumber
from docx import Document as DocxDocument
from openpyxl import load_workbook


class ExtractionResult(dict):
    text: str
    method: str
    status: str
    error: str | None


def extract_pdf(path: Path) -> ExtractionResult:
    try:
        with fitz.open(path) as document:
            text = "\n".join(page.get_text("text") for page in document)
        if text.strip():
            return {"text": text, "method": "pymupdf", "status": "success", "error": None}
    except Exception:
        text = ""
    try:
        with pdfplumber.open(path) as pdf:
            text = "\n".join(page.extract_text() or "" for page in pdf.pages)
        return {"text": text, "method": "pdfplumber", "status": "success", "error": None}
    except Exception as exc:
        return {"text": "", "method": "pdf", "status": "failed", "error": str(exc)}


def extract_docx(path: Path) -> ExtractionResult:
    try:
        document = DocxDocument(path)
        text = "\n".join(paragraph.text for paragraph in document.paragraphs)
        return {"text": text, "method": "python-docx", "status": "success", "error": None}
    except Exception as exc:
        return {"text": "", "method": "python-docx", "status": "failed", "error": str(exc)}


def extract_xlsx(path: Path) -> ExtractionResult:
    try:
        workbook = load_workbook(path, data_only=True, read_only=True)
        lines: list[str] = []
        for sheet in workbook.worksheets:
            lines.append(f"Sheet: {sheet.title}")
            for row in sheet.iter_rows(values_only=True):
                values = [str(value) for value in row if value is not None]
                if values:
                    lines.append(" | ".join(values))
        return {"text": "\n".join(lines), "method": "openpyxl", "status": "success", "error": None}
    except Exception as exc:
        return {"text": "", "method": "openpyxl", "status": "failed", "error": str(exc)}


def extract_image(path: Path) -> ExtractionResult:
    return {
        "text": f"Image file received for OCR pipeline: {path.name}. OCR engine is not configured in this deployment.",
        "method": "ocr-not-configured",
        "status": "success",
        "error": None,
    }


def extract_text(path: str, extension: str) -> ExtractionResult:
    file_path = Path(path)
    match extension.lower():
        case ".pdf":
            return extract_pdf(file_path)
        case ".docx":
            return extract_docx(file_path)
        case ".xlsx":
            return extract_xlsx(file_path)
        case ".jpg" | ".jpeg" | ".png":
            return extract_image(file_path)
        case _:
            return {"text": "", "method": "unsupported", "status": "failed", "error": "Unsupported file extension"}
