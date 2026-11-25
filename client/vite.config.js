import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Mọi request /api sẽ được chuyển sang backend (cổng 5000)
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    host: true, // cho phép điện thoại cùng Wi-Fi truy cập bằng IP máy tính (để quét QR thử)
    proxy: { '/api': 'http://localhost:5000' },
  },
});
