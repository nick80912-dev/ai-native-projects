/* v215 過往旅程防自動退出 & 進行中行程「現在」線無感更新驗證
   1. 已封存狀態開啟過往旅程：經過 2 分鐘（30 秒計時器跨過多個分鐘）以及觸發 pageshow，
      都不會關閉 #settingsOverlay，也不會中斷 Google Drive 授權。
   2. 進行中旅程清單模式：同一站段內跨分鐘只原地更新 .clock-now-line 文字（不重建整個 #view-today / #view-trip DOM）；
      跨過下一站時間點才重繪並移動 .clock-now-line；開啟設定頁彈窗時不觸發背景重繪。 */
const {test,expect}=require('./support/test');
const {installOfflineAppNetwork,openApp,waitForSyncToSettle,collectPageErrors}=require('./support/qa-fixture');

test.use({timezoneId:'Asia/Tokyo'});

test('v215: archived Past Trips stays open across minute ticks and pageshow',async({page})=>{
  const errors=collectPageErrors(page);
  await page.clock.install({time:new Date('2026-12-08T10:00:00+09:00')});
  await installOfflineAppNetwork(page);
  await openApp(page);
  await waitForSyncToSettle(page);
  await page.evaluate(async()=>{
    Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>true});
    window.google={accounts:{oauth2:{initTokenClient(config){return {requestAccessToken(){config.callback({access_token:'qa',expires_in:3600});}};}}}};
    const sheets={};SHEETS.forEach(item=>{sheets[item.key]={csv:BUILTIN[item.key],sourceTime:'2026-10-01T00:00:00.000Z'};});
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
