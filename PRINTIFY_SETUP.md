# Printify Integration Setup

## Personal Automation Tool Configuration

This guide helps you set up your personal Printify API integration for uploading designs from your Library.

## 1. Get Your Printify API Token

1. **Log into Printify Dashboard**
   - Go to [printify.com](https://printify.com) and sign in
   - Navigate to your account settings

2. **Generate API Token**
   - Go to **My Profile** → **Connections** → **API**
   - Click "Generate New Token"
   - Copy the generated token (it starts with `pat_...`)

## 2. Configure Environment Variables

### For Local Development (.env.local)
```bash
# Add this to your .env.local file
PRINTIFY_API_TOKEN=your_printify_token_here
```

### For Supabase Edge Functions
```bash
# Set the secret in Supabase Dashboard
npx supabase secrets set PRINTIFY_API_TOKEN=your_printify_token_here
```

Or via Supabase Dashboard:
1. Go to your Supabase project
2. Navigate to **Settings** → **Edge Functions**  
3. Add environment variable: `PRINTIFY_API_TOKEN`

## 3. Deploy the Edge Function

```bash
# Deploy the new upload function
npx supabase functions deploy printify-image-upload
```

## 4. Test the Integration

### **Method 1: Using Your App (Recommended)**

1. **Generate a Design**
   - Use the Design page to create AI designs
   - Save them to your Library

2. **Upload to Printify**
   - Go to Library page
   - Select one or more designs
   - Click "Upload to Printify" button
   - Check console for success messages

3. **Verify in Printify**
   - Log into your Printify dashboard
   - Go to **My Images** section
   - Your uploaded designs should appear there

### **Method 2: Direct Function Testing**

Test with your actual Supabase image:

```bash
# Generate test payload with real image
node generate-test-json.js

# Test the function locally
curl -X POST "http://localhost:54321/functions/v1/printify-image-upload" \
  -H "Content-Type: application/json" \
  -d @printify-test-payload.json
```

### **Method 3: Manual Test JSON**

Your image URL:
```
https://nfqvhexieeqbrounrswl.supabase.co/storage/v1/object/public/generated-images/435d0601-a678-4e57-868e-752206d82c7e/i-want-to-create-a-simple-cart-1753543605187-w9j7o6.png
```

1. Download the image and convert to base64
2. Use this JSON structure:
```json
{
  "base64Image": "data:image/png;base64,YOUR_BASE64_HERE",
  "fileName": "simple-cart-design.png"
}
```

## 5. Using Your Uploaded Images

1. **Create Products in Printify**
   - Go to **Catalog** in Printify dashboard
   - Choose a product (t-shirt, hoodie, etc.)
   - Click "Start Designing"
   - Your uploaded images will be available in "My Images"

2. **Design Workflow**
   - Drag your AI-generated design onto the product
   - Adjust size and positioning
   - Add to your store or create mockups

## Troubleshooting

### Upload Failures
- Check console logs for detailed error messages
- Verify API token is correctly set
- Ensure images are under 20MB

### API Token Issues
- Token format should start with `pat_`
- Make sure token has proper permissions
- Regenerate token if needed

### Edge Function Issues
```bash
# Check function logs
npx supabase functions logs printify-image-upload

# Redeploy if needed  
npx supabase functions deploy printify-image-upload --no-verify-jwt
```

## Your Personal Workflow

✅ **Generate** → AI designs using OCIL system  
✅ **Save** → Designs automatically saved to Library  
✅ **Select** → Choose designs in Library interface  
✅ **Upload** → Click "Upload to Printify" button  
✅ **Design** → Create products manually in Printify dashboard  

This automation tool eliminates the need for manual image uploading while keeping full control over your design process.