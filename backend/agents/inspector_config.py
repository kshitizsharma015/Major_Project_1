"""
Inspector Agent Configuration
Centralized settings for the Visual Inspector Agent.
"""

# Valid defect types the agent can detect
DEFECT_TYPES = [
    "scratch",
    "dent",
    "screen crack",
    "discoloration",
    "missing button",
    "cable fray",
    "stain",
    "corrosion"
]

# Valid severity levels (ordered by increasing severity)
SEVERITY_LEVELS = [
    "None / Like New",
    "Minor Cosmetic",
    "Moderate Damage",
    "Functional Risk"
]

# Model configuration
INSPECTOR_MODEL = "gemini-2.5-flash"
INSPECTOR_TEMPERATURE = 0.1
INSPECTOR_MAX_TOKENS = 500

# Fallback response when API unavailable
FALLBACK_RESPONSE = {
    "defects_detected": [],
    "severity": "None / Like New",
    "affects_usability": False,
    "usability_note": "Product appears in pristine condition with no visible defects."
}