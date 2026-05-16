from datetime import date
from uuid import UUID

from pydantic import BaseModel, Field

from app.schemas.common import TimestampedSchema


class SFDAQueryCreate(BaseModel):
    query_no: str = Field(min_length=1, max_length=100)
    query_text: str = Field(min_length=1)
    response_text: str | None = None
    status: str = "open"
    due_date: date | None = None
    linked_document_ids: list[UUID] = []


class SFDAQueryUpdate(BaseModel):
    query_text: str | None = None
    response_text: str | None = None
    status: str | None = None
    due_date: date | None = None
    linked_document_ids: list[UUID] | None = None


class SFDAQueryRead(TimestampedSchema):
    application_id: UUID
    query_no: str
    query_text: str
    response_text: str | None
    status: str
    due_date: date | None
    linked_document_ids: list[UUID] = []
