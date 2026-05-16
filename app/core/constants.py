from enum import StrEnum


class ApplicationStatus(StrEnum):
    DRAFT = "draft"
    IN_REVIEW = "in_review"
    READY = "ready"
    SUBMITTED = "submitted"
    APPROVED = "approved"
    ARCHIVED = "archived"


class RequiredItemStatus(StrEnum):
    REQUIRED = "required"
    OPTIONAL = "optional"
    NOT_APPLICABLE = "not_applicable"
    COMPLETE = "complete"
    INCOMPLETE = "incomplete"


class AICompletenessStatus(StrEnum):
    NOT_ANALYZED = "not_analyzed"
    ACCEPTABLE = "acceptable"
    PARTIAL = "partial"
    DEFICIENT = "deficient"
    FAILED = "failed"


class QueryStatus(StrEnum):
    OPEN = "open"
    IN_PROGRESS = "in_progress"
    RESPONDED = "responded"
    CLOSED = "closed"


SUPPORTED_EXTENSIONS = {".pdf", ".docx", ".xlsx", ".jpg", ".jpeg", ".png"}
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png"}
