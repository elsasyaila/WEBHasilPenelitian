import { defineConfig } from 'vite';
import { fileURLToPath, URL } from 'node:url';
import { localDocumentationApi } from './server/localDocumentationApi.mjs';
import { localRainfallApi } from './server/localRainfallApi.mjs';

const resolve = (path) => fileURLToPath(new URL(path, import.meta.url));

/**
 * Halaman analisis. Ringkasan (Overview) berada di `index.html` root agar
 * URL `/` langsung menampilkan halaman utama sitemap.
 */
export const PAGE_SLUGS = [
  'fmd',
  'indices',
  'temporal',
  'rainfall',
  'field-documentation',
  'interview',
  'methodology',
];

const inputs = {
  main: resolve('index.html'),
  ...Object.fromEntries(
    PAGE_SLUGS.map((slug) => [slug, resolve(`src/pages/${slug}/index.html`)]),
  ),
};

/**
 * Dev middleware sederhana: `/fmd/` -> `/src/pages/fmd/index.html`
 * sehingga URL saat development sama dengan URL di Vercel.
 */
function cleanPageUrls() {
  const middleware = (req, _res, next) => {
    const [pathname] = req.url.split('?');
    const match = pathname.match(/^\/([a-z][a-z-]*)\/?$/);
    if (match && PAGE_SLUGS.includes(match[1])) {
      req.url = `/src/pages/${match[1]}/index.html`;
    }
    next();
  };

  return {
    name: 'clean-page-urls',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [cleanPageUrls(), localDocumentationApi(), localRainfallApi()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: { input: inputs },
  },
});
