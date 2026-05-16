from uuid import UUID

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.exceptions import NotFoundError
from app.models import User
from app.schemas import AIAnalysisRead, ApplicationSummaryRequest, ApplicationSummaryResponse, ChatRequest, ChatResponse
from app.services.ai_analysis_service import regulatory_chat, summarize_application
from app.services.ai_dispatcher import AIDispatcher, parse_ai_json
from app.services.scoring_service import latest_analysis_for_item

router = APIRouter(prefix="/ai", tags=["AI Compliance"])


class FolderManifestFile(BaseModel):
    import_id: str
    file_name: str
    relative_path: str
    extension: str
    size: int | None = None


class FolderChecklistItem(BaseModel):
    item_id: str
    field_code: str
    field_name: str
    section_code: str
    device_list_name: str | None = None
    is_not_applicable: bool = False


class FolderMatchRequest(BaseModel):
    application_name: str
    product_name: str
    manufacturer_name: str | None = None
    device_group_type: str | None = None
    device_lists: list[str] = []
    files: list[FolderManifestFile] = Field(default_factory=list, max_length=500)
    checklist: list[FolderChecklistItem] = Field(default_factory=list, max_length=300)


class FolderMatchResponse(BaseModel):
    provider: str
    matches: list[dict]
    warnings: list[str] = []


class LocalAIItem(BaseModel):
    field_code: str
    field_name: str
    section_code: str | None = None
    device_list_name: str | None = None
    completion_score: float = 0
    requirement_status: str | None = None
    latest_analysis_status: str | None = None
    default_required: bool | None = None
    is_not_applicable: bool = False
    documents: list[str] = []


class LocalAISection(BaseModel):
    section_code: str
    section_name: str
    completion_score: float = 0


class LocalAIQuery(BaseModel):
    query_no: str | None = None
    query_text: str
    response_text: str | None = None
    status: str | None = None
    due_date: str | None = None


class LocalAIApplicationContext(BaseModel):
    application_no: str | None = None
    application_name: str | None = None
    product_name: str | None = None
    manufacturer_name: str | None = None
    sfda_class: str | None = None
    readiness_score: float = 0
    profile: dict = Field(default_factory=dict)
    sections: list[LocalAISection] = []
    required_items: list[LocalAIItem] = Field(default_factory=list, max_length=500)
    queries: list[LocalAIQuery] = Field(default_factory=list, max_length=100)


class LocalRegulatoryAgentRequest(BaseModel):
    message: str = Field(min_length=1, max_length=6000)
    context: LocalAIApplicationContext


class LocalApplicationSummaryRequest(BaseModel):
    context: LocalAIApplicationContext


class LocalRegulatoryAgentResponse(BaseModel):
    provider: str
    answer: str
    recommended_actions: list[str] = []
    risk_flags: list[str] = []


class LocalApplicationSummaryResponse(BaseModel):
    provider: str
    summary: str
    readiness_score: float
    priority_gaps: list[str] = []
    recommended_actions: list[str] = []


class AIProviderStatusResponse(BaseModel):
    openrouter_configured: bool
    openrouter_model: str


def _context_dump(context: LocalAIApplicationContext) -> str:
    return context.model_dump_json(exclude_none=True)


def _summary_context_dump(context: LocalAIApplicationContext) -> str:
    required_items = sorted(
        [item for item in context.required_items if not item.is_not_applicable],
        key=lambda item: (item.completion_score, item.field_code),
    )
    priority_items = [
        {
            "field_code": item.field_code,
            "field_name": item.field_name,
            "section_code": item.section_code,
            "device_list_name": item.device_list_name,
            "completion_score": item.completion_score,
            "required": item.default_required is not False,
            "documents_count": len(item.documents),
            "documents": item.documents[:5],
        }
        for item in required_items[:80]
    ]
    uploaded_items = [
        {
            "field_code": item.field_code,
            "field_name": item.field_name,
            "device_list_name": item.device_list_name,
            "completion_score": item.completion_score,
            "documents_count": len(item.documents),
        }
        for item in context.required_items
        if item.documents
    ][:60]
    compact = {
        "application_no": context.application_no,
        "application_name": context.application_name,
        "product_name": context.product_name,
        "manufacturer_name": context.manufacturer_name,
        "sfda_class": context.sfda_class,
        "readiness_score": context.readiness_score,
        "profile": context.profile,
        "section_scores": [
            section.model_dump()
            for section in sorted(context.sections, key=lambda row: row.completion_score)[:25]
        ],
        "priority_required_items": priority_items,
        "uploaded_item_signals": uploaded_items,
        "open_queries": [query.model_dump(exclude_none=True) for query in context.queries[:25]],
        "total_required_items": len(context.required_items),
        "total_uploaded_documents": sum(len(item.documents) for item in context.required_items),
    }
    import json

    return json.dumps(compact, ensure_ascii=False)


def _list_from_ai(value: object) -> list[str]:
    if isinstance(value, list):
        return [str(item) for item in value if str(item).strip()]
    if isinstance(value, str) and value.strip():
        return [value.strip()]
    return []


@router.get("/analysis/{required_item_id}", response_model=AIAnalysisRead)
async def get_analysis(
    required_item_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
):
    analysis = await latest_analysis_for_item(db, required_item_id)
    if not analysis:
        raise NotFoundError("No AI analysis exists for this required item")
    return analysis


@router.post("/application-summary/{application_id}", response_model=ApplicationSummaryResponse)
async def application_summary(
    application_id: UUID,
    payload: ApplicationSummaryRequest | None = None,
    db: AsyncSession = Depends(get_db),
    __: User = Depends(get_current_user),
) -> dict:
    _ = payload
    return await summarize_application(db, application_id)


@router.post("/chat/{application_id}", response_model=ChatResponse)
async def ai_chat(
    application_id: UUID,
    payload: ChatRequest,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
) -> dict:
    return await regulatory_chat(db, application_id, payload.message)


@router.post("/folder-match", response_model=FolderMatchResponse)
async def folder_match(payload: FolderMatchRequest) -> dict:
    prompt = (
        "You are an expert SFDA MDMA dossier document classification engine. "
        "Match each uploaded folder file to the most appropriate required checklist item. "
        "This application may contain multiple Section 6 device/accessory lists; if a file path or name mentions a specific device type "
        "such as iris scissors, bandage scissors, forceps, accessory, model, variant, or catalog family, prefer the matching device_list_name. "
        "Use only the provided checklist item_id values. If uncertain, leave item_id empty and provide a section_code for additional evidence. "
        "Return strict JSON only with keys matches and warnings. matches must be an array of objects with import_id, item_id, section_code, confidence, reason. "
        "confidence must be an integer from 0 to 100, not a word.\n\n"
        f"Application name: {payload.application_name}\n"
        f"Product name: {payload.product_name}\n"
        f"Manufacturer: {payload.manufacturer_name or ''}\n"
        f"Device group type: {payload.device_group_type or ''}\n"
        f"Device/accessory lists: {payload.device_lists}\n"
        f"Checklist: {[item.model_dump() for item in payload.checklist]}\n"
        f"Files: {[file.model_dump() for file in payload.files]}"
    )
    ai_response = await AIDispatcher().complete(prompt)
    parsed = parse_ai_json(ai_response.content)
    if isinstance(parsed, list):
        parsed = {"matches": parsed, "warnings": []}
    return {
        "provider": ai_response.provider,
        "matches": list(parsed.get("matches", [])),
        "warnings": list(parsed.get("warnings", [])),
    }


@router.get("/provider-status", response_model=AIProviderStatusResponse)
async def provider_status() -> dict:
    from app.core.config import settings

    return {
        "openrouter_configured": bool(settings.openrouter_api_key),
        "openrouter_model": settings.openrouter_model,
    }


@router.post("/regulatory-agent", response_model=LocalRegulatoryAgentResponse)
async def regulatory_agent(payload: LocalRegulatoryAgentRequest) -> dict:
    prompt = (
        "You are the user's enterprise SFDA MDMA regulatory AI agent. "
        "Act as a practical regulatory dossier reviewer for Saudi FDA MDMA technical files under MDS-REQ1, MDS-G028 grouping/bundling, "
        "and post-market/technical-file maintenance expectations. "
        "Use the application context exactly as supplied. Do not invent uploaded evidence. "
        "If the user asks for dossier status, focus on mandatory gaps, section readiness, weak evidence, missing documents, and next actions. "
        "If the user asks about a specific section or subsection, answer against the matching field codes. "
        "Return strict JSON only with keys: answer, recommended_actions, risk_flags. "
        "recommended_actions and risk_flags must be arrays of short strings.\n\n"
        f"User question: {payload.message}\n\n"
        f"Application context JSON:\n{_summary_context_dump(payload.context)}"
    )
    ai_response = await AIDispatcher().complete(prompt)
    parsed = parse_ai_json(ai_response.content)
    answer = str(parsed.get("answer") or parsed.get("summary") or ai_response.content or "").strip()
    if not answer:
        answer = "The AI provider returned an empty response. Try Generate Summary again, or reduce the selected application context."
    return {
        "provider": ai_response.provider,
        "answer": answer,
        "recommended_actions": _list_from_ai(parsed.get("recommended_actions")),
        "risk_flags": _list_from_ai(parsed.get("risk_flags")),
    }


@router.post("/local-application-summary", response_model=LocalApplicationSummaryResponse)
async def local_application_summary(payload: LocalApplicationSummaryRequest) -> dict:
    prompt = (
        "You are an SFDA MDMA regulatory AI agent generating an executive dossier readiness report. "
        "Review the selected application context and produce a concise regulatory summary for a manufacturer/regulatory affairs team. "
        "Focus on readiness percentage, mandatory missing evidence, weak sections, uploaded-file signals, SFDA deficiency risk, and the next practical actions. "
        "Return strict JSON only with keys: summary, readiness_score, priority_gaps, recommended_actions. "
        "priority_gaps and recommended_actions must be arrays of short strings.\n\n"
        f"Application context JSON:\n{_context_dump(payload.context)}"
    )
    ai_response = await AIDispatcher().complete(prompt)
    parsed = parse_ai_json(ai_response.content)
    summary = str(parsed.get("summary") or parsed.get("answer") or ai_response.content or "").strip()
    if not summary:
        summary = "The AI provider returned an empty summary. Try again, or reduce the selected application context."
    return {
        "provider": ai_response.provider,
        "summary": summary,
        "readiness_score": float(parsed.get("readiness_score") or payload.context.readiness_score or 0),
        "priority_gaps": _list_from_ai(parsed.get("priority_gaps")),
        "recommended_actions": _list_from_ai(parsed.get("recommended_actions")),
    }
