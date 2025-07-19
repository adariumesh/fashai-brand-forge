
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';
import { componentTagger } from "lovable-tagger";

export default defineConfig(({ mode }) => ({
  server: {
    host: "0.0.0.0",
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
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          ui: ['@radix-ui/react-dialog', '@radix-ui/react-slot'],
          // Separate heavy canvas libraries for lazy loading
          canvas: ['fabric'],
          supabase: ['@supabase/supabase-js']
        }
      }
    },
    // Optimize for preview environments
    target: 'es2020',
    minify: 'esbuild',
    sourcemap: false // Disable sourcemaps for faster preview loading
  },
  optimizeDeps: {
    include: ['fabric', 'lucide-react', '@supabase/supabase-js', '@supabase/postgrest-js'],
    exclude: []
  },
  ssr: {
    noExternal: ['@supabase/supabase-js']
  }
}));
