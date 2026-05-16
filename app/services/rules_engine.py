from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import ApplicationProfile, MasterRequirementRule


def _matches_condition(profile_data: dict[str, Any], condition: dict[str, Any]) -> bool:
    for key, expected in condition.items():
        if profile_data.get(key) != expected:
            return False
    return True


async def evaluate_requirement_rules(
    db: AsyncSession,
    profile: ApplicationProfile | dict[str, Any],
) -> dict[str, dict[str, str]]:
    profile_data = profile if isinstance(profile, dict) else {
        "is_sterile": profile.is_sterile,
        "device_group_type": profile.device_group_type,
        "has_software": profile.has_software,
        "is_electrical": profile.is_electrical,
        "is_implantable": profile.is_implantable,
        "is_reusable": profile.is_reusable,
        "has_accessories": profile.has_accessories,
        "sterilization_outsourced": profile.sterilization_outsourced,
        "clinical_evidence_type": profile.clinical_evidence_type,
    }
    result = await db.execute(
        select(MasterRequirementRule)
        .where(MasterRequirementRule.is_active.is_(True))
        .order_by(MasterRequirementRule.priority.asc())
    )
    decisions: dict[str, dict[str, str]] = {}
    for rule in result.scalars().all():
        if _matches_condition(profile_data, rule.condition):
            decisions[rule.target_field_code] = {"action": rule.action, "reason": rule.reason}
    return decisions
