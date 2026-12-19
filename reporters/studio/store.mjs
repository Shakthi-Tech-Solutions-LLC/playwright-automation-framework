import { Buffer } from 'node:buffer';
import { createHash, randomUUID } from 'node:crypto';
import {
  existsSync,
  readFileSync,
  writeFileSync,
  renameSync,
  unlinkSync,
  readdirSync,
  lstatSync,
  mkdirSync,
  statSync,
} from 'node:fs';
import { join, sep, basename } from 'node:path';
import { platform } from 'node:process';
import { PNG } from 'pngjs';
import { collect } from '../comparison/build.mjs';

const digest = (value) => createHash('sha256').update(value).digest('hex');
const bytes = (url) => Buffer.from(url.split(',')[1], 'base64');
const ledger = '.visual-review/history.json';
const sources = [
  ['visual-results', 'tests/visual/baselines'],
  ['sauce-results/visual', 'examples/saucedemo/baselines/' + platform],
  ['sauce-results/experiments', null],
];
function ensure(condition, message = 'Invalid review request') {
  if (!condition) throw new Error(message);
}
// All paths are relative to the repository. Never accept a path from a browser request.
function safe(file) {
  let path = '.';
  for (const part of file.split(/[\\/]/)) {
    ensure(part && part !== '.' && part !== '..');
    path = join(path, part);
    try {
      ensure(!lstatSync(path).isSymbolicLink(), 'Symlink paths are not editable');
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  return path;
}
function read(file) {
  const path = safe(file);
  return existsSync(path) ? readFileSync(path) : null;
}
function replace(file, data) {
  const path = safe(file);
  if (!data) {
    if (existsSync(path)) unlinkSync(path);
    return;
  }
  const temp = path + '.' + randomUUID() + '.tmp';
  writeFileSync(temp, data, { flag: 'wx', mode: 0o600 });
  renameSync(temp, path);
}
function files(dir) {
  if (!existsSync(safe(dir))) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return files(path);
    return entry.isFile() && entry.name.endsWith('.png') ? [path] : [];
  });
}
function size(data) {
  ensure(
    data.length >= 24 && data.subarray(0, 8).toString('hex') === '89504e470d0a1a0a',
    'Invalid PNG',
  );
  const width = data.readUInt32BE(16),
    height = data.readUInt32BE(20);
  ensure(width > 0 && height > 0 && width * height <= 32000000, 'Image too large or invalid');
  return { width, height };
}
function snapshot(path) {
  const image = read(path),
    rules = read(path + '.regions.json');
  return { image: digest(image), rules: rules?.toString() ?? null };
}
const same = (a, b) => a.image === b.image && a.rules === b.rules;
function history() {
  return JSON.parse(read(ledger)?.toString() ?? '[]');
}

export async function review() {
  const events = history();
  const targets = new Map(),
    items = [];
  for (const [root, base] of sources) {
    const paths = base ? files(base) : [];
    for (const p of paths) targets.set(p, snapshot(p));
    for (const item of await collect(safe(root))) {
      const matches = paths.filter(
        (p) => basename(p) === item.name && p.split(sep).includes(item.browser),
      );
      const path = matches.length === 1 ? matches[0] : null;
      const current = targets.get(path);
      const expected = bytes(item.images[0]),
        actual = bytes(item.images[1]);
      const stamp = statSync(join(root, item.test, item.name.slice(0, -4) + '-actual.png')).mtimeMs;
      const id = digest(
        JSON.stringify([root, item.test, item.name, stamp, digest(expected), digest(actual)]),
      );
      const last = events.findLast((e) => e.id === id && e.action !== 'comment');
      let reason = '';
      if (!base) reason = 'Intentional experiment · read only';
      else if (!path) reason = 'No unique browser baseline';
      else if (current.image !== digest(expected))
        reason =
          last?.action === 'approve' && current.image === digest(actual)
            ? 'Approved · rerun to verify'
            : 'Baseline changed since capture';
      else if (last?.action === 'regions') reason = 'Run again to apply saved regions';
      const rules = current?.rules ? JSON.parse(current.rules) : null;
      const dimensions = size(expected);
      const other = size(actual);
      const aligned = dimensions.width === other.width && dimensions.height === other.height;
      if (!aligned && rules) reason = 'Remove outdated regions before approving a resize';
      items.push({
        ...item,
        id,
        path,
        reason,
        aligned,
        dimensions,
        regions: rules?.regions ?? [],
        state: last?.action ?? 'pending',
      });
    }
  }
  const undo = [];
  for (const [path, current] of targets) {
    const last = events.findLast((e) => e.path === path && e.after);
    if (last && same(current, last.after)) {
      for (const e of events)
        if (e.path === path && e.before && !same(e.before, current)) undo.push(e.key);
    }
  }
  const revision = digest(JSON.stringify([events, Array.from(targets), items.map((i) => i.id)]));
  return { items, targets, events, undo, revision };
}

function regionData(item, regions) {
  ensure(item.aligned && Array.isArray(regions) && regions.length <= 100);
  if (!regions.length) return null;
  const clean = regions.map(({ x, y, width, height }) => {
    ensure(
      [x, y, width, height].every(Number.isSafeInteger) &&
        x >= 0 &&
        y >= 0 &&
        width > 0 &&
        height > 0 &&
        x + width <= item.dimensions.width &&
        y + height <= item.dimensions.height,
      'Rectangle outside screenshot',
    );
    return { x, y, width, height };
  });
  return JSON.stringify({ ...item.dimensions, regions: clean }, null, 2) + '\n';
}

export function commitReview(state, request) {
  const { action, ids, comment = '', revision } = request;
  ensure(
    revision === state.revision && JSON.stringify(history()) === JSON.stringify(state.events),
    'Stale review. Reload the page.',
  );
  ensure(['approve', 'reject', 'comment', 'regions', 'rollback'].includes(action));
  ensure(
    typeof comment === 'string' &&
      comment.length <= 1500 &&
      (action !== 'comment' || comment.trim()),
  );
  ensure(
    Array.isArray(ids) && ids.length > 0 && ids.length <= 100 && new Set(ids).size === ids.length,
  );
  ensure(ids.length === 1 || action === 'approve' || action === 'reject');
  const plans = ids.map((id) => {
    const event = {
      key: randomUUID(),
      at: new Date().toISOString(),
      action,
      comment: comment.trim(),
      id,
    };
    let path, after, image;
    if (action === 'rollback') {
      ensure(state.undo.includes(id), 'Version no longer current');
      const previous = state.events.find((e) => e.key === id);
      path = previous.path;
      event.id = previous.id;
      event.restores = id;
      after = previous.before;
      image = read('.visual-review/' + after.image + '.png');
      ensure(image && digest(image) === after.image, 'History snapshot unavailable');
    } else {
      const item = state.items.find((entry) => entry.id === id);
      ensure(item && !item.reason, 'Read-only or stale result');
      path = item.path;
      if (action === 'approve') {
        image = bytes(item.images[1]);
        size(image);
        PNG.sync.read(image);
        after = { ...state.targets.get(path), image: digest(image) };
      }
      if (action === 'regions')
        after = { ...state.targets.get(path), rules: regionData(item, request.regions) };
    }
    const before = snapshot(path);
    ensure(same(before, state.targets.get(path)), 'Baseline changed during review');
    event.path = path;
    if (after) {
      event.before = before;
      event.after = after;
    }
    return { event, path, before, after, image, original: read(path) };
  });
  ensure(
    new Set(plans.map((p) => p.path)).size === plans.length,
    'Select only one result per baseline',
  );
  mkdirSync(safe('.visual-review'), { recursive: true, mode: 0o700 });
  const applied = [];
  try {
    for (const plan of plans) {
      const { path, before, after, image, original } = plan;
      if (!after) continue;
      replace('.visual-review/' + before.image + '.png', original);
      applied.push(plan);
      if (before.image !== after.image) replace(path, image);
      if (before.rules !== after.rules) replace(path + '.regions.json', after.rules);
    }
    replace(ledger, JSON.stringify([...state.events, ...plans.map((p) => p.event)], null, 2));
  } catch (error) {
    for (const { path, original, before } of applied.reverse()) {
      replace(path, original);
      replace(path + '.regions.json', before.rules);
    }
    throw error;
  }
}
