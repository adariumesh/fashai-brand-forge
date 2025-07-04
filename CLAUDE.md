# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 🎯 STRATEGIC FOCUS: "AI STREETWEAR IN 60 SECONDS"

**Core Mission**: Transform Promptheos from a complex design platform into a simple consumer app for instant AI t-shirt purchases.

**Target User Journey**: Landing Page → Pick Style → AI Generates → Buy Now (60 seconds total)

**Key Principle**: Every feature must reduce time to purchase, work on mobile, and be intuitive for non-designers.

## ❌ WHAT NOT TO BUILD

- Complex design tools or professional features
- Multi-step approval workflows
- Advanced placement controls
- Technical AI explanations
- Desktop-first interfaces
- Features that delay purchase decisions

## ✅ WHAT TO PRIORITIZE

- Mobile-first design patterns
- Guest checkout capabilities
- One-click purchase flows
- Simple visual style selection
- Instant product previews
- Payment method optimization

## Common Development Commands

### Development Server
```bash
npm run dev
```
Starts the Vite development server on port 8080 with hot reloading

### Build & Deploy
```bash
npm run build        # Production build
npm run build:dev    # Development build
supabase functions deploy  # Deploy Edge Functions
```

### Linting & Testing
```bash
npm run lint
npm run test
```

## Architecture Overview

This is a React + TypeScript application built with Vite that creates a simplified AI-powered t-shirt ordering platform.

### Technology Stack
- **Frontend**: React 18, TypeScript, Vite
- **UI Components**: shadcn/ui with Radix UI primitives
- **Styling**: Tailwind CSS with Promptheos branding (marble textures, gold accents)
- **Backend**: Supabase (PostgreSQL database, Auth, Storage, Edge Functions)
- **State Management**: TanStack Query for server state
- **Routing**: React Router DOM
- **APIs**: OpenAI DALL-E, Printify POD API

### Simplified Application Flow (TARGET)
1. **Landing** (`/`) - Quick prompt input with style selection
2. **Generate** - AI creates design with instant preview
3. **Purchase** (`/checkout`) - One-page mobile-optimized checkout

### Key Architectural Patterns

#### Mobile-First Design
- All components must work on mobile devices
- Touch-optimized interfaces with large tap targets
- Responsive design with mobile breakpoint priority
- Sticky purchase buttons and simplified navigation

#### Guest-First Experience
- No authentication required for initial purchase
- Optional account creation after purchase
- Guest checkout with minimal required information

#### Instant Gratification
- Real-time design generation feedback
- Immediate product mockup display
- Quick style selection with visual previews
- One-tap payment options (Apple Pay, Google Pay)

### Database Schema (SIMPLIFIED)

**Core Tables**:
- `designs` - Minimal design storage (prompt, asset_url, user_id)
- `orders` - Direct purchase records with Printify integration
- `printify_cache` - Cached product data for instant loading

**Removed Complexity**:
- No approval workflows
- No marketplace functionality
- No complex user management
- No design versioning

### Printify Integration Strategy

#### Core API Endpoints
- `POST /v1/uploads` - Upload AI-generated designs
- `GET /v1/catalog/blueprints.json` - Get product templates
- `POST /v1/shops/{shop_id}/products.json` - Create products
- `POST /v1/shops/{shop_id}/orders.json` - Process orders
- `GET /v1/shops/{shop_id}/orders/{order_id}.json` - Track orders

#### Optimization Patterns
- **Product Caching**: Pre-cache popular products for instant loading
- **Bulk Operations**: Process multiple items in parallel
- **Error Recovery**: Automatic retry with fallback providers
- **Mobile Optimization**: Simplified product selection for mobile

#### Edge Functions Architecture
```
functions/
├── quick-generate/     # Single endpoint for AI → Product → Mockup
├── instant-purchase/   # Streamlined checkout processing
├── printify-cache/     # Real-time product data caching
└── order-tracking/     # Simple order status updates
```

### Component Organization (SIMPLIFIED)
```
components/
├── mobile/         # Mobile-specific components
├── purchase/       # Checkout and payment
├── quick-start/    # Landing page conversion
└── ui/            # Basic shadcn/ui components only
```

### Styling System - Promptheos Theme
- **Brand Colors**: Marble whites (#F8F7F2), charcoal (#222222), gold (#D4AF37)
- **Mobile-First**: All responsive utilities start with mobile
- **Touch-Friendly**: Minimum 44px tap targets
- **Performance**: Minimal CSS, optimized for mobile networks

### State Management Patterns
- **Local State**: React useState for immediate UI feedback
- **Server State**: TanStack Query for API calls with caching
- **Navigation**: React Router state for purchase flow
- **No Global State**: Keep complexity minimal

## Development Guidelines

### Mobile-First Development
1. **Always start with mobile breakpoint**
2. **Test on actual mobile devices**
3. **Optimize for thumb navigation**
4. **Prioritize load speed on mobile networks**

### Performance Requirements
- **Page Load**: <3 seconds on mobile
- **AI Generation**: <30 seconds with progress feedback
- **Checkout Flow**: <60 seconds total time
- **API Responses**: <2 seconds for cached data

### User Experience Principles
1. **Reduce Cognitive Load**: Minimal choices, clear CTAs
2. **Mobile Optimization**: Touch-first design patterns
3. **Instant Feedback**: Real-time progress and previews
4. **Error Recovery**: Graceful fallbacks, no dead ends
5. **Social Proof**: Reviews, examples, urgency indicators

### Printify Best Practices
- **Rate Limiting**: 600 requests/minute (10 per second)
- **Image Requirements**: PNG/JPEG, max 50MB, 300+ DPI
- **Error Handling**: Comprehensive retry logic
- **Caching Strategy**: Minimize API calls with smart caching
- **Webhook Integration**: Real-time order status updates

### Code Quality Standards
- **TypeScript**: Strict mode, proper interfaces
- **Mobile Testing**: Test all features on mobile first
- **Performance**: Monitor bundle size and API response times
- **Accessibility**: Minimum WCAG 2.1 AA compliance
- **Error Boundaries**: Graceful error handling throughout

## Critical Success Metrics

### User Experience Metrics
- **Time to First Design**: Target <30 seconds
- **Mobile Completion Rate**: Target >70%
- **Guest Conversion**: Target >80% guest checkouts
- **Cart Abandonment**: Target <30%

### Technical Performance
- **API Response Time**: <2 seconds average
- **Mobile Page Speed**: >90 Lighthouse score
- **Error Rate**: <1% failed transactions
- **Uptime**: >99.9% availability

### Business Metrics
- **Conversion Rate**: Landing → Purchase
- **Average Order Value**: Revenue per transaction
- **Customer Acquisition Cost**: Marketing efficiency
- **Repeat Purchase Rate**: Customer retention

## Quick Reference Commands

### Supabase Edge Functions
```bash
# Deploy all functions
supabase functions deploy

# Deploy specific function
supabase functions deploy quick-generate

# Local development
supabase functions serve

# View logs
supabase functions logs quick-generate
```

### Development Workflow
```bash
# Start development
npm run dev

# Test mobile responsiveness
npm run dev -- --host 0.0.0.0

# Build and test
npm run build && npm run preview

# Deploy to production
npm run build && supabase functions deploy
```

## Environment Variables

### Required for Development
```bash
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
OPENAI_API_KEY=your_openai_key
PRINTIFY_API_TOKEN=your_printify_token
PRINTIFY_SHOP_ID=your_shop_id
```

### Optional Enhancements
```bash
STRIPE_PUBLISHABLE_KEY=your_stripe_key
STRIPE_SECRET_KEY=your_stripe_secret
GOOGLE_ANALYTICS_ID=your_ga_id
```

## Deployment Checklist

### Pre-Deploy Verification
- [ ] Mobile responsiveness tested on real devices
- [ ] Guest checkout flow works end-to-end
- [ ] Printify integration handles errors gracefully
- [ ] Payment processing tested with Stripe test cards
- [ ] Performance metrics meet targets
- [ ] All environment variables configured

### Post-Deploy Monitoring
- [ ] Monitor conversion rates and user flow
- [ ] Track mobile vs desktop completion rates
- [ ] Watch for API errors and response times
- [ ] Collect user feedback on checkout experience
- [ ] A/B test key conversion points

Remember: Every feature should serve the "60-second purchase" goal. When in doubt, choose simplicity over sophistication.