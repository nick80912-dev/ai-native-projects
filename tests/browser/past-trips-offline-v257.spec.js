/* v257 過往旅程離線快取(Bar 2026-12-23 看過對照圖後核准)
   - 打開過的封存與筆記存在這支手機:重新開啟、離線、沒登入 Google 都能看;筆記此時唯讀。
   - 「從這支手機移除」只刪手機這一份;換 Google 帳號會清掉前一個帳號的副本。
   - Drive 讀不到、或封存已從 Drive 刪掉時退回手機副本;副本被改過就不顯示。 */
const {test,expect}=require('./support/test');
const {installOfflineAppNetwork,openApp,waitForSyncToSettle,collectPageErrors}=require('./support/qa-fixture');
test.use({timezoneId:'Asia/Tokyo'});

/* options:account 帳號 ID;online;google 是否已載入登入元件;files Drive 上有哪些封存 */
async function boot(page,options){
  const setup=Object.assign({online:true,google:true,account:'account-1',files:['a','b']},options);
  await openApp(page);await waitForSyncToSettle(page);
  await page.evaluate(async setup=>{
    const qa=window.__qa=Object.assign({logins:0,requests:[],failArchive:false,failNotes:false,failList:false},setup);
    Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>qa.online});
    const google={accounts:{oauth2:{initTokenClient:config=>({requestAccessToken(){qa.logins++;config.callback({access_token:'qa',expires_in:3600});}})}}};
    if(qa.google)window.google=google;
    else{loadTripGoogleIdentity=()=>new Promise(resolve=>{qa.finishSdk=()=>{window.google=google;resolve();};});}
    const sheets={};SHEETS.forEach(item=>{sheets[item.key]={csv:CURRENT_SNAPSHOT.sheets[item.key],sourceTime:'2026-10-01T00:00:00.000Z'};});
    const personal={checks:{},nextStopProgress:{},wants:{},shoppingItems:[],proxyTargets:[],ledgerCategories:[],ledgerPayMethods:[],shoppingUnits:[],travelNotes:[],member:'Bar',themeId:'ocean',
      personalLedger:[{id:'p1',time:'2026-10-19T05:00:00.000Z',member:'Bar',category:'購物',detail:'倉敷帆布包',amountJpy:6600,amountTwd:1430,note:'',payMethod:'信用卡',isProxy:false,proxyTarget:'',inputCurrency:'JPY',isTaxFree:false,priceMode:'included',taxRate:10,couponAmount:0}]};
    const trips={a:{name:'岡山四國六天五夜',startDate:'2026-10-18',endDate:'2026-10-23'},b:{name:'沖繩三天兩夜',startDate:'2025-05-01',endDate:'2025-05-03'}};
    const texts={};for(const key of Object.keys(trips))texts[key]=await TripArchive.serialize({archiveId:'archive-'+key,sourceSheetId:'qa-sheet',trip:trips[key],archivedAt:'2026-10-24T00:00:00.000Z',sheets,personal});
    qa.notes=qa.notes||[{id:'note-1',text:'瀨戶大橋的夕陽很美。',createdAt:'2026-10-25T00:00:00.000Z'}];
    window.fetch=(input,request)=>{
      const url=new URL(String(input&&input.url||input),location.href),q=url.searchParams.get('q')||'',method=request&&request.method||'GET';
      if(!qa.online)return Promise.reject(new TypeError('QA_OFFLINE'));
      const json=value=>Promise.resolve(new Response(JSON.stringify(value),{status:200,headers:{'Content-Type':'application/json'}}));
      qa.requests.push(method+' '+url.pathname);
      if(url.pathname.endsWith('/about'))return json({user:{emailAddress:qa.account+'@example.com',permissionId:qa.account}});
      if(q.includes("value='archive'"))return qa.failList?Promise.resolve(new Response('',{status:500})):json({files:qa.files.map(key=>({id:'file-'+key,name:key+'.json',createdTime:'2026-10-24T00:00:00.000Z',
        appProperties:{trippilot_kind:'archive',trippilot_archive_id:'archive-'+key,trippilot_status:'complete',trippilot_trip_name:trips[key].name,trippilot_start_date:trips[key].startDate,trippilot_end_date:trips[key].endDate}}))});
      if(q.includes("value='note'")){
        if(qa.failNotes)return Promise.resolve(new Response('',{status:500}));
        const match=q.match(/trippilot_note_id' and value='([^']+)'/);
        return json({files:!q.includes('archive-a')?[]:qa.notes.map((note,i)=>({note,i})).filter(row=>!match||row.note.id===match[1]).map(row=>({id:'note-file-'+row.i,createdTime:row.note.createdAt,appProperties:{trippilot_status:'complete'}}))});
      }
      if(q)return json({files:[{id:'folder-1',appProperties:{trippilot_kind:'folder'}}]});
      if(url.pathname.includes('/upload/drive/v3/files')&&method==='POST')return Promise.resolve(new Response('',{status:200,headers:{Location:'https://www.googleapis.com/upload/session-1'}}));
      if(url.pathname.endsWith('/upload/session-1')){qa.notes.push(JSON.parse(request.body));return json({id:'note-file-'+(qa.notes.length-1)});}
      if(method==='PATCH')return json({id:url.pathname.split('/').pop(),appProperties:{trippilot_status:'complete'}});
      const note=url.pathname.match(/note-file-(\d+)$/);if(note)return json(qa.notes[Number(note[1])]);
      const file=url.pathname.match(/\/files\/file-(\w)$/);if(file)return Promise.resolve(qa.failArchive?new Response('',{status:500}):new Response(texts[file[1]],{status:200}));
      return Promise.reject(new TypeError('unexpected '+url.pathname));
    };
    openSettings('root');
  },setup);
  await page.getByRole('button',{name:/^過往旅程/}).click();
}
const card=(page,name)=>page.locator('.past-trip-card').filter({hasText:name});
const open=async(page,name)=>{await card(page,name).click();await expect(page.getByRole('tab',{name:'總覽'})).toBeVisible();};
const copies=page=>page.evaluate(()=>pastTripStore().list().then(items=>items.map(item=>item.fileId).sort()));
const back=page=>page.evaluate(()=>closePastTrip());
/* 第一次:登入、打開岡山,等封存與筆記都存進手機 */
async function saveOkayama(page){
  await boot(page);
  await page.getByRole('button',{name:'連接 Google Drive',exact:true}).click();
  await expect(card(page,'岡山')).toBeVisible();
  await expect(page.locator('.past-trip-saved')).toHaveCount(0);
  await open(page,'岡山');
  await expect(page.locator('.past-trip-local')).toContainText('這趟已存在這支手機');
  await expect.poll(()=>page.evaluate(()=>pastTripStore().read('file-a').then(copy=>copy.notes.length))).toBe(1);
}

test.beforeEach(async({page})=>{await installOfflineAppNetwork(page);});

test('an opened trip is readable after a restart with no network and no Google sign-in',async({page})=>{
  const errors=collectPageErrors(page);
  await saveOkayama(page);
  await boot(page,{online:false,google:false});
  await expect(page.locator('.past-trip-intro')).toHaveText('目前離線，顯示存在這支手機的旅程。');
  await expect(page.locator('.past-trip-card')).toHaveCount(1);
  await expect(page.locator('.past-trip-connect')).toHaveCount(0);
  await open(page,'岡山');
  await expect(page.locator('.past-trip-stat').first()).toContainText('NT$1,430');
  await page.getByRole('tab',{name:'行程'}).click();
  await expect(page.locator('#pastTripPanel h3').first()).toContainText('第 1 天');
  await page.getByRole('tab',{name:'帳務'}).click();await page.getByRole('tab',{name:'採買'}).click();
  await page.getByRole('tab',{name:'筆記'}).click();
  await expect(page.locator('#pastTripPanel')).toContainText('瀨戶大橋的夕陽很美。');
  await expect(page.locator('#pastTripPanel')).toContainText('目前離線，只能看。連線並登入 Google 後才能新增或修改筆記。');
  await expect(page.locator('#pastTripPanel button,#pastTripPanel textarea')).toHaveCount(0);
  expect(await page.evaluate(()=>[__qa.logins,__qa.requests.length])).toEqual([0,0]);
  expect(errors).toEqual([]);
});

test('online without signing in: saved trips open at once, and the button connects to the full list',async({page})=>{
  await saveOkayama(page);
  await boot(page,{google:false});
  await expect(page.locator('.past-trip-intro')).toHaveText('以下是存在這支手機的旅程，不用登入就能看。');
  await expect(page.locator('.past-trip-connect')).toBeDisabled();
  await page.evaluate(()=>__qa.finishSdk());
  await expect(page.locator('.past-trip-connect')).toHaveText('連接 Google Drive 看全部旅程');
  await open(page,'岡山');await page.getByRole('tab',{name:'筆記'}).click();
  await expect(page.locator('#pastTripPanel')).toContainText('還沒登入 Google，只能看。');
  expect(await page.evaluate(()=>__qa.logins)).toBe(0);
  await back(page);
  await page.locator('.past-trip-connect').click();
  await expect(page.locator('.past-trip-card')).toHaveCount(2);
  await expect(card(page,'岡山').locator('.past-trip-saved')).toHaveText('已存在這支手機');
  await expect(card(page,'沖繩').locator('.past-trip-saved')).toHaveCount(0);
  await expect(page.locator('.past-trip-connect')).toHaveCount(0);
  /* 登入後可以寫筆記,手機那一份跟著更新 */
  await open(page,'岡山');await page.getByRole('tab',{name:'筆記'}).click();
  await page.getByRole('button',{name:'＋ 新增回顧筆記'}).click();
  await page.locator('#pastTripNoteText').fill('下次多留一天在直島。');
  await page.getByRole('button',{name:'新增回顧筆記',exact:true}).click();
  await expect(page.locator('.past-trip-note')).toHaveCount(2);
  await expect.poll(()=>page.evaluate(()=>pastTripStore().read('file-a').then(copy=>copy.notes.length))).toBe(2);
});

test('removing the phone copy asks first, leaves Google Drive alone, and does not come back by itself',async({page})=>{
  await saveOkayama(page);
  let message='';
  page.once('dialog',dialog=>{message=dialog.message();dialog.dismiss();});
  await page.getByRole('button',{name:'從這支手機移除'}).click();
  expect(message).toContain('岡山四國六天五夜');expect(message).toContain('Google 雲端硬碟裡的封存不受影響');
  expect(await copies(page)).toEqual(['file-a']);
  const before=await page.evaluate(()=>__qa.requests.length);
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'從這支手機移除'}).click();
  await expect(page.locator('.past-trip-local')).toHaveCount(0);
  expect(await copies(page)).toEqual([]);
  expect(await page.evaluate(()=>__qa.requests.length)).toBe(before);
  await back(page);
  await expect(page.locator('.past-trip-saved')).toHaveCount(0);
  await boot(page,{online:false});
  await expect(page.getByRole('alert')).toHaveText('目前離線，無法讀取過往旅程；連線後請重試。');
});

test('removing the last copy while offline returns to the plain offline message',async({page})=>{
  await saveOkayama(page);
  await boot(page,{online:false});await open(page,'岡山');
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'從這支手機移除'}).click();
  await expect(page.getByRole('alert')).toHaveText('目前離線，無法讀取過往旅程；連線後請重試。');
  await expect(page.locator('.past-trip-card')).toHaveCount(0);
  /* 有網路、沒登入時移除最後一趟:只顯示連接按鈕,不自動跳登入 */
  await saveOkayama(page);
  await boot(page);await open(page,'岡山');
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'從這支手機移除'}).click();
  await expect(page.getByRole('button',{name:'連接 Google Drive',exact:true})).toBeVisible();
  expect(await page.evaluate(()=>__qa.logins)).toBe(0);
});

test('signing in with another Google account clears the previous account\'s copies',async({page})=>{
  await saveOkayama(page);
  await boot(page,{account:'account-2',files:['b']});
  await page.locator('.past-trip-connect').click();
  await expect(card(page,'沖繩')).toBeVisible();
  await expect(card(page,'岡山')).toHaveCount(0);
  expect(await copies(page)).toEqual([]);
  await open(page,'沖繩');
  await expect.poll(()=>copies(page)).toEqual(['file-b']);
});

test('falls back to the phone copy when Google Drive fails or no longer has the archive',async({page})=>{
  await saveOkayama(page);
  /* 清單讀不到 */
  await boot(page);await page.evaluate(()=>{__qa.failList=true;});
  await page.locator('.past-trip-connect').click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(card(page,'岡山')).toBeVisible();
  /* 清單讀得到、封存與筆記讀不到 */
  await page.evaluate(()=>{__qa.failList=false;__qa.failArchive=true;__qa.failNotes=true;});
  await page.locator('.past-trip-connect').click();
  await expect(card(page,'沖繩')).toBeVisible();
  await open(page,'岡山');await page.getByRole('tab',{name:'筆記'}).click();
  await expect(page.locator('#pastTripPanel')).toContainText('瀨戶大橋的夕陽很美。');
  await expect(page.locator('#pastTripPanel')).toContainText('目前讀不到 Google Drive');
  /* 封存已從 Drive 刪掉:照樣列出,移除時講清楚會不見 */
  await boot(page,{files:['b']});await page.locator('.past-trip-connect').click();
  await expect(page.locator('.past-trip-card')).toHaveCount(2);
  await open(page,'岡山');
  await expect(page.locator('.past-trip-local')).toContainText('移除後就看不到了');
  let message='';page.once('dialog',dialog=>{message=dialog.message();dialog.accept();});
  await page.getByRole('button',{name:'從這支手機移除'}).click();
  expect(message).toContain('移除後就看不到了');
  await expect(page.locator('.past-trip-card')).toHaveCount(1);
});

test('a damaged copy is not shown, and a phone that cannot store still reads online',async({page})=>{
  await saveOkayama(page);
  await page.evaluate(()=>new Promise((resolve,reject)=>{
    const request=indexedDB.open('trip-past-trips');
    request.onsuccess=()=>{const tx=request.result.transaction('archives','readwrite'),store=tx.objectStore('archives'),get=store.get('file-a');
      get.onsuccess=()=>{const row=get.result;row.text=row.text.replace('岡山四國','竄改四國');store.put(row);};tx.oncomplete=()=>{request.result.close();resolve();};tx.onerror=reject;};
  }));
  await boot(page,{online:false});await card(page,'岡山').click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByRole('tab')).toHaveCount(0);

  await boot(page);
  await page.evaluate(()=>{pastTripStoreInstance=PastTripStore.createStore({driver:{list:async()=>[],get:async()=>null,put:async()=>{throw new Error('quota');},remove:async()=>null}});});
  await page.locator('.past-trip-connect').click();await open(page,'岡山');
  await expect(page.locator('.past-trip-local')).toContainText('這趟沒能存到這支手機');
  await expect(page.locator('.past-trip-stat').first()).toContainText('NT$1,430');
});

test('clearing the current trip keeps the phone copies',async({page})=>{
  await saveOkayama(page);
  await page.evaluate(()=>{Object.keys(localStorage).forEach(key=>{if(key.indexOf('trip_')===0)localStorage.removeItem(key);});return shoppingPhotoStore.clearAll();});
  expect(await copies(page)).toEqual(['file-a']);
});

test('the new text and buttons are readable in every theme and fit a 320px phone',async({page})=>{
  await page.setViewportSize({width:320,height:700});
  await saveOkayama(page);await boot(page);
  await expect(page.locator('.past-trip-connect')).toBeVisible();
  const themes=await page.evaluate(()=>Object.keys(THEME_REGISTRY));
  expect(themes.length).toBeGreaterThan(5);
  for(const where of ['list','trip']){
    if(where==='trip')await open(page,'岡山');
    for(const theme of themes){
      const result=await page.evaluate(theme=>{
        applyTheme(theme,{persist:false});
        const lum=c=>{const v=c.map(x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4);});return .2126*v[0]+.7152*v[1]+.0722*v[2];};
        const rgb=t=>{const c=document.createElement('canvas').getContext('2d');c.fillStyle=t;c.fillRect(0,0,1,1);return [...c.getImageData(0,0,1,1).data];};
        const low=[];
        document.querySelectorAll('.past-trip-saved,.past-trip-connect,.past-trip-intro,.past-trip-local p,.past-trip-local button').forEach(el=>{
          let node=el,bg=[255,255,255,0];while(node&&(bg=rgb(getComputedStyle(node).backgroundColor))[3]<250)node=node.parentElement;
          const a=lum(rgb(getComputedStyle(el).color).slice(0,3)),b=lum(bg.slice(0,3)),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
          if(ratio<4.5)low.push(el.className+' '+ratio.toFixed(2));
        });
        const panel=document.querySelector('.settings-panel'),button=document.querySelector('.past-trip-local button,.past-trip-connect');
        return {low,overflow:panel.scrollWidth>panel.clientWidth,tap:button.getBoundingClientRect().height};
      },theme);
      expect(result.low,theme+' '+where).toEqual([]);
      expect(result.overflow,theme+' '+where).toBe(false);
      if(where==='trip')expect(result.tap).toBeGreaterThanOrEqual(44);
    }
  }
});
