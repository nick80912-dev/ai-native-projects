/* v250(Bar 2026-12-19):
   - 五個淺色主題的輸入框外框對頁面底色至少 3:1(WCAG 1.4.11),聚焦時仍是原本的藍框;
   - 小按鈕外觀不變,但在原本範圍外、44px 以內也點得到(透明 ::after);今天頁行程列的站名上下延伸到整列;
   - 繪本串點展開鈕選中與未選中看得出差別;退稅小視窗圓角 20px。 */

const {test,expect}=require('./support/test');
const {installFixedDate,installOfflineAppNetwork,openApp,waitForSyncToSettle}=require('./support/qa-fixture');
test.use({timezoneId:'Asia/Tokyo',viewport:{width:390,height:844}});

async function boot(page,theme){
  await installOfflineAppNetwork(page);
  await page.addInitScript(()=>{localStorage.setItem('trip_member','Bar');localStorage.setItem('trip_today_mode','"list"');});
  await installFixedDate(page,'2026-10-20T11:30:00+09:00');
  await openApp(page);await waitForSyncToSettle(page);
  await page.evaluate(()=>{
    const reg=(id,m)=>({id,time:'2026-10-18T00:00:00.000Z',member:m,category:'其他',detail:'[身分註冊]',amountJpy:0,amountTwd:0,note:'',participants:'',payMethod:'',recordType:'identity_registration'});
    DB.ledger=[reg('r1','Bar'),reg('r2','Jane')];try{closeMemberSelector();}catch(e){}
  });
  await page.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important}#toast{display:none!important}'});
  await page.evaluate(t=>applyTheme(t,{persist:false}),theme);
}

/* 每個可見輸入框:外框色對外面那層實心底色的對比 */
const BORDERS=()=>{
  const parse=c=>{let m=String(c||'').match(/color\(srgb ([^)]+)\)/);
    if(m){const p=m[1].split(/[ \/]+/).filter(Boolean).map(Number);return {r:p[0]*255,g:p[1]*255,b:p[2]*255,a:p.length>3?p[3]:1};}
    m=String(c||'').match(/rgba?\(([^)]+)\)/);if(!m)return null;const p=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1};};
  const lum=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b);};
  const ratio=(a,b)=>{const L1=lum(a),L2=lum(b);return (Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05);};
  const bgOf=el=>{let e=el;while(e){const c=parse(getComputedStyle(e).backgroundColor);if(c&&c.a>=1)return c;e=e.parentElement;}return {r:255,g:255,b:255,a:1};};
  return Array.from(document.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=hidden]),select,textarea')).filter(el=>{
    const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&parseFloat(getComputedStyle(el).borderTopWidth)>=0.5;
  }).map(el=>({id:el.id||el.className,ratio:Math.round(ratio(parse(getComputedStyle(el).borderTopColor),bgOf(el.parentElement))*100)/100}));
};

for(const theme of ['ocean','ivory','wisteria','cedar','tea']){
  test(`${theme}：輸入框外框對底色至少 3:1，聚焦時仍是藍框`,async({page})=>{
    await boot(page,theme);
    await page.evaluate(()=>{switchView('split');ledgerUiState.track='shared';renderSplit();openLedgerEntrySheet(false,'shared');});
    const entry=await page.evaluate(BORDERS);
    expect(entry.map(x=>x.id)).toEqual(expect.arrayContaining(['ledgerAmount','ledgerDetail','ledgerPayer']));
    await page.evaluate(()=>{closeLedgerEntrySheet(false);openLedgerRateSettings();});
    const rate=await page.evaluate(BORDERS);
    expect(rate.map(x=>x.id)).toEqual(expect.arrayContaining(['ledgerExchangeRate']));
    await page.evaluate(()=>{closeSettings();switchView('shop');window.scrollTo(0,0);});
    const shop=await page.evaluate(BORDERS);
    expect(shop.map(x=>x.id)).toContain('shopSearchInput');
    for(const f of entry.concat(rate,shop))expect(f.ratio,f.id).toBeGreaterThanOrEqual(3);
    await page.locator('#shopSearchInput').focus();
    const focused=await page.evaluate(()=>{const a=getComputedStyle(document.querySelector('#shopSearchInput')).borderTopColor;const p=document.createElement('i');p.style.color='var(--sea)';document.body.appendChild(p);const s=getComputedStyle(p).color;p.remove();return {a,s};});
    expect(focused.a).toBe(focused.s);
  });
}

/* 在按鈕原本範圍外、44px 以內點一下,要點到同一顆按鈕 */
async function reach(page,sel,mode){
  /* 捲到畫面中間,避免被固定在底部的分頁列擋住 */
  await page.locator(sel).first().evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  return page.evaluate(({sel,mode})=>{
    const el=Array.from(document.querySelectorAll(sel)).find(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0;});
    const r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
    const pts=mode==='row'?[[cx,r.top-6],[cx,r.bottom+6]]:[[cx,cy-20],[cx,cy+20]].concat(r.width<44?[[cx-20,cy],[cx+20,cy]]:[]);
    const outside=pts.filter(([x,y])=>x<r.left||x>r.right||y<r.top||y>r.bottom);
    return {h:Math.round(r.height),w:Math.round(r.width),outside:outside.length,hits:outside.map(([x,y])=>{const t=document.elementFromPoint(x,y);return !!t&&(t===el||el.contains(t));})};
  },{sel,mode});
}

test('小按鈕在原本範圍外 44px 以內也點得到；行程列站名上下延伸到整列',async({page})=>{
  await boot(page,'ocean');
  const checks=[];
  await page.evaluate(()=>{switchView('today');window.scrollTo(0,0);});
  checks.push(['.today-list-row .today-list-main',await reach(page,'.today-list-row .today-list-main','row')]);
  checks.push(['.today-list-go',await reach(page,'.today-list-go')]);
  checks.push(['.today-next-map',await reach(page,'.today-next-map')]);
  await page.evaluate(()=>{switchView('split');ledgerUiState.track='shared';renderSplit();window.scrollTo(0,0);});
  for(const s of ['.ledger-summary-info','.ledger-status-pill','.ledger-plan-edit'])checks.push([s,await reach(page,s)]);
  await page.evaluate(()=>{openLedgerEntrySheet(false,'shared');});
  for(const s of ['.ledger-entry-context','.ledger-sheet .ledger-compact-check','.ledger-sheet-toggle'])checks.push([s,await reach(page,s)]);
  for(const [s,r] of checks){
    expect(r.outside,s+' 本來就夠大,不該在清單裡').toBeGreaterThan(0);
    expect(r.hits.every(Boolean),s+' '+JSON.stringify(r)).toBe(true);
  }
});

test('繪本串點展開鈕選中看得出來；退稅小視窗圓角 20px',async({page})=>{
  await boot(page,'ehon');
  const looks=await page.evaluate(()=>{
    const d=document.createElement('div');d.innerHTML='<button class="nx-cluster-expand on">收合</button><button class="nx-cluster-expand">展開</button>';document.body.appendChild(d);
    const [on,off]=d.children;return [getComputedStyle(on).backgroundColor,getComputedStyle(off).backgroundColor];
  });
  expect(looks[0]).not.toBe(looks[1]);
  for(const theme of ['ocean','ehon','night']){
    await page.evaluate(t=>{applyTheme(t,{persist:false});switchView('split');openLedgerEntrySheet(false,'shared');openLedgerTaxDialog();},theme);
    await expect(page.locator('.ledger-refund-edit')).toBeVisible();
    expect(await page.locator('.ledger-refund-edit').evaluate(el=>getComputedStyle(el).borderTopLeftRadius),theme).toBe('20px');
    await page.evaluate(()=>{try{closeLedgerTaxDialog();}catch(e){}closeLedgerEntrySheet(false);});
  }
});
