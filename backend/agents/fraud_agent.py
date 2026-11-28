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

PROOF_OF_POSSESSION_PROMPT = """
Check if this image contains a visible handwritten or printed code "{expected_code}" on a sticky note, piece of paper, or label next to or on the product.

This is a proof-of-possession check. The code should be handwritten or printed on physical paper/sticky note placed near the product.

Respond with JSON only:
{
  "detected_text": "text found on the sticky note/paper (or empty string if none)",
  "verified": true | false,
  "note": "brief explanation"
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


def verify_proof_of_possession(image_path: str, expected_code: str) -> dict:
    """
    Verify proof of possession by checking if expected_code appears on a sticky note or paper in the image.
    
    Returns:
        {
            "expected_code": str,
            "detected_text": str,
            "verified": bool,
            "note": str
        }
    """
    if not client:
        return {
            "expected_code": expected_code,
            "detected_text": "",
            "verified": False,
            "note": "Gemini API key not configured"
        }
    
    try:
        with open(image_path, "rb") as f:
            image_bytes = f.read()
        
        prompt = PROOF_OF_POSSESSION_PROMPT.format(expected_code=expected_code)
        
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=[
                prompt,
                {"inline_data": {"mime_type": "image/jpeg", "data": image_bytes}}
            ]
        )
        
        text = response.text.strip()
        if text.startswith("```json"):
            text = text[7:-3].strip()
        elif text.startswith("```"):
            text = text[3:-3].strip()
        
        result = json.loads(text)
        result["expected_code"] = expected_code
        return result
    except Exception as e:
        return {
            "expected_code": expected_code,
            "detected_text": "",
            "verified": False,
            "note": f"Analysis failed: {str(e)}"
        }


def run_fraud_agent(image_path: str, session_code: str = None) -> dict:
    """
    Run the Fraud & Authenticity Agent on an image.
    
    Returns:
        {
            "fraud_status": "Authentic" | "Suspicious" | "Flagged Duplicate",
            "fraud_reason": str,
            "exif_present": bool,
            "proof_of_possession": {
                "expected_code": str,
                "detected_text": str,
                "verified": bool,
                "note": str
            }
        }
    """
    # Step 1: Check EXIF and perceptual hash
    local_result = check_image_authenticity(image_path)
    
    if local_result["is_duplicate"]:
        return {
            "fraud_status": "Flagged Duplicate",
            "fraud_reason": f"Perceptual hash matches existing upload (distance <= 5). phash: {local_result['phash']}",
            "exif_present": local_result["exif_present"],
            "proof_of_possession": {
                "expected_code": session_code or "",
                "detected_text": "",
                "verified": False,
                "note": "Skipped - image flagged as duplicate"
            }
        }
    
    # Step 2: Run Gemini Vision analysis
    gemini_result = analyze_with_gemini(image_path)
    
    fraud_status = gemini_result["gemini_fraud_status"]
    fraud_reason = gemini_result["gemini_reason"]
    
    result = {
        "fraud_status": fraud_status,
        "fraud_reason": fraud_reason,
        "exif_present": local_result["exif_present"]
    }
    
    # Step 3: Proof of possession check if session code provided
    if session_code:
        result["proof_of_possession"] = verify_proof_of_possession(image_path, session_code)
    else:
        result["proof_of_possession"] = {
            "expected_code": "",
            "detected_text": "",
            "verified": False,
            "note": "No session code provided"
        }
    
    return result