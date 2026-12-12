/* v218 分帳頁面與記帳體驗全面升級（F1–F7） */
const { test, expect } = require('./support/test');
const {
  installOfflineAppNetwork,
  installFixedDate,
  openApp,
  waitForSyncToSettle,
  collectPageErrors,
} = require('./support/qa-fixture');

test.use({ timezoneId: 'Asia/Tokyo' });

test('v218 F1, F2, F4, F6 & F7: detail backdrop+duplicate, proxy expand+copy, spend drilldown, 3-day window+note, and top-3 store chips', async ({ page }) => {
  const errors = collectPageErrors(page);
  await installOfflineAppNetwork(page);
  await installFixedDate(page, '2026-10-20T18:00:00+09:00');
  await openApp(page);
  await waitForSyncToSettle(page);

  await page.evaluate(() => {
    memberRegistrationBridge.push({ id: 'v218-m', time: '2026-10-18T00:00:00.000Z', member: 'Bar', recordType: 'identity_registration' });
    closeMemberSelector();
    // Seed 6 personal records across 3 days with store frequencies:
    // 松本清 (3), 7-Eleven (2), Starbucks (1), 利久牛舌 (1) -> top 3 = 松本清, 7-Eleven, Starbucks/利久
    const seed = [
      { id: 'v218-1', time: '2026-10-20T08:00:00.000Z', category: '美妝', detail: '化妝水', storeName: '松本清', amountJpy: 1200, amountTwd: 252, note: '藍色補充包', payMethod: '信用卡', isProxy: true, proxyTarget: '媽媽' },
      { id: 'v218-2', time: '2026-10-20T06:00:00.000Z', category: '餐飲', detail: '飯糰', storeName: '7-Eleven', amountJpy: 350, amountTwd: 74, note: '明太子', payMethod: 'Suica', isProxy: false, proxyTarget: '' },
      { id: 'v218-3', time: '2026-10-19T10:00:00.000Z', category: '美妝', detail: '眼藥水', storeName: '松本清', amountJpy: 800, amountTwd: 168, note: '金盒涼感', payMethod: '現金', isProxy: true, proxyTarget: '媽媽' },
      { id: 'v218-4', time: '2026-10-19T05:00:00.000Z', category: '餐飲', detail: '咖啡', storeName: '7-Eleven', amountJpy: 200, amountTwd: 42, note: '', payMethod: 'Suica', isProxy: false, proxyTarget: '' },
      { id: 'v218-5', time: '2026-10-18T11:00:00.000Z', category: '購物', detail: '貼片', storeName: '松本清', amountJpy: 900, amountTwd: 189, note: '', payMethod: '現金', isProxy: false, proxyTarget: '' },
      { id: 'v218-6', time: '2026-10-18T07:00:00.000Z', category: '餐飲', detail: '拿鐵', storeName: 'Starbucks', amountJpy: 600, amountTwd: 126, note: '', payMethod: '信用卡', isProxy: false, proxyTarget: '' }
    ];
    seed.forEach((r) => personalLedgerRepository.add(Object.assign({
      member: 'Bar', inputCurrency: 'JPY', isTaxFree: false, priceMode: 'included',
      taxRate: 10, couponAmount: 0, batchId: '', replacesRecordId: ''
    }, r)));
    switchView('split');
    setLedgerTrack('personal');
  });

  // F6: single-line note visible on card + 最新一天 / 近 3 天 toggle
  await expect(page.locator('.ledger-recent-note').first()).toContainText('藍色補充包');
  const winToggle = page.locator('.ledger-recent-window');
  await expect(winToggle).toBeVisible();
  await winToggle.getByRole('button', { name: '近 3 天' }).click();
  await expect(page.locator('#view-split .ledger-recent-list')).toContainText('眼藥水');
  await expect(page.locator('#view-split .ledger-recent-list')).toContainText('拿鐵');

  // F1: open detail, verify Edit + Duplicate buttons, click backdrop to close
  await page.locator('.ledger-recent-body', { hasText: '化妝水' }).click();
  const detailOverlay = page.locator('#ledgerRecordDetail');
  await expect(detailOverlay).toBeVisible();
  await expect(detailOverlay.getByRole('button', { name: '編輯' })).toBeVisible();
  await expect(detailOverlay.getByRole('button', { name: '複製再記' })).toBeVisible();
  await detailOverlay.click({ position: { x: 10, y: 10 } });
  await expect(detailOverlay).toHaveCount(0);

  // F1 + F7: click 複製再記 -> opens entry form prefilled with storeName & top 3 store chips
  await page.locator('.ledger-recent-body', { hasText: '化妝水' }).click();
  await page.locator('#ledgerRecordDetail').getByRole('button', { name: '複製再記' }).click();
  await expect(page.locator('#ledgerEntrySheet')).toBeVisible();
  await expect(page.locator('#ledgerStoreName')).toHaveValue('松本清');
  const storeChips = page.locator('#ledgerEntrySheet .ledger-store-chip');
  await expect(storeChips).toHaveCount(3);
  await storeChips.nth(1).click();
  await expect(page.locator('#ledgerStoreName')).toHaveValue('7-Eleven');
  await page.locator('#ledgerEntrySheet .settings-close').click();
  await page.getByRole('button', { name: '放棄並關閉' }).click();
  await expect(page.locator('#ledgerEntrySheet')).toHaveCount(0);

  // F2: Proxy summary expandable + copy button
  await page.locator('.ledger-summary-proxy').click();
  const infoSheet = page.locator('#ledgerInfoSheet');
  await expect(infoSheet).toBeVisible();
  await expect(infoSheet.locator('.ledger-proxy-item')).toHaveCount(2);
  await expect(infoSheet.locator('.ledger-proxy-copy')).toBeVisible();
  await infoSheet.click({ position: { x: 10, y: 10 } });
  await expect(infoSheet).toHaveCount(0);

  // F4: My Trip Spend daily avg + category bars + click category drilldown
  await page.locator('.ledger-summary-total').click();
  await expect(page.locator('#ledgerInfoSheet .ledger-spend-avg')).toContainText('日均');
  await expect(page.locator('#ledgerInfoSheet .ledger-spend-cat-btn').first()).toBeVisible();
  await page.locator('#ledgerInfoSheet .ledger-spend-cat-btn', { hasText: '餐飲' }).click();
  await expect(page.locator('#ledgerInfoSheet')).toHaveCount(0);
  await expect(page.locator('#ledgerHistoryActivePills')).toContainText('餐飲');
  expect(errors).toEqual([]);
});

test('v218 F3 & F5: full history payer/related filters + active pills, and settlement formula breakdown without copy button', async ({ page }) => {
  const errors = collectPageErrors(page);
  await installOfflineAppNetwork(page);
  await installFixedDate(page, '2026-10-20T18:00:00+09:00');
  await openApp(page);
  await waitForSyncToSettle(page);

  await page.evaluate(() => {
    memberRegistrationBridge.push({ id: 'v218-m1', time: '2026-10-18T00:00:00.000Z', member: 'Bar', recordType: 'identity_registration' });
    memberRegistrationBridge.push({ id: 'v218-m2', time: '2026-10-18T00:01:00.000Z', member: 'Amy', recordType: 'identity_registration' });
    closeMemberSelector();
    const shared = [
      { id: 'v218-s1', time: '2026-10-20T09:00:00.000Z', member: 'Bar', category: '餐飲', detail: '牛舌晚餐', storeName: '利久', amountJpy: 6000, amountTwd: 1260, participants: '["Bar","Amy"]' },
      { id: 'v218-s2', time: '2026-10-20T05:00:00.000Z', member: 'Amy', category: '交通', detail: '巴士券', storeName: '車站', amountJpy: 1000, amountTwd: 210, participants: '["Bar","Amy"]' }
    ];
    ledgerRepository.enqueueBatch(shared.map((r) => Object.assign({
      recordType: 'expense', payMethod: '現金', note: '', inputCurrency: 'JPY',
      isTaxFree: false, priceMode: 'included', taxRate: 10, couponAmount: 0, batchId: '', replacesRecordId: ''
    }, r)));
    switchView('split');
    setLedgerTrack('shared');
  });

  // F5: open settlement -> open breakdown -> verify formula card & NO copy transfer button
  await page.locator('.ledger-shared-settlement-card').click();
  await expect(page.locator('#ledgerInfoSheet')).toBeVisible();
  await page.locator('#ledgerInfoSheet').getByRole('button', { name: '查看計算明細' }).click();
  await expect(page.locator('#ledgerInfoSheet .ledger-formula-card')).toBeVisible();
  await expect(page.locator('#ledgerInfoSheet .ledger-formula-card')).toContainText('我先墊付');
  await expect(page.locator('#ledgerInfoSheet .ledger-formula-card')).toContainText('我分攤');
  await expect(page.locator('#ledgerInfoSheet .ledger-formula-card')).toContainText('目前淨額');
  await expect(page.locator('#ledgerInfoSheet', { hasText: '複製結算文字' })).toHaveCount(0);
  await page.locator('#ledgerInfoSheet').click({ position: { x: 10, y: 10 } });

  // F3: open full history -> filter by payer「我付的」 & relatedOnly -> active pills & removal
  await page.locator('.ledger-view-all', { hasText: '查看全部' }).click();
  await page.locator('#ledgerHistoryFilterButton').click();
  await page.locator('[data-history-payer="__me__"]').click();
  await expect(page.locator('#ledgerHistoryResults')).toContainText('牛舌晚餐');
  await expect(page.locator('#ledgerHistoryResults')).not.toContainText('巴士券');
  await expect(page.locator('#ledgerHistoryActivePills')).toContainText('付款：我付的');

  // Remove pill directly
  await page.locator('#ledgerHistoryActivePills .ledger-history-active-pill').first().click();
  await expect(page.locator('#ledgerHistoryResults')).toContainText('巴士券');
  expect(errors).toEqual([]);
});
