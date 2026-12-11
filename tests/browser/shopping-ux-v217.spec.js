/* v217 採買頁面與清單全面升級（P2–P8） */
const { test, expect } = require('./support/test');
const {
  installOfflineAppNetwork,
  installFixedDate,
  openApp,
  waitForSyncToSettle,
  collectPageErrors,
} = require('./support/qa-fixture');

test.use({ timezoneId: 'Asia/Tokyo' });

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

test('v217 P2 & P3: mall must/tax-free filters, floor search, and 1-tap add to shopping list from wants', async ({ page }) => {
  const errors = collectPageErrors(page);
  await installOfflineAppNetwork(page);
  await installFixedDate(page, '2026-10-18T10:00:00+09:00');
  await openApp(page);
  await waitForSyncToSettle(page);

  await page.evaluate(() => {
    localStorage.removeItem('trip_shop_wants');
    localStorage.removeItem('trip_shopping_list');
    switchView('shop');
  });

  // P2: quick tag filter buttons exist and filter stores
  const tagBar = page.locator('#shopTagFilterBar');
  await expect(tagBar).toBeVisible();
  const mustBtn = tagBar.locator('button', { hasText: '只看必逛' });
  const taxBtn = tagBar.locator('button', { hasText: '只看免稅' });
  await expect(mustBtn).toHaveAttribute('aria-pressed', 'false');

  await mustBtn.click();
  await expect(mustBtn).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.shop-tag-summary')).toBeVisible();
  const mustOnlyOk = await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('#shopResults .store-row'));
    return rows.length > 0 && rows.every((r) => !!r.querySelector('.st-must'));
  });
  expect(mustOnlyOk).toBe(true);

  // Reset tag filters
  await tagBar.locator('button', { hasText: '重設' }).click();
  await expect(mustBtn).toHaveAttribute('aria-pressed', 'false');

  // P2: search matches floor string
  const sampleFloor = await page.evaluate(() => {
    const m = shopMalls().find((x) => x.stores.some((s) => s.floor));
    return m.stores.find((s) => s.floor).floor;
  });
  await page.evaluate((fl) => { shopQ(fl); renderShopResults(); }, sampleFloor);
  expect(await page.locator('#shopResults .store-row').count()).toBeGreaterThan(0);
  await page.evaluate(() => { clearShopSearch(); });

  // P3: seed 1 wanted store, switch to wants tab, click ＋清單
  const seeded = await page.evaluate(() => {
    const malls = shopMalls();
    const mall = malls.find((m) => m.stores.length > 0);
    const mi = malls.indexOf(mall);
    const store = mall.stores[0];
    const key = shopWantStoreKey(mall.place, mi, store);
    lsSet('trip_shop_wants', { [key]: true });
    setShopPlaceFilter('wants');
    return { storeName: store.name, expectedStopRef: shoppingStopRefForMall(mall.place.placeId) };
  });

  const addBtn = page.locator('#shopResults .store-add-list-btn').first();
  await expect(addBtn).toBeVisible();
  await addBtn.click();

  await expect(page.locator('#shoppingFormSheet')).toBeVisible();
  await expect(page.locator('#shoppingNote')).toHaveValue(seeded.storeName + ' 購買');
  if (seeded.expectedStopRef) {
    await expect(page.locator('#shoppingStopRef')).toHaveValue(seeded.expectedStopRef);
  }
  expect(errors).toEqual([]);
});

test('v217 P4, P6, P7 & P8: tab counts, <6 target chips with Self, note field, done sorting/grouping, and backdrop close', async ({ page }) => {
  const errors = collectPageErrors(page);
  await installOfflineAppNetwork(page);
  await installFixedDate(page, '2026-10-20T18:00:00+09:00');
  await openApp(page);
  await waitForSyncToSettle(page);

  await page.evaluate(() => {
    localStorage.removeItem('trip_shopping_list');
    memberRegistrationBridge.push({ id: 'v217-m', time: '2026-10-18T00:00:00.000Z', member: 'Bar', recordType: 'identity_registration' });
    // Only 2 pending items (below old >=6 threshold): 1 self (target:''), 1 proxy ('媽媽')
    shoppingListStore.add({
      name: '肌研化妝水',
      note: '藍色清爽型 170ml・預算 ¥1,200 內',
      category: '必買',
      unit: '瓶',
      allocations: [{ target: '', quantity: 1 }],
    });
    shoppingListStore.add({
      name: '萩之月禮盒',
      note: '12入裝',
      category: '伴手禮',
      unit: '盒',
      allocations: [{ target: '媽媽', quantity: 2 }],
    });
    // 3 done items with distinct completedAt timestamps, one linked to personal ledger
    const linkedDone = shoppingListStore.add({
      name: '休足時間',
      note: '18片裝',
      unit: '盒',
      allocations: [{ target: '', quantity: 1 }],
    });
    const pRec = personalLedgerRepository.add({
      id: 'v217-p1', time: '2026-10-19T08:00:00.000Z', member: 'Bar', category: '購物',
      detail: '休足時間', amountJpy: 780, amountTwd: 164, note: '', payMethod: '現金',
      isProxy: false, proxyTarget: '', inputCurrency: 'JPY', isTaxFree: false,
      priceMode: 'included', taxRate: 10, couponAmount: 0, batchId: '', storeName: '', replacesRecordId: ''
    });
    shoppingListStore.update(linkedDone.id, {
      done: true,
      completedAt: '2026-10-19T09:00:00.000Z',
      allocations: [{
        allocationId: linkedDone.allocations[0].allocationId,
        target: '',
        quantity: 1,
        ledgerLinks: [{ version: 1, track: 'personal', testMode: false, recordId: pRec.id, batchId: '', linkedAt: '2026-10-19T09:05:00.000Z', releasedAt: '' }]
      }]
    });
    const olderUnlinked = shoppingListStore.add({
      name: '牛舌禮盒',
      note: '常溫厚切鹽味',
      unit: '盒',
      allocations: [{ target: '小美', quantity: 1 }, { target: '媽媽', quantity: 1 }],
    });
    shoppingListStore.update(olderUnlinked.id, { done: true, completedAt: '2026-10-20T05:00:00.000Z' });
    const newestUnlinked = shoppingListStore.add({
      name: '毛豆餅乾',
      note: '限定款',
      unit: '盒',
      allocations: [{ target: '媽媽', quantity: 2 }],
    });
    shoppingListStore.update(newestUnlinked.id, { done: true, completedAt: '2026-10-20T08:30:00.000Z' });
    openShoppingList();
  });

  // P4: segment buttons show counts visually while preserving exact role names
  await expect(page.locator('.shopping-list-segment').getByRole('button', { name: '待買', exact: true })).toContainText('(2)');
  await expect(page.locator('.shopping-list-segment').getByRole('button', { name: '已買', exact: true })).toContainText('(3)');

  // P4: target chips appear even with only 2 items, and include 「自己」
  const chips = page.locator('.shopping-target-chips button');
  await expect(chips).toHaveCount(3); // 全部, 自己, 媽媽
  await chips.filter({ hasText: '自己' }).click();
  await expect(page.locator('#shoppingListDynamicBody')).toContainText('肌研化妝水');
  await expect(page.locator('#shoppingListDynamicBody')).not.toContainText('萩之月禮盒');
  await chips.filter({ hasText: '全部' }).click();

  // P7: note renders on card and in detail, and exports in personalStateJson v12
  await expect(page.locator('.shopping-item-note').first()).toContainText('藍色清爽型 170ml');
  const exportCheck = await page.evaluate(() => {
    const parsed = JSON.parse(personalStateJson());
    const found = parsed.shoppingItems.find((i) => i.name === '肌研化妝水');
    return { version: parsed.version, note: found && found.note };
  });
  expect(exportCheck).toEqual({ version: 12, note: '藍色清爽型 170ml・預算 ¥1,200 內' });

  // P8: open detail, check note row, click backdrop to close
  await page.locator('.shopping-item-body', { hasText: '肌研化妝水' }).click();
  const detailOverlay = page.locator('#shoppingItemDetail');
  await expect(detailOverlay).toBeVisible();
  await expect(detailOverlay).toContainText('藍色清爽型 170ml・預算 ¥1,200 內');
  await detailOverlay.click({ position: { x: 10, y: 10 } });
  await expect(detailOverlay).toHaveCount(0);

  // P6: Done tab sorted latest first + group by person + unlinked only
  await page.locator('.shopping-list-segment').getByRole('button', { name: '已買', exact: true }).click();
  const latestOrder = await page.locator('#shoppingListDynamicBody .shopping-item-body strong').allTextContents();
  expect(latestOrder).toEqual(['毛豆餅乾', '牛舌禮盒', '休足時間']);

  // Group by person
  await page.locator('.shopping-done-views button', { hasText: '依對象分組' }).click();
  const groupTitles = await page.locator('#shoppingListDynamicBody .shopping-group-title').allTextContents();
  expect(groupTitles[0]).toContain('自己');
  expect(groupTitles.some((t) => t.includes('媽媽'))).toBe(true);
  expect(groupTitles.some((t) => t.includes('小美'))).toBe(true);

  // Unlinked only hides linked item (休足時間)
  await page.locator('.shopping-done-views button', { hasText: '僅未記帳' }).click();
  await expect(page.locator('#shoppingListDynamicBody')).toContainText('毛豆餅乾');
  await expect(page.locator('#shoppingListDynamicBody')).toContainText('牛舌禮盒');
  await expect(page.locator('#shoppingListDynamicBody')).not.toContainText('休足時間');
  expect(errors).toEqual([]);
});

test('v217 P5: card & form photo thumbnail previews open photo viewer in 1 tap', async ({ page }) => {
  const errors = collectPageErrors(page);
  await installOfflineAppNetwork(page);
  await openApp(page);
  await waitForSyncToSettle(page);

  await page.evaluate(() => {
    localStorage.removeItem('trip_shopping_list');
    shoppingListStore.add({ id: 'thumb-item', name: '眼藥水包裝照', unit: '盒', allocations: [{ target: '', quantity: 1 }] });
    openShoppingList();
    startShoppingEdit('thumb-item', 'list');
  });

  await page.locator('#shoppingPhotoInput').setInputFiles({
    name: 'eye.png',
    mimeType: 'image/png',
    buffer: TINY_PNG,
  });

  // Form shows thumbnail preview
  const formThumb = page.locator('#shoppingFormSheet .shopping-photo-form-preview .shopping-photo-thumb');
  await expect(formThumb).toBeVisible();
  await page.waitForFunction(() => {
    const img = document.querySelector('#shoppingFormSheet .shopping-photo-thumb img');
    return !!img && !img.hidden && /^blob:/.test(img.getAttribute('src') || '');
  });

  // Save form, verify card thumbnail renders and opens viewer directly in 1 tap
  await page.locator('#shoppingFormSheet button[type="submit"]').click();
  const cardThumb = page.locator('[data-shopping-item-id="thumb-item"] .shopping-photo-thumb');
  await expect(cardThumb).toBeVisible();
  await page.waitForFunction(() => {
    const img = document.querySelector('[data-shopping-item-id="thumb-item"] .shopping-photo-thumb img');
    return !!img && !img.hidden && /^blob:/.test(img.getAttribute('src') || '');
  });

  await cardThumb.click();
  await expect(page.locator('#shoppingPhotoViewer')).toBeVisible();
  await expect(page.locator('#shoppingItemDetail')).toHaveCount(0);
  expect(errors).toEqual([]);
});
