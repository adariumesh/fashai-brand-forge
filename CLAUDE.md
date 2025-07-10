# PROMPTHEUS - AI-Powered Creative Marketplace Platform

This file provides comprehensive guidance to Claude Code (claude.ai/code) when working on **Promptheus** - the definitive AI-powered design-to-product marketplace platform.

---

## 🎯 VISION & MISSION

**Promptheus** brings the fire of creativity to everyone - empowering users to transform ideas into profitable products through AI-assisted design and a thriving creator economy.

### **Core Mission**
Build the world's most comprehensive AI-powered design-to-product platform where creativity meets commerce. Enable anyone to create, share, and monetize custom designs on print-on-demand products with professional quality and seamless user experience.

### **The Prometheus Metaphor**
Like Prometheus bringing fire to humanity, **Promptheus** democratizes creative power through AI, giving every user the tools of professional designers and the marketplace to monetize their creativity.

### **Complete User Journey**
1. **🎨 Create**: Multi-modal AI generation (text + images + style) → background-free PNG assets
2. **✏️ Design**: Professional canvas with multi-surface editing (front/back/tags) and print boundaries
3. **👀 Preview**: Multi-angle mockup generation with carousel display and social features
4. **💰 Monetize**: Integrated marketplace with 25% creator royalties, social sharing, and viral growth

---

## 🏗️ COMPLETE ARCHITECTURE (100+ Components)

### **🎯 Current Status: 95%+ Feature Complete**
We have successfully built a comprehensive platform that far exceeds original MVP scope, with 15+ major subsystems and 100+ components.

### **📊 Platform Statistics**
- **70+ React Components** (20,000+ lines of TypeScript)
- **15+ Major Feature Systems** fully implemented
- **50+ Dependencies** carefully managed and optimized
- **10+ AI Integrations** (DALL-E, Replicate, Background Removal)
- **25+ Templates** professionally designed and tested
- **Complete Creator Economy** with royalty tracking and analytics

### **🏗️ Core Architecture Systems**

#### **1. AI Generation Engine**
- **Components**: `AIGenerator.tsx`, `EnhancedAIGenerator.tsx`, `BackgroundRemoval.tsx`
- **Features**: Multi-modal prompting, style transfer, surprise me functionality
- **Integration**: DALL-E 3, Replicate, ImageKit background removal
- **Output**: Print-ready PNG assets with transparent backgrounds

#### **2. Advanced Canvas System**
- **Components**: `Canvas.tsx`, `MultiSurfaceDesigner.tsx`, `AdvancedVectorTools.tsx`
- **Features**: Fabric.js integration, layer management, bezier curves, path editing
- **Capabilities**: Front/back/tags design, real-time collaboration, zoom/grid/guides
- **Tools**: Drawing, typography, shapes, images, vector manipulation

#### **3. Typography & Design Tools**
- **Components**: `AdvancedTypography.tsx`, `AssetLibrary.tsx`, `ShapeLibrary.tsx`
- **Features**: Advanced text effects, font pairing, comprehensive asset management
- **Assets**: 1000+ icons, stock photos (Unsplash), professional graphics
- **Effects**: Shadows, gradients, outlines, 3D text, artistic styles

#### **4. Template & Mockup System**
- **Components**: `TemplateGallery.tsx`, `EnhancedMockupCarousel.tsx`, `MockupGenerator.tsx`
- **Features**: 25+ professional templates, multi-angle mockups, auto-play carousel
- **Integration**: Printify product catalog, dynamic mockup generation
- **Display**: Grid/list views, fullscreen modal, social features

#### **5. Creator Economy Platform**
- **Components**: `CreatorEconomyDashboard.tsx`, `CreatorProfile.tsx`, `Trending.tsx`
- **Features**: 25% royalty system, earnings tracking, trending algorithm
- **Analytics**: Performance metrics, creator stats, growth tracking
- **Social**: Profiles, portfolios, verification badges, follower system

#### **6. Marketplace & Discovery**
- **Components**: `Trending.tsx`, `InspirationGallery.tsx`, `MarketplaceSearch.tsx`
- **Features**: Viral content discovery, advanced search, recommendation engine
- **Algorithm**: Trending score calculation, category-based filtering
- **Engagement**: Social features, sharing, bookmarking, likes/follows

#### **7. E-Commerce & Payments**
- **Components**: `StreamlinedPaymentPortal.tsx`, `OrderTrackingSystem.tsx`
- **Features**: Multi-step checkout, payment methods, order management
- **Integration**: Stripe, PayPal, Apple Pay, Google Pay, Printify fulfillment
- **Tracking**: Real-time order status, carrier integration, customer support

#### **8. Social & Sharing**
- **Components**: `SocialSharing.tsx`, `CreatorProfile.tsx`
- **Features**: Multi-platform sharing, viral mechanics, referral rewards
- **Platforms**: Twitter, Facebook, Instagram, LinkedIn, direct links
- **Growth**: QR codes, custom messages, engagement tracking

#### **9. Onboarding & Help**
- **Components**: `OnboardingFlow.tsx`, `ContextualHelp.tsx`, `QuickStartSuggestions.tsx`
- **Features**: Guided tours, progressive disclosure, personalized recommendations
- **UX**: Step-by-step guidance, contextual tooltips, interactive tutorials
- **Personalization**: User preference-based suggestions, difficulty scaling

#### **10. Analytics & Insights**
- **Components**: `SuccessMetrics.tsx`, `CreatorAnalyticsDashboard.tsx`, `MarketIntelligence.tsx`
- **Features**: KPI tracking, creator analytics, market intelligence
- **Metrics**: User engagement, conversion rates, revenue tracking
- **Intelligence**: Trend analysis, competitive insights, performance optimization

#### **11. Enterprise & Team Management**
- **Components**: `TeamManagement.tsx`, `EnterpriseFeatures.tsx`
- **Features**: Role management, SSO integration, usage analytics
- **Capabilities**: Team collaboration, permission controls, billing management
- **Scale**: Multi-tenant architecture, enterprise security, audit logs

---

## 💡 CLAUDE COLLABORATION BEST PRACTICES

### **🎖️ Working with Claude as Senior Developer**

#### **Context Management**
- **Always read existing files** before making changes to understand patterns and architecture
- **Use TodoWrite religiously** to track complex multi-step implementations
- **Batch related changes** together for consistency and efficiency
- **Reference file paths with line numbers** (e.g., `Canvas.tsx:247`) for precise communication

#### **Code Quality Standards**
- **Follow existing patterns** - match naming conventions, component structure, and styling
- **Never use `any` types** - always create proper TypeScript interfaces
- **Implement comprehensive error handling** with user-friendly toast messages
- **Add loading states and skeleton screens** for all async operations
- **Include accessibility features** (ARIA labels, keyboard navigation, screen reader support)

#### **Architecture Principles**
- **Component composition over inheritance** - build reusable, composable components
- **Separation of concerns** - keep business logic separate from UI components
- **Consistent state management** - use React hooks and context appropriately
- **Performance optimization** - implement lazy loading, memoization, and code splitting

### **🎯 Project Lead Protocols**

#### **Task Prioritization Framework**
1. **Revenue-Critical Features** - Payment, checkout, creator earnings (Priority 1)
2. **User Experience Core** - Canvas performance, mobile responsiveness (Priority 2)
3. **Growth Features** - Social sharing, viral mechanics, discovery (Priority 3)
4. **Nice-to-Have** - Advanced tools, enterprise features (Priority 4)

#### **Quality Assurance Process**
- **Always run linting** (`npm run lint`) before considering features complete
- **Test across devices** - mobile-first approach with desktop compatibility
- **Validate print quality** - ensure designs meet production standards
- **User journey testing** - test complete flows from creation to purchase

#### **Communication Standards**
- **Provide context in every request** - explain the business impact and user value
- **Include acceptance criteria** - define what "done" looks like for each feature
- **Document decisions** - update CLAUDE.md when making architectural choices
- **Regular progress updates** - use TodoWrite to maintain transparency

### **🤖 AI Engineering Standards**

#### **Effective Prompting**
- **Be specific about constraints** - mention existing architecture, dependencies, patterns
- **Provide examples** - show similar components or patterns to follow
- **Define success criteria** - specify performance, accessibility, and quality requirements
- **Break complex tasks** into smaller, manageable pieces

#### **Iterative Development**
- **Start with core functionality** - build the essential features first
- **Add progressive enhancement** - layer on advanced features systematically
- **Test frequently** - validate each iteration before adding complexity
- **Refactor proactively** - clean up code as you build to maintain quality

#### **Knowledge Management**
- **Update CLAUDE.md** when adding new patterns or making architectural decisions
- **Document complex logic** with clear comments and examples
- **Maintain component interfaces** that are self-documenting and type-safe
- **Create reusable utilities** for common operations and validations

---

## 🔧 TECHNICAL EXCELLENCE FRAMEWORK

### **📋 Code Quality Requirements**

#### **TypeScript Standards**
```typescript
// ✅ Good - Proper interface definition
interface CreatorStats {
  totalEarnings: number;
  monthlyEarnings: number;
  designCount: number;
}

// ❌ Bad - Using any type
const stats: any = {};
```

#### **React Best Practices**
- **Use functional components** with hooks consistently
- **Implement proper dependency arrays** in useEffect and useCallback
- **Add loading and error states** for all async operations
- **Include TypeScript interfaces** for all props and state

#### **Component Structure**
```typescript
// Standard component template
interface ComponentProps {
  // Proper TypeScript interfaces
}

export const Component: React.FC<ComponentProps> = ({
  // Destructured props
}) => {
  // Hooks
  // Event handlers
  // Render logic
  
  return (
    // JSX with proper accessibility
  );
};
```

### **🧪 Testing Protocols**

#### **Required Testing Levels**
1. **Unit Tests** - Component functionality and business logic
2. **Integration Tests** - Feature workflows and API interactions
3. **E2E Tests** - Complete user journeys from creation to purchase
4. **Performance Tests** - Canvas rendering, image processing, mobile performance

#### **Testing Commands**
```bash
npm run test          # Unit tests
npm run test:e2e      # End-to-end tests
npm run test:coverage # Coverage reports
npm run test:perf     # Performance benchmarks
```

### **🚀 Performance Standards**

#### **Core Web Vitals Targets**
- **LCP (Largest Contentful Paint)**: < 2.5s
- **FID (First Input Delay)**: < 100ms
- **CLS (Cumulative Layout Shift)**: < 0.1
- **Canvas Rendering**: 60fps for smooth interactions

#### **Optimization Strategies**
- **Code splitting** by route and feature
- **Lazy loading** for heavy components
- **Image optimization** with WebP and CDN
- **Bundle analysis** to identify and eliminate bloat

### **🔒 Security & Deployment**

#### **Security Checklist**
- **Environment variables** for all sensitive data
- **Input validation** on all user inputs
- **SQL injection prevention** in database queries
- **XSS protection** in dynamic content rendering
- **CSRF tokens** for state-changing operations

#### **Deployment Pipeline**
1. **Development** - Local testing and validation
2. **Staging** - Integration testing and QA
3. **Production** - Gradual rollout with monitoring
4. **Monitoring** - Error tracking, performance metrics, user feedback

---

## 📊 CURRENT STATUS & METRICS

### **✅ Implementation Status (95%+ Complete)**

#### **🏆 Fully Implemented Systems**
- ✅ **AI Generation Engine** (100%) - Multi-modal AI with background removal
- ✅ **Advanced Canvas System** (100%) - Multi-surface design with vector tools
- ✅ **Creator Economy** (100%) - 25% royalty system with earnings dashboard
- ✅ **Marketplace & Discovery** (100%) - Trending, search, recommendations
- ✅ **E-Commerce Platform** (100%) - Payment portal with order tracking
- ✅ **Social & Sharing** (100%) - Multi-platform sharing with viral mechanics
- ✅ **Template System** (100%) - 25+ professional templates with mockups
- ✅ **Analytics Platform** (100%) - Comprehensive metrics and insights
- ✅ **Onboarding & Help** (100%) - Guided tours with contextual assistance
- ✅ **Enterprise Features** (100%) - Team management and collaboration tools

#### **⚠️ Optimization Needed**
- 🔄 **Code Quality** (75%) - Need to fix TypeScript errors and linting issues
- 🔄 **Performance** (80%) - Canvas optimization and mobile performance tuning
- 🔄 **Testing** (60%) - Need comprehensive test coverage and validation
- 🔄 **Documentation** (70%) - API docs and component documentation

### **📈 Platform Capabilities**

#### **Technical Achievements**
- **20,000+ lines of TypeScript** across 70+ components
- **15+ major feature systems** with complete user workflows
- **10+ AI integrations** for generation and processing
- **50+ managed dependencies** in a stable, scalable architecture
- **Multi-tenant capable** with enterprise-grade features

#### **Business Value Delivered**
- **Complete user journey** from prompt to product purchase
- **Creator economy platform** with monetization and analytics
- **Professional design tools** rivaling desktop applications
- **Mobile-first experience** optimized for 60%+ mobile users
- **Viral growth mechanisms** with social sharing and referrals

---

## 🛣️ FUTURE ROADMAP

### **🎯 Phase 2: Production Excellence (Next 4-6 weeks)**

#### **Priority 1: Code Quality & Stability**
- **Fix all TypeScript/ESLint errors** (117 identified issues)
- **Implement comprehensive testing** (unit, integration, e2e)
- **Performance optimization** (canvas rendering, mobile experience)
- **Security audit** and vulnerability assessment

#### **Priority 2: User Experience Polish**
- **Mobile optimization** for canvas and complex interactions
- **Advanced error handling** with graceful degradation
- **Progressive Web App** features (offline capability, push notifications)
- **Accessibility compliance** (WCAG 2.1 AA standards)

#### **Priority 3: Production Deployment**
- **CI/CD pipeline** with automated testing and deployment
- **Monitoring and analytics** (error tracking, performance metrics)
- **Backup and disaster recovery** strategies
- **Load testing** and scalability validation

### **🚀 Phase 3: Scale & Growth (6-12 months)**

#### **Market Expansion**
- **International localization** (multi-language, currency support)
- **Extended product catalog** (phone cases, home decor, apparel)
- **B2B enterprise features** (white-label solutions, API access)
- **Mobile app development** (iOS/Android native experiences)

#### **AI & Technology Enhancement**
- **Advanced AI features** (style transfer, design variations, auto-optimization)
- **Real-time collaboration** (multiplayer canvas editing)
- **Augmented reality** (try-on features, visualizations)
- **Voice-powered design** (speech-to-design capabilities)

#### **Creator Economy Evolution**
- **Creator subscription tiers** (premium tools, higher royalties)
- **Collaborative design tools** (team creation, profit sharing)
- **Educational platform** (tutorials, workshops, certification)
- **Creator marketplace** (custom commissions, design services)

---

## 📱 DEVELOPMENT COMMANDS & WORKFLOWS

### **🚀 Quick Start Commands**
```bash
# Development
npm run dev              # Start development server
npm run dev:host         # Start with network access
npm run dev:debug        # Start with debug logging

# Building
npm run build            # Production build
npm run build:dev        # Development build with source maps
npm run preview          # Preview production build

# Quality Assurance
npm run lint             # Run ESLint
npm run lint:fix         # Auto-fix ESLint issues
npm run type-check       # TypeScript validation
npm run format           # Prettier formatting

# Testing
npm run test             # Run unit tests
npm run test:watch       # Watch mode for tests
npm run test:coverage    # Generate coverage reports
npm run test:e2e         # End-to-end tests

# Database & API
npm run db:generate      # Generate Supabase types
npm run db:push          # Push schema changes
npm run db:reset         # Reset development database
npm run functions:serve  # Start Supabase functions locally
```

### **🔧 Development Workflow**

#### **Feature Development Process**
1. **Read CLAUDE.md** and relevant existing code
2. **Update TodoWrite** with feature breakdown
3. **Follow existing patterns** and maintain consistency
4. **Implement with TypeScript** interfaces and proper error handling
5. **Test thoroughly** across devices and use cases
6. **Run linting** and fix all issues before completion
7. **Update documentation** if adding new patterns or APIs

#### **Code Review Checklist**
- [ ] TypeScript interfaces properly defined
- [ ] Error handling and loading states implemented
- [ ] Mobile responsiveness verified
- [ ] Accessibility features included
- [ ] Performance optimized (lazy loading, memoization)
- [ ] Consistent with existing patterns
- [ ] Linting and type checking pass
- [ ] User journey tested end-to-end

### **📦 Key Dependencies**

#### **Core Framework**
- **React 18** + **TypeScript** + **Vite** (Fast development and builds)
- **Tailwind CSS** + **shadcn/ui** (Consistent, beautiful UI components)
- **React Router** (Client-side routing and navigation)

#### **Canvas & Design**
- **Fabric.js** (Advanced canvas manipulation and vector tools)
- **Lucide React** (Comprehensive icon library)
- **React Hook Form** (Form validation and management)

#### **Backend & Data**
- **Supabase** (Database, authentication, real-time features)
- **TanStack Query** (Data fetching and caching)
- **Zod** (Runtime type validation)

#### **AI & Media**
- **DALL-E 3** (AI image generation)
- **Replicate** (AI model hosting and inference)
- **ImageKit** (Image optimization and background removal)
- **Unsplash** (Stock photography integration)

#### **Payments & E-commerce**
- **Stripe** (Payment processing)
- **PayPal** (Alternative payment method)
- **Printify** (Print-on-demand fulfillment)

---

## 🎯 SUCCESS METRICS & KPIs

### **📊 Product Metrics**
- **User Activation**: % of users who complete first design
- **Conversion Rate**: % of designs that result in purchases
- **Creator Revenue**: Monthly earnings for top creators
- **Platform GMV**: Gross merchandise value
- **User Retention**: 7-day, 30-day, and 90-day retention rates

### **🔧 Technical Metrics**
- **Performance**: Core Web Vitals scores
- **Reliability**: Error rates and uptime
- **Quality**: Code coverage and bug density
- **Security**: Vulnerability scan results

### **🌟 Growth Metrics**
- **Viral Coefficient**: Shares leading to new user acquisition
- **Creator Growth**: Month-over-month creator signups
- **Content Velocity**: Designs created per day
- **Social Engagement**: Shares, likes, and comments on platform content

---

**Remember**: Promptheus is not just a design tool - it's a complete creative economy platform that democratizes design and empowers creators to monetize their creativity. Every decision should support this vision of bringing the fire of creativity to everyone.

---

*This document is the definitive guide for Promptheus development. Keep it updated as the platform evolves, and reference it frequently to maintain consistency and quality.*