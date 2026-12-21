import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Base relativa './' garante funcionamento tanto localmente quanto no GitHub Pages
// (com ou sem subcaminho de repositório, como https://<usuario>.github.io/EPTech/).
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'lucide-react'],
        },
      },
    },
  },
});
