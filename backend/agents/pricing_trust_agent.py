import os
import sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from tools.pricing_trust_tools import calculate_fair_price, get_seller_trust


def run_pricing_trust_agent(base_price: float, severity: str, seller_id: str) -> dict:
    """
    Run the Pricing & Seller Trust Agent.
    
    Args:
        base_price: Original/list price of the product
        severity: Condition severity from inspector agent
        seller_id: Seller identifier
    
    Returns:
        {
            "fair_price_range": {min_price, recommended_price, max_price, severity, depreciation_multiplier, base_price},
            "seller_trust": {seller_id, name, trust_score, reliability_tier, past_listings, accurate_disclosures, accuracy_rate_pct, disputes, summary}
        }
    """
    # Calculate fair price
    price_result = calculate_fair_price(base_price, severity)
    
    # Get seller trust
    seller_result = get_seller_trust(seller_id)
    
    return {
        "fair_price_range": price_result,
        "seller_trust": seller_result
    }