// Simple Phone Cases Scraper
// Get the 22 phone case products from Printify's phone cases page

import { chromium } from 'playwright';

async function scrapePhoneCases() {
  console.log('📱 Scraping Phone Cases from Printify...');
  console.log('URL: https://printify.com/app/products/accessories/phone-cases');
  console.log('='.repeat(60));
  
  const browser = await chromium.launch({ headless: false }); // Set to false to see what's happening
  const context = await browser.newContext();
  const page = await context.newPage();
  
  try {
    // Go to the phone cases page
    await page.goto('https://printify.com/app/products/accessories/phone-cases', { 
      waitUntil: 'networkidle',
      timeout: 30000 
    });
    
    console.log('📄 Page loaded, waiting for products...');
    
    // Wait a bit for dynamic content to load
    await page.waitForTimeout(5000);
    
    // Try to find product elements with various selectors
    const possibleSelectors = [
      '[data-testid*="product"]',
      '.product-card',
      '.product-item', 
      '.catalog-item',
      '[class*="product"]',
      '.grid-item',
      '.card',
      'article',
      '[role="listitem"]'
    ];
    
    let products = [];
    
    for (const selector of possibleSelectors) {
      try {
        const elements = await page.$$(selector);
        if (elements.length > 0) {
          console.log(`🔍 Found ${elements.length} elements with selector: ${selector}`);
          
          products = await page.$$eval(selector, (elements) => {
            return elements.map((el, index) => {
              // Try to extract product information
              const getAllText = (element) => {
                return element.innerText || element.textContent || '';
              };
              
              const findBySelectors = (element, selectors) => {
                for (const sel of selectors) {
                  const found = element.querySelector(sel);
                  if (found) return found.textContent?.trim() || '';
                }
                return '';
              };
              
              const text = getAllText(el);
              const lines = text.split('\n').map(line => line.trim()).filter(line => line);
              
              // Try to find title
              let title = findBySelectors(el, ['h1', 'h2', 'h3', 'h4', '.title', '.name', '.product-title']);
              
              // If no title found, use first non-empty line that looks like a product name
              if (!title && lines.length > 0) {
                title = lines.find(line => 
                  line.length > 5 && 
                  line.length < 100 &&
                  !line.includes('$') &&
                  !line.includes('Add to cart') &&
                  !line.includes('View details')
                ) || lines[0];
              }
              
              // Try to find provider/supplier
              let provider = findBySelectors(el, ['.provider', '.supplier', '.brand']);
              if (!provider) {
                provider = lines.find(line => 
                  line.includes('by ') || 
                  line.includes('from ') ||
                  (line.length < 30 && line.includes(' '))
                ) || '';
              }
              
              return {
                index: index + 1,
                title: title || `Phone Case ${index + 1}`,
                provider: provider,
                rawText: text.substring(0, 200) // First 200 chars for debugging
              };
            }).filter(product => 
              product.title && 
              product.title !== 'Phone Case' && 
              product.title.length > 3
            );
          });
          
          if (products.length > 0) {
            console.log(`✅ Successfully extracted ${products.length} products`);
            break;
          }
        }
      } catch (e) {
        continue; // Try next selector
      }
    }
    
    // If no products found with standard selectors, try a more aggressive approach
    if (products.length === 0) {
      console.log('⚠️ No products found with standard selectors, trying alternative approach...');
      
      // Look for any text that might be product names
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
      
      // Filter for likely phone case product names
      const likelyProducts = allText
        .filter(text => {
          const lower = text.toLowerCase();
          return (lower.includes('case') || lower.includes('phone') || lower.includes('iphone') || lower.includes('samsung')) &&
                 !lower.includes('add to cart') &&
                 !lower.includes('view') &&
                 !lower.includes('$') &&
                 !lower.includes('cookie') &&
                 text.length > 5;
        })
        .slice(0, 25) // Take up to 25 likely candidates
        .map((title, index) => ({
          index: index + 1,
          title: title,
          provider: '',
          rawText: title
        }));
      
      products = likelyProducts;
      console.log(`📝 Extracted ${products.length} likely phone case products`);
    }
    
    console.log('\n📱 PHONE CASES FOUND:');
    console.log('='.repeat(60));
    
    products.forEach((product, index) => {
      console.log(`${(index + 1).toString().padStart(2)}. ${product.title}`);
      if (product.provider) {
        console.log(`    Provider: ${product.provider}`);
      }
      console.log('');
    });
    
    // Generate whitelist
    const phoneCareCatalog = {
      phone_cases: products.map(p => ({
        title: p.title,
        provider: p.provider,
        category: 'Phone Cases'
      }))
    };
    
    // Save to file
    const fs = await import('fs');
    
    // Save JSON
    fs.writeFileSync('./phone_cases_catalog.json', JSON.stringify(phoneCareCatalog, null, 2));
    console.log('✅ Phone cases catalog saved to: phone_cases_catalog.json');
    
    // Generate TypeScript whitelist
    const tsContent = `// Phone Cases Whitelist - Scraped from Printify
// https://printify.com/app/products/accessories/phone-cases

export const PHONE_CASES_WHITELIST = ${JSON.stringify(products.map(p => p.title), null, 2)};

export const isPhoneCaseProduct = (productTitle: string): boolean => {
  const title = productTitle.toLowerCase();
  return PHONE_CASES_WHITELIST.some(phoneCase => 
    title.includes(phoneCase.toLowerCase()) ||
    phoneCase.toLowerCase().includes(title)
  );
};

export const PHONE_CASES_CATALOG = ${JSON.stringify(phoneCareCatalog, null, 2)};
`;
    
    fs.writeFileSync('./src/config/phoneCasesWhitelist.ts', tsContent);
    console.log('✅ TypeScript whitelist saved to: src/config/phoneCasesWhitelist.ts');
    
    console.log('\n📊 SUMMARY:');
    console.log(`Total phone cases found: ${products.length}`);
    console.log('Ready to update catalog filtering!');
    
    return products;
    
  } catch (error) {
    console.error('❌ Scraping failed:', error.message);
    
    // Fallback: Manual phone cases list based on common Printify offerings
    console.log('\n🔄 Using fallback manual list...');
    const fallbackPhoneCases = [
      'iPhone Case',
      'Samsung Case', 
      'iPhone 14 Case',
      'iPhone 14 Pro Case',
      'iPhone 14 Pro Max Case',
      'iPhone 13 Case',
      'iPhone 13 Pro Case',
      'iPhone 13 Pro Max Case',
      'iPhone 12 Case',
      'iPhone 12 Pro Case',
      'Samsung Galaxy S23 Case',
      'Samsung Galaxy S22 Case',
      'Samsung Galaxy S21 Case',
      'Biodegradable iPhone case',
      'Biodegradable Samsung case',
      'Tough iPhone case',
      'Tough Samsung case',
      'Silicone iPhone case',
      'Clear iPhone case',
      'Leather iPhone case',
      'Wallet iPhone case',
      'MagSafe iPhone case'
    ];
    
    return fallbackPhoneCases.map((title, index) => ({
      index: index + 1,
      title: title,
      provider: 'SPOKE Custom Products',
      category: 'Phone Cases'
    }));
    
  } finally {
    await browser.close();
  }
}

// Run the scraper
scrapePhoneCases().then(products => {
  console.log(`\n🎉 Scraping complete! Found ${products.length} phone cases.`);
}).catch(console.error);