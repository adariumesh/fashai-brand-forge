import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "127.0.0.1",
    port: 3000,
    strictPort: false,
    open: false,
  },
  plugins: [
    react(),
    mode === 'development' &&
    componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    // Optimize bundle size and loading performance
    chunkSizeWarningLimit: 500,
    rollupOptions: {
      output: {
        manualChunks: {
          // Vendor libraries
          'vendor-react': ['react', 'react-dom', 'react-router-dom'],
          'vendor-ui': [
            '@radix-ui/react-dialog', 
            '@radix-ui/react-dropdown-menu',
            '@radix-ui/react-tabs',
            '@radix-ui/react-select',
            '@radix-ui/react-slider'
          ],
          'vendor-supabase': ['@supabase/supabase-js'],
          'vendor-query': ['@tanstack/react-query'],
          
          // Heavy libraries - load separately
          'fabric': ['fabric'],
          
          // Application chunks
          'canvas-editor': [
            './src/components/canvas/VisualCanvasEditorPrintifyStyle',
            './src/hooks/useCanvasOperations',
            './src/hooks/useCanvasPersistence',
            './src/hooks/useMobileCanvas',
            './src/utils/printifyExport'
          ],
          'design-tools': [
            './src/components/creative/CreativeBriefBuilder',
            './src/lib/multiModalAI'
          ],
          'product-catalog': [
            './src/components/catalog/ProductCatalog',
            './src/components/mockup/MockupGenerator'
          ]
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
