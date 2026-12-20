/* v251(Bar 2026-12-19):七個主題的自動對比檢查。
   v247／v249 的檢查只看夜航;v250 的淺色主題輸入框外框太淡是手動量才發現的。
   這支把同一套檢查(support/contrast-audit.js)套到七個主題的主要畫面,另外檢查「選中與未選中看得出差別」。
   KNOWN 是 v251 當下已知、還沒處理的差一點點項目(記錄當時的對比);新出現的問題或已知項目變更差都會失敗。 */

const {test,expect}=require('./support/test');
const {installFixedDate,installOfflineAppNetwork,openApp,waitForSyncToSettle}=require('./support/qa-fixture');
const {contrastAudit}=require('./support/contrast-audit');
test.use({timezoneId:'Asia/Tokyo',viewport:{width:390,height:844}});

const THEMES=['ocean','ivory','wisteria','cedar','tea','ehon','night'];

/* 已知項目:「主題 畫面 元素」→ 當時量到的最差對比 */
/* v251 量到時:淺色主題的行前主卡按鈕、天氣「重試」、展開樓層的小字、焙茶暖的提示字等 29 項差一點點(3.7–4.49)。
   v252(Bar 2026-12-20):展開樓層、象牙「現在」列把手、焙茶暖時間與提示字共 21 項已修好、從這裡拿掉;
   主卡按鈕與天氣「重試」Bar 決定維持現在樣式,下面 8 項仍記為已知。 */
const KNOWN={
  "ocean 行前今天 button.today-shopping-launcher 「採買清單 →」":4.16,
  "ocean 行前今天 button.today-jump 「查看完整行程 →」":4.16,
  "ocean 今天 button.today-weather-retry 「重試」":4.33,
  "cedar 行前今天 button.today-shopping-launcher 「採買清單 →」":4.39,
  "cedar 行前今天 button.today-jump 「查看完整行程 →」":4.39,
  "tea 行前今天 button.today-shopping-launcher 「採買清單 →」":3.72,
  "tea 行前今天 button.today-jump 「查看完整行程 →」":3.72,
  "tea 今天 button.today-weather-retry 「重試」":3.86
};

async function setup(page,theme,when,mode){
  await installOfflineAppNetwork(page);
  await page.addInitScript(m=>{
    localStorage.setItem('trip_member','Bar');localStorage.setItem('trip_today_mode',JSON.stringify(m));
    const pr=(id,t,c,d,j,tw,x)=>Object.assign({id,time:t,member:'Bar',category:c,detail:d,amountJpy:j,amountTwd:tw,note:'',payMethod:'信用卡',isProxy:false,proxyTarget:'',inputCurrency:'JPY',isTaxFree:false,priceMode:'included',taxRate:10,couponAmount:0,batchId:'',storeName:'',replacesRecordId:''},x||{});
    localStorage.setItem('trip_personal_ledger',JSON.stringify([pr('p1','2026-10-20T01:00:00.000Z','餐飲','咖啡',650,141),pr('p3','2026-10-19T03:00:00.000Z','購物','白桃果醬',1800,390,{isProxy:true,proxyTarget:'Jane'})]));
  },mode);
  await installFixedDate(page,when);
  await openApp(page);await waitForSyncToSettle(page);
  await page.evaluate(()=>{
    const reg=(id,m)=>({id,time:'2026-10-18T00:00:00.000Z',member:m,category:'其他',detail:'[身分註冊]',amountJpy:0,amountTwd:0,note:'',participants:'',payMethod:'',recordType:'identity_registration'});
    const ex=(id,t,m,c,d,j,tw)=>({id,time:t,member:m,category:c,detail:d,amountJpy:j,amountTwd:tw,note:'',participants:JSON.stringify(['Bar','Jane','媽媽']),payMethod:'現金',recordType:'expense',storeName:''});
    DB.ledger=[reg('r1','Bar'),reg('r2','Jane'),reg('r3','媽媽'),ex('g1','2026-10-18T07:00:00.000Z','Bar','交通','租車',18000,3900),ex('g2','2026-10-19T11:00:00.000Z','Jane','餐飲','晚餐 燒肉',12600,2730)];
    try{closeMemberSelector();}catch(e){}
    window.__closeAll=()=>{['closeLedgerTaxDialog','closeLedgerEntrySheet','closeSettings','closeLedgerInfoSheet','closeDiagnostics'].forEach(f=>{try{window[f]&&window[f](false);}catch(e){}});};
  });
  await page.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important}#toast{display:none!important}'});
  await page.evaluate(t=>applyTheme(t,{persist:false}),theme);
}

async function audit(page,theme,screens,found){
  for(const [label,fn] of screens){
    await page.evaluate(fn);await page.waitForTimeout(200);
    for(const line of await page.evaluate(contrastAudit))found.push({key:theme+' '+label+' '+line.replace(/ [\d.]+ < [\d.]+$/,''),ratio:Number((line.match(/ ([\d.]+) < [\d.]+$/)||[])[1])});
  }
}

/* 已知項目只允許維持或變好;其餘一律算失敗 */
function verdict(found){
  return found.filter(f=>!(f.key in KNOWN)||f.ratio<KNOWN[f.key]-0.05).map(f=>f.key+' '+f.ratio);
}

for(const theme of THEMES){
  test(`${theme}：主要畫面的文字、提示字、輸入框外框對比，與選中狀態`,async({page})=>{
    test.setTimeout(90000);
    const found=[];
    await setup(page,theme,'2026-10-12T08:20:00+09:00','list');
    await audit(page,theme,[['行前今天',()=>{switchView('today');window.scrollTo(0,0);}]],found);

    await setup(page,theme,'2026-10-20T11:30:00+09:00','list');
    await audit(page,theme,[
      ['今天',()=>{switchView('today');window.scrollTo(0,0);}],
      ['行程',()=>{switchView('trip');window.scrollTo(0,0);}],
      ['購物',()=>{switchView('shop');window.scrollTo(0,0);document.querySelectorAll('#view-shop .floor-head').forEach((b,i)=>{if(i<1)b.click();});const r=document.querySelector('#view-shop .store-row');if(r)r.click();}],
      ['分帳團體',()=>{switchView('split');setLedgerTrack('shared');window.scrollTo(0,0);}],
      ['分帳個人',()=>{setLedgerTrack('personal');window.scrollTo(0,0);}],
      ['記帳表單',()=>{openLedgerEntrySheet(false,'shared');document.querySelectorAll('button,summary').forEach(b=>{if(/帳本|分攤成員/.test(b.textContent)&&b.offsetParent&&b.getAttribute('aria-expanded')==='false')b.click();});}],
      ['設定帳務',()=>{__closeAll();openLedgerRateSettings();}],
      ['設定',()=>{__closeAll();openSettings('root');}],
      /* v253:v252 的夜航問題出在這幾個畫面,當時沒有涵蓋 */
      ['記帳類別',()=>{__closeAll();openSettings('options-category');}],
      ['診斷測試工具',()=>{__closeAll();openDiagnostics();if(!document.getElementById('diagTime'))toggleDiagnosticTools();}]
    ],found);

    /* v253:固定在上方的標題列與日期列必須不透明,否則往下捲時內容(含「現在」時間線)會從後面透出來(v252 夜航 --chrome 未定義) */
    const seeThrough=await page.evaluate(()=>{
      __closeAll();switchView('trip');window.scrollTo(0,400);
      const out=[];
      ['.hdr .topbar','.hdr .daybar'].forEach(sel=>{
        const el=document.querySelector(sel);if(!el||!el.offsetParent)return;
        const cs=getComputedStyle(el),m=cs.backgroundColor.match(/[\d.]+/g)||[],alpha=m.length>3?Number(m[3]):1;
        if(cs.backgroundImage==='none'&&alpha<0.9)out.push(sel+' 背景透明（'+cs.backgroundColor+'）');
      });
      return out;
    });

    /* 選中與未選中:各種會切換 .on 的按鈕放一組,比較底色／框色／字色 */
    const same=await page.evaluate(()=>{
      __closeAll();
      const host=document.createElement('div');
      host.innerHTML=[
        '<div><button class="shop-filter-btn on">A</button><button class="shop-filter-btn">B</button></div>',
        '<div><button class="ledger-choice on">A</button><button class="ledger-choice">B</button></div>',
        '<div class="ledger-history-filter"><button class="on">A</button><button>B</button></div>',
        '<div><button class="ledger-history-filter-btn on">A</button><button class="ledger-history-filter-btn">B</button></div>',
        '<div class="ledger-history-compact-options"><button class="ledger-sheet-choice on">A</button><button class="ledger-sheet-choice">B</button></div>',
        '<div class="travel-note-kind"><button class="on">A</button><button>B</button></div>',
        '<div class="travel-note-filters"><button class="on">A</button><button>B</button></div>',
        '<div><button class="ledger-participant-choice on">A</button><button class="ledger-participant-choice">B</button></div>',
        '<div><label class="ledger-compact-check ledger-item-flag on">A</label><label class="ledger-compact-check ledger-item-flag">B</label></div>',
        '<div><button class="nx-cluster-expand on">A</button><button class="nx-cluster-expand">B</button></div>',
        '<div><button class="floor-head on">A</button><button class="floor-head">B</button></div>',
        '<div><span class="st-chk on">✓</span><span class="st-chk"></span></div>',
        '<div class="ledger-entry-segment"><div class="ledger-sheet-track"><button class="ledger-sheet-choice on"><span class="ledger-segment-face">A</span></button><button class="ledger-sheet-choice"><span class="ledger-segment-face">B</span></button></div></div>'
      ].join('');
      document.body.appendChild(host);
      const look=el=>{const t=el.querySelector('.ledger-segment-face')||el;const cs=getComputedStyle(t);return cs.backgroundColor+'|'+cs.borderTopColor+'|'+cs.color+'|'+getComputedStyle(el).outlineStyle;};
      const out=[];
      host.querySelectorAll(':scope>div').forEach(g=>{const on=g.querySelector('.on'),off=[...g.querySelectorAll('button,label,span.st-chk')].find(e=>!e.classList.contains('on')&&!e.classList.contains('ledger-segment-face'));if(look(on)===look(off))out.push(on.className);});
      host.remove();return out;
    });
    const problems=verdict(found).concat(same.map(c=>theme+' 選中與未選中一樣：'+c),seeThrough.map(t=>theme+' 行程頁上方 '+t));
    if(process.env.THEME_MATRIX_DISCOVER)console.log('FOUND '+JSON.stringify(found));
    expect(problems).toEqual([]);
  });
}
