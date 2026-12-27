import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pages, navigation } from './src/data/navigation.ts';
import { profile, projects } from './src/data/content.ts';
import { coast } from './src/components/coast.ts';

const layout = resolve('src/layouts/site.html');
const entries = Object.values(pages);
const scene = coast();
const escape = (s: string) => s.replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;');

export default defineConfig({
  appType: 'mpa',
  build: {
    rollupOptions: { input: entries.map(p => resolve(p.file)) },
  },
  plugins: [{
    name: 'portfolio-layout',
    handleHotUpdate({file, server}) {
      if (file === layout) server.ws.send({ type: 'full-reload' });
    },
    transformIndexHtml: {
      order: 'pre',
      handler(body, ctx) {
        const page = entries.find(p => resolve(p.file) === resolve(ctx.filename));
        if (!page) throw Error('Page is missing from navigation.ts');
        const slots: Record<string, string> = {
          title: escape(page.title), role: escape(profile.role), name: escape(profile.name),
          github: escape(profile.github), bio: escape(profile.bio),
          headline: profile.name.split(' ').map(escape).join('<br>'),
          navigation: navigation.map(n => `<a href="${n.href}">${escape(n.label)}</a>`).join(''),
          robots: page === pages.home ? '' : '<meta name="robots" content="noindex">',
          coast: scene,
        };
        for (const p of projects) {
          slots[p.slug+'-title'] = escape(p.title);
          slots[p.slug+'-summary'] = escape(p.summary);
        }
        const source = readFileSync(layout, 'utf8').replace('{{page}}', () => body);
        return source.replace(/\{\{([\w-]+)\}\}/g, (_,key: string) => {
          if (!Object.hasOwn(slots, key)) throw Error('Unknown template value: '+key);
          return slots[key]!;
        });
      },
    },
  }],
});
