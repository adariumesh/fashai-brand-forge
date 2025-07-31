# Google Colab Printify Catalog Extractor
# Run this in Google Colab to extract all 1000+ Printify products to CSV
# Designed to handle timeouts and API rate limits gracefully

import requests
import json
import csv
import time
import logging
from datetime import datetime, timedelta
import pandas as pd
from typing import List, Dict, Any, Optional
import os
from urllib.parse import urljoin

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler('printify_extraction.log')
    ]
)
logger = logging.getLogger(__name__)

class PrintifyExtractor:
    def __init__(self, supabase_url: str, supabase_key: str):
        """Initialize the Printify product extractor."""
        self.supabase_url = supabase_url.rstrip('/')
        self.supabase_key = supabase_key
        self.session = requests.Session()
        self.session.headers.update({
            'Content-Type': 'application/json',
            'Authorization': f'Bearer {supabase_key}',
            'apikey': supabase_key
        })
        
        # Rate limiting and retry settings
        self.max_retries = 3
        self.base_delay = 2  # seconds
        self.max_delay = 30  # seconds
        self.batch_size = 10  # products per batch
        self.batch_delay = 5  # seconds between batches
        
        # Progress tracking
        self.total_products = 0
        self.processed_products = 0
        self.failed_products = []
        self.start_time = None
        
        # Data storage
        self.extracted_products = []
        self.seen_product_ids = set()

    def make_request(self, endpoint: str, method: str = 'POST', data: Dict = None, timeout: int = 60) -> Dict:
        """Make a request with retry logic and error handling."""
        url = f"{self.supabase_url}/functions/v1/{endpoint}"
        
        for attempt in range(self.max_retries):
            try:
                logger.info(f"Making request to {endpoint} (attempt {attempt + 1}/{self.max_retries})")
                
                if method.upper() == 'POST':
                    response = self.session.post(url, json=data or {}, timeout=timeout)
                else:
                    response = self.session.get(url, timeout=timeout)
                
                if response.status_code == 200:
                    result = response.json()
                    if result.get('success', False):
                        return result
                    else:
                        logger.warning(f"Request successful but response indicates failure: {result.get('error', 'Unknown error')}")
                        if attempt == self.max_retries - 1:
                            raise Exception(f"API returned error: {result.get('error', 'Unknown error')}")
                else:
                    logger.warning(f"HTTP {response.status_code}: {response.text}")
                    if attempt == self.max_retries - 1:
                        raise Exception(f"HTTP {response.status_code}: {response.text}")
                        
            except requests.exceptions.Timeout:
                logger.warning(f"Timeout on attempt {attempt + 1}")
                if attempt == self.max_retries - 1:
                    raise Exception("Request timed out after multiple attempts")
                    
            except requests.exceptions.RequestException as e:
                logger.warning(f"Request error on attempt {attempt + 1}: {str(e)}")
                if attempt == self.max_retries - 1:
                    raise Exception(f"Request failed: {str(e)}")
            
            # Exponential backoff
            delay = min(self.base_delay * (2 ** attempt), self.max_delay)
            logger.info(f"Retrying in {delay} seconds...")
            time.sleep(delay)
        
        raise Exception("All retry attempts failed")

    def get_total_product_count(self) -> int:
        """Get the total number of products available."""
        try:
            logger.info("Getting total product count...")
            
            # First try to get from existing catalog
            response = self.make_request('get-product-catalog', data={
                'include_unavailable': True,
                'limit': 1,
                'offset': 0
            })
            
            if response.get('catalog_metadata', {}).get('total_blueprints_found'):
                total = response['catalog_metadata']['total_blueprints_found']
                logger.info(f"Found {total} total products available")
                return total
            
            # Fallback: try to get blueprints directly
            try:
                blueprints_response = self.make_request('printify-proxy', data={
                    'endpoint': '/catalog/blueprints.json',
                    'method': 'GET',
                    'params': {}
                })
                
                if blueprints_response.get('success') and blueprints_response.get('data'):
                    blueprints_data = blueprints_response['data']
                    blueprints_list = blueprints_data if isinstance(blueprints_data, list) else blueprints_data.get('data', [])
                    total = len(blueprints_list)
                    logger.info(f"Found {total} blueprints via direct API call")
                    return total
                    
            except Exception as e:
                logger.warning(f"Failed to get blueprints directly: {e}")
            
            # Final fallback
            logger.warning("Could not determine exact total, using estimate of 1200")
            return 1200
            
        except Exception as e:
            logger.error(f"Failed to get total product count: {e}")
            return 1200  # Safe estimate

    def extract_product_batch(self, offset: int, limit: int) -> List[Dict]:
        """Extract a batch of products."""
        try:
            logger.info(f"Extracting batch: offset={offset}, limit={limit}")
            
            response = self.make_request('get-product-catalog', data={
                'include_unavailable': True,
                'force_refresh': True,
                'limit': limit,
                'offset': offset
            }, timeout=120)  # Longer timeout for batch processing
            
            products = response.get('products', [])
            logger.info(f"Successfully extracted {len(products)} products from batch")
            
            # Process and clean the product data
            processed_products = []
            for product in products:
                # Skip duplicates
                if product.get('id') in self.seen_product_ids:
                    logger.debug(f"Skipping duplicate product ID: {product.get('id')}")
                    continue
                
                processed_product = self.process_product_data(product)
                if processed_product:
                    processed_products.append(processed_product)
                    self.seen_product_ids.add(product.get('id'))
            
            return processed_products
            
        except Exception as e:
            logger.error(f"Failed to extract batch (offset={offset}, limit={limit}): {e}")
            return []

    def process_product_data(self, product: Dict) -> Optional[Dict]:
        """Process and clean individual product data for CSV export."""
        try:
            # Extract comprehensive data for bucketing analysis
            processed = {
                # Basic product info
                'printify_id': int(product.get('id', 0)),
                'blueprint_id': product.get('blueprint_id'),
                'title': product.get('title', '').strip(),
                'description': product.get('description', '').strip(),
                'brand': product.get('brand', '').strip(),
                'model': product.get('model', '').strip(),
                'category': product.get('category', 'Other'),
                'is_available': product.get('is_available', True),
                
                # Provider info
                'print_provider_id': product.get('print_provider_id', ''),
                'print_provider_title': product.get('print_provider_title', ''),
                
                # Images and mockups
                'image_url': product.get('image_url', ''),
                'images': json.dumps(product.get('images', [])),
                
                # Print areas - crucial for bucketing
                'print_areas': json.dumps(product.get('print_areas', [])),
                'surface_types': json.dumps([area.get('position', 'front') for area in product.get('print_areas', [])]),
                
                # Variants and options
                'variants': json.dumps(product.get('variants', [])),
                'total_variants': product.get('total_variants', 0),
                'size_options': self.extract_size_options(product.get('variants', [])),
                'color_options': self.extract_color_options(product.get('variants', [])),
                
                # Pricing
                'base_price': product.get('pricing', {}).get('base_price', 0),
                'max_price': product.get('pricing', {}).get('max_price', 0),
                
                # Metadata for bucketing analysis
                'tags': json.dumps(product.get('tags', [])),
                'source': product.get('source', 'api'),
                'complexity_score': self.calculate_complexity_score(product),
                'category_hints': json.dumps(self.extract_category_hints(product)),
                
                # Timestamps
                'extracted_at': datetime.now().isoformat(),
                'cached_at': product.get('cached_at', datetime.now().isoformat())
            }
            
            return processed
            
        except Exception as e:
            logger.error(f"Failed to process product {product.get('id', 'unknown')}: {e}")
            return None

    def extract_size_options(self, variants: List[Dict]) -> str:
        """Extract unique size options from variants."""
        sizes = set()
        for variant in variants:
            if variant.get('title'):
                # Common size patterns
                title = variant['title'].upper()
                for size in ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL']:
                    if size in title:
                        sizes.add(size)
        return json.dumps(list(sizes))

    def extract_color_options(self, variants: List[Dict]) -> str:
        """Extract color information from variants."""
        colors = set()
        for variant in variants:
            if variant.get('title'):
                title = variant['title'].lower()
                # Extract color names (this is basic - could be enhanced)
                color_words = ['black', 'white', 'red', 'blue', 'green', 'yellow', 'purple', 'pink', 'gray', 'grey', 'navy', 'maroon']
                for color in color_words:
                    if color in title:
                        colors.add(color.title())
        return json.dumps(list(colors))

    def calculate_complexity_score(self, product: Dict) -> float:
        """Calculate a complexity score for bucketing purposes."""
        score = 0.0
        
        # More variants = higher complexity
        score += min(len(product.get('variants', [])) / 10.0, 2.0)
        
        # Multiple print areas = higher complexity  
        score += len(product.get('print_areas', [])) * 0.5
        
        # Longer title/description = more detailed product
        title_length = len(product.get('title', ''))
        score += min(title_length / 50.0, 1.0)
        
        return round(score, 2)

    def extract_category_hints(self, product: Dict) -> List[str]:
        """Extract hints for better categorization."""
        hints = []
        title = product.get('title', '').lower()
        description = product.get('description', '').lower()
        text = f"{title} {description}"
        
        # Clothing hints
        if any(word in text for word in ['shirt', 'tee', 't-shirt']):
            hints.extend(['apparel', 'shirt', 'casual'])
        if any(word in text for word in ['hoodie', 'sweatshirt']):
            hints.extend(['apparel', 'hoodie', 'warm'])
        if any(word in text for word in ['tank', 'sleeveless']):
            hints.extend(['apparel', 'tank', 'summer'])
        
        # Accessory hints
        if any(word in text for word in ['mug', 'cup', 'coffee']):
            hints.extend(['drinkware', 'ceramic', 'kitchen'])
        if any(word in text for word in ['phone', 'case', 'cover']):
            hints.extend(['tech', 'accessory', 'protection'])
        if any(word in text for word in ['bag', 'tote', 'backpack']):
            hints.extend(['accessory', 'carry', 'bag'])
        
        # Home/decor hints
        if any(word in text for word in ['poster', 'print', 'wall', 'art']):
            hints.extend(['home', 'decor', 'wall'])
        if any(word in text for word in ['pillow', 'cushion']):
            hints.extend(['home', 'comfort', 'decor'])
        
        # Gender hints
        if any(word in text for word in ['women', 'ladies', 'female']):
            hints.append('women')
        if any(word in text for word in ['men', 'male', 'guys']):
            hints.append('men')
        if any(word in text for word in ['unisex', 'adult']):
            hints.append('unisex')
        
        return list(set(hints))  # Remove duplicates

    def save_to_csv(self, filename: str = None) -> str:
        """Save extracted products to CSV file."""
        if not filename:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filename = f'printify_products_{timestamp}.csv'
        
        logger.info(f"Saving {len(self.extracted_products)} products to {filename}")
        
        if not self.extracted_products:
            logger.warning("No products to save!")
            return filename
        
        # Create DataFrame
        df = pd.DataFrame(self.extracted_products)
        
        # Sort by printify_id for consistency
        df = df.sort_values('printify_id')
        
        # Save to CSV
        df.to_csv(filename, index=False, encoding='utf-8')
        
        # Log summary statistics
        logger.info(f"CSV saved successfully: {filename}")
        logger.info(f"Total products: {len(df)}")
        logger.info(f"Categories: {df['category'].value_counts().to_dict()}")
        logger.info(f"Available products: {df['is_available'].sum()}")
        logger.info(f"Unavailable products: {(~df['is_available']).sum()}")
        
        return filename

    def print_progress(self):
        """Print current progress."""
        if self.start_time:
            elapsed = datetime.now() - self.start_time
            if self.processed_products > 0:
                rate = self.processed_products / elapsed.total_seconds()
                remaining = (self.total_products - self.processed_products) / rate if rate > 0 else 0
                eta = datetime.now() + timedelta(seconds=remaining)
                
                print(f"\n{'='*60}")
                print(f"PROGRESS UPDATE")
                print(f"{'='*60}")
                print(f"Processed: {self.processed_products}/{self.total_products} ({self.processed_products/self.total_products*100:.1f}%)")
                print(f"Extracted: {len(self.extracted_products)} unique products")
                print(f"Failed: {len(self.failed_products)} products")
                print(f"Rate: {rate:.2f} products/second")
                print(f"Elapsed: {str(elapsed).split('.')[0]}")
                print(f"ETA: {eta.strftime('%H:%M:%S')}")
                print(f"{'='*60}\n")

    def run_extraction(self) -> str:
        """Run the complete extraction process."""
        logger.info("Starting Printify catalog extraction...")
        self.start_time = datetime.now()
        
        try:
            # Get total count
            self.total_products = self.get_total_product_count()
            logger.info(f"Will extract {self.total_products} products in batches of {self.batch_size}")
            
            # Process in batches
            offset = 0
            consecutive_empty_batches = 0
            max_empty_batches = 5
            
            while offset < self.total_products and consecutive_empty_batches < max_empty_batches:
                try:
                    # Extract batch
                    batch_products = self.extract_product_batch(offset, self.batch_size)
                    
                    if batch_products:
                        self.extracted_products.extend(batch_products)
                        self.processed_products += len(batch_products)
                        consecutive_empty_batches = 0
                        logger.info(f"Batch successful: +{len(batch_products)} products")
                    else:
                        consecutive_empty_batches += 1
                        logger.warning(f"Empty batch {consecutive_empty_batches}/{max_empty_batches}")
                    
                    # Update progress
                    if self.processed_products % 50 == 0 or batch_products:
                        self.print_progress()
                    
                    # Move to next batch
                    offset += self.batch_size
                    
                    # Delay between batches to be nice to the API
                    if offset < self.total_products:
                        logger.debug(f"Waiting {self.batch_delay} seconds before next batch...")
                        time.sleep(self.batch_delay)
                        
                except Exception as e:
                    logger.error(f"Batch failed (offset={offset}): {e}")
                    self.failed_products.append({'offset': offset, 'error': str(e)})
                    offset += self.batch_size
                    time.sleep(self.batch_delay * 2)  # Longer delay after failure
            
            # Final summary
            duration = datetime.now() - self.start_time
            logger.info(f"\nExtraction completed in {str(duration).split('.')[0]}")
            logger.info(f"Successfully extracted: {len(self.extracted_products)} products")
            logger.info(f"Failed batches: {len(self.failed_products)}")
            
            # Save to CSV
            csv_filename = self.save_to_csv()
            
            # Print final summary
            print(f"\n{'='*60}")
            print(f"EXTRACTION COMPLETE!")
            print(f"{'='*60}")
            print(f"Total extracted: {len(self.extracted_products)} products")
            print(f"Unique products: {len(self.seen_product_ids)}")
            print(f"Failed batches: {len(self.failed_products)}")
            print(f"Duration: {str(duration).split('.')[0]}")
            print(f"CSV file: {csv_filename}")
            print(f"{'='*60}")
            
            return csv_filename
            
        except Exception as e:
            logger.error(f"Extraction failed: {e}")
            raise

# Main execution function for Google Colab
def main():
    """Main function to run in Google Colab."""
    
    # Configuration - UPDATE THESE VALUES
    SUPABASE_URL = "YOUR_SUPABASE_URL"  # e.g., "https://your-project.supabase.co"
    SUPABASE_KEY = "YOUR_SUPABASE_SERVICE_ROLE_KEY"  # Service role key, not anon key
    
    # Validate configuration
    if SUPABASE_URL == "YOUR_SUPABASE_URL" or SUPABASE_KEY == "YOUR_SUPABASE_SERVICE_ROLE_KEY":
        print("⚠️  Please update the SUPABASE_URL and SUPABASE_KEY variables before running!")
        print("You can find these in your Supabase project settings.")
        return
    
    print("🚀 Starting Printify Catalog Extraction")
    print("="*60)
    print(f"Target: {SUPABASE_URL}")
    print(f"Batch size: 10 products")
    print(f"Expected products: ~1,000-1,200")
    print("="*60)
    
    try:
        # Create extractor
        extractor = PrintifyExtractor(SUPABASE_URL, SUPABASE_KEY)
        
        # Run extraction
        csv_file = extractor.run_extraction()
        
        print(f"\n✅ SUCCESS! Products extracted to: {csv_file}")
        print("📥 Download the CSV file from the Colab file browser")
        print("💡 Next step: Import this CSV into your database")
        
    except Exception as e:
        print(f"\n❌ EXTRACTION FAILED: {e}")
        print("Check the logs above for details")

# Instructions for Google Colab users
print("""
🔧 GOOGLE COLAB SETUP INSTRUCTIONS
================================

1. Upload this file to Google Colab
2. Update the SUPABASE_URL and SUPABASE_KEY variables in the main() function
3. Run: main()
4. Wait for completion (30-60 minutes estimated)
5. Download the generated CSV file
6. Import the CSV into your database

The script will extract all Printify products with comprehensive data for bucketing analysis.
""")

if __name__ == "__main__":
    main()