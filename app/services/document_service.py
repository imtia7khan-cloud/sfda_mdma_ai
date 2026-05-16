import hashlib
from uuid import UUID

from fastapi import UploadFile
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.exceptions import NotFoundError
from app.models import Application, ApplicationRequiredItem, Document, DocumentExtraction
from app.services.activity_service import log_activity
from app.services.extraction_service import extract_text
from app.services.folder_builder import required_item_folder
from app.utils.validators import unique_uploaded_storage_name, validate_upload_file


async def save_upload(
    db: AsyncSession,
    *,
    required_item_id: UUID,
    upload: UploadFile,
    uploaded_by: UUID,
) -> tuple[Document, bool]:
    item = await db.scalar(
        select(ApplicationRequiredItem)
        .where(ApplicationRequiredItem.id == required_item_id, ApplicationRequiredItem.deleted_at.is_(None))
        .options(selectinload(ApplicationRequiredItem.application), selectinload(ApplicationRequiredItem.application_section))
    )
    if not item:
        raise NotFoundError("Required item not found")

    content = await upload.read()
    extension = validate_upload_file(upload, len(content))
    file_hash = hashlib.sha256(content).hexdigest()
    duplicate = await db.scalar(select(Document).where(Document.file_hash == file_hash, Document.deleted_at.is_(None)))

    latest_version = await db.scalar(
        select(func.max(Document.version_no)).where(Document.required_item_id == required_item_id)
    ) or 0
    previous = await db.scalar(
        select(Document)
        .where(Document.required_item_id == required_item_id, Document.version_no == latest_version)
        .limit(1)
    )
    version_no = latest_version + 1
    folder = required_item_folder(item.application, item.application_section, item.field_code)
    stored_filename = unique_uploaded_storage_name(folder, upload.filename or "document")
    path = folder / stored_filename
    path.write_bytes(content)

    document = Document(
        required_item_id=required_item_id,
        uploaded_by=uploaded_by,
        previous_version_id=previous.id if previous else None,
        original_filename=upload.filename or stored_filename,
        stored_filename=stored_filename,
        content_type=upload.content_type or "application/octet-stream",
        extension=extension,
        path=str(path),
        file_hash=file_hash,
        file_size=len(content),
        version_no=version_no,
        file_metadata={"duplicate_document_id": str(duplicate.id) if duplicate else None},
    )
    db.add(document)
    await db.flush()

    extraction = extract_text(str(path), extension)
    db.add(DocumentExtraction(
        document_id=document.id,
        extracted_text=extraction["text"],
        extraction_method=extraction["method"],
        extraction_status=extraction["status"],
        error_message=extraction["error"],
    ))
    await log_activity(
        db,
        action="upload",
        entity_type="document",
        entity_id=document.id,
        actor_id=uploaded_by,
        message="Uploaded document and extracted text.",
        context={"required_item_id": str(required_item_id), "duplicate_detected": bool(duplicate)},
    )
    await db.commit()
    refreshed = await db.scalar(select(Document).where(Document.id == document.id))
    return refreshed, bool(duplicate)
