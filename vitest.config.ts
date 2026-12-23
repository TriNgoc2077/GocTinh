import { getViteConfig } from 'astro/config';

// Astro's Vite setup lets tests import .astro pages and render their real HTML.
// The environment stays "node": the DOM tests create their own window (src/scripts/test-page.ts).
export default getViteConfig({});
