#!/usr/bin/env python3
"""
Simple script to download small batches of Printify catalog
"""

import requests
import json
from datetime import datetime

def download_catalog():
    print("📦 Downloading Printify catalog (small batch)...")
    
    # API endpoint
    url = 'https://nfqvhexieeqbrounrswl.supabase.co/functions/v1/get-product-catalog'
    
    # Headers
    headers = {
        'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA',
        'Content-Type': 'application/json',
        'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA'
    }
    
    # Start with small batch
    payload = {
        'force_refresh': True,
        'include_unavailable': True,
        'limit': 20,  # Start with just 20 products
        'offset': 0
    }
    
    try:
        # Make API call
        print("🌐 Making API request (20 products max)...")
        response = requests.post(url, headers=headers, json=payload, timeout=60)
        
        # Check response
        if response.status_code == 200:
            catalog_data = response.json()
            
            # Extract products
            products = catalog_data.get('products', [])
            print(f"✅ Downloaded {len(products)} products")
            
            if len(products) == 0:
                print("⚠️ No products found. Checking what's in the response:")
                print(json.dumps(catalog_data, indent=2)[:500] + "...")
                return catalog_data
            
            # Show breakdown by category
            categories = {}
            for product in products:
                cat = product.get('category', 'Unknown')
                categories[cat] = categories.get(cat, 0) + 1
            
            print("\n📊 Products by category:")
            for cat, count in categories.items():
                print(f"  {cat}: {count}")
            
            # Save to file
            filename = f"printify_catalog_small_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
            with open(filename, 'w') as f:
                json.dump(catalog_data, f, indent=2)
            
            print(f"\n💾 Saved to: {filename}")
            
            # Show first few products
            print(f"\n🔍 First few products:")
            for i, product in enumerate(products[:3]):
                print(f"  {i+1}. {product.get('title')} ({product.get('category')})")
                print(f"     Print areas: {product.get('print_areas', [])}")
            
            return catalog_data
            
        else:
            print(f"❌ API request failed: {response.status_code}")
            print(f"Response: {response.text}")
            return None
            
    except requests.exceptions.Timeout:
        print("❌ Still timing out even with small batch")
        print("💡 Try checking if the API endpoint is working")
        return None
    except Exception as e:
        print(f"❌ Error: {e}")
        return None

if __name__ == "__main__":
    catalog = download_catalog()
    
    if catalog:
        print("\n🎉 Small batch download complete!")
        products = catalog.get('products', [])
        if len(products) > 0:
            print("✅ Products have proper structure")
        else:
            print("⚠️ No products in response - may need to refresh database first")
    else:
        print("\n💥 Download failed. API might be having issues.")