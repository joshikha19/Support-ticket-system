"""
LLM classification service.
Calls OpenAI Chat API to suggest category and priority for a ticket description.
Gracefully returns null values if the API is unavailable or fails.
"""
import json
import os
import logging

logger = logging.getLogger(__name__)

# The classification prompt — included in the codebase as required
CLASSIFICATION_PROMPT = """You are a support ticket classifier. Given a ticket description, classify it into:

1. **category** — one of: billing, technical, account, general
2. **priority** — one of: low, medium, high, critical

Rules:
- "billing" = payments, invoices, charges, refunds, pricing
- "technical" = bugs, errors, crashes, performance, integrations
- "account" = login, registration, profile, permissions, access
- "general" = anything that doesn't fit the above categories
- "critical" = system down, data loss, security breach
- "high" = major feature broken, blocking issue
- "medium" = moderate inconvenience, workaround exists
- "low" = cosmetic, nice-to-have, minor question

Respond ONLY with valid JSON in this exact format (no markdown, no extra text):
{"category": "<category>", "priority": "<priority>"}
"""

VALID_CATEGORIES = {"billing", "technical", "account", "general"}
VALID_PRIORITIES = {"low", "medium", "high", "critical"}


def classify_ticket(description: str) -> dict:
    """
    Classify a ticket description using OpenAI Chat API.

    Returns:
        dict with 'suggested_category' and 'suggested_priority'.
        Values are None if classification fails for any reason.
    """
    fallback = {"suggested_category": None, "suggested_priority": None}

    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        logger.warning("OPENAI_API_KEY not set — skipping LLM classification.")
        return fallback

    try:
        from openai import OpenAI

        client = OpenAI(api_key=api_key)
        response = client.chat.completions.create(
            model=os.getenv("OPENAI_MODEL", "gpt-3.5-turbo"),
            messages=[
                {"role": "system", "content": CLASSIFICATION_PROMPT},
                {"role": "user", "content": description},
            ],
            temperature=0.1,
            max_tokens=60,
        )

        content = response.choices[0].message.content.strip()
        result = json.loads(content)

        category = result.get("category", "").lower()
        priority = result.get("priority", "").lower()

        # Validate that the LLM returned allowed values
        if category not in VALID_CATEGORIES:
            category = None
        if priority not in VALID_PRIORITIES:
            priority = None

        return {
            "suggested_category": category,
            "suggested_priority": priority,
        }

    except Exception as e:
        logger.error("LLM classification failed: %s", str(e))
        return fallback
