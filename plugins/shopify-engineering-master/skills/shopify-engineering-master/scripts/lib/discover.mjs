// Find a representative set of storefront URLs from a Shopify store's sitemap.
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 shopify-engineering-master-audit';

export async function fetchText(url, { timeout = 20000, headers = {} } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  const started = Date.now();
  try {
    const res = await fetch(url, { headers: { 'user-agent': UA, accept: '*/*', ...headers }, redirect: 'follow', signal: ctrl.signal });
    const text = await res.text();
    return { url, finalUrl: res.url, status: res.status, redirected: res.redirected, headers: Object.fromEntries(res.headers), text, ms: Date.now() - started };
  } catch (e) {
    return { url, finalUrl: url, status: 0, error: e.name === 'AbortError' ? 'timeout' : e.message, text: '', headers: {}, ms: Date.now() - started };
  } finally { clearTimeout(t); }
}

export function locs(xml) {
  return [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map(m => m[1].replace(/&amp;/g, '&'));
}

export function normalizeBase(input) {
  let u = input.trim();
  if (!/^https?:\/\//.test(u)) u = 'https://' + u;
  const url = new URL(u);
  return url.origin;
}

/**
 * Returns { base, pages: [{type, url}], sitemaps: {...} }.
 * types: home, collection, product, page, article, blog, cart, search
 */
export async function discover(base, { perType = 1 } = {}) {
  base = normalizeBase(base);
  let idx = await fetchText(base + '/sitemap.xml');
  // Follow the store's redirect to its primary domain (for example example.com -> www.example.com).
  if (idx.finalUrl) { const o = new URL(idx.finalUrl).origin; if (o !== base) base = o; }
  const pages = [{ type: 'home', url: base + '/' }];
  const children = idx.status === 200 ? locs(idx.text) : [];
  const pick = async (re, type) => {
    const child = children.find(c => re.test(c));
    if (!child) return;
    const sm = await fetchText(child);
    const urls = locs(sm.text).filter(u => !/\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(u) && new URL(u).pathname.replace(/\/$/, '') !== '');
    for (const url of urls.slice(0, perType)) pages.push({ type, url });
  };
  await pick(/sitemap_collections_/, 'collection');
  await pick(/sitemap_products_/, 'product');
  await pick(/sitemap_pages_/, 'page');
  await pick(/sitemap_blogs_/, 'article');
  if (!pages.some(p => p.type === 'collection')) pages.push({ type: 'collection', url: base + '/collections/all' });
  pages.push({ type: 'cart', url: base + '/cart' });
  pages.push({ type: 'search', url: base + '/search?q=a' });
  return { base, pages, sitemapIndexStatus: idx.status, childSitemaps: children };
}

export function withPreview(url, themeId) {
  if (!themeId) return url;
  const u = new URL(url);
  u.searchParams.set('preview_theme_id', String(themeId));
  return u.toString();
}

export { UA };
