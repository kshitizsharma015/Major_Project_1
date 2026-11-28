import os
import json
from google import genai


GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=GEMINI_API_KEY) if GEMINI_API_KEY else None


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
    "Third key highlight (e.g., 'Fair price range $540-$660 from trusted seller TechRenew Store')"
  ]
}

Rules:
- buyer_explanation: 2-3 sentences, conversational but factual
- highlights: exactly 3 items, each one sentence, specific to this listing
- No markdown, no extra commentary
"""


def generate_summary(fraud_result: dict, inspector_result: dict, pricing_result: dict) -> dict:
    """
    Generate a buyer-friendly summary from all three agent outputs.
    
    Returns:
        { "buyer_explanation": str, "highlights": list[str] }
    """
    if not client:
        # Fallback when API key not configured
        severity = inspector_result.get("severity", "Unknown")
        recommended = pricing_result.get("fair_price_range", {}).get("recommended_price", 0)
        seller_name = pricing_result.get("seller_trust", {}).get("name", "Unknown Seller")
        fraud_status = fraud_result.get("fraud_status", "Unknown")
        
        explanation = (
            f"This {severity.lower()} product is verified as {fraud_status.lower()}. "
            f"The fair market value is around ${recommended:.2f}, offered by {seller_name}. "
            f"{inspector_result.get('usability_note', '')}"
        )
        
        highlights = [
            f"Verified {fraud_status.lower()} with no duplicate matches found",
            f"Condition: {severity} - {inspector_result.get('usability_note', 'No usability concerns')}",
            f"Fair price range: ${pricing_result.get('fair_price_range', {}).get('min_price', 0):.2f} - "
            f"${pricing_result.get('fair_price_range', {}).get('max_price', 0):.2f} "
            f"from {seller_name} ({pricing_result.get('seller_trust', {}).get('reliability_tier', 'Unknown')} tier)"
        ]
        
        return {"buyer_explanation": explanation, "highlights": highlights}
    
    try:
        input_data = {
            "fraud": fraud_result,
            "inspection": inspector_result,
            "pricing": pricing_result
        }
        
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=[
                CONCIERGE_PROMPT,
                json.dumps(input_data, indent=2)
            ]
        )
        
        text = response.text.strip()
        if text.startswith("```json"):
            text = text[7:-3].strip()
        elif text.startswith("```"):
            text = text[3:-3].strip()
        
        result = json.loads(text)
        
        # Validate
        if "buyer_explanation" not in result or "highlights" not in result:
            raise ValueError("Missing required keys")
        if not isinstance(result["highlights"], list) or len(result["highlights"]) != 3:
            raise ValueError("highlights must be exactly 3 items")
        
        return result
        
    except Exception as e:
        # Graceful fallback
        severity = inspector_result.get("severity", "Unknown")
        recommended = pricing_result.get("fair_price_range", {}).get("recommended_price", 0)
        seller_name = pricing_result.get("seller_trust", {}).get("name", "Unknown Seller")
        fraud_status = fraud_result.get("fraud_status", "Unknown")
        
        explanation = (
            f"This {severity.lower()} product is verified as {fraud_status.lower()}. "
            f"The fair market value is around ${recommended:.2f}, offered by {seller_name}. "
            f"{inspector_result.get('usability_note', '')}"
        )
        
        highlights = [
            f"Verified {fraud_status.lower()} with no duplicate matches found",
            f"Condition: {severity} - {inspector_result.get('usability_note', 'No usability concerns')}",
            f"Fair price range: ${pricing_result.get('fair_price_range', {}).get('min_price', 0):.2f} - "
            f"${pricing_result.get('fair_price_range', {}).get('max_price', 0):.2f} "
            f"from {seller_name} ({pricing_result.get('seller_trust', {}).get('reliability_tier', 'Unknown')} tier)"
        ]
        
        return {"buyer_explanation": explanation, "highlights": highlights}


CHAT_PROMPT = """
You are a helpful shopping concierge. Answer the buyer's question using ONLY the verified listing data provided.

Listing Data:
{listing_data}

Conversation History:
{history}

Current Question: {question}

Rules:
- Answer ONLY based on the listing data above
- If the answer isn't in the data, say "I don't have that information in the verified listing."
- Keep answers concise (1-2 sentences)
- Be helpful but strictly factual
"""


def chat_with_concierge(listing_data: dict, question: str, history: list = None) -> str:
    """
    Answer a buyer's question grounded in the verified listing data.
    
    Args:
        listing_data: Full verified listing JSON
        question: Buyer's question
        history: List of previous {role, content} messages
    
    Returns:
        Plain text answer
    """
    if not client:
        return "I don't have access to AI chat right now. Please check the verified listing details above."
    
    try:
        history_str = ""
        if history:
            for msg in history[-5:]:  # Last 5 messages
                history_str += f"{msg.get('role', 'user')}: {msg.get('content', '')}\n"
        
        prompt = CHAT_PROMPT.format(
            listing_data=json.dumps(listing_data, indent=2),
            history=history_str or "(no previous messages)",
            question=question
        )
        
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=prompt
        )
        
        return response.text.strip()
        
    except Exception as e:
        return f"Sorry, I couldn't process that question: {str(e)}"