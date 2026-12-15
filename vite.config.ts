import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base './' gör att sidan fungerar som webbläsartillägg
export default defineConfig({
  plugins: [react()],
  base: './',
})
