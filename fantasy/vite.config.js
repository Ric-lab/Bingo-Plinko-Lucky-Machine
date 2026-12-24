import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './', // caminhos relativos: a pasta dist funciona em qualquer endereço
  plugins: [react()],
})
