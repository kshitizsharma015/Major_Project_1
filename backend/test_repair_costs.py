#!/usr/bin/env python
"""
Unit test for repair cost matrix and refurbished grade assignment.
Run this from the backend directory.
"""
import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

from tools.pricing_trust_tools import calculate_repair_costs, assign_refurbished_grade


def test_repair_costs_and_grade():
    print("=" * 60)
    print("REPAIR COST & REFURBISHED GRADE UNIT TESTS")
    print("=" * 60)
    
    # Test 1: No defects → Grade A, $0 repair
    result = calculate_repair_costs([])
    grade = assign_refurbished_grade([], 'None / Like New')
    assert result["total_estimated_repair_min"] == 0
    assert result["total_estimated_repair_max"] == 0
    assert result["repair_matrix"] == []
    assert grade["grade"] == "A"
    assert grade["label"] == "Like New / Excellent"
    print("  PASSED Test 1: No defects -> Grade A, $0 repair")
    
    # Test 2: Cosmetic defects -> Grade B
    result = calculate_repair_costs(['scratch', 'dent'])
    grade = assign_refurbished_grade(['scratch', 'dent'], 'Minor Cosmetic')
    assert result["total_estimated_repair_min"] == 70  # 20 + 50
    assert result["total_estimated_repair_max"] == 230  # 80 + 150
    assert len(result["repair_matrix"]) == 2
    assert grade["grade"] == "B"
    assert grade["label"] == "Good / Cosmetic Wear"
    print("  PASSED Test 2: Cosmetic defects -> Grade B, $70-$230 repair")
    
    # Test 3: Critical defect -> Grade C
    result = calculate_repair_costs(['screen crack'])
    grade = assign_refurbished_grade(['screen crack'], 'Functional Risk')
    assert result["total_estimated_repair_min"] == 150
    assert result["total_estimated_repair_max"] == 350
    assert grade["grade"] == "C"
    assert grade["label"] == "Fair / Functional Risk"
    print("  PASSED Test 3: Critical defect -> Grade C, $150-$350 repair")
    
    # Test 4: Multiple defects including moderate -> Grade C
    result = calculate_repair_costs(['body_dent', 'back_glass_crack'])
    grade = assign_refurbished_grade(['body_dent', 'back_glass_crack'], 'Moderate Damage')
    assert result["total_estimated_repair_min"] == 140  # 60 + 80
    assert result["total_estimated_repair_max"] == 450  # 200 + 250
    assert grade["grade"] == "C"
    print("  PASSED Test 4: Moderate defects -> Grade C, $140-$450 repair")
    
    # Test 5: Battery swelling -> Grade C
    result = calculate_repair_costs(['battery_swelling'])
    grade = assign_refurbished_grade(['battery_swelling'], 'Functional Risk')
    assert result["total_estimated_repair_min"] == 60
    assert result["total_estimated_repair_max"] == 180
    assert grade["grade"] == "C"
    print("  PASSED Test 5: Battery swelling -> Grade C, $60-$180 repair")
    
    # Test 6: Unknown defect with Minor Cosmetic severity -> Grade A
    result = calculate_repair_costs(['unknown defect'])
    grade = assign_refurbished_grade(['unknown defect'], 'Minor Cosmetic')
    assert result["repair_matrix"][0]["impact"] == "Cosmetic Only"
    assert result["repair_matrix"][0]["min_cost"] == 0
    assert result["repair_matrix"][0]["max_cost"] == 0
    assert grade["grade"] == "A"
    print("  PASSED Test 6: Unknown defect -> cosmetic default, Grade A")
    
    print()
    print("=" * 60)
    print("ALL UNIT TESTS PASSED!")
    print("=" * 60)


if __name__ == "__main__":
    test_repair_costs_and_grade()