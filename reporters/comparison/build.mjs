import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { fileURLToPath, URL } from 'node:url';

// Only collect complete, regular PNG triples from Playwright's per-test folders.
export async function collect(root) {
  const entries = await readdir(root, { withFileTypes: true }).catch((error) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });
  const cases = [];
  for (const dir of entries.filter((entry) => entry.isDirectory())) {
    const folder = join(root, dir.name);
    const files = new Set(
      (await readdir(folder, { withFileTypes: true })).filter((f) => f.isFile()).map((f) => f.name),
    );
    for (const file of files) {
      if (!file.endsWith('-diff.png')) continue;
      const stem = file.slice(0, -9);
      const names = ['expected', 'actual', 'diff'].map((kind) => stem + '-' + kind + '.png');
      if (!names.every((name) => files.has(name))) continue;
      const images = await Promise.all(
        names.map(
          async (name) => 'data:image/png;base64,' + (await readFile(join(folder, name), 'base64')),
        ),
      );
      const browser = dir.name.match(/-(chromium|webkit|firefox)(?:-|$)/)?.[1] ?? 'Browser unknown';
      cases.push({ name: stem + '.png', browser, run: basename(root), test: dir.name, images });
    }
  }
  return cases;
}

export async function build(roots, output) {
  const cases = (await Promise.all(roots.map(collect))).flat();
  const template = await readFile(fileURLToPath(new URL('./viewer.html', import.meta.url)), 'utf8');
  const json = JSON.stringify(cases).replaceAll('<', '\\u003c');
  await mkdir(output, { recursive: true });
  await writeFile(
    join(output, 'index.html'),
    template.replace('<!--COMPARISONS-->', () => json),
  );
  return cases.length;
}
