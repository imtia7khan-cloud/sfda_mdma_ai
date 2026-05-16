import hashlib
from datetime import UTC, datetime
from pathlib import Path
from typing import Optional
from uuid import UUID

from sqlalchemy import select, and_, or_
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.constants import SUPPORTED_EXTENSIONS
from app.models import Application, ApplicationRequiredItem, Document, DocumentExtraction
from app.utils.validators import safe_filename
from app.services.extraction_service import extract_text


def _parse_folder_name(folder_name: str) -> dict:
    parts = folder_name.split("_", 1)
    return {
        "code": parts[0] if len(parts) > 0 else "",
        "name": parts[1] if len(parts) > 1 else "",
    }


def _folder_segment(value: str | None, fallback: str) -> str:
    cleaned = safe_filename(value or fallback).strip("_")
    return cleaned or fallback

def _application_folder(application_no: str, application_id: str) -> Path:
    folder = f"{_folder_segment(application_no, 'application')}_{_folder_segment(application_id, 'local')}"
    standard = settings.storage_path / folder
    if standard.exists():
        return standard
    raw = settings.storage_path / application_no
    if raw.exists():
        return raw
    return standard


def _compute_file_hash(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        while True:
            chunk = f.read(65536)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest()


def _get_extension(filename: str) -> str:
    return Path(filename).suffix.lower() or ".bin"


def _is_supported(filename: str) -> bool:
    return _get_extension(filename) in SUPPORTED_EXTENSIONS


ScanResult = dict


async def scan_application_disk(
    application_no: str,
    application_id: str,
) -> list[dict]:
    app_root = _application_folder(application_no, application_id)
    if not app_root.exists():
        return []

    files = []
    for section_dir in sorted(app_root.iterdir()):
        if not section_dir.is_dir():
            continue
        section_info = _parse_folder_name(section_dir.name)

        for entry in sorted(section_dir.iterdir()):
            if entry.is_dir():
                field_info = _parse_folder_name(entry.name)
                field_code = field_info["code"]

                is_device_folder = any(
                    c.isalpha() for c in field_code.replace(".", "")
                ) and not field_code[0].isdigit()

                if is_device_folder:
                    device_name = entry.name
                    for sub_entry in sorted(entry.iterdir()):
                        if sub_entry.is_dir():
                            sub_field_info = _parse_folder_name(sub_entry.name)
                            for file_entry in sorted(sub_entry.iterdir()):
                                if file_entry.is_file() and _is_supported(file_entry.name):
                                    files.append({
                                        "section_code": section_info["code"],
                                        "section_name": section_info["name"],
                                        "field_code": sub_field_info["code"],
                                        "field_name": sub_field_info["name"],
                                        "device_list_name": device_name,
                                        "file_name": file_entry.name,
                                        "file_path": str(file_entry),
                                        "relative_path": str(file_entry.relative_to(settings.storage_path)),
                                        "file_size": file_entry.stat().st_size,
                                        "extension": _get_extension(file_entry.name),
                                    })
                        elif sub_entry.is_file() and _is_supported(sub_entry.name):
                            files.append({
                                "section_code": section_info["code"],
                                "section_name": section_info["name"],
                                "field_code": field_info["code"],
                                "field_name": field_info["name"],
                                "device_list_name": device_name,
                                "file_name": sub_entry.name,
                                "file_path": str(sub_entry),
                                "relative_path": str(sub_entry.relative_to(settings.storage_path)),
                                "file_size": sub_entry.stat().st_size,
                                "extension": _get_extension(sub_entry.name),
                            })
                else:
                    for file_entry in sorted(entry.iterdir()):
                        if file_entry.is_file() and _is_supported(file_entry.name):
                            files.append({
                                "section_code": section_info["code"],
                                "section_name": section_info["name"],
                                "field_code": field_code,
                                "field_name": field_info["name"],
                                "device_list_name": None,
                                "file_name": file_entry.name,
                                "file_path": str(file_entry),
                                "relative_path": str(file_entry.relative_to(settings.storage_path)),
                                "file_size": file_entry.stat().st_size,
                                "extension": _get_extension(file_entry.name),
                            })

            elif entry.is_file() and _is_supported(entry.name):
                files.append({
                    "section_code": section_info["code"],
                    "section_name": section_info["name"],
                    "field_code": "",
                    "field_name": "",
                    "device_list_name": None,
                    "file_name": entry.name,
                    "file_path": str(entry),
                    "relative_path": str(entry.relative_to(settings.storage_path)),
                    "file_size": entry.stat().st_size,
                    "extension": _get_extension(entry.name),
                })

    return files


async def _find_matching_item(
    db: AsyncSession,
    application_id: UUID,
    field_code: str,
    field_name: str,
    device_list_name: str | None,
) -> ApplicationRequiredItem | None:
    if not field_code:
        return None
    stmt = select(ApplicationRequiredItem).where(
        ApplicationRequiredItem.application_id == application_id,
        ApplicationRequiredItem.field_code == field_code,
        ApplicationRequiredItem.deleted_at.is_(None),
    )
    result = await db.execute(stmt)
    items = list(result.scalars().all())
    if not items:
        return None
    if not device_list_name:
        for item in items:
            if not item.device_list_name:
                return item
        return items[0]
    def _norm(s):
        return (s or "").lower().replace("_", " ").replace("-", " ").strip()
    nd = _norm(device_list_name)
    for item in items:
        if item.device_list_name and _norm(item.device_list_name) == nd:
            return item
    for item in items:
        if not item.device_list_name:
            return item
    return None


async def _find_existing_document(
    db: AsyncSession,
    required_item_id: UUID,
    file_path: str,
    file_hash: str,
    file_size: int,
) -> Document | None:
    stmt = select(Document).where(
        Document.required_item_id == required_item_id,
        Document.deleted_at.is_(None),
        or_(
            Document.path == file_path,
            and_(Document.file_hash == file_hash, Document.file_size == file_size),
        ),
    )
    result = await db.execute(stmt)
    return result.scalar_one_or_none()


async def sync_application_files(
    db: AsyncSession,
    application: Application,
    user_id: UUID,
    application_no: str | None = None,
    application_id: str | None = None,
) -> dict:
    app_no = application_no or application.application_no
    app_id_str = application_id or str(application.id)
    app_id_uuid = application.id

    scanned_files = await scan_application_disk(app_no, app_id_str)
    if not scanned_files:
        return {
            "application_id": app_id_str,
            "total_on_disk": 0,
            "new_documents": 0,
            "existing_documents": 0,
            "deleted_documents": 0,
            "missing_documents": 0,
            "documents": [],
            "errors": [],
            "unmatched": [],
            "scanned_at": datetime.now(UTC).isoformat(),
        }

    existing_db_docs = await db.execute(
        select(Document).where(
            Document.required_item_id.in_(
                select(ApplicationRequiredItem.id).where(
                    ApplicationRequiredItem.application_id == app_id_uuid,
                    ApplicationRequiredItem.deleted_at.is_(None),
                )
            ),
            Document.deleted_at.is_(None),
        )
    )
    existing_db_docs_map: dict[str, Document] = {}
    for doc in existing_db_docs.scalars().all():
        existing_db_docs_map[doc.path] = doc

    processed_paths: set[str] = set()
    new_documents = []
    existing_documents = []
    errors = []
    unmatched = []

    version_cache: dict[UUID, int] = {}

    for file_info in scanned_files:
        file_path = file_info["file_path"]
        processed_paths.add(file_path)

        if file_path in existing_db_docs_map:
            existing_documents.append(existing_db_docs_map[file_path])
            continue

        item = await _find_matching_item(
            db,
            app_id_uuid,
            file_info["field_code"] or "",
            file_info.get("field_name", ""),
            file_info.get("device_list_name"),
        )
        if not item:
            unmatched_entry = {
                "original_filename": file_info["file_name"],
                "path": file_path,
                "relative_path": file_info.get("relative_path", ""),
                "section_code": file_info.get("section_code", ""),
                "field_code": file_info.get("field_code", ""),
                "device_list_name": file_info.get("device_list_name"),
            }
            if file_info.get("field_code"):
                reason = f"No matching required item found for field_code '{file_info['field_code']}'"
                unmatched_entry["reason"] = reason
                errors.append({
                    "file": file_info["file_name"],
                    "path": file_path,
                    "reason": reason,
                })
            unmatched.append(unmatched_entry)
            continue

        path_obj = Path(file_path)
        if not path_obj.exists():
            continue

        file_hash = _compute_file_hash(path_obj)
        file_size = file_info["file_size"]
        extension = file_info["extension"]
        original_filename = file_info["file_name"]

        existing = await _find_existing_document(db, item.id, file_path, file_hash, file_size)
        if existing:
            existing_documents.append(existing)
            continue

        if item.id not in version_cache:
            ver_result = await db.execute(
                select(Document.version_no)
                .where(Document.required_item_id == item.id)
                .order_by(Document.version_no.desc())
                .limit(1)
            )
            last_ver = ver_result.scalar_one_or_none() or 0
            version_cache[item.id] = last_ver + 1
        else:
            version_cache[item.id] += 1

        document = Document(
            required_item_id=item.id,
            uploaded_by=user_id,
            previous_version_id=None,
            original_filename=original_filename,
            stored_filename=path_obj.name,
            content_type=f"application/{extension.replace('.', '')}",
            extension=extension,
            path=file_path,
            file_hash=file_hash,
            file_size=file_size,
            version_no=version_cache[item.id],
            file_metadata={
                "source": "folder_scan",
                "scanned_at": datetime.now(UTC).isoformat(),
                "relative_path": file_info["relative_path"],
                "section_code": file_info["section_code"],
                "field_code": file_info["field_code"],
            },
        )
        db.add(document)
        await db.flush()

        extraction = extract_text(file_path, extension)
        db.add(DocumentExtraction(
            document_id=document.id,
            extracted_text=extraction["text"],
            extraction_method=extraction["method"],
            extraction_status=extraction["status"],
            error_message=extraction["error"],
        ))
        new_documents.append(document)

    missing_documents = []
    for path_str, doc in existing_db_docs_map.items():
        if path_str not in processed_paths:
            path_obj = Path(path_str)
            if not path_obj.exists():
                missing_documents.append(doc)

    await db.commit()

    deleted_count = 0
    for doc in missing_documents:
        if doc.path not in processed_paths:
            doc.deleted_at = datetime.now(UTC)
            deleted_count += 1
    if deleted_count > 0:
        await db.commit()

    return {
        "application_id": app_id_str,
        "total_on_disk": len(scanned_files),
        "new_documents": len(new_documents),
        "existing_documents": len(existing_documents),
        "deleted_documents": len(missing_documents),
        "missing_documents": deleted_count,
        "documents": [
            {
                "id": str(d.id),
                "required_item_id": str(d.required_item_id),
                "original_filename": d.original_filename,
                "stored_filename": d.stored_filename,
                "extension": d.extension,
                "path": d.path,
                "relative_path": d.file_metadata.get("relative_path", "") if isinstance(d.file_metadata, dict) else "",
                "file_hash": d.file_hash,
                "file_size": d.file_size,
                "version_no": d.version_no,
            }
            for d in new_documents
        ],
        "errors": errors,
        "unmatched": unmatched,
        "scanned_at": datetime.now(UTC).isoformat(),
    }


def dossier_folder_exists(application_no: str, application_id: str) -> bool:
    return _application_folder(application_no, application_id).exists()


def get_dossier_folder(application_no: str, application_id: str) -> Path:
    return _application_folder(application_no, application_id)
