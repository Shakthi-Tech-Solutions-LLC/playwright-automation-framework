import { test } from '../../fixtures/visual';

test('account card', async ({ page, visual }) => {
  // Fixed geometry avoids OS-specific fonts and external network dependencies.
  await page.setContent(`<!doctype html><style>
    body { margin: 0; background: #eef2f7; padding: 48px; }
    article { width: 320px; padding: 24px; background: white; border-top: 8px solid #144065; }
    header { width: 64px; height: 64px; background: #148878; }
    section { overflow: hidden; height: 24px; background: #d5deea; margin: 20px 0; }
    footer { height: 12px; width: 200px; background: #144065; }
  </style><article><header></header><section>Sample account</section><footer></footer></article>`);
  const mask = [page.locator('section')];
  await visual.checkWindow('overview', mask);
  await visual.checkElement('card', page.locator('article'), mask);
});
