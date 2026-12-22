// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// The real domain is picked in phase 4. Set SITE_URL in the hosting build settings
// (e.g. Cloudflare Pages) so canonical, og:image, sitemap and robots.txt use it.
const PLACEHOLDER_SITE = 'https://example.com';
const site = process.env.SITE_URL || PLACEHOLDER_SITE;
// On Cloudflare Pages a placeholder canonical would quietly ruin indexing, so fail the build there.
if (site === PLACEHOLDER_SITE && process.env.CF_PAGES) {
  throw new Error('SITE_URL chưa được đặt trong cài đặt build của Cloudflare Pages.');
}
if (site === PLACEHOLDER_SITE && process.argv.includes('build')) {
  console.warn(`\n[site] SITE_URL chưa được đặt, đang dùng ${PLACEHOLDER_SITE}. Đặt SITE_URL trước khi đưa lên mạng.\n`);
}

// https://astro.build/config
export default defineConfig({
  site,
  // Pages are built as folders (/bieu-thue-tncn-2026/), so canonical URLs, the sitemap
  // and internal links all end with a slash.
  trailingSlash: 'always',
  // Keep the small stylesheets off the critical request chain on mobile.
  build: { inlineStylesheets: 'always' },
  integrations: [sitemap()],
});
