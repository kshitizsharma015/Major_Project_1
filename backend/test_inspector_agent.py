#!/usr/bin/env python
"""
Test script for Visual Inspector Agent.
Run this from the backend directory.
"""
import os
import sys
import json
sys.path.insert(0, os.path.dirname(__file__))

from agents.inspector_agent import run_inspector_agent


def test_inspector_agent():
    image_path = os.path.join(os.path.dirname(__file__), "uploads", "test_product.jpg")
    
    print("=" * 60)
    print("VISUAL INSPECTOR AGENT TEST")
    print("=" * 60)
    
    print("\n[Run] Analyzing test image...")
    result = run_inspector_agent(image_path)
    
    print(f"\nValidated JSON Output:")
    print(json.dumps(result, indent=2))
    
    # Validate schema
    required_keys = ["defects_detected", "severity", "affects_usability", "usability_note"]
    for key in required_keys:
        assert key in result, f"Missing required key: {key}"
    
    valid_severities = ["None / Like New", "Minor Cosmetic", "Moderate Damage", "Functional Risk"]
    assert result["severity"] in valid_severities, f"Invalid severity: {result['severity']}"
    
    assert isinstance(result["defects_detected"], list), "defects_detected must be a list"
    assert isinstance(result["affects_usability"], bool), "affects_usability must be boolean"
    assert isinstance(result["usability_note"], str), "usability_note must be string"
    assert len(result["usability_note"].strip()) > 0, "usability_note must not be empty"
    
    print("\n" + "=" * 60)
    print("ALL TESTS PASSED - Schema validation successful")
    print("=" * 60)


if __name__ == "__main__":
    test_inspector_agent()