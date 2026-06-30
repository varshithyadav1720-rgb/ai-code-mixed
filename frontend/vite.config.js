import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

// Standalone Vite configuration.
// - Replaces the previous Create React App + CRACO setup.
// - Keeps the `@/` alias used throughout the codebase.
// - Treats any `.js` file inside `src/` as JSX so existing components
//   that still use the `.js` extension keep working without renames.
// - The dev server listens on the port reported by `process.env.PORT`
//   when present (so platform-managed previews can override it),
//   otherwise on the standard Vite port 5173.
export default defineConfig(({ mode }) => {
  // Load env vars from .env / .env.local so they are visible to the
  // config (Vite normally only exposes them to client code).
  loadEnv(mode, process.cwd(), '');
  const port = Number(process.env.PORT) || 5173;

  return {
    plugins: [
      react({
        include: /\.(js|jsx|ts|tsx)$/,
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    esbuild: {
      loader: 'jsx',
      include: /src\/.*\.(js|jsx)$/,
      exclude: [],
    },
    optimizeDeps: {
      esbuildOptions: {
        loader: { '.js': 'jsx' },
      },
    },
    server: {
      host: '0.0.0.0',
      port,
      strictPort: false,
      // Allow the platform preview proxy host (and any future host) to
      // reach the dev server; Vite 5 blocks unknown hosts by default.
      allowedHosts: true,
    },
    preview: {
      host: '0.0.0.0',
      port: 4173,
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      chunkSizeWarningLimit: 1500,
    },
  };
});
