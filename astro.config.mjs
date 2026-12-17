import { defineConfig } from 'astro/config';

import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://thuebanhang.vn',
  trailingSlash: 'never',
  // 'file' xuất abc.html: Netlify phục vụ /abc trực tiếp, không redirect sang /abc/
  build: { format: 'file' },
  integrations: [sitemap()],
});