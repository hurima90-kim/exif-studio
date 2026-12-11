import { resolve } from 'path'
import { randomBytes } from 'node:crypto'
import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const devNonce = randomBytes(18).toString('base64')

export default defineConfig(({ command }) => ({
  main: {},
  preload: {},
  renderer: {
    build: { minify: true },
    html: command === 'serve' ? { cspNonce: devNonce } : undefined,
    resolve: {
      alias: {
        '@renderer': resolve('src/renderer/src'),
        '@': resolve('src/renderer/src')
      }
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'exif-studio-dev-csp',
        apply: 'serve',
        transformIndexHtml: (html) =>
          html.replace(/(script-src|style-src) 'self';/g, `$1 'self' 'nonce-${devNonce}';`)
      }
    ]
  }
}))
