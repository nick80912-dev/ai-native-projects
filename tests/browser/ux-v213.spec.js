/* v213 日常操作手感與換旅程整理驗證（S1, S3, T1, M1, M2, L1, L2, L3） */
const {test,expect}=require('./support/test');
const {installOfflineAppNetwork,installFixedDate,openApp,waitForSyncToSettle,collectPageErrors}=require('./support/qa-fixture');

test.use({timezoneId:'Asia/Tokyo'});

test('v213 T1: clicking time or row body in Today list opens the stop in Trip view',async({page})=>{
  const errors=collectPageErrors(page);
  await installOfflineAppNetwork(page);
  await installFixedDate(page,'2026-10-20T12:00:00+09:00');
  await openApp(page);
  await waitForSyncToSettle(page);
  await page.evaluate(()=>{localStorage.setItem('trip_today_mode','"list"');switchView('today');renderToday();});
  /* v261:已過的站收成一列,改點看得到的列 */
  await expect(page.locator('#view-today .today-list-row:visible').first()).toBeVisible();
  /* 點時間欄也直接進該站行程頁 */
  await page.locator('#view-today .today-list-row:visible').nth(1).locator('.today-list-time').click();
  await expect(page.locator('#view-trip')).toHaveClass(/active/);
  expect(errors).toEqual([]);
});

test('v213 M1 & M2: shopping list search/target chips (>=6 items) and done unlinked batch-ledger shortcut',async({page})=>{
  const errors=collectPageErrors(page);
  await installOfflineAppNetwork(page);
  await openApp(page);
  await waitForSyncToSettle(page);
  await page.evaluate(()=>{
    memberRegistrationBridge.push({id:'v213-member',time:'2026-10-18T00:00:00.000Z',member:'Bar',recordType:'identity_registration'});
    const items=[
      {name:'眼藥水',unit:'瓶',done:false,allocations:[{target:'自己',quantity:2}]},
      {name:'白桃果醬',unit:'罐',done:false,allocations:[{target:'Jane',quantity:1}]},
      {name:'合力他命',unit:'盒',done:false,allocations:[{target:'媽媽',quantity:1}]},
      {name:'抹茶餅乾',unit:'盒',done:false,allocations:[{target:'Jane',quantity:2}]},
      {name:'帆布包',unit:'個',done:false,allocations:[{target:'自己',quantity:1}]},
      {name:'護唇膏',unit:'支',done:false,allocations:[{target:'媽媽',quantity:3}]},
      {name:'已買未記帳A',unit:'個',done:true,allocations:[{target:'自己',quantity:1}]},
      {name:'已買未記帳B',unit:'盒',done:true,allocations:[{target:'Jane',quantity:1}]}
    ];
    items.forEach(it=>{
      const created=shoppingListStore.add({name:it.name,unit:it.unit,allocations:it.allocations});
      if(it.done)shoppingListStore.update(created.id,{done:true,completedAt:'2026-10-20T05:00:00.000Z'});
    });
    openShoppingList();
  });
  /* M1: 6 個待買項目顯示搜尋欄與對象篩選 chip */
  await expect(page.locator('#shoppingListSearch')).toBeVisible();
  await page.locator('.shopping-target-chips button',{hasText:'Jane'}).click();
  await expect(page.locator('#shoppingListDynamicBody')).toContainText('白桃果醬');
  await expect(page.locator('#shoppingListDynamicBody')).toContainText('抹茶餅乾');
  await expect(page.locator('#shoppingListDynamicBody')).not.toContainText('眼藥水');
  /* 搜尋原地更新且不掉焦點，點 × 清除 */
  await page.locator('.shopping-target-chips button',{hasText:'全部'}).click();
  await page.locator('#shoppingListSearch').fill('果醬');
  await expect(page.locator('#shoppingListDynamicBody')).toContainText('白桃果醬');
  await expect(page.locator('#shoppingListDynamicBody')).not.toContainText('合力他命');
  await expect(page.locator('#shoppingListSearchClear')).toBeVisible();
  await page.locator('#shoppingListSearchClear').click();
  await expect(page.locator('#shoppingListSearch')).toHaveValue('');
  await expect(page.locator('#shoppingListDynamicBody')).toContainText('合力他命');

  /* M2: 切到「已買」分頁，看到「還有 2 項已買尚未記帳」並點「一次記帳」開多品項表單 */
  await page.getByRole('button',{name:'已買',exact:true}).click();
  await expect(page.locator('#shoppingUnlinkedBar')).toContainText('還有 2 項已買尚未記帳');
  await page.locator('#shoppingUnlinkedBar button',{hasText:'一次記帳'}).click();
  await expect(page.locator('#ledgerEntrySheet')).toBeVisible();
  const names=await page.locator('#ledgerEntrySheet input[id^="ledgerItemName_"]').evaluateAll(els=>els.map(e=>e.value));
  expect(names).toEqual(['已買未記帳A','已買未記帳B']);
  expect(errors).toEqual([]);
});

test('v213 L1, L2 & L3: unsaved entry guard, history search clear button, and clickable rate pill',async({page})=>{
  const errors=collectPageErrors(page);
  await installOfflineAppNetwork(page);
  await openApp(page);
  await waitForSyncToSettle(page);
  await page.evaluate(()=>{
    memberRegistrationBridge.push({id:'v213-member',time:'2026-10-18T00:00:00.000Z',member:'Bar',recordType:'identity_registration'});
    closeMemberSelector();
    personalLedgerRepository.add({id:'qa-p1',time:'2026-10-19T05:00:00.000Z',member:'Bar',category:'餐飲',detail:'尾道拉麵',amountJpy:1200,amountTwd:252,note:'',payMethod:'現金',isProxy:false,proxyTarget:'',inputCurrency:'JPY',isTaxFree:false,priceMode:'included',taxRate:10,couponAmount:0,batchId:'',storeName:'拉麵店',replacesRecordId:''});
    switchView('split');
    setLedgerTrack('personal');
  });

  /* L3: 首頁匯率膠囊可點擊直達「設定 → 帳務」 */
  const ratePill=page.locator('#ledgerPendingStatus');
  await expect(ratePill).toBeVisible();
  await expect(ratePill).toBeEnabled();
  await ratePill.click();
  await expect(page.locator('#settingsOverlay')).toBeVisible();
  await expect(page.locator('#settingsTitle')).toHaveText('帳務');
  await page.getByRole('button',{name:'關閉',exact:true}).click();

  /* L1: 空白表單點 × 直接關閉；填寫內容後點 × 跳防誤關確認 */
  await page.getByRole('button',{name:'新增消費'}).click();
  await expect(page.locator('#ledgerEntrySheet')).toBeVisible();
  await page.locator('#ledgerEntrySheet .settings-close').click();
  await expect(page.locator('#ledgerEntrySheet')).toHaveCount(0);

  await page.getByRole('button',{name:'新增消費'}).click();
  await page.locator('#ledgerAmount').fill('1500');
  await page.locator('#ledgerEntrySheet .settings-close').click();
  await expect(page.locator('#ledgerCloseConfirmDialog')).toBeVisible();
  await page.getByRole('button',{name:'繼續編輯'}).click();
  await expect(page.locator('#ledgerCloseConfirmDialog')).toHaveCount(0);
  await expect(page.locator('#ledgerAmount')).toHaveValue('1500');
  await page.locator('#ledgerEntrySheet .settings-close').click();
  await page.getByRole('button',{name:'放棄並關閉'}).click();
  await expect(page.locator('#ledgerEntrySheet')).toHaveCount(0);

  /* L2: 分帳完整紀錄搜尋框補 × 清除鈕 */
  await page.evaluate(()=>showLedgerFullList());
  await expect(page.locator('#ledgerHistorySearch')).toBeVisible();
  await expect(page.locator('#ledgerHistorySearchClear')).toBeHidden();
  await page.locator('#ledgerHistorySearch').fill('拉麵');
  await expect(page.locator('#ledgerHistorySearchClear')).toBeVisible();
  await page.locator('#ledgerHistorySearchClear').click();
  await expect(page.locator('#ledgerHistorySearch')).toHaveValue('');
  await expect(page.locator('#ledgerHistorySearchClear')).toBeHidden();
  expect(errors).toEqual([]);
});

test('v213 S1 & S3: archive completion stays on inactive home without pending join; connect preview shows Apps Script & receipt status',async({page})=>{
  const errors=collectPageErrors(page);
  await installOfflineAppNetwork(page);
  await openApp(page);
  await waitForSyncToSettle(page);
  /* S1: 沒有旅伴邀請連結時，封存完成停在完成頁不強制彈出連接新旅程 */
  await page.evaluate(()=>{
    localStorage.removeItem('tp_join_pending');
    tripFlow=()=>({end:async()=>{TripLifecycle.writeState(localStorage,{mode:'complete',archiveId:'qa-arch-1'});return {ok:true};}});
    openSettings('trip');
  });
  await page.evaluate(()=>finishTripEnd(true));
  await expect(page.locator('.trip-inactive-card')).toBeVisible();
  await expect(page.locator('#settingsOverlay')).toHaveCount(0);

  /* S3: renderConnectTripDetails 顯示分帳程式版本與收據辨識狀態 */
  const html=await page.evaluate(()=>renderConnectTripDetails({
    currency:'JPY',exchangeRate:'0.21',settlementCurrency:'JPY',
    scriptVersion:'2026-11-19',scriptUpToDate:true,receiptRecognition:true,
    optional:{weather:true,checklist:true,flights:false},warnings:[]
  }));
  expect(html).toContain('分帳程式');
  expect(html).toContain('最新版（2026-11-19）');
  expect(html).toContain('收據辨識');
  expect(html).toContain('已啟用');
  expect(errors).toEqual([]);
});
