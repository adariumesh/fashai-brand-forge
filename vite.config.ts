import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "0.0.0.0", // Allow access from all network interfaces
    port: 8080,
    strictPort: false,
    open: false,
    cors: true, // Enable CORS for development
    hmr: {
      port: 24678 // Use different port for HMR to avoid conflicts
    }
  },
  plugins: [
    react(),
    mode === 'development' &&
    componentTagger(),
    // Security headers plugin for development
    {
      name: 'security-headers',
      configureServer(server) {
        server.middlewares.use((_req, res, next) => {
          // Security headers for development
          res.setHeader('X-Content-Type-Options', 'nosniff');
          res.setHeader('X-Frame-Options', 'DENY');
          res.setHeader('X-XSS-Protection', '1; mode=block');
          res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
          res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
          
          // Development-friendly CSP
          res.setHeader('Content-Security-Policy', 
            "default-src 'self'; " +
            "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " +
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
            "font-src 'self' https://fonts.gstatic.com; " +
            "img-src 'self' data: https: blob:; " +
            "connect-src 'self' https: wss: ws://127.0.0.1:* ws://localhost:*; " +
            "worker-src 'self' blob:; " +
            "object-src 'none';"
          );
          
          next();
        });
      },
    },
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    // Optimize bundle size and loading performance
    chunkSizeWarningLimit: 400,
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          // Vendor libraries
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('react-dom') || id.includes('react-router')) {
              return 'vendor-react';
            }
            if (id.includes('@radix-ui') || id.includes('lucide-react')) {
              return 'vendor-ui';
            }
            if (id.includes('@supabase')) {
              return 'vendor-supabase';
            }
            if (id.includes('@tanstack/react-query')) {
              return 'vendor-query';
            }
            if (id.includes('fabric')) {
              return 'fabric';
            }
            if (id.includes('@paypal')) {
              return 'vendor-paypal';
            }
            // Other vendor libraries
            return 'vendor-misc';
          }
          
          // Component-based splitting
          if (id.includes('/pages/')) {
            if (id.includes('Design') || id.includes('Canvas')) {
              return 'page-design';
            }
            if (id.includes('Admin') || id.includes('Creator')) {
              return 'page-admin';
            }
            if (id.includes('Checkout') || id.includes('Order')) {
              return 'page-checkout';
            }
            if (id.includes('Profile') || id.includes('Auth')) {
              return 'page-user';
            }
            return 'page-misc';
          }
          
          // Canvas components (heavy)
          if (id.includes('/canvas/')) {
            return 'canvas-components';
          }
          
          // AI components (heavy)
          if (id.includes('/ai/')) {
            return 'ai-components';
          }
        }
      }
    },
    
    // Enable minification and compression
    minify: 'esbuild', // Use esbuild instead of terser for faster builds
    target: 'esnext',
    
    // Source maps for debugging
    sourcemap: mode === 'development'
  },
  
  // Performance optimizations
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      '@supabase/supabase-js',
      '@tanstack/react-query'
    ],
    exclude: [
      'fabric' // Lazy load this heavy library
    ]
  }
}));
