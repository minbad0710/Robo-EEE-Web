import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv, type Plugin } from 'vite'

// Adds <link rel="preconnect"> for the backend API (VITE_API_URL, as in src/utils/api.ts) to index.html, so the
// browser opens that connection while the page's JS is still loading
function preconnectApi(apiUrl: string): Plugin {
  return {
    name: 'preconnect-api',
    transformIndexHtml: () => [{ tag: 'link', attrs: { rel: 'preconnect', href: new URL(apiUrl).origin, crossorigin: true }, injectTo: 'head' }],
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  return {
    plugins: [
      react(),
      babel({ presets: [reactCompilerPreset()] }),
      tailwindcss(),
      preconnectApi(env.VITE_API_URL ?? 'http://localhost:5000/api'),
    ],
  }
})
