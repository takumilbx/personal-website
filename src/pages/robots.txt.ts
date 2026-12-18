import type { APIRoute } from 'astro';

// The GitHub Pages address is a preview: keep it out of search. A real domain is crawlable and names its sitemap.
export const GET: APIRoute = () => {
  const site = import.meta.env.SITE ?? '';
  const preview = site.includes('github.io');
  const base = import.meta.env.BASE_URL.replace(/\/+$/, '');
  const body = preview
    ? 'User-agent: *\nDisallow: /\n'
    : `User-agent: *\nAllow: /\nSitemap: ${site.replace(/\/+$/, '')}${base}/sitemap-index.xml\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
