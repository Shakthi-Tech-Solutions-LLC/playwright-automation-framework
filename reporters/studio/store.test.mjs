import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { PNG } from 'pngjs';
import { review, commitReview } from './store.mjs';

function fixture(t) {
  const cwd = process.cwd(),
    root = mkdtempSync(join(tmpdir(), 'review-'));
  process.chdir(root);
  t.after(() => {
    process.chdir(cwd);
    rmSync(root, { recursive: true, force: true });
  });
  const image = new PNG({ width: 8, height: 8 });
  image.data.fill(255);
  const expected = PNG.sync.write(image);
  image.data[0] = 0;
  const actual = PNG.sync.write(image);
  const dir = 'visual-results/example-chromium',
    base = 'tests/visual/baselines/chromium';
  mkdirSync(base, { recursive: true });
  mkdirSync(dir, { recursive: true });
  for (const name of ['one', 'two']) {
    writeFileSync(join(base, name + '.png'), expected);
    for (const kind of ['actual', 'diff', 'expected'])
      writeFileSync(join(dir, name + '-' + kind + '.png'), kind === 'expected' ? expected : actual);
  }
  return { expected, actual, base };
}
test('comments and bulk rejection preserve PNGs, approvals can be restored after cleanup', async (t) => {
  const { expected, actual } = fixture(t);
  let state = await review();
  const ids = state.items.map((i) => i.id);
  const path = state.items[0].path;
  commitReview(state, {
    action: 'comment',
    revision: state.revision,
    ids: [ids[0]],
    comment: 'inspect',
  });
  assert.throws(
    () => commitReview(state, { action: 'approve', revision: state.revision, ids }),
    /Stale/,
  );
  state = await review();
  assert.equal(state.events[0].comment, 'inspect');
  commitReview(state, { action: 'reject', revision: state.revision, ids });
  state = await review();
  assert.ok(state.items.every((i) => i.state === 'reject'));
  assert.deepEqual(readFileSync(path), expected);
  commitReview(state, { action: 'approve', revision: state.revision, ids });
  for (const i of state.items) assert.deepEqual(readFileSync(i.path), actual);
  rmSync('visual-results', { recursive: true });
  state = await review();
  const key = state.events.find((e) => e.path === path && e.action === 'approve').key;
  commitReview(state, { action: 'rollback', revision: state.revision, ids: [key] });
  assert.deepEqual(readFileSync(path), expected);
});
test('bulk approvals preflight stale files and reject unknown IDs', async (t) => {
  const { expected, actual } = fixture(t);
  const s = await review();
  const approve = (ids) => commitReview(s, { action: 'approve', revision: s.revision, ids });
  assert.throws(() => approve(['../../other.png']));
  writeFileSync(s.items[1].path, actual);
  assert.throws(() => approve(s.items.map((i) => i.id)), /changed/);
  assert.deepEqual(readFileSync(s.items[0].path), expected);
});
test('rectangles are bounded, saved separately and reversible', async (t) => {
  const { expected } = fixture(t);
  const s = await review(),
    item = s.items[0];
  const region = { x: 2, y: 1, width: 2, height: 4 };
  const save = (r) =>
    commitReview(s, { action: 'regions', ids: [item.id], regions: [r], revision: s.revision });
  assert.throws(() => save({ ...region, x: 7 }));
  save(region);
  const path = item.path + '.regions.json';
  assert.deepEqual(JSON.parse(readFileSync(path)).regions, [region]);
  assert.deepEqual(readFileSync(item.path), expected);
  const updated = await review();
  assert.ok(updated.items[0].reason);
  commitReview(updated, { action: 'rollback', ids: updated.undo, revision: updated.revision });
  assert.equal(existsSync(path), false);
});
