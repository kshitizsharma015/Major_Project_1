import os
import json
import uuid
from datetime import datetime
from typing import Dict, Any

# Import all agents
from agents.fraud_agent import run_fraud_agent
from agents.inspector_agent import run_inspector_agent
from agents.pricing_trust_agent import run_pricing_trust_agent
from agents.concierge_agent import generate_summary


LISTINGS_FILE = os.path.join(os.path.dirname(__file__), "..", "data", "listings.json")


def _load_listings() -> list:
    if os.path.exists(LISTINGS_FILE):
        with open(LISTINGS_FILE, "r") as f:
            return json.load(f)
    return []


def _save_listings(listings: list) -> None:
    with open(LISTINGS_FILE, "w") as f:
        json.dump(listings, f, indent=2)


def run_full_pipeline(
    image_path: str,
    product_name: str,
    category: str,
    base_price: float,
    seller_id: str,
    session_code: str = None
) -> Dict[str, Any]:
    """
    Orchestrate all 4 agents sequentially and save the result.
    
    Returns the complete listing with listing_id.
    """
    listing_id = f"LST-{uuid.uuid4().hex[:8].upper()}"
    
    # Agent 1: Fraud & Authenticity
    fraud_result = run_fraud_agent(image_path, session_code=session_code)
    
    # Agent 2: Visual Inspector
    inspector_result = run_inspector_agent(image_path)
    
    # Agent 3: Pricing & Seller Trust
    pricing_result = run_pricing_trust_agent(base_price, inspector_result["severity"], seller_id)
    
    # Agent 4: Concierge Summary
    concierge_result = generate_summary(fraud_result, inspector_result, pricing_result)
    
    # Build complete listing
    listing = {
        "listing_id": listing_id,
        "created_at": datetime.utcnow().isoformat() + "Z",
        "product_name": product_name,
        "category": category,
        "base_price": base_price,
        "seller_id": seller_id,
        "image_path": image_path,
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
        "pricing_trust": pricing_result,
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