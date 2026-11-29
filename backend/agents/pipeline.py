import os
import json
import uuid
import hashlib
from datetime import datetime
from typing import Dict, Any

# Import all agents
from agents.fraud_agent import run_fraud_agent
from agents.inspector_agent import run_inspector_agent
from agents.pricing_trust_agent import run_pricing_trust_agent
from agents.concierge_agent import generate_summary
from agents.consistency_agent import analyze_images_consistency


LISTINGS_FILE = os.path.join(os.path.dirname(__file__), "..", "data", "listings.json")


def _load_listings() -> list:
    if os.path.exists(LISTINGS_FILE):
        with open(LISTINGS_FILE, "r") as f:
            return json.load(f)
    return []


def _to_upload_url(path: str | None) -> str | None:
    """Convert a local upload file path to a /uploads/<filename> URL path."""
    if not path:
        return None
    filename = os.path.basename(path.replace("\\", "/"))
    return f"/uploads/{filename}"


def _save_listings(listings: list) -> None:
    with open(LISTINGS_FILE, "w") as f:
        json.dump(listings, f, indent=2)


def run_full_pipeline(
    image_paths: dict,
    product_name: str,
    category: str,
    base_price: float,
    seller_id: str,
    session_code: str = None
) -> Dict[str, Any]:
    """
    Orchestrate all 5 agents sequentially and save the result.
    
    Args:
        image_paths: dict with keys "front", "back", "sides_ports" mapping to file paths
                     Missing keys mean that angle was not uploaded.
    
    Returns the complete listing with listing_id.
    """
    listing_id = f"LST-{uuid.uuid4().hex[:8].upper()}"
    
    # Build images dict for consistency agent
    images = {angle: path for angle, path in image_paths.items() if path}
    
    # Use front image (or first available) for single-image agents
    primary_image = images.get("front") or images.get("back") or images.get("sides_ports") or list(images.values())[0] if images else None
    
    # Agent 1: Fraud & Authenticity
    fraud_result = run_fraud_agent(primary_image, session_code=session_code)
    
    # Agent 2: Visual Inspector (analyze all uploaded angles so damage on back/sides is never missed)
    all_uploaded_images = [path for path in images.values() if path]
    inspector_result = run_inspector_agent(all_uploaded_images)
    
    # Get defects from inspector for repair cost calculation
    defects = inspector_result.get("defects_detected", [])
    
    # Agent 3: Pricing & Seller Trust
    pricing_result = run_pricing_trust_agent(base_price, inspector_result["severity"], seller_id, defects=defects)
    
    # Agent 4: Multi-Angle Consistency
    consistency_result = analyze_images_consistency(images)
    
    # Agent 5: Concierge Summary
    concierge_result = generate_summary(fraud_result, inspector_result, pricing_result)
    
    # Build complete listing
    verified_at = datetime.utcnow().isoformat() + "Z"
    
    # Generate verification_hash from listing_id + timestamp + image hash
    image_hash_input = primary_image or ""
    hash_input = f"{listing_id}{verified_at}{image_hash_input}"
    verification_hash = hashlib.sha256(hash_input.encode()).hexdigest()
    
    listing = {
        "listing_id": listing_id,
        "created_at": verified_at,
        "verified_at": verified_at,
        "verification_hash": verification_hash,
        "product_name": product_name,
        "category": category,
        "base_price": base_price,
        "seller_id": seller_id,
        "image_paths": image_paths,
        "image_path": primary_image,
        "primary_image_url": _to_upload_url(primary_image),
        "image_urls": {angle: _to_upload_url(path) for angle, path in image_paths.items() if path},
        "fraud_analysis": fraud_result,
        "inspection": {
            **inspector_result,
            "proof_of_possession": fraud_result.get("proof_of_possession", {
                "expected_code": "",
                "detected_text": "",
                "verified": False,
                "note": "No session code provided"
            })
        },
        "consistency": consistency_result,
        "pricing_trust": pricing_result,
        "repair_matrix": pricing_result.get("repair_matrix", {}),
        "refurbished_grade": pricing_result.get("refurbished_grade", {}),
        "concierge_summary": concierge_result
    }
    
    # Save to listings.json
    listings = _load_listings()
    listings.append(listing)
    _save_listings(listings)
    
    return listing


def get_all_listings() -> list:
    """Get all saved listings."""
    return _load_listings()


def get_listing_by_id(listing_id: str) -> Dict[str, Any] | None:
    """Get a specific listing by ID."""
    listings = _load_listings()
    for listing in listings:
        if listing["listing_id"] == listing_id:
            return listing
    return None