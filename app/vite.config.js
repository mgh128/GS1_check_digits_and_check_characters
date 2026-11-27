import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  // Relative URLs only, so the build can be served from any path,
  // for example ref.gs1.org/tools/check-digit/.
  base: './',
  plugins: [vue()],
  server: {
    // The app imports the modules in ../js and ../wasm directly.
    fs: { allow: ['..'] },
  },
  test: {
    environment: 'happy-dom',
  },
});
