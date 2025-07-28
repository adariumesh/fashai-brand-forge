// Scrape Printify Catalog Pages for Accurate Product Names
// This will help us create a precise whitelist of products to include

import { chromium } from 'playwright';

const CATALOG_URLS = {
  'mens-tshirts': 'https://printify.com/app/products/mens-clothing/t-shirts',
  'mens-hoodies': 'https://printify.com/app/products/mens-clothing/hoodies-sweatshirts',
  'mens-longsleeve': 'https://printify.com/app/products/mens-clothing/long-sleeve-shirts',
  'mens-tank': 'https://printify.com/app/products/mens-clothing/tank-tops',
  'mens-bottoms': 'https://printify.com/app/products/mens-clothing/shorts',
  
  'womens-tshirts': 'https://printify.com/app/products/womens-clothing/t-shirts',
  'womens-hoodies': 'https://printify.com/app/products/womens-clothing/hoodies-sweatshirts',
  'womens-longsleeve': 'https://printify.com/app/products/womens-clothing/long-sleeve-shirts',
  'womens-tank': 'https://printify.com/app/products/womens-clothing/tank-tops',
  'womens-bottoms': 'https://printify.com/app/products/womens-clothing/shorts',
  
  'phone-cases': 'https://printify.com/app/products/accessories/phone-cases',
  'socks': 'https://printify.com/app/products/accessories/socks'
};

async function scrapeProductNames() {
  console.log('🕷️ Starting Printify Catalog Scraping...');
  console.log('='.repeat(60));
  
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  
  const allProducts = {};
  
  for (const [category, url] of Object.entries(CATALOG_URLS)) {
    try {
      console.log(`\n📦 Scraping ${category}...`);
      console.log(`🔗 URL: ${url}`);
      
      const page = await context.newPage();
      
      // Go to the page
      await page.goto(url, { waitUntil: 'networkidle' });
      
      // Wait for products to load
      await page.waitForTimeout(3000);
      
      // Try different selectors that Printify might use
      const productSelectors = [
        '[data-testid="product-card"]',
        '.product-card',
        '.product-item',
        '[class*="product"]',
        '.catalog-item',
        '.grid-item'
      ];
      
      let products = [];
      
      for (const selector of productSelectors) {
        try {
          await page.waitForSelector(selector, { timeout: 5000 });
          
          products = await page.$$eval(selector, elements => {
            return elements.map(el => {
              // Try different ways to extract product name
              const titleSelectors = [
                'h3', 'h4', '.title', '.product-title', '.name', 
                '[data-testid="product-title"]', '.product-name'
              ];
              
              let title = '';
              for (const titleSel of titleSelectors) {
                const titleEl = el.querySelector(titleSel);
                if (titleEl) {
                  title = titleEl.textContent?.trim() || '';
                  break;
                }
              }
              
              // If no title found, try the whole element text as fallback
              if (!title) {
                title = el.textContent?.trim().split('\n')[0] || '';
              }
              
              // Try to extract provider/brand info
              const brandSelectors = ['.brand', '.provider', '.supplier', '[class*="brand"]'];
              let brand = '';
              for (const brandSel of brandSelectors) {
                const brandEl = el.querySelector(brandSel);
                if (brandEl) {
                  brand = brandEl.textContent?.trim() || '';
                  break;
                }
              }
              
              return {
                title: title.substring(0, 100), // Limit length
                brand: brand.substring(0, 50),
                category: category
              };
            }).filter(p => p.title && p.title.length > 3);
          });
          
          if (products.length > 0) {
            console.log(`   ✅ Found ${products.length} products with selector: ${selector}`);
            break;
          }
        } catch (e) {
          continue; // Try next selector
        }
      }
      
      if (products.length === 0) {
        console.log('   ⚠️ No products found, trying alternative approach...');
        
        // Fallback: try to extract any text that looks like product names
        const allText = await page.evaluate(() => {
          const walker = document.createTreeWalker(
            document.body,
            NodeFilter.SHOW_TEXT,
            null,
            false
          );
          
          const textNodes = [];
          let node;
          while (node = walker.nextNode()) {
            const text = node.textContent?.trim();
            if (text && text.length > 10 && text.length < 100) {
              textNodes.push(text);
            }
          }
          return textNodes;
        });
        
        // Filter for likely product names
        const likelyProducts = allText
          .filter(text => {
            const lower = text.toLowerCase();
            return (lower.includes('shirt') || lower.includes('hoodie') || 
                   lower.includes('tank') || lower.includes('case') || 
                   lower.includes('sock')) &&
                   !lower.includes('add to cart') &&
                   !lower.includes('view') &&
                   !lower.includes('$');
          })
          .slice(0, 20) // Limit to 20 most likely
          .map(title => ({ title, brand: '', category }));
        
        products = likelyProducts;
        console.log(`   📝 Extracted ${products.length} likely product names`);
      }
      
      allProducts[category] = products;
      
      // Show sample products
      if (products.length > 0) {
        console.log('   📋 Sample products:');
        products.slice(0, 5).forEach((p, i) => {
          console.log(`     ${i+1}. ${p.title}${p.brand ? ` (${p.brand})` : ''}`);
        });
      }
      
      await page.close();
      
    } catch (error) {
      console.error(`   ❌ Error scraping ${category}:`, error.message);
      allProducts[category] = [];
    }
  }
  
  await browser.close();
  
  // Generate summary
  console.log('\n' + '='.repeat(60));
  console.log('📊 SCRAPING SUMMARY');
  console.log('='.repeat(60));
  
  let totalProducts = 0;
  Object.entries(allProducts).forEach(([category, products]) => {
    console.log(`${category.padEnd(20)} ${products.length} products`);
    totalProducts += products.length;
  });
  
  console.log('-'.repeat(40));
  console.log(`${'TOTAL'.padEnd(20)} ${totalProducts} products`);
  
  // Generate product whitelist
  console.log('\n📝 Generating product whitelist...');
  
  const whitelist = {};
  Object.entries(allProducts).forEach(([category, products]) => {
    whitelist[category] = products.map(p => p.title);
  });
  
  // Save to JSON file
  const fs = await import('fs');
  const whitelistPath = './printify_product_whitelist.json';
  fs.writeFileSync(whitelistPath, JSON.stringify(whitelist, null, 2));
  
  console.log(`✅ Whitelist saved to: ${whitelistPath}`);
  
  // Generate TypeScript constant for use in code
  const tsContent = `// Auto-generated Printify Product Whitelist
// Scraped from official Printify catalog pages

export const PRINTIFY_PRODUCT_WHITELIST = ${JSON.stringify(whitelist, null, 2)};

export const getAllWhitelistedProducts = (): string[] => {
  return Object.values(PRINTIFY_PRODUCT_WHITELIST).flat();
};

export const isWhitelistedProduct = (productTitle: string): boolean => {
  const allProducts = getAllWhitelistedProducts();
  return allProducts.some(whitelisted => 
    productTitle.toLowerCase().includes(whitelisted.toLowerCase()) ||
    whitelisted.toLowerCase().includes(productTitle.toLowerCase())
  );
};

export const getCategoryForProduct = (productTitle: string): string | null => {
  for (const [category, products] of Object.entries(PRINTIFY_PRODUCT_WHITELIST)) {
    if (products.some(p => 
      productTitle.toLowerCase().includes(p.toLowerCase()) ||
      p.toLowerCase().includes(productTitle.toLowerCase())
    )) {
      return category;
    }
  }
  return null;
};
`;
  
  const tsPath = './src/config/printifyProductWhitelist.ts';
  fs.writeFileSync(tsPath, tsContent);
  
  console.log(`✅ TypeScript file saved to: ${tsPath}`);
  
  return allProducts;
}

// Alternative: If scraping fails, use manual curation
async function createManualWhitelist() {
  console.log('📝 Creating manual whitelist based on known Printify products...');
  
  const manualWhitelist = {
    'mens-tshirts': [
      'Unisex Heavy Cotton Tee',
      'Men\'s Classic Tee',
      'Unisex Jersey Short Sleeve Tee',
      'Men\'s Premium Fitted Short-Sleeve Crew Neck',
      'Unisex Ultra Cotton Tee',
      'Men\'s Tri-Blend Crew Tee'
    ],
    'womens-tshirts': [
      'Women\'s Relaxed Tee',
      'Women\'s Fitted Tee',
      'The Boyfriend Tee',
      'Women\'s Premium Fitted Tee',
      'Women\'s Slouchy Tee'
    ],
    'mens-hoodies': [
      'Unisex Heavy Blend™ Hooded Sweatshirt',
      'Men\'s Hoodie',
      'Unisex Pullover Hoodie',
      'Men\'s Zip Hoodie'
    ],
    'womens-hoodies': [
      'Women\'s Hoodie',
      'Women\'s Cropped Hoodie',
      'Women\'s Pullover Hoodie'
    ],
    'phone-cases': [
      'iPhone Case',
      'Samsung Case',
      'Phone Case'
    ],
    'socks': [
      'Socks',
      'Crew Socks',
      'Ankle Socks'
    ]
  };
  
  return manualWhitelist;
}

// Main execution
async function main() {
  try {
    console.log('🚀 Starting Printify Product Name Extraction');
    console.log('This will help us create accurate product filtering');
    console.log('');
    
    // Try scraping first
    const scrapedProducts = await scrapeProductNames();
    
    // If scraping didn't get much, supplement with manual list
    const totalScraped = Object.values(scrapedProducts).reduce((sum, products) => sum + products.length, 0);
    
    if (totalScraped < 20) {
      console.log('\n⚠️ Scraping yielded limited results, supplementing with manual curation...');
      const manualProducts = await createManualWhitelist();
      
      // Merge manual products where scraping failed
      Object.keys(manualProducts).forEach(category => {
        if (!scrapedProducts[category] || scrapedProducts[category].length < 3) {
          scrapedProducts[category] = manualProducts[category].map(title => ({ title, brand: '', category }));
        }
      });
    }
    
    console.log('\n🎉 Product extraction complete!');
    console.log('Next steps:');
    console.log('1. Review the generated whitelist files');
    console.log('2. Update the catalog filtering logic to use this whitelist');
    console.log('3. Deploy and test the improved filtering');
    
  } catch (error) {
    console.error('❌ Extraction failed:', error);
    console.log('\n🔄 Falling back to manual curation...');
    await createManualWhitelist();
  }
}

// Run if called directly
main().catch(console.error);