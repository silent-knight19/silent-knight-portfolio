import { projectIndex, caseStudy } from './src/static-content.ts'
import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const pages = [
  'index',
  'projects/index',
  'projects/switchyard/index',
  'projects/roundset/index',
  'arcade/index',
  'forge/index',
]
export default defineConfig({
  appType: 'mpa',
  build: { rolldownOptions: { input: pages.map((page) => resolve(page + '.html')) } },
  plugins: [
    {
      name: 'shared-page-shell',
      transformIndexHtml: {
        order: 'pre',
        handler(html, ctx) {
          const home = ctx.filename === resolve('index.html')
          const include = (name) => readFileSync(resolve('partials', name + '.html'), 'utf8')
          // Declare cross-document transitions before loading any stylesheets.
          const optIn =
            '<style>@media (prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}</style>'
          return html
            .replace('<head>', '<head>' + optIn)
            .replace(/<!-- include (\w+) -->/g, (_, name) => include(name))
            .replace(/<!-- project (\w+) -->/g, (_, name) =>
              name === 'list' ? projectIndex() : caseStudy(name),
            )
            .replaceAll('{{home}}', home ? '' : '/')
            .replaceAll('{{projects}}', home ? '#projects' : '/projects/')
            .replaceAll('{{audio}}', home ? '' : include('sound'))
        },
      },
      configureServer(server) {
        server.watcher.on('change', (file) => {
          if (file.startsWith(resolve('partials'))) server.ws.send({ type: 'full-reload' })
        })
      },
    },
  ],
})
