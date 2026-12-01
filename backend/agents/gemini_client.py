import os
from dotenv import load_dotenv
from google import genai

# Always load backend/.env regardless of how uvicorn or scripts are invoked
ENV_PATH = os.path.join(os.path.dirname(__file__), "..", ".env")
load_dotenv(dotenv_path=ENV_PATH)

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=GEMINI_API_KEY) if GEMINI_API_KEY else None

DEFAULT_MODELS = (
    "gemini-3.8-flash",
    "gemini-3.7-flash",
    "gemini-3.5-flash",
    "gemini-3.5-flash-lite",
)


def detect_mime_type(image_path: str) -> str:
    """Return image MIME type from file extension."""
    ext = os.path.splitext(image_path)[1].lower()
    if ext == ".png":
        return "image/png"
    if ext == ".webp":
        return "image/webp"
    if ext == ".gif":
        return "image/gif"
    return "image/jpeg"


def generate_with_fallback(contents, models=DEFAULT_MODELS):
    """Call Gemini generate_content with automatic model fallback on 404/503/429."""
    if not client:
        raise RuntimeError("Gemini API key not configured")

    last_err = None
    for model_name in models:
        try:
            return client.models.generate_content(model=model_name, contents=contents)
        except Exception as exc:
            last_err = exc
            msg = str(exc)
            if any(code in msg for code in ("404", "503", "429", "NOT_FOUND", "UNAVAILABLE")):
                continue
            raise
    raise last_err
