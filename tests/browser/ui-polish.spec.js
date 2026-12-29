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
  /* v242(Bar 2026-12-18 W):確認類視窗改為置中小視窗,後方以統一遮罩變暗(不再是整頁紙色) */
  expect(u2u3State.overlayBg).toBe('rgba(10, 30, 36, 0.45)');
  expect(u2u3State.panelBorderTop).toBe('3px');
  expect(u2u3State.panelRadius).toBe('20px');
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
  expect(choicePanelStyle.borderRadius).toBe('20px');   // v242 圓角級距
  await completedEditOverlay.click({ position: { x: 8, y: 8 } });
  await expect(completedEditOverlay).toHaveCount(0);

  // U1: #ledgerReceiverSettleDialog backdrop click
  await page.evaluate(() => openReceiverSettleDialog('小明', 500, 'JPY'));
  const settleOverlay = page.locator('#ledgerReceiverSettleDialog');
  await expect(settleOverlay).toBeVisible();
  await settleOverlay.click({ position: { x: 8, y: 8 } });
  await expect(settleOverlay).toHaveCount(0);

  // U5: Touch target min-heights on shop view (.store-add-list-btn)
  await page.evaluate(() => {
    switchView('shop');
  });
  const shopHeights = await page.evaluate(() => {
    const addBtn = document.querySelector('.store-add-list-btn');
    return {
      addMinH: addBtn ? parseFloat(getComputedStyle(addBtn).minHeight) : 0,
      addRectH: addBtn ? addBtn.getBoundingClientRect().height : 0,
    };
  });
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
    window.__shopBarRef = bar;
    bar.scrollLeft = 180;
    return {
      before: bar.scrollLeft,
      mask: getComputedStyle(bar).maskImage || getComputedStyle(bar).webkitMaskImage || '',
    };
  });
  expect(initialShopScroll.mask).toContain('linear-gradient');
  expect(initialShopScroll.before).toBeGreaterThan(0);

  // Tap the 4th location chip and verify scrollLeft & DOM node identity stay fixed
  await page.locator('#shopFilterBar .shop-filter-btn').nth(3).click();
  const afterTap = await page.evaluate(() => {
    const bar = document.getElementById('shopFilterBar');
    return {
      scrollLeft: bar ? bar.scrollLeft : -1,
      sameNode: bar === window.__shopBarRef,
    };
  });
  expect(afterTap.sameNode).toBe(true);
  expect(afterTap.scrollLeft).toBe(initialShopScroll.before);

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

test('v222 S1-S4, S6 & 10px helper text: settings scroll lock, alert pill, theme ehon art, file backup/import, precheck', async ({ page }) => {
  const errors = collectPageErrors(page);
  await installOfflineAppNetwork(page);
  await installFixedDate(page, '2026-10-20T10:00:00+09:00');
  await openApp(page);
  await waitForSyncToSettle(page);

  await page.evaluate(() => {
    memberRegistrationBridge.push({ id: 'v222-m1', time: '2026-10-18T00:00:00.000Z', member: 'Bar', recordType: 'identity_registration' });
    closeMemberSelector();
    travelNoteStore.add({ kind: 'suggestion', text: '測試提醒' });
    ledgerRepository.enqueueBatch([{
      id: 'v222-q1', time: '2026-10-20T09:00:00.000Z', member: 'Bar',
      category: '餐飲', detail: '午餐', storeName: '車站',
      amountJpy: 1000, amountTwd: 210, inputCurrency: 'JPY',
      participants: '["Bar"]', payMethod: '現金', recordType: 'expense',
      isTaxFree: false, priceMode: 'included', taxRate: 10, couponAmount: 0,
      note: '', batchId: '', replacesRecordId: ''
    }]);
    openSettings();
  });

  // S2: body scroll lock while settings overlay is open
  await expect(page.locator('#settingsOverlay')).toBeVisible();
  const bodyLocked = await page.evaluate(() => ({
    hasClass: document.body.classList.contains('settings-overlay-open'),
    overflow: getComputedStyle(document.body).overflow,
  }));
  expect(bodyLocked.hasClass).toBe(true);
  expect(bodyLocked.overflow).toBe('hidden');

  // S3: troubleshoot alert pill when travel notes pending
  const alertPill = page.locator('#settingsOverlay .settings-row-summary.is-alert');
  await expect(alertPill).toBeVisible();
  await expect(alertPill).toContainText(/待評估|需注意/);

  // S4: theme subpage shows ehon art toggle when ehon selected
  await page.evaluate(() => {
    applyTheme('ehon');
    openSettingsPage('theme');
  });
  await expect(page.locator('#settingsThemeEhonArt')).toBeVisible();

  // S1, S6 & 10px helper text on Data & Version subpage
  await page.evaluate(() => openSettingsPage('data'));
  await expect(page.getByRole('button', { name: '下載備份 (.json)' })).toBeVisible();
  await expect(page.getByRole('button', { name: '還原…' })).toBeVisible();
  await expect(page.locator('#personalStateFileInput')).toHaveCount(1);
  // v260: the current-trip actions and their precheck moved to their own page
  await page.evaluate(() => openSettingsPage('trip'));
  await expect(page.locator('.trip-lifecycle-precheck')).toBeVisible();

  // Check 10px helper text size inside settings info dialog
  await page.locator('.settings-info-button').first().click();
  const helpSize = await page.evaluate(() => getComputedStyle(document.getElementById('settingsInfoText')).fontSize);
  expect(helpSize).toBe('11px');   // v242:小字最小 11px
  await page.locator('#settingsInfoDialog .settings-close').click();

  // S2: close settings unlocks body scroll
  await page.evaluate(() => closeSettings());
  const bodyUnlocked = await page.evaluate(() => document.body.classList.contains('settings-overlay-open'));
  expect(bodyUnlocked).toBe(false);

  expect(errors).toEqual([]);
});

test('v223 H2 & P3: pretrip hotel pill and itinerary stop pending buy badge', async ({ page }) => {
  const errors = collectPageErrors(page);
  await installOfflineAppNetwork(page);
  await installFixedDate(page, '2026-10-10T10:00:00+09:00');
  await openApp(page);
  await waitForSyncToSettle(page);

  // H2: Pre-trip today view shows .today-pretrip-hotel on day cards (v259: its own line under the stops) & high-opacity first-stop
  const pretrip = await page.evaluate(() => {
    const first = document.querySelector('.pretrip-first-stop');
    const hotel = document.querySelector('.today-pretrip-hotel');
    return {
      firstOpacity: first ? parseFloat(getComputedStyle(first).opacity) : 0,
      hotelText: hotel ? hotel.textContent.trim() : '',
    };
  });
  expect(pretrip.firstOpacity).toBeGreaterThanOrEqual(0.95);
  expect(pretrip.hotelText).toContain('Guest House');  /* v262:🏨 改線條圖示 */

  // P3: Itinerary stop with bound unbought shopping item shows 🛍 待買 N badge and opens shopping list
  await page.evaluate(() => {
    const firstStopId = DB.trip.days[0].items[0].id;
    shoppingListStore.add({
      name: '伴手禮', stopRef: firstStopId, quantity: 1, unit: '盒',
      allocations: [{ target: '自己', quantity: 1 }]
    });
    switchView('trip');
  });
  const buyBadge = page.locator('#view-trip .trip-buy-badge').first();
  await expect(buyBadge).toBeVisible();
  await expect(buyBadge).toContainText('待買 1');
  await buyBadge.click();
  await expect(page.locator('#shoppingListOverlay')).toBeVisible();

  expect(errors).toEqual([]);
});

test('v224 L1-L4 & L6: per-person split preview, personal refund badges, and form controls', async ({ page }) => {
  const errors = collectPageErrors(page);
  await installOfflineAppNetwork(page);
  await installFixedDate(page, '2026-10-20T12:00:00+09:00');
  await openApp(page);
  await waitForSyncToSettle(page);

  // L6: Personal tax-free records show 待退 and 已退 badges
  await page.evaluate(() => {
    memberRegistrationBridge.push({ id: 'v224-m1', time: '2026-10-18T00:00:00.000Z', member: 'Bar', recordType: 'identity_registration' });
    memberRegistrationBridge.push({ id: 'v224-m2', time: '2026-10-18T00:01:00.000Z', member: 'Jane', recordType: 'identity_registration' });
    closeMemberSelector();
    personalLedgerRepository.add({
      id: 'v224-p1', time: '2026-10-20T09:00:00.000Z', member: 'Bar',
      category: '美妝', detail: '化妝水', storeName: '松本清',
      amountJpy: 5500, amountTwd: 1155, inputCurrency: 'JPY',
      isTaxFree: true, priceMode: 'included', taxRate: 10, couponAmount: 0,
      note: '', payMethod: '信用卡', isProxy: false, proxyTarget: '',
      batchId: '', replacesRecordId: ''
    });
    personalLedgerRepository.add({
      id: 'v224-p2', time: '2026-10-20T08:00:00.000Z', member: 'Bar',
      category: '購物', detail: '球鞋', storeName: 'ABC-MART',
      amountJpy: 12000, amountTwd: 2520, inputCurrency: 'JPY',
      isTaxFree: true, priceMode: 'included', taxRate: 10, couponAmount: 0,
      refundAmount: 1000, refundMethod: '現金', refundDate: '2026-10-20',
      note: '', payMethod: '信用卡', isProxy: false, proxyTarget: '',
      batchId: '', replacesRecordId: ''
    });
    switchView('split');
    setLedgerTrack('personal');
  });
  await expect(page.locator('#view-split .ledger-recent-badge.refund-pending')).toContainText('待退');
  await expect(page.locator('#view-split .ledger-recent-badge.refund-done')).toContainText('已退');

  // L1-L4: Shared entry form shows L1 save-another, L2 optional summary, L3 conversion preview, and L4 per-person estimate
  await page.evaluate(() => {
    setLedgerTrack('shared');
    openLedgerEntrySheet(true, 'shared');
  });
  await expect(page.locator('#ledgerEntrySheet')).toBeVisible();
  await expect(page.locator('#ledgerOptionalSummary')).toBeVisible();
  await expect(page.locator('#ledgerEntrySheet .ledger-save-another-quiet')).toBeVisible();

  await page.locator('#ledgerAmount').fill('3600');
  await expect(page.locator('#ledgerConvertedPreview')).toContainText('NT$');
  await expect(page.locator('#ledgerParticipantSummaryText')).toContainText('每人約 ¥1,800');

  expect(errors).toEqual([]);
});

test('v225 Items 1-4: modal CTA/danger hierarchy, reject chip fills input, copy/restore cleanup', async ({ page }) => {
  const errors = collectPageErrors(page);
  await installOfflineAppNetwork(page);
  await openApp(page);
  await waitForSyncToSettle(page);

  // Item 1 & 3: Restore dialog has shortened copy and .btn.cta; Copy fallback removes duplicate close button and uses .btn.cta
  await page.evaluate(() => { openPersonalStateRestore(); });
  await expect(page.locator('#personalStateDialog .settings-help')).toContainText('還原會覆蓋本機所有個人紀錄與未同步項目');
  await expect(page.locator('#personalStateDialog .settings-actions .btn.cta')).toContainText('驗證並還原');
  await page.evaluate(() => { openPersonalStateCopyFallback('{"test":1}'); });
  await expect(page.locator('#personalStateDialog .settings-actions .btn')).toHaveCount(1);
  await expect(page.locator('#personalStateDialog .settings-actions .btn.cta')).toContainText('再次複製');
  await page.evaluate(() => { closePersonalStateDialog(); });

  // Item 1 & 2: Reject dialog quick chip fills reason input and highlights without submitting, and bottom button uses .btn.danger
  await page.evaluate(() => {
    closeMemberSelector();
    localStorage.setItem('trip_member', 'Bar');
    memberRegistrationBridge = [
      { id: 'v225-m1', time: '2026-10-18T00:00:00.000Z', member: 'Bar', category: '其他', detail: '[身分註冊]', amountJpy: 0, amountTwd: 0, note: '', participants: '', payMethod: '', recordType: 'identity_registration', targetRecordId: '', deleteReason: '', batchId: '' },
      { id: 'v225-m2', time: '2026-10-18T00:01:00.000Z', member: 'Jane', category: '其他', detail: '[身分註冊]', amountJpy: 0, amountTwd: 0, note: '', participants: '', payMethod: '', recordType: 'identity_registration', targetRecordId: '', deleteReason: '', batchId: '' }
    ];
    DB.ledger = [{
      id: 'v225-claim-1', time: '2026-10-20T10:00:00.000Z', member: 'Jane', category: '其他',
      detail: '[結清] Jane → Bar', amountJpy: 1500, amountTwd: 0, note: '',
      participants: JSON.stringify(['Bar']), payMethod: '', recordType: 'settlement_claim',
      targetRecordId: '', deleteReason: '', batchId: '', inputCurrency: 'JPY'
    }];
    ledgerRejectSettlementClaim('v225-claim-1');
  });
  await expect(page.locator('#ledgerSettlementRejectDialog')).toBeVisible();
  await expect(page.locator('#ledgerSettlementRejectDialog .settings-actions .btn.danger')).toContainText('退回');
  await page.locator('#ledgerSettlementRejectDialog .ledger-settle-reject-quick .btn', { hasText: '金額不對' }).click();
  await expect(page.locator('#ledgerSettlementRejectDialog')).toBeVisible();
  await expect(page.locator('#ledgerSettleRejectReason')).toHaveValue('金額不對');
  await expect(page.locator('#ledgerSettlementRejectDialog .ledger-settle-reject-quick .btn.is-selected')).toContainText('金額不對');

  expect(errors).toEqual([]);
});

test('v226 Ehon 1-4, E1, F1 & F2: ehon danger btn, empty-state art, pretrip checklist, and category breakdown', async ({ page }) => {
  const errors = collectPageErrors(page);
  await installOfflineAppNetwork(page);
  await installFixedDate(page, '2026-10-10T10:00:00+09:00');
  await openApp(page);
  await waitForSyncToSettle(page);

  // F1: Pre-trip checklist renders, toggles, and adds custom item (unified v237)
  await expect(page.locator('.today-hero .prep-launcher')).toHaveCount(0);
  await expect(page.locator('.pretrip-checklist-card')).toBeVisible();
  await expect(page.locator('.pretrip-checklist-pill')).toContainText('已完成 0 / 5');
  await page.locator('.pretrip-checklist-row input[type="checkbox"]').first().click();   // v264:勾選後收進「已完成」
  await expect(page.locator('.pretrip-checklist-pill')).toContainText('已完成 1 / 5');
  await page.locator('#pretripCardAddInput').fill('常備藥');
  await page.locator('.pretrip-checklist-add .btn').click();
  await expect(page.locator('.pretrip-checklist-pill')).toContainText('已完成 1 / 6');
  const pretripRadius = await page.locator('.pretrip-checklist-card').evaluate(el => parseFloat(getComputedStyle(el).borderTopLeftRadius));
  expect(pretripRadius).toBeGreaterThanOrEqual(20);
  await expect(page.locator('.pretrip-checklist-chevron')).toBeVisible();
  await page.locator('.pretrip-checklist-head').click();
  await expect(page.locator('.pretrip-checklist-head')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('.pretrip-checklist-items')).toHaveCount(0);
  await page.locator('.pretrip-checklist-head').click();
  await expect(page.locator('.pretrip-checklist-head')).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.pretrip-checklist-items').first()).toBeVisible();

  // Ehon 1 & E1: Ehon theme shows empty-state art and brick-red .btn.danger
  await page.evaluate(() => {
    closeMemberSelector();
    localStorage.setItem('trip_member', 'Bar');
    memberRegistrationBridge = [
      { id: 'v226-m1', time: '2026-10-18T00:00:00.000Z', member: 'Bar', category: '其他', detail: '[身分註冊]', amountJpy: 0, amountTwd: 0, note: '', participants: '', payMethod: '', recordType: 'identity_registration', targetRecordId: '', deleteReason: '', batchId: '' },
      { id: 'v226-m2', time: '2026-10-18T00:01:00.000Z', member: 'Jane', category: '其他', detail: '[身分註冊]', amountJpy: 0, amountTwd: 0, note: '', participants: '', payMethod: '', recordType: 'identity_registration', targetRecordId: '', deleteReason: '', batchId: '' }
    ];
    document.documentElement.setAttribute('data-theme', 'ehon');
    switchView('split');
    setLedgerTrack('personal');
  });
  await expect(page.locator('#view-split .ehon-empty-art')).toBeVisible();

  await page.evaluate(() => {
    DB.ledger = [{
      id: 'v226-claim-1', time: '2026-10-20T10:00:00.000Z', member: 'Jane', category: '其他',
      detail: '[結清] Jane → Bar', amountJpy: 1500, amountTwd: 0, note: '',
      participants: JSON.stringify(['Bar']), payMethod: '', recordType: 'settlement_claim',
      targetRecordId: '', deleteReason: '', batchId: '', inputCurrency: 'JPY'
    }];
    personalLedgerRepository.add({
      id: 'v226-p1', time: '2026-10-20T09:00:00.000Z', member: 'Bar',
      category: '餐飲', detail: '拉麵', storeName: '一蘭',
      amountJpy: 2000, amountTwd: 420, inputCurrency: 'JPY',
      isTaxFree: false, priceMode: 'included', taxRate: 10, couponAmount: 0,
      note: '', payMethod: '現金', isProxy: false, proxyTarget: '',
      batchId: '', replacesRecordId: ''
    });
    renderSplit();
  });
  // F2: Category breakdown card renders
  await expect(page.locator('.ledger-cat-card')).toBeVisible();
  await expect(page.locator('.ledger-cat-card')).toContainText('餐飲');

  await page.evaluate(() => { ledgerRejectSettlementClaim('v226-claim-1'); });
  const dangerBg = await page.locator('#ledgerSettlementRejectDialog .settings-actions .btn.danger').evaluate(el => getComputedStyle(el).backgroundColor);
  expect(dangerBg).toBe('rgb(200, 67, 51)');

  expect(errors).toEqual([]);
});

test('v227: night theme, calculator CTA & 44px close, and trip cross-day search', async ({ page }) => {
  const errors = collectPageErrors(page);
  await installOfflineAppNetwork(page);
  await installFixedDate(page, '2026-10-20T10:00:00+09:00');
  await openApp(page);
  await waitForSyncToSettle(page);

  // Night theme applies dark surface and keeps settings-panel seamless (transparent)
  await page.evaluate(() => { document.documentElement.setAttribute('data-theme', 'night'); });
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe('rgb(17, 24, 34)');
  await page.evaluate(() => { openSettings(); });
  const settingsPanelBg = await page.evaluate(() => getComputedStyle(document.querySelector('#settingsOverlay .settings-panel')).backgroundColor);
  expect(settingsPanelBg).toBe('rgba(0, 0, 0, 0)');
  await page.evaluate(() => { closeSettings(); });

  // Calculator CTA & 44px close
  await page.evaluate(() => {
    closeMemberSelector();
    localStorage.setItem('trip_member', 'Bar');
    memberRegistrationBridge = [
      { id: 'v227-m1', time: '2026-10-18T00:00:00.000Z', member: 'Bar', category: '其他', detail: '[身分註冊]', amountJpy: 0, amountTwd: 0, note: '', participants: '', payMethod: '', recordType: 'identity_registration', targetRecordId: '', deleteReason: '', batchId: '' }
    ];
    openLedgerEntrySheet(true, 'shared');
  });
  await page.locator('#ledgerEntrySheet .ledger-calculator-trigger').first().click();
  await expect(page.locator('#ledgerCalculatorApply.btn.cta')).toBeVisible();
  const closeBox = await page.locator('.ledger-calculator-close').boundingBox();
  expect(closeBox.width).toBeGreaterThanOrEqual(44);
  expect(closeBox.height).toBeGreaterThanOrEqual(44);
  await page.locator('.ledger-calculator-close').click();
  await page.evaluate(() => { closeLedgerEntrySheet(true); });

  // Trip cross-day search
  await page.evaluate(() => { switchView('trip'); });
  await expect(page.locator('#tripSearchInput')).toBeVisible();
  await page.locator('#tripSearchInput').fill('岡山');
  await expect(page.locator('.trip-search-hits .trip-search-hit').first()).toBeVisible();
  await page.locator('.trip-search-hits .trip-search-hit').first().click();
  await expect(page.locator('#tripSearchInput')).toHaveValue('');

  expect(errors).toEqual([]);
});

test('v229: night dark ledger-dashboard, SVG art-off stamp, and ledger budget progress bar', async ({ page }) => {
  const errors = collectPageErrors(page);
  await installOfflineAppNetwork(page);
  await installFixedDate(page, '2026-10-10T10:00:00+09:00');
  await openApp(page);
  await waitForSyncToSettle(page);

  // Ehon art-off renders inline SVG stamp
  await page.evaluate(() => {
    document.documentElement.setAttribute('data-theme', 'ehon');
    lsSet(EHON_ART_KEY, false);
    renderToday();
  });
  await expect(page.locator('#view-today .ehon-art-stamp svg')).toBeVisible();

  // Night theme keeps ledger-dashboard dark and renders budget progress bar
  await page.evaluate(() => {
    closeMemberSelector();
    localStorage.setItem('trip_member', 'Bar');
    memberRegistrationBridge = [
      { id: 'v229-m1', time: '2026-10-18T00:00:00.000Z', member: 'Bar', category: '其他', detail: '[身分註冊]', amountJpy: 0, amountTwd: 0, note: '', participants: '', payMethod: '', recordType: 'identity_registration', targetRecordId: '', deleteReason: '', batchId: '' }
    ];
    document.documentElement.setAttribute('data-theme', 'night');
    switchView('split');
    setLedgerTrack('personal');
  });
  const dashBg = await page.evaluate(() => getComputedStyle(document.querySelector('#view-split .ledger-dashboard')).backgroundColor);
  expect(dashBg).toBe('rgb(17, 24, 34)');

  /* v248:預算併進「整趟花費」卡;沒設預算時只有「＋ 設定預算」鈕,沒有百分比 */
  await expect(page.locator('.ledger-plan-edit')).toHaveText('＋ 設定預算');
  await expect(page.locator('.ledger-plan-pct')).toHaveCount(0);
  await page.locator('.ledger-plan-edit').click();
  await expect(page.locator('#ledgerBudgetSettingsSection')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.locator('#ledgerBudgetPersonalInput').fill('100000');
  await page.locator('#ledgerBudgetSaveBtn').click();
  await page.evaluate(() => closeSettings());
  await expect(page.locator('.ledger-plan-budget')).toHaveText('/ 預算 ¥100,000');
  await expect(page.locator('.ledger-plan-pct')).toHaveText(/^\d+%$/);
  await expect(page.locator('.ledger-plan-meta')).toContainText('還剩');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  // v230: Night theme Plan A recessed inputs (#0f1620) stay distinct from modal/card surface (#192330)
  const nightHierarchy = await page.evaluate(() => {
    openLedgerEntrySheet();
    const sheetBg = getComputedStyle(document.querySelector('.ledger-sheet')).backgroundColor;
    const amountBg = getComputedStyle(document.querySelector('#ledgerAmount')).backgroundColor;
    closeLedgerEntrySheet();
    switchView('trip');
    const tripSearchBg = getComputedStyle(document.querySelector('#tripSearchInput')).backgroundColor;
    switchView('shop');
    const shopSearchBg = getComputedStyle(document.querySelector('#shopSearchInput')).backgroundColor;
    return { sheetBg, amountBg, tripSearchBg, shopSearchBg };
  });
  expect(nightHierarchy.sheetBg).toBe('rgb(25, 35, 48)');
  expect(nightHierarchy.amountBg).toBe('rgb(15, 22, 32)');
  expect(nightHierarchy.tripSearchBg).toBe('rgb(15, 22, 32)');
  expect(nightHierarchy.shopSearchBg).toBe('rgb(15, 22, 32)');

  expect(errors).toEqual([]);
});

test('v232 topbar polish and weather status bar upgrades', async ({ page }) => {
  await installOfflineAppNetwork(page);
  await installFixedDate(page, '2026-10-19T09:30:00+09:00');
  await page.addInitScript(() => {
    localStorage.setItem('trip_member', 'Bar');
    localStorage.setItem('trip_weather_hiroshima', JSON.stringify({
      t: Date.parse('2026-10-19T09:15:00+09:00'),
      data: { city: '廣島', temp: 22, rain: 10, code: 1 }
    }));
  });
  await openApp(page);
  await waitForSyncToSettle(page);
  await page.evaluate(() => { closeMemberSelector(); switchView('today'); });

  const topbarMetrics = await page.evaluate(() => {
    const brand = document.querySelector('.brand');
    const syncTxt = document.getElementById('syncTxt');
    const sim = document.getElementById('simMarker');
    sim.classList.add('on');
    applyTheme('night', { persist: false });
    const hdr = document.querySelector('.hdr');
    return {
      brandPadLeft: getComputedStyle(brand).paddingLeft,
      syncMaxWidth: getComputedStyle(syncTxt).maxWidth,
      simRadius: getComputedStyle(sim).borderRadius,
      nightHdrShadow: getComputedStyle(hdr).boxShadow,
      nightHdrBorderBottom: getComputedStyle(hdr).borderBottomWidth,
    };
  });
  expect(topbarMetrics.brandPadLeft).toBe('0px');
  expect(topbarMetrics.syncMaxWidth).toBe('132px');
  expect(topbarMetrics.simRadius).toBe('999px');
  expect(topbarMetrics.nightHdrShadow).toBe('none');
  expect(topbarMetrics.nightHdrBorderBottom).toBe('1px');

  const metaBtn = page.locator('.today-hero-weather-summary button.today-weather-meta');
  await expect(metaBtn).toContainText('降雨 10%');
  await expect(metaBtn).toContainText('更新於');
  expect(await page.locator('.today-hero-weather-summary .today-hero-summary-label').evaluate(el => getComputedStyle(el).fontSize)).toBe('11px');

  await page.evaluate(() => {
    localStorage.removeItem('trip_weather_hiroshima');
    homeWeatherState = {};
    renderToday();
  });
  const retryBtn = page.locator('.today-weather-retry');
  await expect(retryBtn).toBeVisible();
  expect(await retryBtn.evaluate(el => el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(40);
  await expect(page.locator('.today-weather-message')).toHaveText('暫無資料');

  await page.evaluate(() => { renderInactiveHome(); });
  await expect(page.locator('#syncTxt')).toHaveText('未連接');
  await expect(page.locator('#syncBtn')).toHaveClass(/unlinked/);
});

test('v233 UX polish: trip search clear & highlight, toast wrap, totop split clearance, sticky shopping actions', async ({ page }) => {
  await installOfflineAppNetwork(page);
  await installFixedDate(page, '2026-10-19T09:30:00+09:00');
  await page.addInitScript(() => { localStorage.setItem('trip_member', 'Bar'); });
  await openApp(page);
  await waitForSyncToSettle(page);
  await page.evaluate(() => { closeMemberSelector(); switchView('trip'); });

  const searchInput = page.locator('#tripSearchInput');
  const clearBtn = page.locator('#tripSearchClear');
  await expect(clearBtn).toBeHidden();
  await searchInput.fill('廣島');
  await expect(clearBtn).toBeVisible();
  await expect(page.locator('#view-trip .trip-search-hit mark.search-mark').first()).toBeVisible();

  await searchInput.fill('__NO_SUCH_STOP__');
  await expect(page.locator('#view-trip .trip-search-empty-action button')).toBeVisible();
  await page.locator('#view-trip .trip-search-empty-action button').click();
  await expect(searchInput).toHaveValue('');
  await expect(clearBtn).toBeHidden();

  await page.evaluate(() => { switchView('split'); });
  const splitMetrics = await page.evaluate(() => {
    const toastStyle = getComputedStyle(document.getElementById('toast'));
    const totopRight = parseFloat(getComputedStyle(document.getElementById('totop')).right);
    openShoppingList();
    openShoppingForm('add');
    const shopActionsPos = getComputedStyle(document.querySelector('.shopping-form-actions')).position;
    closeShoppingList();
    return {
      hasViewSplit: document.body.classList.contains('view-split'),
      toastWhiteSpace: toastStyle.whiteSpace,
      totopRight,
      shopActionsPos,
    };
  });
  expect(splitMetrics.hasViewSplit).toBe(true);
  expect(splitMetrics.toastWhiteSpace).toBe('normal');
  /* v262:「↑」改排在「＋」(右 16px、寬 52px)左邊,原本在正上方 138px;實際不重疊由 icons-night-v262 檢查 */
  expect(splitMetrics.totopRight).toBeGreaterThanOrEqual(68);
  expect(splitMetrics.shopActionsPos).toBe('sticky');
});

test('v239 refreshTripSourceConfig updates Ledger Endpoint from TripConfig without clearing local progress', async ({ page }) => {
  const pubId = '2PACX-1vT' + 'a'.repeat(70);
  const oldEndpoint = 'https://script.google.com/macros/s/AKfycbz' + 'b'.repeat(60) + '/exec';
  const newEndpoint = 'https://script.google.com/macros/s/AKfycbz' + 'c'.repeat(60) + '/exec';
  await installOfflineAppNetwork(page);
  await installFixedDate(page, '2026-10-19T09:30:00+09:00');
  await openApp(page);
  await waitForSyncToSettle(page);

  await page.evaluate(({ pubId, oldEndpoint, nextEndpoint }) => {
    closeMemberSelector();
    localStorage.setItem('trip_checks', JSON.stringify({ qa1: true }));
    const sheetSrc = {
      version: 1,
      kind: 'sheet',
      pubId,
      ledgerEndpoint: oldEndpoint,
      tripId: 'sendai-2027',
      tripName: '仙台行',
      startDate: '2027-01-05',
      endDate: '2027-01-09',
      connectedAt: 1
    };
    TripSource.writeSource(localStorage, sheetSrc);
    CURRENT_TRIP_SOURCE = TripSource.readSource(localStorage).record;
    const newCsv = 'Key,Value\nTrip ID,sendai-2027\nTrip Name,仙台五日\nStart Date,2027-01-05\nEnd Date,2027-01-09\nLedger Endpoint,' + nextEndpoint;
    const origFetch = window.fetch;
    window.fetch = (url, opts) => {
      if (String(url).includes('gid=' + SCHEMA.sheets.cfg.gid)) {
        return Promise.resolve(new Response(newCsv, { status: 200, headers: { 'Content-Type': 'text/csv' } }));
      }
      if (String(url).includes('gid=' + SCHEMA.sheets.ledger.gid)) {
        return Promise.resolve(new Response('', { status: 200, headers: { 'Content-Type': 'text/csv' } }));
      }
      return origFetch(url, opts);
    };
    ledgerFastPullReadback = [{ id: 'old-1', title: '神座拉麵', amount: 1225 }];
    syncAll = () => Promise.resolve({ ok: true });
    openSettings('trip');
  }, { pubId, oldEndpoint, nextEndpoint: newEndpoint });

  await expect(page.locator('#refreshTripSourceBtn')).toBeVisible();
  await page.locator('#refreshTripSourceBtn').click();
  await expect(page.locator('#tripEndStatus')).toContainText('已更新試算表設定');

  const after = await page.evaluate(async () => {
    const emptyLedgerResult = await fetchSheet({ key: 'ledger', gid: SCHEMA.sheets.ledger.gid });
    return {
      endpoint: currentLedgerEndpoint(),
      tripName: CURRENT_TRIP_SOURCE.tripName,
      checks: JSON.parse(localStorage.getItem('trip_checks') || '{}'),
      readbackLen: ledgerFastPullReadback.length,
      emptyLedgerHeaderOk: emptyLedgerResult.trim().length >= 5 && parseLedgerSheetCsv(emptyLedgerResult).length === 0,
    };
  });
  expect(after.endpoint).toBe(newEndpoint);
  expect(after.tripName).toBe('仙台五日');
  expect(after.checks.qa1).toBe(true);
  expect(after.readbackLen).toBe(0);
  expect(after.emptyLedgerHeaderOk).toBe(true);
});










