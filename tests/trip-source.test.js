/* tests/trip-source.test.js — 第二階段「連接新旅程」的來源紀錄與連接交易（v150）
   規格：docs/superpowers/specs/2026-10-08-connect-new-trip-design.md §3、§5、§6、§7。 */
const assert=require('assert');
const TripLifecycle=require('../trip-lifecycle.js');
const TripSource=require('../trip-source.js');

const PUB='2PACX-1vT'+'a'.repeat(70);
const ENDPOINT='https://script.google.com/macros/s/AKfycbz'+'b'.repeat(60)+'/exec';

function memoryStorage(seed){
  const values=Object.assign({},seed||{});
  return {
    values,
    get length(){return Object.keys(values).length;},
    key(index){return Object.keys(values)[index]||null;},
    getItem(key){return Object.prototype.hasOwnProperty.call(values,key)?values[key]:null;},
    setItem(key,value){values[key]=String(value);},
    removeItem(key){delete values[key];}
  };
}

/* ---- 連結解析：只接受「發布到網路」，編輯連結要明確指出 ---- */
assert.deepStrictEqual(TripSource.parsePublishedLink('https://docs.google.com/spreadsheets/d/e/'+PUB+'/pubhtml'),{ok:true,pubId:PUB});
assert.deepStrictEqual(TripSource.parsePublishedLink(' https://docs.google.com/spreadsheets/d/e/'+PUB+'/pub?output=csv&gid=0 '),{ok:true,pubId:PUB});
assert.deepStrictEqual(TripSource.parsePublishedLink('https://docs.google.com/spreadsheets/d/e/'+PUB+'/pubhtml#gid=1'),{ok:true,pubId:PUB});
assert.deepStrictEqual(TripSource.parsePublishedLink(PUB),{ok:true,pubId:PUB},'a bare publish ID is accepted');
assert.strictEqual(TripSource.parsePublishedLink('https://docs.google.com/spreadsheets/d/1B5g7KuVi2WaFVVSdhqRMeTQV_tBpgnzOAv6aMQdFZJw/edit#gid=0').reason,'edit-link');
assert.strictEqual(TripSource.parsePublishedLink('').reason,'empty');
['http://docs.google.com/spreadsheets/d/e/'+PUB+'/pubhtml','https://evil.example/spreadsheets/d/e/'+PUB+'/pubhtml',
 'https://docs.google.com/spreadsheets/d/e/2PACX-short/pubhtml','https://docs.google.com/spreadsheets/d/e/'+PUB+'/edit'].forEach(function(link){
  assert.strictEqual(TripSource.parsePublishedLink(link).ok,false,link+' is rejected');
});
assert.strictEqual(TripSource.pubBaseFor(PUB),'https://docs.google.com/spreadsheets/d/e/'+PUB+'/pub?single=true&output=csv&gid=');
assert.throws(function(){TripSource.pubBaseFor('nope');},/publish/i);

/* ---- Endpoint 與 Trip ID 格式 ---- */
assert.strictEqual(TripSource.validEndpoint(ENDPOINT),true);
['http://script.google.com/macros/s/AKfycbzxxxxxxxxxxxx/exec','https://script.google.com/macros/s/AKfycbzxxxxxxxxxxxx/dev',
 'https://script.google.com.evil.example/macros/s/AKfycbzxxxxxxxxxxxx/exec',''].forEach(function(url){
  assert.strictEqual(TripSource.validEndpoint(url),false,url+' is not a deployed Apps Script endpoint');
});
assert.strictEqual(TripSource.validTripId('kyushu-2027_spring'),true);
['ab','has space','中文','x'.repeat(41)].forEach(function(id){assert.strictEqual(TripSource.validTripId(id),false,id);});

/* ---- 來源紀錄讀寫與 key ---- */
let storage=memoryStorage();
assert.deepStrictEqual(TripSource.readSource(storage),{status:'missing',record:null});
const sheetRecord={kind:'sheet',pubId:PUB,ledgerEndpoint:ENDPOINT,tripId:'kyushu-2027',tripName:'九州五日',startDate:'2027-03-01',endDate:'2027-03-05',connectedAt:1};
TripSource.writeSource(storage,sheetRecord);
assert.strictEqual(TripSource.readSource(storage).status,'ok');
assert.strictEqual(TripSource.sourceKey(TripSource.readSource(storage).record),'sheet:kyushu-2027');
assert.strictEqual(TripSource.sourceKey({kind:'legacy'}),'legacy');
assert.strictEqual(TripSource.sourceKey(null),'legacy','no record means the built-in Okayama source');
storage.setItem(TripSource.SOURCE_KEY,'{broken');
assert.strictEqual(TripSource.readSource(storage).status,'corrupt','a damaged record never silently becomes the legacy source');
storage.setItem(TripSource.SOURCE_KEY,JSON.stringify(Object.assign({},sheetRecord,{ledgerEndpoint:'https://example.com/exec'})));
assert.strictEqual(TripSource.readSource(storage).status,'corrupt','an invalid endpoint is treated as damage');
assert.throws(function(){TripSource.writeSource(memoryStorage(),Object.assign({},sheetRecord,{tripId:'x'}));},/Trip ID/);
const noPersist=memoryStorage();noPersist.setItem=function(){};
assert.throws(function(){TripSource.writeSource(noPersist,sheetRecord);},/persist/i);

/* ---- 開機分類：用過這趟的手機沿用岡山；新手機為「尚未連接」 ---- */
/* 岡山保護期在台灣時間 2026-10-24 00:00 結束。下面的規則都以保護期之後為準，保護期另外測。 */
const AFTER_GRACE=Date.parse('2026-10-24T00:00:00+08:00');
const IN_GRACE=Date.parse('2026-10-11T09:00:00+08:00');
function classify(seed,mode,now){
  const s=memoryStorage(seed);
  if(mode)TripLifecycle.writeState(s,{mode:mode,archiveId:null});
  return TripSource.classifyBoot(s,TripLifecycle,now===undefined?AFTER_GRACE:now);
}
assert.strictEqual(classify({}),'mark-unconnected','a fresh device starts unconnected');
assert.strictEqual(classify({trip_data_snapshot_state:'{"formatVersion":1}',trip_member:'Amy',trip_theme:'ocean',trip_checks:'{}',
  trip_next_stop_progress:'{"10/18":{"done":{},"skip":{},"autoSkip":{}}}',trip_ledger_queue:'[]'}),'mark-unconnected',
  'caches, a picked name and empty maps (e.g. after passing through the v110 bridge) do not make a device legacy');
assert.strictEqual(classify({trip_checks:'{"10/18_2":true}'}),'migrate-legacy');
assert.strictEqual(classify({trip_next_stop_progress:'{"10/19":{"done":{},"skip":{"10/19_1":true},"autoSkip":{"10/19_1":true}}}'}),'migrate-legacy');
assert.strictEqual(classify({trip_ledger_queue:'[{"id":"1"}]'}),'migrate-legacy','an unsent group record keeps the device on its trip');
assert.strictEqual(classify({trip_personal_ledger:'[{"id":"p"}]'}),'migrate-legacy');
assert.strictEqual(classify({trip_shopping_list:'[{"id":"s"}]'}),'migrate-legacy');
assert.strictEqual(classify({trip_ledger_delivery_bridge:'{"r1":{"id":"r1"}}'}),'migrate-legacy');
assert.strictEqual(classify({trip_travel_notes:'[{"id":"n"}]'}),'migrate-legacy');
assert.strictEqual(classify({trip_checks:'not json'}),'migrate-legacy','unreadable personal data is kept, not discarded');
assert.strictEqual(classify({trip_checks:'{"10/18_2":true}'},'complete'),'inactive','an inactive device is left alone');
assert.strictEqual(classify({},'unconnected'),'inactive');
assert.strictEqual(classify({trip_source:JSON.stringify(sheetRecord)}),'use');
assert.strictEqual(classify({trip_source:'{broken'}),'corrupt');

/* ---- 岡山保護期：10/24 以前沒有紀錄的手機也沿用岡山 ---- */
assert.strictEqual(TripSource.LEGACY_GRACE_UNTIL,AFTER_GRACE,'the grace period ends at 2026-10-24 00:00 Taiwan time');
assert.strictEqual(classify({},null,IN_GRACE),'legacy-grace','a fresh device before the Okayama trip ends stays on Okayama');
assert.strictEqual(classify({trip_member:'Amy',trip_data_snapshot_state:'{"formatVersion":1}'},null,AFTER_GRACE-1),'legacy-grace',
  'the last millisecond of 10/23 is still inside the grace period');
assert.strictEqual(classify({},null,AFTER_GRACE),'mark-unconnected','from 10/24 a fresh device starts unconnected');
assert.strictEqual(classify({trip_checks:'{"10/18_2":true}'},null,IN_GRACE),'migrate-legacy','a device with records is legacy for its own reason');
assert.strictEqual(classify({},'unconnected',IN_GRACE),'inactive','the grace period never reopens an inactive device');
assert.strictEqual(classify({},'complete',IN_GRACE),'inactive','a cleared device can still connect a new trip during the grace period');
assert.strictEqual(classify({trip_source:JSON.stringify(sheetRecord)},null,IN_GRACE),'use','a connected device keeps its trip');
assert.strictEqual(classify({trip_source:'{broken'},null,IN_GRACE),'corrupt','damage is never hidden by the grace period');
{
  const realNow=Date.now;
  try{
    Date.now=function(){return IN_GRACE;};
    assert.strictEqual(TripSource.classifyBoot(memoryStorage({}),TripLifecycle),'legacy-grace','without an explicit time the device clock is used');
    Date.now=function(){return AFTER_GRACE;};
    assert.strictEqual(TripSource.classifyBoot(memoryStorage({}),TripLifecycle),'mark-unconnected');
  }finally{Date.now=realNow;}
}

/* ---- lifecycle：unconnected 與 activate ---- */
storage=memoryStorage();
TripLifecycle.writeState(storage,{mode:'unconnected'});
assert.strictEqual(TripLifecycle.readState(storage).mode,'unconnected');
TripLifecycle.activate(storage);
assert.strictEqual(TripLifecycle.readState(storage).mode,'active');
assert.strictEqual(storage.getItem(TripLifecycle.STATE_KEY),null);

/* ---- 連接交易 ---- */
function goodCfg(){return {tripname:'九州五日',startdate:'2027-03-01',enddate:'2027-03-05',tripId:'kyushu-2027',ledgerEndpoint:ENDPOINT,exchangeRate:'0.21',ledgerDefaultCurrency:'JPY'};}
/* goodCfg 的每個欄位名稱都必須是 schema.js 真正產生的 TripConfig 欄位（parseKeyValue 以 field 為鍵）。
   早期版本把 exchangeRate 寫成小寫，真實試算表會永遠卡在幣別檢查。 */
(function(){
  const fs=require('fs'),vm=require('vm'),sandbox={};
  vm.createContext(sandbox);vm.runInContext(fs.readFileSync(require('path').join(__dirname,'..','schema.js'),'utf8'),sandbox);
  const fields=sandbox.SCHEMA.sheets.cfg.keys.map(function(key){return key.field;});
  Object.keys(goodCfg()).forEach(function(field){assert(fields.indexOf(field)>=0,'schema.js defines TripConfig field '+field);});
})();
function harness(options){
  options=options||{};
  const s=memoryStorage(options.seed||{trip_snap_old:'x',trip_checks:'{"10/18_2":true}',v2_cache_itin:'{}',unrelated:'keep'});
  if(options.mode!==null)TripLifecycle.writeState(s,{mode:options.mode||'complete',archiveId:null});
  const calls={download:[],info:[],photos:0,snapshots:[]};
  const flow=TripSource.createConnectFlow({
    storage:s,lifecycle:TripLifecycle,
    download:function(pubBase){calls.download.push(pubBase);return options.download?options.download(pubBase):Promise.resolve({raw:{cfg:'x'}});},
    prepare:function(raw,sourceKey){
      if(options.prepare)return options.prepare(raw,sourceKey);
      return {db:{cfg:options.cfg||goodCfg(),trip:{days:[{date:'03/01',items:[{act:'a'},{act:'b'}]},{date:'03/02',items:[{act:'c'}]}]},ledger:[{recordType:'identity_registration',member:'Bar'}]},
        snapshot:{formatVersion:1,generationId:'g',sourceKey:sourceKey,sheets:{}}};
    },
    fetchInfo:function(endpoint){calls.info.push(endpoint);return options.info?options.info(endpoint):Promise.resolve({ok:true,tripId:'kyushu-2027',ledgerHeaderOk:true});},
    clearPhotos:function(){calls.photos++;return options.photos?options.photos():Promise.resolve();},
    writeSnapshot:function(snapshot){
      if(options.writeSnapshot)return options.writeSnapshot(snapshot);
      calls.snapshots.push(snapshot);s.setItem('trip_data_snapshot_state',JSON.stringify({formatVersion:1,active:snapshot,previous:null}));
    },
    members:function(db){return ['Bar'];},
    fetchTabs:options.tabs?function(url){calls.tabs=(calls.tabs||[]).concat(url);return options.tabs(url);}:undefined,
    now:function(){return 42;}
  });
  return {storage:s,flow,calls};
}
function expectCode(promise,code,label){
  return promise.then(function(){assert.fail(label+' should fail with '+code);},function(error){assert.strictEqual(error.code,code,label+': '+error.message);});
}

(async function(){
  /* 成功：預覽 → 確認後清掉舊旅程資料、寫入快照與來源、狀態轉為進行中 */
  let h=harness();
  const candidate=await h.flow.inspect('https://docs.google.com/spreadsheets/d/e/'+PUB+'/pubhtml');
  assert.deepStrictEqual(h.calls.download,[TripSource.pubBaseFor(PUB)]);
  assert.deepStrictEqual(h.calls.info,[ENDPOINT]);
  /* v205/v213:預覽多列幣別、匯率、結算幣別、選填分頁與分帳程式／收據辨識狀態;舊版 Apps Script(沒回報版本)會出一條提醒 */
  assert.deepStrictEqual(JSON.parse(JSON.stringify(candidate.preview)),{tripName:'九州五日',startDate:'2027-03-01',endDate:'2027-03-05',dayCount:2,stopCount:3,days:[{date:'03/01',count:2},{date:'03/02',count:1}],members:['Bar'],
    currency:'JPY',exchangeRate:'0.21',settlementCurrency:'JPY',optional:{weather:false,checklist:false,flights:false},
    scriptVersion:'',scriptUpToDate:false,receiptRecognition:null,
    warnings:['Apps Script 是舊版：請貼上最新的 ledger-sync.gs，再到「部署 → 管理部署作業」更新成新版本']});
  const readyCandidate=await harness({info:function(){return Promise.resolve({ok:true,tripId:'kyushu-2027',ledgerHeaderOk:true,scriptVersion:'2026-11-19',receiptRecognition:true});}}).flow.inspect(PUB);
  assert.strictEqual(readyCandidate.preview.scriptVersion,'2026-11-19');
  assert.strictEqual(readyCandidate.preview.scriptUpToDate,true);
  assert.strictEqual(readyCandidate.preview.receiptRecognition,true);
  assert.deepStrictEqual(readyCandidate.preview.warnings,[]);
  assert.strictEqual(h.storage.getItem(TripSource.SOURCE_KEY),null,'inspect never writes');
  assert.strictEqual(TripLifecycle.readState(h.storage).mode,'complete');
  const result=await h.flow.commit(candidate);
  assert.strictEqual(result.sourceKey,'sheet:kyushu-2027');
  assert.strictEqual(TripLifecycle.readState(h.storage).mode,'active');
  assert.strictEqual(TripSource.readSource(h.storage).record.tripId,'kyushu-2027');
  assert.strictEqual(TripSource.readSource(h.storage).record.connectedAt,42);
  assert.strictEqual(h.storage.getItem('trip_checks'),null,'old trip progress is cleared before the new trip starts');
  assert.strictEqual(h.storage.getItem('v2_cache_itin'),null);
  assert.strictEqual(h.storage.getItem('unrelated'),'keep');
  assert.strictEqual(h.storage.getItem(TripSource.PENDING_KEY),null);
  assert.strictEqual(h.calls.photos,1,'old shopping photos are cleared too');
  assert.strictEqual(JSON.parse(h.storage.getItem('trip_data_snapshot_state')).active.sourceKey,'sheet:kyushu-2027');

  /* 只能在「已清除」或「尚未連接」時連接 */
  await expectCode(harness({mode:null}).flow.inspect(PUB),'NOT_INACTIVE','an active trip cannot connect');
  h=harness({mode:'unconnected'});
  await h.flow.commit(await h.flow.inspect(PUB));
  assert.strictEqual(TripLifecycle.readState(h.storage).mode,'active','an unconnected device can connect');

  /* 各種失敗都不改變手機 */
  await expectCode(harness().flow.inspect('https://docs.google.com/spreadsheets/d/abc123/edit'),'LINK_EDIT','edit link');
  await expectCode(harness().flow.inspect('hello'),'LINK_INVALID','garbage link');
  await expectCode(harness({download:function(){return Promise.reject(new Error('offline'));}}).flow.inspect(PUB),'DOWNLOAD','offline');
  await expectCode(harness({prepare:function(){const e=new Error('缺少欄位');e.stage='structure';throw e;}}).flow.inspect(PUB),'STRUCTURE','missing columns');
  await expectCode(harness({cfg:Object.assign(goodCfg(),{tripId:''})}).flow.inspect(PUB),'CFG_TRIP_ID','no Trip ID');
  await expectCode(harness({cfg:Object.assign(goodCfg(),{ledgerEndpoint:'https://example.com/x'})}).flow.inspect(PUB),'CFG_ENDPOINT','bad endpoint');
  await expectCode(harness({cfg:Object.assign(goodCfg(),{startdate:'2027-03-05',enddate:'2027-03-01'})}).flow.inspect(PUB),'CFG_DATES','reversed dates');
  await expectCode(harness({cfg:Object.assign(goodCfg(),{ledgerDefaultCurrency:'USD'})}).flow.inspect(PUB),'CFG_CURRENCY','unsupported currency');
  await expectCode(harness({cfg:Object.assign(goodCfg(),{exchangeRate:'0'})}).flow.inspect(PUB),'CFG_CURRENCY','zero exchange rate');
  /* v168(backlog #62):不限日本;匯率可以之後在 App 補填 */
  await expectCode(harness({cfg:Object.assign(goodCfg(),{currency:'KR'})}).flow.inspect(PUB),'CFG_CURRENCY','Currency must be a three-letter code');
  await expectCode(harness({cfg:Object.assign(goodCfg(),{currency:'KRW',ledgerDefaultCurrency:'JPY'})}).flow.inspect(PUB),'CFG_CURRENCY','a third currency cannot be the settlement currency');
  assert.strictEqual((await harness({cfg:Object.assign(goodCfg(),{exchangeRate:''})}).flow.inspect(PUB)).tripId,'kyushu-2027','a Sheet without an exchange rate can be connected');
  assert.strictEqual((await harness({cfg:Object.assign(goodCfg(),{currency:'KRW',ledgerDefaultCurrency:'KRW'})}).flow.inspect(PUB)).tripId,'kyushu-2027','a KRW trip can be connected');
  await expectCode(harness({info:function(){return Promise.reject(new Error('blocked'));}}).flow.inspect(PUB),'INFO_FAILED','endpoint unreachable');
  await expectCode(harness({info:function(){return Promise.resolve({ok:true,tripId:'other-trip',ledgerHeaderOk:true});}}).flow.inspect(PUB),'INFO_MISMATCH','endpoint belongs to another Sheet');
  await expectCode(harness({info:function(){return Promise.resolve({ok:true,tripId:'kyushu-2027',ledgerHeaderOk:false});}}).flow.inspect(PUB),'LEDGER_HEADER','ledger header wrong');

  /* commit 中途失敗：回到原本狀態，不會半連接 */
  h=harness({writeSnapshot:function(){throw new Error('quota');}});
  const c2=await h.flow.inspect(PUB);
  await h.flow.commit(c2).then(function(){assert.fail('commit should fail');},function(error){assert.match(String(error.message),/quota/);});
  assert.strictEqual(TripLifecycle.readState(h.storage).mode,'complete','still inactive after a failed commit');
  assert.strictEqual(h.storage.getItem(TripSource.SOURCE_KEY),null);
  assert.strictEqual(h.storage.getItem(TripSource.PENDING_KEY),null);

  /* 開機復原：pending 標記 + 半成品 → 清掉半成品；已完成 → 只移除標記 */
  let s=memoryStorage();
  TripLifecycle.writeState(s,{mode:'complete',archiveId:null});
  s.setItem(TripSource.PENDING_KEY,JSON.stringify({tripId:'kyushu-2027',pubId:PUB,startedAt:1}));
  s.setItem(TripSource.SOURCE_KEY,JSON.stringify(sheetRecord));
  s.setItem('trip_data_snapshot_state',JSON.stringify({formatVersion:1,active:{sourceKey:'sheet:kyushu-2027'},previous:null}));
  assert.strictEqual(TripSource.recoverPendingConnect(s,TripLifecycle),'rolled-back');
  assert.strictEqual(s.getItem(TripSource.SOURCE_KEY),null);
  assert.strictEqual(s.getItem('trip_data_snapshot_state'),null);
  assert.strictEqual(s.getItem(TripSource.PENDING_KEY),null);
  assert.strictEqual(TripLifecycle.readState(s).mode,'complete');
  s=memoryStorage();
  s.setItem(TripSource.PENDING_KEY,JSON.stringify({tripId:'kyushu-2027',pubId:PUB,startedAt:1}));
  s.setItem(TripSource.SOURCE_KEY,JSON.stringify(sheetRecord));
  assert.strictEqual(TripSource.recoverPendingConnect(s,TripLifecycle),'completed','active with the matching source means the connect finished');
  assert.strictEqual(s.getItem(TripSource.PENDING_KEY),null);
  assert.strictEqual(TripSource.readSource(s).status,'ok');
  assert.strictEqual(TripSource.recoverPendingConnect(memoryStorage(),TripLifecycle),'none');

  /* 同時兩個操作：第二個被擋 */
  h=harness();
  const c3=await h.flow.inspect(PUB);
  h.storage.setItem('trip_lifecycle_lock',JSON.stringify({id:'other',expiresAt:Date.now()+60000}));
  await h.flow.commit(c3).then(function(){assert.fail('locked commit should fail');},function(error){assert.match(String(error.message),/locked/i);});
  assert.strictEqual(TripLifecycle.readState(h.storage).mode,'complete');

  /* ===== v205(Bar 2026-11-19)連接新旅程優化 ===== */
  /* 6:一次列出全部問題;第一個錯的 code 照舊,方便診斷 */
  h=harness({cfg:Object.assign(goodCfg(),{tripId:'',startdate:'2027-03-05',enddate:'2027-03-01',currency:'KR'})});
  await h.flow.inspect(PUB).then(function(){assert.fail('three problems should fail');},function(error){
    assert.strictEqual(error.code,'CFG_TRIP_ID');
    assert.strictEqual(error.problems.length,3,'every TripConfig problem is listed at once');
    assert(/Start Date/.test(error.problems[1])&&/Currency/.test(error.problems[2]));
  });
  assert.deepStrictEqual(h.calls.info,[],'an invalid Trip ID skips the Apps Script check instead of guessing');
  /* 7:新版 Apps Script 回報版本;收據辨識只回報有沒有金鑰 */
  h=harness({info:function(){return Promise.resolve({ok:true,tripId:'kyushu-2027',ledgerHeaderOk:true,scriptVersion:TripSource.SCRIPT_VERSION_REQUIRED,receiptRecognition:false});}});
  let c4=await h.flow.inspect(PUB);
  assert.deepStrictEqual(Array.from(c4.preview.warnings),['收據辨識還沒設定（Apps Script 沒有 GEMINI_API_KEY）：記帳照常，只是加收據照片時不會自動讀取']);
  h=harness({cfg:Object.assign(goodCfg(),{exchangeRate:''}),info:function(){return Promise.resolve({ok:true,tripId:'kyushu-2027',ledgerHeaderOk:true,scriptVersion:'2099-01-01',receiptRecognition:true});}});
  c4=await h.flow.inspect(PUB);
  assert.deepStrictEqual(Array.from(c4.preview.warnings),['還沒填匯率（Exchange Rate）：可以出發前在 App「設定 → 帳務」補填']);
  /* 5:依分頁名稱找選填分頁;讀不到分頁清單也不影響連接 */
  const pubhtml='items.push({name: "行程總表", pageUrl: "https:\\/\\/docs.google.com\\/x\\/pubhtml\\/sheet?headers\\x3dfalse&gid=11", gid: "11"});'+
    'items.push({name: "\\u5929\\u6c23\\u5730\\u5340", pageUrl: "https:\\/\\/x?gid=22"});items.push({name: "行前確認", pageUrl: "https:\\/\\/x?headers\\x3dfalse&gid=33"});';
  const tabs=TripSource.parseSheetTabs(pubhtml);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(tabs)),{'行程總表':'11','天氣地區':'22','行前確認':'33'});
  assert.strictEqual(TripSource.optionalTabGid(tabs,'checklist'),'33','行前確認 counts as the checklist tab');
  assert.strictEqual(TripSource.optionalTabGid(tabs,'flights'),'');
  assert.deepStrictEqual(TripSource.parseSheetTabs('<html>nothing</html>'),{});
  h=harness({tabs:function(){return Promise.resolve(pubhtml);}});
  c4=await h.flow.inspect(PUB);
  assert.deepStrictEqual(h.calls.tabs,[TripSource.pubHtmlFor(PUB)]);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(c4.preview.optional)),{weather:true,checklist:true,flights:false});
  h=harness({tabs:function(){return Promise.reject(new Error('blocked'));}});
  c4=await h.flow.inspect(PUB);
  assert.strictEqual(c4.preview.optional.weather,false,'an unreadable tab list never blocks connecting');
  /* 1:邀請連結 */
  const invite=TripSource.inviteLink(PUB);
  assert.strictEqual(invite,'https://trippilot-jp.netlify.app/?join='+PUB);
  assert.strictEqual(TripSource.joinFromSearch('?join='+PUB+'&x=1'),PUB);
  assert.strictEqual(TripSource.joinFromSearch('?join=not-a-pub-id'),'','a malformed join value is ignored');
  assert.deepStrictEqual(TripSource.parsePublishedLink(invite),{ok:true,pubId:PUB},'a pasted invite link connects too');
  assert.strictEqual(TripSource.pubIdFromBase(TripSource.pubBaseFor(PUB)),PUB);
  assert.throws(function(){TripSource.inviteLink('x');});

  console.log('trip source tests passed');
})().catch(function(error){console.error(error);process.exit(1);});
