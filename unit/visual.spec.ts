import { test, expect, type Page, type Locator } from '@playwright/test';
import { visualConfig } from '../visual/config';
import { openImages } from '../visual/applitools';
import { visualChecks } from '../visual/provider';

const enabled = {
  VISUAL_PROVIDER: 'applitools',
  APPLITOOLS_ALLOW_UPLOAD: 'true',
  APPLITOOLS_API_KEY: 'synthetic',
};
test('local by default and rejects invalid visual settings', () => {
  expect(visualConfig({ AI_ENABLED: 'true' })).toEqual({
    provider: 'playwright',
    ratio: 0,
    fullPage: false,
  });
  for (const bad of ['-1', '1', 'NaN', 'Infinity'])
    expect(() => visualConfig({ VISUAL_MAX_DIFF_PIXEL_RATIO: bad })).toThrow();
  expect(() => visualConfig({ VISUAL_PROVIDER: 'typo' })).toThrow();
  expect(() => visualConfig({ VISUAL_FULL_PAGE: 'yes' })).toThrow();
});

test('SDK stays unloaded without separate authorization and trusted server', async () => {
  let loaded = false;
  for (const env of [
    {},
    { ...enabled, APPLITOOLS_ALLOW_UPLOAD: 'false' },
    { ...enabled, APPLITOOLS_API_KEY: '' },
    { ...enabled, APPLITOOLS_SERVER_URL: 'https://example.org' },
  ]) {
    await expect(
      openImages('id', env, () => {
        loaded = true;
        throw new Error();
      }),
    ).rejects.toThrow();
  }
  expect(loaded).toBe(false);
});

test('only captured buffers reach Eyes and failures require review', async () => {
  const events: string[] = [];
  let status = 'Passed';
  let isNew = false;
  class Eyes {
    setServerUrl(url: string) {
      events.push(url);
    }
    setApiKey() {}
    setBatch() {}
    setSaveNewTests(save: boolean) {
      events.push(String(save));
    }
    async open() {
      events.push('open');
    }
    async check(name: string, target: unknown) {
      if (!Buffer.isBuffer(target)) throw new Error();
      events.push(name);
    }
    async close() {
      events.push('close');
      return { status, isNew };
    }
    async abort() {
      events.push('abort');
    }
  }
  const start = () =>
    openImages('id', enabled, () => ({ Eyes, Target: { image: (png: Buffer) => png } }));
  const session = await start();
  const capture = { screenshot: async () => Buffer.from('png') };
  const visual = visualChecks(capture as unknown as Page, false, session);
  await visual.checkWindow('overview');
  await visual.checkElement('card', capture as unknown as Locator);
  await expect(visual.checkWindow('overview')).rejects.toThrow('unique');
  await expect(visual.checkWindow('../file')).rejects.toThrow('unique');
  await session.finish(false);
  expect(events).toEqual([
    'https://eyes.applitools.com',
    'false',
    'open',
    'overview',
    'card',
    'close',
  ]);
  status = 'Unresolved';
  await expect((await start()).finish(false)).rejects.toThrow('Review');
  status = 'Passed';
  isNew = true;
  await expect((await start()).finish(false)).rejects.toThrow('Review');
  await (await start()).finish(true);
  expect(events.at(-1)).toBe('abort');
});

test('SDK initialization errors do not echo credentials', async () => {
  await expect(
    openImages('id', enabled, () => {
      throw new Error(enabled.APPLITOOLS_API_KEY);
    }),
  ).rejects.toThrow(
    /^Cannot start Applitools\. Verify the optional Images SDK and account configuration\.$/,
  );
});

test('suite masks reach both image captures and stay scoped to the visual instance', async () => {
  const masks: Locator[][] = [];
  const capture = {
    locator: (selector: string) => ({ selector }),
    screenshot: async (options: { mask: Locator[] }) => {
      masks.push(options.mask);
      return Buffer.from('captured');
    },
  };
  const page = capture as unknown as Page;
  const session = { check: async () => {}, finish: async () => {} };
  const visual = visualChecks(page, false, session, ['[data-visual-ignore]', '.timestamp']);
  await visual.checkWindow('overview');
  await visual.checkElement('card', capture as unknown as Locator);
  await visualChecks(page, false, session).checkWindow('fresh');
  const expected = [{ selector: '[data-visual-ignore]' }, { selector: '.timestamp' }];
  expect(masks).toEqual([expected, expected, []]);
});

test('coordinate exclusions retain changes outside the rectangle and reject dimension drift', async () => {
  const { PNG } = await import('pngjs');
  const { applyRegions } = await import('../visual/regions');
  const frame = new PNG({ width: 3, height: 2 });
  frame.data.fill(255);
  const before = PNG.sync.write(frame);
  frame.data[0] = 0;
  frame.data[16] = 0;
  const after = PNG.sync.write(frame);
  const rules = { width: 3, height: 2, regions: [{ x: 1, y: 1, width: 1, height: 1 }] };
  const result = PNG.sync.read(applyRegions(after, before, rules));
  expect(result.data[0]).toBe(0);
  expect(result.data[16]).toBe(255);
  expect(() => applyRegions(after, before, { ...rules, width: 4 })).toThrow('dimensions changed');
});
