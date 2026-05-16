from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field

from app.schemas.common import ORMModel, TimestampedSchema

DeviceGroupType = Literal["single_device", "family", "system", "procedure_pack"]
ClinicalEvidenceType = Literal["cer", "equivalence", "pmcf", "not_applicable"]


class ApplicationProfileCreate(BaseModel):
    is_sterile: bool = False
    device_group_type: DeviceGroupType
    has_software: bool = False
    is_electrical: bool = False
    is_implantable: bool = False
    is_reusable: bool = False
    has_accessories: bool = False
    sterilization_outsourced: bool = False
    clinical_evidence_type: ClinicalEvidenceType
    device_lists: list[str] = Field(default_factory=list)


class ApplicationCreate(BaseModel):
    application_no: str = Field(min_length=2, max_length=100)
    application_name: str = Field(min_length=2, max_length=255)
    product_name: str = Field(min_length=2, max_length=255)
    manufacturer_name: str = Field(min_length=2, max_length=255)
    sfda_class: str = Field(min_length=1, max_length=50)
    profile: ApplicationProfileCreate


class ApplicationProfileRead(TimestampedSchema):
    application_id: UUID
    is_sterile: bool
    device_group_type: str
    has_software: bool
    is_electrical: bool
    is_implantable: bool
    is_reusable: bool
    has_accessories: bool
    sterilization_outsourced: bool
    clinical_evidence_type: str
    device_lists: list[str] = Field(default_factory=list)


class ApplicationSectionRead(TimestampedSchema):
    application_id: UUID
    master_section_id: UUID
    section_code: str
    section_name: str
    completion_score: float
    sort_order: int


class RequiredItemRead(TimestampedSchema):
    application_id: UUID
    application_section_id: UUID
    master_field_id: UUID
    field_code: str
    field_name: str
    device_list_id: str | None = None
    device_list_name: str | None = None
    requirement_status: str
    is_required: bool
    is_not_applicable: bool
    not_applicable_reason: str | None
    completion_score: float
    latest_analysis_status: str


class ApplicationRead(TimestampedSchema):
    application_no: str
    application_name: str
    product_name: str
    manufacturer_name: str
    sfda_class: str
    status: str
    readiness_score: float
    profile: ApplicationProfileRead | None = None


class ApplicationDetail(ApplicationRead):
    sections: list[ApplicationSectionRead] = []
    required_items: list[RequiredItemRead] = []


class ApplicationListItem(ApplicationRead):
    pass


class SectionReadiness(ORMModel):
    section_id: UUID
    section_code: str
    section_name: str
    completion_score: float
    total_items: int
    complete_items: int
    incomplete_items: int


class DashboardOverview(BaseModel):
    application_id: UUID
    readiness_score: float
    total_items: int
    complete_items: int
    incomplete_items: int
    not_applicable_items: int
    sections: list[SectionReadiness]
    generated_at: datetime
