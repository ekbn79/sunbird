import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// base './' lets the build run from GitHub Pages (/sunbird/) or any sub-folder
export default defineConfig({
  plugins: [vue()],
  base: './',
})
