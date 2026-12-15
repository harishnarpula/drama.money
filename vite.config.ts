import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import tailwindcss from '@tailwindcss/vite'

function staticHtmlPages(): Plugin {
  const deleteAccount = path.resolve(process.cwd(), 'public/delete-account.html')
  const privacyPolicy = path.resolve(process.cwd(), 'public/privacy-policy.html')
  const pages: Record<string, string> = {
    '/delete-account': deleteAccount,
    '/delete-account/': deleteAccount,
    '/delete-account.html': deleteAccount,
    '/privacy-policy': privacyPolicy,
    '/privacy-policy/': privacyPolicy,
    '/privacy-policy.html': privacyPolicy,
    '/privacy': privacyPolicy,
    '/privacy/': privacyPolicy,
  }
  const serveHtml = (req: { url?: string }, res: { setHeader: (k: string, v: string) => void; end: (b: Buffer) => void }, next: () => void) => {
    const pathname = req.url?.split('?')[0]
    const htmlPath = pathname ? pages[pathname] : undefined
    if (htmlPath) {
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      res.end(fs.readFileSync(htmlPath))
      return
    }
    next()
  }

  return {
    name: 'static-html-pages',
    configureServer(server) {
      server.middlewares.use(serveHtml)
    },
    configurePreviewServer(server) {
      server.middlewares.use(serveHtml)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [staticHtmlPages(), react(), tailwindcss()],
})
