const {installCurrency}=require('./support/currency');
const currencyHtml=()=>require('./support/version').appHtml();
const assert = require('assert');
const vm = require('vm');
const TripBuyToLedger = require('../buy-to-ledger.js');
const TripLedgerUiState = require('../ledger-ui-state.js');

const {extractFunction,extractDeclaration} = require('./support/source');
const {appHtml}=require('./support/version');

function plain(value){ return JSON.parse(JSON.stringify(value)); }

/* 實際執行 normalizeSettingsTarget(),斷言它的回傳值 —— 不是斷言原始碼裡有某個字串。
   TEST banner 的 deep link 是本次改版最不該失效的路徑,必須用行為證明。 */
function loadSettingsRouting(source){
  const sandbox = {};
  vm.createContext(sandbox);installCurrency(sandbox,currencyHtml());
  vm.runInContext(
    extractDeclaration(source,'SETTINGS_PAGE_IDS')+'\n'+
    extractDeclaration(source,'SETTINGS_LEGACY_TARGETS')+'\n'+
    extractFunction(source,'normalizeSettingsTarget'),
    sandbox
  );
  return sandbox.normalizeSettingsTarget;
}

function renderCustomOptionsHub(source){
  const sandbox = {
    ledgerCategoryStore:{all(){return ['餐飲','交通','票券'];}},
    ledgerPayMethodStore:{all(){return ['現金','信用卡'];}},
    shoppingUnitStore:{all(){return ['個','件','盒','包'];}}
  };
  vm.createContext(sandbox);installCurrency(sandbox,currencyHtml());
  vm.runInContext(
    "var SHOPPING_DEFAULT_UNIT='個';\n"+
    extractFunction(source,'escapeHtml')+'\n'+
    extractFunction(source,'jsString')+'\n'+
    extractDeclaration(source,'SETTINGS_ROW_ICONS')+'\n'+
    extractFunction(source,'settingsNavRow')+'\n'+
    extractFunction(source,'renderSettingsHeader')+'\n'+
    extractFunction(source,'ledgerOptionStoreForKind')+'\n'+
    extractFunction(source,'renderLedgerOptionManager')+'\n'+
    extractFunction(source,'renderSettingsOptionsPage'),
    sandbox
  );
  return sandbox.renderSettingsOptionsPage();
}

function renderCustomOptionEditor(source,page){
  if(!source.includes('function renderSettingsOptionEditorPage('))return '';
  const sandbox = {
    ledgerCategoryStore:{all(){return ['餐飲','交通'];}},
    ledgerPayMethodStore:{all(){return ['現金'];}},
    shoppingUnitStore:{all(){return ['個','件'];}}
  };
  vm.createContext(sandbox);installCurrency(sandbox,currencyHtml());
  vm.runInContext(
    "var SHOPPING_DEFAULT_UNIT='個';\n"+
    extractFunction(source,'escapeHtml')+'\n'+
    extractFunction(source,'jsString')+'\n'+
    extractFunction(source,'renderSettingsHeader')+'\n'+
    extractFunction(source,'ledgerOptionStoreForKind')+'\n'+
    extractFunction(source,'renderLedgerOptionManager')+'\n'+
    extractFunction(source,'settingsOptionDefinitionForPage')+'\n'+
    extractFunction(source,'renderSettingsOptionsPage')+'\n'+
    extractFunction(source,'renderSettingsOptionEditorPage'),
    sandbox
  );
  return sandbox.renderSettingsOptionEditorPage(page);
}

function loadOptionSettingsActions(source){
  const values={category:['餐飲','交通'],payMethod:['現金','Suica'],shoppingUnit:['個','件']};
  function store(kind){
    return {
      all(){return values[kind].slice();},
      add(value){values[kind].push(String(value));},
      remove(value){values[kind]=values[kind].filter(item=>item!==value);},
      move(value,direction){
        const from=values[kind].indexOf(value),to=from+direction;
        if(from<0||to<0||to>=values[kind].length)return;
        const next=values[kind].slice();
        next.splice(to,0,next.splice(from,1)[0]);
        values[kind]=next;
      }
    };
  }
  const routes=[];
  const input={value:'旅費',focus(){}};
  const sandbox={
    SHOPPING_DEFAULT_UNIT:'個',
    ledgerCategoryStore:store('category'),
    ledgerPayMethodStore:store('payMethod'),
    shoppingUnitStore:store('shoppingUnit'),
    ledgerUiState:{draft:null},
    document:{getElementById(){return input;}},
    openSettings(target){routes.push(target);},
    confirm(){return sandbox.confirmAnswer!==false;},confirmAnswer:true,toasts:[],
    DEFAULT_LEDGER_CATEGORIES:['餐飲','交通','購物'],DEFAULT_LEDGER_PAY_METHODS:['現金','信用卡'],
    defaultLedgerPayMethods(){return ['現金','信用卡'];},   // v170:支付方式預設依旅程決定
    toast(){},
    routes,
    values
  };
  vm.createContext(sandbox);installCurrency(sandbox,currencyHtml());
  vm.runInContext(
    extractFunction(source,'settingsOptionPageForKind')+'\n'+
    extractFunction(source,'ledgerOptionStoreForKind')+'\n'+
    extractFunction(source,'addLedgerOptionFromSettings')+'\n'+
    extractFunction(source,'removeLedgerOptionFromSettings')+'\n'+
    extractFunction(source,'restoreLedgerOptionDefaults')+'\n'+
    extractFunction(source,'moveLedgerOptionFromSettings'),
    sandbox
  );
  return sandbox;
}

function createStorage(){
  const values = {};
  return {
    getItem(key){ return Object.prototype.hasOwnProperty.call(values,key) ? values[key] : null; },
    setItem(key,value){ values[key] = String(value); },
    removeItem(key){ delete values[key]; }
  };
}

function loadModule(fetchImpl){
  const source = appHtml();
  const start = source.indexOf('/* ================= ledgerRepository');
  const end = source.indexOf('var ledgerRepository=createLedgerRepository', start);
  assert(start >= 0 && end > start,'ledger helper section is present');
  const storage = createStorage();
  const sandbox = {
    console:{log(){},warn(){},error(){}},
    localStorage:storage,
    DB:{cfg:{exchangeRate:'0.2',ledgerDefaultCurrency:'JPY'}},
    fetch:fetchImpl,
    FETCH_TIMEOUT:500,
    setTimeout,
    clearTimeout,
    Date,
    Math,
    Promise,
    JSON,
    String,
    Number,
    isFinite,
    TripBuyToLedger,
    TripLedgerUiState,
    buyToLedgerRuntimeAdapter:{},
    AppLog:{repo(){},sync(){}},
    timestampDate(value){ return new Date(Number(value)); },
    lsGet(key,fallback){
      const value = storage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    },
    lsSet(key,value){ storage.setItem(key,JSON.stringify(value)); },
    openSettings(){ sandbox.settingsRenders++; },
    renderSplit(){ sandbox.splitRenders++; },
    settingsRenders:0,
    splitRenders:0
  };
  vm.createContext(sandbox);installCurrency(sandbox,currencyHtml());
  vm.runInContext(source.slice(start,end),sandbox);
  sandbox.__htmlSource = source;
  return sandbox;
}

function response(payload){
  return Promise.resolve({ok:true,status:200,json(){return Promise.resolve(payload);}});
}

(async function(){
  const mod = loadModule(function(){ return response({ok:true}); });
  assert.deepStrictEqual(plain(mod.convertLedgerAmounts('JPY',1000,0.2)),{amountJpy:1000,amountTwd:200});
  assert.deepStrictEqual(plain(mod.convertLedgerAmounts('TWD',201,0.2)),{amountJpy:1005,amountTwd:201});
  assert.throws(function(){mod.convertLedgerAmounts('JPY',100,0);},/匯率/);
  assert.throws(function(){mod.convertLedgerAmounts('USD',100,0.2);},/幣別/);
  assert.throws(function(){mod.convertLedgerAmounts('JPY',-1,0.2);},/金額/);
  assert.deepStrictEqual(
    plain(mod.normalizeLedgerSettings({exchangeRate:'0.21',ledgerDefaultCurrency:'twd'})),
    {exchangeRate:0.21,defaultCurrency:'TWD'}
  );

  let sent;
  mod.fetch = function(url,options){
    sent = {url,options};
    return response({ok:true,settings:{exchangeRate:0.21,defaultCurrency:'TWD'}});
  };
  const saved = await mod.saveLedgerSettings({exchangeRate:'0.21',defaultCurrency:'twd'});
  assert.strictEqual(saved.ok,true,'confirmed settings save resolves successfully');
  assert.strictEqual(sent.url,mod.LEDGER_POST_URL,'settings use the ledger Apps Script endpoint');
  assert.deepStrictEqual(JSON.parse(sent.options.body),{action:'updateSettings',exchangeRate:0.21,defaultCurrency:'TWD'});
  assert.strictEqual(mod.DB.cfg.exchangeRate,0.21,'confirmed rate updates the in-memory cfg');
  assert.strictEqual(mod.DB.cfg.ledgerDefaultCurrency,'TWD','confirmed currency updates the in-memory cfg');
  const confirmedBridge=plain(mod.lsGet(mod.LEDGER_SETTINGS_BRIDGE_KEY,null));
  assert.ok(Number.isFinite(confirmedBridge.savedAt),'v161: the confirmed bridge records when it was saved');
  delete confirmedBridge.savedAt;
  assert.deepStrictEqual(confirmedBridge,{exchangeRate:0.21,defaultCurrency:'TWD'});
  assert.strictEqual(mod.settingsRenders,1,'confirmed save rerenders Settings');
  assert.strictEqual(mod.splitRenders,1,'confirmed save rerenders Split');

  mod.DB.cfg = {exchangeRate:'0.21',ledgerDefaultCurrency:'TWD'};
  assert.strictEqual(mod.reconcileLedgerSettingsBridge(),true,'published cfg matching the bridge clears it');
  assert.strictEqual(mod.lsGet(mod.LEDGER_SETTINGS_BRIDGE_KEY,null),null,'caught-up bridge is removed');

  /* v161(稽核 B2):發布值和本機值不同時,只在 10 分鐘寬限期內保留(CSV 落後);之後以雲端為準。 */
  const bridgeKey=mod.LEDGER_SETTINGS_BRIDGE_KEY,setBridge=value=>mod.localStorage.setItem(bridgeKey,JSON.stringify(value));
  mod.DB.cfg = {exchangeRate:'0.22',ledgerDefaultCurrency:'TWD'};
  setBridge({exchangeRate:0.205,defaultCurrency:'TWD',savedAt:Date.now()-60*1000});
  assert.strictEqual(mod.reconcileLedgerSettingsBridge(),false,'a fresh confirmed bridge survives a lagging CSV');
  setBridge({exchangeRate:0.205,defaultCurrency:'TWD',savedAt:Date.now()-11*60*1000});
  assert.strictEqual(mod.reconcileLedgerSettingsBridge(),true,'after 10 minutes another phone’s newer value wins');
  assert.strictEqual(mod.lsGet(bridgeKey,null),null);
  setBridge({exchangeRate:0.205,defaultCurrency:'TWD'});
  assert.strictEqual(mod.reconcileLedgerSettingsBridge(),true,'a legacy bridge without a time no longer sticks');
  setBridge({exchangeRate:0.25,defaultCurrency:'TWD',status:'unconfirmed',savedAt:Date.now()-2*60*1000});
  assert.strictEqual(mod.reconcileLedgerSettingsBridge(),false,'an unconfirmed save is kept briefly');
  setBridge({exchangeRate:0.25,defaultCurrency:'TWD',status:'unconfirmed',savedAt:Date.now()-11*60*1000});
  assert.strictEqual(mod.reconcileLedgerSettingsBridge(),true,'an unconfirmed save older than 10 minutes yields to the published value');
  setBridge({exchangeRate:0.205,defaultCurrency:'TWD',savedAt:Date.now()-11*60*1000});
  assert.strictEqual(mod.reconcileLedgerSettingsBridge({exchangeRate:'0.22',ledgerDefaultCurrency:'TWD'}),true,'the clear-trip preflight can pass freshly downloaded settings');
  assert.strictEqual(mod.lsGet(bridgeKey,null),null);

  const failed = loadModule(function(){ return response({ok:false,error:'denied'}); });
  const beforeCfg = JSON.stringify(failed.DB.cfg);
  await assert.rejects(failed.saveLedgerSettings({exchangeRate:0.25,defaultCurrency:'TWD'}),/denied/);
  assert.strictEqual(JSON.stringify(failed.DB.cfg),beforeCfg,'failed save leaves DB.cfg unchanged');
  assert.strictEqual(failed.lsGet('trip_ledger_settings_bridge',null),null,'failed save does not create a bridge');
  assert.strictEqual(failed.settingsRenders,0,'failed save does not rerender Settings');
  assert.strictEqual(failed.splitRenders,0,'failed save does not rerender Split');

  let releaseSettings;
  const inFlightSettings=loadModule(function(){return new Promise(resolve=>{releaseSettings=resolve;});});
  const pendingSettings=inFlightSettings.saveLedgerSettings({exchangeRate:0.23,defaultCurrency:'TWD'});
  assert(inFlightSettings.lsGet(inFlightSettings.LEDGER_SETTINGS_BRIDGE_KEY,null),'settings request is durably pending before POST completes');
  inFlightSettings.DB.cfg={exchangeRate:0.23,ledgerDefaultCurrency:'TWD'};
  assert.strictEqual(inFlightSettings.reconcileLedgerSettingsBridge(),false,'a published value cannot remove a live in-flight operation');
  inFlightSettings.TripLifecycle={readState(){return {mode:'complete'};}};
  inFlightSettings.localStorage.removeItem(inFlightSettings.LEDGER_SETTINGS_BRIDGE_KEY);
  const endedCfg=JSON.stringify(inFlightSettings.DB.cfg);
  releaseSettings({ok:true,status:200,json(){return Promise.resolve({ok:true});}});
  await assert.rejects(pendingSettings,/inactive|清除|旅程/i);
  assert.strictEqual(JSON.stringify(inFlightSettings.DB.cfg),endedCfg,'late response cannot rebuild inactive DB');
  assert.strictEqual(inFlightSettings.lsGet(inFlightSettings.LEDGER_SETTINGS_BRIDGE_KEY,null),null,'late response cannot recreate cleared settings bridge');

  const html = mod.__htmlSource;
  const settingsNavSource = extractFunction(html,'openSettings');
  const settingsRootSource = extractFunction(html,'renderSettingsRoot');
  const settingsLedgerPageSource = extractFunction(html,'renderSettingsLedgerPage');
  const settingsOptionsPageSource = extractFunction(html,'renderSettingsOptionsPage');
  const settingsTestModePageSource = extractFunction(html,'renderSettingsTestModePage');
  const settingsDispatchSource = extractFunction(html,'renderSettingsPage');
  const diagnosticsSource = extractFunction(html,'openDiagnostics');
  const resolveSettingsTarget = loadSettingsRouting(html);
  const entrySource = html.slice(html.indexOf('function selectLedgerCategory('),html.indexOf('function deletePersonalLedgerRecord('));
  const splitSource = html.slice(html.indexOf('function renderSplit()'),html.indexOf('/* ================= 導覽 / 啟動'));
  const ledgerUiSource = html.slice(html.indexOf('function ledgerTrackRecords()'),html.indexOf('/* ================= 導覽 / 啟動'));
  assert(settingsRootSource.includes('openMemberSelector(false,false)'),'Settings exposes the existing-identity switch entry');
  assert(settingsRootSource.includes('openMemberSelector(false,true)'),'Settings exposes the new-identity registration entry');
  assert(!splitSource.includes('openMemberSelector(false'),'Split page does not offer identity switching or registration');
  assert(html.includes('var ledgerUiState=TripLedgerUiState.createState();'),'fresh App sessions use the canonical Ledger UI state module');
  assert.strictEqual(TripLedgerUiState.createState().track,'personal','fresh App sessions default to the personal track');
  /* v200(Bar 2026-11-18):雙軌說明收進大卡的 ⓘ */
  assert(splitSource.includes('openLedgerSummaryInfo()')&&html.includes('個人帳只留在這支手機；團體帳會跨裝置同步給同行的人。'),'Split keeps the dual-track explanation behind the ⓘ button');
  assert(splitSource.includes("setLedgerTrack(\\'personal\\')")&&splitSource.includes("setLedgerTrack(\\'shared\\')"),'Split exposes personal/shared segmented controls');
  assert(entrySource.includes("if(track==='personal')")&&entrySource.includes('personalLedgerRepository.add'),'personal entries use only the personal repository');
  assert(entrySource.includes('ledgerRepository.enqueueBatch'),'shared entries retain the atomic shared repository queue');
  assert(html.includes("record.recordType='expense'")&&html.includes('normalizeLedgerParticipantSelection'),'shared expenses save the Ledger 2.0 contract fields');
  assert(ledgerUiSource.includes('record.payMethod'),'historical payment methods remain visible even when custom options change');
  assert(ledgerUiSource.includes('shared&&isTestLedgerRecord(record)'),'TEST badges are restricted to the shared track');
  assert(html.includes("var DEFAULT_LEDGER_CATEGORIES=['餐飲','交通','票券','購物','衣物','美妝','其他']"),'Split page defines the confirmed default categories');
  assert(html.includes("var DEFAULT_LEDGER_PAY_METHODS=['現金','信用卡','行動支付','Suica','其他']"),'Split page defines the confirmed default payment methods');
  assert(!splitSource.includes('id="ledgerAmount"'),'Split dashboard does not embed the editable amount input');
  assert(splitSource.includes('openLedgerQuickEntryFromFab'),'Split dashboard exposes the dedicated quick-entry FAB path');
  assert(!splitSource.includes('id="ledgerJpy"')&&!splitSource.includes('id="ledgerTwd"'),'legacy dual amount inputs are removed');
  assert(entrySource.includes('convertLedgerAmounts'),'Split entry converts the selected currency into both stored amounts');
  assert(settingsLedgerPageSource.includes('id="ledgerExchangeRate"'),'Settings exposes the current exchange rate');
  /* v135:Ledger Default Currency 同時是全團結算幣別(ADR 0007),原標籤「預設輸入幣別」只講了一半。
     改為「結算幣別」並說明全團共用;有還款紀錄時鎖定(行為由 ledger-money-integrity.spec.js 守)。 */
  assert(settingsLedgerPageSource.includes('結算幣別'),'Settings names the shared settlement currency');
  assert(html.includes('<script src="schema.js"></script>')&&require('fs').readFileSync('schema.js','utf8').includes("header:'Ledger Default Currency'"),'internal Ledger Default Currency contract remains unchanged');
  assert(settingsLedgerPageSource.includes('saveLedgerSettings'),'Settings saves through the confirmed cloud settings helper');
  assert(settingsLedgerPageSource.includes('>匯率<'),'Settings shows the localized exchange-rate label');
  /* v168:說明用這趟的當地幣別名稱(岡山仍是「1 日幣可換算多少台幣」) */
  assert(settingsLedgerPageSource.includes("<br>1 '+escapeHtml(ledgerCurrencyInfo('JPY').name)+'可換算多少台幣"),'Settings explains the exchange-rate direction with the trip currency');
  assert(settingsLedgerPageSource.includes('<b>結算幣別</b>'),'Settings shows the settlement-currency label');
  assert(settingsLedgerPageSource.includes('全團共用：團體帳以這個幣別結算'),'Settings explains the currency applies to the whole group');
  assert(!settingsLedgerPageSource.includes('預設輸入幣別'),'the half-true default-input-only label is gone');
  assert(settingsLedgerPageSource.includes('currencyLocked=ledgerSettlementCurrencyLocked()'),'Settings checks the settlement lock before rendering the currency choice');
  assert(!settingsLedgerPageSource.includes('Exchange Rate（'),'Settings does not expose the internal Exchange Rate key as a label');
  assert(!settingsLedgerPageSource.includes('Ledger Default Currency（'),'Settings does not expose the internal default-currency key as a label');
  assert(settingsRootSource.includes('目前身分'),'Settings displays the current member identity');
  assert(settingsRootSource.includes('>切換<'),'Settings keeps the identity switch action');
  assert(!settingsRootSource.includes('>成員身分<'),'Settings uses the approved 身分 label');
  assert(html.includes('SETTINGS_LEGACY_TARGETS'),'legacy Settings deep links have an explicit compatibility map');
  assert(settingsNavSource.includes('normalizeSettingsTarget'),'every Settings entry resolves through the routing table');
  assert(html.includes('scrollTopByPage'),'root and every subpage preserve independent scroll positions');
  assert(settingsNavSource.includes('captureSettingsScroll'),'Settings captures scroll before rerender or navigation');
  assert(html.includes("renderSettingsHeader(title,isRoot,backPage,backLabel)")||/function renderSettingsHeader\(title,isRoot,backPage,backLabel\)/.test(html),'Settings subpages return to the root context through the header back button');
  const optionsHub=renderCustomOptionsHub(html);
  const hubLabels=['記帳類別','支付方式','採買單位'];
  hubLabels.forEach(function(label){assert(optionsHub.includes('>'+label+'<'),'custom-options hub includes '+label);});
  assert(optionsHub.indexOf('記帳類別')<optionsHub.indexOf('支付方式')&&optionsHub.indexOf('支付方式')<optionsHub.indexOf('採買單位'),
    'custom-options hub keeps the confirmed option-kind order');
  assert(optionsHub.includes('3 項')&&optionsHub.includes('2 項')&&optionsHub.includes('4 項'),
    'custom-options hub renders live counts from all three stores');
  assert(!optionsHub.includes('ledger-option-row')&&!optionsHub.includes('ledgerOptionInput_'),
    'custom-options hub does not expand option managers');
  const categoryEditor=renderCustomOptionEditor(html,'options-category');
  assert(categoryEditor.includes('<h2 id="settingsTitle">記帳類別</h2>'),
    'category editor has a focused page title');
  assert(!categoryEditor.includes('<h4></h4>'),'focused option editor does not emit an unnamed heading');
  assert(categoryEditor.includes('data-option-kind="category"')&&categoryEditor.includes('餐飲')&&categoryEditor.includes('交通'),
    'category editor renders the category manager');
  assert(!categoryEditor.includes('ledgerOptionInput_payMethod')&&!categoryEditor.includes('ledgerOptionInput_shoppingUnit'),
    'category editor does not render payment methods or shopping units');
  assert(categoryEditor.includes('aria-label="返回自訂項目"')&&categoryEditor.includes("openSettingsPage('options')"),
    'focused option editor returns to the custom-options hub');
  const paymentEditor=renderCustomOptionEditor(html,'options-pay-method');
  assert(paymentEditor.includes('data-option-kind="payMethod"')&&paymentEditor.includes('現金')&&!paymentEditor.includes('餐飲'),
    'payment editor renders only payment methods');
  const unitEditor=renderCustomOptionEditor(html,'options-shopping-unit');
  assert(unitEditor.includes('data-option-kind="shoppingUnit"')&&unitEditor.includes('個')&&!unitEditor.includes('餐飲'),
    'shopping-unit editor renders only shopping units');

  /* ---- v74 測試模式控制頁與 legacy deep link(設計規格 §2.4／§2.5／§7.1) ---- */
  /* 規則 5:斷言 normalizeSettingsTarget() 的實際回傳值,不是原始碼字串。
     使用者在 TEST 模式中按「前往設定關閉」時必須直接抵達可關閉的控制頁,
     落到已無該 anchor 的根頁 = 關不掉測試模式,是本次最不該失效的路徑。 */
  assert.strictEqual(resolveSettingsTarget('ledgerTestModeSection').page,'test-mode',
    'TEST banner deep link resolves to the test-mode control page');
  assert.notStrictEqual(resolveSettingsTarget('ledgerTestModeSection').page,'root',
    'TEST banner deep link never lands on the root page');
  assert.strictEqual(resolveSettingsTarget('ledgerOptionSettingsSection').page,'options',
    'legacy custom-option target remains mapped');
  assert.strictEqual(resolveSettingsTarget('ledgerProxyTargetSettingsSection').page,'proxy',
    'legacy proxy-target target remains mapped');
  assert.strictEqual(resolveSettingsTarget('test-mode').page,'test-mode','test-mode is a first-class page id');
  assert.strictEqual(resolveSettingsTarget('options-category').page,'options-category','category editor is a first-class page id');
  assert.strictEqual(resolveSettingsTarget('options-pay-method').page,'options-pay-method','payment editor is a first-class page id');
  assert.strictEqual(resolveSettingsTarget('options-shopping-unit').page,'options-shopping-unit','shopping-unit editor is a first-class page id');
  assert.strictEqual(resolveSettingsTarget('nonsense').page,'root','unknown targets still fall back to root');
  assert.strictEqual(resolveSettingsTarget('root').page,'root','the root page id still resolves to itself');

  /* 規則 2:完整說明文字必須存在於 renderSettingsTestModePage(),一字不刪 */
  assert(settingsTestModePageSource.includes('只顯示測試紀錄'),'test-mode page keeps the parallel TEST universe explanation');
  assert(settingsTestModePageSource.includes('關閉即回正式帳本'),'test-mode page keeps the return-to-real-ledger explanation');
  assert(settingsTestModePageSource.includes('個人帳不受影響'),'test-mode page keeps the personal-ledger note');
  assert(settingsTestModePageSource.includes('僅團體帳'),'test-mode page labels test mode as shared-ledger-only');
  assert(settingsTestModePageSource.includes('setLedgerTestMode(this)'),'test-mode page owns the toggle');
  assert(settingsTestModePageSource.includes('id="ledgerTestModeSection"'),'test-mode page carries the legacy anchor id');
  assert(settingsDispatchSource.includes("page==='test-mode'")&&settingsDispatchSource.includes('renderSettingsTestModePage()'),
    'the Settings dispatcher routes test-mode to its control page');

  /* 2026-08-09：診斷面板移除測試模式區塊，但控制頁與 router 保留。 */
  assert(!diagnosticsSource.includes('openTestModeSettings()'),'diagnostics no longer links to the test-mode control page');
  assert(html.includes("if(page==='test-mode')return renderSettingsTestModePage();"),
    'the test-mode control page is still reachable through the Settings router');

  /* 根頁不再常駐測試模式,也不得帶任何可直接切換的控制項(§2.2.5／§3.4) */
  assert(!settingsRootSource.includes('setLedgerTestMode'),'the Settings root never carries a test-mode toggle');
  /* 根頁的群組資訊架構契約在 tests/settings-grouped-root.test.js —— 那裡直接執行
     renderSettingsRoot() 並斷言渲染結果,而不是在這裡比對原始碼字串順序。 */
  assert(html.includes('addLedgerOptionFromSettings'),'Settings can add custom options');
  assert(html.includes('moveLedgerOptionFromSettings'),'Settings can reorder custom options');
  assert(html.includes('removeLedgerOptionFromSettings'),'Settings can remove default or custom options');
  const optionActions=loadOptionSettingsActions(html);
  optionActions.addLedgerOptionFromSettings('category');
  assert.strictEqual(optionActions.routes.pop(),'options-category','adding a category stays on its focused editor');
  optionActions.removeLedgerOptionFromSettings('payMethod','現金');
  assert.strictEqual(optionActions.routes.pop(),'options-pay-method','removing a payment method stays on its focused editor');
  /* v163(稽核 L4):至少保留一項、刪除前確認、可恢復預設 */
  optionActions.removeLedgerOptionFromSettings('payMethod','Suica');
  assert.strictEqual(optionActions.routes.length,0,'the last payment method cannot be removed');
  assert.deepStrictEqual(optionActions.ledgerPayMethodStore.all(),['Suica']);
  optionActions.confirmAnswer=false;
  optionActions.removeLedgerOptionFromSettings('category','交通');
  assert.deepStrictEqual(optionActions.ledgerCategoryStore.all(),['餐飲','交通','旅費'],'cancelling the confirmation keeps the category');
  optionActions.confirmAnswer=true;
  optionActions.restoreLedgerOptionDefaults('payMethod');
  assert.deepStrictEqual(optionActions.ledgerPayMethodStore.all(),['Suica','現金','信用卡'],'restoring defaults adds the missing ones and keeps custom options');
  assert.strictEqual(optionActions.routes.pop(),'options-pay-method');
  optionActions.moveLedgerOptionFromSettings('shoppingUnit','件',-1);
  assert.strictEqual(optionActions.routes.pop(),'options-shopping-unit','moving a shopping unit stays on its focused editor');
  assert(splitSource.includes('⚠ 目前顯示測試帳本'),'Split renders the test-universe warning');
  assert(splitSource.includes('不影響正式分帳'),'Split explains that the active test universe is isolated');
  /* Retired pre-universe warning copy assertions:
  assert(splitSource.includes('⚠ 測試模式中'),'Split renders the test-mode warning');
  assert(splitSource.includes('團體帳新增的記帳不會列入彙算'),'Split explains that only shared test entries are excluded');
  */
  assert(splitSource.includes('openSettings')&&splitSource.includes('ledgerTestModeSection'),'warning opens Settings at test mode');
  assert(html.includes('var category=ledgerDefaultCategory()')&&html.includes('category:category,categoryApply:category'),'fresh entry drafts remember the last category with a Dining fallback and initialize the multi-item apply value');
  assert(html.includes('next.category=draft.category'),'save-and-add-another retains the current category');

  const testModeSource = html.slice(html.indexOf('function setLedgerTestMode('),html.indexOf('function selectLedgerDefaultCurrency('));
  assert(testModeSource.includes('renderSplit()'),'test-mode changes immediately rerender Split');

  const syncSource = html.slice(html.indexOf('function setSyncState('),html.indexOf('/* ================= DB 組裝'));
  assert(syncSource.includes('syncHeaderModel(state,CURRENT_SNAPSHOT,Date.now())'),'sync header delegates healthy and stale copy to the relative-time model');
  assert(syncSource.includes('txt.textContent=header.text'),'healthy sync label renders the relative-time model text');
  assert(!syncSource.includes("txt.textContent='✓ 已同步'"),'healthy sync label has no leading check');

  console.log('ledger entry settings tests passed');
})().catch(function(error){
  console.error(error);
  process.exitCode=1;
});
