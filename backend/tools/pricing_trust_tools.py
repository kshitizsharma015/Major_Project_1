import os
import json


PRICING_RULES_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "pricing_rules.json")
SELLERS_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "sellers.json")


def _load_pricing_rules():
    with open(PRICING_RULES_PATH, "r") as f:
        return json.load(f)


def _load_sellers():
    with open(SELLERS_PATH, "r") as f:
        return json.load(f)


def calculate_fair_price(base_price: float, severity: str) -> dict:
    """
    Calculate fair price range based on base price and severity.
    
    Args:
        base_price: Original/list price of the product
        severity: One of "None / Like New", "Minor Cosmetic", "Moderate Damage", "Functional Risk"
    
    Returns:
        dict with min_price, recommended_price, max_price
    """
    rules = _load_pricing_rules()
    multipliers = rules.get("depreciation_multipliers", {})
    
    if severity not in multipliers:
        raise ValueError(f"Unknown severity: {severity}. Valid: {list(multipliers.keys())}")
    
    multiplier = multipliers[severity]
    recommended = round(base_price * multiplier, 2)
    
    # Price range: ±10% around recommended
    min_price = round(recommended * 0.9, 2)
    max_price = round(recommended * 1.1, 2)
    
    return {
        "min_price": min_price,
        "recommended_price": recommended,
        "max_price": max_price,
        "severity": severity,
        "depreciation_multiplier": multiplier,
        "base_price": base_price
    }


def get_seller_trust(seller_id: str) -> dict:
    """
    Get seller trust profile by ID.
    
    Args:
        seller_id: One of "seller_1", "seller_2", "seller_3"
    
    Returns:
        dict with seller trust metrics and computed reliability summary
    """
    sellers_data = _load_sellers()
    sellers = sellers_data.get("sellers", {})
    
    if seller_id not in sellers:
        raise ValueError(f"Unknown seller_id: {seller_id}. Valid: {list(sellers.keys())}")
    
    seller = sellers[seller_id]
    
    # Compute accuracy rate
    total = seller.get("past_listings", 0)
    accurate = seller.get("accurate_disclosures", 0)
    accuracy_rate = round((accurate / total * 100) if total > 0 else 0, 1)
    
    # Determine reliability tier
    trust_score = seller.get("trust_score", 0)
    if trust_score >= 85:
        tier = "Excellent"
    elif trust_score >= 70:
        tier = "Good"
    elif trust_score >= 50:
        tier = "Fair"
    else:
        tier = "Poor"
    
    return {
        "seller_id": seller_id,
        "name": seller.get("name"),
        "trust_score": trust_score,
        "reliability_tier": tier,
        "past_listings": total,
        "accurate_disclosures": accurate,
        "accuracy_rate_pct": accuracy_rate,
        "disputes": seller.get("disputes", 0),
        "summary": f"{seller.get('name')} has a {tier.lower()} reliability tier (trust score: {trust_score}/100) with {accuracy_rate}% disclosure accuracy across {total} listings."
    }