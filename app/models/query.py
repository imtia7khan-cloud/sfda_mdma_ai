from datetime import date

from sqlalchemy import Column, Date, ForeignKey, String, Table, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.constants import QueryStatus
from app.core.database import Base
from app.models.base import TimestampMixin, UUIDPrimaryKeyMixin


sfda_query_documents = Table(
    "sfda_query_documents",
    Base.metadata,
    Column("query_id", UUID(as_uuid=True), ForeignKey("sfda_queries.id"), primary_key=True),
    Column("document_id", UUID(as_uuid=True), ForeignKey("documents.id"), primary_key=True),
)


class SFDAQuery(UUIDPrimaryKeyMixin, TimestampMixin, Base):
    __tablename__ = "sfda_queries"

    application_id: Mapped[UUID] = mapped_column(UUID(as_uuid=True), ForeignKey("applications.id"), nullable=False)
    query_no: Mapped[str] = mapped_column(String(100), nullable=False)
    query_text: Mapped[str] = mapped_column(Text, nullable=False)
    response_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(50), default=QueryStatus.OPEN.value, nullable=False)
    due_date: Mapped[date | None] = mapped_column(Date, nullable=True)

    application = relationship("Application", back_populates="queries")
    linked_documents = relationship("Document", secondary=sfda_query_documents)
