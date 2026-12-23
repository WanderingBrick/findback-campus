import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base ensures assets resolve cleanly on GitHub Pages subpaths with HashRouter.
export default defineConfig({
  base: './',
  plugins: [react()],
});
