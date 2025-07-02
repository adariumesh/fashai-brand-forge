# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Common Development Commands

### Development Server
```bash
npm run dev
```
Starts the Vite development server on port 8080 with hot reloading

### Build
```bash
npm run build        # Production build
npm run build:dev    # Development build
```

### Linting
```bash
npm run lint
```
Runs ESLint with the configured rules

### Preview
```bash
npm run preview
```
Serves the built application locally for testing

## Architecture Overview

This is a React + TypeScript application built with Vite that creates an AI-powered t-shirt design platform called Promptheos. The application follows a complete workflow from design creation to marketplace publication.

### Technology Stack
- **Frontend**: React 18, TypeScript, Vite
- **UI Components**: shadcn/ui with Radix UI primitives
- **Styling**: Tailwind CSS with custom Promptheos theming (marble textures, gold accents)
- **Backend**: Supabase (PostgreSQL database, Auth, Storage, Edge Functions)
- **State Management**: TanStack Query for server state
- **Routing**: React Router DOM
- **APIs**: OpenAI DALL-E, Printify POD, Clipdrop background removal

### Application Flow
The app follows a complete design-to-marketplace workflow:
1. **Index** (`/`) - Landing page with authentication check
2. **Auth** (`/auth`) - User authentication with Promptheos theming
3. **Design** (`/design`) - Prompt Builder Pro with onboarding tour
4. **Refine** (`/refine`) - Asset refinement and editing
5. **Place** (`/place`) - Product placement and "Save & Submit for Review"
6. **Library** (`/library`) - User's saved designs
7. **Admin** (`/admin`) - Publication review dashboard
8. **Storefront** (`/storefront`) - Customer marketplace

### Key Architectural Patterns

#### Authentication Flow
- Uses Supabase Auth with session management
- Auth state is managed at the page level with useEffect hooks
- Protected routes redirect to `/auth` if no session exists
- User session is passed down to Header component

#### AI Agent Integration
The Design page calls external AI agents:
- Asset Agent (`/api/agent/create-asset`) - Generates initial design assets
- Navigation between steps passes data via React Router state

#### Database Schema
Core tables with Row Level Security (RLS):

**designs** table:
- `id` (UUID, primary key)
- `user_id` (UUID, foreign key to auth.users)
- `prompt` (TEXT) - User's design prompt
- `asset_url` (TEXT) - Generated asset URL
- `placements` (TEXT[]) - Array of placement options
- `mockups` (JSONB) - Generated mockup data
- Timestamps: `created_at`, `updated_at`

**publications** table (NEW):
- `id` (UUID, primary key)
- `design_id` (UUID, foreign key to designs)
- `user_id` (UUID, foreign key to auth.users)
- `status` (TEXT) - 'pending_review', 'approved', 'rejected', 'requires_changes'
- `reviewer_notes` (TEXT) - Admin review feedback
- `reviewed_by` (UUID) - Admin who reviewed
- `reviewed_at` (TIMESTAMP) - Review timestamp
- `publication_metadata` (JSONB) - Title, description, tags, etc.
- Timestamps: `created_at`, `updated_at`

#### Component Organization
```
components/
├── design/     # Design creation flow
├── home/       # Landing page sections
├── layout/     # Header, Footer
├── library/    # Design library management
├── place/      # Product placement
├── refine/     # Asset refinement
└── ui/         # shadcn/ui components
```

### Styling System - Promptheos Theme
- **Brand Colors**: Marble whites (#F8F7F2), charcoal (#222222), gold (#D4AF37)
- **Custom Classes**: `marble-texture`, `divine-pattern`, `gold-gradient`, `divine-shadow`
- **Utilities**: `marble-shadow`, `gold-glow`, `cloud-texture` for premium feel
- **Theming**: Complete HSL color variables in CSS custom properties
- Component styling follows shadcn/ui patterns with Promptheos brand identity

### State Management Patterns
- Server state: TanStack Query for API calls and caching
- Local state: React useState for component state
- Navigation state: React Router state for passing data between pages
- No global client state management (Redux/Zustand) - data flows through props and router state

## Development Notes

### Supabase Integration
- Client configured in `src/integrations/supabase/client.ts`
- Types auto-generated in `src/integrations/supabase/types.ts`
- Database policies ensure users only access their own designs
- **Edge Functions deployed:** create-asset, create-publication, workflow-test, health-check

### AI Integration Architecture
The application uses a multi-service AI architecture:
- **Primary Services:** OpenAI DALL-E 3, Replicate Flux Pro, Stability AI SDXL
- **Fallback System:** Automatically switches between services if one fails
- **Mock Mode:** Complete testing without API consumption
- **Cost Optimization:** Service prioritization and rate limiting

### API Endpoints
- `POST /functions/v1/create-asset` - AI image generation with comprehensive logging
- `POST /functions/v1/create-publication` - Mockup generation with Printify integration
- `POST /functions/v1/submit-for-review` - Publication review submission (NEW)
- `GET /functions/v1/health-check` - System health and service status
- `POST /functions/v1/workflow-test` - End-to-end workflow testing
- `POST /functions/v1/storefront-api` - Customer marketplace operations

### Key Features Implemented
- **Prompt Builder Pro:** Structured interface with style modifiers and inspiration
- **Promptheos Theming:** Complete brand identity with marble textures and gold accents  
- **Publication Review System:** Admin dashboard for approving/rejecting designs
- **Onboarding Tour:** Interactive guide for new users
- **Comprehensive Logging:** Detailed debugging for all API integrations
- **Background Removal:** POD-ready transparent backgrounds via Clipdrop
- **Printify Integration:** Full mockup generation and product creation
- **Save & Submit for Review:** One-click workflow from design to marketplace

### Setup Requirements
- **Required:** Supabase project with environment variables
- **Required:** At least one AI service API key (OpenAI recommended)
- **Optional:** Mockup service API keys for professional product visualization
- **See SETUP.md for complete configuration guide**

### Custom Hooks
- `use-mobile.tsx` - Responsive design hook
- `use-toast.ts` - Toast notification management

### Build Configuration
- Vite config includes path aliases (`@` -> `./src`)
- Development mode includes lovable-tagger for component identification
- Server configured to run on `::` (all interfaces) port 8080