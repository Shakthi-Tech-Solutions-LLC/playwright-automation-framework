import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';

test('comparison CLI groups complete PNG sets, escapes labels and clears stale results', async () => {
  const root = test.info().outputPath('.');
  const run = join(root, 'sauce-results', 'visual', 'details-webkit');
  const output = join(root, 'sauce-reports', 'compare', 'index.html');
  const build = () =>
    execFileSync(process.execPath, [join(__dirname, '../reporters/comparison/cli.mjs'), 'sauce'], {
      cwd: root,
    });
  await mkdir(run, { recursive: true });
  const name = process.platform === 'win32' ? 'details' : '<img onerror=bad>';
  for (const kind of ['expected', 'actual', 'diff']) {
    await writeFile(join(run, name + '-' + kind + '.png'), kind);
  }
  await writeFile(join(run, 'missing-diff.png'), 'incomplete');
  build();
  const html = await readFile(output, 'utf8');
  expect(html).not.toContain('<img onerror=bad>');
  const data = JSON.parse(
    html.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/)![1],
  );
  expect(data).toEqual([
    {
      browser: 'webkit',
      name: name + '.png',
      run: 'visual',
      test: 'details-webkit',
      images: ['expected', 'actual', 'diff'].map(
        (kind) => 'data:image/png;base64,' + Buffer.from(kind).toString('base64'),
      ),
    },
  ]);
  await writeFile(join(run, 'unrelated.txt'), 'private');
  await unlink(join(run, name + '-diff.png'));
  build();
  expect(await readFile(output, 'utf8')).not.toContain('data:image/png;base64,');
});
