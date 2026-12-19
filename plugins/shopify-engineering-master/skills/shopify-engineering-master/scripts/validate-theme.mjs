#!/usr/bin/env node
// Runs Shopify's Theme Check (@shopify/theme-check-node, MIT) on a theme or a theme app extension.
//
// Usage:
//   node validate-theme.mjs <theme-dir> [--json] [--fail-level error|warning|info]
//                           [--files a.liquid,b.json] [--config <path>] [--app-extension]
//
// The package is taken from the theme's own node_modules if present, otherwise installed once into
// a cache folder ($SHOPIFY_EM_CACHE, $XDG_CACHE_HOME/shopify-engineering-master or ~/.cache/...).
// Exit code: 0 when no offense at or above --fail-level, 1 otherwise, 2 on usage or setup errors.

import { existsSync, mkdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const PKG = '@shopify/theme-check-node';
const PKG_RANGE = '^4';
const SEVERITY = { error: 0, warning: 1, info: 2 };
const SEVERITY_NAME = ['error', 'warning', 'info'];

function usage(message) {
  if (message) console.error(`Error: ${message}\n`);
  console.error(
    'Usage: node validate-theme.mjs <theme-dir> [--json] [--fail-level error|warning|info] [--files a,b] [--config path] [--app-extension]',
  );
  process.exit(2);
}

function parseArgs(argv) {
  const opts = { json: false, failLevel: 'error', files: null, config: undefined, appExtension: false, dir: null };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json') opts.json = true;
    else if (arg === '--app-extension') opts.appExtension = true;
    else if (arg === '--fail-level') opts.failLevel = argv[++i];
    else if (arg === '--files') opts.files = (argv[++i] || '').split(',').map((f) => f.trim()).filter(Boolean);
    else if (arg === '--config') opts.config = argv[++i];
    else if (arg === '-h' || arg === '--help') usage();
    else if (arg.startsWith('-')) usage(`unknown option ${arg}`);
    else if (!opts.dir) opts.dir = arg;
    else usage(`unexpected argument ${arg}`);
  }
  if (!opts.dir) usage('missing <theme-dir>');
  if (!(opts.failLevel in SEVERITY)) usage(`--fail-level must be error, warning or info`);
  return opts;
}

function cacheDir() {
  if (process.env.SHOPIFY_EM_CACHE) return process.env.SHOPIFY_EM_CACHE;
  const base = process.env.XDG_CACHE_HOME || join(homedir(), '.cache');
  return join(base, 'shopify-engineering-master');
}

async function loadThemeCheck(themeDir) {
  // 1. The project's own dependency, if it has one.
  try {
    const req = createRequire(join(themeDir, 'package.json'));
    return await import(pathToFileURL(req.resolve(PKG)).href);
  } catch {}
  // 2. A copy next to this script (for example a global install).
  try {
    const req = createRequire(fileURLToPath(import.meta.url));
    return await import(pathToFileURL(req.resolve(PKG)).href);
  } catch {}
  // 3. The cache folder, installing on first use.
  const dir = cacheDir();
  const req = createRequire(join(dir, 'package.json'));
  try {
    return await import(pathToFileURL(req.resolve(PKG)).href);
  } catch {}
  mkdirSync(dir, { recursive: true });
  console.error(`Installing ${PKG}@${PKG_RANGE} into ${dir} (first run only)...`);
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  try {
    execFileSync(npm, ['install', '--prefix', dir, '--no-audit', '--no-fund', '--loglevel=error', `${PKG}@${PKG_RANGE}`], {
      stdio: ['ignore', 'inherit', 'inherit'],
      shell: process.platform === 'win32',
    });
  } catch (error) {
    console.error(`Could not install ${PKG}. Install it yourself (npm i -D ${PKG}) or run "shopify theme check".`);
    process.exit(2);
  }
  return await import(pathToFileURL(req.resolve(PKG)).href);
}

const opts = parseArgs(process.argv.slice(2));
const root = resolve(opts.dir);
if (!existsSync(root) || !statSync(root).isDirectory()) usage(`${opts.dir} is not a directory`);

const isExtension = opts.appExtension || existsSync(join(root, 'shopify.extension.toml'));
let configPath = opts.config;
if (!configPath && isExtension && !existsSync(join(root, '.theme-check.yml'))) {
  configPath = 'theme-check:theme-app-extension';
}

const themeCheck = await loadThemeCheck(root);
const silentLog = () => {};
const run = await themeCheck.themeCheckRun(root, configPath, silentLog);

const wanted = opts.files ? new Set(opts.files.map((f) => f.replace(/\\/g, '/'))) : null;
const offenses = run.offenses
  .map((o) => {
    const file = relative(root, fileURLToPath(o.uri)).replace(/\\/g, '/');
    return {
      file,
      line: Math.max(1, o.start?.line ?? 1),
      column: (o.start?.character ?? 0) + 1,
      severity: SEVERITY_NAME[o.severity] ?? String(o.severity),
      check: o.check,
      message: o.message,
    };
  })
  .filter((o) => !wanted || wanted.has(o.file))
  .sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.column - b.column);

const failing = offenses.filter((o) => SEVERITY[o.severity] <= SEVERITY[opts.failLevel]);
const counts = { error: 0, warning: 0, info: 0 };
for (const o of offenses) counts[o.severity] = (counts[o.severity] || 0) + 1;

if (opts.json) {
  console.log(JSON.stringify({ root, appExtension: isExtension, counts, failLevel: opts.failLevel, passed: failing.length === 0, offenses }, null, 2));
} else {
  for (const o of offenses) {
    console.log(`${o.file}:${o.line}:${o.column}  ${o.severity.padEnd(7)} [${o.check}] ${o.message}`);
  }
  const summary = `${counts.error} error(s), ${counts.warning} warning(s), ${counts.info} info`;
  console.log(offenses.length ? `\n${summary}` : `No offenses. ${summary}`);
  console.log(failing.length ? `FAILED at --fail-level ${opts.failLevel}` : `PASSED at --fail-level ${opts.failLevel}`);
}
process.exit(failing.length ? 1 : 0);
