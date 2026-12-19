import { readFile } from 'node:fs/promises';
import { PNG } from 'pngjs';
import { expect } from '@playwright/test';

interface Rectangle {
  x: number;
  y: number;
  width: number;
  height: number;
}
interface Rules {
  width: number;
  height: number;
  regions: Rectangle[];
}

export async function readRules(path: string): Promise<Rules | undefined> {
  let text;
  try {
    text = await readFile(path + '.regions.json', 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return;
    throw error;
  }
  const rules: Rules = JSON.parse(text);
  const { width, height, regions } = rules;
  if (
    !Array.isArray(regions) ||
    !regions.length ||
    regions.length > 100 ||
    regions.some(
      (r) =>
        ![r.x, r.y, r.width, r.height].every(Number.isSafeInteger) ||
        r.x < 0 ||
        r.y < 0 ||
        r.width < 1 ||
        r.height < 1 ||
        r.x + r.width > width ||
        r.y + r.height > height,
    )
  )
    throw new Error('Invalid visual region rules for ' + path);
  return rules;
}

// Keep the approved pixels inside each rectangle. Never inject baseline data into the page.
export function applyRegions(actual: Buffer, expected: Buffer, rules: Rules): Buffer {
  const image = PNG.sync.read(actual),
    baseline = PNG.sync.read(expected);
  if ([image, baseline].some((im) => im.width !== rules.width || im.height !== rules.height))
    throw new Error('Visual checkpoint dimensions changed. Review the saved ignore regions.');
  for (const { x, y, width, height } of rules.regions) {
    for (let row = y; row < y + height; row++) {
      const offset = (row * image.width + x) * 4;
      baseline.data.copy(image.data, offset, offset, offset + width * 4);
    }
  }
  return PNG.sync.write(image);
}

export async function compareRegions(
  path: string,
  name: string,
  rules: Rules,
  capture: () => Promise<Buffer>,
  ratio: number,
) {
  const expected = await readFile(path);
  const take = async () => applyRegions(await capture(), expected, rules);
  let previous = await take();
  // Match Playwright's stable-frame behavior before evaluating the normalized snapshot.
  await expect
    .poll(
      async () => {
        const next = await take();
        const stable = previous.equals(next);
        previous = next;
        return stable;
      },
      { message: 'Waiting for stable pixels outside ignored regions' },
    )
    .toBe(true);
  expect(previous).toMatchSnapshot(name, { threshold: 0, maxDiffPixelRatio: ratio });
}
