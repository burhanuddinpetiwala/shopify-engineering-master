#!/usr/bin/env node
// SEO, AEO and GEO crawl of a Shopify storefront, with no browser and no dependencies.
// Checks robots.txt (including AI crawlers), sitemaps, the agent files Shopify serves
// (/agents.md, /llms.txt, /llms-full.txt, /.well-known/ucp), and per-page signals:
// status, redirects, title, meta description, canonical, robots meta, H1, hreflang,
// Open Graph, JSON-LD (Product/ProductGroup offers, Organization, BreadcrumbList, FAQPage,
// Article), image alt coverage, word count, question-style headings and duplicates.
//
// Usage: node site-crawl.mjs <store-url> [--limit 30] [--per-type 4] [--urls u1,u2] [--theme id]
//        [--out ./seo-report] [--concurrency 3] [--json]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fetchText, locs, normalizeBase, withPreview } from './lib/discover.mjs';

const args = process.argv.slice(2);
const VALUE_OPTS = ['limit', 'per-type', 'urls', 'theme', 'out', 'concurrency'];
const flag = (n) => args.includes('--' + n);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : d; };
const target = args.find((a, i) => !a.startsWith('--') && !(i > 0 && VALUE_OPTS.includes(args[i - 1].slice(2))));
if (!target || flag('help')) { console.log('Usage: node site-crawl.mjs <store-url> [--limit 30] [--per-type 4] [--urls u1,u2] [--theme id] [--out dir] [--json]'); process.exit(target ? 0 : 2); }

let base = normalizeBase(target);
{ const probe = await fetchText(base + '/'); if (probe.finalUrl && probe.status) { const o = new URL(probe.finalUrl).origin; if (o !== base) { process.stderr.write(`[seo] ${base} redirects to ${o}; using ${o}\n`); base = o; } } }
const out = resolve(opt('out', './seo-report')); mkdirSync(out, { recursive: true });
const limit = Number(opt('limit', '30')); const perType = Number(opt('per-type', '4'));
const themeId = opt('theme'); const concurrency = Number(opt('concurrency', '3'));
const findings = [];
const add = (severity, area, msg, evidence) => findings.push({ severity, area, msg, evidence });

// ---------- Site-level files ----------
const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'CCBot', 'Bingbot', 'Googlebot', 'meta-externalagent'];
function robotsGroups(txt) {
  const groups = []; let cur = null; let lastWasUA = false;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim(); if (!line) continue;
    const [k, ...v] = line.split(':'); const key = k.trim().toLowerCase(); const val = v.join(':').trim();
    if (key === 'user-agent') { if (!lastWasUA || !cur) { cur = { agents: [], rules: [] }; groups.push(cur); } cur.agents.push(val.toLowerCase()); lastWasUA = true; continue; }
    lastWasUA = false;
    if (cur && (key === 'disallow' || key === 'allow')) cur.rules.push({ type: key, path: val });
  }
  return groups;
}
function blockedRoot(groups, bot) {
  const g = groups.find(g => g.agents.includes(bot.toLowerCase())) || groups.find(g => g.agents.includes('*'));
  if (!g) return { blocked: false, group: 'none' };
  const disallowAll = g.rules.some(r => r.type === 'disallow' && r.path === '/');
  const allowAll = g.rules.some(r => r.type === 'allow' && r.path === '/');
  return { blocked: disallowAll && !allowAll, group: g.agents.join(',') };
}

const site = {};
const [robots, sitemap, agentsMd, llms, llmsFull, ucp, home] = await Promise.all([
  fetchText(base + '/robots.txt'), fetchText(base + '/sitemap.xml'), fetchText(base + '/agents.md'),
  fetchText(base + '/llms.txt'), fetchText(base + '/llms-full.txt'), fetchText(base + '/.well-known/ucp'), fetchText(withPreview(base + '/', themeId)),
]);
site.robots = { status: robots.status };
if (robots.status === 200) {
  const groups = robotsGroups(robots.text);
  site.robots.sitemaps = [...robots.text.matchAll(/^\s*sitemap:\s*(\S+)/gim)].map(m => m[1]);
  site.robots.aiCrawlers = Object.fromEntries(AI_BOTS.map(b => [b, blockedRoot(groups, b)]));
  const blocked = AI_BOTS.filter(b => site.robots.aiCrawlers[b].blocked);
  if (blocked.includes('Googlebot') || blocked.includes('Bingbot')) add('high', 'seo', `robots.txt blocks a search engine: ${blocked.filter(b => /Googlebot|Bingbot/.test(b)).join(', ')}`);
  if (blocked.length) add('medium', 'geo', `robots.txt blocks AI crawlers: ${blocked.join(', ')}. That is a business choice; blocking search-oriented agents (OAI-SearchBot, Claude-SearchBot, PerplexityBot) removes the store from those answer engines`, blocked);
  if (!site.robots.sitemaps.length) add('medium', 'seo', 'robots.txt has no Sitemap line');
} else add('high', 'seo', `robots.txt returned ${robots.status}`);

site.sitemap = { status: sitemap.status };
if (sitemap.status === 200) {
  const children = locs(sitemap.text); site.sitemap.children = children;
  site.sitemap.hasAgenticDiscovery = children.some(c => c.includes('sitemap_agentic_discovery'));
  for (const kind of ['products', 'collections', 'pages', 'blogs']) site.sitemap[kind] = children.filter(c => c.includes(`sitemap_${kind}_`)).length;
  if (!site.sitemap.products) add('medium', 'seo', 'Sitemap index lists no product sitemaps (are products published to the Online Store?)');
} else add('high', 'seo', `/sitemap.xml returned ${sitemap.status}`);

const agentFile = (r) => ({ status: r.status, contentType: r.headers['content-type'] || '', bytes: r.text.length, finalUrl: r.finalUrl, firstLine: r.text.split('\n')[0].slice(0, 120) });
site.agents = { 'agents.md': agentFile(agentsMd), 'llms.txt': agentFile(llms), 'llms-full.txt': agentFile(llmsFull), '.well-known/ucp': { status: ucp.status, contentType: ucp.headers['content-type'] || '' } };
if (agentsMd.status !== 200) add('medium', 'geo', `/agents.md returned ${agentsMd.status} (Shopify serves a managed default on current stores)`);
if (llms.status !== 200) add('low', 'geo', `/llms.txt returned ${llms.status}`);
if (agentsMd.status === 200 && /\b(phone|tel|@[a-z0-9-]+\.[a-z])/i.test(agentsMd.text) && /@/.test(agentsMd.text)) add('low', 'geo', '/agents.md appears to contain an email address; Shopify advises keeping private contact data out of this cached file');
if (ucp.status === 200) { try { const j = JSON.parse(ucp.text); site.agents['.well-known/ucp'].keys = Object.keys(j).slice(0, 10); } catch { add('medium', 'geo', '/.well-known/ucp is not valid JSON'); } }

// ---------- Choose pages ----------
let urls = [];
if (opt('urls')) urls = opt('urls').split(',').map(u => ({ type: 'given', url: u.trim() }));
else {
  urls.push({ type: 'home', url: base + '/' });
  const pick = async (re, type) => { const child = (site.sitemap.children || []).find(c => re.test(c)); if (!child) return; const sm = await fetchText(child); for (const u of locs(sm.text).filter(u => !/\.(jpe?g|png|webp|gif)(\?|$)/i.test(u) && new URL(u).pathname.replace(/\/$/, '') !== '').slice(0, perType)) urls.push({ type, url: u }); };
  await pick(/sitemap_collections_/, 'collection'); await pick(/sitemap_products_/, 'product'); await pick(/sitemap_pages_/, 'page'); await pick(/sitemap_blogs_/, 'article');
  for (const u of urls) if (u.type === 'article' && new URL(u.url).pathname.split('/').filter(Boolean).length === 2) u.type = 'blog';
}
urls = urls.slice(0, limit);

// ---------- Page parsing ----------
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
const strip = (h) => decode(h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const attr = (tag, name) => { const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i')); return m ? decode(m[2] ?? m[3] ?? m[4] ?? '') : null; };
const metaContent = (html, key, val) => { for (const t of html.match(/<meta\b[^>]*>/gi) || []) if ((attr(t, key) || '').toLowerCase() === val) return attr(t, 'content'); return null; };
function flattenLd(node, outArr) { if (!node || typeof node !== 'object') return; if (Array.isArray(node)) { node.forEach(n => flattenLd(n, outArr)); return; } if (node['@graph']) flattenLd(node['@graph'], outArr); if (node['@type']) outArr.push(node); }

function analyse(html, url, type) {
  const head = html.split(/<\/head>/i)[0] || '';
  const r = { url, type };
  r.title = decode((head.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '').trim();
  r.metaDescription = metaContent(head, 'name', 'description');
  r.robotsMeta = metaContent(head, 'name', 'robots');
  const canon = (head.match(/<link\b[^>]*rel=["']?canonical["']?[^>]*>/i) || [])[0]; r.canonical = canon ? attr(canon, 'href') : null;
  r.hreflang = (head.match(/<link\b[^>]*hreflang[^>]*>/gi) || []).map(t => `${attr(t, 'hreflang')}=${attr(t, 'href')}`);
  r.og = { title: metaContent(head, 'property', 'og:title'), image: metaContent(head, 'property', 'og:image'), type: metaContent(head, 'property', 'og:type') };
  r.twitterCard = metaContent(head, 'name', 'twitter:card');
  r.lang = attr((html.match(/<html\b[^>]*>/i) || [''])[0], 'lang');
  r.h1 = (html.match(/<h1\b[\s\S]*?<\/h1>/gi) || []).map(strip).filter(Boolean);
  const headings = (html.match(/<h[2-4]\b[\s\S]*?<\/h[2-4]>/gi) || []).map(strip);
  r.questionHeadings = headings.filter(h => /\?$|^(how|what|why|when|which|can|does|do|is|are|should|where|who)\b/i.test(h)).slice(0, 10);
  const body = html.split(/<body\b/i)[1] || html;
  // Count words in <main> when the theme has one, so menus, headers and footers do not inflate it.
  const mainHtml = (body.match(/<main\b[\s\S]*<\/main>/i) || [])[0];
  const text = strip((mainHtml || body).replace(/<(header|footer|nav)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<div[^>]*(menu|drawer|cart-drawer)[^>]*>/gi, ' '));
  r.wordsScope = mainHtml ? 'main' : 'body';
  r.words = text ? text.split(' ').length : 0;
  const imgs = body.match(/<img\b[^>]*>/gi) || [];
  r.images = { total: imgs.length, noAlt: imgs.filter(t => attr(t, 'alt') === null).length, emptyAlt: imgs.filter(t => attr(t, 'alt') === '').length };
  const ld = []; const ldErrors = [];
  for (const m of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) { try { flattenLd(JSON.parse(m[1]), ld); } catch (e) { ldErrors.push(e.message.slice(0, 80)); } }
  r.jsonLd = { types: ld.map(n => [].concat(n['@type']).join('/')), errors: ldErrors };
  const products = ld.filter(n => [].concat(n['@type']).some(t => /^(Product|ProductGroup)$/.test(t)));
  if (products.length) {
    // Merge every Product/ProductGroup node (theme and apps often emit separate ones) and their variants.
    const nodes = products.flatMap(p => [p, ...[].concat(p.hasVariant || [])]);
    const offers = nodes.flatMap(n => [].concat(n.offers || []));
    const any = (f) => nodes.some(f);
    r.product = { blocks: products.length, types: products.map(p => [].concat(p['@type']).join('/')), name: any(n => n.name), image: any(n => n.image), description: any(n => n.description), brand: any(n => n.brand), sku: any(n => n.sku || n.productGroupID), gtin: any(n => n.gtin || n.gtin13 || n.gtin12 || n.gtin8 || n.gtin14), offers: offers.length, price: offers.some(o => o && (o.price || o.priceSpecification || o.lowPrice)), availability: offers.some(o => o && o.availability), aggregateRating: any(n => n.aggregateRating), reviews: any(n => n.review), shippingDetails: offers.some(o => o && o.shippingDetails), returnPolicy: offers.some(o => o && o.hasMerchantReturnPolicy) };
  }
  r.links = { internal: new Set((body.match(/<a\b[^>]*href=["'][^"'#]+/gi) || []).map(t => t.replace(/.*href=["']/i, '')).filter(h => h.startsWith('/') || h.startsWith(base))).size };
  return r;
}

const pages = []; let i = 0;
async function worker() {
  while (i < urls.length) {
    const u = urls[i++];
    const res = u.url === base + '/' && !themeId ? home : await fetchText(withPreview(u.url, themeId));
    const r = res.status === 200 ? analyse(res.text, u.url, u.type) : { url: u.url, type: u.type };
    r.status = res.status; r.finalUrl = res.finalUrl; r.ms = res.ms; r.htmlKB = Math.round(res.text.length / 1024); r.xRobotsTag = res.headers['x-robots-tag'] || null;
    pages.push(r);
    process.stderr.write(`[seo] ${res.status} ${u.url}\n`);
  }
}
await Promise.all(Array.from({ length: Math.min(concurrency, urls.length) }, worker));

// ---------- Page findings ----------
const strip_q = (u) => u ? u.split('?')[0].replace(/\/$/, '') : u;
for (const p of pages) {
  const at = `${p.type} ${p.url.replace(base, '') || '/'}`;
  if (p.status !== 200) { add('high', 'seo', `${at}: HTTP ${p.status}`); continue; }
  if (strip_q(p.finalUrl) !== strip_q(p.url)) add('low', 'seo', `${at}: redirects to ${p.finalUrl}`);
  if (!p.title) add('high', 'seo', `${at}: missing <title>`); else if (p.title.length > 65) add('low', 'seo', `${at}: title is ${p.title.length} characters (may be truncated around 60)`, p.title); else if (p.title.length < 20) add('low', 'seo', `${at}: title is only ${p.title.length} characters`, p.title);
  if (!p.metaDescription) add('medium', 'seo', `${at}: missing meta description`); else if (p.metaDescription.length > 165) add('low', 'seo', `${at}: meta description ${p.metaDescription.length} characters (often truncated around 155)`); else if (p.metaDescription.length < 70) add('low', 'seo', `${at}: meta description only ${p.metaDescription.length} characters`, p.metaDescription);
  if (!p.canonical) add('high', 'seo', `${at}: no canonical link`); else if (strip_q(p.canonical) !== strip_q(p.finalUrl) && p.type !== 'product') add('medium', 'seo', `${at}: canonical points elsewhere`, p.canonical);
  else if (p.type === 'product' && strip_q(p.canonical) !== strip_q(p.finalUrl)) add('low', 'seo', `${at}: canonical differs from URL (normal when a product is reached through a collection path)`, p.canonical);
  if (/noindex/i.test(p.robotsMeta || '') || /noindex/i.test(p.xRobotsTag || '')) add('high', 'seo', `${at}: page is noindex`, p.robotsMeta || p.xRobotsTag);
  if (p.h1.length === 0) add('medium', 'seo', `${at}: no H1`); else if (p.h1.length > 1) add('low', 'seo', `${at}: ${p.h1.length} H1 elements`, p.h1.slice(0, 3));
  if (!p.lang) add('medium', 'a11y', `${at}: <html> has no lang attribute`);
  if (!p.og.title || !p.og.image) add('low', 'social', `${at}: Open Graph title or image missing`);
  if (p.jsonLd.errors.length) add('high', 'seo', `${at}: JSON-LD does not parse`, p.jsonLd.errors);
  if (p.type === 'product') {
    if (!p.product) add('high', 'seo', `${at}: no Product or ProductGroup structured data (rich results and AI shopping answers rely on it)`, p.jsonLd.types);
    else {
      const miss = ['image', 'description', 'brand', 'price', 'availability'].filter(k => !p.product[k]);
      if (miss.length) add('medium', 'seo', `${at}: product structured data lacks ${miss.join(', ')}`);
      if (!p.product.gtin) add('low', 'seo', `${at}: no GTIN in structured data (helps Google Shopping and AI catalogs match the product)`);
      if (!p.product.shippingDetails || !p.product.returnPolicy) add('low', 'seo', `${at}: offers lack shippingDetails or hasMerchantReturnPolicy (Google can also take these from Merchant Center)`);
      if (p.product.blocks > 1) add('low', 'seo', `${at}: ${p.product.blocks} separate product structured-data blocks (${p.product.types.join(', ')}); usually the theme and an app both emit one. Keep one complete block so values cannot conflict`);
      if (!p.product.aggregateRating) add('low', 'geo', `${at}: no aggregateRating in structured data (review apps usually add it)`);
    }
  }
  if (!p.jsonLd.types.some(t => /Organization|OnlineStore|Store/.test(t)) && p.type === 'home') add('low', 'seo', 'home: no Organization / OnlineStore structured data');
  if (['collection', 'product', 'article', 'blog'].includes(p.type) && !p.jsonLd.types.some(t => /BreadcrumbList/.test(t))) add('low', 'seo', `${at}: no BreadcrumbList structured data`);
  if (p.type === 'collection' && p.words < 120) add('medium', 'aeo', `${at}: about ${p.words} words of copy outside header/footer; a short intro and FAQ help ranking and AI answers`);
  if (p.type === 'product' && p.words < 150) add('medium', 'aeo', `${at}: about ${p.words} words of product copy; thin pages rarely get cited by answer engines`);
  if (p.images.noAlt) add('medium', 'a11y', `${at}: ${p.images.noAlt} of ${p.images.total} <img> tags have no alt attribute`);
  if (p.ms > 1500) add('low', 'performance', `${at}: server response took ${p.ms}ms`);
}
// Duplicates
const dup = (key) => { const m = {}; for (const p of pages.filter(p => p[key])) (m[p[key]] ||= []).push(p.url.replace(base, '')); return Object.entries(m).filter(([, v]) => v.length > 1); };
for (const [t, v] of dup('title')) add('medium', 'seo', `Duplicate title on ${v.length} pages`, { title: t, pages: v });
for (const [t, v] of dup('metaDescription')) add('medium', 'seo', `Duplicate meta description on ${v.length} pages`, { description: t.slice(0, 80), pages: v });
const faqAnywhere = pages.some(p => p.jsonLd?.types?.some(t => /FAQPage/.test(t)));
const questionPages = pages.filter(p => p.questionHeadings?.length).length;
if (!questionPages) add('medium', 'aeo', 'No question-style headings found in the sampled pages; answer engines quote pages that answer the questions shoppers ask');
if (!faqAnywhere) add('low', 'aeo', 'No FAQPage structured data in the sample (Google shows FAQ rich results only for some sites, but the Q&A content itself still helps AI answers)');

const order = { high: 0, medium: 1, low: 2 };
findings.sort((a, b) => order[a.severity] - order[b.severity]);
const report = { tool: 'site-crawl', base, themeId: themeId || null, generatedAt: new Date().toISOString(), site, counts: Object.fromEntries(['high', 'medium', 'low'].map(s => [s, findings.filter(f => f.severity === s).length])), findings, pages };
writeFileSync(join(out, 'seo-report.json'), JSON.stringify(report, null, 2));
const ai = site.robots.aiCrawlers ? Object.entries(site.robots.aiCrawlers).map(([b, v]) => `${b}: ${v.blocked ? 'BLOCKED' : 'allowed'}`).join(', ') : 'n/a';
const md = [`# SEO / AEO / GEO crawl: ${base}`, '', `Generated ${report.generatedAt}. ${pages.length} pages sampled.`, '', '## Site files', '',
  `- robots.txt: ${site.robots.status}; sitemaps declared: ${(site.robots.sitemaps || []).length}`, `- Crawlers: ${ai}`,
  `- sitemap.xml: ${site.sitemap.status}; child sitemaps: products ${site.sitemap.products ?? 0}, collections ${site.sitemap.collections ?? 0}, pages ${site.sitemap.pages ?? 0}, blogs ${site.sitemap.blogs ?? 0}; agentic discovery sitemap: ${site.sitemap.hasAgenticDiscovery ? 'yes' : 'no'}`,
  ...Object.entries(site.agents).map(([k, v]) => `- /${k}: ${v.status} ${v.contentType}${v.finalUrl && v.finalUrl !== base + '/' + k ? ` (served from ${v.finalUrl})` : ''}`),
  '', `## Findings: ${report.counts.high} high, ${report.counts.medium} medium, ${report.counts.low} low`, '',
  ...findings.map(f => `- **${f.severity.toUpperCase()}** [${f.area}] ${f.msg}${f.evidence ? `\n  - evidence: \`${JSON.stringify(f.evidence).slice(0, 250)}\`` : ''}`),
  '', '## Pages', '', '| Type | URL | Status | Title len | Desc len | H1 | Words | JSON-LD |', '|---|---|---|---|---|---|---|---|',
  ...pages.map(p => `| ${p.type} | ${p.url.replace(base, '') || '/'} | ${p.status} | ${p.title?.length ?? ''} | ${p.metaDescription?.length ?? ''} | ${p.h1?.length ?? ''} | ${p.words ?? ''} | ${(p.jsonLd?.types || []).join(', ')} |`)];
writeFileSync(join(out, 'seo-report.md'), md.join('\n'));
if (flag('json')) console.log(JSON.stringify(report, null, 2)); else console.log(md.slice(0, 14 + Math.min(findings.length, 40)).join('\n') + `\n\nFull report: ${join(out, 'seo-report.md')}`);
