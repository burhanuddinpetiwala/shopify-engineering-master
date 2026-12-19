#!/usr/bin/env node
// Checks Shopify theme JSON templates and section groups against the theme's own section and block schemas.
// Catches the mistakes that make template saves and uploads fail (often silently):
//   unknown section/block types, children a parent doesn't allow, block_order and static block errors,
//   invalid or duplicate IDs, the 25-section / 50-block limits, nesting depth, enabled_on/disabled_on,
//   range values off min/max/step, select/radio values not in options, wrong value types,
//   blank values for resource settings, and malformed files (comment header, trailing content).
//
// Usage:
//   node check-theme-json.mjs <theme-dir> [file ...] [--json] [--strict]
//     file     paths relative to the theme dir (default: templates/**/*.json and section groups in sections/*.json)
//     --strict treat warnings as failures
// Exit code: 0 = no errors (and no warnings with --strict), 1 = problems found, 2 = usage error.
// No dependencies; Node.js 18+.

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';

const MAX_SECTIONS = 25;
const MAX_BLOCKS = 50;
const MAX_BLOCK_DEPTH = 8; // theme blocks below the section
const ID_RE = /^[A-Za-z0-9_-]+$/;
// Resource-style settings where an explicit blank value ("") has caused uploads to be rejected.
// Blank text, richtext and url values are normal (Shopify's own themes save them) and are not flagged.
const RESOURCE_TYPES = new Set([
  'article', 'blog', 'collection', 'page', 'product', 'image_picker', 'video', 'metaobject',
  'link_list', 'color_scheme', 'font_picker',
]);
const LIST_TYPES = new Set(['article_list', 'collection_list', 'product_list', 'metaobject_list']);

// ---------- args ----------
const argv = process.argv.slice(2);
const flags = new Set(argv.filter((a) => a.startsWith('--')));
const positional = argv.filter((a) => !a.startsWith('--'));
if (!positional.length || flags.has('--help')) {
  console.error('Usage: node check-theme-json.mjs <theme-dir> [file ...] [--json] [--strict]');
  process.exit(2);
}
for (const f of flags) if (!['--json', '--strict', '--help'].includes(f)) {
  console.error(`Unknown option ${f}`);
  process.exit(2);
}
const root = resolve(positional[0]);
if (!existsSync(root) || !statSync(root).isDirectory()) {
  console.error(`${positional[0]} is not a directory`);
  process.exit(2);
}

const problems = [];
function report(severity, file, path, message) {
  problems.push({ severity, file, path, message });
}

// ---------- helpers ----------
function stripComment(text) {
  return text.replace(/^\uFEFF?\s*\/\*[\s\S]*?\*\/\s*/, '');
}

function parseJsonFile(rel) {
  const text = readFileSync(join(root, rel), 'utf8');
  const body = stripComment(text);
  try {
    return JSON.parse(body);
  } catch (error) {
    report('error', rel, '', `Invalid JSON: ${error.message}. If the file was replaced wholesale, check for a second JSON object after the closing brace.`);
    return null;
  }
}

const SCHEMA_RE = /\{%-?\s*schema\s*-?%\}([\s\S]*?)\{%-?\s*endschema\s*-?%\}/;
const schemaCache = new Map();
function loadSchema(kind, type) {
  const key = `${kind}/${type}`;
  if (schemaCache.has(key)) return schemaCache.get(key);
  const file = join(root, kind, `${type}.liquid`);
  let result = null;
  if (existsSync(file)) {
    const match = readFileSync(file, 'utf8').match(SCHEMA_RE);
    if (!match) result = { schema: {}, file: `${kind}/${type}.liquid`, noSchema: true };
    else {
      try {
        result = { schema: JSON.parse(match[1]), file: `${kind}/${type}.liquid` };
      } catch (error) {
        result = { schema: {}, file: `${kind}/${type}.liquid`, invalid: error.message };
      }
    }
  }
  schemaCache.set(key, result);
  return result;
}

function listFiles(dir, predicate, recursive = false) {
  const abs = join(root, dir);
  if (!existsSync(abs)) return [];
  const out = [];
  for (const entry of readdirSync(abs, { withFileTypes: true })) {
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory() && recursive) out.push(...listFiles(rel, predicate, true));
    else if (entry.isFile() && predicate(entry.name)) out.push(rel);
  }
  return out;
}

function isBlank(value) {
  return value === '' || value === null || (Array.isArray(value) && value.length === 0);
}

function isLiquidExpression(value) {
  return typeof value === 'string' && /\{\{[\s\S]*\}\}/.test(value);
}

// ---------- setting validation ----------
function checkSettings(file, path, values, settingDefs, ownerLabel) {
  if (values === undefined) return;
  if (values === null || typeof values !== 'object' || Array.isArray(values)) {
    report('error', file, path, `"settings" must be an object.`);
    return;
  }
  const defs = new Map();
  for (const def of settingDefs || []) if (def && def.id) defs.set(def.id, def);

  for (const [id, value] of Object.entries(values)) {
    const p = `${path}.${id}`;
    const def = defs.get(id);
    if (!def) {
      report('warning', file, p, `Setting "${id}" is not defined in ${ownerLabel}. Shopify may reject or drop it.`);
      continue;
    }
    if (isLiquidExpression(value)) continue; // dynamic source such as {{ product.metafields.x.y.value }}
    const type = def.type;

    if (isBlank(value) && (RESOURCE_TYPES.has(type) || LIST_TYPES.has(type))) {
      report('warning', file, p, `Blank value for ${type} setting "${id}". Omit the key instead of saving an empty value; blank resource values can make uploads fail.`);
      continue;
    }

    switch (type) {
      case 'range': {
        if (typeof value !== 'number') {
          report('error', file, p, `range "${id}" needs a number, got ${JSON.stringify(value)}.`);
          break;
        }
        const min = Number(def.min);
        const max = Number(def.max);
        const step = def.step === undefined ? 1 : Number(def.step);
        if (value < min || value > max) report('error', file, p, `range "${id}" value ${value} is outside ${min}..${max}.`);
        const n = (value - min) / step;
        if (Math.abs(n - Math.round(n)) > 1e-9) {
          const lower = min + Math.floor(n) * step;
          report('error', file, p, `range "${id}" value ${value} is not on the step (min ${min}, step ${step}). Nearest valid: ${+lower.toFixed(6)} or ${+(lower + step).toFixed(6)}.`);
        }
        break;
      }
      case 'number':
        if (typeof value !== 'number') report('error', file, p, `number "${id}" needs a number, got ${JSON.stringify(value)}.`);
        break;
      case 'checkbox':
        if (typeof value !== 'boolean') report('error', file, p, `checkbox "${id}" needs true or false, got ${JSON.stringify(value)}.`);
        break;
      case 'select':
      case 'radio': {
        const options = (def.options || []).map((o) => o.value);
        if (!options.some((o) => String(o) === String(value))) {
          report('error', file, p, `${type} "${id}" value ${JSON.stringify(value)} is not one of: ${options.map((o) => JSON.stringify(o)).join(', ')}.`);
        }
        break;
      }
      case 'text_alignment':
        if (!['left', 'center', 'right'].includes(value)) report('error', file, p, `text_alignment "${id}" must be left, center or right.`);
        break;
      case 'image_picker':
      case 'video':
        if (typeof value !== 'string') report('error', file, p, `${type} "${id}" needs a string reference.`);
        else if (type === 'image_picker' && !value.startsWith('shopify://shop_images/')) {
          report('warning', file, p, `image_picker "${id}" should reference a file as shopify://shop_images/<file-name>, not ${value.slice(0, 60)}.`);
        }
        break;
      case 'product_list':
      case 'collection_list':
      case 'article_list':
      case 'metaobject_list':
        if (!Array.isArray(value)) report('error', file, p, `${type} "${id}" needs an array of handles.`);
        else if (def.limit && value.length > def.limit) report('error', file, p, `${type} "${id}" has ${value.length} items; limit is ${def.limit}.`);
        break;
      default:
        if (['text', 'textarea', 'richtext', 'inline_richtext', 'html', 'liquid', 'url', 'color', 'color_background',
          'product', 'collection', 'page', 'blog', 'article', 'link_list', 'font_picker', 'color_scheme', 'video_url', 'metaobject'].includes(type)
          && typeof value !== 'string') {
          report('error', file, p, `${type} "${id}" needs a string, got ${JSON.stringify(value)}.`);
        }
        if (type === 'richtext' && typeof value === 'string' && /\sstyle\s*=/.test(value)) {
          report('warning', file, p, `richtext "${id}" contains a style attribute, which Shopify strips. Use schema settings instead.`);
        }
    }
  }
}

// ---------- block validation ----------
function describeAllowed(blocksDecl) {
  const decl = Array.isArray(blocksDecl) ? blocksDecl : [];
  const local = new Map();
  const explicit = new Set();
  let theme = false;
  let app = false;
  for (const entry of decl) {
    if (!entry || !entry.type) continue;
    if (entry.type === '@theme') theme = true;
    else if (entry.type === '@app') app = true;
    else if (entry.name || entry.settings) local.set(entry.type, entry); // section-local definition
    else explicit.add(entry.type); // reference to a theme block file
  }
  return { local, explicit, theme, app, declared: decl.length > 0 };
}

function checkBlocks(file, path, container, parentSchema, parentLabel, depth, usesLocal) {
  const blocks = container.blocks;
  const order = container.block_order;
  if (blocks === undefined && order === undefined) return;
  if (blocks !== undefined && (blocks === null || typeof blocks !== 'object' || Array.isArray(blocks))) {
    report('error', file, `${path}.blocks`, `"blocks" must be an object keyed by block ID.`);
    return;
  }
  const entries = Object.entries(blocks || {});
  const allowed = describeAllowed(parentSchema?.blocks);
  const orderList = Array.isArray(order) ? order : [];
  if (order !== undefined && !Array.isArray(order)) report('error', file, `${path}.block_order`, `"block_order" must be an array.`);

  const seen = new Set();
  for (const id of orderList) {
    if (seen.has(id)) report('error', file, `${path}.block_order`, `Duplicate ID "${id}" in block_order.`);
    seen.add(id);
    if (!blocks || !(id in blocks)) report('error', file, `${path}.block_order`, `block_order lists "${id}" but no such block exists.`);
    else if (blocks[id]?.static === true) report('error', file, `${path}.block_order`, `Static block "${id}" must not appear in block_order.`);
  }

  const dynamicCount = entries.filter(([, b]) => b && b.static !== true).length;
  const limit = Math.min(MAX_BLOCKS, Number(parentSchema?.max_blocks) || MAX_BLOCKS);
  if (dynamicCount > limit) report('error', file, `${path}.blocks`, `${dynamicCount} blocks; the limit here is ${limit}.`);

  if (depth > MAX_BLOCK_DEPTH) report('error', file, path, `Blocks are nested ${depth} levels deep; theme blocks allow at most ${MAX_BLOCK_DEPTH}.`);

  for (const [id, block] of entries) {
    const p = `${path}.blocks.${id}`;
    if (!ID_RE.test(id)) report('error', file, p, `Block ID "${id}" has invalid characters; use letters, numbers, - and _.`);
    if (id.startsWith('_')) report('warning', file, p, `Block instance ID "${id}" starts with "_". Only block types may be private; give the instance a normal ID.`);
    if (!block || typeof block !== 'object') {
      report('error', file, p, `Block must be an object.`);
      continue;
    }
    const type = block.type;
    if (!type) {
      report('error', file, p, `Block has no "type".`);
      continue;
    }
    if (block.static !== true && order !== undefined && !orderList.includes(id)) {
      report('warning', file, p, `Block "${id}" is not in block_order, so it won't render.`);
    }

    // App blocks
    if (type.startsWith('shopify://apps/')) {
      if (!allowed.app && allowed.declared) report('error', file, p, `App block "${id}" is placed in ${parentLabel}, which does not accept "@app".`);
      continue;
    }

    // Section-local block
    if (usesLocal || allowed.local.size) {
      const def = allowed.local.get(type);
      if (def) {
        checkSettings(file, `${p}.settings`, block.settings, def.settings, `local block "${type}" of ${parentLabel}`);
        if (block.blocks && Object.keys(block.blocks).length) report('error', file, p, `Section-local blocks can't contain nested blocks.`);
        continue;
      }
      if (!allowed.theme && !allowed.explicit.has(type)) {
        report('error', file, p, `Block type "${type}" is not defined by ${parentLabel}. Allowed: ${[...allowed.local.keys(), ...allowed.explicit].join(', ') || 'none'}.`);
        continue;
      }
    }

    // Theme block
    const loaded = loadSchema('blocks', type);
    if (!loaded) {
      report('error', file, p, `Block type "${type}" has no file blocks/${type}.liquid.`);
      continue;
    }
    if (loaded.invalid) report('error', loaded.file, '{% schema %}', `Invalid schema JSON: ${loaded.invalid}`);

    if (block.static !== true) {
      if (allowed.declared) {
        const ok = allowed.explicit.has(type) || (allowed.theme && !type.startsWith('_'));
        if (!ok) {
          const why = type.startsWith('_') && allowed.theme
            ? `private block "${type}" (leading underscore) is not covered by "@theme"; list it explicitly in ${parentLabel}'s schema or render it statically`
            : `${parentLabel} does not allow block type "${type}"`;
          report('error', file, p, `Not allowed: ${why}.`);
        }
      } else {
        report('error', file, p, `${parentLabel} does not accept child blocks (no "blocks" in its schema).`);
      }
    }
    checkSettings(file, `${p}.settings`, block.settings, loaded.schema.settings, `blocks/${type}.liquid`);
    checkBlocks(file, p, block, loaded.schema, `blocks/${type}.liquid`, depth + 1, false);
  }
}

// ---------- template / group validation ----------
function pageTypeOf(rel) {
  const name = rel.replace(/^templates\//, '').replace(/\.json$/, '');
  if (name.startsWith('customers/')) return name.split('.')[0];
  if (name.startsWith('metaobject/')) return 'metaobject';
  return name.split('.')[0];
}

function checkPlacement(file, path, schema, sectionLabel, context) {
  const on = schema.enabled_on;
  const off = schema.disabled_on;
  if (on && off) report('error', sectionLabel, '{% schema %}', `Use only one of enabled_on or disabled_on.`);
  const has = (list, value) => Array.isArray(list) && (list.includes('*') || list.includes(value));
  if (context.kind === 'template') {
    if (on && on.templates && !has(on.templates, context.pageType)) {
      report('error', file, path, `${sectionLabel} is only enabled on templates ${JSON.stringify(on.templates)}, not "${context.pageType}".`);
    }
    if (on && !on.templates && on.groups) {
      report('error', file, path, `${sectionLabel} is only enabled in section groups ${JSON.stringify(on.groups)}, not in templates.`);
    }
    if (off && has(off.templates, context.pageType)) report('error', file, path, `${sectionLabel} is disabled on "${context.pageType}" templates.`);
  } else {
    const groupType = context.groupType;
    if (on && on.groups && !has(on.groups, groupType)) {
      report('error', file, path, `${sectionLabel} is only enabled in groups ${JSON.stringify(on.groups)}, not "${groupType}".`);
    }
    if (on && !on.groups && on.templates) {
      report('warning', file, path, `${sectionLabel} declares enabled_on templates only; check it is allowed in the "${groupType}" group.`);
    }
    if (off && has(off.groups, groupType)) report('error', file, path, `${sectionLabel} is disabled in "${groupType}" groups.`);
  }
}

function checkContainerFile(rel, data, context) {
  const allowedTop = context.kind === 'template'
    ? new Set(['layout', 'wrapper', 'sections', 'order', 'name'])
    : new Set(['type', 'name', 'sections', 'order']);
  for (const key of Object.keys(data)) {
    if (!allowedTop.has(key)) report('warning', rel, key, `Unexpected top-level key "${key}".`);
  }
  if (context.kind === 'group') {
    if (!data.type) report('error', rel, 'type', `Section group needs "type" (header, footer, aside or custom.<name>).`);
    if (!data.name) report('error', rel, 'name', `Section group needs "name".`);
    else if (String(data.name).length > 50) report('error', rel, 'name', `Section group name is longer than 50 characters.`);
  }
  const sections = data.sections;
  if (!sections || typeof sections !== 'object' || Array.isArray(sections)) {
    report('error', rel, 'sections', `"sections" must be an object keyed by section ID.`);
    return;
  }
  if (!Array.isArray(data.order)) {
    report('error', rel, 'order', `"order" must be an array of section IDs.`);
  }
  const order = Array.isArray(data.order) ? data.order : [];
  const ids = Object.keys(sections);
  if (ids.length > MAX_SECTIONS) report('error', rel, 'sections', `${ids.length} sections; the limit is ${MAX_SECTIONS}.`);
  const seen = new Set();
  for (const id of order) {
    if (seen.has(id)) report('error', rel, 'order', `Duplicate section ID "${id}" in order.`);
    seen.add(id);
    if (!(id in sections)) report('error', rel, 'order', `order lists "${id}" but no such section exists.`);
  }
  for (const id of ids) {
    const p = `sections.${id}`;
    const section = sections[id];
    if (!ID_RE.test(id)) report('error', rel, p, `Section ID "${id}" has invalid characters; use letters, numbers, - and _.`);
    if (!order.includes(id)) report('warning', rel, p, `Section "${id}" is not in order, so it won't render.`);
    if (!section || typeof section !== 'object') {
      report('error', rel, p, `Section must be an object.`);
      continue;
    }
    const type = section.type;
    if (!type) {
      report('error', rel, p, `Section has no "type".`);
      continue;
    }
    if (type.startsWith('shopify://apps/')) continue; // app section from an extension
    const loaded = loadSchema('sections', type);
    if (!loaded) {
      report('error', rel, p, `Section type "${type}" has no file sections/${type}.liquid.`);
      continue;
    }
    if (loaded.invalid) report('error', loaded.file, '{% schema %}', `Invalid schema JSON: ${loaded.invalid}`);
    const schema = loaded.schema;
    checkPlacement(rel, p, schema, loaded.file, context);
    checkSettings(rel, `${p}.settings`, section.settings, schema.settings, loaded.file);
    const allowed = describeAllowed(schema.blocks);
    if (allowed.local.size && allowed.theme) {
      report('error', loaded.file, '{% schema %}', `Section mixes "@theme" with locally defined blocks; a section can use one or the other.`);
    }
    checkBlocks(rel, p, section, schema, loaded.file, 1, allowed.local.size > 0);
    if (section.disabled !== undefined && typeof section.disabled !== 'boolean') {
      report('error', rel, `${p}.disabled`, `"disabled" must be true or false.`);
    }
  }
}

// ---------- settings_data ----------
function checkSettingsData(rel) {
  const data = parseJsonFile(rel);
  if (!data) return;
  if (!('current' in data)) report('error', rel, 'current', `settings_data.json needs a "current" key.`);
  const schemaFile = 'config/settings_schema.json';
  if (!existsSync(join(root, schemaFile))) return;
  let schema;
  try {
    schema = JSON.parse(stripComment(readFileSync(join(root, schemaFile), 'utf8')));
  } catch (error) {
    report('error', schemaFile, '', `Invalid JSON: ${error.message}`);
    return;
  }
  const defs = [];
  for (const group of Array.isArray(schema) ? schema : []) for (const s of group.settings || []) defs.push(s);
  const current = typeof data.current === 'string' ? data.presets?.[data.current] : data.current;
  if (!current || typeof current !== 'object') return;
  const { sections, content_for_index, blocks, color_schemes, ...values } = current;
  checkSettings(rel, 'current', values, defs, schemaFile);
}

// ---------- main ----------
let files = positional.slice(1).map((f) => relative(root, resolve(root, f)).replace(/\\/g, '/'));
if (!files.length) {
  files = [
    ...listFiles('templates', (n) => n.endsWith('.json'), true),
    ...listFiles('sections', (n) => n.endsWith('.json')),
  ];
}
if (!files.length) {
  console.error(`No JSON templates or section groups found under ${root}. Is this a theme directory?`);
  process.exit(2);
}

for (const rel of files) {
  if (!existsSync(join(root, rel))) {
    report('error', rel, '', 'File not found.');
    continue;
  }
  if (rel === 'config/settings_data.json') {
    checkSettingsData(rel);
    continue;
  }
  const data = parseJsonFile(rel);
  if (!data) continue;
  if (rel.startsWith('sections/')) checkContainerFile(rel, data, { kind: 'group', groupType: data.type });
  else checkContainerFile(rel, data, { kind: 'template', pageType: pageTypeOf(rel) });
}

const errors = problems.filter((p) => p.severity === 'error');
const warnings = problems.filter((p) => p.severity === 'warning');
const failed = errors.length > 0 || (flags.has('--strict') && warnings.length > 0);

if (flags.has('--json')) {
  console.log(JSON.stringify({ root, files, errors: errors.length, warnings: warnings.length, passed: !failed, problems }, null, 2));
} else {
  for (const p of problems) {
    console.log(`${p.severity === 'error' ? 'ERROR  ' : 'warning'} ${p.file}${p.path ? ` > ${p.path}` : ''}: ${p.message}`);
  }
  console.log(`\nChecked ${files.length} file(s): ${errors.length} error(s), ${warnings.length} warning(s). ${failed ? 'FAILED' : 'PASSED'}`);
}
process.exit(failed ? 1 : 0);
