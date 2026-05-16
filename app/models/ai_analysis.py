from sqlalchemy import Float, ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin, UUIDPrimaryKeyMixin


class AIAnalysis(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "ai_analyses"

    required_item_id: Mapped[UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("application_required_items.id"), nullable=False)
    document_id: Mapped[UUID | None] = mapped_column(UUID(as_uuid=True), ForeignKey("documents.id"), nullable=True)
    provider: Mapped[str] = mapped_column(String(50), nullable=False)
    completeness_status: Mapped[str] = mapped_column(String(50), nullable=False)
    missing_points: Mapped[list[str]] = mapped_column(JSONB, default=list, nullable=False)
    weak_evidence: Mapped[list[str]] = mapped_column(JSONB, default=list, nullable=False)
    detected_standards: Mapped[list[str]] = mapped_column(JSONB, default=list, nullable=False)
    confidence_score: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    raw_response: Mapped[dict] = mapped_column(JSONB, default=dict, nullable=False)
    prompt: Mapped[str] = mapped_column(Text, nullable=False)
    summary: Mapped[str | None] = mapped_column(Text, nullable=True)

    required_item = relationship("ApplicationRequiredItem", back_populates="ai_analyses")
    document = relationship("Document", back_populates="ai_analyses")
