/* v252(Bar 2026-12-20 看過對照圖後核准):夜航與時間模擬的修正。
   - 行程頁日期列:夜航原本用了沒定義的 --chrome,背景變透明,往下捲時內容(含「現在」時間線)從日期鈕後面透出來。
   - 行程卡片左側類別色條:夜航卡片統一框線色連左邊一起蓋掉。
   - 自訂項目(記帳類別等):夜航深色按鈕底規則多鋪一塊方形底、刪除鍵被蓋成白字。
   - 診斷面板:夜航「套用」「重置」被一般按鈕樣式蓋掉;時間欄位後面多一塊方形底;時間欄位永遠是空的(只認舊的 custom 模式)。 */
const {test,expect}=require('./support/test');
const {installFixedDate,installOfflineAppNetwork,openApp,waitForSyncToSettle}=require('./support/qa-fixture');
test.use({timezoneId:'Asia/Tokyo',viewport:{width:390,height:844}});

async function setup(page,theme){
  await installOfflineAppNetwork(page);
  await page.addInitScript(()=>{localStorage.setItem('trip_member','Bar');localStorage.setItem('trip_today_mode','"list"');});
  await installFixedDate(page,'2026-10-01T08:20:00+09:00');
  await openApp(page);await waitForSyncToSettle(page);
  await page.evaluate(t=>{try{closeMemberSelector();}catch(e){}applyTheme(t,{persist:false});},theme);
}
const TRANSPARENT='rgba(0, 0, 0, 0)';
const colorOf=(page,expr)=>page.evaluate(v=>{const d=document.createElement('i');d.style.color=v;document.body.appendChild(d);const c=getComputedStyle(d).color;d.remove();return c;},expr);

test('夜航行程頁：日期列有底色，卡片左側類別色條還在',async({page})=>{
  await setup(page,'night');
  await page.evaluate(()=>{applySimulationValue('2026-10-18T08:00');switchView('trip');});
  await page.waitForTimeout(300);
  const bar=await page.evaluate(()=>getComputedStyle(document.querySelector('.daybar')).backgroundColor);
  expect(bar).not.toBe(TRANSPARENT);
  expect(bar).toBe(await colorOf(page,'var(--sea-deep)'));
  const cards=await page.evaluate(()=>{
    const pick=sel=>{const c=document.querySelector('#view-trip '+sel+' .tl-card');if(!c)return null;const s=getComputedStyle(c);return {left:s.borderLeftColor,top:s.borderTopColor};};
    return {food:pick('.tl-item.cat-food'),shop:pick('.tl-item.cat-shop'),any:pick('.tl-item')};
  });
  expect(cards.food).not.toBeNull();
  expect(cards.food.left).toBe(await colorOf(page,'var(--cat-food)'));
  expect(cards.food.left).not.toBe(cards.food.top);
  expect(cards.any.left).not.toBe(cards.any.top);
  if(cards.shop)expect(cards.shop.left).toBe(await colorOf(page,'var(--cat-shop)'));
});

test('夜航記帳類別：清單沒有方形底，刪除鍵是紅色；海洋主題不變',async({page})=>{
  await setup(page,'night');
  await page.evaluate(()=>openSettings('options-category'));
  await page.waitForTimeout(300);
  const night=await page.evaluate(()=>({group:getComputedStyle(document.querySelector('.ledger-option-group')).backgroundColor,remove:getComputedStyle(document.querySelector('.ledger-option-row button.remove')).color,up:getComputedStyle(document.querySelector('.ledger-option-row button')).color}));
  expect(night.group).toBe(TRANSPARENT);
  expect(night.remove).toBe(await colorOf(page,'var(--action-destructive-ink-on-surface)'));
  expect(night.remove).not.toBe(night.up);
  await page.evaluate(()=>{closeSettings();applyTheme('ocean',{persist:false});openSettings('options-category');});
  await page.waitForTimeout(300);
  const ocean=await page.evaluate(()=>getComputedStyle(document.querySelector('.ledger-option-row button.remove')).color);
  expect(ocean).toBe(await colorOf(page,'var(--action-destructive-ink-on-surface)'));
});

for(const theme of ['night','ocean'])test(`${theme} 診斷面板時間模擬：欄位預先填好時間，套用與重置看得清楚`,async({page})=>{
  await setup(page,theme);
  const fmt=()=>{const d=appNow(),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes());};
  await page.evaluate(()=>{openDiagnostics();if(!document.getElementById('diagTime'))toggleDiagnosticTools();});
  await page.waitForTimeout(200);
  expect(await page.inputValue('#diagTime')).toBe(await page.evaluate(fmt));
  await page.evaluate(()=>{document.getElementById('diagTime').value='2026-10-20T11:30';setTimeSimulation();});
  await page.waitForTimeout(200);
  await page.evaluate(()=>{openDiagnostics();if(!document.getElementById('diagTime'))toggleDiagnosticTools();});
  await page.waitForTimeout(200);
  expect(await page.inputValue('#diagTime')).toBe('2026-10-20T11:30');
  const s=await page.evaluate(()=>{
    const lum=c=>{const m=c.match(/[\d.]+/g).map(Number).slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);});return .2126*m[0]+.7152*m[1]+.0722*m[2];};
    const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
    const apply=document.querySelector('.diag-time-row .diag-tool-btn.primary'),reset=document.querySelector('.diag-tool-btn.danger');
    const a=getComputedStyle(apply),r=getComputedStyle(reset);
    return {applyBg:a.backgroundColor,applyRatio:ratio(a.color,a.backgroundColor),resetColor:r.color,row:getComputedStyle(document.querySelector('.diag-time-row')).backgroundColor};
  });
  expect(s.applyBg).toBe(await colorOf(page,'var(--sea)'));
  expect(s.applyRatio).toBeGreaterThanOrEqual(4.5);
  expect(s.resetColor).toBe(await colorOf(page,'var(--coral-ink)'));
  expect(s.row).toBe(TRANSPARENT);
});
