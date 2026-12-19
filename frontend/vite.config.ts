import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In production nginx sends /api to the backend. In development Vite does the
// same, so the app always calls relative /api/v1 URLs and never needs CORS.
const backend = process.env.VITE_BACKEND_URL ?? 'http://localhost:8000';

export default defineConfig({
    plugins: [react()],
    server: {
        proxy: {
            '/api': backend,
            '/storage': backend,
        },
    },
});
