import { test } from '../../fixtures/test';

test('@smoke Playwright homepage has a getting-started link', async ({ homePage }) => {
  await homePage.open();
  await homePage.expectGetStartedVisible();
});
