import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function cloudflareWebAnalyticsPlugin(token: string, isProdBuild: boolean): Plugin {
  const cleanToken = token.trim();
  const isValidToken =
    isProdBuild &&
    cleanToken.length > 0 &&
    cleanToken.toLowerCase() !== 'seu_token_aqui';

  return {
    name: 'eptech-cloudflare-web-analytics',
    transformIndexHtml() {
      if (!isValidToken) {
        return [];
      }
      return [
        {
          tag: 'script',
          attrs: {
            defer: true,
            src: 'https://static.cloudflareinsights.com/beacon.min.js',
            'data-cf-beacon': JSON.stringify({ token: cleanToken, spa: true }),
          },
          injectTo: 'head',
        },
      ];
    },
  };
}

// Base relativa './' garante funcionamento tanto localmente quanto no GitHub Pages
// (com ou sem subcaminho de repositório, como https://<usuario>.github.io/EPTech/).
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const cfToken =
    env.VITE_CLOUDFLARE_ANALYTICS_TOKEN ||
    process.env.VITE_CLOUDFLARE_ANALYTICS_TOKEN ||
    '';

  return {
    base: './',
    plugins: [
      react(),
      cloudflareWebAnalyticsPlugin(cfToken, command === 'build'),
    ],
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
  };
});
