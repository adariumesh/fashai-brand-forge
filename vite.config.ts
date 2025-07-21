
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';
import { componentTagger } from "lovable-tagger";

export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    strictPort: false,
    open: false,
    cors: true,
    hmr: {
      port: 24678
    }
  },
  plugins: [
    react(),
    mode === 'development' && componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    // Phase 1: Aggressive optimization for 300KB target
    target: 'es2020',
    minify: 'esbuild',
    sourcemap: false,
    
    // Phase 1: Compression and size limits
    chunkSizeWarningLimit: 300, // Warn if chunks exceed 300KB
    assetsInlineLimit: 4096, // Inline small assets
    
    rollupOptions: {
      // Phase 2: Aggressive tree-shaking and optimization
      treeshake: {
        preset: 'smallest',
        moduleSideEffects: false,
        propertyReadSideEffects: false,
        tryCatchDeoptimization: false
      },
      output: {
        manualChunks: (id) => {
          // Route-specific chunks for maximum lazy loading
          if (id.includes('/pages/Design.') || id.includes('/pages/CanvasEditor.')) {
            return 'route-design';
          }
          if (id.includes('/pages/Catalog.') || id.includes('/pages/FamousDesigns.')) {
            return 'route-catalog';
          }
          if (id.includes('/pages/Auth.') || id.includes('/pages/UserProfile.') || id.includes('/pages/EditProfile.')) {
            return 'route-auth';
          }
          if (id.includes('/pages/Checkout.') || id.includes('/pages/GuestCheckout.') || id.includes('/pages/OrderConfirmation.')) {
            return 'route-checkout';
          }
          if (id.includes('/pages/Library.') || id.includes('/pages/DesignFeedPage.')) {
            return 'route-library';
          }
          if (id.includes('/pages/AdminDashboard.') || id.includes('/pages/CreatorDashboard.')) {
            return 'route-admin';
          }
          
          // Canvas and heavy components - separate chunk
          if (id.includes('features/canvas') || id.includes('components/canvas')) {
            return 'canvas';
          }
          
          // Core React libraries - keep minimal in vendor
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/')) {
            return 'vendor-react';
          }
          
          // Router - critical for initial load
          if (id.includes('react-router')) {
            return 'vendor-router';
          }
          
          // Radix UI components - split by usage frequency for better caching
          if (id.includes('@radix-ui/react-dialog') || 
              id.includes('@radix-ui/react-select') || 
              id.includes('@radix-ui/react-slot') ||
              id.includes('@radix-ui/react-button')) {
            return 'radix-core'; // Most frequently used components
          }
          
          if (id.includes('@radix-ui')) {
            return 'radix-extras'; // Less frequently used components
          }
          
          // Supabase - auth and data features
          if (id.includes('@supabase/supabase-js') || id.includes('@supabase/')) {
            return 'supabase';
          }
          
          // React Query - data fetching
          if (id.includes('@tanstack/react-query')) {
            return 'data-fetching';
          }
          
          // Animation libraries
          if (id.includes('framer-motion')) {
            return 'animations';
          }
          
          // Chart components
          if (id.includes('recharts')) {
            return 'charts';
          }
          
          // Icons - separate for better caching
          if (id.includes('lucide-react')) {
            return 'icons';
          }
          
          // Other heavy dependencies
          if (id.includes('date-fns')) {
            return 'utils-date';
          }
          
          // Remaining node_modules
          if (id.includes('node_modules')) {
            return 'vendor-misc';
          }
        },
        // Route-optimized chunk naming
        chunkFileNames: (chunkInfo) => {
          const name = chunkInfo.name;
          if (name.startsWith('route-')) return `routes/[name]-[hash].js`;
          if (name.startsWith('vendor-')) return `vendor/[name]-[hash].js`;
          if (name === 'canvas') return 'features/canvas-[hash].js';
          return 'chunks/[name]-[hash].js';
        }
      }
    }
  },
  optimizeDeps: {
    include: [
      'lucide-react', 
      '@supabase/supabase-js', 
      '@supabase/postgrest-js',
      'react',
      'react-dom',
      'react-router-dom',
      '@radix-ui/react-slot',
      '@radix-ui/react-dialog',
      '@radix-ui/react-select',
      'clsx',
      'tailwind-merge'
    ],
    exclude: [
      // Large optional dependencies that can be loaded on demand
      'framer-motion',
      'recharts', 
      'date-fns',
      '@tanstack/react-query'
    ]
  },
  ssr: {
    noExternal: ['@supabase/supabase-js']
  }
}));
