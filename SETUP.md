# Promptheos Setup Guide

## 🚀 **Production-Ready Platform**

✅ **Complete AI-Powered T-Shirt Design Platform:**
- AI design generation (OpenAI, Replicate, Stability AI)
- Professional mockup generation via Printify
- Complete order processing and fulfillment
- Mobile-first 60-second purchase flow
- Admin dashboard for publication review
- Revenue-generating e-commerce platform

## 🔑 Required API Keys & Configuration

### **AI Image Generation Services** (Choose at least 1)

#### Option 1: OpenAI DALL-E 3 (Recommended)
```bash
OPENAI_API_KEY=sk-...your-key...
```
- **Cost:** ~$0.04 per image (1024x1024)
- **Quality:** Excellent, best for professional designs
- **Speed:** ~15-30 seconds
- **Get key:** https://platform.openai.com/api-keys

#### Option 2: Replicate Flux Pro  
```bash
REPLICATE_API_TOKEN=r8_...your-token...
```
- **Cost:** ~$0.05 per image
- **Quality:** Very good, great for artistic styles
- **Speed:** ~10-20 seconds  
- **Get key:** https://replicate.com/account/api-tokens

#### Option 3: Stability AI SDXL
```bash
STABILITY_API_KEY=sk-...your-key...
```
- **Cost:** ~$0.03 per image
- **Quality:** Good, best for abstract/artistic designs
- **Speed:** ~5-15 seconds
- **Get key:** https://platform.stability.ai/account/keys

### **Mockup Generation Services** (Optional but Recommended)

#### Bannerbear (Product Mockups)
```bash
BANNERBEAR_API_KEY=bb_...your-key...
```
- **Cost:** ~$0.10 per mockup
- **Features:** Professional t-shirt mockups, multiple angles
- **Get key:** https://www.bannerbear.com/account/api-keys

### **Payment Gateway Configuration**

Promptheos supports multiple payment gateways. You can switch between them using the `VITE_ACTIVE_PAYMENT_GATEWAY` environment variable.

```bash
VITE_ACTIVE_PAYMENT_GATEWAY=paypal # or stripe
```

### **Stripe Configuration** (Required if `VITE_ACTIVE_PAYMENT_GATEWAY` is `stripe`)

Stripe is used for secure credit card processing. You will need both a Publishable Key (for frontend) and a Secret Key (for backend).

- **Get keys:** [Stripe Dashboard API Keys](https://dashboard.stripe.com/apikeys)

```bash
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key
STRIPE_SECRET_KEY=sk_test_your_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret # For webhook verification
```

### **Supabase Configuration**

You'll need these from your Supabase project dashboard:
```bash
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

## 📝 Environment Setup

### 1. Create Environment File
Create `.env` in your project root:
```bash
# === REQUIRED: Supabase Configuration ===
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# === PAYMENT GATEWAY CONFIGURATION ===
VITE_ACTIVE_PAYMENT_GATEWAY=paypal # or stripe

# PayPal Configuration (Required if VITE_ACTIVE_PAYMENT_GATEWAY is paypal)
VITE_PAYPAL_CLIENT_ID=your_paypal_client_id
VITE_PAYPAL_CLIENT_SECRET=your_paypal_client_secret
VITE_PAYPAL_ENVIRONMENT=sandbox
VITE_PAYPAL_WEBHOOK_SECRET=your_webhook_secret

# Stripe Configuration (Required if VITE_ACTIVE_PAYMENT_GATEWAY is stripe)
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_your_publishable_key
STRIPE_SECRET_KEY=sk_test_your_secret_key
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret

# === REQUIRED: Choose at least ONE AI service ===
OPENAI_API_KEY=sk-your-openai-key                    # Recommended
REPLICATE_API_TOKEN=r8_your-replicate-token          # Alternative
STABILITY_API_KEY=sk-your-stability-key              # Alternative

# === OPTIONAL: Mockup services ===
BANNERBEAR_API_KEY=bb_your-bannerbear-key

# === OPTIONAL: Advanced configuration ===
DEBUG=true
DENO_ENV=development
```

### 2. Deploy Edge Functions
```bash
# Deploy all functions to Supabase
supabase functions deploy

# Or deploy individually
supabase functions deploy create-asset
supabase functions deploy create-publication  
supabase functions deploy workflow-test
supabase functions deploy health-check
```

### 3. Run Database Migrations
```bash
supabase db push
```

## 🧪 Testing Your Setup

### Quick Test (Mock Mode)
```bash
# Test without API keys (uses mock responses)
node test-workflow.js
```

### Full Test (Real APIs)
1. Visit `/dev-testing` in your app
2. Click "Run Full Test" 
3. Check system health and service status

### Manual Workflow Test
1. Go to `/design` - Enter a prompt
2. Go to `/refine` - Review generated design  
3. Go to `/place` - See placement suggestions and mockups

## 💰 Cost Estimates

**Conservative usage (10 designs/day):**
- AI Generation: $12-15/month
- Mockup Generation: $30/month  
- **Total: ~$45/month**

**Heavy usage (100 designs/day):**
- AI Generation: $120-150/month
- Mockup Generation: $300/month
- **Total: ~$450/month**

## 🎯 Next Steps

1. **Get API keys** (start with OpenAI for best results)
2. **Configure environment variables**
3. **Deploy Edge Functions**  
4. **Test with real prompts**
5. **Monitor usage and costs**

## 🔧 What Works Right Now

**✅ Without API keys (Mock Mode):**
- Complete UI workflow  
- Database operations
- Draft management
- Placement suggestions
- System health monitoring
- Comprehensive testing

**🚀 With API keys (Full System):**
- Real AI image generation
- Professional mockup creation
- Production-ready t-shirt designs
- Cost tracking and optimization
- Multi-service fallback system

## 🆘 Need Help?

1. **Test system health:** Visit `/dev-testing`
2. **Check configuration:** Edge Function health-check
3. **Review logs:** Supabase dashboard > Edge Functions
4. **Debug issues:** Enable DEBUG=true in environment

---

**Ready to launch?** Get your OpenAI API key and you'll have a fully functional AI-powered t-shirt design platform! 🎨✨