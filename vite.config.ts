import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    appType: 'mpa' as const,
    plugins: [
      // Copies static assets/ (CSS, JS, images) into dist/ so the pure
      // HTML5/CSS3/Vanilla JS multi-page site resolves identically in
      // production builds, GitHub Pages, and Vercel.
      {
        name: 'copy-static-assets',
        apply: 'build' as const,
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const staticAssets = path.resolve(__dirname, 'assets');
          const distAssets = path.resolve(distDir, 'assets');
          if (fs.existsSync(distDir) && fs.existsSync(staticAssets)) {
            fs.cpSync(staticAssets, distAssets, {recursive: true, force: true});
          }
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distSrcAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distSrcAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, 'index.html'),
          about: path.resolve(__dirname, 'about.html'),
          howItWorks: path.resolve(__dirname, 'how-it-works.html'),
          construction: path.resolve(__dirname, 'construction.html'),
          impact: path.resolve(__dirname, 'impact.html'),
          future: path.resolve(__dirname, 'future.html'),
        },
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
