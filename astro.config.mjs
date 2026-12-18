// @ts-check
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import imageFolders from './src/lib/image-folders.ts';
import pruneAssets from './src/lib/prune-assets.ts';
import { markdownPipeline } from './src/lib/markdown.ts';
import { showDrafts, workLinks } from './src/lib/work.ts';

const base = (process.env.SITE_BASE || '').replace(/\/+$/, '');

// SITE_URL and SITE_BASE come from the deploy environment. GitHub Pages serves this repository at
// https://takumilbx.github.io/personal-website/, so its workflow sets SITE_BASE=/personal-website.
// A custom domain later sets SITE_URL to that domain and leaves SITE_BASE unset.
export default defineConfig({
  site: process.env.SITE_URL || 'http://localhost:4321',
  base: process.env.SITE_BASE || '/',
  output: 'static',
  // The root page only forwards to /en/, so it stays out of the sitemap. The 404 page is left out by the integration.
  // imageFolders stops the build on a picture the site would not find; pruneAssets removes the
  // photographs of case studies this build does not show (see src/lib/).
  integrations: [sitemap({ filter: (page) => new URL(page).pathname !== `${base}/` }), imageFolders(), pruneAssets()],
  markdown: {
    processor: unified(markdownPipeline(workLinks('content/work/en', showDrafts(process.env), base))),
  },
  vite: { plugins: [tailwindcss()] },
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'th', 'ja'],
    routing: { prefixDefaultLocale: true, redirectToDefaultLocale: false },
  },
});
