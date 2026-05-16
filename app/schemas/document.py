from uuid import UUID

from pydantic import BaseModel

from app.schemas.common import TimestampedSchema


class DocumentRead(TimestampedSchema):
    required_item_id: UUID
    uploaded_by: UUID
    previous_version_id: UUID | None
    original_filename: str
    stored_filename: str
    content_type: str
    extension: str
    path: str
    file_hash: str
    file_size: int
    version_no: int
    file_metadata: dict


class DocumentExtractionRead(TimestampedSchema):
    document_id: UUID
    extracted_text: str
    extraction_method: str
    extraction_status: str
    error_message: str | None


class DocumentWithExtraction(DocumentRead):
    extraction: DocumentExtractionRead | None = None


class UploadResponse(BaseModel):
    document: DocumentRead
    duplicate_detected: bool
    analysis_task_id: str | None
