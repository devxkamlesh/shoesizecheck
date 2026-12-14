// Checks every sitemap page in dist/ for a title of at most 65 characters, a meta description of at
// most 155 characters, and no title or description shared with another page. Run after `npm run build`.
import fs from 'node:fs';
import path from 'node:path';

const TITLE_MAX = 65;
const DESC_MAX = 155;
const dist = path.resolve('dist');
const sitemap = path.join(dist, 'sitemap.xml');
if (!fs.existsSync(sitemap)) { console.error('dist/sitemap.xml missing. Run "npm run build" first.'); process.exit(1); }

const decode = s => s.replace(/&amp;/g, '&').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
const pages = [...fs.readFileSync(sitemap, 'utf8').matchAll(/<loc>https?:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map(m => m[1]);

const rows = pages.map(route => {
  const html = fs.readFileSync(path.join(dist, route, 'index.html'), 'utf8');
  const title = decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
  const desc = decode(html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '');
  return { route, title, desc };
});

const problems = [];
const seen = (field) => {
  const by = new Map();
  for (const r of rows) by.set(r[field], [...(by.get(r[field]) ?? []), r.route]);
  for (const [value, routes] of by) if (routes.length > 1) problems.push(`duplicate ${field}: "${value}" on ${routes.join(', ')}`);
};
for (const r of rows) {
  if (!r.title) problems.push(`${r.route}: missing title`);
  else if (r.title.length > TITLE_MAX) problems.push(`${r.route}: title ${r.title.length} chars (max ${TITLE_MAX}): "${r.title}"`);
  if (!r.desc) problems.push(`${r.route}: missing meta description`);
  else if (r.desc.length > DESC_MAX) problems.push(`${r.route}: description ${r.desc.length} chars (max ${DESC_MAX})`);
}
seen('title');
seen('desc');

for (const p of problems) console.log(p);
if (problems.length) { console.error(`FAILURE: ${problems.length} title/description problem(s) in ${rows.length} pages`); process.exit(1); }
console.log(`OK: ${rows.length} pages have unique titles (max ${TITLE_MAX}) and descriptions (max ${DESC_MAX})`);
