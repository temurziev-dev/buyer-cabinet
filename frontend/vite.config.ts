import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // Относительные пути: сборка работает из любой подпапки, в том числе на GitHub Pages.
  base: './',
  plugins: [react(), tailwindcss()],
})
