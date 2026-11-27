import os
import json
from google import genai
from tools.fraud_tools import check_image_authenticity


GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=GEMINI_API_KEY) if GEMINI_API_KEY else None


FRAUD_PROMPT = """
Analyze this product image for signs of:
1. Stock photo watermarks (Shutterstock, Getty Images, Adobe Stock, etc.)
2. Obvious digital manipulation (cloning, airbrushing, compositing)
3. Screenshots or photos of screens
4. Misleading angles hiding defects

Respond with JSON only:
{
  "gemini_fraud_status": "Authentic" | "Suspicious",
  "gemini_reason": "brief explanation"
}
"""


def analyze_with_gemini(image_path: str) -> dict:
    """Use Gemini Vision to check for stock photos and manipulation."""
    if not client:
        return {
            "gemini_fraud_status": "Authentic",
            "gemini_reason": "Gemini API key not configured"
        }
    
    try:
        with open(image_path, "rb") as f:
            image_bytes = f.read()
        
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=[
                FRAUD_PROMPT,
                {"inline_data": {"mime_type": "image/jpeg", "data": image_bytes}}
            ]
        )
        
        # Parse JSON response
        text = response.text.strip()
        if text.startswith("```json"):
            text = text[7:-3].strip()
        elif text.startswith("```"):
            text = text[3:-3].strip()
        
        return json.loads(text)
    except Exception as e:
        return {
            "gemini_fraud_status": "Authentic",
            "gemini_reason": f"Gemini analysis failed: {str(e)}"
        }


def run_fraud_agent(image_path: str) -> dict:
    """
    Run the Fraud & Authenticity Agent on an image.
    
    Returns:
        {
            "fraud_status": "Authentic" | "Suspicious" | "Flagged Duplicate",
            "fraud_reason": str,
            "exif_present": bool
        }
    """
    # Step 1: Check EXIF and perceptual hash
    local_result = check_image_authenticity(image_path)
    
    if local_result["is_duplicate"]:
        return {
            "fraud_status": "Flagged Duplicate",
            "fraud_reason": f"Perceptual hash matches existing upload (distance <= 5). phash: {local_result['phash']}",
            "exif_present": local_result["exif_present"]
        }
    
    # Step 2: Run Gemini Vision analysis
    gemini_result = analyze_with_gemini(image_path)
    
    fraud_status = gemini_result["gemini_fraud_status"]
    fraud_reason = gemini_result["gemini_reason"]
    
    return {
        "fraud_status": fraud_status,
        "fraud_reason": fraud_reason,
        "exif_present": local_result["exif_present"]
    }