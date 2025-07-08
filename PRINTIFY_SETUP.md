# Printify API Setup Guide

## Overview

Fashai-Brand-Forge integrates with Printify for print-on-demand fulfillment. The platform is designed to work in **demo mode** without API keys, but requires Printify credentials for production order processing.

## Current Status

✅ **Demo Mode Ready**: Platform works end-to-end with test data  
⚠️ **Production Mode**: Requires API configuration (see below)

## Required Environment Variables

Add these to your Supabase Edge Functions environment:

```bash
PRINTIFY_API_TOKEN=your_printify_api_token_here
PRINTIFY_SHOP_ID=your_printify_shop_id_here
```

## Step-by-Step Setup

### 1. Create Printify Account (Free)

1. Go to [Printify.com](https://printify.com) and create an account
2. Complete the basic shop setup process
3. Note: Free tier is sufficient for testing

### 2. Generate API Token

1. Navigate to [Printify API Settings](https://printify.com/app/account/api)
2. Click "Generate new token"
3. Copy the API token (starts with `pat_...`)
4. **Save this token securely** - it won't be shown again

### 3. Get Shop ID

1. Go to your Printify dashboard
2. Navigate to "My Stores" or "Shops"
3. Copy the Shop ID from the URL or settings
   - URL format: `https://printify.com/app/store/{SHOP_ID}/...`
   - The Shop ID is typically a numeric value

### 4. Configure Supabase Environment Variables

#### Option A: Supabase Dashboard
1. Go to your Supabase project dashboard
2. Navigate to Settings → Edge Functions
3. Add environment variables:
   - `PRINTIFY_API_TOKEN`: Your API token from step 2
   - `PRINTIFY_SHOP_ID`: Your Shop ID from step 3

#### Option B: Supabase CLI
```bash
# Set environment variables
supabase secrets set PRINTIFY_API_TOKEN=your_token_here
supabase secrets set PRINTIFY_SHOP_ID=your_shop_id_here

# Deploy functions to apply changes
supabase functions deploy
```

## Verification

### Test API Configuration

1. **Check Function Health**:
   ```bash
   curl -X POST 'https://your-project.supabase.co/functions/v1/health-check' \
     -H 'Authorization: Bearer YOUR_ANON_KEY'
   ```

2. **Test Product Fetching**:
   ```bash
   curl -X GET 'https://your-project.supabase.co/functions/v1/printify-products-standalone'
   ```

3. **Verify in App**:
   - Create a design in the app
   - Check if real Printify products load (not demo products)
   - Attempt to place a test order

### Expected Behavior Changes

**With API Keys Configured**:
- ✅ Real Printify product catalog loads
- ✅ Actual product prices and variants
- ✅ Real mockup generation
- ✅ Production orders sent to Printify
- ✅ Order tracking and fulfillment

**Without API Keys (Demo Mode)**:
- 📸 Stock images used instead of AI generation
- 🛍️ Hardcoded demo products shown
- 🧪 Test orders saved to database only
- 📱 App remains fully functional for testing

## Integration Features

### Supported Operations

1. **Product Catalog Management**
   - Fetch products from Printify catalog
   - Cache products locally for performance
   - Support for multiple product types (t-shirts, hoodies, etc.)

2. **Order Processing**
   - Create products with custom designs
   - Process orders with customer information
   - Handle shipping calculations
   - Track order status and fulfillment

3. **Mockup Generation**
   - Generate product mockups with designs
   - Support for multiple print areas
   - High-quality preview images

4. **Error Handling**
   - Graceful fallbacks for API failures
   - Comprehensive error logging
   - User-friendly error messages

### Rate Limiting

The integration includes built-in rate limiting to respect Printify API limits:
- Product fetching: Cached for 1 hour
- Order creation: No artificial limits
- Mockup generation: Cached per design

## Troubleshooting

### Common Issues

1. **"Printify integration not configured" Error**
   - **Cause**: Missing `PRINTIFY_API_TOKEN` or `PRINTIFY_SHOP_ID`
   - **Solution**: Add both environment variables to Supabase

2. **Products Not Loading**
   - **Cause**: Invalid API token or network issues
   - **Solution**: Verify token is correct and has proper permissions

3. **Orders Failing**
   - **Cause**: Invalid shop ID or insufficient account permissions
   - **Solution**: Check shop ID format and ensure account is properly set up

4. **Demo Mode Stuck**
   - **Cause**: Environment variables not deployed properly
   - **Solution**: Redeploy Edge Functions after setting variables

### Debug Mode

Enable debug logging by checking the Supabase Functions logs:

```bash
# View real-time logs
supabase functions logs

# Check specific function
supabase functions logs --function-name printify-orders-standalone
```

## Security Considerations

- **API Token Security**: Never expose API tokens in client-side code
- **Environment Variables**: Store credentials only in Supabase Edge Functions
- **Access Control**: API calls require user authentication (JWT)
- **Rate Limiting**: Built-in protection against API abuse

## Cost Considerations

### Printify Costs
- **Account**: Free tier available
- **API Usage**: No additional charges for API calls
- **Order Fees**: Standard Printify product costs + shipping

### Supabase Costs
- **Function Invocations**: Charged per API call
- **Database Storage**: Minimal impact from product cache
- **Bandwidth**: Standard rates for API responses

## Production Checklist

Before going live with real orders:

- [ ] Printify account verified and shop set up
- [ ] API token generated and configured
- [ ] Shop ID verified and configured  
- [ ] Test order successfully processed
- [ ] Payment processing integrated (separate setup)
- [ ] Error handling tested
- [ ] Rate limiting verified
- [ ] Backup plans for API failures documented

## Next Steps

1. **Configure API Keys**: Follow steps 1-4 above
2. **Test Integration**: Verify with test orders
3. **Payment Setup**: Configure Stripe or payment processor
4. **Go Live**: Enable production order processing

For additional support, check the Printify API documentation at https://developers.printify.com/