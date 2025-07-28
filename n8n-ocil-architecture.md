# n8n-Powered OCIL Architecture Design

## Overview
This document outlines the n8n workflow architecture for OCIL (Omni-Modal Creative Intelligence Layer), moving complex AI logic from our codebase to visual workflows for better maintainability and iteration speed.

---

## Core Architecture

### **Current Problem:**
- Complex AI logic scattered across multiple Edge Functions
- Difficult to debug conversation → prompt translation
- Hard to iterate on multi-agent workflows
- Prompt accuracy issues causing wrong generation results

### **n8n Solution:**
- Visual workflow for complex AI agent coordination
- Easy debugging and iteration
- Clean separation: Frontend (React) + AI Intelligence (n8n)
- Multi-agent prompt construction with validation

---

## Workflow Design

### **Workflow 1: OCIL Conversation Intelligence**
**Trigger:** Webhook from frontend chat interface
**Purpose:** Analyze conversation and build accurate prompts

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Webhook       │───▶│  Conversation    │───▶│  Intent         │
│   (Frontend)    │    │  Analysis Agent  │    │  Analysis       │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                │                        │
                                ▼                        ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Context       │◀───│  GPT-4o Mini     │───▶│  Design         │
│   Extraction    │    │  Analysis        │    │  Requirements   │
└─────────────────┘    └──────────────────┘    └─────────────────┘
        │                                              │
        ▼                                              ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Prompt        │◀───│  Multi-Agent     │───▶│  Validation     │
│   Construction  │    │  Reasoning       │    │  Agent          │
└─────────────────┘    └──────────────────┘    └─────────────────┘
        │                                              │
        ▼                                              ▼
┌─────────────────┐                           ┌─────────────────┐
│   AI Model      │                           │   Ready for     │
│   Routing       │                           │   Generation    │
└─────────────────┘                           └─────────────────┘
```

### **Workflow 2: Asset Generation & Processing**
**Trigger:** Successful prompt construction from Workflow 1
**Purpose:** Generate and process production-ready assets

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Optimized     │───▶│  AI Generation   │───▶│  Quality        │
│   Prompt        │    │  (DALL-E/SD3)    │    │  Validation     │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                │                        │
                                ▼                        ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Background    │◀───│  Asset           │───▶│  Enhancement    │
│   Removal       │    │  Processing      │    │  Pipeline       │
└─────────────────┘    └──────────────────┘    └─────────────────┘
        │                                              │
        ▼                                              ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Final Asset   │◀───│  Quality Check   │───▶│  Format         │
│   Validation    │    │  & Retry Logic   │    │  Optimization   │
└─────────────────┘    └──────────────────┘    └─────────────────┘
        │
        ▼
┌─────────────────┐
│   Return to     │
│   Frontend      │
└─────────────────┘
```

---

## Detailed Node Specifications

### **Workflow 1 Nodes:**

#### **1. Webhook Trigger**
```json
{
  "method": "POST",
  "path": "/webhook/ocil-conversation",
  "authentication": "API_KEY",
  "expectedData": {
    "conversationHistory": "Array<{role: string, content: string}>",
    "userId": "string",
    "userTier": "string",
    "currentContext": "Partial<ConversationContext>"
  }
}
```

#### **2. Conversation Analysis Agent (GPT-4o Mini)**
```json
{
  "model": "gpt-4o-mini",
  "systemPrompt": "You are a design intelligence analyst. Your job is to understand what the user REALLY wants to create. Analyze the conversation and extract: 1) True design intent, 2) Production requirements, 3) Implicit needs they haven't stated.",
  "temperature": 0.3,
  "maxTokens": 500
}
```

#### **3. Intent Analysis Node (Custom Logic)**
```javascript
// Extract key insights:
// - Single vs multiple objects
// - Production vs concept
// - Print size and placement
// - Professional vs casual
```

#### **4. Design Requirements Node (GPT-4o Mini)**
```json
{
  "model": "gpt-4o-mini",
  "systemPrompt": "Based on the conversation analysis, determine the exact design specifications needed for production-ready assets. Focus on: object count, style requirements, technical specifications, and asset quality standards.",
  "temperature": 0.1,
  "maxTokens": 300
}
```

#### **5. Multi-Agent Reasoning Hub**
```javascript
// Coordinate between:
// - Intent understanding
// - Design specifications
// - Technical requirements
// - Production standards
```

#### **6. Prompt Construction Agent (GPT-4)**
```json
{
  "model": "gpt-4",
  "systemPrompt": "You are a prompt engineering expert specializing in production-ready design assets. Create precise prompts that ensure: single object generation, professional quality, production-ready specifications. Never create prompts that could result in multiple variations or concept boards.",
  "temperature": 0.1,
  "maxTokens": 200
}
```

#### **7. Validation Agent (GPT-4o Mini)**
```json
{
  "model": "gpt-4o-mini",
  "systemPrompt": "Review the constructed prompt and validate it will produce exactly what the user needs: single, professional, production-ready design asset. Check for any terms that might cause variations or multiple objects.",
  "temperature": 0.1,
  "maxTokens": 150
}
```

#### **8. AI Model Routing Logic**
```javascript
// Intelligent routing based on:
// - Prompt complexity
// - Cost optimization
// - Quality requirements
// - User tier
```

### **Workflow 2 Nodes:**

#### **1. AI Generation Node (Conditional)**
```javascript
// Route to either:
// - OpenAI DALL-E 3 API
// - HuggingFace Stable Diffusion 3 API
// Based on routing decision from Workflow 1
```

#### **2. Quality Validation Node**
```javascript
// Check generated image for:
// - Single object (using vision model)
// - Professional quality metrics
// - Production readiness indicators
```

#### **3. Background Removal Node**
```json
{
  "api": "remove.bg",
  "endpoint": "https://api.remove.bg/v1.0/removebg",
  "options": {
    "type": "product",
    "format": "png",
    "quality": "hd"
  }
}
```

#### **4. Enhancement Pipeline**
```javascript
// Optional enhancements:
// - Resolution upscaling
// - Edge cleanup
// - Color optimization
```

#### **5. Final Validation & Retry**
```javascript
// Validate final asset meets standards
// Retry pipeline if quality insufficient
// Maximum 2 retries before fallback
```

---

## API Interface Design

### **Frontend → n8n Communication**

#### **Conversation Endpoint:**
```typescript
interface OCILConversationRequest {
  conversationHistory: Array<{role: 'user' | 'assistant', content: string}>;
  currentContext: Partial<ConversationContext>;
  userId?: string;
  userTier: 'free' | 'premium';
}

interface OCILConversationResponse {
  success: boolean;
  readyToGenerate: boolean;
  response: string;
  contextUpdate?: Partial<ConversationContext>;
  confidence: number;
  // If ready to generate:
  optimizedPrompt?: string;
  generationMetadata?: {
    modelRecommendation: 'dalle3' | 'sd3';
    estimatedCost: number;
    reasoning: string;
  };
}
```

#### **Generation Endpoint:**
```typescript
interface OCILGenerationRequest {
  optimizedPrompt: string;
  generationMetadata: {
    modelRecommendation: 'dalle3' | 'sd3';
    userId?: string;
    userTier: 'free' | 'premium';
  };
}

interface OCILGenerationResponse {
  success: boolean;
  imageUrl?: string;
  transparentImageUrl?: string;
  metadata: {
    modelUsed: string;
    actualCost: number;
    processingTime: number;
    qualityScore: number;
  };
  error?: string;
}
```

---

## Integration Points

### **Frontend Changes Required:**

#### **1. Simplified Conversation Component**
```typescript
// Replace complex Edge Function calls with simple webhook calls
const handleConversation = async (message: string) => {
  const response = await fetch('https://your-n8n.webhooks.com/ocil-conversation', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${N8N_API_KEY}` },
    body: JSON.stringify({
      conversationHistory: [...messages, {role: 'user', content: message}],
      currentContext: conversationContext,
      userId: user?.id,
      userTier: user ? 'premium' : 'free'
    })
  });
  
  const data = await response.json();
  // Handle response - much simpler than current implementation
};
```

#### **2. Simplified Generation Handler**
```typescript
const handleGeneration = async (generationData: any) => {
  const response = await fetch('https://your-n8n.webhooks.com/ocil-generation', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${N8N_API_KEY}` },
    body: JSON.stringify(generationData)
  });
  
  const result = await response.json();
  // Receive production-ready asset with transparent background
  onOCILComplete(result.transparentImageUrl, result.metadata);
};
```

### **Files to Modify:**
- `src/components/design/ConversationalPromptForm-OCIL.tsx` - Simplify to use webhooks
- `src/pages/design-ocil.tsx` - Update generation handling
- Remove complex Edge Functions (move logic to n8n)

### **Files to Keep:**
- `src/utils/ocilCostCalculator.ts` - Still needed for frontend cost display
- All UI/UX components
- Authentication and database logic

---

## Benefits of This Architecture

### **1. Development Velocity**
- Visual debugging of complex AI workflows
- Rapid iteration without code deployments
- Easy A/B testing of different agent configurations

### **2. Maintainability**
- Clear separation of concerns
- AI logic externalized and visualized
- Easier to understand and modify workflows

### **3. Reliability**
- Built-in retry and error handling
- Monitoring and logging capabilities
- Easy rollback to previous workflow versions

### **4. Scalability**
- n8n handles workflow orchestration
- Easy to add new agents or modify existing ones
- Better resource management for AI API calls

---

## Implementation Timeline

### **Phase 1: Workflow Design (Current)**
- [ ] Design detailed n8n workflows
- [ ] Set up n8n instance and configure webhooks
- [ ] Test basic workflow functionality

### **Phase 2: Core Intelligence**
- [ ] Build conversation analysis workflow
- [ ] Implement multi-agent prompt construction
- [ ] Set up AI model routing logic

### **Phase 3: Asset Processing**
- [ ] Integrate background removal pipeline
- [ ] Add quality validation and enhancement
- [ ] Test end-to-end asset generation

### **Phase 4: Frontend Integration**
- [ ] Simplify React components to use webhooks
- [ ] Remove complex Edge Functions
- [ ] Update error handling and user feedback

### **Phase 5: Testing & Optimization**
- [ ] Test production-ready asset quality
- [ ] Optimize workflow performance
- [ ] Monitor costs and adjust routing

---

## Configuration Requirements

### **Environment Variables:**
```
N8N_WEBHOOK_URL=https://your-n8n.webhooks.com
N8N_API_KEY=your-n8n-api-key
OPENAI_API_KEY=your-openai-key
REMOVE_BG_API_KEY=your-removebg-key
```

### **n8n Credentials:**
- OpenAI API (GPT-4o Mini, DALL-E 3)
- HuggingFace API (Stable Diffusion 3)
- Remove.bg API
- Custom webhook authentication

---

This architecture transforms OCIL from complex, hard-to-debug code into visual, maintainable workflows while dramatically improving prompt accuracy and asset quality.