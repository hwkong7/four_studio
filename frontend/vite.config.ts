import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import type { ProxyOptions } from 'vite'

// 개발 서버가 백엔드로 요청을 대신 보내므로 로컬에서는 CORS 설정이 필요 없다.
const backend: ProxyOptions = {
  target: 'http://localhost:8080',
  changeOrigin: true,
  headers: { origin: 'http://localhost:8080' },
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '127.0.0.1',
    strictPort: true,
    proxy: { '/api': backend, '/images/frames': backend },
  },
})
