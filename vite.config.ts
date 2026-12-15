import fs from 'node:fs'
import path from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import tailwindcss from '@tailwindcss/vite'

function staticDeleteAccountPage(): Plugin {
  const htmlPath = path.resolve(process.cwd(), 'public/delete-account/index.html')
  const serveHtml = (req: { url?: string }, res: { setHeader: (k: string, v: string) => void; end: (b: Buffer) => void }, next: () => void) => {
    const pathname = req.url?.split('?')[0]
    if (pathname === '/delete-account' || pathname === '/delete-account/') {
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      res.end(fs.readFileSync(htmlPath))
      return
    }
    next()
  }

  return {
    name: 'static-delete-account-page',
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
  plugins: [staticDeleteAccountPage(), react(), tailwindcss()],
})
