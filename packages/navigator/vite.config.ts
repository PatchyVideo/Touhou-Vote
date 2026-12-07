import path from 'path'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import unocss from 'unocss/vite'

export default defineConfig(() => {
  return {
    resolve: {
      alias: {
        '@/': `${path.resolve(__dirname, 'src')}/`,
      },
    },
    plugins: [vue(), unocss()],
    build: {
      sourcemap: true,
      assetsDir: 'nav/assets',
    },
    esbuild: {
      charset: 'utf8',
    },
  }
})
