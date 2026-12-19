import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const root = fileURLToPath(new URL('.', import.meta.url))
const partialsDir = root + 'partials/'
export const pages = { main: '', about: 'about/', offer: 'offer/', partners: 'partners/' }

/* Shared markup lives in partials/*.html. A page includes one with
   <!-- @include header -->. Inside a partial, {{current:/about/}} becomes
   aria-current="page" on the page whose route matches. */
function partials() {
  return {
    name: 'yukti-partials',
    transformIndexHtml: {
      order: 'pre',
      handler(html, { path }) {
        const route = '/' + path.replace(/^\//, '').replace(/index\.html$/, '')
        return html
          .replace(/<!--\s*@include (\w+)\s*-->/g, (_, name) => readFileSync(partialsDir + name + '.html', 'utf8'))
          .replace(/\{\{current:([^}]+)\}\}/g, (_, target) => target === route ? ' aria-current="page"' : '')
      },
    },
    configureServer(server) {
      server.watcher.add(partialsDir)
      server.watcher.on('change', file => {
        if (file.startsWith(partialsDir)) server.ws.send({ type: 'full-reload' })
      })
    },
  }
}

export default defineConfig({
  appType: 'mpa',
  plugins: [partials()],
  build: {
    rollupOptions: {
      input: Object.fromEntries(Object.entries(pages).map(([name, dir]) => [name, root + dir + 'index.html'])),
    },
  },
})
