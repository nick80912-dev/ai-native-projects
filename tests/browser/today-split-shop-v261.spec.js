/* v261(Bar 2026-12-26 看過對照圖後核准):
   - 今天:已過的站收成一列「已過 N 站」,打開就看得到進行中與下一站;下一站和其他站一樣高;站名太長不擠壓日期。
   - 分帳:旅程結束後大卡改顯示整趟累計,下方卡片是花費分布;旅程中維持今天花費。
   - 購物:商場備註收合時露出完整三行。 */
const {test,expect}=require('./support/test');
const {installFixedDate,installOfflineAppNetwork,openApp,waitForSyncToSettle}=require('./support/qa-fixture');
test.use({timezoneId:'Asia/Tokyo',viewport:{width:393,height:852}});
const THEMES=['ocean','ivory','wisteria','cedar','tea','ehon','night'];

const pr=(id,day,category,jpy,extra)=>Object.assign({id,time:'2026-10-'+day+'T03:00:00.000Z',member:'Bar',category,detail:id,amountJpy:jpy,amountTwd:Math.round(jpy*0.21),note:'',payMethod:'現金',isProxy:false,proxyTarget:'',inputCurrency:'JPY',isTaxFree:false,priceMode:'included',taxRate:10,couponAmount:0,batchId:'',storeName:'',replacesRecordId:''},extra);
const PERSONAL=[pr('a','18','餐飲',1000),pr('b','20','購物',3000),pr('p','19','購物',2400,{isProxy:true,proxyTarget:'媽媽'})];
const group=(id,payer,category,jpy)=>({id,time:'2026-10-19T02:00:00.000Z',member:payer,category,detail:id,amountJpy:jpy,amountTwd:Math.round(jpy*0.21),note:'',participants:JSON.stringify(['Bar','Jane']),payMethod:'現金',recordType:'expense',targetRecordId:'',deleteReason:'',batchId:'',storeName:'',replacesRecordId:'',inputCurrency:'JPY',isTaxFree:'FALSE',priceMode:'included',taxRate:'10',couponAmount:'0'});
const GROUP=[group('g1','Bar','交通',8000),group('g2','Jane','餐飲',2000)];

async function boot(page,date,view){
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await installOfflineAppNetwork(page);
  await page.addInitScript(recs=>{
    localStorage.setItem('trip_member','Bar');localStorage.setItem('trip_today_mode','"list"');
    localStorage.setItem('trip_personal_ledger',JSON.stringify(recs));
  },PERSONAL);
  await installFixedDate(page,date);
  await openApp(page);await waitForSyncToSettle(page);
  await page.evaluate(([v,g])=>{
    const reg=(id,m)=>({id,time:'2026-10-18T00:00:00.000Z',member:m,category:'其他',detail:'[身分註冊]',amountJpy:0,amountTwd:0,note:'',participants:'',payMethod:'',recordType:'identity_registration'});
    DB.ledger=[reg('r1','Bar'),reg('r2','Jane')].concat(g);
    try{closeMemberSelector();}catch(e){}
    switchView(v);if(v==='split')setLedgerTrack('personal');window.scrollTo(0,0);
  },[view,GROUP]);
  return errors;
}
const visibleRows=page=>page.locator('#view-today .today-list-row:visible');

test('today folds the finished stops so the current and next stops are on the first screen',async({page})=>{
  const errors=await boot(page,'2026-10-20T12:30:00+09:00','today');
  const toggle=page.locator('.today-past-toggle');
  await expect(toggle).toHaveText('已過 10 站7:00–11:50');
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await expect(visibleRows(page)).toHaveCount(4);
  await expect(page.locator('.today-list-row.clock-current')).toBeInViewport({ratio:1});
  await expect(page.locator('.today-list-row.clock-next')).toBeInViewport({ratio:1});
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded','true');
  await expect(visibleRows(page)).toHaveCount(14);
  /* 背景重繪(天氣、跨站)不會把展開的清單收回去 */
  await page.evaluate(()=>renderToday());
  await expect(visibleRows(page)).toHaveCount(14);
  await toggle.click();
  await expect(visibleRows(page)).toHaveCount(4);
  expect(errors).toEqual([]);
});

test('one finished stop is not folded, two are',async({page})=>{
  await boot(page,'2026-10-20T08:30:00+09:00','today');
  await expect(page.locator('.today-list-row.clock-past')).toHaveCount(1);
  await expect(page.locator('.today-past-toggle')).toHaveCount(0);
  await expect(visibleRows(page)).toHaveCount(14);
  await page.evaluate(()=>{appNow=function(){return new Date('2026-10-20T09:10:00+09:00');};renderToday();});
  await expect(page.locator('.today-past-toggle')).toHaveText('已過 2 站7:00–8:00');
  await expect(visibleRows(page)).toHaveCount(12);
});

test('dragging while the finished stops are folded keeps every stop of the day',async({page})=>{
  await boot(page,'2026-10-20T12:30:00+09:00','today');
  const ids=()=>page.evaluate(()=>[...document.querySelectorAll('.today-list-row')].map(r=>r.getAttribute('data-stop-id')));
  const before=await ids();
  const from=await visibleRows(page).nth(3).locator('.today-list-handle').boundingBox(),to=await visibleRows(page).nth(1).boundingBox();
  await page.mouse.move(from.x+10,from.y+from.height/2);await page.mouse.down();
  await page.mouse.move(from.x+10,to.y+6,{steps:8});await page.mouse.up();
  const after=await ids();
  expect(after).toHaveLength(14);
  expect(after).toEqual([...before.slice(0,11),before[13],before[11],before[12]]);
  /* 拖到收合列上方:放在第一個看得到的站前面,不會掉進收合的站裡 */
  const last=await visibleRows(page).nth(3).locator('.today-list-handle').boundingBox(),fold=await page.locator('.today-past-toggle').boundingBox();
  await page.mouse.move(last.x+10,last.y+last.height/2);await page.mouse.down();
  await page.mouse.move(last.x+10,fold.y+10,{steps:8});await page.mouse.up();
  const top=await ids();
  expect(top.slice(0,10)).toEqual(before.slice(0,10));
  expect(top[10]).toBe(after[13]);
});

test('the next stop is as tall as the others and its map button is a 44px target',async({page})=>{
  await boot(page,'2026-10-20T12:30:00+09:00','today');
  const next=page.locator('.today-list-row.clock-next');
  await expect(next.locator('.today-list-main small')).toHaveText('鞆之浦半日遊 · 開車40分鐘');
  const heights=await page.evaluate(()=>['.clock-current','.clock-next'].map(s=>document.querySelector('.today-list-row'+s).offsetHeight));
  expect(Math.abs(heights[0]-heights[1])).toBeLessThanOrEqual(1);
  const map=next.locator('.today-next-map');
  await expect(map).toHaveText('');
  await expect(map).toHaveAttribute('aria-label','在地圖上看：鞆之浦');
  await expect(map).toHaveAttribute('href',/google\.com\/maps\/search/);
  const box=await map.boundingBox();
  expect(await page.evaluate(([x,y])=>!!document.elementFromPoint(x,y).closest('.today-next-map'),[box.x+box.width/2,box.y-3])).toBe(true);
});

for(const width of [320,393])test('a long next stop never squeezes the date in the top card · '+width,async({page})=>{
  await page.setViewportSize({width,height:852});
  await boot(page,'2026-10-20T09:10:00+09:00','today');
  for(const theme of ['ivory','ehon']){
    const m=await page.evaluate(t=>{
      applyTheme(t,{persist:false});renderToday();
      const box=s=>document.querySelector('.today-hero-compact '+s).getBoundingClientRect(),hero=document.querySelector('.today-hero-compact').getBoundingClientRect();
      return {date:box('.date').height,lbl:box('.lbl').height,chipRight:box('.today-next-chip').right,heroRight:hero.right,titleRight:box('.today-hero-compact-title').right,chipLeft:box('.today-next-chip').left,chipW:box('.today-next-chip').width,overflow:document.documentElement.scrollWidth>document.documentElement.clientWidth};
    },theme);
    expect(m.date,theme).toBeLessThan(34);expect(m.lbl,theme).toBeLessThan(24);
    expect(m.chipRight,theme).toBeLessThanOrEqual(m.heroRight-8);
    expect(m.chipLeft,theme).toBeGreaterThanOrEqual(m.titleRight);
    expect(m.chipW,theme).toBeGreaterThan(80);
    expect(m.overflow,theme).toBe(false);
  }
  await expect(page.locator('.today-next-chip')).toHaveText('下一站 9:30 千光寺山纜車 山麓站>山頂站');
});

test('split: during the trip the big number stays 今天花費, after it ends it is the whole trip',async({page})=>{
  const errors=await boot(page,'2026-10-20T20:00:00+09:00','split');
  const count=page.locator('.ledger-summary-count'),amount=page.locator('.ledger-summary-amount strong'),head=page.locator('.ledger-plan .ledger-cat-head');
  await expect(count).toContainText('今天花費');
  await expect(amount).toHaveText('¥3,000');
  await expect(page.locator('.ledger-plan-total strong')).toHaveText('¥9,000');
  await page.evaluate(()=>{appNow=function(){return new Date('2026-10-24T00:10:00+09:00');};renderSplit();});
  /* 個人 4,000(不含代購)+ 團體份額 5,000 */
  await expect(count).toHaveText('整趟花費不含代購');
  await expect(amount).toHaveText('¥9,000');
  await expect(page.locator('.ledger-summary-proxy strong')).toHaveText('¥2,400');
  await expect(head.locator('> span')).toHaveText('花費分布');
  await expect(page.locator('.ledger-plan-total')).toHaveCount(0);
  await expect(page.locator('.ledger-plan-chip')).toHaveCount(3);
  await page.locator('.ledger-summary-amount').click();
  await expect(amount).toHaveText('NT$1,890');
  await page.locator('.ledger-summary-amount').click();
  await page.evaluate(()=>setLedgerTrack('shared'));
  await expect(count).toHaveText('團體累計 · 2 筆與我有關');
  await expect(amount).toHaveText('¥10,000');
  await expect(head.locator('> span')).toHaveText('花費分布');
  await page.locator('.ledger-plan-main').click();
  await expect(page.locator('.ledger-cat-rows')).toContainText('¥8,000');
  expect(errors).toEqual([]);
});

test('split: after the trip a budget keeps its percentage but no longer counts days left',async({page})=>{
  await boot(page,'2026-10-26T10:00:00+09:00','split');
  await page.evaluate(()=>{storeLedgerBudgets(18000,0);renderSplit();});
  const card=page.locator('.ledger-plan');
  await expect(card.locator('.ledger-cat-head > span')).toHaveText('花費分布與預算');
  await expect(card.locator('.ledger-plan-budget')).toHaveText('預算 ¥18,000');
  await expect(card.locator('.ledger-plan-pct')).toHaveText('50%');
  await expect(card.locator('.ledger-plan-meta')).toHaveText('還剩 ¥9,000');
});

test('split: the help icon matches the settings pages and still opens',async({page})=>{
  await boot(page,'2026-10-20T20:00:00+09:00','split');
  const info=page.getByRole('button',{name:'記帳說明',exact:true});
  await expect(info).toHaveText('!');
  await info.click();
  await expect(page.locator('body')).toContainText('個人帳只留在這支手機');
});

test('shop: a long note shows three whole lines, a short one shows everything',async({page})=>{
  await boot(page,'2026-10-20T12:30:00+09:00','shop');
  const shapes={
    bullets:['• B1 到 3F 共有四層樓，買完東西之後再拿護照到 1F 的退稅櫃台統一辦理','• 二','• 三','• 四','• 五'],
    text:['第一行','第二行','第三行','第四行','第五行'],
    alert:['※ 注意事項','• 一','文字','※ 再注意','• 二'],
    longLine:['營業時間與優惠說明'.repeat(16)]
  };
  for(const [name,lines] of Object.entries(shapes)){
    const m=await page.evaluate(note=>{
      shopMalls()[0].place.note=note;noteClampOpen={};renderShop();
      const body=document.querySelector('.note-clamp .note-clamp-body'),r=body.getBoundingClientRect();
      /* 逐行量文字框:可見範圍內的每一行都要完整,不能切到一半 */
      const range=document.createRange();range.selectNodeContents(body);
      const lines=[...range.getClientRects()].filter(q=>q.width>1&&q.height>8&&q.height<30);
      const cut=lines.filter(q=>q.top+3<r.bottom&&q.bottom-3>r.bottom).length;
      const tops=new Set(lines.filter(q=>q.bottom-3<=r.bottom).map(q=>Math.round(q.top/8)));
      return {cut,shown:tops.size,mask:getComputedStyle(body).webkitMaskImage,rows:r.height/parseFloat(getComputedStyle(body).lineHeight)};
    },lines.join('\n'));
    expect(m.cut,name).toBe(0);expect(m.shown,name).toBe(3);expect(m.mask,name).toBe('none');expect(m.rows,name).toBeCloseTo(3,1);
  }
  await expect(page.locator('.note-clamp-btn').first()).toHaveText('看全部');
  await page.locator('.note-clamp-btn').first().click();
  await expect(page.locator('.note-clamp').first()).toHaveClass(/open/);
  await page.evaluate(()=>{shopMalls()[0].place.note='• 一\n• 二\n• 三\n• 四';renderShop();});
  const first=page.locator('.shop-mall').first();
  await expect(first.locator('.pc-tip')).toBeVisible();
  await expect(first.locator('.note-clamp-btn')).toHaveCount(0);
});

test('the new pieces are readable in every theme',async({page})=>{
  await boot(page,'2026-10-20T12:30:00+09:00','today');
  for(const theme of THEMES){
    const ratios=await page.evaluate(t=>{
      applyTheme(t,{persist:false});
      const lum=c=>{const m=c.match(/[\d.]+/g).map(Number);const s=/^color\(/.test(c)?1:255;return m.slice(0,3).map(v=>{v/=s;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);}).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0);};
      const ratio=s=>{const el=document.querySelector(s);let b=el;while(b&&/rgba\(0, 0, 0, 0\)|transparent/.test(getComputedStyle(b).backgroundColor))b=b.parentElement;const x=lum(getComputedStyle(el).color),y=lum(getComputedStyle(b).backgroundColor);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
      switchView('today');renderToday();
      const out={fold:ratio('.today-past-toggle span'),span:ratio('.today-past-toggle small'),map:ratio('.today-next-map')};
      switchView('split');out.help=ratio('.ledger-summary-info span');
      return out;
    },theme);
    for(const [k,v] of Object.entries(ratios))expect(v,theme+' '+k).toBeGreaterThanOrEqual(k==='map'?3:4.5);
  }
});
