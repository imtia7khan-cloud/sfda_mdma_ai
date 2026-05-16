from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models import AIAnalysis, Application, ApplicationRequiredItem, ApplicationSection, Document


def score_item(has_document: bool, status: str, missing_points: list[str], is_not_applicable: bool) -> float:
    if is_not_applicable:
        return 100.0
    if not has_document:
        return 0.0
    status_score = {"acceptable": 100.0, "partial": 70.0, "deficient": 35.0, "failed": 20.0}.get(status, 55.0)
    penalty = min(len(missing_points) * 8.0, 40.0)
    return max(0.0, min(100.0, status_score - penalty))


async def recalculate_application_scores(db: AsyncSession, application_id: UUID) -> None:
    result = await db.execute(
        select(ApplicationRequiredItem)
        .where(ApplicationRequiredItem.application_id == application_id, ApplicationRequiredItem.deleted_at.is_(None))
        .options(selectinload(ApplicationRequiredItem.documents), selectinload(ApplicationRequiredItem.ai_analyses))
    )
    items = result.scalars().unique().all()
    for item in items:
        latest_analysis = max(item.ai_analyses, key=lambda item_analysis: item_analysis.created_at, default=None)
        latest_status = latest_analysis.completeness_status if latest_analysis else "not_analyzed"
        missing_points = latest_analysis.missing_points if latest_analysis else []
        item.latest_analysis_status = latest_status
        item.completion_score = score_item(bool(item.documents), latest_status, missing_points, item.is_not_applicable)

    section_ids = {item.application_section_id for item in items}
    for section_id in section_ids:
        section_items = [item for item in items if item.application_section_id == section_id]
        required_section_items = [item for item in section_items if item.is_required and not item.is_not_applicable]
        score = (
            sum(item.completion_score for item in required_section_items) / len(required_section_items)
            if required_section_items
            else 100.0 if section_items else 0.0
        )
        section = await db.get(ApplicationSection, section_id)
        if section:
            section.completion_score = round(score, 2)

    application = await db.get(Application, application_id)
    if application:
        denominator = [item for item in items if item.is_required and not item.is_not_applicable]
        readiness = sum(item.completion_score for item in denominator) / len(denominator) if denominator else 0.0
        application.readiness_score = round(readiness, 2)
    await db.flush()


async def dashboard_overview(db: AsyncSession, application_id: UUID) -> dict:
    await recalculate_application_scores(db, application_id)
    await db.commit()
    app = await db.get(Application, application_id)
    sections = (await db.execute(
        select(ApplicationSection)
        .where(ApplicationSection.application_id == application_id)
        .order_by(ApplicationSection.sort_order)
        .options(selectinload(ApplicationSection.required_items))
    )).scalars().unique().all()
    all_items = [item for section in sections for item in section.required_items if item.deleted_at is None]
    scored_items = [item for item in all_items if item.is_required and not item.is_not_applicable]
    return {
        "application_id": application_id,
        "readiness_score": app.readiness_score if app else 0.0,
        "total_items": len(scored_items),
        "complete_items": len([item for item in scored_items if item.completion_score >= 80]),
        "incomplete_items": len([item for item in scored_items if item.completion_score < 80]),
        "not_applicable_items": len([item for item in all_items if item.is_not_applicable]),
        "sections": [
            {
                "section_id": section.id,
                "section_code": section.section_code,
                "section_name": section.section_name,
                "completion_score": section.completion_score,
                "total_items": len([item for item in section.required_items if item.deleted_at is None and item.is_required and not item.is_not_applicable]),
                "complete_items": len([item for item in section.required_items if item.is_required and not item.is_not_applicable and item.completion_score >= 80]),
                "incomplete_items": len([item for item in section.required_items if item.is_required and not item.is_not_applicable and item.completion_score < 80]),
            }
            for section in sections
        ],
        "generated_at": datetime.now(UTC),
    }


async def latest_analysis_for_item(db: AsyncSession, required_item_id: UUID) -> AIAnalysis | None:
    return await db.scalar(
        select(AIAnalysis)
        .where(AIAnalysis.required_item_id == required_item_id)
        .order_by(AIAnalysis.created_at.desc())
        .limit(1)
    )


async def document_count_for_item(db: AsyncSession, required_item_id: UUID) -> int:
    return await db.scalar(select(func.count(Document.id)).where(Document.required_item_id == required_item_id)) or 0
