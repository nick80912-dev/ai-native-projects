/* v258 過往旅程的 Google 登入視窗(Bar 2026-12-23 iPhone 回報「重新登入並重試」按了沒反應)
   iPhone 只允許在點擊當下同步開視窗;v257 先等 IndexedDB 查完才開,視窗被擋。
   這裡用同樣的規則假造登入元件:不在點擊當下呼叫就回 popup_failed_to_open。 */
const {test,expect}=require('./support/test');
const {installOfflineAppNetwork,openApp,waitForSyncToSettle}=require('./support/qa-fixture');

async function boot(page,sdkLoaded){
  await installOfflineAppNetwork(page);await openApp(page);await waitForSyncToSettle(page);
  await page.evaluate(sdkLoaded=>{
    Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>true});
    const qa=window.__qa={inTap:false,opened:0,blocked:0,outcome:'ok'};
    /* 點擊事件派送期間才算點擊當下;同步結束,不受機器快慢影響 */
    window.addEventListener('click',()=>{qa.inTap=true;},true);
    window.addEventListener('click',()=>{qa.inTap=false;});
    const google={accounts:{oauth2:{initTokenClient:config=>({requestAccessToken(){
      if(!qa.inTap){qa.blocked++;config.error_callback({type:'popup_failed_to_open'});return;}
      qa.opened++;
      if(qa.outcome==='closed')config.error_callback({type:'popup_closed'});else config.callback({access_token:'qa',expires_in:3600});
    }})}}};
    if(sdkLoaded)window.google=google;else loadTripGoogleIdentity=()=>Promise.resolve().then(()=>{window.google=google;});
    window.fetch=input=>{
      const url=new URL(String(input&&input.url||input),location.href);
      const body=url.pathname.endsWith('/about')?{user:{emailAddress:'bar@example.com',permissionId:'account-1'}}:{files:[{id:'file-a',name:'a.json',createdTime:'2026-10-24T00:00:00.000Z',
        appProperties:{trippilot_kind:'archive',trippilot_archive_id:'archive-a',trippilot_status:'complete',trippilot_trip_name:'岡山四國六天五夜',trippilot_start_date:'2026-10-18',trippilot_end_date:'2026-10-23'}}]};
      return Promise.resolve(new Response(JSON.stringify(body),{status:200,headers:{'Content-Type':'application/json'}}));
    };
    openSettings('root');
  },sdkLoaded);
  await page.getByRole('button',{name:/^過往旅程/}).click();
}
const counts=page=>page.evaluate(()=>[__qa.opened,__qa.blocked]);

for(const sdkLoaded of [false,true])test(`the login window opens inside the tap, also on retry (sign-in script ${sdkLoaded?'already loaded':'loaded on entry'})`,async({page})=>{
  await boot(page,sdkLoaded);
  const connect=page.getByRole('button',{name:'連接 Google Drive',exact:true});
  await expect(connect).toBeVisible();
  expect(await counts(page)).toEqual([0,0]);
  await page.evaluate(()=>{__qa.outcome='closed';});
  await connect.click();
  await expect(page.getByRole('alert')).toHaveText('Google 登入已取消，可以重新登入');
  await page.evaluate(()=>{__qa.outcome='ok';});
  await page.getByRole('button',{name:'重新登入並重試'}).click();
  await expect(page.locator('.past-trip-card')).toContainText('岡山四國六天五夜');
  expect(await counts(page)).toEqual([2,0]);
});

test('a blocked login window says so instead of claiming the login was cancelled',async({page})=>{
  await boot(page,true);
  await expect(page.getByRole('button',{name:'連接 Google Drive',exact:true})).toBeVisible();
  await page.evaluate(()=>loadPastTrips());
  await expect(page.getByRole('alert')).toHaveText('Google 登入視窗沒有打開，請再按一次');
});
