import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://vetorsolutions.dev.br',
  trailingSlash: 'always',
  // O mapa interno (src/pages/mapa-v7k3q.astro), a workstation pessoal e o redirecionamento da antiga Cabine não entram no sitemap.
  integrations: [sitemap({ customPages: ['https://vetorsolutions.dev.br/hallum/'], filter: (page) => !page.includes('/mapa-') && !page.includes('/workstation-k7m4r') && !page.includes('/trabalhos/cabine/') && !page.includes('/orcamento/') })],
  build: { inlineStylesheets: 'always' },
});
