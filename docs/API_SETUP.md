# Promptheos AI API Setup Guide

This guide will help you configure the AI services for Promptheos to enable design generation and mockup creation.

## Quick Start

1. **Copy environment template**:
   ```bash
   cp .env.example .env.local
   ```

2. **Configure at least one AI service** (see sections below)

3. **Test your configuration**:
   ```bash
   curl http://localhost:54322/functions/v1/health-check/test
   ```

## Required Services

### Supabase (Required)
Your Supabase project credentials - already configured if you're running this project.

**What it does**: Database, authentication, storage, and Edge Functions hosting.

## AI Image Generation Services

**You need at least ONE of these services for design generation:**

### 1. OpenAI DALL-E 3 (Recommended)
**Best for**: High-quality, reliable image generation with excellent prompt understanding.

**Setup**:
1. Go to [OpenAI Platform](https://platform.openai.com/api-keys)
2. Create an account and add billing information
3. Generate an API key
4. Add to your environment:
   ```bash
   OPENAI_API_KEY=sk-your_api_key_here
   ```

**Cost**: ~$0.04 per 1024x1024 image
**Rate Limits**: 5 requests/minute for free tier
**Quality**: Excellent

### 2. Replicate Flux Pro (Alternative)
**Best for**: Cost-effective, good quality, flexible sizing options.

**Setup**:
1. Go to [Replicate](https://replicate.com/account/api-tokens)
2. Create an account
3. Generate an API token
4. Add to your environment:
   ```bash
   REPLICATE_API_TOKEN=r8_your_token_here
   ```

**Cost**: ~$0.005 per image (much cheaper)
**Rate Limits**: 10 requests/minute
**Quality**: Very good

### 3. Stability AI SDXL (Alternative)
**Best for**: Fast generation, good for testing, open-source model.

**Setup**:
1. Go to [Stability AI](https://platform.stability.ai/account/keys)
2. Create an account
3. Generate an API key
4. Add to your environment:
   ```bash
   STABILITY_API_KEY=sk-your_api_key_here
   ```

**Cost**: ~$0.02 per image
**Rate Limits**: 15 requests/minute
**Quality**: Good

## Mockup Generation Services (Optional)

**These services enhance mockup quality but aren't required:**

### 1. Bannerbear (Professional)
**Best for**: Professional-quality product mockups with templates.

**Setup**:
1. Go to [Bannerbear](https://www.bannerbear.com/account/settings/api-keys)
2. Create an account (free tier available)
3. Generate an API key
4. Add to your environment:
   ```bash
   BANNERBEAR_API_KEY=bb_your_key_here
   ```

**Fallback**: Canvas-based mockup generation is always available.

### 2. Photopea (Canvas-based)
**Best for**: Advanced image editing capabilities in the browser.

**Setup**:
1. Go to [Photopea API](https://www.photopea.com/api)
2. Get an API key
3. Add to your environment:
   ```bash
   PHOTOPEA_API_KEY=your_key_here
   ```

## Configuration Priority

Services are used in priority order:

**AI Generation**:
1. OpenAI (priority 1)
2. Replicate (priority 2)  
3. Stability AI (priority 3)

**Mockup Generation**:
1. Bannerbear (priority 1)
2. Photopea (priority 2)
3. Canvas fallback (always available)

## Testing Your Setup

### 1. Health Check
```bash
curl http://localhost:54322/functions/v1/health-check/status
```

Should return:
```json
{
  "status": "healthy",
  "services": {
    "ai_openai": { "status": "healthy" },
    "storage": { "status": "healthy" }
  }
}
```

### 2. Configuration Check
```bash
curl http://localhost:54322/functions/v1/health-check/config
```

### 3. Run All Tests
```bash
curl http://localhost:54322/functions/v1/health-check/test
```

### 4. Test Specific Service
```bash
curl "http://localhost:54322/functions/v1/health-check/test?suite=ai"
```

## Troubleshooting

### Common Issues

1. **"No AI services configured"**
   - Make sure at least one AI service API key is set
   - Check that environment variables are loaded correctly

2. **"API key not configured"**
   - Verify your API key is correct
   - Check for extra spaces or characters

3. **Rate limit errors**
   - You're hitting API limits - wait or upgrade your plan
   - Try using a different AI service

4. **"Service unavailable"**
   - The AI service might be down
   - Check service status pages
   - Try a different service

### Debug Mode

Enable debug logging:
```bash
DEBUG=true
```

This will show detailed logs of API calls and responses.

### Test Mode

For development, you can enable mock responses:
```bash
TEST_MODE=true
MOCK_AI_RESPONSES=true
```

## Cost Management

### Recommended Setup for Different Budgets

**Free/Testing**:
- Use Replicate (cheapest)
- Set rate limits low
- Enable mock responses for development

**Small Business**:
- Primary: Replicate
- Fallback: Stability AI
- Optional: Bannerbear free tier

**Production**:
- Primary: OpenAI (best quality)
- Fallback: Replicate (cost-effective)
- Mockups: Bannerbear professional

### Rate Limiting

Configure rate limits in your environment:
```bash
RATE_LIMIT_ENABLED=true
REDIS_URL=redis://localhost:6379  # Optional for distributed rate limiting
```

## Environment Variables Reference

| Variable | Required | Description | Example |
|----------|----------|-------------|---------|
| `OPENAI_API_KEY` | No* | OpenAI API key | `sk-...` |
| `REPLICATE_API_TOKEN` | No* | Replicate API token | `r8_...` |
| `STABILITY_API_KEY` | No* | Stability AI API key | `sk-...` |
| `BANNERBEAR_API_KEY` | No | Bannerbear API key | `bb_...` |
| `PHOTOPEA_API_KEY` | No | Photopea API key | `...` |
| `DEBUG` | No | Enable debug logging | `true` |
| `RATE_LIMIT_ENABLED` | No | Enable rate limiting | `true` |

*At least one AI service is required.

## Support

If you encounter issues:

1. Check the health endpoint: `/functions/v1/health-check/status`
2. Run the test suite: `/functions/v1/health-check/test`
3. Enable debug mode and check logs
4. Verify your API keys are correct and have sufficient credits

## Security Notes

- Never commit API keys to version control
- Use environment variables for all sensitive configuration
- Rotate API keys regularly
- Monitor usage and set up billing alerts
- Use least-privilege access when possible

## Next Steps

Once your API services are configured:

1. Test the complete workflow: Design → Refine → Place
2. Configure user preferences and auto-save settings
3. Set up monitoring and alerting
4. Configure production deployment settings