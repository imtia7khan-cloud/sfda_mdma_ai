from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.exceptions import NotFoundError
from app.models import Document, SFDAQuery, User
from app.schemas import SFDAQueryCreate, SFDAQueryRead, SFDAQueryUpdate
from app.services.activity_service import log_activity

router = APIRouter(prefix="/queries", tags=["SFDA Queries"])


def query_to_read(query: SFDAQuery) -> dict:
    return {
        "id": query.id,
        "created_at": query.created_at,
        "updated_at": query.updated_at,
        "application_id": query.application_id,
        "query_no": query.query_no,
        "query_text": query.query_text,
        "response_text": query.response_text,
        "status": query.status,
        "due_date": query.due_date,
        "linked_document_ids": [doc.id for doc in query.linked_documents],
    }


@router.post("/create/{application_id}", response_model=SFDAQueryRead)
async def create_query(
    application_id: UUID,
    payload: SFDAQueryCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    documents = []
    if payload.linked_document_ids:
        documents = (await db.execute(select(Document).where(Document.id.in_(payload.linked_document_ids)))).scalars().all()
    query = SFDAQuery(
        application_id=application_id,
        query_no=payload.query_no,
        query_text=payload.query_text,
        response_text=payload.response_text,
        status=payload.status,
        due_date=payload.due_date,
        linked_documents=documents,
    )
    db.add(query)
    await db.flush()
    await log_activity(
        db,
        action="create",
        entity_type="sfda_query",
        entity_id=query.id,
        actor_id=current_user.id,
        message="Created SFDA deficiency query.",
        context={"application_id": str(application_id)},
    )
    await db.commit()
    refreshed = await db.scalar(select(SFDAQuery).where(SFDAQuery.id == query.id).options(selectinload(SFDAQuery.linked_documents)))
    return query_to_read(refreshed)


@router.get("/list/{application_id}", response_model=list[SFDAQueryRead])
async def list_queries(
    application_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[dict]:
    queries = (await db.execute(
        select(SFDAQuery)
        .where(SFDAQuery.application_id == application_id)
        .options(selectinload(SFDAQuery.linked_documents))
        .order_by(SFDAQuery.created_at.desc())
    )).scalars().unique().all()
    return [query_to_read(query) for query in queries]


@router.put("/update/{query_id}", response_model=SFDAQueryRead)
async def update_query(
    query_id: UUID,
    payload: SFDAQueryUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    query = await db.scalar(select(SFDAQuery).where(SFDAQuery.id == query_id).options(selectinload(SFDAQuery.linked_documents)))
    if not query:
        raise NotFoundError("SFDA query not found")
    updates = payload.model_dump(exclude_unset=True)
    linked_ids = updates.pop("linked_document_ids", None)
    for key, value in updates.items():
        setattr(query, key, value)
    if linked_ids is not None:
        query.linked_documents = (await db.execute(select(Document).where(Document.id.in_(linked_ids)))).scalars().all()
    await log_activity(
        db,
        action="update",
        entity_type="sfda_query",
        entity_id=query.id,
        actor_id=current_user.id,
        message="Updated SFDA deficiency query.",
        context={},
    )
    await db.commit()
    refreshed = await db.scalar(select(SFDAQuery).where(SFDAQuery.id == query.id).options(selectinload(SFDAQuery.linked_documents)))
    return query_to_read(refreshed)
