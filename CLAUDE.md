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

This is a React + TypeScript application built with Vite that creates an AI-powered brand design tool. The application follows a multi-step workflow for design creation and refinement.

### Technology Stack
- **Frontend**: React 18, TypeScript, Vite
- **UI Components**: shadcn/ui with Radix UI primitives
- **Styling**: Tailwind CSS with custom divine/marble themes
- **Backend**: Supabase (PostgreSQL database, Auth, Storage)
- **State Management**: TanStack Query for server state
- **Routing**: React Router DOM
- **Forms**: React Hook Form with Zod validation

### Application Flow
The app follows a linear workflow:
1. **Index** (`/`) - Landing page with authentication check
2. **Auth** (`/auth`) - User authentication
3. **Design** (`/design`) - Prompt input for AI asset generation
4. **Refine** (`/refine`) - Asset refinement and editing
5. **Place** (`/place`) - Product placement and mockup generation
6. **Library** (`/library`) - User's saved designs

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
Single `designs` table with Row Level Security (RLS):
- `id` (UUID, primary key)
- `user_id` (UUID, foreign key to auth.users)
- `prompt` (TEXT) - User's design prompt
- `asset_url` (TEXT) - Generated asset URL
- `placements` (TEXT[]) - Array of placement options
- `mockups` (JSONB) - Generated mockup data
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

### Styling System
- Custom CSS classes: `marble-gradient`, `divine-pattern`
- Tailwind configuration includes custom animations and colors
- Component styling follows shadcn/ui patterns with CSS-in-JS via class-variance-authority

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
- `POST /functions/v1/create-asset` - AI image generation with prompt engineering
- `POST /functions/v1/create-publication` - Mockup generation with placement analysis
- `GET /functions/v1/health-check` - System health and service status
- `POST /functions/v1/workflow-test` - End-to-end workflow testing

### Key Features Implemented
- **Prompt Engineering:** Automatic enhancement of user prompts for t-shirt design
- **Intelligent Placement:** 6+ placement options with smart suggestions
- **Draft Management:** Auto-save, version control, and organization
- **Testing Infrastructure:** Comprehensive testing with MockMode support
- **Health Monitoring:** Real-time service status and diagnostics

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