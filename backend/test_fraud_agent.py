#!/usr/bin/env python
"""
Test script for Fraud & Authenticity Agent.
Run this from the backend directory.
"""
import os
import sys
sys.path.insert(0, os.path.dirname(__file__))

from agents.fraud_agent import run_fraud_agent


def test_fraud_agent():
    image_path = os.path.join(os.path.dirname(__file__), "uploads", "test_product.jpg")
    
    print("=" * 60)
    print("FRAUD AGENT TEST")
    print("=" * 60)
    
    # First run - should be Authentic (new image)
    print("\n[Run 1] First analysis of test image...")
    result1 = run_fraud_agent(image_path)
    print(f"  fraud_status: {result1['fraud_status']}")
    print(f"  fraud_reason: {result1['fraud_reason']}")
    print(f"  exif_present: {result1['exif_present']}")
    
    assert result1["fraud_status"] == "Authentic", f"Expected Authentic, got {result1['fraud_status']}"
    print("  [OK] PASS: First run returns Authentic")
    
    # Second run - should be Flagged Duplicate
    print("\n[Run 2] Second analysis of same image...")
    result2 = run_fraud_agent(image_path)
    print(f"  fraud_status: {result2['fraud_status']}")
    print(f"  fraud_reason: {result2['fraud_reason']}")
    print(f"  exif_present: {result2['exif_present']}")
    
    assert result2["fraud_status"] == "Flagged Duplicate", f"Expected Flagged Duplicate, got {result2['fraud_status']}"
    print("  [OK] PASS: Second run returns Flagged Duplicate")
    
    print("\n" + "=" * 60)
    print("ALL TESTS PASSED")
    print("=" * 60)


if __name__ == "__main__":
    test_fraud_agent()