from pydantic import field_validator

from app.schemas.common import ORMModel, TimestampedSchema


class UserRead(TimestampedSchema):
    username: str | None = None
    email: str
    full_name: str
    is_active: bool
    is_admin: bool
    avatar_url: str | None = None


class UserCreate(ORMModel):
    username: str | None = None
    email: str
    full_name: str
    password: str
    is_active: bool = True
    is_admin: bool = False
    avatar_url: str | None = None

    @field_validator("email")
    @classmethod
    def email_not_empty(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Email must not be empty")
        return v.strip()


class UserUpdate(ORMModel):
    username: str | None = None
    email: str | None = None
    full_name: str | None = None
    password: str | None = None
    is_active: bool | None = None
    is_admin: bool | None = None
    avatar_url: str | None = None

    @field_validator("email")
    @classmethod
    def email_if_provided(cls, v: str | None) -> str | None:
        if v is not None and (not v.strip()):
            raise ValueError("Email must not be empty")
        return v.strip() if v else None
