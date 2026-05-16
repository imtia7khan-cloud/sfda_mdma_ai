from pathlib import Path

from fastapi import UploadFile

from app.core.config import settings
from app.core.constants import SUPPORTED_EXTENSIONS
from app.core.exceptions import AppError


def validate_upload_file(file: UploadFile, size: int) -> str:
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in SUPPORTED_EXTENSIONS:
        allowed = ", ".join(sorted(SUPPORTED_EXTENSIONS))
        raise AppError(f"Unsupported file type '{suffix}'. Allowed types: {allowed}")
    if size <= 0:
        raise AppError("Uploaded file is empty")
    if size > settings.max_upload_size_bytes:
        raise AppError(f"Uploaded file exceeds {settings.max_upload_size_mb} MB")
    return suffix


def safe_filename(filename: str) -> str:
    return "".join(char if char.isalnum() or char in "._-" else "_" for char in filename).strip("_")


def clean_uploaded_storage_name(filename: str, max_length: int = 50) -> str:
    stem = Path(filename or "document").stem or "document"
    cleaned = "".join(char for char in stem if char.isalnum())
    return (cleaned or "document")[:max_length]


def unique_uploaded_storage_name(folder: Path, filename: str, max_length: int = 50) -> str:
    extension = Path(filename or "").suffix.lower()
    base = clean_uploaded_storage_name(filename, max_length=max_length)
    candidate = f"{base}{extension}"
    counter = 2
    while (folder / candidate).exists():
        suffix = str(counter)
        candidate_base = f"{base[:max_length - len(suffix)]}{suffix}"
        candidate = f"{candidate_base}{extension}"
        counter += 1
    return candidate
