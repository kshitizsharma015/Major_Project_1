import os
import json


PRICING_RULES_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "pricing_rules.json")
SELLERS_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "sellers.json")
REPAIR_COSTS_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "repair_costs.json")


def _load_pricing_rules():
    with open(PRICING_RULES_PATH, "r") as f:
        return json.load(f)


def _load_sellers():
    with open(SELLERS_PATH, "r") as f:
        return json.load(f)


def _load_repair_costs():
    with open(REPAIR_COSTS_PATH, "r") as f:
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


def calculate_repair_costs(defects: list) -> dict:
    """
    Calculate total estimated repair costs based on detected defects.
    
    Args:
        defects: List of defect strings from Visual Inspector Agent
    
    Returns:
        dict with total_estimated_repair_min, total_estimated_repair_max, repair_matrix
    """
    rules = _load_repair_costs()
    defect_costs = rules.get("defect_costs", {})
    
    repair_matrix = []
    total_min = 0
    total_max = 0
    
    for defect in defects:
        defect_lower = defect.lower()
        if defect_lower in defect_costs:
            cost_info = defect_costs[defect_lower]
            repair_matrix.append({
                "defect": defect,
                "impact": cost_info.get("impact", "Cosmetic Only"),
                "min_cost": cost_info.get("min_cost", 0),
                "max_cost": cost_info.get("max_cost", 0)
            })
            total_min += cost_info.get("min_cost", 0)
            total_max += cost_info.get("max_cost", 0)
        else:
            repair_matrix.append({
                "defect": defect,
                "impact": "Cosmetic Only",
                "min_cost": 0,
                "max_cost": 0
            })
    
    return {
        "total_estimated_repair_min": round(total_min, 2),
        "total_estimated_repair_max": round(total_max, 2),
        "repair_matrix": repair_matrix
    }


def assign_refurbished_grade(defects: list, severity: str) -> dict:
    """
    Assign refurbished tier grade based on defects and severity.
    
    Args:
        defects: List of defect strings
        severity: Condition severity string
    
    Returns:
        dict with grade, label, summary
    """
    rules = _load_repair_costs()
    defect_costs = rules.get("defect_costs", {})
    grade_rules = rules.get("grade_rules", {})
    
    has_critical = False
    has_moderate = False
    cosmetic_count = 0
    
    for defect in defects:
        defect_lower = defect.lower()
        if defect_lower in defect_costs:
            impact = defect_costs[defect_lower].get("impact", "Cosmetic Only")
            if impact == "Critical Functional Risk":
                has_critical = True
            elif impact == "Moderate Impact":
                has_moderate = True
            elif impact == "Cosmetic Only":
                cosmetic_count += 1
    
    if has_critical or has_moderate or severity in ["Functional Risk", "Moderate Damage"]:
        grade = "C"
    elif severity == "Minor Cosmetic" or len(defects) > 1 or cosmetic_count > 1:
        grade = "B"
    elif cosmetic_count <= 1 and severity == "None / Like New":
        grade = "A"
    else:
        grade = "B"
    
    grade_info = grade_rules.get(grade, {})
    
    return {
        "grade": grade,
        "label": grade_info.get("label", "Unknown"),
        "summary": grade_info.get("summary", "")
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
    
    total = seller.get("past_listings", 0)
    accurate = seller.get("accurate_disclosures", 0)
    accuracy_rate = round((accurate / total * 100) if total > 0 else 0, 1)
    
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