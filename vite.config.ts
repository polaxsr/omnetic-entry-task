import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [
    react({
      babel: {
        plugins: ['babel-plugin-react-compiler'],
      },
    }),
  ],
  server: {
    // The browser sees the API on the app's own origin, so the session cookie (SameSite=Lax)
    // is sent and no CORS is needed. `docker compose up` serves the API on port 8080.
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
  build: {
    outDir: 'build',
  },
});
