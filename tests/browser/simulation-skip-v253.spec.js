/* v253(Bar 2026-12-20 看過對照圖後核准):
   - 時間模擬套用後行程頁直接切到模擬的那一天;結束模擬切回今天。
   - 「測試工具」展開／收合只換下面的內容,按鈕本身不重建、不用程式移焦點(iPhone 會因此畫出焦點框)。
   - 夜航圖卡「跳過」不再固定米白底。 */
const {test,expect}=require('./support/test');
const {installFixedDate,installOfflineAppNetwork,openApp,waitForSyncToSettle}=require('./support/qa-fixture');
test.use({timezoneId:'Asia/Tokyo',viewport:{width:390,height:844}});

async function setup(page,theme,mode){
  await installOfflineAppNetwork(page);
  await page.addInitScript(m=>{localStorage.setItem('trip_member','Bar');localStorage.setItem('trip_today_mode',JSON.stringify(m));},mode||'list');
  await installFixedDate(page,'2026-10-19T09:00:00+09:00');
  await openApp(page);await waitForSyncToSettle(page);
  await page.evaluate(t=>{try{closeMemberSelector();}catch(e){}applyTheme(t,{persist:false});},theme||'ocean');
}

test('時間模擬套用後行程頁切到模擬的那一天，結束後切回今天',async({page})=>{
  await setup(page);
  expect(await page.evaluate(()=>findToday())).toBe(1);
  await page.evaluate(()=>{switchView('trip');});
  await page.locator('.daybar button').first().click();
  expect(await page.evaluate(()=>curDay)).toBe(0);
  await page.evaluate(()=>{openDiagnostics();if(!document.getElementById('diagTime'))toggleDiagnosticTools();document.getElementById('diagTime').value='2026-10-20T11:30';setTimeSimulation();});
  await page.waitForTimeout(200);
  expect(await page.evaluate(()=>({cur:curDay,today:findToday()}))).toEqual({cur:2,today:2});
  await expect(page.locator('#view-trip .clock-now-line')).toHaveCount(1);
  await page.evaluate(()=>{openDiagnostics();if(!document.getElementById('diagTime'))toggleDiagnosticTools();setTimeSimulationDay(4);});
  await page.waitForTimeout(200);
  expect(await page.evaluate(()=>curDay)).toBe(4);
  await page.evaluate(()=>{openDiagnostics();if(!document.querySelector('.diag-end-row'))toggleDiagnosticTools();endTimeSimulation(false);});
  await page.waitForTimeout(200);
  expect(await page.evaluate(()=>({cur:curDay,active:isTimeSimulationActive()}))).toEqual({cur:1,active:false});
});

test('「測試工具」展開／收合時按鈕留在原處，焦點不被程式移動',async({page})=>{
  await setup(page);
  await page.evaluate(()=>openDiagnostics());
  const toggle=page.locator('#diagToolsSection .diag-tools-toggle');
  await toggle.click();
  await expect(page.locator('#diagTime')).toBeVisible();
  const state=await page.evaluate(()=>{
    const t=document.querySelector('#diagToolsSection .diag-tools-toggle');window.__toggle=t;
    return {expanded:t.getAttribute('aria-expanded'),count:document.querySelectorAll('#diagToolsSection .diag-tools-toggle').length,focused:document.activeElement===t};
  });
  expect(state).toEqual({expanded:'true',count:1,focused:true});
  await page.evaluate(()=>{document.activeElement.blur();toggleDiagnosticTools();});
  const after=await page.evaluate(()=>{const t=document.querySelector('#diagToolsSection .diag-tools-toggle');return {same:t===window.__toggle,expanded:t.getAttribute('aria-expanded'),focusMoved:document.activeElement===t,time:!!document.getElementById('diagTime')};});
  expect(after).toEqual({same:true,expanded:'false',focusMoved:false,time:false});
  await page.keyboard.press('Tab');
  await page.evaluate(()=>{window.__toggle.focus();});
  await page.keyboard.press('Enter');
  expect(await page.evaluate(()=>({open:!!document.getElementById('diagTime'),focused:document.activeElement===window.__toggle}))).toEqual({open:true,focused:true});
});

test('夜航圖卡「跳過」用深色底，字夠清楚',async({page})=>{
  await setup(page,'night','card');
  await page.evaluate(()=>{switchView('today');});
  const skip=page.locator('.nx-decision-btn.skip').first();
  await expect(skip).toBeVisible();
  const s=await skip.evaluate(el=>{
    const lum=c=>{const m=c.match(/[\d.]+/g).map(Number).slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);});return .2126*m[0]+.7152*m[1]+.0722*m[2];};
    const cs=getComputedStyle(el),probe=document.createElement('i');probe.style.color='var(--raised-bg)';document.body.appendChild(probe);const raised=getComputedStyle(probe).color;probe.remove();
    const a=lum(cs.color),b=lum(cs.backgroundColor);
    return {bg:cs.backgroundColor,raised,ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05),bgLum:b};
  });
  expect(s.bg).toBe(s.raised);
  expect(s.bgLum).toBeLessThan(0.1);
  expect(s.ratio).toBeGreaterThanOrEqual(4.5);
});
