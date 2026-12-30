import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    rollupOptions: {
      output: {
        manualChunks: {
          'data-vocab': ['./src/data/vocab-core.json'],
          'data-skills': [
            './src/data/listening.json',
            './src/data/reading.json',
            './src/data/writing.json',
            './src/data/speaking.json'
          ],
          'data-ref': [
            './src/data/grammar-foundations.json',
            './src/data/assessments.json'
          ]
        }
      }
    }
  }
});
