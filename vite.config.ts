import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      {
        name: 'disable-hmr-client-ws',
        apply: 'serve',
        enforce: 'post',
        transform(code: string, id: string) {
          if (process.env.DISABLE_HMR !== 'true') {
            return null;
          }
          const normalizedId = id.split('?')[0].replace(/\\/g, '/');
          if (normalizedId.endsWith('/vite/dist/client/client.mjs')) {
            return {
              code: code.replace(
                /let wsTransport = createWebSocketModuleRunnerTransport\(\{[\s\S]*?\n\t\}\);/,
                'let wsTransport = { async connect() {}, async disconnect() {}, send() {} };'
              ),
              map: null,
            };
          }
          return null;
        },
      },
    ],
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'motion/react', 'lucide-react'],
    },
    server: {
      fs: {
        deny: ['.env', '.env.*', 'data/**', 'server.ts', 'package.json', 'bun.lock'],
      },
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
