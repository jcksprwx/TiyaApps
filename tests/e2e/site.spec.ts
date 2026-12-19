import { expect, test } from '@playwright/test';

test.describe('Tiya Apps core flows', () => {
  test('homepage renders hero, stats, and featured apps', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Discover Software Worth Using/i })).toBeVisible();
    await expect(page.getByText('Featured Applications')).toBeVisible();
    await expect(page.getByText('Popular Categories')).toBeVisible();
  });

  test('theme toggle switches dark mode class', async ({ page }) => {
    await page.goto('/');
    const toggle = page.getByRole('button', { name: /Switch to (dark|light) theme/i });
    const hadDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    await toggle.click();
    const hasDarkNow = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    expect(hasDarkNow).toBe(!hadDark);
  });

  test('directory page filters apps and navigates to detail page', async ({ page }) => {
    await page.goto('/apps');
    await page.getByLabel('Filter applications').fill('OpenTune');
    await expect(page.getByRole('heading', { name: 'OpenTune' })).toBeVisible();
    await page.getByRole('link', { name: /Details/i }).first().click();
    await expect(page).toHaveURL(/\/apps\/opentune/);
    await expect(page.getByText('Official Downloads')).toBeVisible();
  });

  test('search, compare, releases, and 404 pages render cleanly', async ({ page }) => {
    await page.goto('/search?q=obs');
    await expect(page.getByText('OBS Studio').first()).toBeVisible();

    await page.goto('/compare');
    await expect(page.getByRole('heading', { name: 'Compare Applications' })).toBeVisible();

    await page.goto('/releases');
    await expect(page.getByRole('heading', { name: 'Latest Releases' })).toBeVisible();

    await page.goto('/this-page-does-not-exist');
    await expect(page.getByText('Page not found')).toBeVisible();
  });
});
