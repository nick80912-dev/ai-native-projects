/* v254(Bar 2026-12-21 看過對照圖後核准「Confirm」):按鈕與視窗統一。
   1. 新增採買項目和新增消費同一種視窗:從標題列下方開始、沒有中間那層卡片、沒有「取消」(用 × 關閉)、「儲存」整排。
   2. 結清確認的「取消」改成沒有外框的灰字。
   3. 資料與版本:備份／還原只留「下載備份」「還原…」,按「還原…」再選來源;「複製備份 JSON」改成小連結。
   4. 選成員、診斷面板按鈕圓角 14;採買「幫誰買」的「新增」改實線框。 */
const {test,expect}=require('./support/test');
const {installFixedDate,installOfflineAppNetwork,openApp,waitForSyncToSettle}=require('./support/qa-fixture');
test.use({timezoneId:'Asia/Tokyo',viewport:{width:390,height:844}});
const THEMES=['ocean','ivory','wisteria','cedar','tea','ehon','night'];

async function setup(page,theme){
  await installOfflineAppNetwork(page);
  await page.addInitScript(()=>{localStorage.setItem('trip_member','Bar');});
  await installFixedDate(page,'2026-10-20T11:30:00+09:00');
  await openApp(page);await waitForSyncToSettle(page);
  await page.evaluate(t=>{
    const reg=(id,m)=>({id,time:'2026-10-18T00:00:00.000Z',member:m,category:'其他',detail:'[身分註冊]',amountJpy:0,amountTwd:0,note:'',participants:'',payMethod:'',recordType:'identity_registration'});
    DB.ledger=[reg('r1','Bar'),reg('r2','Jane'),reg('r3','媽媽')];
    try{closeMemberSelector();}catch(e){}
    applyTheme(t,{persist:false});
  },theme||'ocean');
}
const contrast=(page,selector)=>page.evaluate(sel=>{
  const el=document.querySelector(sel);
  const lum=c=>{const m=c.match(/[\d.]+/g).map(Number).slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);});return .2126*m[0]+.7152*m[1]+.0722*m[2];};
  let bg=el;while(bg&&/rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(bg).backgroundColor))bg=bg.parentElement;
  const a=lum(getComputedStyle(el).color),b=lum(getComputedStyle(bg).backgroundColor);
  return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
},selector);

test('新增採買項目和新增消費同一種視窗，沒有「取消」，「儲存」整排',async({page})=>{
  await setup(page);
  await page.evaluate(()=>{switchView('split');openLedgerEntrySheet();});
  const ledgerMax=await page.evaluate(()=>getComputedStyle(document.querySelector('.ledger-sheet')).maxHeight);
  await page.evaluate(()=>{closeLedgerEntrySheet();switchView('shop');openShoppingForm('add');});
  const sheet=page.locator('#shoppingFormSheet');
  await expect(sheet).toBeVisible();
  const shape=await page.evaluate(()=>{
    const s=document.querySelector('.shopping-form-sheet'),f=s.querySelector('.shopping-form'),cs=getComputedStyle(f);
    const save=[...s.querySelectorAll('.shopping-form-main-actions button')].map(b=>{const r=b.getBoundingClientRect();return {t:b.textContent.trim(),x:Math.round(r.left),w:Math.round(r.width)};});
    return {top:Math.round(s.getBoundingClientRect().top),max:getComputedStyle(s).maxHeight,radius:getComputedStyle(s).borderTopLeftRadius,formBg:cs.backgroundColor,formPad:cs.paddingTop,save};
  });
  /* 和新增消費一樣最高只到標題列(上方留 56px，標題列不被蓋住)；原本是整個畫面 */
  expect(shape.max).toBe(ledgerMax);
  /* v263 拿掉按鈕列下面的空白後,沒有安全區的畫面放得下整張表單,上緣可以比最高位置低一點 */
  expect(shape.top).toBeGreaterThanOrEqual(844-parseFloat(shape.max));
  expect(shape.top).toBeLessThanOrEqual(844-parseFloat(shape.max)+20);
  expect(shape.top).toBeGreaterThanOrEqual(56);
  expect(shape.radius).toBe('20px');
  expect(shape.formBg).toBe('rgba(0, 0, 0, 0)');
  expect(shape.formPad).toBe('0px');
  expect(shape.save.map(b=>b.t)).toEqual(['儲存','儲存並新增']);
  expect(shape.save[0].x).toBe(shape.save[1].x);
  expect(shape.save[0].w).toBe(shape.save[1].w);
  await sheet.getByRole('button',{name:'關閉表單'}).click();
  await expect(sheet).toHaveCount(0);
});

test('編輯採買項目只有一顆整排的「儲存」',async({page})=>{
  await setup(page);
  await page.evaluate(()=>{switchView('shop');openShoppingForm('add');document.getElementById('shoppingName').value='白桃果醬';updateShoppingFormField('name','白桃果醬',false);saveShoppingForm();});
  await expect(page.locator('#shoppingFormSheet')).toHaveCount(0);
  await page.evaluate(()=>{const item=shoppingCurrentTabItems()[0];openShoppingForm('edit',item.id);});
  const labels=await page.locator('.shopping-form-main-actions button').allTextContents();
  expect(labels.map(t=>t.trim())).toEqual(['儲存']);
});

for(const theme of THEMES){
  test(theme+' 結清確認的「取消」是灰字、沒有外框，字看得清楚',async({page})=>{
    await setup(page,theme);
    await page.evaluate(()=>{switchView('split');openReceiverSettleDialog('媽媽',7800,'JPY');});
    const cancel='#ledgerReceiverSettleDialog .dialog-text-cancel';
    await expect(page.locator(cancel)).toHaveText('取消');
    const st=await page.evaluate(sel=>{const c=getComputedStyle(document.querySelector(sel)),w=getComputedStyle(document.querySelector('#ledgerReceiverSettleDialog .ledger-receiver-settle-option.ghost'));
      return {bg:c.backgroundColor,border:c.borderTopColor,h:document.querySelector(sel).getBoundingClientRect().height,waivedBorder:w.borderTopColor};},cancel);
    expect(st.bg).toBe('rgba(0, 0, 0, 0)');
    expect(st.border).toBe('rgba(0, 0, 0, 0)');
    expect(st.h).toBeGreaterThanOrEqual(44);
    expect(st.waivedBorder).not.toBe('rgba(0, 0, 0, 0)');
    expect(await contrast(page,cancel)).toBeGreaterThanOrEqual(4.5);
  });
}

test('資料與版本只留「下載備份」「還原…」，還原先選來源',async({page})=>{
  await setup(page);
  await page.evaluate(()=>{openSettings('root');openSettingsPage('data');});
  const settings=page.locator('#settingsOverlay');
  await expect(settings.getByRole('button',{name:'下載備份 (.json)',exact:true})).toBeVisible();
  await expect(settings.getByRole('button',{name:'從檔案匯入',exact:true})).toHaveCount(0);
  await expect(settings.getByRole('button',{name:'從 JSON 還原',exact:true})).toHaveCount(0);
  await expect(settings.getByRole('button',{name:'其他方式：複製備份 JSON ›',exact:true})).toBeVisible();
  expect(await contrast(page,'.backup-copy-link')).toBeGreaterThanOrEqual(4.5);

  /* Esc 只關掉選來源的小視窗，設定頁留著；焦點在視窗本身，不在按鈕上 */
  await settings.getByRole('button',{name:'還原…',exact:true}).click();
  const chooser=page.locator('#personalStateRestoreChooser');
  await expect(chooser).toBeVisible();
  expect(await page.evaluate(()=>document.activeElement&&document.activeElement.classList.contains('state-dialog-panel'))).toBe(true);
  await expect(chooser.locator('.ledger-receiver-settle-option')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(chooser).toHaveCount(0);
  await expect(settings).toBeVisible();

  /* 點遮罩關閉 */
  await settings.getByRole('button',{name:'還原…',exact:true}).click();
  await chooser.click({position:{x:8,y:8}});
  await expect(chooser).toHaveCount(0);

  /* 選擇備份檔：在同一次點擊裡打開檔案選擇 */
  await page.evaluate(()=>{window.__fileClicks=0;document.getElementById('personalStateFileInput').click=function(){window.__fileClicks++;};});
  await settings.getByRole('button',{name:'還原…',exact:true}).click();
  await chooser.getByRole('button',{name:/^選擇備份檔/}).click();
  expect(await page.evaluate(()=>window.__fileClicks)).toBe(1);
  await expect(chooser).toHaveCount(0);

  /* 貼上備份文字：開原本的還原視窗 */
  await settings.getByRole('button',{name:'還原…',exact:true}).click();
  await chooser.getByRole('button',{name:/^貼上備份文字/}).click();
  await expect(chooser).toHaveCount(0);
  await expect(page.locator('#personalStateDialog')).toBeVisible();
  await expect(page.locator('#personalStateBox')).toBeFocused();
});

test('選成員、診斷面板按鈕圓角 14，「幫誰買」的「新增」是實線框',async({page})=>{
  await setup(page);
  await page.evaluate(()=>openMemberSelector(true));
  const member=await page.evaluate(()=>[...document.querySelectorAll('.member-option')].map(b=>getComputedStyle(b).borderTopLeftRadius));
  expect(member.length).toBeGreaterThan(0);
  expect(new Set(member)).toEqual(new Set(['14px']));
  await page.evaluate(()=>{try{closeMemberSelector();}catch(e){}openDiagnostics();});
  const diag=await page.evaluate(()=>[...document.querySelectorAll('.diag-panel .diag-quick-btn,.diag-panel .diag-copy')].map(b=>getComputedStyle(b).borderTopLeftRadius));
  expect(diag.length).toBe(3);
  expect(new Set(diag)).toEqual(new Set(['14px']));
  await page.evaluate(()=>{closeDiagnostics();switchView('shop');openShoppingForm('add');});
  const add=await page.evaluate(()=>{const c=getComputedStyle(document.querySelector('.shopping-target-add button'));return {style:c.borderTopStyle,radius:c.borderTopLeftRadius};});
  expect(add).toEqual({style:'solid',radius:'14px'});
});
