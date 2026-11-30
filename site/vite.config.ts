import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { htmlTemplates } from './tools/html-templates.ts';
import { writeProductPages } from './tools/product-pages.ts';

// The shop website (home, menu, product pages, cart, order, delivery, about, contact, policies).
// It is built by Vite and written straight into ../public/, next to the error page and the app, so
// Next serves it as plain static files. Its scripts and styles go to public/site/ (nothing else in
// public/ is touched). Everything under public/site/ and the generated pages is git-ignored and
// rebuilt by `npm run site` (which `npm run build` and `npm run dev` run first).
const root = import.meta.dirname;
const page = (file: string): string => resolve(root, file);

// Writes product/<slug>/index.html for every product (git-ignored, regenerated on every run).
const productEntries = writeProductPages(root);

export default defineConfig({
  root,
  base: '/',
  publicDir: false, // photos and fonts live in ../public and are committed there
  appType: 'mpa',
  plugins: [htmlTemplates()],
  build: {
    outDir: resolve(root, '../public'),
    emptyOutDir: false,
    chunkSizeWarningLimit: 1000,
    rolldownOptions: {
      input: {
        index: page('index.html'),
        menu: page('menu/index.html'),
        order: page('order/index.html'),
        delivery: page('delivery/index.html'),
        about: page('about/index.html'),
        cart: page('cart/index.html'),
        contact: page('contact/index.html'),
        shipping: page('shipping/index.html'),
        privacy: page('privacy/index.html'),
        terms: page('terms/index.html'),
        refund: page('refund/index.html'),
        ...productEntries,
      },
      output: {
        entryFileNames: 'site/[name]-[hash].js',
        chunkFileNames: 'site/[name]-[hash].js',
        assetFileNames: 'site/[name]-[hash][extname]',
      },
    },
  },
});
