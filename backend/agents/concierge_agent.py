import json
from agents.gemini_client import client, generate_with_fallback


CONCIERGE_PROMPT = """
You are a helpful shopping concierge. Given the verified analysis of a product listing, write a plain-English summary for a buyer.

Input JSON contains:
- fraud_status, fraud_reason, exif_present (from Fraud Agent)
- defects_detected, severity, affects_usability, usability_note (from Inspector Agent)
- fair_price_range (min_price, recommended_price, max_price), seller_trust (name, trust_score, reliability_tier, summary) (from Pricing Trust Agent)

Output ONLY valid JSON:
{
  "buyer_explanation": "2-3 sentences explaining the product condition and value in simple terms.",
  "highlights": [
    "First key highlight (e.g., 'Verified authentic with no duplicate matches')",
    "Second key highlight (e.g., 'Minor cosmetic wear only - screen and functions intact')",
    "Third key highlight (e.g., 'Fair price range ₹45,000-₹55,000 from trusted seller TechRenew Store')"
  ]
}

Rules:
- buyer_explanation: 2-3 sentences, conversational but factual
- highlights: exactly 3 items, each one sentence, specific to this listing
- No markdown, no extra commentary
"""


def _fallback_summary(fraud_result: dict, inspector_result: dict, pricing_result: dict) -> dict:
    severity = inspector_result.get("severity", "Unknown")
    recommended = pricing_result.get("fair_price_range", {}).get("recommended_price", 0)
    min_p = pricing_result.get("fair_price_range", {}).get("min_price", 0)
    max_p = pricing_result.get("fair_price_range", {}).get("max_price", 0)
    seller_name = pricing_result.get("seller_trust", {}).get("name", "Unknown Seller")
    tier = pricing_result.get("seller_trust", {}).get("reliability_tier", "Unknown")
    fraud_status = fraud_result.get("fraud_status", "Unknown")

    explanation = (
        f"This {severity.lower()} product is verified as {fraud_status.lower()}. "
        f"The fair market value is around ₹{recommended:,.2f}, offered by {seller_name}. "
        f"{inspector_result.get('usability_note', '')}"
    )
    highlights = [
        f"Authenticity status: {fraud_status}",
        f"Condition: {severity} — {inspector_result.get('usability_note', 'No usability concerns')}",
        f"Fair price range: ₹{min_p:,.2f} - ₹{max_p:,.2f} from {seller_name} ({tier} tier)"
    ]
    return {"buyer_explanation": explanation, "highlights": highlights}


def generate_summary(fraud_result: dict, inspector_result: dict, pricing_result: dict) -> dict:
    """Generate a buyer-friendly summary from all agent outputs."""
    if not client:
        return _fallback_summary(fraud_result, inspector_result, pricing_result)

    try:
        input_data = {
            "fraud": fraud_result,
            "inspection": inspector_result,
            "pricing": pricing_result
        }
        response = generate_with_fallback([
            CONCIERGE_PROMPT,
            json.dumps(input_data, indent=2)
        ])

        text = response.text.strip()
        if text.startswith("```json"):
            text = text[7:-3].strip()
        elif text.startswith("```"):
            text = text[3:-3].strip()

        result = json.loads(text)
        if "buyer_explanation" not in result or "highlights" not in result:
            raise ValueError("Missing required keys")
        if not isinstance(result["highlights"], list) or len(result["highlights"]) != 3:
            raise ValueError("highlights must be exactly 3 items")
        return result
    except Exception:
        return _fallback_summary(fraud_result, inspector_result, pricing_result)


CHAT_PROMPT = """
You are a helpful shopping concierge for TrustLens AI. Answer the buyer's question using ONLY the verified listing data provided.

Listing Data:
{listing_data}

Conversation History:
{history}

Current Question: {question}

Rules:
- If the user greets you (e.g., "hey", "hi", "hello"), greet them warmly and briefly offer to help with condition, repair costs, fair price in ₹, or seller trust for this listing
- Otherwise, answer ONLY based on the listing data above and format all prices in Indian Rupees (₹)
- If the answer isn't in the data, say "I don't have that information in the verified listing."
- Keep answers concise (1-2 sentences)
- Be helpful but strictly factual
"""


def _fallback_chat_answer(listing_data: dict, question: str) -> str:
    """Grounded deterministic fallback when Gemini API is unavailable."""
    q = question.strip().lower()
    product_name = listing_data.get("product_name", "this product")

    if q in ("hi", "hey", "hello", "hii", "yo") or q.startswith(("hi ", "hey ", "hello ")):
        return f"Hi! I'm TrustLens AI. Ask me anything about {product_name}'s condition, defects, fair price (₹), or seller trust."

    inspection = listing_data.get("inspection", {})
    pricing = listing_data.get("pricing_trust", {}).get("fair_price_range", {})
    seller = listing_data.get("pricing_trust", {}).get("seller_trust", {})
    fraud = listing_data.get("fraud_analysis", {})
    grade = listing_data.get("refurbished_grade", {})
    defects = inspection.get("defects_detected", [])

    if any(k in q for k in ("usability", "daily use", "usable", "damage", "defect", "scratch", "crack", "condition")):
        defect_str = ", ".join(defects) if defects else "no visible defects"
        return (
            f"Condition is {inspection.get('severity', 'Unknown')} (Grade {grade.get('grade', 'N/A')}) "
            f"with {defect_str}. {inspection.get('usability_note', '')}"
        ).strip()

    if any(k in q for k in ("price", "cost", "worth", "fair", "cheap", "expensive", "repair", "rupee", "inr")):
        rec = pricing.get("recommended_price", 0)
        lo = pricing.get("min_price", 0)
        hi = pricing.get("max_price", 0)
        return f"The fair resale price is ₹{rec:,.0f} (range ₹{lo:,.0f}–₹{hi:,.0f}) based on {inspection.get('severity', 'verified')} condition."

    if any(k in q for k in ("trust", "seller", "reliable", "scam", "fraud", "authentic", "legit")):
        return (
            f"{seller.get('name', 'This seller')} has a trust score of {seller.get('trust_score', 'N/A')}/100 "
            f"({seller.get('reliability_tier', 'Unknown')} tier) with {seller.get('accuracy_rate_pct', 0)}% disclosure accuracy, "
            f"and this photo is marked {fraud.get('fraud_status', 'Unknown')}."
        )

    return (
        f"{product_name} is graded {grade.get('grade', 'N/A')} ({inspection.get('severity', 'Unknown')}) "
        f"with a fair price of ₹{pricing.get('recommended_price', 0):,.0f}, sold by {seller.get('name', 'Unknown Seller')}."
    )


def chat_with_concierge(listing_data: dict, question: str, history: list = None) -> str:
    """Answer a buyer's question grounded in the verified listing data."""
    if not client:
        return _fallback_chat_answer(listing_data, question)

    try:
        history_str = ""
        if history:
            for msg in history[-5:]:
                history_str += f"{msg.get('role', 'user')}: {msg.get('content', '')}\n"

        prompt = CHAT_PROMPT.format(
            listing_data=json.dumps(listing_data, indent=2),
            history=history_str or "(no previous messages)",
            question=question
        )
        response = generate_with_fallback(prompt)
        return response.text.strip()
    except Exception:
        return _fallback_chat_answer(listing_data, question)
