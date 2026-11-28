import os
import json
from google import genai


GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=GEMINI_API_KEY) if GEMINI_API_KEY else None


DISPUTE_PROMPT = """
You are an expert dispute resolution analyst for TrustLens AI e-commerce.

You are comparing TWO product images side by side:
- IMAGE 1: The ORIGINAL verified listing image (what the seller claimed to sell)
- IMAGE 2: The item the BUYER received (the buyer's upload)

Analyze both images carefully and determine:
1. Are they the same product?
2. Does the received item match the condition described in the original listing?
3. Is there NEW damage on the received item that was NOT present in the original?
4. Is the buyer's claim reasonable?

Return ONLY valid JSON:
{
  "verdict": "Resolved in Buyer Favor" | "Resolved in Seller Favor" | "Inconclusive",
  "new_damage_detected": true | false,
  "explanation": "Brief factual explanation of what the images show and whether the dispute is valid",
  "recommended_action": "Refund" | "Partial Refund" | "Return & Replace" | "No Action" | "Request More Evidence"
}

Rules:
- verdict: "Resolved in Buyer Favor" if received item is significantly worse/different, "Resolved in Seller Favor" if received matches original, "Inconclusive" if unclear
- new_damage_detected: true if visible damage exists in image 2 but not image 1
- explanation: factual, reference specific visual evidence
- recommended_action: based on severity of discrepancy
"""


def run_dispute_agent(original_image_path: str, received_image_path: str, buyer_claim: str = "") -> dict:
    """
    Compare original listing image vs received item image via Gemini Vision.
    
    Returns:
        {
            "verdict": str,
            "new_damage_detected": bool,
            "explanation": str,
            "recommended_action": str
        }
    """
    if not os.path.exists(original_image_path):
        raise FileNotFoundError(f"Original image not found: {original_image_path}")
    if not os.path.exists(received_image_path):
        raise FileNotFoundError(f"Received image not found: {received_image_path}")
    
    if not client:
        # Fallback when API key not configured
        return {
            "verdict": "Inconclusive",
            "new_damage_detected": False,
            "explanation": "Gemini API key not configured. Cannot perform image comparison.",
            "recommended_action": "Request More Evidence"
        }
    
    try:
        with open(original_image_path, "rb") as f:
            original_bytes = f.read()
        with open(received_image_path, "rb") as f:
            received_bytes = f.read()
        
        prompt = DISPUTE_PROMPT
        if buyer_claim:
            prompt += f"\nBuyer's claim: {buyer_claim}"
        
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=[
                prompt,
                {"inline_data": {"mime_type": "image/jpeg", "data": original_bytes}},
                {"inline_data": {"mime_type": "image/jpeg", "data": received_bytes}}
            ]
        )
        
        text = response.text.strip()
        if text.startswith("```json"):
            text = text[7:-3].strip()
        elif text.startswith("```"):
            text = text[3:-3].strip()
        
        result = json.loads(text)
        
        # Validate schema
        required_keys = ["verdict", "new_damage_detected", "explanation", "recommended_action"]
        for key in required_keys:
            if key not in result:
                raise ValueError(f"Missing required key: {key}")
        
        valid_verdicts = ["Resolved in Buyer Favor", "Resolved in Seller Favor", "Inconclusive"]
        valid_actions = ["Refund", "Partial Refund", "Return & Replace", "No Action", "Request More Evidence"]
        
        if result["verdict"] not in valid_verdicts:
            result["verdict"] = "Inconclusive"
        if not isinstance(result["new_damage_detected"], bool):
            result["new_damage_detected"] = False
        if result["recommended_action"] not in valid_actions:
            result["recommended_action"] = "Request More Evidence"
        
        return result
        
    except Exception as e:
        return {
            "verdict": "Inconclusive",
            "new_damage_detected": False,
            "explanation": f"Dispute analysis failed: {str(e)}",
            "recommended_action": "Request More Evidence"
        }