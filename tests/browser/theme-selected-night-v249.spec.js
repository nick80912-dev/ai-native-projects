/* v249(Bar 2026-12-19):夜航深色的「選中狀態」檢查。
   - v248 以前夜航的深色按鈕底規則以 .qa-btn:not()×5 開頭,:is() 取最高權重,整條規則 (0,7,1),
     把所有 .on 樣式蓋掉:設定的結算幣別、購物篩選、分攤成員…選中跟沒選中一模一樣。
   - 記帳表單的「帳本／幣別」切換鈕外層被塗成淺色選取底,裡面又是亮藍底白字(2.4:1)。
   v247 的對比檢查只看文字,不會發現「選中跟沒選中一樣」,所以另寫這一支。 */

const {test,expect}=require('./support/test');
const {installFixedDate,installOfflineAppNetwork,openApp,waitForSyncToSettle}=require('./support/qa-fixture');
test.use({timezoneId:'Asia/Tokyo',viewport:{width:390,height:844}});

async function openNight(page){
  await installOfflineAppNetwork(page);
  await page.addInitScript(()=>{localStorage.setItem('trip_member','Bar');localStorage.setItem('trip_today_mode','"list"');});
  await installFixedDate(page,'2026-10-20T11:30:00+09:00');
  await openApp(page);await waitForSyncToSettle(page);
  await page.evaluate(()=>{
    const reg=(id,m)=>({id,time:'2026-10-18T00:00:00.000Z',member:m,category:'其他',detail:'[身分註冊]',amountJpy:0,amountTwd:0,note:'',participants:'',payMethod:'',recordType:'identity_registration'});
    DB.ledger=[reg('r1','Bar'),reg('r2','Jane')];try{closeMemberSelector();}catch(e){}
  });
  await page.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important}'});
  await page.evaluate(()=>applyTheme('night',{persist:false}));
}

/* 在頁面裡算對比;同時回傳選中／未選中的底色與框色 */
const HELPERS=`
  window.__v249=(function(){
    const parse=c=>{let m=String(c||'').match(/color\\(srgb ([^)]+)\\)/);
      if(m){const p=m[1].split(/[ \\/]+/).filter(Boolean).map(Number);return {r:p[0]*255,g:p[1]*255,b:p[2]*255,a:p.length>3?p[3]:1};}
      m=String(c||'').match(/rgba?\\(([^)]+)\\)/);if(!m)return null;const p=m[1].split(/[ ,\\/]+/).filter(Boolean).map(Number);return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1};};
    const lum=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b);};
    const ratio=(a,b)=>{const L1=lum(a),L2=lum(b);return (Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05);};
    const look=el=>{const cs=getComputedStyle(el);return cs.backgroundColor+'|'+cs.borderTopColor+'|'+cs.color;};
    const solidBg=el=>{let e=el;while(e){const c=parse(getComputedStyle(e).backgroundColor);if(c&&c.a>=1)return c;e=e.parentElement;}return {r:255,g:255,b:255,a:1};};
    const textRatio=el=>Math.round(ratio(parse(getComputedStyle(el).color),solidBg(el))*100)/100;
    return {parse,look,textRatio};
  })();`;

test('夜航：記帳表單的帳本／幣別切換鈕沒有淺色外圈，文字對比足夠；分攤成員看得出選了誰',async({page})=>{
  await openNight(page);
  await page.addScriptTag({content:HELPERS});
  await page.evaluate(()=>{switchView('split');ledgerUiState.track='shared';renderSplit();openLedgerEntrySheet(false,'shared');});
  await page.evaluate(()=>{document.querySelectorAll('button,summary').forEach(b=>{if(/帳本/.test(b.textContent)&&b.offsetParent&&b.getAttribute('aria-expanded')==='false')b.click();});});
  await expect(page.locator('.ledger-entry-segment .ledger-currency-option.on')).toBeVisible();
  const seg=await page.evaluate(()=>Array.from(document.querySelectorAll('.ledger-entry-segment .ledger-sheet-choice.on')).map(btn=>{
    const face=btn.querySelector('.ledger-segment-face');
    return {text:btn.textContent.trim(),outerAlpha:window.__v249.parse(getComputedStyle(btn).backgroundColor).a,faceRatio:window.__v249.textRatio(face)};
  }));
  expect(seg.map(s=>s.text)).toEqual(expect.arrayContaining(['團體','JPY']));
  for(const s of seg){
    expect(s.outerAlpha,s.text+' 外層不該有底色').toBe(0);
    expect(s.faceRatio,s.text+' 文字對比').toBeGreaterThanOrEqual(4.5);
  }
  await page.evaluate(()=>{document.querySelectorAll('button,summary').forEach(b=>{if(/分攤成員/.test(b.textContent)&&b.offsetParent&&b.getAttribute('aria-expanded')!=='true')b.click();});});
  await page.locator('.ledger-participant-choice',{hasText:'Jane'}).click();
  const people=await page.evaluate(()=>Array.from(document.querySelectorAll('.ledger-participant-choice')).map(b=>({on:b.classList.contains('on'),look:window.__v249.look(b),ratio:window.__v249.textRatio(b)})));
  const on=people.find(p=>p.on),off=people.find(p=>!p.on);
  expect(on&&off).toBeTruthy();
  expect(on.look).not.toBe(off.look);
  expect(on.ratio).toBeGreaterThanOrEqual(4.5);
});

test('夜航：結算幣別、購物篩選、樓層與想逛勾勾，選中與未選中看得出差別',async({page})=>{
  await openNight(page);
  await page.addScriptTag({content:HELPERS});
  const pair=async(sel)=>page.evaluate(sel=>{
    const all=Array.from(document.querySelectorAll(sel)).filter(el=>el.getBoundingClientRect().width>0);
    const on=all.find(el=>el.classList.contains('on')),off=all.find(el=>!el.classList.contains('on'));
    return on&&off?{on:window.__v249.look(on),off:window.__v249.look(off),ratio:window.__v249.textRatio(on)}:null;
  },sel);

  await page.evaluate(()=>{switchView('split');openLedgerRateSettings();});
  const currency=await pair('.settings-currency-option');
  expect(currency,'結算幣別').toBeTruthy();
  expect(currency.on).not.toBe(currency.off);
  expect(currency.ratio).toBeGreaterThanOrEqual(4.5);
  await page.evaluate(()=>{try{closeSettings();}catch(e){}});

  await page.evaluate(()=>{switchView('shop');window.scrollTo(0,0);});
  const filter=await pair('.shop-filter-btn');
  expect(filter,'購物篩選').toBeTruthy();
  expect(filter.on).not.toBe(filter.off);
  expect(filter.ratio).toBeGreaterThanOrEqual(4.5);
  await page.locator('.floor-head').first().click();
  await page.locator('.store-row').first().click();
  for(const sel of ['.floor-head','.st-chk']){
    const p=await pair(sel);
    expect(p,sel).toBeTruthy();
    expect(p.on,sel).not.toBe(p.off);
  }
});

test('夜航：其他會切換 .on 的按鈕（紀錄篩選、旅途紀錄、代購勾選、串點展開…）選中樣式不被深色按鈕底蓋掉',async({page})=>{
  await openNight(page);
  await page.addScriptTag({content:HELPERS});
  const rows=await page.evaluate(()=>{
    const host=document.createElement('div');host.id='v249-fixture';
    host.innerHTML=[
      '<div class="ledger-history-filter"><button class="on">A</button><button>B</button></div>',
      '<div class="travel-note-kind"><button class="on">A</button><button>B</button></div>',
      '<div class="travel-note-filters"><button class="on">A</button><button>B</button></div>',
      '<div><button class="ledger-history-filter-btn on">A</button><button class="ledger-history-filter-btn">B</button></div>',
      '<div class="ledger-history-compact-options"><button class="ledger-sheet-choice on">A</button><button class="ledger-sheet-choice">B</button></div>',
      '<div><label class="ledger-compact-check ledger-item-flag on">A</label><label class="ledger-compact-check ledger-item-flag">B</label></div>',
      '<div><button class="ledger-choice on">A</button><button class="ledger-choice">B</button></div>',
      '<div><button class="nx-cluster-expand on">A</button><button class="nx-cluster-expand">B</button></div>'
    ].join('');
    document.body.appendChild(host);
    return Array.from(host.children).map(group=>{
      const [on,off]=group.children;
      return {name:on.className||group.className,on:window.__v249.look(on),off:window.__v249.look(off)};
    });
  });
  for(const r of rows)expect(r.on,r.name).not.toBe(r.off);
});
