// Resolve npm packages for the scripts without making the user install anything by hand.
// Order: the current project, this script's own location, a global install, then a cache
// folder ($SHOPIFY_EM_CACHE, $XDG_CACHE_HOME/shopify-engineering-master or ~/.cache/...),
// where missing packages are installed on first use.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

export function cacheDir() {
  const base = process.env.SHOPIFY_EM_CACHE
    || (process.env.XDG_CACHE_HOME ? join(process.env.XDG_CACHE_HOME, 'shopify-engineering-master') : join(homedir(), '.cache', 'shopify-engineering-master'));
  mkdirSync(base, { recursive: true });
  if (!existsSync(join(base, 'package.json'))) writeFileSync(join(base, 'package.json'), '{"name":"sem-cache","private":true}\n');
  return base;
}

function globalRoot() {
  try { return execFileSync('npm', ['root', '-g'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return null; }
}

function tryResolve(name, fromDir) {
  try { return createRequire(join(fromDir, 'noop.js')).resolve(name); } catch { return null; }
}

/** Returns the resolved entry path of `name`, installing `spec` into the cache when needed. */
export function resolvePackage(name, spec = name, { log = console.error } = {}) {
  const candidates = [process.cwd(), here, join(here, '..'), globalRoot() && dirname(globalRoot()), globalRoot()].filter(Boolean);
  for (const dir of candidates) {
    const hit = tryResolve(name, dir) || tryResolve(name, join(dir, 'node_modules'));
    if (hit) return hit;
  }
  const cache = cacheDir();
  let hit = tryResolve(name, cache);
  if (hit) return hit;
  log(`[deps] installing ${spec} into ${cache} (first run only)...`);
  execFileSync('npm', ['install', '--no-audit', '--no-fund', '--silent', spec], { cwd: cache, stdio: ['ignore', 'ignore', 'inherit'] });
  hit = tryResolve(name, cache);
  if (!hit) throw new Error(`Could not install ${spec}. Install it yourself (npm i -D ${spec}) and re-run.`);
  return hit;
}

export async function importPackage(name, spec = name, opts) {
  const path = resolvePackage(name, spec, opts);
  const mod = await import(pathToFileURL(path).href);
  return mod.default && typeof mod.default === 'object' ? { ...mod.default, ...mod } : mod;
}

/** Launches a Playwright browser, installing the browser binary if it is missing. */
export async function launchBrowser(engine = 'chromium', { log = console.error } = {}) {
  const pw = await importPackage('playwright', 'playwright@^1');
  const type = pw[engine];
  if (!type) throw new Error(`Unknown engine ${engine}`);
  try {
    return { pw, browser: await type.launch() };
  } catch (e) {
    if (!/Executable doesn't exist|browserType.launch/.test(String(e.message))) throw e;
    log(`[deps] installing the Playwright ${engine} browser (first run only)...`);
    const cli = join(dirname(resolvePackage('playwright', 'playwright@^1')), 'cli.js');
    execFileSync(process.execPath, [cli, 'install', engine], { stdio: ['ignore', 'ignore', 'inherit'] });
    return { pw, browser: await type.launch() };
  }
}
