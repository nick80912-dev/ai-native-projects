/* v262(Bar 2026-12-28 看過對照圖後核准「Build v262」):
   1. 分帳捲到最下面,「＋」與「↑」都不能蓋住最後一筆的「⋯」;完整紀錄與多選時也一樣。
   2. 夜航深色:關閉的開關看得見、亮色底用深色字、可退稅視窗是深色。
   3. 彩色 emoji 改線條圖示:購物搜尋框、採買照片、餐廳評分、行程重點飯店。 */
const {test,expect}=require('./support/test');
const {installFixedDate,installOfflineAppNetwork,openApp,waitForSyncToSettle}=require('./support/qa-fixture');
const {contrastAudit}=require('./support/contrast-audit');
test.use({timezoneId:'Asia/Tokyo',viewport:{width:390,height:844}});

async function setup(page,theme,when='2026-10-20T12:30:00+09:00'){
  await installOfflineAppNetwork(page);
  await page.addInitScript(()=>{localStorage.setItem('trip_member','Bar');});
  await installFixedDate(page,when);await openApp(page);await waitForSyncToSettle(page);
  await page.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important}#toast{display:none!important}'});
  await page.evaluate(theme=>{
    const reg=(id,m)=>({id,time:'2026-10-18T00:00:00.000Z',member:m,category:'其他',detail:'[身分註冊]',amountJpy:0,amountTwd:0,note:'',participants:'',payMethod:'',recordType:'identity_registration'});
    const ex=i=>({id:'g'+i,time:'2026-10-20T'+String(i%3).padStart(2,'0')+':'+String(10+i)+':00.000Z',member:i%2?'Bar':'Jane',category:'餐飲',detail:'團體'+i,amountJpy:1000*i,amountTwd:210*i,note:'',participants:JSON.stringify(['Bar','Jane']),payMethod:'現金',recordType:'expense',storeName:''});
    DB.ledger=[reg('m1','Bar'),reg('m2','Jane')].concat(Array.from({length:18},(_,i)=>ex(i+1)));
    ['果凍','藥妝','牛仔褲'].forEach(name=>shoppingListStore.add({name,category:'其他',quantity:1,unit:'個'}));
    try{closeMemberSelector();}catch(e){}applyTheme(theme,{persist:false});renderAll();
  },theme);
}
/* 捲到底,回傳最後一筆的按鈕被哪些浮動元件蓋到 */
const coveredAtEnd=page=>page.evaluate(async()=>{
  /* 換頁時 App 會平滑捲回頂端,和這裡的捲動重疊會停在離底幾 px 的地方;捲到連續三次都停在最底才量 */
  for(let i=0,still=0;i<40&&still<3;i++){
    const max=document.documentElement.scrollHeight-window.innerHeight;
    if(Math.abs(window.scrollY-max)<=1)still++;
    else{still=0;window.scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'});}
    await new Promise(r=>setTimeout(r,80));
  }
  const atEnd=Math.abs(window.scrollY-(document.documentElement.scrollHeight-window.innerHeight))<=1;
  const target=[...document.querySelectorAll('#view-split .ledger-record-menu-button,#view-split .ledger-recent-row')].pop().closest('.ledger-recent-row').getBoundingClientRect();
  const totop=document.getElementById('totop');
  return {atEnd,totopShown:totop.classList.contains('show'),hits:[totop,document.querySelector('.ledger-fab'),document.querySelector('.ledger-selection-toolbar')].filter(e=>e&&getComputedStyle(e).display!=='none').filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.left<target.right&&r.right>target.left&&r.top<target.bottom&&r.bottom>target.top;}).map(e=>e.className)};
});

for(const theme of ['ivory','ehon']){
  test(`${theme}：分帳捲到底,浮動按鈕不蓋住最後一筆`,async({page})=>{
    await setup(page,theme);
    await page.evaluate(()=>{switchView('split');setLedgerTrack('shared');});
    expect(await coveredAtEnd(page)).toEqual({atEnd:true,totopShown:true,hits:[]});
    await page.evaluate(()=>enterLedgerSelectionMode());
    expect(await coveredAtEnd(page)).toMatchObject({atEnd:true,hits:[]});
    const gap=await page.evaluate(()=>document.querySelector('.ledger-selection-toolbar').getBoundingClientRect().top-document.getElementById('totop').getBoundingClientRect().bottom);
    expect(gap).toBeGreaterThanOrEqual(0);
    await page.evaluate(()=>{cancelLedgerSelectionMode();showLedgerFullList();});
    expect(await coveredAtEnd(page)).toEqual({atEnd:true,totopShown:true,hits:[]});
    await page.evaluate(()=>enterLedgerSelectionMode());
    expect(await coveredAtEnd(page)).toMatchObject({atEnd:true,hits:[]});
  });
}

test('夜航：亮色底的字、可退稅視窗與關閉的開關都看得清楚',async({page})=>{
  await setup(page,'night');
  const low=async()=>(await page.evaluate(contrastAudit));
  await page.evaluate(()=>switchView('shop'));expect(await low()).toEqual([]);
  await page.evaluate(()=>{switchView('split');setLedgerTrack('shared');showLedgerFullList();setLedgerHistoryCategory('餐飲');});
  await expect(page.locator('#ledgerHistoryFilterBadge')).toBeVisible();expect(await low()).toEqual([]);
  await page.evaluate(()=>openSyncStatus());expect(await low()).toEqual([]);
  await page.evaluate(()=>{closeSyncStatus();openMemberSelector(false);});expect(await low()).toEqual([]);
  await page.evaluate(()=>{closeMemberSelector();openSettings('test-mode');});expect(await low()).toEqual([]);
  await page.evaluate(()=>{closeSettings();openLedgerEntrySheet(false,'personal');openLedgerTaxDialog('');});expect(await low()).toEqual([]);
  const dialog=await page.evaluate(()=>({bg:getComputedStyle(document.querySelector('.ledger-refund-edit')).backgroundColor,card:getComputedStyle(document.querySelector('#ledgerEntrySheet .ledger-sheet')).backgroundColor}));
  expect(dialog.bg).toBe('rgb(25, 35, 48)');
  await page.evaluate(()=>{closeLedgerTaxDialog();closeLedgerEntrySheet(false);openSettings('root');});
  const ratio=await page.evaluate(()=>{
    const el=document.getElementById('settingsTodayCardMode');el.checked=false;
    const lum=c=>c.match(/[\d.]+/g).slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);
    const a=lum(getComputedStyle(el,'::after').backgroundColor),b=lum(getComputedStyle(el).backgroundColor);
    return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
  });
  expect(ratio).toBeGreaterThanOrEqual(3);
});

test('彩色 emoji 改成線條圖示',async({page})=>{
  await setup(page,'ivory');
  await page.evaluate(()=>switchView('shop'));
  await expect(page.locator('#shopSearchInput')).toHaveAttribute('placeholder','搜尋店家或分類');
  await expect(page.locator('.shop-search-icon')).toBeVisible();
  const icons=await page.evaluate(()=>({
    rating:kvRow('⭐ 評分','Tabelog 3.5'),zoom:lineIcon('🔍')
  }));
  expect(icons.rating).toContain('<svg');expect(icons.rating).not.toContain('⭐');expect(icons.zoom).toContain('<svg');
  /* 搜尋仍可用,圖示不擋住輸入 */
  await page.locator('.shop-search').click({position:{x:20,y:20}});
  await page.keyboard.type('無印');
  await expect(page.locator('#shopSearchInput')).toHaveValue('無印');
  await expect(page.locator('.shop-search-summary')).toBeVisible();
});

test('行前首頁的飯店用線條圖示',async({page})=>{
  await setup(page,'ivory','2026-10-12T08:20:00+09:00');
  await page.evaluate(()=>switchView('today'));
  const hotel=page.locator('.today-pretrip-hotel').first();
  await expect(hotel.locator('svg.ln-ico')).toBeVisible();
  await expect(hotel).not.toContainText('🏨');
});
