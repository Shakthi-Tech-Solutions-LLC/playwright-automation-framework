import { test as base } from './test';
import { visualChecks, type Visual } from '../visual/provider';
import { visualConfig } from '../visual/config';
import { openImages } from '../visual/applitools';

export const test = base.extend<{ visual: Visual; visualIgnoreSelectors: string[] }>({
  visualIgnoreSelectors: [[], { option: true }],
  visual: async ({ page, visualIgnoreSelectors }, use, info) => {
    const config = visualConfig();
    const session =
      config.provider === 'applitools'
        ? await openImages(info.project.name + '-' + info.testId)
        : undefined;
    let completed = false;
    try {
      await use(
        visualChecks(page, config.fullPage, session, visualIgnoreSelectors, {
          info,
          ratio: config.ratio,
        }),
      );
      completed = true;
    } finally {
      await session?.finish(!completed || info.status !== 'passed' || info.errors.length > 0);
    }
  },
});
