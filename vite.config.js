import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { execSync, execFileSync } from 'node:child_process';
import { gameData, sitemap } from './tools/seo.js';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
let build = 'lokal';
try { build = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { /* kein Git */ }

// Tag der letzten Änderung einer Datei, für die Sitemap
function lastmod(file) {
  try { return execFileSync('git', ['log', '-1', '--format=%cs', '--', file], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { return ''; }
}

// Strenge Content-Security-Policy nur im fertigen Build (Dev-Server braucht Inline-Skripte)
const csp = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "connect-src 'self' https://berlin-syndikat.goatcounter.com",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'"
].join('; ');

export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __BUILD_ID__: JSON.stringify(build)
  },
  server: {
    host: true,
    port: 5173
  },
  plugins: [{
    name: 'csp-in-build',
    apply: 'build',
    transformIndexHtml: (html) => html.replace('<meta charset="UTF-8" />',
      `<meta charset="UTF-8" />\n  <meta http-equiv="Content-Security-Policy" content="${csp}" />\n  <meta name="referrer" content="no-referrer" />`)
  }, {
    name: 'suchmaschinen',
    transformIndexHtml: (html) => [{
      tag: 'script',
      attrs: { type: 'application/ld+json' },
      children: JSON.stringify(gameData(pkg.version, html.includes('<html lang="en">') ? 'en' : 'de')),
      injectTo: 'head'
    }],
    generateBundle() { this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemap(lastmod) }); }
  }],
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0,
    sourcemap: true,
    target: 'es2022',
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      input: { index: 'index.html', info: 'info/index.html', en: 'en/index.html' },
      output: {
        // three.js getrennt: ändert sich selten und bleibt im Browser-Cache
        manualChunks: { three: ['three'] }
      }
    }
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js']
  }
});
