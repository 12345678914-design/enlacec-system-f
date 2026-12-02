import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const groqKey =
    process.env.VITE_GROQ_API_KEY ||
    process.env.GROQ_API_KEY ||
    process.env.VITE_GROK_API_KEY ||
    process.env.GROK_API_KEY ||
    env.VITE_GROQ_API_KEY ||
    env.GROQ_API_KEY ||
    env.VITE_GROK_API_KEY ||
    env.GROK_API_KEY ||
    '';

  return {
    plugins: [react(), tailwindcss()],
    envPrefix: ['VITE_', 'GROQ_', 'GROK_', 'GEMINI_', 'CLOUDINARY_', 'DECOLECTA_', 'SUPABASE_', 'APP_', 'NEXT_PUBLIC_'],
    define: {
      'process.env.VITE_GROQ_API_KEY': JSON.stringify(groqKey),
      'process.env.GROQ_API_KEY': JSON.stringify(groqKey),
    },
    build: {
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        output: {
          // Split stable third-party libraries into their own long-cacheable chunks
          manualChunks(id: string) {
            if (!id.includes('node_modules')) return undefined;
            if (/[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return 'vendor-react';
            if (id.includes('recharts') || id.includes('d3-') || id.includes('victory-vendor')) return 'vendor-charts';
            if (id.includes('motion') || id.includes('framer-motion')) return 'vendor-motion';
            if (id.includes('@supabase')) return 'vendor-supabase';
            if (id.includes('lucide-react')) return 'vendor-icons';
            if (id.includes('@google/genai')) return 'vendor-genai';
            return undefined;
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
