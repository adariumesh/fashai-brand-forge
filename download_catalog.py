#!/usr/bin/env python3
"""
Simple script to download Printify catalog with curated products
"""

import requests
import json
from datetime import datetime

def download_catalog():
    print("📦 Downloading Printify catalog...")
    
    # API endpoint
    url = 'https://nfqvhexieeqbrounrswl.supabase.co/functions/v1/get-product-catalog'
    
    # Headers
    headers = {
        'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA',
        'Content-Type': 'application/json',
        'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA'
    }
    
    # Request payload
    payload = {
        'force_refresh': True,
        'include_unavailable': True,
        'limit': 200  # Get up to 200 curated products
    }
    
    try:
        # Make API call
        print("🌐 Making API request...")
        response = requests.post(url, headers=headers, json=payload, timeout=120)
        
        # Check response
        if response.status_code == 200:
            catalog_data = response.json()
            
            # Extract products
            products = catalog_data.get('products', [])
            print(f"✅ Downloaded {len(products)} products")
            
            # Show breakdown by category
            categories = {}
            for product in products:
                cat = product.get('category', 'Unknown')
                categories[cat] = categories.get(cat, 0) + 1
            
            print("\n📊 Products by category:")
            for cat, count in categories.items():
                print(f"  {cat}: {count}")
            
            # Save to file
            filename = f"printify_catalog_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
            with open(filename, 'w') as f:
                json.dump(catalog_data, f, indent=2)
            
            print(f"\n💾 Saved to: {filename}")
            
            # Show sample product structure
            if products:
                print(f"\n🔍 Sample product structure:")
                sample = products[0]
                print(f"  Title: {sample.get('title')}")
                print(f"  Category: {sample.get('category')}")
                print(f"  Print areas: {len(sample.get('print_areas', []))}")
                if sample.get('print_areas'):
                    print(f"  Print area example: {sample['print_areas'][0]}")
            
            return catalog_data
            
        else:
            print(f"❌ API request failed: {response.status_code}")
            print(f"Response: {response.text}")
            return None
            
    except requests.exceptions.Timeout:
        print("❌ Request timed out (this can happen with large catalogs)")
        return None
    except Exception as e:
        print(f"❌ Error: {e}")
        return None

if __name__ == "__main__":
    catalog = download_catalog()
    
    if catalog:
        print("\n🎉 Catalog download complete!")
        print("\nNext steps:")
        print("1. Review the JSON file")
        print("2. Check product categories and print areas")
        print("3. Use this data for your application")
    else:
        print("\n💥 Download failed. Check the error messages above.")