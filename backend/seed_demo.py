#!/usr/bin/env python
"""
Seed script to pre-populate 2 realistic sample listings for demo purposes.
Run this from the backend directory.
"""
import os
import sys
import json
import shutil
sys.path.insert(0, os.path.dirname(__file__))

from agents.pipeline import run_full_pipeline


SAMPLES = [
    {
        "image_path": "uploads/test_product_damaged.jpg",
        "product_name": "iPhone 14 Pro Max 256GB - Space Black",
        "category": "Electronics",
        "base_price": 1000.0,
        "seller_id": "seller_1"
    },
    {
        "image_path": "uploads/test_product.jpg",
        "product_name": "Sony WH-1000XM5 Wireless Headphones",
        "category": "Electronics",
        "base_price": 350.0,
        "seller_id": "seller_2"
    }
]


def seed_demo():
    print("=" * 60)
    print("SEEDING DEMO LISTINGS")
    print("=" * 60)
    
    for i, sample in enumerate(SAMPLES, 1):
        if not os.path.exists(sample["image_path"]):
            print(f"[SKIP] Image not found: {sample['image_path']}")
            continue
        
        print(f"\n[{i}] Creating listing: {sample['product_name']}")
        print(f"    Base price: ${sample['base_price']}")
        print(f"    Seller: {sample['seller_id']}")
        
        try:
            listing = run_full_pipeline(
                image_path=sample["image_path"],
                product_name=sample["product_name"],
                category=sample["category"],
                base_price=sample["base_price"],
                seller_id=sample["seller_id"]
            )
            print(f"    [OK] Created: {listing['listing_id']}")
            print(f"    Severity: {listing['inspection']['severity']}")
            print(f"    Fraud: {listing['fraud_analysis']['fraud_status']}")
            print(f"    Price: ${listing['pricing_trust']['fair_price_range']['recommended_price']}")
            print(f"    Seller: {listing['pricing_trust']['seller_trust']['name']}")
        except Exception as e:
            print(f"    [ERROR] {e}")
    
    print("\n" + "=" * 60)
    print("DEMO SEEDING COMPLETE")
    print("=" * 60)


if __name__ == "__main__":
    seed_demo()