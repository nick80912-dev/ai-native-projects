/* v212 過往旅程 P1–P9 優化驗證
   - P1: 摘要卡團體帳排除刪除／結算／身分註冊／測試紀錄；個人帳依成員篩選並扣退稅。
   - P2: 總覽顯示已扣退稅；行程當天花費與帳務個人帳小計同步扣除實際退稅並標示退稅標籤。
   - P3: 團體帳底部提示改指向「顯示原始資料」。
   - P4: 圓餅圖超過 5 類且原本就有「其他」時合併，不重複顯示兩筆「其他」。
   - P5: 採買頁同時解析團體帳（track:'shared'）與個人帳關聯金額，忽略已解除關聯。
   - P6: 新版 Drive appProperties 列表按需載入（未點開不下載）＋依出發日新到舊排序＋下載失敗可重試。
   - P7: 切換分頁保留回顧筆記草稿，送出後清空；有旅途紀錄（travelNotes）時唯讀顯示。
   - P8: 行程頁時間等寬數字，各站與當晚住宿附 Google Maps 捷徑。
   - P9: 切換過往旅程分頁時自動捲回頂端。 */
const {test,expect}=require('./support/test');
const {installOfflineAppNetwork,openApp,waitForSyncToSettle,collectPageErrors}=require('./support/qa-fixture');

test.use({timezoneId:'Asia/Tokyo'});

async function setupRichPastTrips(page,{theme='ocean',failLazyOnce=false}={}){
  await installOfflineAppNetwork(page);
  await openApp(page);
  await waitForSyncToSettle(page);
  await page.evaluate(async({theme,failLazyOnce})=>{
    applyTheme(theme,{persist:false});
    Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>true});
    window.google={accounts:{oauth2:{initTokenClient(config){return {requestAccessToken(){config.callback({access_token:'qa',expires_in:3600});}};}}}};
    const sheets={};SHEETS.forEach(item=>{sheets[item.key]={csv:CURRENT_SNAPSHOT.sheets[item.key],sourceTime:'2026-10-01T00:00:00.000Z'};});
    const head='紀錄ID,時間,成員,類別,明細,日幣,台幣,備註,分攤成員,支付方式,紀錄類型,目標紀錄ID,刪除原因,批次ID,店名,取代紀錄ID,輸入幣別,免稅品,價格方式,稅率,優惠券金額';
    const members='"'+JSON.stringify(['Bar','Jane']).replace(/"/g,'""')+'"';
    const row=(id,t,m,c,d,j,tw,type='expense',target='',reason='')=>[id,t,m,c,d,j,tw,'',type==='deletion'?'':members,type==='deletion'?'':'現金',type,target,reason,'','','','JPY','','','',''].join(',');
    /* 2 筆有效正式支出 + 1 筆被刪除支出 + 1 筆 deletion + 1 筆 identity_registration + 1 筆 settlement + 1 筆 [TEST] */
    sheets.ledger.csv=[
      head,
      row('id-reg','2026-10-18T00:00:00.000Z','Bar','身分','註冊',0,0,'identity_registration'),
      row('g1','2026-10-18T07:00:00.000Z','Bar','交通','租車',10000,2000),
      row('g2','2026-10-19T05:00:00.000Z','Jane','購物','團體伴手禮',6000,1200),
      row('g-del','2026-10-19T06:00:00.000Z','Bar','餐飲','誤記',2000,400),
      row('del-1','2026-10-19T06:05:00.000Z','Bar','餐飲','刪除誤記',0,0,'deletion','g-del','重複記帳'),
      row('settle-1','2026-10-20T01:00:00.000Z','Jane','結算','還款',3000,600,'settlement_claim'),
      row('test-1','2026-10-20T02:00:00.000Z','Bar','餐飲','[TEST] 測試帳',1000,200,'expense')
    ].join('\n');
    const pr=(id,t,c,d,j,tw,extra)=>Object.assign({id,time:t,member:'Bar',category:c,detail:d,amountJpy:j,amountTwd:tw,note:'',payMethod:'信用卡',isProxy:false,proxyTarget:'',inputCurrency:'JPY',isTaxFree:false,priceMode:'included',taxRate:10,couponAmount:0,batchId:'',storeName:'',replacesRecordId:''},extra||{});
    /* 6 個類別且包含「其他」在前五名，另有 1 筆第 6 名「娛樂」要併回「其他」；p1 有退稅 1000 JPY = 200 TWD */
    const personal=[
      pr('p1','2026-10-18T09:00:00.000Z','購物','免稅藥妝',11000,2200,{storeName:'藥妝店',isTaxFree:true,refundAmount:1000}),
      pr('p2','2026-10-18T11:00:00.000Z','其他','雜項紀念品',5000,1000),
      pr('p3','2026-10-19T03:00:00.000Z','餐飲','拉麵',3000,600),
      pr('p4','2026-10-19T04:00:00.000Z','住宿','加購早餐',2500,500),
      pr('p5','2026-10-20T04:00:00.000Z','門票','美術館',2000,400),
      pr('p6','2026-10-20T05:00:00.000Z','娛樂','扭蛋',500,100),
      pr('p-other-member','2026-10-20T06:00:00.000Z','購物','別人記的',9000,1800,{member:'Jane'})
    ];
    const shopping=[
      {id:'b1',name:'免稅藥妝組',unit:'組',done:true,allocations:[{allocationId:'a1',target:'自己',quantity:1,ledgerLinks:[{recordId:'p1',track:'personal',releasedAt:'2026-10-18T09:10:00.000Z'},{recordId:'p1',track:'personal'}]}]},
      {id:'b2',name:'團體伴手禮盒',unit:'盒',done:true,allocations:[{allocationId:'a2',target:'大家',quantity:2,ledgerLinks:[{recordId:'g2',track:'shared'}]}]}
    ];
    const travelNotes=[
      {id:'tn-1',kind:'suggestion',text:'倉敷美觀地區早上九點前拍照最好看',createdAt:'2026-10-19T01:00:00.000Z',updatedAt:'2026-10-19T01:00:00.000Z'},
      {id:'tn-2',kind:'issue',text:'直島船班旺季要提早排隊',createdAt:'2026-10-20T02:00:00.000Z',updatedAt:'2026-10-20T02:00:00.000Z'}
    ];
    const newerText=await TripArchive.serialize({
      archiveId:'qa-new-2026',sourceSheetId:'qa-sheet-new',
      trip:{name:'岡山秋季行',startDate:'2026-10-18',endDate:'2026-10-23'},
      archivedAt:'2026-10-24T00:00:00.000Z',sheets,
      personal:{checks:{},nextStopProgress:{},wants:{},shoppingItems:shopping,personalLedger:personal,proxyTargets:[],ledgerCategories:[],ledgerPayMethods:[],shoppingUnits:[],travelNotes,member:'Bar',themeId:theme}
    });
    const olderText=await TripArchive.serialize({
      archiveId:'qa-old-2025',sourceSheetId:'qa-sheet-old',
      trip:{name:'北海道舊旅程',startDate:'2025-05-01',endDate:'2025-05-05'},
      archivedAt:'2025-05-06T00:00:00.000Z',sheets,
      personal:{checks:{},nextStopProgress:{},wants:{},shoppingItems:[],personalLedger:[],proxyTargets:[],ledgerCategories:[],ledgerPayMethods:[],shoppingUnits:[],travelNotes:[],member:'Bar',themeId:theme}
    });
    const notes=[{id:'note-1',text:'這趟退稅流程很順。',createdAt:'2026-10-25T00:00:00.000Z'}];
    window.__qaArchiveDownloads=[];
    let lazyFailsLeft=failLazyOnce?1:0;
    window.fetch=(inp,options)=>{
      const url=new URL(String(inp&&inp.url||inp),location.href);
      const json=v=>Promise.resolve(new Response(JSON.stringify(v),{status:200,headers:{'Content-Type':'application/json'}}));
      if(url.pathname.endsWith('/about'))return json({user:{emailAddress:'bar@example.com',permissionId:'account-1'}});
      if(url.pathname.endsWith('/files')&&url.searchParams.has('q')){
        const q=url.searchParams.get('q')||'';
        if(q.includes("value='archive'")){
          /* 故意把舊旅程排前面，驗證 P6 會依出發日由新到舊重排；新旅程帶 appProperties 延遲下載，舊旅程無新屬性走降級相容 */
          return json({files:[
            {id:'file-old',name:'TripPilot-qa-old-2025.json',createdTime:'2025-05-06T00:00:00.000Z',appProperties:{trippilot_kind:'archive',trippilot_archive_id:'qa-old-2025',trippilot_status:'complete'}},
            {id:'file-new',name:'TripPilot-qa-new-2026.json',createdTime:'2026-10-24T00:00:00.000Z',appProperties:{trippilot_kind:'archive',trippilot_archive_id:'qa-new-2026',trippilot_status:'complete',trippilot_trip_name:'岡山秋季行',trippilot_start_date:'2026-10-18',trippilot_end_date:'2026-10-23',trippilot_archived_at:'2026-10-24T00:00:00.000Z'}}
          ]});
        }
        if(q.includes("value='note'")){
          const m=q.match(/trippilot_note_id' and value='([^']+)'/);
          return json({files:notes.map((n,i)=>({n,i})).filter(x=>!m||x.n.id===m[1]).map(x=>({id:'note-file-'+(x.i+1),createdTime:x.n.createdAt,appProperties:{trippilot_status:'complete'}}))});
        }
        return json({files:[]});
      }
      if(url.pathname.includes('/upload/drive/v3/files')&&options&&options.method==='POST')return Promise.resolve(new Response('',{status:200,headers:{Location:'https://www.googleapis.com/upload/session-1'}}));
      if(url.pathname.endsWith('/files')&&options&&options.method==='POST')return json({id:'folder-1'});
      if(url.pathname.endsWith('/upload/session-1')&&options&&options.method==='PUT'){const up=JSON.parse(options.body);notes.push(up);return json({id:'note-file-'+notes.length});}
      if(url.pathname.includes('/files/note-file-')&&options&&options.method==='PATCH')return json({id:url.pathname.split('/').pop(),appProperties:{trippilot_status:'complete'}});
      if(url.pathname.endsWith('/files/file-new')&&url.searchParams.get('alt')==='media'){
        window.__qaArchiveDownloads.push('file-new');
        if(lazyFailsLeft>0){lazyFailsLeft--;return Promise.resolve(new Response('',{status:503}));}
        return Promise.resolve(new Response(newerText,{status:200}));
      }
      if(url.pathname.endsWith('/files/file-old')&&url.searchParams.get('alt')==='media'){
        window.__qaArchiveDownloads.push('file-old');
        return Promise.resolve(new Response(olderText,{status:200}));
      }
      if(url.pathname.includes('/files/note-file-')&&url.searchParams.get('alt')==='media'){
        const i=Number(url.pathname.split('note-file-')[1])-1;
        return Promise.resolve(new Response(JSON.stringify(notes[i]),{status:200}));
      }
      return Promise.reject(new TypeError('unexpected '+url.pathname));
    };
    openSettings('root');
  },{theme,failLazyOnce});
  await page.getByRole('button',{name:/^過往旅程/}).click();
  await page.getByRole('button',{name:'連接 Google Drive',exact:true}).click();
}

test('v212 P6: lazy loads archives with appProperties, sorts newest first, and retries on failure',async({page})=>{
  const errors=collectPageErrors(page);
  await setupRichPastTrips(page,{theme:'ocean',failLazyOnce:true});
  const cards=page.locator('.past-trip-card');
  await expect(cards).toHaveCount(2);
  /* 新旅程（2026-10-18）必須排在舊旅程（2025-05-01）前面 */
  await expect(cards.nth(0)).toContainText('岡山秋季行');
  await expect(cards.nth(1)).toContainText('北海道舊旅程');
  /* 未點開新旅程前，只下載了沒有新 appProperties 的舊旅程 */
  expect(await page.evaluate(()=>window.__qaArchiveDownloads)).toEqual(['file-old']);
  /* 點開新旅程，第一次模擬 503 → 顯示重試鈕 → 重試成功 */
  await cards.nth(0).click();
  await expect(page.getByRole('button',{name:'重試讀取'})).toBeVisible();
  await page.getByRole('button',{name:'重試讀取'}).click();
  await expect(page.locator('.past-trip-summary')).toContainText('岡山秋季行');
  expect(await page.evaluate(()=>window.__qaArchiveDownloads)).toEqual(['file-old','file-new','file-new']);
  expect(errors).toEqual([]);
});

test('v212 P1-P5 & P7-P9: summary accuracy, refund consistency, pie merge, shop shared links, map links, notes draft + travelNotes, scroll reset',async({page})=>{
  const errors=collectPageErrors(page);
  await setupRichPastTrips(page,{theme:'ocean'});
  await page.locator('.past-trip-card').first().click();
  await expect(page.locator('.past-trip-summary')).toBeVisible();

  /* P1 + v214 D1: 團體帳只算有效 2 筆（不含刪除／結算／註冊／TEST）；個人帳只算 Bar 的 6 筆扣退稅後 NT$4,600 */
  const stats=page.locator('.past-trip-summary .past-trip-stat');
  await expect(stats.nth(2)).toContainText('NT$4,600');
  await expect(stats.nth(2)).toContainText('6 筆');
  await expect(stats.nth(3)).toContainText('2 筆');

  /* P2: 總覽顯示已扣退稅 -NT$200，個人 = 4,600，團體分攤 = 1,000+600 = 1,600，總計 = 6,200 */
  await expect(stats.nth(0)).toContainText('NT$6,200');
  await expect(page.locator('.past-trip-spend-total')).toContainText('個人 NT$4,600');
  await expect(page.locator('.past-trip-spend-total')).toContainText('已扣退稅 -NT$200');

  /* P4: 7 個類別且「其他」原在前五名 → 「門票」(400)＋「娛樂」(100) 併入「其他」(1000)=1500，不重複出現兩筆「其他」 */
  const legendTexts=await page.locator('.past-trip-legend li span').allTextContents();
  const otherMatches=legendTexts.filter(t=>t.startsWith('其他'));
  expect(otherMatches).toHaveLength(1);
  await expect(page.locator('.past-trip-legend')).toContainText('NT$1,500');

  /* P9: 捲動後切換到行程分頁，.settings-panel 捲回頂端 */
  await page.evaluate(()=>{const p=document.querySelector('#settingsOverlay .settings-panel');if(p)p.scrollTop=320;});
  await page.getByRole('tab',{name:'行程'}).click();
  expect(await page.evaluate(()=>document.querySelector('#settingsOverlay .settings-panel').scrollTop)).toBe(0);

  /* P2 + P8: 第 1 天花費扣退稅後 = 個人(2000+1000) + 團體(1000) = NT$4,000；時間等寬且有站點與住宿地圖捷徑 */
  await expect(page.locator('.past-trip-dayfoot')).toContainText('NT$4,000 · 3 筆');
  const timeFontVariant=await page.locator('.past-trip-time').first().evaluate(el=>getComputedStyle(el).fontVariantNumeric);
  expect(timeFontVariant).toContain('tabular-nums');
  const mapCount=await page.locator('#pastTripPanel a.past-trip-map').count();
  expect(mapCount).toBeGreaterThan(1);
  await expect(page.locator('.past-trip-dayfoot a.past-trip-map')).toHaveCount(1);

  /* P3 + P2: 帳務團體帳文案改指向「顯示原始資料」；個人帳小計與退稅標籤正確 */
  await page.getByRole('tab',{name:'帳務'}).click();
  await expect(page.locator('#pastTripPanel')).toContainText('顯示原始資料');
  await expect(page.locator('#pastTripPanel')).not.toContainText('總覽 → 進階');
  await page.getByRole('button',{name:'個人帳'}).click();
  await expect(page.locator('#pastTripPanel .past-trip-subtotal').first()).toContainText('小計 NT$3,000');
  await expect(page.locator('#pastTripPanel .past-trip-subtotal').first()).toContainText('退稅 -NT$200');
  await expect(page.locator('#pastTripPanel')).toContainText('退稅 -¥1,000');

  /* P5: 採買分頁同時顯示個人帳與團體帳關聯金額 */
  await page.getByRole('tab',{name:'採買'}).click();
  await expect(page.locator('#pastTripPanel')).toContainText('免稅藥妝組');
  await expect(page.locator('#pastTripPanel')).toContainText('¥11,000');
  await expect(page.locator('#pastTripPanel')).toContainText('團體伴手禮盒');
  await expect(page.locator('#pastTripPanel')).toContainText('¥6,000');

  /* P7 + v214 A6: 筆記頁已有筆記時預設收合新增框，展開後草稿跨分頁保留、送出後收合清空；旅途中的紀錄唯讀呈現 */
  await page.getByRole('tab',{name:'筆記'}).click();
  await expect(page.locator('.past-trip-note')).toHaveCount(1);
  await expect(page.locator('.past-trip-travel-note')).toHaveCount(2);
  await expect(page.locator('.past-trip-travel-notes')).toContainText('倉敷美觀地區早上九點前拍照最好看');
  await expect(page.locator('.past-trip-travel-notes')).toContainText('優化建議');
  await expect(page.locator('.past-trip-travel-notes')).toContainText('異常');
  await page.getByRole('button',{name:'＋ 新增回顧筆記'}).click();
  await page.locator('#pastTripNoteText').fill('還想再去一次直島');
  await page.getByRole('tab',{name:'總覽'}).click();
  await page.getByRole('tab',{name:'筆記'}).click();
  await expect(page.locator('#pastTripNoteText')).toHaveValue('還想再去一次直島');
  await page.getByRole('button',{name:'新增回顧筆記',exact:true}).click();
  await expect(page.locator('.past-trip-note')).toHaveCount(2);
  await expect(page.getByRole('button',{name:'＋ 新增回顧筆記'})).toBeVisible();
  expect(errors).toEqual([]);
});

// --- v214 ---

async function setupV214PastTrip(page,{theme='ocean'}={}){
  await installOfflineAppNetwork(page);
  await openApp(page);
  await waitForSyncToSettle(page);
  await page.evaluate(async(theme)=>{
    applyTheme(theme,{persist:false});
    Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>true});
    window.google={accounts:{oauth2:{initTokenClient(config){return {requestAccessToken(){config.callback({access_token:'qa',expires_in:3600});}};}}}};
    const sheets={};SHEETS.forEach(item=>{sheets[item.key]={csv:CURRENT_SNAPSHOT.sheets[item.key],sourceTime:'2026-10-01T00:00:00.000Z'};});
    const head='紀錄ID,時間,成員,類別,明細,日幣,台幣,備註,分攤成員,支付方式,紀錄類型,目標紀錄ID,刪除原因,批次ID,店名,取代紀錄ID,輸入幣別,免稅品,價格方式,稅率,優惠券金額';
    const row=(id,t,m,c,d,j,tw,note,parts,store)=>[id,t,m,c,d,j,tw,note,'"'+JSON.stringify(parts).replace(/"/g,'""')+'"','現金','expense','','','',store,'','JPY','','','',''].join(',');
    sheets.ledger.csv=[
      head,
      row('g1','2026-10-18T07:00:00.000Z','Bar','交通','ORIX 租車',12000,2600,'含全險',['Bar','Jane','Ken','Miki'],'ORIX 租車岡山機場'),
      row('g2','2026-10-18T11:00:00.000Z','Jane','餐飲','居酒屋晚餐',4800,1040,'',['Bar','Jane','Ken','Miki'],'吾妻壽司'),
      row('g3','2026-10-21T03:00:00.000Z','Ken','交通','直島電動單車加時',2900,630,'',['Ken','Miki'],'宮浦港租車')
    ].join('\n');
    const pr=(id,t,c,d,j,tw,extra)=>Object.assign({id,time:t,member:'Bar',category:c,detail:d,amountJpy:j,amountTwd:tw,note:'',payMethod:'信用卡',isProxy:false,proxyTarget:'',inputCurrency:'JPY',isTaxFree:false,priceMode:'included',taxRate:10,couponAmount:0,batchId:'',storeName:'',replacesRecordId:''},extra||{});
    const personal=[
      pr('p1','2026-10-18T09:00:00.000Z','購物','免稅藥妝',11000,2200,{storeName:'Cosmeme',isTaxFree:true,refundAmount:1000,note:'滿五千免稅現場退現金'}),
      pr('p2','2026-10-18T10:00:00.000Z','購物','白桃果醬',1800,390,{storeName:'岡山站',isProxy:true,proxyTarget:'Jane',note:'季節限定款'}),
      pr('p3','2026-10-19T05:00:00.000Z','餐飲','手沖咖啡',650,141,{storeName:'倉敷珈琲館',payMethod:'現金'}),
      pr('p4','2026-10-19T08:00:00.000Z','購物','合利他命 EX',1600,346,{storeName:'大國藥妝',isProxy:true,proxyTarget:'Jane'}),
      pr('p5','2026-10-20T04:00:00.000Z','購物','吉備糰子禮盒',2200,476,{storeName:'後樂園',payMethod:'現金',isProxy:true,proxyTarget:'媽媽'})
    ];
    const shopping=[
      {id:'b1',name:'免稅藥妝組',unit:'組',done:true,note:'金色包裝限定',allocations:[{allocationId:'a1',target:'自己',quantity:1,ledgerLinks:[{recordId:'p1',track:'personal'}]}]},
      {id:'b2',name:'mt 紙膠帶',unit:'捲',done:true,note:'忘記記帳',allocations:[{allocationId:'a2',target:'自己',quantity:3,ledgerLinks:[]}]},
      {id:'b3',name:'晴王麝香葡萄',unit:'串',done:false,note:'缺貨',allocations:[{allocationId:'a3',target:'媽媽',quantity:1,ledgerLinks:[]}]}
    ];
    const archiveText=await TripArchive.serialize({
      archiveId:'qa-v214',sourceSheetId:'qa-sheet-214',
      trip:{name:'岡山四國六天五夜',startDate:'2026-10-18',endDate:'2026-10-23'},
      archivedAt:'2026-10-24T00:00:00.000Z',sheets,
      personal:{checks:{},nextStopProgress:{},wants:{},shoppingItems:shopping,personalLedger:personal,proxyTargets:[],ledgerCategories:[],ledgerPayMethods:[],shoppingUnits:[],travelNotes:[],member:'Bar',themeId:theme}
    });
    const notes=[
      {id:'n1',text:'第一版筆記',createdAt:'2026-10-25T00:00:00.000Z'},
      {id:'n2',replaces:'n1',text:'修改後的回顧筆記',createdAt:'2026-11-02T00:00:00.000Z'}
    ];
    window.fetch=(inp)=>{
      const url=new URL(String(inp&&inp.url||inp),location.href);
      const json=v=>Promise.resolve(new Response(JSON.stringify(v),{status:200,headers:{'Content-Type':'application/json'}}));
      if(url.pathname.endsWith('/about'))return json({user:{emailAddress:'bar@example.com',permissionId:'account-1'}});
      if(url.pathname.endsWith('/files')&&url.searchParams.has('q')){
        const q=url.searchParams.get('q')||'';
        if(q.includes("value='archive'"))return json({files:[{id:'file-214',name:'TripPilot-qa-v214.json',createdTime:'2026-10-24T00:00:00.000Z',appProperties:{trippilot_kind:'archive',trippilot_archive_id:'qa-v214',trippilot_status:'complete',trippilot_trip_name:'岡山四國六天五夜',trippilot_start_date:'2026-10-18',trippilot_end_date:'2026-10-23',trippilot_archived_at:'2026-10-24T00:00:00.000Z'}}]});
        if(q.includes("value='note'"))return json({files:notes.map((n,i)=>({id:'note-file-'+(i+1),createdTime:n.createdAt,appProperties:{trippilot_status:'complete'}}))});
        return json({files:[]});
      }
      if(url.pathname.endsWith('/files/file-214'))return Promise.resolve(new Response(archiveText,{status:200}));
      if(url.pathname.includes('/files/note-file-')){const i=Number(url.pathname.split('note-file-')[1])-1;return Promise.resolve(new Response(JSON.stringify(notes[i]),{status:200}));}
      return Promise.reject(new TypeError('unexpected '+url.pathname));
    };
    openSettings('root');
  },theme);
  await page.getByRole('button',{name:/^過往旅程/}).click();
  await page.getByRole('button',{name:'連接 Google Drive',exact:true}).click();
  await page.locator('.past-trip-card').first().click();
  await expect(page.locator('.past-trip-summary')).toBeVisible();
}

test('v214 D1-D4 & N1-N2: dashboard accuracy, donut avg, pay bar, daily chart drill-down, sticky nav, raw only on overview',async({page})=>{
  const errors=collectPageErrors(page);
  await setupV214PastTrip(page,{theme:'ocean'});

  /* D1: 個人淨額 = 2000+141 = NT$2,141 (2 筆 · 另代購 3 筆); 團體分攤 = 650+260 = NT$910 (參與 2 / 3 筆); 總花費 = NT$3,051 */
  const stats=page.locator('.past-trip-summary .past-trip-stat');
  await expect(stats.nth(0)).toContainText('NT$3,051');
  await expect(stats.nth(1)).toContainText('2 / 3 項');
  await expect(stats.nth(1)).toContainText('已買 67%');
  await expect(stats.nth(2)).toContainText('NT$2,141');
  await expect(stats.nth(2)).toContainText('2 筆 · 另代購 3 筆');
  await expect(stats.nth(3)).toContainText('NT$910');
  await expect(stats.nth(3)).toContainText('參與 2 / 3 筆');

  /* D2: 甜甜圈中心日均 + 個人帳付款方式條 */
  await expect(page.locator('.past-trip-donut-center')).toContainText('日均');
  await expect(page.locator('.past-trip-donut-center')).toContainText('6 天');
  await expect(page.locator('.past-trip-paybar')).toContainText('信用卡');
  await expect(page.locator('.past-trip-paybar')).toContainText('現金');

  /* N2: 總覽有顯示原始資料鈕 */
  await expect(page.locator('.past-trip-raw-toggle')).toHaveCount(1);

  /* D3: 每日花費長條圖，D1 為最高日，點 D1 直跳行程第 1 天並展開當天花費 */
  await expect(page.locator('.past-trip-daily-col.is-peak')).toContainText('D1');
  await page.locator('.past-trip-daily-col').first().click();
  await expect(page.getByRole('tab',{name:'行程'})).toHaveAttribute('aria-selected','true');
  await expect(page.locator('.past-trip-dayspend-list')).toBeVisible();
  await expect(page.locator('.past-trip-dayspend-list')).toContainText('免稅藥妝');
  await expect(page.locator('.past-trip-dayspend-list')).toContainText('ORIX 租車');
  /* N2: 非總覽分頁不出現「顯示原始資料」按鈕 */
  await expect(page.locator('.past-trip-raw-toggle')).toHaveCount(0);

  /* N1: sticky 分頁列存在且 CSS 為 sticky */
  const stickyPos=await page.locator('.past-trip-sticky').evaluate(el=>getComputedStyle(el).position);
  expect(stickyPos).toBe('sticky');

  /* D4: 回總覽點圓餅「交通」→ 交通全在團體帳，自動切到團體帳並篩選交通 */
  await page.getByRole('tab',{name:'總覽'}).click();
  await page.locator('.past-trip-legend-btn',{hasText:'交通'}).click();
  await expect(page.getByRole('tab',{name:'帳務'})).toHaveAttribute('aria-selected','true');
  await expect(page.getByRole('button',{name:'團體帳'})).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#pastTripPanel')).toContainText('ORIX 租車');
  await expect(page.locator('#pastTripPanel')).not.toContainText('居酒屋晚餐');

  /* D4: 回總覽點 Hero「採買」直跳採買頁 */
  await page.getByRole('tab',{name:'總覽'}).click();
  await stats.nth(1).click();
  await expect(page.getByRole('tab',{name:'採買'})).toHaveAttribute('aria-selected','true');
  expect(errors).toEqual([]);
});

test('v214 A1-A6: trip map filter & expandable spend, ledger highlights/proxy/filters/notes, shop summary, notes composer & editedAt',async({page})=>{
  const errors=collectPageErrors(page);
  await setupV214PastTrip(page,{theme:'ehon'});

  /* A1 + A2: 行程頁無地點行程不顯示地圖鈕；點這天的花費展開明細 */
  await page.getByRole('tab',{name:'行程'}).click();
  const noPlaceRow=page.locator('#pastTripPanel .past-trip-row',{hasText:'出發'}).first();
  await expect(noPlaceRow).toBeVisible();
  await expect(noPlaceRow.locator('a.past-trip-map')).toHaveCount(0);
  await expect(page.locator('.past-trip-dayspend-list')).toHaveCount(0);
  await page.locator('.past-trip-dayspend-btn').click();
  await expect(page.locator('.past-trip-dayspend-list')).toBeVisible();

  /* A3: 團體帳把「我」置頂高亮、顯示應收／應付；明細含店家、我分攤金額、未參與分攤降對比與備註 */
  await page.getByRole('tab',{name:'帳務'}).click();
  const meRow=page.locator('#pastTripPanel .past-trip-member-me');
  await expect(meRow).toHaveCount(1);
  await expect(meRow).toContainText('Bar');
  await expect(meRow).toContainText('我');
  await expect(meRow).toContainText('應收');
  await expect(page.locator('#pastTripPanel')).toContainText('ORIX 租車岡山機場');
  await expect(page.locator('#pastTripPanel')).toContainText('我分攤 NT$650');
  await expect(page.locator('#pastTripPanel')).toContainText('註：含全險');
  await expect(page.locator('#pastTripPanel .past-trip-row.is-muted')).toContainText('未參與分攤');

  /* A4: 個人帳代購小結可點篩、僅退稅篩選、單筆顯示備註 */
  await page.getByRole('button',{name:'個人帳'}).click();
  await expect(page.locator('.past-trip-proxy-box')).toContainText('Jane · 2 筆 · NT$736');
  await expect(page.locator('.past-trip-proxy-box')).toContainText('媽媽 · 1 筆 · NT$476');
  await expect(page.locator('#pastTripPanel')).toContainText('註：滿五千免稅現場退現金');
  await page.locator('.past-trip-proxy-chips button',{hasText:'Jane'}).click();
  await expect(page.locator('#pastTripPanel')).toContainText('白桃果醬');
  await expect(page.locator('#pastTripPanel')).not.toContainText('吉備糰子禮盒');
  await page.locator('.past-trip-filters button',{hasText:'僅退稅'}).click();
  await expect(page.locator('#pastTripPanel')).toContainText('免稅藥妝');
  await expect(page.locator('#pastTripPanel')).not.toContainText('手沖咖啡');

  /* A5: 採買頁已買合計（日圓＋台幣）、未記帳標籤、備註 */
  await page.getByRole('tab',{name:'採買'}).click();
  await expect(page.locator('.past-trip-shop-sum')).toContainText('1 項已關聯帳務 · 1 項未記帳');
  await expect(page.locator('.past-trip-shop-sum')).toContainText('¥11,000');
  await expect(page.locator('.past-trip-shop-sum')).toContainText('約 NT$2,200');
  await expect(page.locator('#pastTripPanel')).toContainText('未記帳');
  await expect(page.locator('#pastTripPanel')).toContainText('註：金色包裝限定');

  /* A6: 筆記頁顯示已修改日期，新增框預設收合，點按鈕展開、點取消收合 */
  await page.getByRole('tab',{name:'筆記'}).click();
  await expect(page.locator('.past-trip-note').first()).toContainText('2026/10/25 · 已修改 2026/11/02');
  await expect(page.locator('#pastTripNoteText')).toHaveCount(0);
  await page.getByRole('button',{name:'＋ 新增回顧筆記'}).click();
  await expect(page.locator('#pastTripNoteText')).toBeVisible();
  await page.getByRole('button',{name:'取消',exact:true}).click();
  await expect(page.locator('#pastTripNoteText')).toHaveCount(0);

  /* 320px 窄螢幕無水平溢位 */
  await page.setViewportSize({width:320,height:700});
  await page.getByRole('tab',{name:'總覽'}).click();
  const overflow=await page.evaluate(()=>{
    const p=document.querySelector('#settingsOverlay .settings-panel');
    return p.scrollWidth>p.clientWidth||document.documentElement.scrollWidth>document.documentElement.clientWidth;
  });
  expect(overflow).toBe(false);

  // v231: night theme keeps archived Past Trip tabs and summary legible
  const nightPast=await page.evaluate(()=>{
    applyTheme('night',{persist:false});
    const tab=document.querySelector('.past-trip-tabs button[aria-selected="true"]');
    const sum=document.querySelector('.past-trip-summary');
    return {
      tabBg:tab?getComputedStyle(tab).backgroundColor:'',
      tabFg:tab?getComputedStyle(tab).color:'',
      sumFg:sum?getComputedStyle(sum).color:''
    };
  });
  expect(nightPast.tabBg).toBe('rgb(88, 180, 203)');
  expect(nightPast.tabFg).toBe('rgb(17, 24, 34)');
  expect(nightPast.sumFg).toBe('rgb(238, 243, 248)');

  expect(errors).toEqual([]);
});

// --- v215 ---

test('v215: archived Past Trips stays open across minute ticks and pageshow',async({page})=>{
  const errors=collectPageErrors(page);
  await page.clock.install({time:new Date('2026-12-08T10:00:00+09:00')});
  await installOfflineAppNetwork(page);
  await openApp(page);
  await waitForSyncToSettle(page);
  await page.evaluate(async()=>{
    Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>true});
    window.google={accounts:{oauth2:{initTokenClient(config){return {requestAccessToken(){config.callback({access_token:'qa',expires_in:3600});}};}}}};
    const sheets={};SHEETS.forEach(item=>{sheets[item.key]={csv:CURRENT_SNAPSHOT.sheets[item.key],sourceTime:'2026-10-01T00:00:00.000Z'};});
    const archiveText=await TripArchive.serialize({
      archiveId:'qa-stay-open',sourceSheetId:'qa-sheet',
      trip:{name:'岡山回憶錄',startDate:'2026-10-18',endDate:'2026-10-23'},
      archivedAt:'2026-10-24T00:00:00.000Z',sheets,
      personal:{checks:{},nextStopProgress:{},wants:{},shoppingItems:[],personalLedger:[],proxyTargets:[],ledgerCategories:[],ledgerPayMethods:[],shoppingUnits:[],travelNotes:[],member:'Bar',themeId:'ocean'}
    });
    window.fetch=(inp)=>{
      const url=new URL(String(inp&&inp.url||inp),location.href);
      const json=v=>Promise.resolve(new Response(JSON.stringify(v),{status:200,headers:{'Content-Type':'application/json'}}));
      if(url.pathname.endsWith('/about'))return json({user:{emailAddress:'bar@example.com',permissionId:'account-1'}});
      if(url.pathname.endsWith('/files')&&url.searchParams.has('q')){
        const q=url.searchParams.get('q')||'';
        if(q.includes("value='archive'"))return json({files:[{id:'file-1',name:'a.json',createdTime:'2026-10-24T00:00:00.000Z',appProperties:{trippilot_kind:'archive',trippilot_archive_id:'qa-stay-open',trippilot_status:'complete',trippilot_trip_name:'岡山回憶錄',trippilot_start_date:'2026-10-18',trippilot_end_date:'2026-10-23',trippilot_archived_at:'2026-10-24T00:00:00.000Z'}}]});
        return json({files:[]});
      }
      if(url.pathname.endsWith('/files/file-1'))return Promise.resolve(new Response(archiveText,{status:200}));
      return Promise.reject(new TypeError('unexpected '+url.pathname));
    };
    TripLifecycle.writeState(localStorage,{mode:'complete',archiveId:'qa-stay-open'});
    renderInactiveHome();
  });
  await page.getByRole('button',{name:'過往旅程',exact:true}).click();
  await page.getByRole('button',{name:'連接 Google Drive',exact:true}).click();
  await page.locator('.past-trip-card').first().click();
  await expect(page.locator('.past-trip-summary')).toContainText('岡山回憶錄');

  /* 推進 3 分鐘（會觸發多次 30 秒計時器並跨分鐘）＋ 觸發 pageshow（模擬開地圖後返回） */
  await page.clock.runFor(185000);
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow')));

  await expect(page.locator('#settingsOverlay')).toBeVisible();
  await expect(page.locator('.past-trip-summary')).toContainText('岡山回憶錄');
  expect(await page.evaluate(()=>!!(tripDriveClient&&tripDriveClient.hasSession()))).toBe(true);
  expect(errors).toEqual([]);
});

test('v215: active trip updates clock-now-line text in-place without rebuilding DOM within same stop, and redraws only on stop crossing',async({page})=>{
  const errors=collectPageErrors(page);
  await page.clock.install({time:new Date('2026-10-18T10:00:00+09:00')});
  await installOfflineAppNetwork(page);
  await page.addInitScript(()=>localStorage.setItem('trip_today_mode','"list"'));
  await openApp(page);
  await waitForSyncToSettle(page);
  await page.evaluate(()=>{closeMemberSelector();switchView('today');renderToday();});
  await expect(page.locator('#view-today .clock-now-line')).toHaveText('現在 10:00');

  /* 標記既有 DOM 節點，驗證同一站段（10:00 → 10:05）只原地更新文字、不重建 #todayListCard */
  await page.evaluate(()=>{
    const card=document.getElementById('todayListCard');
    if(card)card.dataset.qaMarker='same-dom';
  });
  await page.clock.runFor(5*60*1000);
  await expect(page.locator('#view-today .clock-now-line')).toHaveText('現在 10:05');
  expect(await page.evaluate(()=>document.getElementById('todayListCard')&&document.getElementById('todayListCard').dataset.qaMarker)).toBe('same-dom');

  /* 開啟設定彈窗時，即使跨分鐘也不觸發背景重繪 */
  await page.evaluate(()=>openSettings('root'));
  await page.clock.runFor(2*60*1000);
  expect(await page.evaluate(()=>document.getElementById('todayListCard')&&document.getElementById('todayListCard').dataset.qaMarker)).toBe('same-dom');
  await page.evaluate(()=>closeSettings());

  /* 行程頁看今天：同一站段內跨分鐘也不重建 .tl DOM */
  await page.getByRole('button',{name:'行程',exact:true}).click();
  await expect(page.locator('#tripNowLine .clock-now-text')).toHaveText('現在 10:07');
  await page.evaluate(()=>{
    const tl=document.querySelector('#view-trip .tl');
    if(tl)tl.dataset.qaMarker='same-trip-dom';
  });
  await page.clock.runFor(2*60*1000);
  await expect(page.locator('#tripNowLine .clock-now-text')).toHaveText('現在 10:09');
  expect(await page.evaluate(()=>document.querySelector('#view-trip .tl')&&document.querySelector('#view-trip .tl').dataset.qaMarker)).toBe('same-trip-dom');

  /* 跨過 11:30 站點後（10:09 → 11:35），lineAt 改變才重繪並移動 #tripNowLine */
  const beforeLineAt=await page.locator('#tripNowLine').getAttribute('data-line-at');
  await page.clock.runFor(86*60*1000);
  await expect(page.locator('#tripNowLine .clock-now-text')).toHaveText('現在 11:35');
  const afterLineAt=await page.locator('#tripNowLine').getAttribute('data-line-at');
  expect(Number(afterLineAt)).toBeGreaterThan(Number(beforeLineAt));
  expect(errors).toEqual([]);
});
