from uuid import UUID

from pydantic import BaseModel, Field

from app.schemas.common import TimestampedSchema


class AIAnalysisRead(TimestampedSchema):
    required_item_id: UUID
    document_id: UUID | None
    provider: str
    completeness_status: str
    missing_points: list[str]
    weak_evidence: list[str]
    detected_standards: list[str]
    confidence_score: float
    raw_response: dict
    prompt: str
    summary: str | None


class AIReviewResult(BaseModel):
    completeness_status: str
    missing_points: list[str] = []
    weak_evidence: list[str] = []
    detected_standards: list[str] = []
    confidence_score: float = Field(ge=0, le=100)


class ApplicationSummaryRequest(BaseModel):
    include_deficiencies: bool = True
    include_section_scores: bool = True


class ApplicationSummaryResponse(BaseModel):
    application_id: UUID
    provider: str
    summary: str
    readiness_score: float
    risk_flags: list[str]


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)


class ChatResponse(BaseModel):
    application_id: UUID
    provider: str
    answer: str
