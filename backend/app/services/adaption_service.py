"""Adaption AI SDK service abstraction with timeout/error handling and safe fallback."""

import json
import logging
from typing import Any

from adaption import Adaption, AdaptionError

from app.agents.llm_provider import (
    DeterministicExplanationProvider,
    LLMExplanationProvider,
)
from app.core.config import Settings
from app.schemas.agents import (
    AgentFindingContract,
    BusinessSnapshot,
    ProcurementOptimizationResult,
)

logger = logging.getLogger(__name__)


def _extract_response_text(response: Any) -> str:
    """Extract plain text from an Adaption Responses API object safely."""
    direct = getattr(response, "output_text", None)
    if isinstance(direct, str) and direct.strip():
        return direct.strip()

    output_items = getattr(response, "output", None)
    if isinstance(output_items, list):
        chunks: list[str] = []
        for item in output_items:
            content_list = getattr(item, "content", None)
            if isinstance(content_list, list):
                for block in content_list:
                    text = getattr(block, "text", None)
                    if isinstance(text, str) and text.strip():
                        chunks.append(text.strip())
        if chunks:
            return "\n".join(chunks)

    return ""


class AdaptionService:
    """Runtime wrapper around the official Adaption Python SDK."""

    def __init__(
        self,
        settings: Settings,
        *,
        client: Adaption | Any | None = None,
    ) -> None:
        self.model = settings.adaption_model
        self.timeout_seconds = float(settings.adaption_timeout_seconds)
        self._configured = settings.adaption_configured or client is not None
        if client is not None:
            self._client = client
        elif settings.adaption_configured and settings.adaption_api_key:
            self._client = Adaption(
                api_key=settings.adaption_api_key,
                timeout=self.timeout_seconds,
                max_retries=1,
            )
        else:
            self._client = None

    @property
    def is_available(self) -> bool:
        """Return True if an Adaption client is ready for inference."""
        return self._client is not None

    def narrate_action_plan(
        self,
        *,
        snapshot: BusinessSnapshot,
        findings: list[AgentFindingContract],
        optimization: ProcurementOptimizationResult,
    ) -> str:
        """Generate a concise shop-owner summary from verified optimizer & agent results."""
        if self._client is None:
            return DeterministicExplanationProvider().narrate_action_plan(
                snapshot=snapshot,
                findings=findings,
                optimization=optimization,
            )

        context_payload = {
            "shop_name": snapshot.shop_name,
            "currency": snapshot.currency,
            "as_of_date": snapshot.as_of_date.isoformat(),
            "spendable_budget": str(snapshot.finance.spendable_procurement_budget),
            "minimum_cash_reserve": str(snapshot.finance.minimum_cash_reserve),
            "optimization": optimization.model_dump(mode="json"),
            "agent_summaries": [
                {"agent": f.agent_name, "status": f.status, "summary": f.summary} for f in findings
            ],
        }
        instructions = (
            "You are the Central AI Manager for ShopPilot AI, assisting a small local shop owner. "
            "Write a concise, clear 3-5 sentence business summary using ONLY the verified JSON "
            "facts provided. Never invent numbers, never exceed the verified spendable budget, "
            "and never output internal reasoning or chain-of-thought."
        )
        try:
            response = self._client.responses.create(
                model=self.model,
                instructions=instructions,
                input=json.dumps(context_payload),
                max_output_tokens=350,
                temperature=0.2,
                timeout=self.timeout_seconds,
            )
            text = _extract_response_text(response)
            if text:
                return text
            logger.warning("Adaption returned empty narrative; using deterministic fallback.")
        except AdaptionError as exc:
            logger.warning("Adaption API error during narration (%s); using fallback.", type(exc))
        except Exception as exc:
            logger.warning("Unexpected error during Adaption narration (%s); using fallback.", exc)

        return DeterministicExplanationProvider().narrate_action_plan(
            snapshot=snapshot,
            findings=findings,
            optimization=optimization,
        )

    def generate_copilot_answer(
        self,
        *,
        question: str,
        language: str,
        verified_context: dict[str, Any],
    ) -> str | None:
        """Generate an Adaption-backed Copilot answer strictly from verified facts, or None."""
        if self._client is None:
            return None

        lang_directive = (
            "Respond clearly in natural Tamil (தமிழ்), keeping numbers and currency accurate."
            if language == "ta"
            else "Respond concisely in clear English."
        )
        instructions = (
            "You are ShopPilot Business Copilot (strictly read-only). "
            f"{lang_directive} "
            "Answer the shop owner's question using ONLY the verified database facts provided. "
            "If data is missing, say so explicitly. "
            "Never invent figures or promise database writes."
        )
        prompt_payload = {
            "question": question,
            "verified_facts": verified_context,
        }
        try:
            response = self._client.responses.create(
                model=self.model,
                instructions=instructions,
                input=json.dumps(prompt_payload),
                max_output_tokens=400,
                temperature=0.2,
                timeout=self.timeout_seconds,
            )
            text = _extract_response_text(response)
            return text or None
        except AdaptionError as exc:
            logger.warning("Adaption API error in Copilot (%s); falling back.", type(exc))
            return None
        except Exception as exc:
            logger.warning("Unexpected error in Copilot Adaption call (%s); falling back.", exc)
            return None


def get_explanation_provider(settings: Settings) -> LLMExplanationProvider:
    """Return AdaptionService when configured, otherwise deterministic explainer."""
    if settings.adaption_configured:
        return AdaptionService(settings)
    return DeterministicExplanationProvider()
