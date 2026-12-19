#!/usr/bin/env node
// Storefront UI/UX test across real device profiles (phones, tablets, laptops, desktops).
// Measures layout, tap targets, text size, images, Core Web Vitals (lab), console errors,
// PDP purchase basics and (optionally) axe-core accessibility, and saves screenshots.
//
// Usage:
//   node ux-device-matrix.mjs <store-url> [--preset quick|full|phones|tablets|desktops]
//        [--devices "iPhone SE,Pixel 7,desktop-1440"] [--urls url1,url2] [--pages home,product,...]
//        [--theme <preview theme id>] [--out ./ux-report] [--axe] [--no-full] [--engine chromium]
//        [--concurrency 2] [--json]
// Exit code: 0 always unless the run itself fails (findings are data, not errors); use --fail-on high.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { launchBrowser, resolvePackage } from './lib/deps.mjs';
import { discover, withPreview, normalizeBase } from './lib/discover.mjs';
import { readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const flag = (n) => args.includes('--' + n);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : d; };
const VALUE_OPTS = ['preset', 'devices', 'urls', 'pages', 'theme', 'out', 'engine', 'concurrency', 'fail-on'];
const target = args.find((a, i) => !a.startsWith('--') && !(i > 0 && VALUE_OPTS.includes(args[i - 1].slice(2))));
if (!target || flag('help')) {
  console.log('Usage: node ux-device-matrix.mjs <store-url> [--preset quick|full|phones|tablets|desktops] [--devices a,b] [--urls u1,u2] [--pages home,product] [--theme id] [--out dir] [--axe] [--no-full] [--engine chromium|webkit|firefox] [--fail-on high|medium]');
  process.exit(target ? 0 : 2);
}

// Desktop profiles use a Windows Chrome identity: some themes switch scripts off for Linux/headless agents.
const WIN_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const MAC_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
const desk = (w, h, ua = WIN_UA, platform = 'Win32') => ({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: false, hasTouch: false, userAgent: ua, _platform: platform, _class: 'desktop' });
const CUSTOM = {
  'laptop-1280': desk(1280, 800),
  'laptop-1366': desk(1366, 768),
  'desktop-1440': desk(1440, 900, MAC_UA, 'MacIntel'),
  'desktop-1920': desk(1920, 1080),
  'desktop-2560': desk(2560, 1440),
  'small-laptop-1024': desk(1024, 768),
};
const PRESETS = {
  quick: ['iPhone SE', 'iPhone 15 Pro', 'Pixel 7', 'iPad Mini', 'iPad Pro 11 landscape', 'laptop-1280', 'desktop-1440', 'desktop-1920'],
  full: ['Galaxy S24', 'iPhone SE', 'iPhone 15 Pro', 'Pixel 7', 'iPhone 15 Pro Max', 'iPhone 15 Pro landscape', 'iPad Mini', 'Galaxy Tab S9', 'iPad Pro 11', 'iPad Pro 11 landscape', 'small-laptop-1024', 'laptop-1280', 'laptop-1366', 'desktop-1440', 'desktop-1920', 'desktop-2560'],
  phones: ['Galaxy S24', 'iPhone SE', 'iPhone 15 Pro', 'Pixel 7', 'iPhone 15 Pro Max', 'iPhone 15 Pro landscape'],
  tablets: ['iPad Mini', 'Galaxy Tab S9', 'iPad Pro 11', 'iPad Pro 11 landscape'],
  desktops: ['small-laptop-1024', 'laptop-1280', 'laptop-1366', 'desktop-1440', 'desktop-1920', 'desktop-2560'],
};

const out = resolve(opt('out', './ux-report'));
const shots = join(out, 'screenshots');
mkdirSync(shots, { recursive: true });
const engine = opt('engine', 'chromium');
const themeId = opt('theme');
const doAxe = flag('axe');
const fullShots = !flag('no-full');
const concurrency = Math.max(1, Number(opt('concurrency', '2')));

const { pw, browser } = await launchBrowser(engine);

function profile(name) {
  if (CUSTOM[name]) return { name, ...CUSTOM[name] };
  const d = pw.devices[name];
  if (!d) throw new Error(`Unknown device "${name}". Use a Playwright device name or one of: ${Object.keys(CUSTOM).join(', ')}`);
  const { defaultBrowserType, ...ctx } = d;
  const ios = /iPhone|iPad/.test(name);
  const tablet = /iPad|Tab/.test(name) || Math.min(ctx.viewport.width, ctx.viewport.height) >= 600;
  return { name, ...ctx, _platform: ios ? (name.includes('iPad') ? 'iPad' : 'iPhone') : 'Linux armv8l', _class: tablet ? 'tablet' : 'phone' };
}
const deviceNames = opt('devices') ? opt('devices').split(',').map(s => s.trim()) : PRESETS[opt('preset', 'quick')];
if (!deviceNames) throw new Error('Unknown preset');
const devices = deviceNames.map(profile);

let pages;
let base = normalizeBase(target);
if (opt('urls')) pages = opt('urls').split(',').map((u, i) => ({ type: 'url' + (i + 1), url: u.trim() }));
else { const d = await discover(base); pages = d.pages; base = d.base; }
if (opt('pages')) { const want = opt('pages').split(','); pages = pages.filter(p => want.includes(p.type)); }

const axeSource = doAxe ? readFileSync(resolvePackage('axe-core', 'axe-core@^4').replace(/axe(\.min)?\.js$/, 'axe.min.js'), 'utf8') : null;

// Runs inside the page. Keep it self-contained.
function inPageAudit(cls) {
  const vw = innerWidth, vh = innerHeight, dpr = devicePixelRatio || 1;
  const visible = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05; };
  const sel = (el) => { if (!el || el.nodeType !== 1) return ''; if (el.id) return '#' + CSS.escape(el.id); let s = el.tagName.toLowerCase(); const c = [...el.classList].slice(0, 2).map(x => '.' + CSS.escape(x)).join(''); s += c; const p = el.parentElement; return p && p !== document.body ? sel(p).split(' > ').slice(-2).join(' > ') + ' > ' + s : s; };
  const res = {};
  const de = document.documentElement;
  res.scrollWidth = de.scrollWidth; res.viewport = { w: vw, h: vh, dpr };
  res.horizontalOverflow = de.scrollWidth > vw + 1;
  if (res.horizontalOverflow) {
    const offenders = [];
    for (const el of document.body.querySelectorAll('*')) {
      const r = el.getBoundingClientRect();
      if (r.right <= vw + 1 || r.width === 0) continue;
      let clipped = false; for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) { const ox = getComputedStyle(p).overflowX; if (ox !== 'visible') { clipped = true; break; } }
      if (!clipped && visible(el)) offenders.push({ selector: sel(el), right: Math.round(r.right) });
      if (offenders.length >= 8) break;
    }
    res.overflowOffenders = offenders;
  }
  const meta = document.querySelector('meta[name=viewport]');
  res.viewportMeta = meta ? meta.content : null;
  res.zoomBlocked = !!meta && (/user-scalable\s*=\s*(no|0)/i.test(meta.content) || /maximum-scale\s*=\s*(0?\.\d+|1(\.0+)?)(\D|$)/i.test(meta.content));
  res.lang = de.getAttribute('lang');
  res.title = document.title;
  const h1s = [...document.querySelectorAll('h1')];
  res.h1 = h1s.map(h => h.textContent.trim().slice(0, 80));
  res.h1Visible = h1s.filter(visible).length;
  // Tap targets
  const tapSel = 'a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=link], [role=tab], label[for]';
  const small = []; let tapCount = 0;
  for (const el of document.querySelectorAll(tapSel)) {
    if (!visible(el)) continue; tapCount++;
    const r = el.getBoundingClientRect();
    if (r.width >= 24 && r.height >= 24) continue;
    if (r.width <= 2 || r.height <= 2) continue; // visually hidden (skip links, sr-only)
    // WCAG 2.5.8 exceptions: inline links inside a sentence or block of text.
    if (el.tagName === 'A' && getComputedStyle(el).display === 'inline' && el.parentElement && /^(P|LI|SPAN|TD|DD|BLOCKQUOTE|EM|STRONG)$/.test(el.parentElement.tagName) && el.parentElement.textContent.trim().length > el.textContent.trim().length + 15) continue;
    // Spacing exception: a 24px circle centred on the target must not intersect another target. Approximated by checking neighbours.
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let crowded = false;
    for (const o of document.elementsFromPoint ? [document.elementFromPoint(Math.min(vw - 1, Math.max(0, cx + 12)), Math.min(vh - 1, Math.max(0, cy))), document.elementFromPoint(Math.min(vw - 1, Math.max(0, cx)), Math.min(vh - 1, Math.max(0, cy + 12)))] : []) {
      if (o && o !== el && !el.contains(o) && !o.contains(el) && o.closest(tapSel) && o.closest(tapSel) !== el) crowded = true;
    }
    if (r.top > vh || r.bottom < 0) crowded = true; // off-screen: cannot sample neighbours, report conservatively
    if (crowded || r.width < 16 || r.height < 16) small.push({ selector: sel(el), text: (el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 40), w: Math.round(r.width), h: Math.round(r.height) });
  }
  res.tapTargets = { total: tapCount, under24: small.length, samples: small.slice(0, 10) };
  // Small text
  let smallText = 0; const smallSamples = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: n => n.textContent.trim().length > 2 ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
  const seen = new Set();
  while (walker.nextNode()) {
    const el = walker.currentNode.parentElement; if (!el || seen.has(el)) continue; seen.add(el);
    if (!visible(el)) continue;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    if (fs < 12) { smallText++; if (smallSamples.length < 6) smallSamples.push({ selector: sel(el), px: fs, text: el.textContent.trim().slice(0, 40) }); }
  }
  res.smallText = { count: smallText, samples: smallSamples };
  if (cls !== 'desktop') {
    res.inputsUnder16px = [...document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, textarea')].filter(visible).filter(i => parseFloat(getComputedStyle(i).fontSize) < 16).map(sel).slice(0, 6);
  }
  // Images
  const imgs = [...document.images];
  const img = { total: imgs.length, broken: [], missingAlt: [], upscaled: [], oversized: [], lazyAboveFold: [], noDimensions: 0 };
  for (const im of imgs) {
    const r = im.getBoundingClientRect();
    const shown = visible(im);
    if (!im.hasAttribute('alt')) img.missingAlt.push(im.currentSrc || im.src);
    if (im.complete && im.naturalWidth === 0 && (im.currentSrc || im.src) && shown) img.broken.push(im.currentSrc || im.src);
    if (!shown || r.width < 80) continue;
    if (!im.getAttribute('width') || !im.getAttribute('height')) img.noDimensions++;
    const need = r.width * Math.min(dpr, 2);
    if (im.naturalWidth && im.naturalWidth < need * 0.75) img.upscaled.push({ src: (im.currentSrc || im.src).split('?')[0].slice(-80), natural: im.naturalWidth, rendered: Math.round(r.width), dpr });
    if (im.naturalWidth > r.width * dpr * 2.5 && im.naturalWidth > 1200) img.oversized.push({ src: (im.currentSrc || im.src).split('?')[0].slice(-80), natural: im.naturalWidth, rendered: Math.round(r.width) });
    if (im.loading === 'lazy' && r.top < vh && r.bottom > 0 && r.left < vw && r.right > 0 && window.scrollY === 0) img.lazyAboveFold.push((im.currentSrc || im.src).split('?')[0].slice(-80));
  }
  for (const k of ['broken', 'missingAlt', 'upscaled', 'oversized', 'lazyAboveFold']) { img[k + 'Count'] = img[k].length; img[k] = img[k].slice(0, 8); }
  res.images = img;
  // Overlays and sticky bars
  const fixed = [];
  for (const el of document.querySelectorAll('body *')) {
    const s = getComputedStyle(el); if (s.position !== 'fixed' && s.position !== 'sticky') continue;
    if (!visible(el)) continue; const r = el.getBoundingClientRect();
    const area = Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
    if (area / (vw * vh) <= 0.08) continue;
    // Count an overlay only if it really sits on top of the page centre (transparent containers do not).
    const centre = document.elementFromPoint(vw / 2, vh / 2);
    const blocking = !!centre && (el === centre || el.contains(centre)) && s.pointerEvents !== 'none';
    fixed.push({ selector: sel(el), position: s.position, coverage: Math.round(100 * area / (vw * vh)), top: Math.round(r.top), height: Math.round(r.height), blocking });
  }
  res.fixedOrSticky = fixed.slice(0, 6);
  res.overlayCoverage = fixed.filter(f => f.position === 'fixed' && f.blocking).reduce((m, f) => Math.max(m, f.coverage), 0);
  // Height of the stack of sticky/fixed bars pinned to the top of the screen.
  res.stickyTopStack = 0;
  for (const el of document.querySelectorAll('body *')) { const s = getComputedStyle(el); if (s.position !== 'fixed' && s.position !== 'sticky') continue; if (!visible(el)) continue; const r = el.getBoundingClientRect(); if (r.top < 200 && r.top >= -2 && r.height < vh * 0.5 && r.width > vw * 0.6) res.stickyTopStack = Math.max(res.stickyTopStack, Math.round(r.bottom)); }
  // Commerce basics
  const atc = [...document.querySelectorAll('form[action*="/cart/add"] [type=submit], form[action*="/cart/add"] button[name=add], button[name=add], [data-add-to-cart], [data-testid*="add-to-cart" i]')].find(visible)
    || [...document.querySelectorAll('button, [role=button], input[type=submit]')].filter(visible).find(b => /add to (cart|bag|basket)|buy now|pre-?order|(select|choose) (a |an |your )?(size|option|variant|colou?r)/i.test(b.innerText || b.value || b.getAttribute('aria-label') || ''));
  if (atc) { const r = atc.getBoundingClientRect(); res.addToCart = { found: true, inFirstViewport: r.top < vh && r.bottom > 0, top: Math.round(r.top + scrollY), h: Math.round(r.height), disabled: atc.disabled, text: atc.innerText.trim().slice(0, 30) }; }
  else res.addToCart = { found: false };
  res.jsonLdTypes = [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap(s => { try { const j = JSON.parse(s.textContent); const arr = Array.isArray(j) ? j : j['@graph'] || [j]; return arr.map(x => x['@type']).flat(); } catch { return ['INVALID_JSON']; } });
  // Headings order
  const levels = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(visible).map(h => +h.tagName[1]);
  res.headingSkips = levels.reduce((n, l, i) => n + (i && l > levels[i - 1] + 1 ? 1 : 0), 0);
  return res;
}

const vitalsInit = () => {
  window.__sem = { lcp: 0, cls: 0, lcpEl: '', longTasks: 0, tbt: 0 };
  try {
    new PerformanceObserver(l => { for (const e of l.getEntries()) { window.__sem.lcp = e.startTime; window.__sem.lcpEl = e.element ? (e.element.tagName + (e.element.className && typeof e.element.className === 'string' ? '.' + e.element.className.split(' ')[0] : '')) : (e.url || ''); } }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__sem.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver(l => { for (const e of l.getEntries()) { window.__sem.longTasks++; window.__sem.tbt += Math.max(0, e.duration - 50); } }).observe({ type: 'longtask', buffered: true });
  } catch {}
};

function slug(s) { return s.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 40); }

async function runOne(page, dev) {
  const ctx = await browser.newContext({
    viewport: dev.viewport, deviceScaleFactor: dev.deviceScaleFactor, isMobile: engine === 'firefox' ? undefined : dev.isMobile,
    hasTouch: dev.hasTouch, userAgent: dev.userAgent, locale: 'en-US', ignoreHTTPSErrors: false,
  });
  const plat = dev._platform;
  await ctx.addInitScript(`Object.defineProperty(navigator,'platform',{get:()=>${JSON.stringify(plat)}});Object.defineProperty(navigator,'webdriver',{get:()=>false});`);
  await ctx.addInitScript(vitalsInit);
  const p = await ctx.newPage();
  const consoleErrors = []; const failed = [];
  p.on('console', m => { if (m.type() === 'error' && consoleErrors.length < 15) consoleErrors.push(m.text().slice(0, 200)); });
  p.on('pageerror', e => { if (consoleErrors.length < 15) consoleErrors.push('pageerror: ' + String(e.message).slice(0, 200)); });
  p.on('response', r => { if (r.status() >= 400 && failed.length < 15) failed.push(`${r.status()} ${r.url().slice(0, 140)}`); });
  const url = withPreview(page.url, themeId);
  const t0 = Date.now();
  let resp, navError = null;
  try {
    resp = await p.goto(url, { waitUntil: 'load', timeout: 45000 });
    await p.waitForTimeout(2500);
  } catch (e) { navError = e.message.split('\n')[0]; }
  const result = { page: page.type, url: page.url, device: dev.name, class: dev._class, viewport: dev.viewport, status: resp ? resp.status() : 0, finalUrl: p.url(), navError };
  if (/\/password(\?|$)/.test(p.url())) { result.passwordProtected = true; await ctx.close(); return result; }
  const fold = join(shots, `${slug(page.type)}-${slug(dev.name)}-fold.jpg`);
  try { await p.screenshot({ path: fold, type: 'jpeg', quality: 70 }); result.foldShot = fold; } catch {}
  try {
    result.audit = await p.evaluate(inPageAudit, dev._class);
    // Scroll through to trigger lazy content, then measure CLS/LCP and take the full-page shot.
    await p.evaluate(async () => { const step = Math.max(400, innerHeight * 0.8); for (let y = 0; y < document.documentElement.scrollHeight && y < 30000; y += step) { scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } scrollTo(0, 0); });
    await p.waitForTimeout(800);
    const nav = await p.evaluate(() => { const n = performance.getEntriesByType('navigation')[0] || {}; const res = performance.getEntriesByType('resource'); return { ttfb: Math.round(n.responseStart || 0), domContentLoaded: Math.round(n.domContentLoadedEventEnd || 0), load: Math.round(n.loadEventEnd || 0), requests: res.length + 1, transferKB: Math.round((res.reduce((s, r) => s + (r.transferSize || 0), 0) + (n.transferSize || 0)) / 1024), thirdPartyHosts: [...new Set(res.map(r => { try { return new URL(r.name).host; } catch { return ''; } }).filter(h => h && h !== location.host && !h.endsWith('shopify.com') && !h.endsWith('shopifycdn.com') && !h.endsWith('shopifycloud.com')))].length, sem: window.__sem, pageHeight: document.documentElement.scrollHeight }; });
    result.metrics = { lcpMs: Math.round(nav.sem.lcp), lcpElement: nav.sem.lcpEl, cls: Number(nav.sem.cls.toFixed(3)), tbtMs: Math.round(nav.sem.tbt), ttfbMs: nav.ttfb, loadMs: nav.load, requests: nav.requests, transferKB: nav.transferKB, thirdPartyHosts: nav.thirdPartyHosts, pageHeight: nav.pageHeight, wallMs: Date.now() - t0 };
    if (fullShots) { const full = join(shots, `${slug(page.type)}-${slug(dev.name)}-full.jpg`); try { await p.screenshot({ path: full, type: 'jpeg', quality: 60, fullPage: true, timeout: 30000 }); result.fullShot = full; } catch {} }
    if (axeSource && (dev === devices[0] || dev._class === 'desktop' && !devices.slice(0, devices.indexOf(dev)).some(d => d._class === 'desktop'))) {
      await p.addScriptTag({ content: axeSource });
      const ax = await p.evaluate(async () => { const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] }, resultTypes: ['violations'] }); return r.violations.map(v => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, sample: v.nodes.slice(0, 3).map(n => n.target.join(' ')) })); });
      result.axe = ax;
    }
  } catch (e) { result.evalError = e.message.split('\n')[0]; }
  result.consoleErrors = consoleErrors; result.failedRequests = failed;
  await ctx.close();
  return result;
}

function findings(r) {
  const f = []; const a = r.audit || {}; const m = r.metrics || {};
  const add = (severity, area, msg, evidence) => f.push({ severity, area, page: r.page, device: r.device, msg, evidence });
  if (r.navError) add('high', 'load', 'Page failed to load', r.navError);
  if (r.status >= 400) add('high', 'load', `HTTP ${r.status}`, r.finalUrl);
  if (r.passwordProtected) add('high', 'load', 'Storefront password page shown; test a preview link or remove the password', r.finalUrl);
  if (a.horizontalOverflow) add('high', 'layout', `Horizontal scroll: page is ${a.scrollWidth}px wide in a ${a.viewport.w}px viewport`, a.overflowOffenders);
  if (a.zoomBlocked) add('high', 'a11y', 'Viewport meta blocks pinch zoom after scripts run (user-scalable=no or maximum-scale<=1); compare with the served HTML to find the script that changes it', a.viewportMeta);
  if (a.viewportMeta === null) add('high', 'layout', 'Missing viewport meta tag');
  if (a.h1 && a.h1.length === 0 && r.page !== 'cart') add('medium', 'seo', 'No H1 on the page');
  if (a.h1 && a.h1.length > 1) add('low', 'seo', `${a.h1.length} visible H1s`, a.h1);
  if (a.tapTargets?.under24) add(r.class === 'desktop' ? 'low' : 'medium', 'a11y', `${a.tapTargets.under24} tap targets under 24x24px without spacing`, a.tapTargets.samples);
  if (a.smallText?.count) add('low', 'readability', `${a.smallText.count} text elements under 12px`, a.smallText.samples);
  if (a.inputsUnder16px?.length) add('medium', 'forms', 'Form fields under 16px font: iOS Safari zooms in on focus', a.inputsUnder16px);
  const im = a.images || {};
  if (im.brokenCount) add('high', 'images', `${im.brokenCount} broken images`, im.broken);
  if (im.missingAltCount) add('medium', 'a11y', `${im.missingAltCount} images without an alt attribute`, im.missingAlt);
  if (im.upscaledCount) add('medium', 'images', `${im.upscaledCount} images rendered larger than their source (blurry on this screen)`, im.upscaled);
  if (im.oversizedCount) add('low', 'performance', `${im.oversizedCount} images far larger than displayed`, im.oversized);
  if (im.lazyAboveFoldCount) add('medium', 'performance', `${im.lazyAboveFoldCount} lazy-loaded images in the first viewport (delays LCP)`, im.lazyAboveFold);
  if (a.overlayCoverage > 30) add('medium', 'ux', `A fixed overlay covers ${a.overlayCoverage}% of the viewport after load`, a.fixedOrSticky.filter(f => f.blocking));
  if (r.class === 'phone' && a.stickyTopStack > a.viewport.h * 0.22) add('medium', 'ux', `Sticky bars at the top take ${a.stickyTopStack}px (${Math.round(100 * a.stickyTopStack / a.viewport.h)}% of a phone screen)`);
  if (r.page === 'product') {
    if (!a.addToCart?.found) add('high', 'conversion', 'No visible add-to-cart button found on the product page (checked cart forms and button text; confirm on the screenshot: sold out, or a custom button)');
    else if (r.class === 'phone' && !a.addToCart.inFirstViewport) add('low', 'conversion', `Add to cart starts ${a.addToCart.top}px down on a phone (not in first screen); consider a sticky buy bar`, a.addToCart);
    if (!(a.jsonLdTypes || []).some(t => /Product/.test(t))) add('medium', 'seo', 'No Product / ProductGroup JSON-LD on the product page', a.jsonLdTypes);
  }
  if ((a.jsonLdTypes || []).includes('INVALID_JSON')) add('high', 'seo', 'A JSON-LD block does not parse');
  if (m.lcpMs > 4000) add('high', 'performance', `LCP ${m.lcpMs}ms (poor > 4000ms, lab)`, m.lcpElement); else if (m.lcpMs > 2500) add('medium', 'performance', `LCP ${m.lcpMs}ms (needs work > 2500ms, lab)`, m.lcpElement);
  if (m.cls > 0.25) add('high', 'performance', `CLS ${m.cls} (poor > 0.25)`); else if (m.cls > 0.1) add('medium', 'performance', `CLS ${m.cls} (needs work > 0.1)`);
  if (m.tbtMs > 600) add('medium', 'performance', `Total blocking time ${m.tbtMs}ms (INP risk)`);
  if (m.transferKB > 5000) add('low', 'performance', `${m.transferKB} KB transferred`);
  if (r.consoleErrors?.length) add('low', 'quality', `${r.consoleErrors.length} console errors`, r.consoleErrors.slice(0, 5));
  for (const v of r.axe || []) add(v.impact === 'critical' || v.impact === 'serious' ? 'high' : 'medium', 'a11y', `axe ${v.id}: ${v.help} (${v.nodes} nodes)`, v.sample);
  return f;
}

const jobs = []; for (const pg of pages) for (const d of devices) jobs.push([pg, d]);
const results = [];
let next = 0;
async function worker() { while (next < jobs.length) { const [pg, d] = jobs[next++]; process.stderr.write(`[ux] ${pg.type} @ ${d.name}\n`); results.push(await runOne(pg, d)); } }
await Promise.all(Array.from({ length: Math.min(concurrency, jobs.length) }, worker));
await browser.close();

const order = { high: 0, medium: 1, low: 2 };
const all = results.flatMap(findings).sort((a, b) => order[a.severity] - order[b.severity]);
// Group identical messages across devices so the report stays readable.
const grouped = {};
for (const f of all) { const k = `${f.severity}|${f.area}|${f.page}|${f.msg.replace(/\d+(px|ms|%| KB)?/g, 'N')}`; (grouped[k] ||= { ...f, devices: [] }).devices.push(f.device); }
const summary = Object.values(grouped);
const report = { tool: 'ux-device-matrix', base, themeId: themeId || null, engine, generatedAt: new Date().toISOString(), devices: devices.map(d => ({ name: d.name, class: d._class, viewport: d.viewport, dpr: d.deviceScaleFactor })), pages, counts: { high: summary.filter(s => s.severity === 'high').length, medium: summary.filter(s => s.severity === 'medium').length, low: summary.filter(s => s.severity === 'low').length }, findings: summary, results };
writeFileSync(join(out, 'ux-report.json'), JSON.stringify(report, null, 2));

const md = [`# UX device matrix: ${base}${themeId ? ` (preview theme ${themeId})` : ''}`, '', `Engine: ${engine}. Generated ${report.generatedAt}. Lab measurements from one run per device; field data (CrUX) can differ.`, '', `Devices: ${devices.map(d => `${d.name} (${d.viewport.width}x${d.viewport.height})`).join(', ')}`, '', `Pages: ${pages.map(p => `${p.type}: ${p.url}`).join(' | ')}`, '', `**Findings:** ${report.counts.high} high, ${report.counts.medium} medium, ${report.counts.low} low`, ''];
for (const s of summary) md.push(`- **${s.severity.toUpperCase()}** [${s.area}] ${s.page}: ${s.msg} (devices: ${[...new Set(s.devices)].join(', ')})${s.evidence ? `\n  - evidence: \`${JSON.stringify(s.evidence).slice(0, 300)}\`` : ''}`);
md.push('', '## Metrics per page and device', '', '| Page | Device | Status | LCP ms | CLS | TBT ms | Requests | KB | Overflow | Tap<24 | ATC in 1st screen |', '|---|---|---|---|---|---|---|---|---|---|---|');
for (const r of results) { const m = r.metrics || {}; const a = r.audit || {}; md.push(`| ${r.page} | ${r.device} | ${r.status} | ${m.lcpMs ?? ''} | ${m.cls ?? ''} | ${m.tbtMs ?? ''} | ${m.requests ?? ''} | ${m.transferKB ?? ''} | ${a.horizontalOverflow ? 'YES' : 'no'} | ${a.tapTargets?.under24 ?? ''} | ${r.page === 'product' ? (a.addToCart?.inFirstViewport ? 'yes' : 'no') : ''} |`); }
md.push('', `Screenshots: ${shots}`);
writeFileSync(join(out, 'ux-report.md'), md.join('\n'));

if (flag('json')) console.log(JSON.stringify(report, null, 2));
else console.log(md.slice(0, 9 + summary.length).join('\n') + `\n\nFull report: ${join(out, 'ux-report.md')}`);
const failOn = opt('fail-on');
if (failOn && summary.some(s => order[s.severity] <= order[failOn])) process.exit(1);
