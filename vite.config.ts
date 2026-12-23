import { defineConfig } from 'vite';

// Relative base so the build works both locally and on GitHub Pages (/defend-the-heart/).
export default defineConfig({
  base: './',
  server: { port: 5173, host: true },
  build: {
    // the 3D prototype's page carries Three.js (about 500 kB, 130 kB compressed); the 2D game never loads it
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      // (the itch.io build, scripts/itch.sh, is the game alone)
      input: process.env.VITE_TARGET === 'itch' ? { main: 'index.html' } : { main: 'index.html', play3d: 'play3d.html' },
    },
  },
  // (.claude/ holds side sessions' worktrees: their copies of the tests are not this checkout's)
  // the game's tests play whole simulated games; under a full parallel run they need more than vitest's 5 s default
  test: { environment: 'node', testTimeout: 30000, exclude: ['**/node_modules/**', '.claude/**'] },
} as never);
