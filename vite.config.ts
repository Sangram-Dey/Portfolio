import { readFileSync } from 'node:fs';
import { defineConfig, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// Vercel serves the site at the domain root; GitHub Pages serves it under /Portfolio/.
const VERCEL_HOST = process.env.VERCEL_PROJECT_PRODUCTION_URL; // set by Vercel during its builds
const BASE = process.env.VERCEL ? '/' : '/Portfolio/';
const SITE = VERCEL_HOST ? `https://${VERCEL_HOST}/` : 'https://sangram-dey.github.io/Portfolio/';
const PLACEHOLDER = 'https://sangram-dey.github.io/Portfolio/'; // the address written in index.html

// Vite only serves the base with a trailing slash; send /Portfolio there too (GitHub Pages does the same).
const toBase: Connect.NextHandleFunction = (req, res, next) => {
  if (BASE === '/' || req.url?.split('?')[0] !== BASE.slice(0, -1)) return next();
  res.writeHead(301, { Location: BASE });
  res.end();
};

// `vite preview` sends the same security headers as Vercel, so the CSP can be tested locally
const vercel = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8')) as { headers: { source: string; headers: { key: string; value: string }[] }[] };
const securityHeaders = Object.fromEntries(vercel.headers[0].headers.map((h) => [h.key, h.value]));

/** Points the SEO tags, robots.txt and sitemap.xml at the host that built the site. */
const siteUrl: Plugin = {
  name: 'site-url',
  transformIndexHtml: (html) => html.replaceAll(PLACEHOLDER, SITE),
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n` });
    this.emitFile({
      type: 'asset',
      fileName: 'sitemap.xml',
      source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${SITE}</loc><changefreq>monthly</changefreq><priority>1.0</priority></url>\n</urlset>\n`,
    });
  },
};

export default defineConfig({
  base: BASE,
  plugins: [
    react(),
    siteUrl,
    { name: 'base-redirect', configureServer: (s) => void s.middlewares.use(toBase), configurePreviewServer: (s) => void s.middlewares.use(toBase) },
  ],
  preview: { headers: securityHeaders },
  build: {
    target: 'es2020',
    cssMinify: true,
    // the 3D scene (three.js) is one lazy chunk loaded only on "Switch to 3D"
    chunkSizeWarningLimit: 1400,
  },
});
