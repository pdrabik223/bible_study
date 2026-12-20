import { readdir } from 'node:fs/promises'
import { dirname, extname, resolve } from 'node:path'
import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import { defineConfig, type Plugin } from 'vite'

const publicJsonFilesModuleId = 'virtual:public-json-files'
const resolvedPublicJsonFilesModuleId = `\0${publicJsonFilesModuleId}`

function publicJsonFilesPlugin(): Plugin {
  let publicDir = ''

  const isPublicJsonFile = (filePath: string) =>
    resolve(dirname(filePath)) === resolve(publicDir)
    && extname(filePath).toLowerCase() === '.json'

  return {
    name: 'public-json-files',
    configResolved(config) {
      publicDir = config.publicDir
    },
    resolveId(id) {
      if (id === publicJsonFilesModuleId) return resolvedPublicJsonFilesModuleId
    },
    async load(id) {
      if (id !== resolvedPublicJsonFilesModuleId) return

      const entries = await readdir(publicDir, { withFileTypes: true })
      const files = entries
        .filter((entry) => entry.isFile() && extname(entry.name).toLowerCase() === '.json')
        .map((entry) => entry.name)
        .sort()

      return `export default ${JSON.stringify(files)}`
    },
    configureServer(server) {
      server.watcher.add(publicDir)
      const updateFileList = (filePath: string) => {
        if (!isPublicJsonFile(filePath)) return

        const module = server.moduleGraph.getModuleById(resolvedPublicJsonFilesModuleId)
        if (module) server.moduleGraph.invalidateModule(module)
        server.ws.send({ type: 'full-reload' })
      }

      server.watcher.on('add', updateFileList)
      server.watcher.on('unlink', updateFileList)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    publicJsonFilesPlugin(),
  ],
  // site: 'https://pdrabik223.github.io',
  base: '/bible_study/'
})
