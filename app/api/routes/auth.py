from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.security import create_access_token, verify_password
from app.models import User
from app.schemas import LoginRequest, TokenResponse
from app.schemas.auth import AuthResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _user_to_read(user: User) -> dict:
    return {
        "id": str(user.id),
        "username": user.username,
        "email": user.email,
        "full_name": user.full_name,
        "is_active": user.is_active,
        "is_admin": user.is_admin,
        "avatar_url": user.avatar_url,
        "created_at": user.created_at.isoformat(),
        "updated_at": user.updated_at.isoformat(),
    }


@router.post("/login", response_model=AuthResponse)
async def login(payload: LoginRequest, db: AsyncSession = Depends(get_db)) -> AuthResponse:
    filters = []
    if payload.username:
        filters.append(User.username == payload.username)
    if payload.email:
        filters.append(User.email == payload.email)
    if not filters:
        raise HTTPException(status_code=422, detail="Email or username required")
    user = await db.scalar(select(User).where(or_(*filters)))
    if not user or not verify_password(payload.password, user.hashed_password) or not user.is_active:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    return AuthResponse(
        access_token=create_access_token(user.id),
        user=_user_to_read(user),
    )


@router.get("/me", response_model=AuthResponse)
async def me(current_user: User = Depends(get_current_user)) -> AuthResponse:
    return AuthResponse(
        access_token=create_access_token(current_user.id),
        user=_user_to_read(current_user),
    )
