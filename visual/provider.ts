import { compareRegions, readRules } from './regions';
import { expect, type Locator, type Page, type TestInfo } from '@playwright/test';

export interface Visual {
  /** Require and mask these regions at every subsequent checkpoint in this test. */
  ignore(...regions: Locator[]): void;
  checkWindow(name: string, mask?: Locator[]): Promise<void>;
  checkElement(name: string, element: Locator, mask?: Locator[]): Promise<void>;
}

export interface ImageSession {
  check(name: string, png: Buffer): Promise<void>;
  finish(abort: boolean): Promise<void>;
}

export function visualChecks(
  page: Page,
  fullPage: boolean,
  session?: ImageSession,
  ignoreSelectors: readonly string[] = [],
  checkpoint?: { info: TestInfo; ratio: number },
): Visual {
  // Suite selectors may match zero or many nodes. Resolve them anew on each capture.
  const optional = ignoreSelectors.map((selector) => page.locator(selector));
  const required = new Set<Locator>();
  const names = new Set<string>();
  async function check(name: string, local: Locator[], element?: Locator) {
    if (!/^[a-z0-9][a-z0-9_-]{0,79}$/.test(name) || names.has(name))
      throw new Error('Use unique lowercase checkpoint slugs within each test.');
    names.add(name);
    const mask = [...required, ...local];
    // Missing required masks must fail before any capture or upload.
    for (const region of mask) await expect(region).toBeVisible();
    const options = {
      mask: mask.concat(optional),
      animations: 'disabled',
      caret: 'hide',
      scale: 'css',
    } as const;
    const capture = () =>
      element ? element.screenshot(options) : page.screenshot({ ...options, fullPage });
    const file = name + '.png';
    const path = checkpoint?.info.snapshotPath(file, { kind: 'screenshot' });
    const rules = path && (await readRules(path));
    if (session) {
      if (rules)
        throw new Error(
          'Review Studio regions apply to native comparisons only. Use locator masks before uploading to Eyes.',
        );
      await session.check(name, await capture());
    } else if (rules && path && checkpoint) {
      if (checkpoint.info.snapshotPath(file, { kind: 'snapshot' }) !== path)
        throw new Error('Region comparison requires matching screenshot and snapshot paths.');
      await compareRegions(path, file, rules, capture, checkpoint.ratio);
    } else if (element) {
      await expect(element).toHaveScreenshot(name + '.png', options);
    } else {
      await expect(page).toHaveScreenshot(name + '.png', { ...options, fullPage });
    }
  }
  return {
    ignore(...regions) {
      for (const region of regions) required.add(region);
    },
    checkWindow: (name, mask = []) => check(name, mask),
    checkElement: (name, element, mask = []) => check(name, mask, element),
  };
}
