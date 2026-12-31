import { defineConfig, normalizePath } from 'vite';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pages, pagePath } from './src/data/navigation.ts';
import { siteOrigin } from './src/layouts/journal.ts';
import { renderPage } from './src/layouts/render.ts';
import { rssFeed } from './src/layouts/reading.ts';
import { searchIndex } from './src/data/search.ts';
import { deck } from './src/data/content.ts';

const target = process.env.SITE_TARGET ?? 'local';
if (!['local','staging','production'].includes(target)) throw Error('Unknown site target');
const config = target === 'local' ? 'wrangler.jsonc' : 'wrangler.'+target+'.jsonc';
const vars = existsSync(config) && !process.env.LOCAL_REHEARSAL ? JSON.parse(readFileSync(config,'utf8')).vars : undefined;
if (vars && vars.APP_ENV !== target) throw Error('Worker and build targets differ');
const sitekey = vars?.TURNSTILE_SITEKEY ?? '';
if (target !== 'local' && /^[123]x0{16,}/.test(sitekey)) throw Error('Test widget on a public target');
const manifest = JSON.stringify({target,slugs:deck.map(p=>p.slug)});

const layout = resolve('src/layouts/site.html');
const entries = new Map(pages.map(page => [normalizePath(resolve(page.file)), page]));
const byPath = new Map(pages.filter(page => page.study || page.html).map(page => ['/' + page.file, page]));
const feed = rssFeed();
const index = JSON.stringify(searchIndex);
const template = (id:string) => {
  const page=getPage(id);
  if (page?.study) return '{{caseStudy}}';
  if (page?.html) return '{{generated}}';
};
const getPage = (path: string) => entries.get(normalizePath(resolve(path)));

export default defineConfig({
  appType: 'mpa',
  build: { rollupOptions: { input: [...entries.keys()] } },
  plugins: [{
    name: 'portfolio-layout',
    enforce: 'pre',
    // A single JSON record supplies both the listing and its static detail route.
    resolveId(id) {
      if (template(id)) return normalizePath(resolve(id));
    },
    load(id) {
      return template(id);
    },
    generateBundle() {
      const publicSite=target==='production';
      const origin=siteOrigin();
      const routes=pages.filter(p=>!p.private&&!p.sample).map(p=>origin+pagePath(p));
      this.emitFile({type:'asset',fileName:'robots.txt',source:publicSite?
        `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`:'User-agent: *\nDisallow: /\n'});
      if(publicSite) this.emitFile({type:'asset',fileName:'sitemap.xml',source:
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.map(url=>`<url><loc>${url}</loc></url>`).join('')}</urlset>`});
      this.emitFile({ type:'asset', fileName:'project-deck.json', source:manifest });
      this.emitFile({ type:'asset', fileName:'search-index.json', source:index });
      if (feed) this.emitFile({ type:'asset', fileName:'rss.xml', source:feed });
    },
    configureServer(server) {
      server.watcher.add(['src/data', layout]);
      server.middlewares.use(async (req, res, next) => {
        const path = (req.url ?? '/').split('?')[0]!.replace(/\/$/, '/index.html');
        if (path === '/search-index.json') {
          res.setHeader('Content-Type','application/json; charset=utf-8');
          res.end(index);
          return;
        }
        if (path === '/project-deck.json') {
          res.setHeader('Content-Type','application/json; charset=utf-8');
          res.end(manifest);
          return;
        }
        if (path==='/rss.xml' && feed) {
          res.setHeader('Content-Type','application/rss+xml; charset=utf-8');
          const base=server.resolvedUrls?.local[0];
          res.end(base ? rssFeed(new URL(base).origin) : feed);
          return;
        }
        const entry=byPath.get(path);
        if (!entry) return next();
        try {
          const html = await server.transformIndexHtml(path, template(entry.file)!);
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(html);
        } catch (error) { next(error); }
      });
    },
    handleHotUpdate({ file, server }) {
      if (file === layout) server.ws.send({ type: 'full-reload' });
      if (normalizePath(file).includes('/src/data/') && file.endsWith('.json')) void server.restart();
    },
    transformIndexHtml: {
      order: 'pre',
      handler(body, ctx) {
        const page = getPage(ctx.filename);
        if (!page) throw Error('Page is missing from navigation.ts: ' + ctx.filename);
        return renderPage(readFileSync(layout, 'utf8'), body, page, sitekey);
      },
    },
  }],
});
