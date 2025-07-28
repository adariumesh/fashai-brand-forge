# n8n OCIL Setup Guide

## Quick Setup Checklist

### 1. n8n Instance Setup
- [ ] Deploy n8n instance (cloud or self-hosted)
- [ ] Configure SSL/HTTPS for webhooks
- [ ] Set up API authentication
- [ ] Install required nodes (if any custom nodes needed)

### 2. Credentials Configuration
- [ ] Add OpenAI API credentials
- [ ] Add HuggingFace API credentials
- [ ] Add Remove.bg API credentials
- [ ] Set up webhook authentication token

### 3. Workflow Import
- [ ] Import conversation analysis workflow
- [ ] Import asset generation workflow
- [ ] Configure webhook URLs
- [ ] Test workflow connections

### 4. Environment Integration
- [ ] Update frontend environment variables
- [ ] Test webhook connectivity
- [ ] Verify fallback to Edge Functions
- [ ] Monitor workflow performance

---

## Detailed Setup Instructions

### Step 1: n8n Instance Preparation

#### Option A: n8n Cloud (Recommended)
1. Sign up at [n8n.cloud](https://n8n.cloud)
2. Create new workspace
3. Note your webhook URL: `https://[your-instance].app.n8n.cloud`

#### Option B: Self-Hosted
1. Deploy n8n using Docker:
```bash
docker run -it --rm \
  --name n8n \
  -p 5678:5678 \
  -v ~/.n8n:/home/node/.n8n \
  n8nio/n8n
```

2. Configure reverse proxy with SSL for webhook access

### Step 2: Credential Setup

#### 2.1 OpenAI API Credential
1. Go to Settings → Credentials
2. Add new credential: "OpenAI"
3. Enter your OpenAI API key
4. Name: `openAiApi`

#### 2.2 HuggingFace API Credential
1. Add new credential: "HTTP Header Auth"
2. Header Name: `Authorization`
3. Header Value: `Bearer YOUR_HUGGINGFACE_TOKEN`
4. Name: `huggingFaceApi`

#### 2.3 Remove.bg API Credential
1. Add new credential: "HTTP Header Auth"
2. Header Name: `X-Api-Key`
3. Header Value: `YOUR_REMOVEBG_TOKEN`
4. Name: `removeBgApi`

#### 2.4 Webhook Authentication
1. Add new credential: "HTTP Header Auth"
2. Header Name: `Authorization`
3. Header Value: `Bearer YOUR_N8N_API_KEY`
4. Name: `webhookAuth`

### Step 3: Workflow Creation

#### 3.1 Conversation Analysis Workflow

**Create New Workflow:**
1. Click "Add workflow"
2. Name: "OCIL Conversation Analysis"

**Add Nodes:**

1. **Webhook Trigger Node**
   - Type: Webhook
   - HTTP Method: POST
   - Path: `ocil-conversation`
   - Authentication: Header Auth (use `webhookAuth` credential)

2. **Input Validation Node**
   - Type: Function
   - Code:
   ```javascript
   const { conversationHistory, currentContext, sessionId } = $input.item.json;

   if (!conversationHistory || !Array.isArray(conversationHistory)) {
     throw new Error('Invalid conversationHistory');
   }

   if (!sessionId) {
     throw new Error('sessionId required');
   }

   return { json: $input.item.json };
   ```

3. **Conversation Analysis Agent**
   - Type: OpenAI
   - Resource: Chat
   - Model: gpt-4o-mini
   - System Message:
   ```
   You are a design intelligence analyst. Analyze conversations to understand what users REALLY want to create. Extract: 1) True design intent, 2) Production requirements, 3) Implicit needs. Focus on single vs multiple objects, production vs concept, quality requirements.
   ```
   - User Message:
   ```
   ={{$json.conversationHistory.map(msg => `${msg.role}: ${msg.content}`).join('\n')}}

   Current context: {{JSON.stringify($json.currentContext)}}

   Analyze this conversation and determine the user's true design intent.
   ```

4. **Intent Extraction Node**
   - Type: Function
   - Code: (Copy from n8n-webhook-config.json)

5. **Readiness Check Node**
   - Type: Function
   - Code: (Copy from n8n-webhook-config.json)

6. **Route: Ready vs Continue**
   - Type: IF
   - Condition: `{{$json.readyToGenerate}} = true`

7. **Prompt Construction Agent** (True branch)
   - Type: OpenAI
   - Model: gpt-4
   - System Message:
   ```
   You are a prompt engineering expert for production-ready design assets. Create precise prompts that ensure: single object generation, professional quality, production-ready specifications. NEVER create prompts that could result in multiple variations or concept boards.
   ```

8. **Follow-up Question Agent** (False branch)
   - Type: OpenAI
   - Model: gpt-4o-mini
   - System Message:
   ```
   Generate a focused follow-up question to gather missing design context. Ask ONE specific question about the design requirements, focusing on production needs for large-format printing.
   ```

9. **Format Response Node**
   - Type: Function
   - Code: (Copy from n8n-webhook-config.json)

**Connect Nodes:**
```
Webhook → Input Validation → Conversation Analysis → Intent Extraction → Readiness Check → Route
                                                                                        ├─True→ Prompt Construction ┐
                                                                                        └─False→ Follow-up Question ┘
                                                                                                                    ↓
                                                                                                            Format Response
```

#### 3.2 Asset Generation Workflow

**Create New Workflow:**
1. Click "Add workflow"
2. Name: "OCIL Asset Generation"

**Add Nodes:**

1. **Generation Webhook**
   - Type: Webhook
   - Path: `ocil-generation`
   - Authentication: Header Auth

2. **AI Generation Router**
   - Type: IF
   - Condition: `{{$json.generationMetadata.modelRecommendation}} = "dalle3"`

3. **DALL-E 3 Generation** (True branch)
   - Type: OpenAI
   - Resource: Image
   - Operation: Generate
   - Prompt: `={{$('Generation Webhook').item.json.enhancedPrompt}}`

4. **Stable Diffusion 3 Generation** (False branch)
   - Type: HTTP Request
   - Method: POST
   - URL: `https://api-inference.huggingface.co/models/stabilityai/stable-diffusion-3-medium-diffusers`
   - Headers: Authorization with HuggingFace credential

5. **Background Removal**
   - Type: HTTP Request
   - Method: POST
   - URL: `https://api.remove.bg/v1.0/removebg`
   - Headers: X-Api-Key with Remove.bg credential

6. **Quality Validation**
   - Type: Function
   - Code: (Copy from n8n-webhook-config.json)

**Connect Nodes:**
```
Webhook → Router ├─DALL-E 3 ┐
                 └─SD3      ┘
                            ↓
                   Background Removal → Quality Validation
```

### Step 4: Testing Workflows

#### 4.1 Test Conversation Workflow
```bash
curl -X POST "https://your-n8n.webhooks.com/webhook/ocil-conversation" \
  -H "Authorization: Bearer YOUR_N8N_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "conversationHistory": [
      {"role": "user", "content": "I want a penguin design"}
    ],
    "currentContext": {},
    "userId": "test-user",
    "userTier": "free",
    "sessionId": "test-session-123"
  }'
```

#### 4.2 Test Generation Workflow
```bash
curl -X POST "https://your-n8n.webhooks.com/webhook/ocil-generation" \
  -H "Authorization: Bearer YOUR_N8N_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "optimizedPrompt": "single penguin design",
    "enhancedPrompt": "single penguin design, professional quality artwork, isolated on white background",
    "finalContext": {"designType": "graphic"},
    "generationMetadata": {"modelRecommendation": "sd3"},
    "sessionId": "test-session-123"
  }'
```

### Step 5: Frontend Integration

#### 5.1 Environment Variables
Add to your `.env.local`:
```
NEXT_PUBLIC_N8N_WEBHOOK_URL=https://your-n8n.webhooks.com
NEXT_PUBLIC_N8N_API_KEY=your-n8n-api-key
```

#### 5.2 Update Frontend Component
Modify `ConversationalPromptForm-OCIL.tsx`:

```typescript
import { n8nOCILService, generateSessionId } from '@/services/n8nOCILService';

// Replace existing conversation handler
const handleConversation = async (userMessage: string) => {
  const sessionId = generateSessionId();
  
  const result = await n8nOCILService.processConversation({
    conversationHistory: [...messages, {role: 'user', content: userMessage}],
    currentContext: conversationContext,
    userId: user?.id,
    userTier: user ? 'premium' : 'free',
    sessionId
  });

  // Handle result - much simpler than before!
  if (result.readyToGenerate) {
    handleGeneration(result);
  } else {
    addAIMessage(result.response);
  }
};
```

### Step 6: Monitoring & Debugging

#### 6.1 n8n Monitoring
- Check workflow execution logs
- Monitor success/failure rates
- Review execution times

#### 6.2 Error Handling
- Workflows include retry logic
- Fallback to Edge Functions on failure
- Error logging and alerting

#### 6.3 Performance Optimization
- Monitor webhook response times
- Optimize AI model routing
- Adjust timeout settings

---

## Troubleshooting

### Common Issues

#### Webhook Not Receiving Requests
- Check SSL certificate
- Verify authentication headers
- Check firewall settings
- Test webhook URL directly

#### OpenAI API Errors
- Verify API key validity
- Check rate limits
- Monitor token usage
- Review model availability

#### Background Removal Fails
- Check Remove.bg API key
- Verify image URL accessibility
- Monitor API usage limits
- Test with different image formats

#### Workflow Execution Errors
- Check node connections
- Verify credential configuration
- Review function code syntax
- Test individual nodes

### Debugging Steps

1. **Check Webhook Logs**
   - Go to workflow execution history
   - Review input/output data
   - Check error messages

2. **Test Node by Node**
   - Use "Execute Node" feature
   - Verify data flow between nodes
   - Check credential access

3. **Monitor API Usage**
   - Track OpenAI token consumption
   - Monitor Remove.bg usage
   - Check HuggingFace limits

---

## Advanced Configuration

### Custom Model Routing
Modify the routing logic in the generation workflow to add more sophisticated model selection based on:
- User tier
- Design complexity
- Cost optimization
- Quality requirements

### Quality Enhancement
Add additional processing nodes for:
- Image upscaling
- Edge smoothing
- Color optimization
- Format conversion

### Analytics Integration
Add nodes for:
- Cost tracking
- Performance monitoring
- User behavior analysis
- A/B testing

---

## Security Considerations

1. **API Key Management**
   - Store credentials securely in n8n
   - Rotate API keys regularly
   - Monitor for unauthorized usage

2. **Webhook Security**
   - Use strong authentication tokens
   - Implement rate limiting
   - Validate input data

3. **Data Privacy**
   - Avoid logging sensitive user data
   - Implement data retention policies
   - Comply with privacy regulations

---

This setup guide provides everything needed to implement the n8n-powered OCIL architecture, moving complex AI logic from your codebase to visual, maintainable workflows!