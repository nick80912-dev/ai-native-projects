/* v242（Bar 2026-12-18：套用仙台行後分帳頁還有岡山團體帳殘留）
   ============================================================
   仙台行是複製岡山試算表做的，「分帳紀錄」清空前，手機用 Apps Script 即時讀回了那些岡山帳。
   讀回原本只在 CSV 出現同一筆時才移除，試算表清空後就永遠留在畫面上。
   1. 網路下載的 CSV 超過 1 小時仍沒有那筆 → 不再補回（離線開 App 不判斷，避免誤刪）。
   2. 「已送出待確認」橋接記下屬於哪一趟；不是目前這趟的直接丟掉（已被原本的試算表收下，不會遺失）。
   ============================================================ */
const {test,expect}=require('./support/test');
const {installFixedDate,openApp,waitForSyncToSettle,QA_SHEETS}=require('./support/qa-fixture');

test.use({timezoneId:'Asia/Tokyo'});

const X_ID='1792378800000-x166';

/* 線上 App:公開 CSV 都回 BUILTIN(分帳紀錄只有標題列 = 還沒追上的 CSV),Apps Script 的 POST 收進
   server rows,doGet 依 after 回傳。sessionStorage 記住「已初始化」與「離線」,重新整理後狀態不會被清掉。 */
async function installLedgerServer(page,seedReadback){
  await page.addInitScript(({seedReadback:seed,sheets})=>{
    if(!sessionStorage.getItem('__qa_ready')){
      localStorage.clear();
      localStorage.setItem('trip_member','Bar');
      localStorage.setItem('trip_source',JSON.stringify({version:1,kind:'sheet',pubId:'2PACX-1vT'+'a'.repeat(70),ledgerEndpoint:'https://script.google.com/macros/s/AKfycbz'+'b'.repeat(60)+'/exec',tripId:'qa-trip',tripName:'QA 旅程',startDate:'2026-10-18',endDate:'2026-10-23',connectedAt:1}));
      localStorage.setItem('trip_data_snapshot_state',JSON.stringify({formatVersion:1,active:{formatVersion:1,generationId:'qa-seed',createdAt:1790861998387,source:'cache',sourceKey:'sheet:qa-trip',sheets:sheets,sheetMeta:{},validation:{warnings:[]}},previous:null}));
      if(seed)localStorage.setItem('trip_ledger_readback',JSON.stringify(seed));
      sessionStorage.setItem('__qa_ready','1');
    }
    const HEAD=['id','time','member','category','detail','amountJpy','amountTwd','note','participants','payMethod','recordType','targetRecordId','deleteReason','batchId','storeName','replacesRecordId','inputCurrency','isTaxFree','priceMode','taxRate','couponAmount'];
    const json=body=>new Response(JSON.stringify(body),{status:200});
    const csvField=value=>{const text=String(value==null?'':value);return /[",\n]/.test(text)?'"'+text.replace(/"/g,'""')+'"':text;};
    const stored=JSON.parse(sessionStorage.getItem('__qa_server')||'{"rows":[],"csvHasRows":false}');
    window.__server=stored;
    const save=()=>sessionStorage.setItem('__qa_server',JSON.stringify(window.__server));
    window.__qaSave=save;
    if(sessionStorage.getItem('__qa_offline')==='1'){
      try{Object.defineProperty(window.navigator,'onLine',{configurable:true,get:()=>false});}catch(ignore){}
      window.fetch=()=>Promise.reject(new TypeError('QA_OFFLINE'));
      return;
    }
    window.fetch=(input,init)=>{
      const server=window.__server,url=new URL(String(input&&input.url||input),location.href);
      if(url.hostname==='script.google.com'){
        if(init&&init.method==='POST'){
          const record=JSON.parse(init.body);
          if(!server.rows.some(row=>row[0]===record.id))server.rows.push(HEAD.map(key=>record[key]==null?'':record[key]));
          save();
          return Promise.resolve(json({ok:true}));
        }
        if(url.searchParams.get('action')==='ledger'){
          let after=Number(url.searchParams.get('after'))||0;
          const total=server.rows.length,reset=after>total;if(reset)after=0;
          return Promise.resolve(json({ok:true,serverTime:new Date().toISOString(),total,after,reset,rows:server.rows.slice(after)}));
        }
        return Promise.reject(new TypeError('QA_UNMOCKED_SCRIPT '+url.search));
      }
      const sheet=window.SHEETS&&window.SHEETS.find(candidate=>String(candidate.gid)===String(url.searchParams.get('gid')));
      if(!sheet||!sheets||typeof sheets[sheet.key]!=='string')return Promise.reject(new TypeError('QA_UNMOCKED_FETCH '+url.href));
      let body=sheets[sheet.key];
      /* CSV 追上之後:分帳紀錄的公開 CSV 也有 server rows(欄位順序同 BUILTIN 的標題列) */
      if(sheet.key==='ledger'&&server.csvHasRows){
        const lines=body.replace(/\s+$/,'').split('\n');
        server.rows.forEach(row=>lines.push(row.map(csvField).join(',')));
        body=lines.join('\n')+'\n';
      }
      return Promise.resolve(new Response(body,{status:200,headers:{'Content-Type':'text/csv; charset=utf-8'}}));
    };
  },{seedReadback:seedReadback||null,sheets:QA_SHEETS});
}

const OLD={id:X_ID,time:'2026-10-19T03:00:00.000Z',member:'Bar',category:'餐飲',detail:'晚餐',amountJpy:3000,amountTwd:630,note:'',participants:JSON.stringify(['Bar','Amy']),payMethod:'現金',recordType:'expense'};
const view=page=>page.evaluate(id=>({visible:mergedLedgerRecords().filter(record=>record.id===id).length,stored:!!localStorage.getItem('trip_ledger_readback')}),X_ID);

test('a read-back row that the freshly downloaded CSV still lacks after an hour is dropped',async({page})=>{
  await installFixedDate(page,'2026-10-19T12:00:00+09:00');
  /* v241 以前存下的讀回沒有時間 → 視為已過期 */
  await installLedgerServer(page,{version:1,sourceKey:'sheet:qa-trip',records:[OLD]});
  await openApp(page);
  await waitForSyncToSettle(page);
  await page.evaluate(()=>syncAll(true));
  expect(await view(page)).toEqual({visible:0,stored:false});
});

test('a fresh read-back row survives an online sync until the CSV catches up',async({page})=>{
  await installFixedDate(page,'2026-10-19T12:00:00+09:00');
  await installLedgerServer(page,{version:1,sourceKey:'sheet:qa-trip',records:[OLD],readAt:{[X_ID]:Date.parse('2026-10-19T11:40:00+09:00')}});
  await openApp(page);
  await waitForSyncToSettle(page);
  await page.evaluate(()=>syncAll(true));
  expect(await view(page)).toEqual({visible:1,stored:true});
});

test('an old read-back row is kept while the app opens offline',async({page})=>{
  await installFixedDate(page,'2026-10-19T12:00:00+09:00');
  await page.addInitScript(()=>sessionStorage.setItem('__qa_offline','1'));
  await installLedgerServer(page,{version:1,sourceKey:'sheet:qa-trip',records:[OLD]});
  await openApp(page);
  await page.waitForFunction(()=>typeof CURRENT_SNAPSHOT!=='undefined'&&CURRENT_SNAPSHOT&&typeof mergedLedgerRecords==='function');
  expect(await view(page)).toEqual({visible:1,stored:true});
});

test('a delivery bridge left by another trip is dropped; one owned by this trip is kept',async({page})=>{
  await installFixedDate(page,'2026-10-19T12:00:00+09:00');
  await page.addInitScript(()=>sessionStorage.setItem('__qa_offline','1'));
  await installLedgerServer(page);
  await openApp(page);
  await page.waitForFunction(()=>typeof ledgerDeliveryBridgeRecords==='function');
  const result=await page.evaluate(record=>{
    localStorage.setItem('trip_ledger_delivery_bridge',JSON.stringify([record]));
    localStorage.setItem('trip_ledger_delivery_bridge_owner','trip:okayama-copy');
    const foreign=ledgerDeliveryBridgeRecords().length,cleared=!localStorage.getItem('trip_ledger_delivery_bridge');
    localStorage.setItem('trip_ledger_delivery_bridge',JSON.stringify([record]));
    localStorage.setItem('trip_ledger_delivery_bridge_owner',currentTripSourceKey());
    const own=ledgerDeliveryBridgeRecords().length;
    localStorage.removeItem('trip_ledger_delivery_bridge_owner');
    const legacyUnmarked=ledgerDeliveryBridgeRecords().length;   // 目前是岡山(legacy):沒有標記的舊橋接沿用
    return {foreign,cleared,own,legacyUnmarked};
  },OLD);
  expect(result).toEqual({foreign:0,cleared:true,own:1,legacyUnmarked:0});
});
