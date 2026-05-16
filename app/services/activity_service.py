from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.models import ActivityLog


async def log_activity(
    db: AsyncSession,
    *,
    action: str,
    entity_type: str,
    message: str,
    actor_id: UUID | None = None,
    entity_id: UUID | None = None,
    context: dict | None = None,
) -> ActivityLog:
    log = ActivityLog(
        actor_id=actor_id,
        entity_type=entity_type,
        entity_id=entity_id,
        action=action,
        message=message,
        context=context or {},
    )
    db.add(log)
    await db.flush()
    return log
