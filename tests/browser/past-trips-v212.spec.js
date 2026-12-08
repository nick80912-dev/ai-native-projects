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
    const sheets={};SHEETS.forEach(item=>{sheets[item.key]={csv:BUILTIN[item.key],sourceTime:'2026-10-01T00:00:00.000Z'};});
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
