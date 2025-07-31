# PROMPTHEOS
## AI-First Creative Platform for Professional Design Creation

**Transform any idea into professional-quality designs instantly, without expensive designers or complex software.**

[![TypeScript](https://img.shields.io/badge/TypeScript-100%25-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18+-61dafb.svg)](https://reactjs.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Backend-green.svg)](https://supabase.com/)

---

## 🎯 **What is Promptheos?**

Promptheos democratizes design creation by removing the barriers of cost, complexity, and time between creative ideas and professional execution.

### **The Vision**
*"We're building the world's most intuitive design platform where anyone can turn ideas into professional products instantly."*

### **Core Features** (Personal Automation Tool)
- **🤖 AI-Powered Generation** - DALL-E 3 integration for instant design creation
- **📚 Design Library** - Organized asset management with search and filtering
- **📤 Printify Integration** - Direct upload to your Printify account via API
- **🖼️ 4K Enhancement** - High-quality outputs optimized for print production
- **🔧 Personal Workflow** - Streamlined design-to-print automation

---

## 🚀 **Current Development Status**

### **Phase 1: Core Magic (In Progress)**
Building the foundation for effortless design creation:

**✅ Infrastructure Complete:**
- Supabase backend with PostgreSQL
- Edge Functions for AI processing
- User authentication system
- File storage and CDN

**🔄 Active Development:**
- [ ] GPT-4 prompt optimization
- [ ] DALL-E 3 integration enhancement
- [ ] Mobile-optimized canvas editor
- [ ] 4K image enhancement pipeline
- [ ] Touch-first user interface

---

## 🛠️ **Tech Stack**

Built with modern, proven technologies:

### **Frontend**
- React 18 with TypeScript
- Tailwind CSS + Radix UI
- Fabric.js for canvas editing
- Vite for development and builds

### **Backend**
- Supabase (PostgreSQL + Edge Functions)
- Deno runtime for serverless functions
- Real-time subscriptions

### **AI Services**
- OpenAI DALL-E 3 for image generation
- OpenAI GPT-4 for prompt optimization
- Real-ESRGAN for image enhancement

---

## 🏃‍♂️ **Getting Started**

### **Prerequisites**
- Node.js 18+
- npm or yarn
- Supabase account
- OpenAI API key

### **Installation**
```bash
# Clone the repository
git clone https://github.com/adariumesh/fashai-brand-forge.git
cd fashai-brand-forge

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Add your API keys to .env.local

# Start development server
npm run dev
```

### **Required Environment Variables**
```bash
# Supabase
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key

# OpenAI
VITE_OPENAI_API_KEY=your_openai_api_key

# Printify (for personal automation)
PRINTIFY_API_TOKEN=your_printify_api_token

# Additional services (optional)
VITE_REPLICATE_API_KEY=your_replicate_key
```

### **Printify Setup**
See [PRINTIFY_SETUP.md](./PRINTIFY_SETUP.md) for detailed configuration instructions.

---

## 📁 **Project Structure**

```
src/
├── components/          # React components
│   ├── ai/             # AI-related components
│   ├── canvas/         # Canvas editor components
│   ├── design/         # Design workflow components
│   └── ui/             # Shared UI components
├── pages/              # Application pages
├── hooks/              # Custom React hooks
├── lib/                # Core libraries and utilities
├── utils/              # Helper functions
└── styles/             # Global styles

supabase/
├── functions/          # Edge functions
├── migrations/         # Database migrations
└── config.toml        # Supabase configuration
```

---

## 🚦 **Available Scripts**

```bash
# Development
npm run dev                 # Start development server
npm run build              # Build for production
npm run preview            # Preview production build

# Quality & Testing
npm run lint               # ESLint code checking
npm run type-check         # TypeScript validation
npm run test               # Run test suite
npm run test:coverage      # Generate coverage report

# Database & Functions
npm run db:reset           # Reset local database
npm run functions:serve    # Serve edge functions locally
```

---

## 🎯 **Development Phases**

### **Phase 1: Core Magic (Current - Months 1-3)**
- AI prompt interface with GPT-4 optimization
- DALL-E 3 integration with real API
- 4K enhancement pipeline
- Basic canvas editor with mobile optimization
- Export system for multiple formats

### **Phase 2: Polish & Scale (Months 4-5)**
- Advanced canvas tools and effects
- 3D mockup generation
- Performance optimization
- Enhanced error handling

### **Phase 3: Community (Months 6-8)**
- Pinterest-style design gallery
- Social features and sharing
- User profiles and discovery

### **Phase 4: Creator Economy (Months 9-12)**
- Asset marketplace
- Creator monetization
- Premium subscriptions

---

## 📊 **Performance Targets**

| Metric | Target | Status |
|--------|--------|--------|
| Page Load (Mobile 3G) | <2 seconds | 🔄 In Progress |
| Canvas Tool Response | <100ms | 🔄 In Progress |
| AI Generation Time | <30 seconds | ✅ Working |
| Mobile Lighthouse Score | >90 | 🔄 Optimizing |

---

## 🤝 **Contributing**

This project follows strict development principles:

1. **Mobile-first development** - All features must work on touch devices
2. **No fallback data** - Real API integrations only
3. **Performance-first** - 60fps interactions required
4. **TypeScript strict mode** - No `any` types allowed

### **Development Guidelines**
- Follow the [CLAUDE.md](./CLAUDE.md) development philosophy
- Check [PRODUCT_VISION_SPEC.md](./PRODUCT_VISION_SPEC.md) for feature requirements
- Test on real mobile devices, not just browser tools
- Ensure all AI features work with live APIs

---

## 📄 **Documentation**

- **[CLAUDE.md](./CLAUDE.md)** - Development philosophy and phased execution strategy
- **[PRODUCT_VISION_SPEC.md](./PRODUCT_VISION_SPEC.md)** - Complete product vision and technical architecture

---

## 🆘 **Support & Contact**

- **📧 Email**: [umeshka@umd.edu](mailto:umeshka@umd.edu)
- **🐛 Bug Reports**: [GitHub Issues](https://github.com/adariumesh/fashai-brand-forge/issues)
- **💻 Repository**: [github.com/adariumesh/fashai-brand-forge](https://github.com/adariumesh/fashai-brand-forge)

---

## 📜 **License**

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

**Building the future of creative expression, one design at a time.**
