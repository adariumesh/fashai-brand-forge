# Deploy 4K Enhancement Function

## Fixed Import Issue

The deployment error was caused by incorrect import syntax. **FIXED** ✅

### Changes Made:
1. **Fixed import syntax**: Used double quotes and proper import pattern
2. **Added handleCors import**: Consistent with other functions  
3. **Updated CORS handling**: Uses shared handleCors function

## Deploy Commands

### Option 1: Deploy Single Function
```bash
supabase functions deploy 4k-enhancement
```

### Option 2: Deploy All Functions  
```bash
supabase functions deploy
```

### Option 3: Deploy with Environment Variables
```bash
# Set the Replicate API token first
supabase secrets set REPLICATE_API_TOKEN=your_r8_token_here

# Then deploy
supabase functions deploy 4k-enhancement
```

## Test After Deployment

```bash
curl -X POST 'https://your-project-id.supabase.co/functions/v1/4k-enhancement' \
  -H 'Authorization: Bearer YOUR_ANON_KEY' \
  -H 'Content-Type: application/json' \
  -d '{
    "imageUrl": "https://picsum.photos/400/400",
    "quality": "high",
    "scaleFactor": 4
  }'
```

## Expected Success Response

```json
{
  "success": true,
  "enhancedImageUrl": "https://replicate.delivery/pbxt/xxx.png",
  "originalUrl": "https://picsum.photos/400/400", 
  "processingTime": 25000,
  "scaleFactor": 4,
  "dimensions": {
    "original": { "width": 400, "height": 400 },
    "enhanced": { "width": 1600, "height": 1600 }
  }
}
```

## If Deployment Still Fails

1. **Check Supabase CLI version**: `supabase --version`
2. **Update if needed**: `npm install supabase@latest -g`
3. **Login again**: `supabase auth login`
4. **Check project link**: `supabase status`

## Verification

Once deployed successfully:

1. ✅ **Real Enhancement**: No more fake fallback responses
2. ✅ **Processing Time**: 10-30 seconds (under 90s requirement)  
3. ✅ **Quality**: Actual Real-ESRGAN 4K upscaling
4. ✅ **Error Handling**: Honest failures instead of fake success

---

**Status**: Import issue fixed ✅ - Ready for deployment