/* v248(Bar 2026-12-19):「花費分布」與「預算進度」合成一張「整趟花費與預算」卡。
   - 預算以前讀不存在的欄位,永遠 0%;這裡驗百分比、還剩多少、超出預算;
   - 類別只放色票 + 百分比,超過 8 類把最小的併成「其餘 N 類」;
   - 自訂類別有自己的顏色,不再和「其他」同樣是灰色;
   - 點卡片:個人 → 我的總花費;團體 → 團體花費分布;卡片圓角跟上方大卡一樣 20px。 */
const {test,expect}=require('./support/test');
const {installFixedDate,installOfflineAppNetwork,openApp,waitForSyncToSettle}=require('./support/qa-fixture');
test.use({timezoneId:'Asia/Tokyo',viewport:{width:390,height:844}});

const pr=(id,day,category,detail,jpy,extra)=>Object.assign({id,time:'2026-10-'+day+'T03:00:00.000Z',member:'Bar',category,detail,amountJpy:jpy,amountTwd:Math.round(jpy*0.21),note:'',payMethod:'現金',isProxy:false,proxyTarget:'',inputCurrency:'JPY',isTaxFree:false,priceMode:'included',taxRate:10,couponAmount:0,batchId:'',storeName:'',replacesRecordId:''},extra||{});
const MID=[pr('a','18','交通','JR 周遊券',18000),pr('b','19','餐飲','燒肉',9000),pr('c','20','購物','白桃果醬',4000)];

async function setup(page,{personal=MID,budget=0,sharedBudget=0,group=[]}={}){
  await installOfflineAppNetwork(page);
  await page.addInitScript(([recs,cap,sharedCap])=>{
    localStorage.setItem('trip_member','Bar');
    localStorage.setItem('trip_personal_ledger',JSON.stringify(recs));
    localStorage.setItem('trip_ledger_budget_personal',JSON.stringify(cap));
    localStorage.setItem('trip_ledger_budget_shared',JSON.stringify(sharedCap));
  },[personal,budget,sharedBudget]);
  await installFixedDate(page,'2026-10-20T20:00:00+09:00');
  await openApp(page);await waitForSyncToSettle(page);
  await page.evaluate(g=>{
    const reg=(id,m)=>({id,time:'2026-10-18T00:00:00.000Z',member:m,category:'其他',detail:'[身分註冊]',amountJpy:0,amountTwd:0,note:'',participants:'',payMethod:'',recordType:'identity_registration'});
    DB.ledger=[reg('r1','Bar'),reg('r2','Jane')].concat(g);
    try{closeMemberSelector();}catch(e){}
    switchView('split');setLedgerTrack('personal');window.scrollTo(0,0);
  },group);
}
const groupExpense=(id,payer,category,detail,jpy)=>({id,time:'2026-10-19T11:00:00.000Z',member:payer,category,detail,amountJpy:jpy,amountTwd:Math.round(jpy*0.21),note:'',participants:JSON.stringify(['Bar','Jane']),payMethod:'現金',recordType:'expense',storeName:''});

test('personal budget shows the real percentage, what is left and the per-day allowance',async({page})=>{
  await setup(page,{budget:50000});
  const card=page.locator('.ledger-plan');
  await expect(card.locator('.ledger-cat-head')).toContainText('整趟花費與預算不含代購');
  await expect(card.locator('.ledger-plan-total strong')).toHaveText('¥31,000');
  await expect(card.locator('.ledger-plan-budget')).toHaveText('/ 預算 ¥50,000');
  await expect(card.locator('.ledger-plan-pct')).toHaveText('62%');
  await expect(card.locator('.ledger-plan-meta')).toContainText('還剩 ¥19,000');
  await expect(card.locator('.ledger-plan-chip')).toHaveText(['交通58%','餐飲29%','購物13%']);
  /* 長條只填到 62%:三段寬度加起來約等於 62% */
  const filled=await card.locator('.ledger-plan-bar').evaluate(bar=>{const w=bar.clientWidth;return Array.from(bar.querySelectorAll('.ledger-cat-seg')).reduce((s,e)=>s+e.getBoundingClientRect().width,0)/w;});
  expect(filled).toBeGreaterThan(0.6);expect(filled).toBeLessThan(0.64);
  /* 舊的預算框與「整趟旅程」列都不在大卡裡了 */
  await expect(page.locator('.ledger-budget-box, .ledger-summary-total')).toHaveCount(0);
  expect(await card.evaluate(el=>getComputedStyle(el).borderTopLeftRadius)).toBe('20px');
});

test('over budget turns the percentage red, marks the budget line and says how much over',async({page})=>{
  await setup(page,{budget:50000,personal:MID.concat([pr('d','20','購物','相機',25000)])});
  const card=page.locator('.ledger-plan');
  await expect(card.locator('.ledger-plan-pct')).toHaveText('112%');
  await expect(card.locator('.ledger-plan-pct')).toHaveClass(/is-over/);
  await expect(card.locator('.ledger-plan-meta')).toHaveText('已超出預算 ¥6,000');
  await expect(card.locator('.ledger-plan-cap')).toHaveCount(1);
});

test('without a budget the card shows the total and offers to set one',async({page})=>{
  await setup(page);
  const card=page.locator('.ledger-plan');
  await expect(card.locator('.ledger-cat-head')).toContainText('整趟花費不含代購');
  await expect(card.locator('.ledger-plan-edit')).toHaveText('＋ 設定預算');
  await expect(card.locator('.ledger-plan-pct, .ledger-plan-meta')).toHaveCount(0);
});

test('more than eight categories fold the smallest into 其餘 N 類 and custom categories get their own colour',async({page})=>{
  const many=[['住宿',21000],['交通',18000],['餐飲',9000],['購物',6000],['門票',3000],['藥妝',2500],['伴手禮',2000],['其他',1200],['洗衣',600],['寄物',400]]
    .map(([c,j],i)=>pr('m'+i,'19',c,c,j));
  await setup(page,{personal:many});
  const chips=page.locator('.ledger-plan-chip');
  await expect(chips).toHaveCount(8);
  await expect(chips.last()).toContainText('其餘 3 類');
  const colors=await page.locator('.ledger-plan-chip .ledger-cat-dot').evaluateAll(list=>list.map(e=>getComputedStyle(e).backgroundColor));
  expect(new Set(colors).size).toBe(colors.length);
  const named=await page.locator('.ledger-plan-chip').evaluateAll(list=>Object.fromEntries(list.map(e=>[e.textContent.replace(/\d+%$/,''),getComputedStyle(e.querySelector('.ledger-cat-dot')).backgroundColor])));
  expect(named['藥妝']).not.toBe('rgb(149, 165, 166)');
  expect(named['伴手禮']).not.toBe('rgb(149, 165, 166)');
  await page.setViewportSize({width:320,height:640});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBe(true);
  const chipBox=await page.locator('.ledger-plan-chips').boundingBox();
  expect(chipBox.height).toBeLessThan(80);
});

test('tapping the card opens the amounts: personal → 我的總花費, shared → 團體花費分布; shared budget uses the shared total',async({page})=>{
  await setup(page,{sharedBudget:40000,group:[groupExpense('g1','Bar','交通','租車',18000),groupExpense('g2','Jane','餐飲','燒肉',12600)]});
  await page.locator('.ledger-plan-main').click();
  await expect(page.getByRole('dialog',{name:'我的總花費'})).toBeVisible();
  await page.getByRole('dialog',{name:'我的總花費'}).getByRole('button',{name:'關閉'}).click();
  await page.evaluate(()=>setLedgerTrack('shared'));
  const card=page.locator('.ledger-plan');
  await expect(card.locator('.ledger-cat-head')).toContainText('團體累計與公費預算與我有關 · 2 筆');
  await expect(card.locator('.ledger-plan-total strong')).toHaveText('¥30,600');
  await expect(card.locator('.ledger-plan-budget')).toHaveText('/ 公費預算 ¥40,000');
  await expect(card.locator('.ledger-plan-pct')).toHaveText('77%');
  await card.locator('.ledger-plan-main').click();
  const sheet=page.getByRole('dialog',{name:'團體花費分布'});
  await expect(sheet.locator('.ledger-cat-row')).toHaveText([/交通.*¥18,000.*59%/,/餐飲.*¥12,600.*41%/]);
});
