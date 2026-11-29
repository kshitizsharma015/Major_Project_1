import os
import json
from agents.gemini_client import client, detect_mime_type, generate_with_fallback


INSPECTOR_PROMPT = """
You are a strict, professional product condition inspector for a used/refurbished electronics & goods marketplace.
Examine ALL provided product photos very carefully for any physical damage, wear, or defects.

Return ONLY valid JSON with this exact schema:
{
  "defects_detected": ["scratch", "dent", "screen crack", "discoloration", "missing button", "cable fray", "stain", "corrosion", "body_dent", "back_glass_crack", "camera_lens_damage", "port_damage", "battery_swelling"],
  "severity": "None / Like New" | "Minor Cosmetic" | "Moderate Damage" | "Functional Risk",
  "affects_usability": true | false,
  "usability_note": "One sentence explaining how the condition affects daily use."
}

Strict Rules:
- defects_detected: array of strings using ONLY terms from the example list above (exact spelling, lowercase).
- If you see ANY cracked/shattered glass on the front screen, include "screen crack" and set severity to "Functional Risk" and affects_usability to true.
- If you see ANY cracked/shattered back glass, include "back_glass_crack" and set severity to at least "Moderate Damage".
- If you see dents, scuffs, deep scratches, or damaged ports/camera lenses, you MUST list them and NEVER return "None / Like New".
- severity MUST be exactly one of: "None / Like New", "Minor Cosmetic", "Moderate Damage", "Functional Risk".
- Only use "None / Like New" when the product is genuinely clean and undamaged with defects_detected = [].
- usability_note: exactly one factual sentence in plain English.
"""


def _extract_json(text: str) -> dict:
    cleaned = text.strip()
    if cleaned.startswith("```json"):
        cleaned = cleaned[7:-3].strip()
    elif cleaned.startswith("```"):
        cleaned = cleaned[3:-3].strip()
    return json.loads(cleaned)


def run_inspector_agent(image_path: str | list[str]) -> dict:
    """
    Run the Visual Inspector Agent on one or more product images.
    """
    paths = [image_path] if isinstance(image_path, str) else list(image_path)
    paths = [p for p in paths if p and os.path.exists(p)]
    if not paths:
        raise FileNotFoundError(f"Image not found: {image_path}")

    if not client:
        return {
            "defects_detected": [],
            "severity": "None / Like New",
            "affects_usability": False,
            "usability_note": "Gemini API key not configured; visual inspection skipped."
        }

    try:
        contents = [INSPECTOR_PROMPT]
        for path in paths:
            with open(path, "rb") as f:
                image_bytes = f.read()
            contents.append({
                "inline_data": {"mime_type": detect_mime_type(path), "data": image_bytes}
            })

        response = generate_with_fallback(contents)
        result = _extract_json(response.text)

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
            result["affects_usability"] = bool(result["affects_usability"])

        # Normalize defect strings and enforce consistent severity when defects are found
        result["defects_detected"] = [str(d).strip().lower() for d in result["defects_detected"] if str(d).strip()]
        if result["defects_detected"] and result["severity"] == "None / Like New":
            result["severity"] = "Minor Cosmetic"

        return result

    except Exception as e:
        return {
            "defects_detected": [],
            "severity": "None / Like New",
            "affects_usability": False,
            "usability_note": f"Analysis failed: {str(e)}"
        }
