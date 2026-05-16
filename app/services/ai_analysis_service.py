from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models import AIAnalysis, Application, ApplicationRequiredItem, Document
from app.services.activity_service import log_activity
from app.services.ai_dispatcher import AIDispatcher, parse_ai_json
from app.services.scoring_service import recalculate_application_scores


async def analyze_document(db: AsyncSession, document_id: UUID) -> AIAnalysis:
    document = await db.scalar(
        select(Document)
        .where(Document.id == document_id)
        .options(
            selectinload(Document.extraction),
            selectinload(Document.required_item).selectinload(ApplicationRequiredItem.master_field),
        )
    )
    if not document:
        raise ValueError("Document not found")
    field = document.required_item.master_field
    extracted_text = document.extraction.extracted_text if document.extraction else ""
    prompt = (
        f"{field.ai_prompt}\n\n"
        f"Expected document types: {', '.join(field.expected_doc_types)}\n"
        f"Uploaded file: {document.original_filename}\n"
        f"Extracted document text:\n{extracted_text[:24000]}"
    )
    ai_response = await AIDispatcher().complete(prompt)
    parsed = parse_ai_json(ai_response.content)
    analysis = AIAnalysis(
        required_item_id=document.required_item_id,
        document_id=document.id,
        provider=ai_response.provider,
        completeness_status=str(parsed.get("completeness_status", "partial")),
        missing_points=list(parsed.get("missing_points", [])),
        weak_evidence=list(parsed.get("weak_evidence", [])),
        detected_standards=list(parsed.get("detected_standards", [])),
        confidence_score=float(parsed.get("confidence_score", 0)),
        raw_response=ai_response.raw,
        prompt=prompt,
        summary=f"AI review for {field.field_code} completed with status {parsed.get('completeness_status', 'partial')}.",
    )
    db.add(analysis)
    await db.flush()
    await recalculate_application_scores(db, document.required_item.application_id)
    await log_activity(
        db,
        action="analyze",
        entity_type="document",
        entity_id=document.id,
        message="AI analysis completed for uploaded document.",
        actor_id=document.uploaded_by,
        context={"provider": ai_response.provider, "required_item_id": str(document.required_item_id)},
    )
    await db.commit()
    return analysis


async def summarize_application(db: AsyncSession, application_id: UUID) -> dict:
    application = await db.scalar(
        select(Application)
        .where(Application.id == application_id)
        .options(selectinload(Application.required_items).selectinload(ApplicationRequiredItem.ai_analyses))
    )
    if not application:
        raise ValueError("Application not found")
    lines = [
        f"Application: {application.application_no} - {application.application_name}",
        f"Product: {application.product_name}",
        f"Manufacturer: {application.manufacturer_name}",
        f"Readiness score: {application.readiness_score}",
    ]
    risk_flags = []
    for item in application.required_items:
        if item.is_not_applicable:
            continue
        latest = max(item.ai_analyses, key=lambda analysis: analysis.created_at, default=None)
        if latest and latest.missing_points:
            risk_flags.extend([f"{item.field_code}: {point}" for point in latest.missing_points[:2]])
        lines.append(f"{item.field_code} {item.field_name}: {item.completion_score}% {item.latest_analysis_status}")
    prompt = (
        "Prepare an executive Saudi FDA MDMA readiness summary from these item states. "
        "Return concise JSON with keys summary and risk_flags.\n" + "\n".join(lines[:120])
    )
    ai_response = await AIDispatcher().complete(prompt)
    try:
        parsed = parse_ai_json(ai_response.content)
        summary = parsed.get("summary") or ai_response.content
        risk_flags = parsed.get("risk_flags") or risk_flags[:20]
    except Exception:
        summary = ai_response.content
    return {
        "application_id": application_id,
        "provider": ai_response.provider,
        "summary": summary,
        "readiness_score": application.readiness_score,
        "risk_flags": risk_flags[:20],
    }


async def regulatory_chat(db: AsyncSession, application_id: UUID, message: str) -> dict:
    application = await db.get(Application, application_id)
    if not application:
        raise ValueError("Application not found")
    prompt = (
        "You are a Saudi FDA MDMA regulatory dossier assistant. Answer based on the application context. "
        f"Application {application.application_no}, product {application.product_name}, manufacturer {application.manufacturer_name}, "
        f"readiness {application.readiness_score}. User question: {message}"
    )
    ai_response = await AIDispatcher().complete(prompt)
    return {"application_id": application_id, "provider": ai_response.provider, "answer": ai_response.content}
