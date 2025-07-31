# Curated Catalog Testing Guide

## 🎯 What We've Implemented

We've successfully pivoted from 1000+ random products to a **curated apparel + accessories focus**:

### **Core Changes Made:**
1. ✅ **Smart Filtering** - Only apparel and accessories pass through
2. ✅ **Quality Providers** - Prioritizes Bella+Canvas, Gildan, Hanes, etc.
3. ✅ **Gender Categories** - Separate men's/women's sections  
4. ✅ **Apparel Templates** - Optimized canvas for each clothing type
5. ✅ **Design Guidance** - Category-specific tips and sizing

## 🚀 Deployment & Testing Steps

### Step 1: Deploy Updated Function
```bash
# Deploy the updated catalog function
supabase functions deploy get-product-catalog

# Verify deployment
supabase functions list
```

### Step 2: Test API Directly
```bash
# Test the curated catalog API
curl -X POST "https://nfqvhexieeqbrounrswl.supabase.co/functions/v1/get-product-catalog" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "apikey: YOUR_API_KEY" \
  -d '{"force_refresh": true, "limit": 30}'
```

### Step 3: Frontend Testing
1. **Start Dev Server**: `npm run dev`
2. **Navigate to Canvas**: Go to `/canvas` page
3. **Open Product Catalog**: Click "Change Product" button
4. **Verify Filtering**: Check that only apparel/accessories appear

## 🧪 Expected Test Results

### **API Response Should Show:**
- **50-75 total products** (instead of 1000+)
- **Categories like**:
  - Men's T-Shirts
  - Women's T-Shirts  
  - Men's Hoodies
  - Women's Hoodies
  - Phone Cases
  - Socks
- **NO unwanted categories**: Mugs, Posters, Home Decor, etc.
- **Quality providers**: Bella+Canvas, Gildan, Hanes dominance

### **Frontend Should Show:**
- **Apparel-focused catalog overlay**
- **Design guide appears** with category-specific tips
- **Template optimization** for each product type
- **Professional print areas** for apparel

## 📊 Quality Metrics to Check

### **Curation Success Indicators:**
- ✅ **80%+ from quality providers**
- ✅ **90%+ apparel/accessories** (no random products)
- ✅ **Balanced gender split** (men's vs women's)
- ✅ **No children's/specialty items**
- ✅ **50-75 total products** (manageable selection)

### **Template Success Indicators:**
- ✅ **Print areas adapt** when switching products
- ✅ **Design guide shows** category-specific tips
- ✅ **Canvas boundaries change** for different clothing types
- ✅ **Proper sizing guidance** for each category

## 🔧 Manual Testing Script

If you can't run automated tests, manually verify:

### **1. API Response Check:**
```javascript
// Run in browser console on any page
fetch('https://nfqvhexieeqbrounrswl.supabase.co/functions/v1/get-product-catalog', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
  },
  body: JSON.stringify({ force_refresh: true, limit: 50 })
})
.then(r => r.json())
.then(data => {
  console.log('Total products:', data.products?.length);
  console.log('Categories:', [...new Set(data.products?.map(p => p.category))]);
  console.log('Sample products:', data.products?.slice(0, 5));
});
```

### **2. Frontend Feature Check:**
1. Open `/canvas` page
2. Click "Change Product" 
3. Verify only apparel/accessories appear
4. Switch between products and check canvas updates
5. Verify design guide shows proper tips

### **3. Template System Check:**
1. Select a t-shirt → Canvas should show t-shirt template
2. Select a hoodie → Canvas should adapt to hoodie template  
3. Switch surfaces (front/back) → Print areas should update
4. Check design guide shows category-specific tips

## 🎯 Success Criteria

### **✅ API Level Success:**
- Returns 50-75 curated products
- Only apparel and accessories categories
- Quality providers dominate the results
- No unwanted categories (mugs, posters, etc.)

### **✅ Frontend Level Success:**
- Product catalog shows curated selection
- Design guide appears with contextual tips
- Canvas templates adapt to product types
- Professional print areas for each category

### **✅ User Experience Success:**
- Much faster catalog loading
- Clear, focused product selection
- Professional design guidance
- Optimized canvas for apparel design

## 🚨 Troubleshooting

### **If API Returns 1000+ Products:**
- Function not deployed with latest changes
- Run: `supabase functions deploy get-product-catalog`

### **If Still Getting Mugs/Posters:**
- Filtering logic needs refinement
- Check the `isApparelOrAccessory()` function

### **If No Products Returned:**
- Filtering too restrictive
- Check API logs: `supabase functions logs get-product-catalog`

### **If Templates Not Working:**
- Canvas integration issue
- Check browser console for errors
- Verify template system is imported correctly

## 📈 Performance Benefits

### **Before (1000+ Products):**
- Slow catalog loading
- Choice paralysis for users
- Generic canvas templates
- Unclear brand identity

### **After (50-75 Curated Products):**
- ⚡ **Fast loading** - Much less data
- 🎯 **Clear focus** - Apparel brand identity
- 🎨 **Better templates** - Optimized for clothing
- 💰 **Higher conversion** - Focused selection

## 🎉 Expected Outcome

After successful testing, you should have:
- **Curated 50-75 apparel products** instead of 1000+ random items
- **Professional apparel design experience** with optimized templates
- **Clear brand positioning** as an apparel + accessories platform
- **Better user experience** with focused, quality selection
- **Foundation for growth** with systematic category expansion

This transformation positions your platform as a **professional apparel design tool** rather than a generic POD platform, which should significantly improve user experience and conversion rates.