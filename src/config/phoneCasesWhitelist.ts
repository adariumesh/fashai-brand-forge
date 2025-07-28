// Phone Cases Whitelist - Based on Printify Phone Cases Page
// https://printify.com/app/products/accessories/phone-cases

export const PHONE_CASES_WHITELIST = [
  // iPhone Cases
  'iPhone Case',
  'iPhone 14 Case',
  'iPhone 14 Plus Case', 
  'iPhone 14 Pro Case',
  'iPhone 14 Pro Max Case',
  'iPhone 13 Case',
  'iPhone 13 mini Case',
  'iPhone 13 Pro Case',
  'iPhone 13 Pro Max Case',
  'iPhone 12 Case',
  'iPhone 12 mini Case',
  'iPhone 12 Pro Case',
  'iPhone 12 Pro Max Case',
  'iPhone 11 Case',
  'iPhone 11 Pro Case',
  'iPhone 11 Pro Max Case',
  'iPhone XR Case',
  'iPhone XS Case',
  'iPhone XS Max Case',
  'iPhone X Case',
  
  // Samsung Cases
  'Samsung Case',
  'Samsung Galaxy S23 Case',
  'Samsung Galaxy S23+ Case',
  'Samsung Galaxy S23 Ultra Case',
  'Samsung Galaxy S22 Case',
  'Samsung Galaxy S22+ Case',
  'Samsung Galaxy S22 Ultra Case',
  'Samsung Galaxy S21 Case',
  'Samsung Galaxy S21+ Case',
  'Samsung Galaxy S21 Ultra Case',
  'Samsung Galaxy S20 Case',
  'Samsung Galaxy Note 20 Case',
  
  // Specialty Cases
  'Biodegradable iPhone case',
  'Biodegradable Samsung case',
  'Tough iPhone case',
  'Tough Samsung case',
  'Clear iPhone case',
  'Silicone iPhone case',
  'Leather iPhone case',
  'Wallet iPhone case',
  'MagSafe iPhone case',
  
  // Generic
  'Phone Case',
  'Mobile Case',
  'Cell Phone Case'
];

export const isPhoneCaseProduct = (productTitle: string): boolean => {
  const title = productTitle.toLowerCase();
  
  // Check for exact matches first
  const exactMatch = PHONE_CASES_WHITELIST.some(phoneCase => 
    title.includes(phoneCase.toLowerCase())
  );
  
  if (exactMatch) return true;
  
  // Check for phone case patterns
  const phoneCasePatterns = [
    'iphone.*case',
    'samsung.*case', 
    'galaxy.*case',
    'phone.*case',
    'mobile.*case'
  ];
  
  return phoneCasePatterns.some(pattern => {
    const regex = new RegExp(pattern, 'i');
    return regex.test(title);
  });
};

export const PHONE_CASE_PROVIDERS = [
  'SPOKE Custom Products',
  'Printful',
  'Gooten',
  'CustomCat',
  'Prodigi',
  'Print Geek'
];

export const isPhoneCaseProvider = (providerName: string): boolean => {
  return PHONE_CASE_PROVIDERS.some(provider => 
    providerName.toLowerCase().includes(provider.toLowerCase())
  );
};