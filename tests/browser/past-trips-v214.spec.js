/* v214 封存旅程儀表板與分頁全面升級驗證（D1–D4、A1–A6、N1–N2）
   - D1: Hero 4 格口徑一致（個人帳不含代購，小字註明代購筆數；團體帳顯示我的分攤與參與筆數）。
   - D2: 圓餅圖中心顯示日均花費與天數；個人帳付款方式比例條。
   - D3: 每日花費長條圖（最高日高亮、點擊直跳該天行程並展開當天花費）。
   - D4: 點 Hero 格直接切分頁；點圓餅圖類別自動跳到金額較多那邊並套用篩選。
   - A1: 行程頁無綁定地點（如「出發」「午餐時間」）不顯示地圖鈕。
   - A2: 行程頁「這天的花費」可展開個人＋團體分攤明細。
   - A3: 團體帳結算將「我」置頂高亮並顯示應收／應付／已結清；明細顯示店家、我分攤金額與未參與分攤。
   - A4: 個人帳代購對象小結（點對象篩選）、類別／僅代購／僅退稅膠囊、單筆顯示備註。
   - A5: 採買頁顯示已買已記帳合計（日圓＋台幣）、單列台幣與備註、未記帳標籤。
   - A6: 筆記頁已有筆記時預設收合新增輸入框；修改過的筆記顯示「已修改」日期。
   - N1: 5 分頁列包在 .past-trip-sticky 內捲動置頂。
   - N2: 「顯示原始資料」僅在總覽頁最底出現，其他 4 個分頁不出現。 */
const {test,expect}=require('./support/test');
const {installOfflineAppNetwork,openApp,waitForSyncToSettle,collectPageErrors}=require('./support/qa-fixture');

test.use({timezoneId:'Asia/Tokyo'});

async function setupV214PastTrip(page,{theme='ocean'}={}){
  await installOfflineAppNetwork(page);
  await openApp(page);
  await waitForSyncToSettle(page);
  await page.evaluate(async(theme)=>{
    applyTheme(theme,{persist:false});
    Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>true});
    window.google={accounts:{oauth2:{initTokenClient(config){return {requestAccessToken(){config.callback({access_token:'qa',expires_in:3600});}};}}}};
    const sheets={};SHEETS.forEach(item=>{sheets[item.key]={csv:BUILTIN[item.key],sourceTime:'2026-10-01T00:00:00.000Z'};});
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
  expect(errors).toEqual([]);
});
