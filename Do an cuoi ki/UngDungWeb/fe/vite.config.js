import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Build ra ../giaodien để server.js phục vụ luôn, máy chạy demo không cần build hay Internet.
export default defineConfig({
  plugins: [react()],
  build: { outDir: '../giaodien', emptyOutDir: true },
  server: { proxy: { '/api': 'http://localhost:3000' } },   // npm run dev: gọi sang server.js
});
