import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
const redirectLegacyLoginPlugin = () => {
  const middleware = (req: any, res: any, next: any) => {
    if (req.url === '/login.html' || req.url?.startsWith('/login.html?')) {
      const qs = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
      res.writeHead(302, { Location: `/login${qs}` });
      res.end();
      return;
    }
    next();
  };
  return {
    name: 'redirect-legacy-login-html',
    configureServer(server: any) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server: any) {
      server.middlewares.use(middleware);
    },
  };
};

export default defineConfig({
  plugins: [react(), redirectLegacyLoginPlugin()],
  server: {
    port: 5173,
    host: '127.0.0.1',
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
  build: {
    target: 'esnext',
    cssMinify: true,
    rolldownOptions: {
      output: {
        // Groups with priorities instead of manualChunks: Rolldown pulls a group's
        // dependencies into it, so with manualChunks React itself ended up inside
        // charts-vendor and every page (landing, login) downloaded recharts.
        // Higher priority claims a module first, so React stays in react-vendor.
        codeSplitting: {
          groups: [
            { name: 'react-vendor', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/, priority: 30 },
            { name: 'icons-vendor', test: /node_modules[\\/]lucide-react[\\/]/, priority: 20 },
            { name: 'charts-vendor', test: /node_modules[\\/]recharts[\\/]/, priority: 10 },
          ],
        },
      },
    },
  },
})
