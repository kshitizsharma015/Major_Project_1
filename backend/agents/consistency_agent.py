import os
import json
from google import genai


GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=GEMINI_API_KEY) if GEMINI_API_KEY else None


CONSISTENCY_PROMPT = """
You are an expert product image consistency checker. You are given up to 3 photos of the same product from different angles:
- Image 1: Front view
- Image 2: Back view  
- Image 3: Sides / Ports view

Analyze ALL images together and respond with JSON only:

{
  "angles_detected": ["front", "back", "sides_ports"],
  "missing_angles": [],
  "consistency_verified": true,
  "consistency_note": "All three angles show the same product with consistent color, model, and physical form factor."
}

Rules:
- angles_detected: list of strings from ["front", "back", "sides_ports"] that are actually visible/present in the uploaded images
- missing_angles: list of strings from ["front", "back", "sides_ports"] that are NOT present
- consistency_verified: boolean - true if color, model, and physical form factor match across all images
- consistency_note: brief explanation of findings (e.g., "All angles show same iPhone 14 Pro Max in Space Black", or "Back view shows different model than front view")

If only 1 image is provided, angles_detected contains just that angle, missing_angles contains the other two, and consistency_verified is true (single image cannot be inconsistent).
If images show different products, colors, or form factors, consistency_verified is false and explain in consistency_note.
"""


def analyze_images_consistency(images: dict) -> dict:
    """
    Analyze consistency across multiple product images from different angles.
    
    Args:
        images: dict with keys "front", "back", "sides_ports" mapping to image file paths
                Missing keys mean that angle was not uploaded.
    
    Returns:
        {
            "angles_detected": list[str],
            "missing_angles": list[str],
            "consistency_verified": bool,
            "consistency_note": str
        }
    """
    all_angles = ["front", "back", "sides_ports"]
    detected = [angle for angle in all_angles if angle in images and images[angle]]
    missing = [angle for angle in all_angles if angle not in images or not images[angle]]
    
    if not client:
        return {
            "angles_detected": detected,
            "missing_angles": missing,
            "consistency_verified": True,
            "consistency_note": "Gemini API key not configured - consistency check skipped"
        }
    
    try:
        # If only one image, no consistency check needed
        if len(detected) <= 1:
            return {
                "angles_detected": detected,
                "missing_angles": missing,
                "consistency_verified": True,
                "consistency_note": "Single image uploaded - cannot verify cross-angle consistency"
            }
    
        # Build content with all images
        contents = [CONSISTENCY_PROMPT]
        for angle in all_angles:
            if angle in images and images[angle]:
                with open(images[angle], "rb") as f:
                    image_bytes = f.read()
                contents.append({
                    "inline_data": {"mime_type": "image/jpeg", "data": image_bytes}
                })
        
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=contents
        )
        
        text = response.text.strip()
        if text.startswith("```json"):
            text = text[7:-3].strip()
        elif text.startswith("```"):
            text = text[3:-3].strip()
        
        result = json.loads(text)
        
        # Validate schema
        if "angles_detected" not in result:
            result["angles_detected"] = detected
        if "missing_angles" not in result:
            result["missing_angles"] = missing
        if "consistency_verified" not in result:
            result["consistency_verified"] = False
        if "consistency_note" not in result:
            result["consistency_note"] = "Analysis completed"
        
        return result
        
    except Exception as e:
        return {
            "angles_detected": detected,
            "missing_angles": missing,
            "consistency_verified": False,
            "consistency_note": f"Analysis failed: {str(e)}"
        }