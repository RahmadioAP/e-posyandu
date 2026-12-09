import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// Saat pengembangan, permintaan /api diteruskan ke server Express (npm run server).
export default defineConfig({ plugins: [react()], server: { proxy: { '/api': 'http://localhost:3001' } } })
