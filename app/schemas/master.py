from uuid import UUID

from app.schemas.common import TimestampedSchema


class MasterSectionFieldRead(TimestampedSchema):
    section_id: UUID
    field_code: str
    field_name: str
    description: str
    expected_doc_types: list[str]
    ai_prompt: str
    sort_order: int
    default_required: bool


class MasterSectionRead(TimestampedSchema):
    section_code: str
    section_name: str
    description: str
    sort_order: int


class MasterSectionWithFields(MasterSectionRead):
    fields: list[MasterSectionFieldRead] = []
