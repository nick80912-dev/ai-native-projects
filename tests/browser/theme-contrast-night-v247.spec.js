/* v247(Bar 2026-12-19):夜航深色的對比補強檢查。v209 的 theme-contrast 只看單色底、旅途中、清單模式;
   這裡補上它跳過的地方:
   - 漸層底上的字(拿漸層每個色標當底色,取最差的一個;v246 的行前主卡就是這種);
   - 行前狀態、圖卡模式、展開的樓層(必逛／免稅標籤)、計算明細與結清紀錄抽屜、代購對象彙總;
   - 輸入框提示字(一般字 4.5:1)與輸入框外框(非文字元件 3:1,WCAG 1.4.11)。
   刻意變淡的元素(整體 opacity < 0.95)仍不檢查。 */

const {test,expect}=require('./support/test');
const {installFixedDate,installOfflineAppNetwork,openApp,waitForSyncToSettle}=require('./support/qa-fixture');
const {contrastAudit}=require('./support/contrast-audit');
test.use({timezoneId:'Asia/Tokyo',viewport:{width:390,height:844}});

const AUDIT=contrastAudit;

async function setup(page,when,mode){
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
  });
  await page.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important}#toast{display:none!important}'});
  await page.evaluate(()=>applyTheme('night',{persist:false}));
}
async function collect(page,screens){
  const failures=[];
  for(const [label,fn] of screens){
    await page.evaluate(fn);await page.waitForTimeout(250);
    (await page.evaluate(AUDIT)).forEach(f=>failures.push(label+' '+f));
  }
  return failures;
}

test('night theme before the trip: hero gradient, search row and checklist inputs keep AA contrast',async({page})=>{
  await setup(page,'2026-10-12T08:20:00+09:00','list');
  const failures=await collect(page,[
    ['today',()=>{switchView('today');window.scrollTo(0,0);}],
    ['today-bottom',()=>{window.scrollTo(0,document.body.scrollHeight);}],
    ['trip',()=>{switchView('trip');window.scrollTo(0,0);}]
  ]);
  expect(failures).toEqual([]);
});

test('night theme during the trip: card mode, shop floors, ledger sheets and proxy summary keep AA contrast',async({page})=>{
  test.setTimeout(120000);
  await setup(page,'2026-10-20T11:30:00+09:00','card');
  const failures=await collect(page,[
    ['today-card',()=>{switchView('today');window.scrollTo(0,0);}],
    ['trip',()=>{switchView('trip');window.scrollTo(0,0);}],
    ['shop-floors',()=>{switchView('shop');document.querySelectorAll('#view-shop .floor-head').forEach((b,i)=>{if(i<2)b.click();});
      const tag=document.querySelector('#view-shop .st-must,#view-shop .st-tax');if(tag)tag.scrollIntoView({block:'center'});}],
    ['split',()=>{switchView('split');setLedgerTrack('shared');window.scrollTo(0,0);}],
    ['breakdown',()=>{openSettlementBreakdownSheet();}],
    ['history',()=>{openSettlementHistorySheet();}],
    ['entry',()=>{document.querySelectorAll('.ledger-sheet-overlay').forEach(o=>o.remove());openLedgerEntrySheet();}],
    ['proxy',()=>{closeLedgerEntrySheet();setLedgerTrack('personal');openLedgerProxyPanel();
      /* 收據標籤只出現在有照片的紀錄;直接放一個進代購彙總抽屜,檢查它在夜航抽屜底上的字色 */
      const host=document.querySelector('.ledger-proxy-card');const tag=document.createElement('span');tag.className='ledger-receipt-tag';tag.textContent='收據';host.appendChild(tag);}]
  ]);
  expect(failures).toEqual([]);
});
