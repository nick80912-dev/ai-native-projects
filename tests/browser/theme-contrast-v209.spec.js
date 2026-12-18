/* v209(Bar 2026-12-06):六個主題、七個主要畫面的文字對比度都要達 WCAG AA(一般字 4.5:1、大字 3:1)。
   刻意變淡的元素(整體 opacity < 0.95,例如已過的站)、漸層或圖片背景上的字不在檢查範圍。 */
const R='./support/';
const {test}=require(R+'test');
const {installFixedDate,installOfflineAppNetwork,openApp,waitForSyncToSettle}=require(R+'qa-fixture');
const {expect}=require('./support/test');
test.use({timezoneId:'Asia/Tokyo',viewport:{width:390,height:844}});
test('every theme keeps text contrast at WCAG AA on the main screens',async({page})=>{
  test.setTimeout(240000);
  await installOfflineAppNetwork(page);
  await page.addInitScript(()=>{
    localStorage.setItem('trip_member','Bar');localStorage.setItem('trip_today_mode','list');
    const pr=(id,t,c,d,j,tw,x)=>Object.assign({id,time:t,member:'Bar',category:c,detail:d,amountJpy:j,amountTwd:tw,note:'',payMethod:'信用卡',isProxy:false,proxyTarget:'',inputCurrency:'JPY',isTaxFree:false,priceMode:'included',taxRate:10,couponAmount:0,batchId:'',storeName:'',replacesRecordId:''},x||{});
    localStorage.setItem('trip_personal_ledger',JSON.stringify([pr('p1','2026-10-20T01:00:00.000Z','餐飲','咖啡',650,141),pr('p3','2026-10-19T03:00:00.000Z','購物','白桃果醬',1800,390,{isProxy:true,proxyTarget:'Jane'})]));
  });
  await installFixedDate(page,'2026-10-20T11:30:00+09:00');
  await openApp(page);await waitForSyncToSettle(page);
  await page.evaluate(()=>{
    const reg=(id,m)=>({id,time:'2026-10-18T00:00:00.000Z',member:m,category:'其他',detail:'[身分註冊]',amountJpy:0,amountTwd:0,note:'',participants:'',payMethod:'',recordType:'identity_registration'});
    const ex=(id,t,m,c,d,j,tw)=>({id,time:t,member:m,category:c,detail:d,amountJpy:j,amountTwd:tw,note:'',participants:JSON.stringify(['Bar','Jane','媽媽']),payMethod:'現金',recordType:'expense',storeName:''});
    DB.ledger=[reg('r1','Bar'),reg('r2','Jane'),reg('r3','媽媽'),ex('g1','2026-10-18T07:00:00.000Z','Bar','交通','租車',18000,3900),ex('g2','2026-10-19T11:00:00.000Z','Jane','餐飲','晚餐 燒肉',12600,2730)];
    try{closeMemberSelector();}catch(e){}
  });
  await page.addStyleTag({content:'*,*::before,*::after{animation:none!important;transition:none!important}'});
  const audit=()=>page.evaluate(()=>{
    const parse=c=>{const m=c.match(/rgba?\(([^)]+)\)/);if(!m)return null;const p=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1};};
    const lum=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b);};
    const blend=(fg,bg)=>({r:fg.r*fg.a+bg.r*(1-fg.a),g:fg.g*fg.a+bg.g*(1-fg.a),b:fg.b*fg.a+bg.b*(1-fg.a),a:1});
    function bgOf(el){const layers=[];let e=el;while(e){const cs=getComputedStyle(e);if(cs.backgroundImage&&cs.backgroundImage!=='none'&&!/gradient/.test(cs.backgroundImage))return null;
      if(/gradient/.test(cs.backgroundImage))return 'grad';const c=parse(cs.backgroundColor);if(c&&c.a>0){layers.push(c);if(c.a>=1)break;}e=e.parentElement;}
      let bg={r:255,g:255,b:255,a:1};for(let i=layers.length-1;i>=0;i--)bg=blend(layers[i],bg);return bg;}
    const out=[];const seen=new Set();
    const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){const t=walker.currentNode;if(!t.textContent.trim())continue;const el=t.parentElement;if(!el)continue;
      const r=el.getBoundingClientRect();if(r.width<1||r.height<1||r.bottom<0||r.top>innerHeight*3)continue;
      const cs=getComputedStyle(el);if(cs.visibility==='hidden'||cs.display==='none')continue;
      let op=1,e=el;while(e){op*=Number(getComputedStyle(e).opacity);e=e.parentElement;}
      if(op<0.95)continue; // intentional dimming (passed stops, disabled)
      if(el.closest('[aria-hidden="true"],.navigation-target-status,svg'))continue;
      const bg=bgOf(el);if(!bg||bg==='grad')continue;
      const fg0=parse(cs.color);if(!fg0)continue;const fg=blend(fg0,bg);
      const L1=lum(fg),L2=lum(bg),ratio=(Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05);
      const size=parseFloat(cs.fontSize),bold=Number(cs.fontWeight)>=700,large=size>=24||(size>=18.66&&bold);
      const need=large?3:4.5;if(ratio>=need)continue;
      const cls=(el.className&&el.className.baseVal===undefined?el.className:'').toString().split(' ')[0];
      const key=el.tagName+'.'+cls+'|'+cs.color+'|'+cs.fontSize;if(seen.has(key))continue;seen.add(key);
      out.push({sel:el.tagName.toLowerCase()+(cls?'.'+cls:''),text:t.textContent.trim().slice(0,16),ratio:Math.round(ratio*100)/100,need,fg:cs.color,size});}
    return out;});
  const res={};
  for(const t of ['ocean','ivory','wisteria','cedar','tea','ehon','night']){
    res[t]={};
    const go=async(name,fn)=>{await page.evaluate(fn);await page.waitForTimeout(250);res[t][name]=await audit();};
    await page.evaluate(t=>applyTheme(t,{persist:false}),t);
    await go('today',()=>{switchView('today');window.scrollTo(0,0);});
    await go('trip',()=>{switchView('trip');document.querySelectorAll('#view-trip .tl-toggle').forEach((b,i)=>{if(i<4)b.click();});window.scrollTo(0,0);});
    await go('shop',()=>{switchView('shop');window.scrollTo(0,0);});
    await go('split',()=>{switchView('split');setLedgerTrack('shared');window.scrollTo(0,0);});
    await go('personal',()=>{setLedgerTrack('personal');window.scrollTo(0,0);});
    await go('entry',()=>{setLedgerTrack('shared');openLedgerEntrySheet();});
    await go('calculator',()=>{openLedgerCalculator({type:'amount'});});
    await go('shoppingList',()=>{closeLedgerCalculator(true);closeLedgerEntrySheet();openShoppingList();});
    await go('settings',()=>{closeShoppingList();openSettings('root');});
    await go('pastTrips',()=>{openSettings('past');});
    await go('diagnostics',()=>{closeSettings();openDiagnostics();});
    await page.evaluate(()=>closeDiagnostics());
  }
  const failures=[];Object.entries(res).forEach(([t,scr])=>Object.entries(scr).forEach(([s,items])=>items.forEach(i=>failures.push(t+'/'+s+' '+i.sel+' 「'+i.text+'」 '+i.ratio+' < '+i.need))));
  expect(failures).toEqual([]);
});
