/* v220 購物地點列固定與畫面細節打磨（V3, V6–V9） */
const { test, expect } = require('./support/test');
const {
  installOfflineAppNetwork,
  installFixedDate,
  openApp,
  waitForSyncToSettle,
  collectPageErrors,
} = require('./support/qa-fixture');

test.use({ timezoneId: 'Asia/Tokyo' });

test('v220: shop filter scroll preserved on tap, V3/V6/V7/V8/V9 polish', async ({ page }) => {
  const errors = collectPageErrors(page);
  await installOfflineAppNetwork(page);
  await installFixedDate(page, '2026-10-18T09:00:00+09:00');
  await openApp(page);
  await waitForSyncToSettle(page);

  // V8: member confirmation note uses full-width parentheses
  await page.evaluate(() => {
    memberRegistrationBridge.push({ id: 'v220-m1', time: '2026-10-18T00:00:00.000Z', member: 'Bar', recordType: 'identity_registration' });
    openMemberSelector(true);
  });
  await page.locator('[data-member-name="Bar"]').click();
  await expect(page.locator('.member-confirm-note')).toContainText('紀錄（可切回原身分處理）。');
  await page.getByRole('button', { name: '確認' }).click();

  // V9 & V7: Day 1 airport check-in uses 🛫 and .daybar has right-edge fade mask
  await page.evaluate(() => switchView('trip'));
  await expect(page.locator('#daybar')).toBeVisible();
  const tripChecks = await page.evaluate(() => {
    const daybar = document.getElementById('daybar');
    const mask = getComputedStyle(daybar).maskImage || getComputedStyle(daybar).webkitMaskImage || '';
    const firstMoveTag = document.querySelector('#view-trip .tag.move');
    return {
      mask,
      hasSvg: !!(firstMoveTag && firstMoveTag.querySelector('svg.app-icon')),
      moveLabel: firstMoveTag ? firstMoveTag.textContent.trim() : '',
    };
  });
  expect(tripChecks.mask).toContain('linear-gradient');
  expect(tripChecks.hasSvg).toBe(true);
  expect(tripChecks.moveLabel).toBe('機場');

  // Shop filter bar scroll preservation + V7 fade mask
  await page.evaluate(() => switchView('shop'));
  const shopBar = page.locator('#shopFilterBar');
  await expect(shopBar).toBeVisible();
  const initialShopScroll = await page.evaluate(() => {
    const bar = document.getElementById('shopFilterBar');
    bar.scrollLeft = 180;
    return {
      before: bar.scrollLeft,
      mask: getComputedStyle(bar).maskImage || getComputedStyle(bar).webkitMaskImage || '',
    };
  });
  expect(initialShopScroll.mask).toContain('linear-gradient');
  expect(initialShopScroll.before).toBeGreaterThan(0);

  // Tap the 4th location chip and verify scrollLeft stays fixed (does not reset to 0)
  await page.locator('#shopFilterBar .shop-filter-btn').nth(3).click();
  const afterTapScroll = await page.evaluate(() => {
    const bar = document.getElementById('shopFilterBar');
    return bar ? bar.scrollLeft : -1;
  });
  expect(afterTapScroll).toBe(initialShopScroll.before);

  // V3 & V6: Split personal empty state compact padding & FAB bottom offset
  await page.evaluate(() => {
    switchView('split');
    setLedgerTrack('personal');
  });
  const splitChecks = await page.evaluate(() => {
    const empty = document.querySelector('#view-split .ledger-recent-list .empty-state');
    const fab = document.querySelector('#view-split .ledger-fab');
    return {
      emptyPadTop: empty ? getComputedStyle(empty).paddingTop : '',
      fabBottom: fab ? parseFloat(getComputedStyle(fab).bottom) : 0,
    };
  });
  expect(splitChecks.emptyPadTop).toBe('14px');
  expect(splitChecks.fabBottom).toBeGreaterThanOrEqual(80);

  expect(errors).toEqual([]);
});
