# Test Script for Google Colab Extraction
# Use this to test the extraction approach with a small batch first

import sys
import os

# Add the scripts directory to path so we can import the extractor
sys.path.append(os.path.dirname(__file__))

from printify_catalog_extractor import PrintifyExtractor
import logging

# Configure logging for test
logging.basicConfig(level=logging.DEBUG)
logger = logging.getLogger(__name__)

def test_small_batch():
    """Test extraction with a small batch of products."""
    
    # Configuration - UPDATE THESE VALUES FOR TESTING
    SUPABASE_URL = "https://your-project.supabase.co"
    SUPABASE_KEY = "your-service-role-key"
    
    if SUPABASE_URL == "https://your-project.supabase.co":
        print("⚠️  Please update SUPABASE_URL and SUPABASE_KEY before testing!")
        return
    
    print("🧪 Testing Printify extraction with small batch...")
    print("="*50)
    
    try:
        # Create extractor with smaller settings for testing
        extractor = PrintifyExtractor(SUPABASE_URL, SUPABASE_KEY)
        extractor.batch_size = 5  # Small batch for testing
        extractor.batch_delay = 2  # Shorter delay for testing
        
        # Test getting total count
        print("1. Testing total product count...")
        total = extractor.get_total_product_count()
        print(f"   ✅ Found {total} total products")
        
        # Test extracting one small batch
        print("\n2. Testing batch extraction...")
        batch_products = extractor.extract_product_batch(offset=0, limit=5)
        print(f"   ✅ Extracted {len(batch_products)} products")
        
        if batch_products:
            # Show sample product data
            print("\n3. Sample product data:")
            sample = batch_products[0]
            print(f"   ID: {sample.get('printify_id')}")
            print(f"   Title: {sample.get('title')}")
            print(f"   Category: {sample.get('category')}")
            print(f"   Available: {sample.get('is_available')}")
            print(f"   Print areas: {len(sample.get('print_areas', []))}")
            
            # Test CSV creation
            print("\n4. Testing CSV export...")
            extractor.extracted_products = batch_products
            csv_file = extractor.save_to_csv("test_products.csv")
            print(f"   ✅ Created test CSV: {csv_file}")
            
            print("\n✅ All tests passed! The extraction approach works.")
            print("You can now run the full extraction in Google Colab.")
            
        else:
            print("   ❌ No products extracted - check API connectivity")
            
    except Exception as e:
        print(f"\n❌ Test failed: {e}")
        logger.exception("Full error details:")

if __name__ == "__main__":
    test_small_batch()