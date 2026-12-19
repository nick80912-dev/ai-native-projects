/* v247(Bar 2026-12-19):夜航深色的對比補強檢查。v209 的 theme-contrast 只看單色底、旅途中、清單模式;
   這裡補上它跳過的地方:
   - 漸層底上的字(拿漸層每個色標當底色,取最差的一個;v246 的行前主卡就是這種);
   - 行前狀態、圖卡模式、展開的樓層(必逛／免稅標籤)、計算明細與結清紀錄抽屜、代購對象彙總;
   - 輸入框提示字(一般字 4.5:1)與輸入框外框(非文字元件 3:1,WCAG 1.4.11)。
   刻意變淡的元素(整體 opacity < 0.95)仍不檢查。 */

const {test,expect}=require('./support/test');
const {installFixedDate,installOfflineAppNetwork,openApp,waitForSyncToSettle}=require('./support/qa-fixture');
test.use({timezoneId:'Asia/Tokyo',viewport:{width:390,height:844}});

const AUDIT=()=>{
  const parse=c=>{
    let m=String(c||'').match(/color\(srgb ([^)]+)\)/);
    if(m){const p=m[1].split(/[ \/]+/).filter(Boolean).map(Number);return {r:p[0]*255,g:p[1]*255,b:p[2]*255,a:p.length>3?p[3]:1};}
    m=String(c||'').match(/rgba?\(([^)]+)\)/);if(!m)return null;
    const p=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1};
  };
  const lum=c=>{const f=v=>{v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b);};
  const blend=(fg,bg)=>({r:fg.r*fg.a+bg.r*(1-fg.a),g:fg.g*fg.a+bg.g*(1-fg.a),b:fg.b*fg.a+bg.b*(1-fg.a),a:1});
  const ratio=(a,b)=>{const L1=lum(a),L2=lum(b);return (Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05);};
  /* 回傳可能的底色:單色底一個;漸層底每個色標各一個(疊在它下面的單色底之上) */
  function backgrounds(el){
    const layers=[];let grad=null,e=el;
    while(e){
      const cs=getComputedStyle(e),bi=cs.backgroundImage;
      if(bi&&bi!=='none'){
        if(/url\(/.test(bi))return null;
        if(!grad)grad={stops:(bi.match(/(rgba?|color)\([^)]+\)/g)||[]).map(parse).filter(Boolean),depth:layers.length};
      }
      const c=parse(cs.backgroundColor);
      if(c&&c.a>0){layers.push(c);if(c.a>=1)break;}
      e=e.parentElement;
    }
    const below=grad?layers.slice(grad.depth):layers,above=grad?layers.slice(0,grad.depth):[];
    let base={r:255,g:255,b:255,a:1};
    for(let i=below.length-1;i>=0;i--)base=blend(below[i],base);
    const list=grad&&grad.stops.length?grad.stops.map(s=>blend(s,base)):[base];
    return list.map(c=>{let x=c;for(let i=above.length-1;i>=0;i--)x=blend(above[i],x);return x;});
  }
  const shown=el=>{const r=el.getBoundingClientRect();if(r.width<1||r.height<1)return false;
    for(let e=el;e;e=e.parentElement){const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden')return false;}return true;};
  const opacity=el=>{let op=1;for(let e=el;e;e=e.parentElement)op*=Number(getComputedStyle(e).opacity);return op;};
  const name=el=>{const c=typeof el.className==='string'?el.className.trim().split(/\s+/)[0]:'';return el.tagName.toLowerCase()+(c?'.'+c:'')+(el.id?'#'+el.id:'');};
  const out=[],seen=new Set();
  function check(el,text,color,need){
    if(opacity(el)<0.95)return;
    const bgs=backgrounds(el);if(!bgs)return;
    const fg0=parse(color);if(!fg0||fg0.a===0)return;
    let worst=99;bgs.forEach(bg=>{worst=Math.min(worst,ratio(blend(fg0,bg),bg));});
    if(worst>=need)return;
    const key=name(el)+'|'+color+'|'+need;if(seen.has(key))return;seen.add(key);
    out.push(name(el)+' 「'+String(text).trim().slice(0,16)+'」 '+Math.round(worst*100)/100+' < '+need);
  }
  const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  while(w.nextNode()){
    const t=w.currentNode;if(!t.textContent.trim())continue;
    const el=t.parentElement;if(!el||el.closest('svg,script,style,[aria-hidden="true"],.navigation-target-status'))continue;
    if(!shown(el))continue;
    const cs=getComputedStyle(el),size=parseFloat(cs.fontSize),bold=Number(cs.fontWeight)>=700;
    check(el,t.textContent,cs.color,(size>=24||(size>=18.66&&bold))?3:4.5);
  }
  document.querySelectorAll('input,textarea').forEach(el=>{if(shown(el)&&el.placeholder)check(el,'[提示字] '+el.placeholder,getComputedStyle(el,'::placeholder').color,4.5);});
  document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]),textarea,select').forEach(el=>{
    if(!shown(el)||opacity(el)<0.95)return;
    const cs=getComputedStyle(el);if(parseFloat(cs.borderTopWidth)<0.5)return;
    const bgs=el.parentElement&&backgrounds(el.parentElement);if(!bgs)return;
    const bg=bgs[0],border=parse(cs.borderTopColor),own=parse(cs.backgroundColor);if(!border)return;
    const fill=own&&own.a>0?blend(own,bg):bg;
    const r=Math.max(ratio(blend(border,bg),bg),ratio(fill,bg));
    const key='border|'+name(el);
    if(r<3&&!seen.has(key)){seen.add(key);out.push(name(el)+' [輸入框外框] '+Math.round(r*100)/100+' < 3');}
  });
  return out;
};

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
