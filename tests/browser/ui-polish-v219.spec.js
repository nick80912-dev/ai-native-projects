/* v219 全站彈窗手感與繪本主題統一拋光（U1–U3, U5） */
const { test, expect } = require('./support/test');
const {
  installOfflineAppNetwork,
  installFixedDate,
  openApp,
  waitForSyncToSettle,
  collectPageErrors,
} = require('./support/qa-fixture');

test.use({ timezoneId: 'Asia/Tokyo' });

test('v219 U1, U2, U3 & U5: backdrop close, state-dialog paper bg, ehon 3px/22px borders, and touch targets', async ({ page }) => {
  const errors = collectPageErrors(page);
  await installOfflineAppNetwork(page);
  await installFixedDate(page, '2026-10-20T18:00:00+09:00');
  await openApp(page);
  await waitForSyncToSettle(page);

  // Seed identity + 1 ledger record + 1 linked shopping item
  await page.evaluate(() => {
    memberRegistrationBridge.push({ id: 'v219-m1', time: '2026-10-18T00:00:00.000Z', member: 'Bar', recordType: 'identity_registration' });
    memberRegistrationBridge.push({ id: 'v219-m2', time: '2026-10-18T00:01:00.000Z', member: '小明', recordType: 'identity_registration' });
    closeMemberSelector();
    personalLedgerRepository.add({
      id: 'v219-l1', time: '2026-10-20T08:00:00.000Z', member: 'Bar',
      category: '購物', detail: '抹茶粉', storeName: '松本清',
      amountJpy: 1000, amountTwd: 210, inputCurrency: 'JPY',
      isTaxFree: false, priceMode: 'included', taxRate: 10, couponAmount: 0,
      note: '', payMethod: '現金', isProxy: false, proxyTarget: '',
      batchId: '', replacesRecordId: ''
    });
    localStorage.setItem('trip_shopping_list', JSON.stringify([{
      id: 'v219-s1', member: 'Bar', title: '抹茶粉', stopRef: '',
      qty: 1, unit: '盒', note: '', done: true,
      completedAt: '2026-10-20T08:00:00.000Z',
      allocations: [{ allocationId: 'v219-a1', target: '自己', qty: 1 }],
      ledgerLinks: [{ linkId: 'v219-link1', allocationId: 'v219-a1', recordId: 'v219-l1', target: '自己', track: 'personal', status: 'active' }]
    }]));
  });

  // U2 & U3: Switch to ehon theme and verify .state-dialog-overlay background + ehon 3px/22px borders
  await page.evaluate(() => {
    applyTheme('ehon');
    openPersonalStateRestore();
  });
  const stateOverlay = page.locator('#personalStateDialog');
  await expect(stateOverlay).toBeVisible();

  const u2u3State = await page.evaluate(() => {
    const overlay = document.getElementById('personalStateDialog');
    const panel = overlay.querySelector('.settings-panel');
    const copyBox = overlay.querySelector('.state-dialog-copy');
    const probe = document.createElement('div');
    probe.style.backgroundColor = 'var(--paper)';
    document.body.appendChild(probe);
    const paperBg = getComputedStyle(probe).backgroundColor;
    probe.remove();
    const overlayStyle = getComputedStyle(overlay);
    const panelStyle = getComputedStyle(panel);
    const copyStyle = getComputedStyle(copyBox);
    return {
      overlayBg: overlayStyle.backgroundColor,
      paperBg,
      panelBorderTop: panelStyle.borderTopWidth,
      panelRadius: panelStyle.borderRadius,
      copyBorderTop: copyStyle.borderTopWidth,
    };
  });
  expect(u2u3State.overlayBg).toBe(u2u3State.paperBg);
  expect(u2u3State.panelBorderTop).toBe('3px');
  expect(u2u3State.panelRadius).toBe('22px');
  expect(u2u3State.copyBorderTop).toBe('2px');

  // U1: Backdrop click closes #personalStateDialog
  await stateOverlay.click({ position: { x: 8, y: 8 } });
  await expect(stateOverlay).toHaveCount(0);

  // U1 + U3: #shoppingCompletedEditDialog backdrop click + ehon .shopping-choice-panel
  await page.evaluate(() => openShoppingCompletedEditConfirm({}, {}));
  const completedEditOverlay = page.locator('#shoppingCompletedEditDialog');
  await expect(completedEditOverlay).toBeVisible();
  const choicePanelStyle = await page.evaluate(() => {
    const panel = document.querySelector('#shoppingCompletedEditDialog .shopping-choice-panel');
    const cs = getComputedStyle(panel);
    return { borderTopWidth: cs.borderTopWidth, borderRadius: cs.borderRadius };
  });
  expect(choicePanelStyle.borderTopWidth).toBe('3px');
  expect(choicePanelStyle.borderRadius).toBe('22px');
  await completedEditOverlay.click({ position: { x: 8, y: 8 } });
  await expect(completedEditOverlay).toHaveCount(0);

  // U1: #ledgerReceiverSettleDialog backdrop click
  await page.evaluate(() => openReceiverSettleDialog('小明', 500, 'JPY'));
  const settleOverlay = page.locator('#ledgerReceiverSettleDialog');
  await expect(settleOverlay).toBeVisible();
  await settleOverlay.click({ position: { x: 8, y: 8 } });
  await expect(settleOverlay).toHaveCount(0);

  // U5: Touch target min-heights on shop view (.shop-tag-btn, .store-add-list-btn)
  await page.evaluate(() => {
    switchView('shop');
  });
  await expect(page.locator('.shop-tag-btn').first()).toBeVisible();
  const shopHeights = await page.evaluate(() => {
    const tagBtn = document.querySelector('.shop-tag-btn');
    const addBtn = document.querySelector('.store-add-list-btn');
    return {
      tagMinH: parseFloat(getComputedStyle(tagBtn).minHeight),
      tagRectH: tagBtn.getBoundingClientRect().height,
      addMinH: addBtn ? parseFloat(getComputedStyle(addBtn).minHeight) : 0,
      addRectH: addBtn ? addBtn.getBoundingClientRect().height : 0,
    };
  });
  expect(shopHeights.tagMinH).toBeGreaterThanOrEqual(36);
  expect(shopHeights.tagRectH).toBeGreaterThanOrEqual(36);
  if (shopHeights.addMinH > 0) {
    expect(shopHeights.addMinH).toBeGreaterThanOrEqual(34);
    expect(shopHeights.addRectH).toBeGreaterThanOrEqual(34);
  }

  // U5: Touch target min-heights on split view (.ledger-store-chip, .ledger-history-active-pill)
  await page.evaluate(() => {
    switchView('split');
    setLedgerTrack('personal');
  });
  await page.locator('.ledger-recent-body', { hasText: '抹茶粉' }).click();
  await page.locator('#ledgerRecordDetail').getByRole('button', { name: '複製再記' }).click();
  await expect(page.locator('#ledgerEntrySheet')).toBeVisible();
  await expect(page.locator('.ledger-store-chip').first()).toBeVisible();
  const storeChipH = await page.evaluate(() => {
    const chip = document.querySelector('.ledger-store-chip');
    return {
      minH: parseFloat(getComputedStyle(chip).minHeight),
      rectH: chip.getBoundingClientRect().height,
    };
  });
  expect(storeChipH.minH).toBeGreaterThanOrEqual(34);
  expect(storeChipH.rectH).toBeGreaterThanOrEqual(34);

  await page.locator('#ledgerEntrySheet .settings-close').click();
  await page.getByRole('button', { name: '放棄並關閉' }).click();
  await expect(page.locator('#ledgerEntrySheet')).toHaveCount(0);
  await page.locator('.ledger-view-all', { hasText: '查看全部' }).click();
  await page.locator('#ledgerHistoryFilterButton').click();
  await page.locator('#ledgerHistoryFilterPanel button[data-history-filter]').first().click();
  await expect(page.locator('#ledgerHistoryActivePills .ledger-history-active-pill').first()).toBeVisible();
  const pillH = await page.evaluate(() => {
    const pill = document.querySelector('#ledgerHistoryActivePills .ledger-history-active-pill');
    return {
      minH: parseFloat(getComputedStyle(pill).minHeight),
      rectH: pill.getBoundingClientRect().height,
    };
  });
  expect(pillH.minH).toBeGreaterThanOrEqual(34);
  expect(pillH.rectH).toBeGreaterThanOrEqual(34);

  expect(errors).toEqual([]);
});
