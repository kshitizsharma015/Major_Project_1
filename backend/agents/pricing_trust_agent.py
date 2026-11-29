import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from tools.pricing_trust_tools import calculate_fair_price, get_seller_trust, calculate_repair_costs, assign_refurbished_grade


def run_pricing_trust_agent(base_price: float, severity: str, seller_id: str, defects: list = None) -> dict:
    """
    Run the Pricing & Seller Trust Agent.
    
    Args:
        base_price: Original/list price of the product
        severity: Condition severity from inspector agent
        seller_id: Seller identifier
        defects: List of detected defects from Visual Inspector Agent
    
    Returns:
        {
            "fair_price_range": {...},
            "seller_trust": {...},
            "repair_matrix": {...},
            "refurbished_grade": {...}
        }
    """
    if defects is None:
        defects = []
    
    # Calculate fair price
    price_result = calculate_fair_price(base_price, severity)
    
    # Get seller trust
    seller_result = get_seller_trust(seller_id)
    
    # Calculate repair costs
    repair_result = calculate_repair_costs(defects)
    
    # Assign refurbished grade
    grade_result = assign_refurbished_grade(defects, severity)
    
    return {
        "fair_price_range": price_result,
        "seller_trust": seller_result,
        "repair_matrix": repair_result,
        "refurbished_grade": grade_result
    }