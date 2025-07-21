import { defineConfig, type PluginOption } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';
import { visualizer } from 'rollup-plugin-visualizer';

export default defineConfig({
  plugins: [
    react(),
    visualizer({
      filename: 'stats/bundle-analysis.html',
      open: true,
      gzipSize: true,
      brotliSize: true,
      template: 'treemap', 
      title: 'Promptheos Bundle Analysis - Real Measurements'
    }) as PluginOption,
  ],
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
      // Phase 1: Bundle size optimization
      treeshake: {
        preset: 'smallest',
        moduleSideEffects: false
      },
      output: {
        manualChunks: {
          // Phase 1: Core essentials only (React, basic UI)
          vendor: ['react', 'react-dom'],
          ui: ['@radix-ui/react-dialog', '@radix-ui/react-slot', '@radix-ui/react-separator'],
          
          // Phase 1: SVG canvas is lightweight, no separate chunk needed
          supabase: ['@supabase/supabase-js'],
          
          // Phase 1: Advanced features (load only when needed)
          advanced: ['@tanstack/react-query'], // Query management
          analytics: [], // Keep analytics minimal for Phase 1
        },
        // Phase 1: Optimize chunk sizes
        chunkFileNames: (chunkInfo) => {
          if (chunkInfo.name === 'vendor') return 'assets/vendor-[hash].js';
          return 'assets/[name]-[hash].js';
        }
      }
    }
  },
  optimizeDeps: {
    include: ['lucide-react', '@supabase/supabase-js', '@supabase/postgrest-js'],
    exclude: []
  },
  ssr: {
    noExternal: ['@supabase/supabase-js']
  }
});