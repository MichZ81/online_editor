import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) {
            return
          }

          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
            return 'vendor-react'
          }

          if (id.includes('node_modules/react-router')) {
            return 'vendor-router'
          }

          if (id.includes('node_modules/antd') || id.includes('node_modules/@ant-design')) {
            return 'vendor-antd'
          }

          if (id.includes('node_modules/konva')) {
            return 'vendor-konva'
          }

          if (id.includes('node_modules/zustand') || id.includes('node_modules/rxjs')) {
            return 'vendor-state'
          }

          return 'vendor-misc'
        }
      }
    }
  },
  resolve: {
    alias: {
      modules: path.resolve(__dirname, 'src/modules'),
      common: path.resolve(__dirname, 'src/common')
    },
  },
})
