import asyncio
import json
from dataclasses import dataclass

import httpx

from app.core.config import settings
from app.core.logger import get_logger

logger = get_logger(__name__)


@dataclass
class AIResponse:
    provider: str
    content: str
    raw: dict


class AIDispatcher:
    def __init__(self) -> None:
        self.timeout = httpx.Timeout(settings.ai_request_timeout_seconds)

    async def complete(self, prompt: str) -> AIResponse:
        errors: list[str] = []
        for provider in (self._openrouter, self._openai, self._xai):
            try:
                response = await provider(prompt)
                if response:
                    return response
            except Exception as exc:
                errors.append(str(exc))
                logger.warning("AI provider failed, trying next provider", error=str(exc))
        return self._offline_regulatory_review(prompt, errors)

    async def _openrouter(self, prompt: str) -> AIResponse | None:
        if not settings.openrouter_api_key:
            return None
        model = settings.openrouter_model.strip()
        url = "https://openrouter.ai/api/v1/chat/completions"
        payload = {
            "model": model,
            "messages": [{"role": "user", "content": prompt}],
            "response_format": {"type": "json_object"},
            "temperature": 0.2,
            "max_tokens": 1800,
        }
        headers = {
            "Authorization": f"Bearer {settings.openrouter_api_key}",
            "X-Title": settings.openrouter_app_name,
        }
        if settings.openrouter_site_url:
            headers["HTTP-Referer"] = settings.openrouter_site_url
        last_data: dict = {}
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            for attempt in range(3):
                response = await client.post(url, json=payload, headers=headers)
                if response.status_code == 429 and attempt < 2:
                    retry_after = response.headers.get("retry-after")
                    delay = float(retry_after) if retry_after and retry_after.isdigit() else 2 * (attempt + 1)
                    logger.warning("OpenRouter rate limited request, retrying", attempt=attempt + 1, delay_seconds=delay)
                    await asyncio.sleep(delay)
                    continue
                response.raise_for_status()
                data = response.json()
                last_data = data
                message = data["choices"][0].get("message", {})
                text = message.get("content")
                if isinstance(text, str) and text.strip():
                    resolved_model = data.get("model") or model
                    return AIResponse(f"openrouter:{resolved_model}", text, data)
                logger.warning("OpenRouter returned empty content, retrying free router", attempt=attempt + 1, model=data.get("model"))
        raise RuntimeError(f"OpenRouter returned empty content after retries: {last_data.get('model') or model}")

    async def _openai(self, prompt: str) -> AIResponse | None:
        if not settings.openai_api_key:
            return None
        payload = {
            "model": "gpt-4o-mini",
            "messages": [{"role": "user", "content": prompt}],
            "response_format": {"type": "json_object"},
        }
        headers = {"Authorization": f"Bearer {settings.openai_api_key}"}
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            response = await client.post("https://api.openai.com/v1/chat/completions", json=payload, headers=headers)
            response.raise_for_status()
            data = response.json()
        text = data["choices"][0]["message"]["content"]
        return AIResponse("openai", text, data)

    async def _xai(self, prompt: str) -> AIResponse | None:
        if not settings.xai_api_key:
            return None
        payload = {
            "model": "grok-2-latest",
            "messages": [{"role": "user", "content": prompt}],
            "response_format": {"type": "json_object"},
        }
        headers = {"Authorization": f"Bearer {settings.xai_api_key}"}
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            response = await client.post("https://api.x.ai/v1/chat/completions", json=payload, headers=headers)
            response.raise_for_status()
            data = response.json()
        text = data["choices"][0]["message"]["content"]
        return AIResponse("xai", text, data)

    def _offline_regulatory_review(self, prompt: str, errors: list[str]) -> AIResponse:
        lower = prompt.lower()
        detected = [standard for standard in ["ISO 13485", "ISO 14971", "IEC 62304", "IEC 60601", "ISO 10993"] if standard.lower() in lower]
        missing = []
        for term in ["intended purpose", "risk", "standard", "validation", "evidence"]:
            if term not in lower:
                missing.append(f"Unable to confirm {term} from available extracted text.")
        payload = {
            "completeness_status": "partial" if missing else "acceptable",
            "missing_points": missing[:5],
            "weak_evidence": [self._offline_reason(errors)],
            "detected_standards": detected,
            "confidence_score": 45 if missing else 60,
        }
        return AIResponse("offline_regulatory_review", json.dumps(payload), {"provider_errors": errors, "result": payload})

    @staticmethod
    def _offline_reason(errors: list[str]) -> str:
        if errors:
            return f"Live AI providers were configured but unavailable: {' | '.join(errors[-3:])[:500]}"
        return "No live AI provider keys are configured; offline deterministic review was used."


def parse_ai_json(content: str) -> dict:
    if not content or not content.strip():
        return {}
    try:
        return json.loads(content)
    except json.JSONDecodeError:
        start = content.find("{")
        end = content.rfind("}")
        if start >= 0 and end > start:
            return json.loads(content[start:end + 1])
        return {"answer": content.strip(), "summary": content.strip()}
