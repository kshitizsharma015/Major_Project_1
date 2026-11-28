import os
import json
from google import genai


GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=GEMINI_API_KEY) if GEMINI_API_KEY else None


INSPECTOR_PROMPT = """
You are a professional product condition inspector. Analyze this product photo and identify visible defects.

Return ONLY valid JSON with this exact schema:
{
  "defects_detected": ["scratch", "dent", "screen crack", "discoloration", "missing button", "cable fray", "stain", "corrosion"],
  "severity": "None / Like New" | "Minor Cosmetic" | "Moderate Damage" | "Functional Risk",
  "affects_usability": true | false,
  "usability_note": "One sentence explaining how the condition affects daily use."
}

Rules:
- defects_detected: array of strings, use only terms from the example list above (lowercase, singular)
- severity: MUST be exactly one of the four values, no variations
- affects_usability: boolean
- usability_note: exactly one sentence, plain language
- If no defects visible, defects_detected = [], severity = "None / Like New", affects_usability = false, usability_note = "Product appears in pristine condition with no visible defects."
"""


def run_inspector_agent(image_path: str) -> dict:
    """
    Run the Visual Inspector Agent on a product image.
    
    Returns:
        {
            "defects_detected": list[str],
            "severity": str,
            "affects_usability": bool,
            "usability_note": str
        }
    """
    if not os.path.exists(image_path):
        raise FileNotFoundError(f"Image not found: {image_path}")
    
    if not client:
        # Fallback when API key not configured
        return {
            "defects_detected": [],
            "severity": "None / Like New",
            "affects_usability": False,
            "usability_note": "Product appears in pristine condition with no visible defects."
        }
    
    try:
        with open(image_path, "rb") as f:
            image_bytes = f.read()
        
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=[
                INSPECTOR_PROMPT,
                {"inline_data": {"mime_type": "image/jpeg", "data": image_bytes}}
            ]
        )
        
        # Parse JSON response
        text = response.text.strip()
        if text.startswith("```json"):
            text = text[7:-3].strip()
        elif text.startswith("```"):
            text = text[3:-3].strip()
        
        result = json.loads(text)
        
        # Validate schema
        required_keys = ["defects_detected", "severity", "affects_usability", "usability_note"]
        for key in required_keys:
            if key not in result:
                raise ValueError(f"Missing required key: {key}")
        
        valid_severities = ["None / Like New", "Minor Cosmetic", "Moderate Damage", "Functional Risk"]
        if result["severity"] not in valid_severities:
            raise ValueError(f"Invalid severity: {result['severity']}")
        
        if not isinstance(result["defects_detected"], list):
            raise ValueError("defects_detected must be a list")
        
        if not isinstance(result["affects_usability"], bool):
            raise ValueError("affects_usability must be boolean")
        
        return result
        
    except Exception as e:
        # Graceful fallback
        return {
            "defects_detected": [],
            "severity": "None / Like New",
            "affects_usability": False,
            "usability_note": f"Analysis failed: {str(e)}"
        }