const {test,expect}=require('./support/test');
const {installFixedDate,installOfflineAppNetwork,openApp,waitForSyncToSettle}=require('./support/qa-fixture');
const {contrastAudit}=require('./support/contrast-audit');

/* v264(Bar 2026-12-29 看過對照圖後核准第 1–6 項):行前準備
   1 內建五項不因試算表有項目而消失 2 顯示說明 3 打到一半的字不被清掉 4 × 可復原 5 過期標示 6 完成的收成一列 */
test.use({timezoneId:'Asia/Tokyo',viewport:{width:390,height:844}});
const BASE=['護照效期確認（6 個月以上）','Visit Japan Web 填寫並截圖 QR','日本 eSIM / 漫遊開通','日幣現金與海外回饋信用卡','行動電源（隨身手提，勿託運）'];
const CSV=['類型,項目,說明,期限','待辦,駕照日文譯本,監理站辦，帶身分證,10/1','待辦,買網卡,,10/12','待辦,訂租車,,2026-09-30','行李,護照影本,放一份在行李箱,'].join('\n');

async function boot(page){
  await installOfflineAppNetwork(page);
  await installFixedDate(page,'2026-10-10T10:00:00+09:00');
  await openApp(page);
  await waitForSyncToSettle(page);
}
const useSheet=(page,csv)=>page.evaluate(csv=>{
  localStorage.setItem(PREP_ITEMS_KEY,JSON.stringify({version:1,sourceKey:currentTripSourceKey(),items:parsePrepChecklistCsv(csv).items}));
  switchView('today');renderToday();
},csv);
const row=(page,text)=>page.locator('#view-today .pretrip-checklist-row',{hasText:text});
const pill=page=>page.locator('#view-today .pretrip-checklist-pill');

test('試算表有自己的項目時，內建五項仍在「出國提醒」，說明顯示在項目下面',async({page})=>{
  await boot(page);
  await page.evaluate(()=>{switchView('today');togglePrepItem('passport',true);});
  await useSheet(page,'類型,項目,說明,期限\n交通,駕照譯本,,\n衣物,厚外套,,');
  await expect(pill(page)).toHaveText('已完成 1 / 7');
  await page.locator('.pretrip-checklist-done').click();
  for(const title of [...BASE,'駕照譯本','厚外套'])await expect(row(page,title)).toHaveCount(1);
  await useSheet(page,CSV);
  await expect(page.locator('.pretrip-checklist-section')).toHaveText(['待辦','出國提醒','行李']);
  await expect(row(page,'駕照日文譯本').locator('small')).toHaveText('監理站辦，帶身分證');
  await expect(row(page,'護照影本').locator('small')).toHaveText('放一份在行李箱');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('過期只標還沒完成的；沒寫年份時依出發日推算',async({page})=>{
  await boot(page);
  await useSheet(page,CSV);
  await expect(page.locator('.pretrip-checklist-late')).toHaveText(['已過期 10/1','已過期 9/30']);
  await expect(row(page,'買網卡')).toContainText('10/12 前');
  await row(page,'訂租車').locator('input').click();
  await expect(page.locator('.pretrip-checklist-late')).toHaveText(['已過期 10/1']);
  const cases=await page.evaluate(()=>{
    const at=(start,today,item)=>{DB.cfg.startdate=start;appNow=()=>new Date(today+'T10:00:00+09:00');return prepDueIsLate(item);};
    return {
      /* 2028-01-01 出發、12/20 到期 = 2027-12-20,一年前還沒過期 */
      yearBefore:at('2028-01-01','2026-12-29',{due:'12/20'}),
      after:at('2028-01-01','2027-12-21',{due:'12/20'}),
      sameDay:at('2028-01-01','2027-12-20',{due:'12/20'}),
      explicitYear:at('2028-01-01','2026-12-29',{due:'12/20',dueYear:2026}),
      leapDay:at('2028-03-10','2028-03-01',{due:'2/29'}),
      freeText:at('2028-01-01','2027-12-31',{due:'出發前'}),
      noStart:at('','2027-12-31',{due:'12/20'})
    };
  });
  expect(cases).toEqual({yearBefore:false,after:true,sameDay:false,explicitYear:true,leapDay:true,freeText:false,noStart:false});
});

test('完成的收成一列，點開可以取消勾選',async({page})=>{
  await boot(page);
  await useSheet(page,CSV);
  await expect(page.locator('.pretrip-checklist-done')).toHaveCount(0);
  await row(page,'買網卡').locator('input').click();
  const fold=page.locator('.pretrip-checklist-done');
  await expect(fold).toHaveText('已完成 1 項');
  await expect(fold).toHaveAttribute('aria-expanded','false');
  expect((await fold.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await expect(row(page,'買網卡')).toHaveCount(0);
  await fold.click();
  await expect(row(page,'買網卡').locator('input')).toBeChecked();
  await row(page,'買網卡').locator('input').click();
  await expect(fold).toHaveCount(0);
  await expect(row(page,'買網卡').locator('input')).not.toBeChecked();
  await expect(pill(page)).toHaveText('已完成 0 / 9');
});

test('× 移除後可以復原，順序與勾選不變；內建提醒移除後重開仍不顯示',async({page})=>{
  await boot(page);
  await useSheet(page,CSV);
  await page.evaluate(()=>{for(const t of ['換日幣','常備藥','雨傘']){document.getElementById('pretripCardAddInput').value=t;addPrepCustom('pretripCardAddKind','pretripCardAddInput');}});
  await expect(row(page,'買網卡').locator('.pretrip-checklist-del')).toHaveCount(0);
  await row(page,'常備藥').locator('.pretrip-checklist-del').click();
  await expect(row(page,'常備藥')).toHaveCount(0);
  await expect(page.locator('#toast')).toContainText('已移除「常備藥」');
  await page.locator('#toast .toast-action').click();
  await expect(row(page,'常備藥')).toHaveCount(1);
  expect(await page.evaluate(()=>readPrepState().custom.map(c=>c.title))).toEqual(['換日幣','常備藥','雨傘']);

  await row(page,'eSIM').locator('.pretrip-checklist-del').click();
  await expect(row(page,'eSIM')).toHaveCount(0);
  await page.locator('#toast .toast-action').click();
  await expect(row(page,'eSIM')).toHaveCount(1);
  await row(page,'eSIM').locator('.pretrip-checklist-del').click();
  await page.evaluate(()=>renderToday());
  await expect(row(page,'eSIM')).toHaveCount(0);
  await expect(row(page,'Visit Japan Web')).toHaveCount(1);
});

test('勾選或背景重畫時，新增欄打到一半的字與分類都留著；選字中不重畫',async({page})=>{
  await boot(page);
  await useSheet(page,CSV);
  const input=page.locator('#pretripCardAddInput'),kind=page.locator('#pretripCardAddKind');
  await kind.selectOption('pack');
  await input.fill('摺疊雨');
  await page.evaluate(()=>renderToday());
  await expect(input).toHaveValue('摺疊雨');
  await expect(input).toBeFocused();
  await row(page,'買網卡').locator('input').click();
  await expect(input).toHaveValue('摺疊雨');
  await expect(kind).toHaveValue('pack');

  await input.focus();
  const kept=await page.evaluate(()=>{
    const el=document.getElementById('pretripCardAddInput');window.__el=el;
    el.dispatchEvent(new CompositionEvent('compositionstart',{bubbles:true}));renderToday();
    return document.getElementById('pretripCardAddInput')===el;
  });
  expect(kept).toBe(true);
  await page.evaluate(()=>window.__el.dispatchEvent(new CompositionEvent('compositionend',{bubbles:true})));
  await expect.poll(()=>page.evaluate(()=>document.getElementById('pretripCardAddInput')!==window.__el)).toBe(true);
  await expect(input).toHaveValue('摺疊雨');

  await page.locator('.pretrip-checklist-add .btn').click();
  await expect(input).toHaveValue('');
  await expect(row(page,'摺疊雨')).toHaveCount(1);
});

test('七個主題都看得清楚',async({page})=>{
  await boot(page);
  await useSheet(page,CSV);
  await row(page,'買網卡').locator('input').click();
  await page.locator('.pretrip-checklist-done').click();
  await page.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important}'});
  for(const theme of ['ocean','ivory','wisteria','cedar','tea','ehon','night']){
    await page.evaluate(t=>applyTheme(t,{persist:false}),theme);
    expect((await page.evaluate(contrastAudit)).filter(x=>/pretrip/.test(x)),theme).toEqual([]);
  }
});
