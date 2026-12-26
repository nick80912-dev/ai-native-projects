/* v260 設定頁整理(Bar 2026-12-26 看過對照圖後核准):帳務沒儲存會先問、旅程集中、疑難排解直接列問題、夜航深色紅框按鈕 */
const {test,expect}=require('./support/test');
const {collectPageErrors,installFixedDate,installOfflineAppNetwork,openApp,waitForSyncToSettle}=require('./support/qa-fixture');
test.use({timezoneId:'Asia/Tokyo',viewport:{width:393,height:852}});

test.beforeEach(async({page})=>{
  await installOfflineAppNetwork(page);await installFixedDate(page,'2026-10-10T10:00:00+09:00');await openApp(page);await waitForSyncToSettle(page);
});
const settings=page=>page.locator('#settingsOverlay');
const dialog=page=>page.locator('#ledgerSettingsUnsavedDialog');
const title=page=>page.locator('#settingsTitle');
const back=page=>settings(page).getByRole('button',{name:'返回設定'});
const close=page=>settings(page).getByRole('button',{name:'關閉',exact:true});
const stubPost=(page,ok=true)=>page.evaluate(ok=>{Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>true});window.__posts=[];postLedgerSettings=value=>{window.__posts.push(value);return ok?Promise.resolve({ok:true}):Promise.reject(new Error('伺服器沒有回應'));};},ok);

test('帳務沒有改動時直接離開,有改動時先列出改了什麼',async({page})=>{
  const errors=collectPageErrors(page);
  await page.evaluate(()=>openSettings('ledger'));
  await back(page).click();await expect(title(page)).toHaveText('設定');await expect(dialog(page)).toHaveCount(0);

  await page.evaluate(()=>openSettings('ledger'));
  await page.locator('#ledgerExchangeRate').fill('0.210');   // 數值相同不算改動
  await back(page).click();await expect(title(page)).toHaveText('設定');

  await page.evaluate(()=>openSettings('ledger'));
  await page.locator('#ledgerExchangeRate').fill('0.33');await page.locator('#ledgerBudgetPersonalInput').fill('100000');
  await back(page).click();
  await expect(dialog(page).locator('li')).toHaveText(['匯率 0.21 → 0.33','個人預算上限 未設定 → 100,000']);
  await expect(dialog(page)).toContainText('匯率與結算幣別儲存後全團共用');

  /* 點外面或 Esc = 繼續編輯,輸入還在 */
  await dialog(page).click({position:{x:6,y:6}});await expect(dialog(page)).toHaveCount(0);
  await expect(title(page)).toHaveText('帳務');await expect(page.locator('#ledgerExchangeRate')).toHaveValue('0.33');
  await close(page).click();await expect(dialog(page).getByRole('button',{name:'儲存並關閉'})).toBeFocused();
  await page.keyboard.press('Escape');await expect(dialog(page)).toHaveCount(0);await expect(title(page)).toHaveText('帳務');

  await close(page).click();await dialog(page).getByRole('button',{name:'不儲存'}).click();
  await expect(settings(page)).toHaveCount(0);await expect(dialog(page)).toHaveCount(0);
  expect(await page.evaluate(()=>[currentLedgerSettings().exchangeRate,ledgerBudgetCap(false)])).toEqual([0.21,0]);
  expect(errors).toEqual([]);
});

test('儲存並返回會存下匯率、幣別與預算',async({page})=>{
  await stubPost(page);
  await page.evaluate(()=>openSettings('ledger'));
  await page.locator('#ledgerExchangeRate').fill('0.33');await page.locator('.settings-currency-option[data-currency="TWD"]').click();await page.locator('#ledgerBudgetSharedInput').fill('200000');
  await back(page).click();
  await expect(dialog(page).locator('li')).toHaveText(['匯率 0.21 → 0.33','結算幣別 JPY → TWD','公費預算上限 未設定 → 200,000']);
  await dialog(page).getByRole('button',{name:'儲存並返回'}).click();
  await expect(dialog(page)).toHaveCount(0);await expect(title(page)).toHaveText('設定');
  expect(await page.evaluate(()=>[window.__posts.length,currentLedgerSettings(),ledgerBudgetCap(true)])).toMatchObject([1,{exchangeRate:0.33,defaultCurrency:'TWD'},200000]);
});

test('只改預算時不用網路,存完照原本的動作關閉',async({page})=>{
  await stubPost(page);
  await page.evaluate(()=>{Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>false});openSettings('ledger');});
  await page.locator('#ledgerBudgetPersonalInput').fill('50000');await close(page).click();
  await expect(dialog(page)).toContainText('只存這支手機');
  await dialog(page).getByRole('button',{name:'儲存並關閉'}).click();
  await expect(settings(page)).toHaveCount(0);
  expect(await page.evaluate(()=>[window.__posts.length,ledgerBudgetCap(false)])).toEqual([0,50000]);
});

for(const [name,prepare] of [['離線',page=>page.evaluate(()=>Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>false}))],['雲端沒有回應',page=>stubPost(page,false)]])
test(`${name}存不成時留在帳務頁,輸入都還在`,async({page})=>{
  await prepare(page);
  await page.evaluate(()=>openSettings('ledger'));
  await page.locator('#ledgerExchangeRate').fill('0.33');await page.locator('#ledgerBudgetPersonalInput').fill('70000');
  await back(page).click();await dialog(page).getByRole('button',{name:'儲存並返回'}).click();
  await expect(dialog(page)).toHaveCount(0);await expect(title(page)).toHaveText('帳務');
  await expect(page.locator('#ledgerExchangeRate')).toHaveValue('0.33');await expect(page.locator('#ledgerBudgetPersonalInput')).toHaveValue('70000');
  await expect(page.locator('#settingsOverlay[inert]')).toHaveCount(0);
  expect(await page.evaluate(()=>ledgerBudgetCap(false))).toBe(0);
});

test('分開儲存時,另一邊還沒儲存的輸入會留著',async({page})=>{
  await stubPost(page);
  await page.evaluate(()=>openSettings('ledger'));
  await page.locator('#ledgerExchangeRate').fill('0.33');await page.locator('.settings-currency-option[data-currency="TWD"]').click();await page.locator('#ledgerBudgetPersonalInput').fill('60000');
  await page.locator('#ledgerBudgetSaveBtn').click();
  await expect(page.locator('#ledgerExchangeRate')).toHaveValue('0.33');
  await expect(page.locator('.settings-currency-option[data-currency="TWD"]')).toHaveAttribute('aria-pressed','true');
  await page.locator('#ledgerBudgetSharedInput').fill('90000');
  await settings(page).getByRole('button',{name:'儲存共用設定'}).click();
  await expect(page.locator('.settings-current')).toContainText('0.33');
  await expect(page.locator('#ledgerBudgetSharedInput')).toHaveValue('90000');
  await page.locator('#ledgerBudgetSaveBtn').click();
  expect(await page.evaluate(()=>[currentLedgerSettings().exchangeRate,ledgerBudgetCap(false),ledgerBudgetCap(true)])).toEqual([0.33,60000,90000]);
  await back(page).click();await expect(title(page)).toHaveText('設定');
});

test('旅程群組集中目前旅程、邀請與過往旅程,目前旅程頁先載好 Google 登入',async({page})=>{
  await page.evaluate(()=>{window.__identity=0;loadTripGoogleIdentity=()=>{window.__identity++;return Promise.resolve();};currentPubId=()=>'2PACX-qa';openSettings('root');});
  const group=settings(page).locator('.settings-group').filter({has:page.locator('.settings-group-title',{hasText:/^旅程$/})});
  await expect(group.locator('.settings-row-main')).toHaveText(['目前旅程','邀請旅伴','過往旅程']);
  await group.getByRole('button',{name:/目前旅程/}).click();
  await expect(title(page)).toHaveText('目前旅程');
  expect(await page.evaluate(()=>window.__identity)).toBe(1);
  for(const name of ['重置紀錄','清除並打包旅程'])await expect(settings(page).getByRole('button',{name,exact:true})).toHaveClass(/danger-outline/);
  await expect(settings(page).locator('.settings-info-button')).toHaveText('!');
  await page.evaluate(()=>openSettings('data'));
  await expect(settings(page).locator('.danger-outline')).toHaveCount(0);
  await expect(settings(page).locator('.settings-info-button')).toHaveText(['!','!']);
  await page.evaluate(()=>{localStorage.setItem('trip_lifecycle_state',JSON.stringify({version:1,mode:'inactive',operationId:'x',updatedAt:'2026-10-24T00:00:00Z'}));openSettings('trip');});
  await expect(settings(page)).toContainText('目前沒有進行中的旅程');
});

test('長旅程名稱在 320px 不會撐開主頁',async({page})=>{
  await page.setViewportSize({width:320,height:700});
  await page.evaluate(()=>{tripName=()=>'仙台山形藏王銀山溫泉八天七夜親子賞雪大旅行';openSettings('root');});
  const box=await page.evaluate(()=>{const p=document.querySelector('.settings-panel'),r=[...p.querySelectorAll('.settings-row')].find(x=>x.innerText.includes('目前旅程'));return {panel:p.scrollWidth<=p.clientWidth,row:r.scrollWidth<=r.clientWidth,title:r.querySelector('.settings-row-main b').getClientRects().length};});
  expect(box).toEqual({panel:true,row:true,title:1});
});

test('疑難排解直接列出問題,重新同步後就消失',async({page})=>{
  await page.evaluate(()=>{ledgerRepository.pendingCount=()=>2;currentLedgerBacklog=()=>({pending:2,bridge:0,testMode:false});openSettings('troubleshoot');});
  const issues=settings(page).locator('.settings-issue');
  await expect(issues).toHaveCount(2);
  await expect(issues.nth(0)).toContainText('行程資料沒有更新');await expect(issues.nth(0)).toContainText('沿用手機裡的資料');
  await expect(issues.nth(1)).toContainText('2 筆團體帳還沒送出');
  await page.evaluate(()=>{syncAll=show=>{window.__sync=show;localStorage.removeItem(SNAPSHOT_FAILURE_KEY);CURRENT_SNAPSHOT=Object.assign({},CURRENT_SNAPSHOT,{source:'online'});return Promise.resolve({ok:true});};retryLedgerQueueSync=()=>{currentLedgerBacklog=()=>({pending:0,bridge:0,testMode:false});return Promise.resolve();};});
  await issues.nth(0).getByRole('button',{name:'重新同步'}).click();
  await expect(issues).toHaveCount(1);expect(await page.evaluate(()=>window.__sync)).toBe(true);
  await issues.getByRole('button',{name:'重新送出'}).click();
  await expect(issues).toHaveCount(0);await expect(settings(page)).not.toContainText('需要處理');
  await expect(settings(page).getByRole('button',{name:/資料與照片狀態/})).toContainText('資料狀態正常');
});

test('紅框按鈕在每個主題都讀得清楚,連接 Google Drive 不貼著文字',async({page})=>{
  const ratios=await page.evaluate(()=>Object.keys(THEME_REGISTRY).map(theme=>{
    applyTheme(theme,{persist:false});openSettings('trip');
    const rgb=text=>{const c=document.createElement('canvas').getContext('2d');c.fillStyle=text;c.fillRect(0,0,1,1);return [...c.getImageData(0,0,1,1).data];};
    const lum=c=>{const v=c.slice(0,3).map(x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4);});return .2126*v[0]+.7152*v[1]+.0722*v[2];};
    const el=document.querySelector('#settingsOverlay .danger-outline');let node=el,bg;
    do{bg=rgb(getComputedStyle(node).backgroundColor);node=node.parentElement;}while(node&&bg[3]<250);
    const a=lum(rgb(getComputedStyle(el).color)),b=lum(bg);return [theme,(Math.max(a,b)+.05)/(Math.min(a,b)+.05)];
  }));
  expect(ratios).toHaveLength(7);
  for(const [theme,ratio] of ratios)expect(ratio,theme).toBeGreaterThanOrEqual(4.5);
  await page.evaluate(()=>openSettings('past'));
  const gap=await page.evaluate(()=>{const b=document.querySelector('#settingsOverlay .past-trip-connect');return b.getBoundingClientRect().top-b.previousElementSibling.getBoundingClientRect().bottom;});
  expect(gap).toBeGreaterThanOrEqual(8);
});
