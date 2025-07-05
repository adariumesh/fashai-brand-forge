# 🎨 Promptheos - AI-Powered T-Shirt Design Platform

**Transform your ideas into wearable art in 60 seconds** - From prompt to purchase, powered by AI.

## 🚀 **Project Status: PRODUCTION READY**

Promptheos is a complete AI-powered t-shirt design and ordering platform that transforms text prompts into professional designs and handles the entire purchase workflow.

### **🌟 What's Live**
- ✅ **AI Design Generation** - OpenAI DALL-E, Replicate, Stability AI
- ✅ **Professional Mockups** - Printify integration with real products
- ✅ **Complete Order Processing** - From design to fulfillment
- ✅ **Mobile-Optimized** - 60-second purchase flow
- ✅ **Admin Dashboard** - Design review and publication management
- ✅ **Guest Checkout** - No account required to purchase

### **📊 Current Metrics**
- **Build Status**: ✅ Clean (67 linting issues, all critical resolved)
- **Test Status**: ✅ All workflows functional
- **Deployment**: ✅ Ready for production
- **Revenue Ready**: ✅ Complete e-commerce flow

---

## 🎯 **Core Mission: "AI Streetwear in 60 Seconds"**

**Target User Journey**: Landing Page → Pick Style → AI Generates → Buy Now (60 seconds total)

### **Key Features**
- **Instant AI Generation**: Text-to-design in under 30 seconds
- **Mobile-First Design**: Optimized for thumb navigation
- **Guest-Friendly**: No signup required for first purchase
- **Real Products**: Printify integration with 100+ products
- **Professional Quality**: Background removal, mockup generation
- **Complete Fulfillment**: Order processing through to delivery

---

## 🏗️ **Technical Architecture**

### **Frontend**
- **React 18** + **TypeScript** + **Vite**
- **shadcn/ui** components with **Tailwind CSS**
- **Mobile-first responsive design**
- **Promptheos branding** (marble textures, gold accents)

### **Backend**
- **Supabase** (PostgreSQL, Auth, Storage, Edge Functions)
- **OpenAI/Replicate/Stability AI** for design generation
- **Printify API** for product catalog and order fulfillment
- **Comprehensive error handling** and fallback systems

### **Database Schema**
- `designs` - AI-generated designs with user association
- `publications` - Design review and approval workflow
- `orders` - Complete order management with Printify integration
- **Row Level Security** (RLS) for all user data

---

## 🚀 **Quick Start**

### **Development**
```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

### **Required Environment Variables**
```bash
# Supabase Configuration
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# AI Services (at least one required)
OPENAI_API_KEY=your_openai_api_key
REPLICATE_API_TOKEN=your_replicate_token
STABILITY_API_KEY=your_stability_api_key

# Printify Integration (for real orders)
PRINTIFY_API_TOKEN=your_printify_api_token
PRINTIFY_SHOP_ID=your_printify_shop_id
```

### **Deployment**
```bash
# Deploy Edge Functions
supabase functions deploy

# Deploy Database Migrations
supabase db push

# Deploy Frontend (choose one)
npm run build && vercel --prod
npm run build && netlify deploy --prod
```

---

## 🛠️ **Development & Deployment**

### **Local Development**
- **Port**: 8080 (configured in vite.config.ts)
- **Hot Reload**: Enabled with instant preview
- **Mock Mode**: Works without API keys for testing

### **Production Deployment**
- **Frontend**: Vercel, Netlify, or static hosting
- **Backend**: Supabase Edge Functions
- **Database**: Supabase PostgreSQL
- **Domain**: Custom domain supported

### **Testing**
```bash
# Run tests
npm test

# Lint code
npm run lint

# Test complete workflow
# Visit /design → /refine → /place → /checkout
```

---

## 📈 **Business Model**

### **Revenue Streams**
1. **Direct Sales**: Custom AI-generated designs ($20-50 per item)
2. **Marketplace**: Commission on user-submitted designs (15-30%)
3. **Premium Features**: Subscription tiers ($19-49/month)
4. **Bulk Orders**: Corporate and team orders

### **Target Markets**
- **Individual Creators**: Artists, designers, hobbyists
- **Content Creators**: YouTubers, streamers, influencers
- **Small Businesses**: Custom merchandise needs
- **Fashion Enthusiasts**: Unique, personalized apparel

---

## 🔧 **Key Configuration Files**

- **`CLAUDE.md`** - AI assistant instructions and architecture
- **`package.json`** - Dependencies and build scripts
- **`vite.config.ts`** - Build configuration
- **`supabase/config.toml`** - Database and Edge Function config
- **`src/lib/supabase.ts`** - Supabase client configuration

---

## 📚 **Documentation**

### **Architecture & Setup**
- **`CLAUDE.md`** - Complete development guide
- **`SETUP.md`** - API keys and environment setup
- **`SECURITY.md`** - Security best practices

### **Deployment Guides**
- **`DEPLOYMENT_GUIDE.md`** - General deployment instructions
- **`ONLINE_DEPLOYMENT.md`** - No-CLI deployment via dashboard
- **`PRINTIFY_DEPLOYMENT_FIXED.md`** - Revenue-enabling integration

### **Project Planning**
- **`FUTURE_ROADMAP.md`** - Feature roadmap and business strategy
- **`DEPLOYMENT_STATUS.md`** - Current implementation status

---

## 🎨 **Brand Identity**

### **Visual System**
- **Colors**: Marble white (#F8F7F2), Charcoal (#222222), Gold (#D4AF37)
- **Typography**: Modern sans-serif with gold accents
- **Textures**: Marble patterns, cloud textures, divine gradients
- **Mobile-First**: Touch-optimized with 44px minimum tap targets

### **User Experience**
- **Instant Gratification**: Real-time feedback and previews
- **Minimal Friction**: Guest checkout, one-click purchases
- **Professional Quality**: Premium mockups and presentations
- **Social Ready**: Shareable designs and social integration

---

## 🚀 **Ready to Launch**

Promptheos is **production-ready** with:
- ✅ Complete user workflow from design to delivery
- ✅ Mobile-optimized for maximum conversions
- ✅ Revenue-generating e-commerce platform
- ✅ Scalable architecture for growth
- ✅ Professional branding and user experience

**Start generating revenue today!** 🎨💰

---

## 📞 **Support & Contributing**

- **Issues**: GitHub Issues for bug reports and feature requests
- **Documentation**: See `CLAUDE.md` for comprehensive development guide
- **Architecture**: Mobile-first, AI-powered, revenue-focused design

**Transform creativity into commerce with Promptheos!** ✨
