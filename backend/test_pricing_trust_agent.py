#!/usr/bin/env python
"""
Test script for Pricing & Seller Trust Agent.
Run this from the backend directory.
"""
import os
import sys
sys.path.insert(0, os.path.dirname(__file__))

from agents.pricing_trust_agent import run_pricing_trust_agent


def test_pricing_trust_agent():
    print("=" * 70)
    print("PRICING & SELLER TRUST AGENT TEST")
    print("=" * 70)
    
    base_price = 1000.0
    severity = "Moderate Damage"
    expected_multiplier = 0.60
    expected_recommended = round(base_price * expected_multiplier, 2)  # 600.0
    expected_min = round(expected_recommended * 0.9, 2)  # 540.0
    expected_max = round(expected_recommended * 1.1, 2)  # 660.0
    
    print(f"\n[Test 1] Price calculation for base_price=${base_price}, severity='{severity}'")
    result = run_pricing_trust_agent(base_price, severity, "seller_1")
    
    price = result["fair_price_range"]
    print(f"  min_price: ${price['min_price']}")
    print(f"  recommended_price: ${price['recommended_price']}")
    print(f"  max_price: ${price['max_price']}")
    print(f"  depreciation_multiplier: {price['depreciation_multiplier']}")
    
    assert price["min_price"] == expected_min, f"Expected min ${expected_min}, got ${price['min_price']}"
    assert price["recommended_price"] == expected_recommended, f"Expected recommended ${expected_recommended}, got ${price['recommended_price']}"
    assert price["max_price"] == expected_max, f"Expected max ${expected_max}, got ${price['max_price']}"
    assert price["depreciation_multiplier"] == expected_multiplier
    print("  [OK] PASS: Price math correct")
    
    # Test all 3 sellers
    print("\n[Test 2] Seller trust lookup for all 3 sellers")
    sellers = ["seller_1", "seller_2", "seller_3"]
    expected_trust_scores = {"seller_1": 94, "seller_2": 72, "seller_3": 41}
    expected_tiers = {"seller_1": "Excellent", "seller_2": "Good", "seller_3": "Poor"}
    
    for sid in sellers:
        seller = result["seller_trust"] if sid == "seller_1" else run_pricing_trust_agent(base_price, severity, sid)["seller_trust"]
        print(f"  {sid}: {seller['name']} - Trust: {seller['trust_score']}, Tier: {seller['reliability_tier']}, Accuracy: {seller['accuracy_rate_pct']}%")
        assert seller["trust_score"] == expected_trust_scores[sid], f"Trust score mismatch for {sid}"
        assert seller["reliability_tier"] == expected_tiers[sid], f"Tier mismatch for {sid}"
    
    print("  [OK] PASS: All 3 sellers loaded correctly")
    
    # Test different severities
    print("\n[Test 3] Price calculation for all severity levels")
    severities = ["None / Like New", "Minor Cosmetic", "Moderate Damage", "Functional Risk"]
    expected_multipliers = {"None / Like New": 0.90, "Minor Cosmetic": 0.78, "Moderate Damage": 0.60, "Functional Risk": 0.35}
    
    for sev in severities:
        result = run_pricing_trust_agent(base_price, sev, "seller_1")
        price = result["fair_price_range"]
        expected = round(base_price * expected_multipliers[sev], 2)
        assert price["recommended_price"] == expected, f"Severity {sev}: expected ${expected}, got ${price['recommended_price']}"
        print(f"  {sev}: multiplier={price['depreciation_multiplier']}, recommended=${price['recommended_price']}")
    
    print("  [OK] PASS: All severity levels calculate correctly")
    
    # Test invalid inputs
    print("\n[Test 4] Error handling for invalid inputs")
    try:
        run_pricing_trust_agent(base_price, "Invalid Severity", "seller_1")
        assert False, "Should have raised ValueError"
    except ValueError as e:
        print(f"  [OK] PASS: Invalid severity raises ValueError")
    
    try:
        run_pricing_trust_agent(base_price, severity, "invalid_seller")
        assert False, "Should have raised ValueError"
    except ValueError as e:
        print(f"  [OK] PASS: Invalid seller_id raises ValueError")
    
    print("\n" + "=" * 70)
    print("ALL TESTS PASSED")
    print("=" * 70)


if __name__ == "__main__":
    test_pricing_trust_agent()