from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
import os
import shutil
import uuid
import random
import string
import time

load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

# Import agents and pipeline
import sys
sys.path.insert(0, os.path.dirname(__file__))
from agents.pipeline import run_full_pipeline, get_all_listings, get_listing_by_id
from agents.concierge_agent import chat_with_concierge
from agents.dispute_agent import run_dispute_agent
from tools.pricing_trust_tools import get_seller_trust


app = FastAPI(title="TrustLens AI")

allowed_origins_env = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173")
allowed_origins = [o.strip() for o in allowed_origins_env.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins if "*" not in allowed_origins else ["*"],
    allow_credentials="*" not in allowed_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

uploads_dir = os.path.join(os.path.dirname(__file__), "uploads")
os.makedirs(uploads_dir, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=uploads_dir), name="uploads")

# Session code storage: {code: expiry_timestamp}
session_codes = {}


def generate_session_code():
    """Generate a random 4-character alphanumeric session code."""
    code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=4))
    session_codes[code] = time.time() + 600  # 10 minutes expiry
    return code


@app.get("/api/session-code")
async def get_session_code():
    """Generate a new proof-of-possession session code."""
    code = generate_session_code()
    return {"session_code": code, "expires_in": 600}


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.post("/api/analyze")
async def analyze_listing(
    front_image: UploadFile = File(None),
    back_image: UploadFile = File(None),
    sides_image: UploadFile = File(None),
    product_name: str = Form(...),
    category: str = Form(...),
    base_price: float = Form(...),
    seller_id: str = Form(...),
    session_code: str = Form(None)
):
    """
    Analyze a product listing: upload up to 3 images (front, back, sides), run all 5 agents, save result.
    Backward compatible: at least one image required.
    """
    # Validate at least one image provided
    if not front_image and not back_image and not sides_image:
        raise HTTPException(status_code=400, detail="At least one image (front_image) is required")
    
    # Validate seller_id
    try:
        get_seller_trust(seller_id)
    except ValueError:
        raise HTTPException(status_code=400, detail=f"Invalid seller_id: {seller_id}")
    
    # Validate session_code if provided
    if session_code and session_code not in session_codes:
        raise HTTPException(status_code=400, detail=f"Invalid or expired session_code: {session_code}")
    if session_code and time.time() > session_codes[session_code]:
        del session_codes[session_code]
        raise HTTPException(status_code=400, detail=f"Session code expired: {session_code}")
    
    # Save uploaded images
    image_paths = {}
    for angle, upload_file in [("front", front_image), ("back", back_image), ("sides_ports", sides_image)]:
        if upload_file:
            ext = os.path.splitext(upload_file.filename)[1] or ".jpg"
            filename = f"{uuid.uuid4().hex}_{angle}{ext}"
            image_path = os.path.join(uploads_dir, filename)
            with open(image_path, "wb") as f:
                shutil.copyfileobj(upload_file.file, f)
            image_paths[angle] = image_path
    
    # Run full pipeline in threadpool so sync Gemini calls never block the event loop
    try:
        listing = await run_in_threadpool(
            run_full_pipeline,
            image_paths=image_paths,
            product_name=product_name,
            category=category,
            base_price=base_price,
            seller_id=seller_id,
            session_code=session_code
        )
        return {"success": True, "listing": listing}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/listings")
async def list_listings():
    """Get all analyzed listings."""
    listings = get_all_listings()
    # Return summary for listing cards
    return {
        "listings": [
            {
                "listing_id": l["listing_id"],
                "product_name": l["product_name"],
                "category": l["category"],
                "severity": l["inspection"]["severity"],
                "fraud_status": l["fraud_analysis"]["fraud_status"],
                "recommended_price": l["pricing_trust"]["fair_price_range"]["recommended_price"],
                "seller_name": l["pricing_trust"]["seller_trust"]["name"],
                "created_at": l["created_at"]
            }
            for l in listings
        ]
    }


@app.get("/api/listings/{listing_id}")
async def get_listing(listing_id: str):
    """Get full details of a specific listing."""
    listing = get_listing_by_id(listing_id)
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")

    # Normalize image URLs for backward compatibility with older stored listings
    def _to_upload_url(path: str | None) -> str | None:
        if not path:
            return None
        filename = os.path.basename(path.replace("\\", "/"))
        return f"/uploads/{filename}"

    normalized = dict(listing)
    raw_urls = normalized.get("image_urls") or {}
    if raw_urls:
        normalized["image_urls"] = {
            angle: _to_upload_url(p) for angle, p in raw_urls.items() if p
        }
    elif normalized.get("image_path"):
        normalized["image_urls"] = {"front": _to_upload_url(normalized["image_path"])}

    if not normalized.get("primary_image_url") and normalized.get("image_path"):
        normalized["primary_image_url"] = _to_upload_url(normalized["image_path"])

    return normalized


@app.get("/api/sellers")
async def list_sellers():
    """Get all sellers with trust info."""
    from tools.pricing_trust_tools import _load_sellers
    sellers_data = _load_sellers()
    sellers = {
        sid: {**info, "seller_id": sid}
        for sid, info in sellers_data.get("sellers", {}).items()
    }
    return {"sellers": sellers}


@app.post("/api/admin/reset")
async def reset_demo():
    """Clear all saved listings, perceptual hashes, and uploaded listing images."""
    import json
    data_dir = os.path.join(os.path.dirname(__file__), "data")
    for fname in ("listings.json", "uploaded_hashes.json"):
        fpath = os.path.join(data_dir, fname)
        with open(fpath, "w") as f:
            json.dump([], f)

    for entry in os.listdir(uploads_dir):
        if entry.startswith("test_product"):
            continue
        entry_path = os.path.join(uploads_dir, entry)
        if os.path.isfile(entry_path):
            os.remove(entry_path)

    session_codes.clear()
    return {"success": True, "message": "Demo data reset"}


@app.post("/api/chat")
async def chat_concierge(
    listing_id: str = Form(...),
    question: str = Form(...),
    history: str = Form("[]")  # JSON string of history array
):
    """
    Chat with the concierge about a specific listing.
    """
    listing = get_listing_by_id(listing_id)
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    
    import json
    try:
        history_list = json.loads(history)
    except json.JSONDecodeError:
        history_list = []
    
    answer = await run_in_threadpool(chat_with_concierge, listing, question, history_list)
    
    return {"answer": answer}


@app.post("/api/dispute")
async def file_dispute(
    listing_id: str = Form(...),
    received_image: UploadFile = File(...),
    buyer_claim: str = Form(...)
):
    """
    File a dispute: compare original vs received image via Gemini Vision.
    """
    listing = get_listing_by_id(listing_id)
    if not listing:
        raise HTTPException(status_code=404, detail="Listing not found")
    
    # Get original image path from listing
    original_path = listing.get("image_path")
    if original_path and not os.path.exists(original_path):
        candidate = os.path.join(uploads_dir, os.path.basename(original_path.replace("\\", "/")))
        if os.path.exists(candidate):
            original_path = candidate
    if not original_path or not os.path.exists(original_path):
        raise HTTPException(status_code=400, detail="Original listing image not found")
    
    # Save received image
    recv_ext = os.path.splitext(received_image.filename)[1] or ".jpg"
    recv_filename = f"dispute_recv_{uuid.uuid4().hex}{recv_ext}"
    recv_path = os.path.join(uploads_dir, recv_filename)
    with open(recv_path, "wb") as f:
        shutil.copyfileobj(received_image.file, f)
    
    # Run dispute agent in threadpool
    try:
        result = await run_in_threadpool(run_dispute_agent, original_path, recv_path, buyer_claim)
        return {"success": True, "dispute": result, "listing_id": listing_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)