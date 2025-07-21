# Replicate API Setup for 4K Enhancement

## Required for Phase 1 Completion

The 4K enhancement pipeline now uses **real Replicate API** instead of placeholder fallbacks.

## Setup Instructions

### 1. Get Replicate API Token
1. Go to [Replicate.com](https://replicate.com)
2. Sign up/login to your account
3. Navigate to [API Tokens](https://replicate.com/account/api-tokens)
4. Create a new API token
5. Copy the token (format: `r8_...`)

### 2. Configure Supabase Environment Variables

#### Option A: Supabase Dashboard
1. Go to your Supabase project dashboard
2. Navigate to Settings → Edge Functions
3. Add environment variable:
   - Key: `REPLICATE_API_TOKEN`
   - Value: `your_replicate_token_here`

#### Option B: Supabase CLI
```bash
supabase secrets set REPLICATE_API_TOKEN=your_replicate_token_here
```

### 3. Deploy Updated Function
```bash
supabase functions deploy 4k-enhancement
```

## API Details

**Model**: Real-ESRGAN on Replicate  
**Version**: `f121d640bd286e1fdc67f9799164c1d5be36ff74576ee11c803ae5b665dd46aa`  
**Cost**: ~$0.0021 per enhancement  
**Processing Time**: 10-30 seconds average  

## Testing

Test the enhancement works:
```bash
curl -X POST 'https://your-project.supabase.co/functions/v1/4k-enhancement' \
  -H 'Authorization: Bearer YOUR_ANON_KEY' \
  -H 'Content-Type: application/json' \
  -d '{
    "imageUrl": "https://example.com/test-image.jpg",
    "quality": "high",
    "scaleFactor": 4
  }'
```

## Real vs Previous Implementation

### ❌ Previous (Misleading)
- Fallback returned original URL
- No actual enhancement processing
- Fake "success" responses

### ✅ Current (Real)
- Uses actual Replicate Real-ESRGAN API
- Real image processing and upscaling
- Honest error handling when service fails
- Actual processing time measurement

## Phase 1 Requirements Met

- ✅ **Real 4K Enhancement**: No more placeholder fallbacks
- ✅ **<90 Second Processing**: API typically completes in 10-30s
- ✅ **Error Handling**: Honest failures instead of fake success
- ✅ **Quality Options**: High/medium/fast quality settings
- ✅ **Image Detection**: Real dimension parsing for JPEG/PNG

## Cost Considerations

- **Development**: Use sparingly during testing
- **Production**: ~$0.002 per enhancement
- **Alternative**: For high-volume, consider self-hosted Real-ESRGAN

## Troubleshooting

### Common Issues
1. **Invalid API Token**: Check token format starts with `r8_`
2. **Rate Limits**: Replicate has usage limits on free tier
3. **Image URL Issues**: Ensure image URLs are publicly accessible
4. **Timeout**: Large images may take longer, adjust polling timeout

### Debug Mode
Set `console.log` in the function to debug API responses:
```typescript
console.log('Replicate response:', await replicateResponse.json());
```

---

**Note**: This is now a **real implementation** that requires actual Replicate API credentials. No more fake fallbacks or placeholder responses.