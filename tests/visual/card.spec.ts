import { test } from '../../fixtures/visual';

test.use({ visualIgnoreSelectors: ['[data-visual-ignore]'] });

test('account card', async ({ page, visual }) => {
  // Fixed geometry avoids OS-specific fonts and external network dependencies.
  await page.setContent(`<!doctype html><style>
    body { margin: 0; background: #eef2f7; padding: 48px; }
    article { width: 320px; padding: 24px; background: white; border-top: 8px solid #144065; }
    header { width: 64px; height: 64px; background: #148878; }
    section { display: flex; overflow: hidden; height: 24px; background: #d5deea; margin: 20px 0; }
    span { width: 50%; overflow: hidden; white-space: nowrap; }
    footer { height: 12px; width: 200px; background: #144065; }
  </style><article><header></header><section>
    <span id="session-id">Session A</span><span data-visual-ignore>10:00</span>
  </section><footer></footer></article>`);
  visual.ignore(page.locator('#session-id'));
  await visual.checkWindow('overview');

  // Both fields change between checkpoints. The rest of the card remains under test.
  await page.locator('section').evaluate((section) => {
    section.innerHTML =
      '<span id="session-id">Session B-123456</span><span data-visual-ignore>11:59</span>';
  });
  await visual.checkElement('card', page.locator('article'));
});
