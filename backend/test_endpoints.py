#!/usr/bin/env python
"""
Test script for REST endpoints.
Run this from the backend directory with the server running on port 8000.
"""
import os
import sys
import json
import requests

sys.path.insert(0, os.path.dirname(__file__))

BASE_URL = "http://localhost:8000"


def test_endpoints():
    print("=" * 70)
    print("REST ENDPOINTS TEST")
    print("=" * 70)
    
    # Test 1: Health check
    print("\n[Test 1] Health check")
    resp = requests.get(f"{BASE_URL}/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"
    print("  [OK] PASS: /health returns ok")
    
    # Test 2: GET /api/sellers
    print("\n[Test 2] GET /api/sellers")
    resp = requests.get(f"{BASE_URL}/api/sellers")
    assert resp.status_code == 200
    sellers = resp.json()
    assert "sellers" in sellers
    assert len(sellers["sellers"]) == 3
    print(f"  [OK] PASS: Returns 3 sellers: {list(sellers['sellers'].keys())}")
    
    # Test 3: POST /api/analyze
    print("\n[Test 3] POST /api/analyze")
    image_path = os.path.join(os.path.dirname(__file__), "uploads", "test_product_damaged.jpg")
    with open(image_path, "rb") as f:
        files = {"image": ("test_product_damaged.jpg", f, "image/jpeg")}
        data = {
            "product_name": "iPhone 14 Pro Max 256GB",
            "category": "Electronics",
            "base_price": "1000.0",
            "seller_id": "seller_1"
        }
        resp = requests.post(f"{BASE_URL}/api/analyze", files=files, data=data)
    
    assert resp.status_code == 200, f"Failed: {resp.text}"
    result = resp.json()
    assert result["success"] == True
    listing = result["listing"]
    listing_id = listing["listing_id"]
    print(f"  Created listing: {listing_id}")
    print(f"  Severity: {listing['inspection']['severity']}")
    print(f"  Fraud Status: {listing['fraud_analysis']['fraud_status']}")
    print(f"  Recommended Price: ${listing['pricing_trust']['fair_price_range']['recommended_price']}")
    print(f"  Seller: {listing['pricing_trust']['seller_trust']['name']}")
    print(f"  Buyer Explanation: {listing['concierge_summary']['buyer_explanation'][:80]}...")
    print("  [OK] PASS: Analysis complete with all 4 agents")
    
    # Test 4: GET /api/listings
    print("\n[Test 4] GET /api/listings")
    resp = requests.get(f"{BASE_URL}/api/listings")
    assert resp.status_code == 200
    listings = resp.json()["listings"]
    assert len(listings) >= 1
    print(f"  [OK] PASS: Returns {len(listings)} listing(s)")
    
    # Test 5: GET /api/listings/{listing_id}
    print("\n[Test 5] GET /api/listings/{listing_id}")
    resp = requests.get(f"{BASE_URL}/api/listings/{listing_id}")
    assert resp.status_code == 200
    full_listing = resp.json()
    assert full_listing["listing_id"] == listing_id
    assert "fraud_analysis" in full_listing
    assert "inspection" in full_listing
    assert "pricing_trust" in full_listing
    assert "concierge_summary" in full_listing
    print("  [OK] PASS: Full listing retrieved with all agent outputs")
    
    # Test 6: POST /api/chat
    print("\n[Test 6] POST /api/chat")
    data = {
        "listing_id": listing_id,
        "question": "What defects were found?",
        "history": "[]"
    }
    resp = requests.post(f"{BASE_URL}/api/chat", data=data)
    assert resp.status_code == 200
    chat_result = resp.json()
    assert "answer" in chat_result
    print(f"  Q: What defects were found?")
    print(f"  A: {chat_result['answer'][:100]}...")
    print("  [OK] PASS: Chat endpoint responds")
    
    # Test 7: Chat with history
    print("\n[Test 7] POST /api/chat with history")
    history = [
        {"role": "user", "content": "What defects were found?"},
        {"role": "assistant", "content": chat_result["answer"]}
    ]
    data = {
        "listing_id": listing_id,
        "question": "Is the screen usable?",
        "history": json.dumps(history)
    }
    resp = requests.post(f"{BASE_URL}/api/chat", data=data)
    assert resp.status_code == 200
    chat_result = resp.json()
    print(f"  Q: Is the screen usable?")
    print(f"  A: {chat_result['answer'][:100]}...")
    print("  [OK] PASS: Chat with history works")
    
    print("\n" + "=" * 70)
    print("ALL ENDPOINT TESTS PASSED")
    print("=" * 70)


if __name__ == "__main__":
    test_endpoints()