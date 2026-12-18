const {installCurrency}=require('./support/currency');
const currencyHtml=()=>require('./support/version').appHtml();
const assert=require('assert');
const {appVersion,swVersion,appHtml}=require('./support/version');
const fs=require('fs');
const vm=require('vm');
const TripBuyToLedger=require('../buy-to-ledger.js');
const TripLedgerUiState=require('../ledger-ui-state.js');
const {extractDeclaration}=require('./support/source');

const html=appHtml();
const sw=fs.readFileSync('sw.js','utf8');

function plain(value){return JSON.parse(JSON.stringify(value));}
function extractFunction(source,name){
  const start=source.indexOf('function '+name+'(');
  assert(start>=0,name+' exists');
  let cursor=source.indexOf('{',start),depth=0;
  for(;cursor<source.length;cursor++){
    if(source[cursor]==='{')depth++;
    if(source[cursor]==='}')depth--;
    if(depth===0)return source.slice(start,cursor+1);
  }
  throw new Error('could not extract '+name);
}
function attachLedgerUiWorkflow(sandbox){
  sandbox.ledgerUiWorkflow=TripLedgerUiState.createWorkflow({
    readState(){return sandbox.ledgerUiState;},
    writeState(next){sandbox.ledgerUiState=next;},
    closeActions(){if(sandbox.closeLedgerRecordActions)sandbox.closeLedgerRecordActions();},
    renderSplit(){if(sandbox.renderSplit)sandbox.renderSplit();},
    renderHistoryResults(){if(sandbox.renderLedgerHistoryResults)sandbox.renderLedgerHistoryResults();},
    syncHistoryFilterPanel(){},scrollTop(){}
  });
  return sandbox;
}

const helperStart=html.indexOf('/* ================= ledgerRepository');
const helperEnd=html.indexOf('/* ================= 分帳(雲端 Ledger)',helperStart);
assert(helperStart>=0&&helperEnd>helperStart,'ledger helper section exists');
const helperSandbox={
  console:{log(){},warn(){},error(){}},
  localStorage:{getItem(){return null;},setItem(){},removeItem(){}},
  fetch(){return Promise.reject(new Error('offline'));},setTimeout,clearTimeout,
  Date,Math,Promise,JSON,String,Number,isFinite,
  timestampDate(value){return new Date(Number(value));},
  TripBuyToLedger,TripLedgerUiState,
  buyToLedgerRuntimeAdapter:{},
  AppLog:{repo(){},sync(){}},renderSplit(){},updateLedgerPendingStatus(){}
};
vm.createContext(helperSandbox);installCurrency(helperSandbox,currencyHtml());
vm.runInContext(html.slice(helperStart,helperEnd),helperSandbox);

const dated=[
  {id:'old',time:'2026-07-18T23:00:00+08:00',member:'Bar',batchId:''},
  {id:'new-a',time:'2026-07-19T08:00:00+08:00',member:'Bar',batchId:'batch-new'},
  {id:'new-b',time:'2026-07-19T09:00:00+08:00',member:'Bar',batchId:'batch-new'},
  {id:'invalid',time:'not-a-date',member:'Bar',batchId:''}
];
assert.deepStrictEqual(
  Array.from(helperSandbox.selectLatestLedgerDateExpenses(dated),record=>record.id),
  ['new-b','new-a'],
  'recent expenses contain every valid record from the newest device-local date only'
);
assert.strictEqual(helperSandbox.formatLedgerDateKey('2026-07-19'),'7/19(日)');  // v201(Bar):日期寫法與行程頁一致

const deletion=helperSandbox.createLedgerDeletion(dated[2],'Bar','輸入錯誤',Date.parse('2026-07-20T08:00:00+08:00'),()=>0.5);
const effective=helperSandbox.effectiveLedgerRecords(dated.slice(0,3).concat(deletion));
assert.deepStrictEqual(
  Array.from(helperSandbox.selectLatestLedgerDateExpenses(effective),record=>record.id),
  ['new-a'],
  'deleting one newest-day item keeps the remaining newest-day item'
);
const allNewestDeleted=helperSandbox.effectiveLedgerRecords(dated.slice(0,3).concat([
  deletion,
  helperSandbox.createLedgerDeletion(dated[1],'Bar','輸入錯誤',Date.parse('2026-07-20T08:01:00+08:00'),()=>0.6)
]));
assert.deepStrictEqual(
  Array.from(helperSandbox.selectLatestLedgerDateExpenses(allNewestDeleted),record=>record.id),
  ['old'],
  'deleting the whole newest date falls back to the next effective date'
);

const selectionSandbox={
  ledgerUiState:{page:'dashboard',selectedRecordIds:{}},
  ledgerTrackRecords(){return dated.slice(0,3);},
  ledgerHistoryFilteredRecords(records){return records.filter(record=>record.id!=='old');},
  selectLatestLedgerDateExpenses:helperSandbox.selectLatestLedgerDateExpenses,
  isLedgerRecordActionTarget(){return true;}
};
vm.createContext(selectionSandbox);installCurrency(selectionSandbox,currencyHtml());
vm.runInContext(extractFunction(html,'ledgerSelectionVisibleRecords'),selectionSandbox);
assert.deepStrictEqual(Array.from(selectionSandbox.ledgerSelectionVisibleRecords(),record=>record.id),['new-b','new-a'],'dashboard selection uses the newest date');
selectionSandbox.ledgerUiState.page='all';
assert.deepStrictEqual(Array.from(selectionSandbox.ledgerSelectionVisibleRecords(),record=>record.id),['new-a','new-b'],'history selection uses current filtered results');

const universeRecords=[{id:'formal',detail:'正式'},{id:'test',detail:'[TEST] 測試'}];
assert.deepStrictEqual(Array.from(helperSandbox.ledgerUniverseRecords(universeRecords,'formal'),record=>record.id),['formal'],'formal history excludes TEST records');
assert.deepStrictEqual(Array.from(helperSandbox.ledgerUniverseRecords(universeRecords,'test'),record=>record.id),['test'],'TEST history excludes formal records');

const selectedClicks=[],openedDetails=[];
const cardClickSandbox={ledgerUiState:{selectionMode:true},toggleLedgerRecordSelection(id){selectedClicks.push(id);},openLedgerRecordDetail(id){openedDetails.push(id);}};
vm.createContext(cardClickSandbox);installCurrency(cardClickSandbox,currencyHtml());
vm.runInContext(extractFunction(html,'handleLedgerRecordCardClick'),cardClickSandbox);
cardClickSandbox.handleLedgerRecordCardClick('record-a');
assert.deepStrictEqual(plain(selectedClicks),['record-a'],'selection-mode card clicks toggle selection');
assert.deepStrictEqual(plain(openedDetails),[],'selection-mode card clicks do not open detail');
cardClickSandbox.ledgerUiState.selectionMode=false;
cardClickSandbox.handleLedgerRecordCardClick('record-b');
assert.deepStrictEqual(plain(openedDetails),['record-b'],'normal card clicks still open detail');

const rendererSandbox={
  ledgerUiState:{selectionMode:true,selectedRecordIds:{a:true},expandedBatches:{}},
  ledgerRecordMetadata(record){return {isProxy:!!record.isProxy,proxyTarget:record.proxyTarget||'',isTaxFree:!!record.isTaxFree};},isTestLedgerRecord(record){return !!record.isTest;},ledgerRecordParticipantLabel(){return '1 人分攤';},
  ledgerSharedRecordParticipantLabel(){return '我付 · 全員';},getCurrentMember(){return 'Bar';},registeredMembersForCurrentMode(){return [{name:'Bar'}];},
  ledgerCategoryEmoji(){return '🍜';},iconLabelHtml(label){return String(label||'');},escapeHtml(value){return String(value||'');},jsHtmlAttrString(value){return String(value||'');},
  formatLedgerDualAmounts(){return '<span>amount</span>';},renderLedgerSelectionControl(){return '<input type="checkbox">';},
  renderLedgerRecentRecord(record){return '<article data-child="'+record.id+'"></article>';}
};
vm.createContext(rendererSandbox);installCurrency(rendererSandbox,currencyHtml());
vm.runInContext(extractFunction(html,'ledgerAmountTotals')+'\n'+extractFunction(html,'formatLedgerInlineTotals'),rendererSandbox);
const dailyTotals=plain(rendererSandbox.ledgerAmountTotals([
  {amountJpy:1200,amountTwd:264},
  {amountJpy:'2300',amountTwd:'506'}
]));
assert.deepStrictEqual(dailyTotals,{amountJpy:3500,amountTwd:770},'daily totals add each physical record exactly once');
assert.strictEqual(rendererSandbox.formatLedgerInlineTotals(dailyTotals),'¥3,500 ≈ NT$770','inline totals use the fixed JPY to TWD format');
vm.runInContext(extractFunction(html,'renderLedgerDateSummary'),rendererSandbox);
const dateSummary=rendererSandbox.renderLedgerDateSummary('2026/07/20',[
  {amountJpy:1200,amountTwd:264},{amountJpy:2300,amountTwd:506}
],true);
assert(dateSummary.includes('2026/07/20 · 2 筆紀錄'),'latest-day summary includes the physical record count');
assert(dateSummary.includes('¥3,500 ≈ NT$770'),'latest-day summary includes fixed dual-currency totals');
vm.runInContext(extractDeclaration(html,'LEDGER_PROXY_RECORDER_PATTERN')+'\n'+extractFunction(html,'ledgerProxyRecorder'),rendererSandbox);
vm.runInContext(extractFunction(html,'canonicalMemberName')+'\n'+extractFunction(html,'ledgerPersonalRecordOfOtherIdentity')+'\n'+extractFunction(html,'renderProxyTargetMarkup')+'\n'+extractFunction(html,'ledgerBatchSelectionState')+'\n'+extractFunction(html,'renderLedgerRecentRecord')+'\n'+extractFunction(html,'renderLedgerBatchCard'),rendererSandbox);
const renderedRecord=rendererSandbox.renderLedgerRecentRecord({id:'a',detail:'章魚燒',storeName:'丸五市場',category:'餐飲',payMethod:'現金',isProxy:true,proxyTarget:'Amy'},false,'JPY');
assert(!renderedRecord.includes('ledger-record-menu-button'),'selection-mode record renderer omits the ellipsis DOM');
assert.strictEqual((renderedRecord.match(/ledger-recent-primary-line/g)||[]).length,1,'a recent record renders one primary content row');
assert.strictEqual((renderedRecord.match(/ledger-recent-secondary-line/g)||[]).length,1,'a recent record renders one secondary content row');
assert(!renderedRecord.includes('ledger-recent-payment')&&!renderedRecord.includes('現金'),'personal list cards hide payment method');
assert(renderedRecord.indexOf('章魚燒')<renderedRecord.indexOf('ledger-proxy-target-summary'),'personal primary row places the item before proxy context');
assert(renderedRecord.includes('<span class="ledger-recent-location">🍜 餐飲 · 丸五市場</span>'),'v206: category comes first so a narrow screen trims the store name, never the category');
assert(!renderedRecord.includes('ledger-recent-badges')&&!renderedRecord.includes('has-badges'),'recent records do not create a third badge row');
const renderedCategoryOnly=rendererSandbox.renderLedgerRecentRecord({id:'category-only',detail:'B',category:'餐飲',payMethod:''},false,'JPY');
assert(renderedCategoryOnly.includes('<span class="ledger-recent-location">🍜 餐飲</span>'),'a missing store does not hide category');
assert(!renderedCategoryOnly.includes('ledger-recent-payment'),'a missing payment method does not render empty metadata');
assert(renderedCategoryOnly.includes('ledger-recent-primary-line')&&renderedCategoryOnly.includes('ledger-recent-secondary-line'),'optional metadata never removes either content row');
const renderedSharedRecord=rendererSandbox.renderLedgerRecentRecord({id:'shared-a',member:'Bar',detail:'團體晚餐',storeName:'團體餐廳',category:'餐飲',payMethod:'現金',participants:'["Bar","Amy"]',isTaxFree:true,isTest:true,pending:true,_correctionProtected:true},true,'JPY');
assert(renderedSharedRecord.includes('我付 · 全員'),'shared record cards render payer and split context together');
/* v157:幫別人代記的團體帳,備註尾端的「〔Ken 代記〕」顯示成小標;沒有代記的帳不顯示。 */
const renderedProxyRecorded=rendererSandbox.renderLedgerRecentRecord({id:'shared-k',member:'Amy',detail:'晚餐',category:'餐飲',payMethod:'現金',participants:'["Amy","Ken"]',note:'〔Ken 代記〕'},true,'JPY');
/* v206(Bar 2026-11-20):代記收進點開後的明細,列表不再標 */
assert(!renderedProxyRecorded.includes('代記'),'the recorder is no longer a list badge');
assert(extractFunction(html,'ledgerRecordDetailRows').includes("rows.push(['代記',recorder+' 幫忙記的'])"),'the record detail names who recorded it');
assert(!renderedSharedRecord.includes('代記'),'a record the payer kept shows no recorder badge');
assert(renderedSharedRecord.includes('class="ledger-shared-participant-summary ledger-recent-context"'),'shared payer and split context uses the compact first-row context seam');
assert(!renderedSharedRecord.includes('ledger-recent-payment')&&!renderedSharedRecord.includes('現金'),'shared list cards hide payment method');
assert(renderedSharedRecord.indexOf('團體晚餐')<renderedSharedRecord.indexOf('ledger-shared-participant-summary'),'shared primary row places the item before payer/allocation context');
const sharedSecondaryStart=renderedSharedRecord.indexOf('ledger-recent-secondary-line');
/* v178:「免稅品」改叫「可退稅」(日本 11/1 起先付稅、出境後退) */
/* v206:分類在店名前面;「已鎖帳」不在列表標 */
const sharedOrder=['🍜 餐飲','團體餐廳','可退稅','TEST','待同步'].map(text=>renderedSharedRecord.indexOf(text,sharedSecondaryStart));
assert(sharedOrder.every((position,index)=>position>=0&&(index===0||position>sharedOrder[index-1])),'shared secondary row follows category, store, tax-free, TEST and pending order');
assert(renderedSharedRecord.indexOf('已鎖帳',sharedSecondaryStart)<0,'locked records carry no list badge');
assert(renderedSharedRecord.includes('<span class="ledger-shared-participant-summary ledger-recent-context"><span class="ledger-recent-badge">我付 · 全員</span>'),'shared payer/allocation uses the neutral compact badge');
assert(renderedSharedRecord.includes('<span class="ledger-recent-badge pending">待同步</span>'),'pending sync keeps its dedicated palette class');
const renderedCorrected=rendererSandbox.renderLedgerRecentRecord({id:'shared-corrected',detail:'更正項目',_correctionProtected:true,_correctionVersionCount:2},true,'JPY');
assert(renderedCorrected.includes('已更正 2 次')&&!renderedCorrected.includes('已鎖帳'),'corrected status replaces rather than accompanies locked status');
const renderedEmpty=rendererSandbox.renderLedgerRecentRecord({id:'empty',detail:'空白'},false,'JPY');
assert.strictEqual((renderedEmpty.match(/ledger-recent-(?:primary|secondary)-line/g)||[]).length,2,'records without metadata or statuses still retain exactly two rows');
const renderedBatch=rendererSandbox.renderLedgerBatchCard([
  {id:'a',batchId:'batch-a',detail:'A',category:'餐飲',payMethod:'現金',amountJpy:1,amountTwd:1},
  {id:'b',batchId:'batch-a',detail:'B',category:'交通',payMethod:'現金',amountJpy:2,amountTwd:2}
],false,'JPY');
function batchBodyMarkup(markup){var start=markup.indexOf('<button class="ledger-batch-body"'),end=markup.indexOf('</button>',start);return markup.slice(start,end+9);}
const personalBatchBody=batchBodyMarkup(renderedBatch);
assert.strictEqual((personalBatchBody.match(/ledger-recent-primary-line/g)||[]).length,1,'personal batch parent renders one primary row');
assert.strictEqual((personalBatchBody.match(/ledger-recent-secondary-line/g)||[]).length,1,'personal batch parent renders one secondary row');
assert(personalBatchBody.includes('2 個品項')&&!personalBatchBody.includes('現金'),'personal batch parent keeps counts but hides payment method');
assert(renderedBatch.includes('partial'),'one selected child renders the batch partial state');
assert(renderedBatch.includes('ledger-batch-children" hidden'),'selection mode keeps batch children collapsed until requested');
assert(/class="ledger-batch-body" onclick="toggleLedgerBatchExpanded\('batch-a',event\)"/.test(renderedBatch),'selection-mode batch body expands instead of selecting the whole batch');
assert(!renderedBatch.includes('ledger-record-menu-button'),'selection-mode batch renderer omits the ellipsis DOM');
const sharedBatchBody=batchBodyMarkup(rendererSandbox.renderLedgerBatchCard([
  {id:'shared-batch-a',batchId:'shared-batch',member:'Amy',detail:'早餐',payMethod:'現金',amountJpy:1,amountTwd:1},
  {id:'shared-batch-b',batchId:'shared-batch',member:'Amy',detail:'咖啡',payMethod:'現金',amountJpy:2,amountTwd:2}
],true,'JPY'));
assert(sharedBatchBody.includes('Amy付 · 依品項')&&!sharedBatchBody.includes('現金'),'shared batch parent shows payer/allocation disclosure without payment method');
const multiPayerBatchBody=batchBodyMarkup(rendererSandbox.renderLedgerBatchCard([
  {id:'shared-multi-a',batchId:'shared-multi',member:'Amy',detail:'早餐',amountJpy:1,amountTwd:1},
  {id:'shared-multi-b',batchId:'shared-multi',member:'Bar',detail:'咖啡',amountJpy:2,amountTwd:2}
],true,'JPY'));
assert(multiPayerBatchBody.includes('Amy、Bar付 · 依品項'),'shared batch parent preserves unique payer encounter order');
const missingPayerBatchBody=batchBodyMarkup(rendererSandbox.renderLedgerBatchCard([
  {id:'shared-missing-a',batchId:'shared-missing',member:'',detail:'早餐',amountJpy:1,amountTwd:1},
  {id:'shared-missing-b',batchId:'shared-missing',detail:'咖啡',amountJpy:2,amountTwd:2}
],true,'JPY'));
assert(missingPayerBatchBody.includes('依品項分攤')&&!missingPayerBatchBody.includes('未指定付款'),'shared batch parent does not invent a missing payer');
rendererSandbox.ledgerUiState.expandedBatches['batch-a']=true;
const expandedBatch=rendererSandbox.renderLedgerBatchCard([
  {id:'a',batchId:'batch-a',detail:'A',category:'food',payMethod:'cash',amountJpy:1,amountTwd:1},
  {id:'b',batchId:'batch-a',detail:'B',category:'travel',payMethod:'cash',amountJpy:2,amountTwd:2}
],false,'JPY');
assert(!expandedBatch.includes('ledger-batch-children" hidden'),'tapping a batch reveals children for per-record selection');

let selectionRenders=0;
const batchInteractionSandbox={
  ledgerUiState:{selectionMode:false,selectedRecordIds:{stale:true},expandedBatches:{'batch-a':true}},
  closeLedgerRecordActions(){},renderSplit(){selectionRenders++;}
};
batchInteractionSandbox.ledgerUiWorkflow=TripLedgerUiState.createWorkflow({
  readState(){return batchInteractionSandbox.ledgerUiState;},
  writeState(next){batchInteractionSandbox.ledgerUiState=next;},
  closeActions(){batchInteractionSandbox.closeLedgerRecordActions();},
  renderSplit(){batchInteractionSandbox.renderSplit();}
});
vm.createContext(batchInteractionSandbox);installCurrency(batchInteractionSandbox,currencyHtml());
vm.runInContext(extractFunction(html,'enterLedgerSelectionMode')+'\n'+extractFunction(html,'toggleLedgerBatchExpanded'),batchInteractionSandbox);
batchInteractionSandbox.enterLedgerSelectionMode();
assert.deepStrictEqual(plain(batchInteractionSandbox.ledgerUiState.expandedBatches),{},'entering selection mode collapses previously expanded batches');
batchInteractionSandbox.toggleLedgerBatchExpanded('batch-a');
assert.strictEqual(batchInteractionSandbox.ledgerUiState.expandedBatches['batch-a'],true,'batch cards can expand while selection mode is active');
assert.strictEqual(selectionRenders,2,'selection entry and batch expansion each refresh the ledger');

assert(html.includes('新品項自動帶入，可逐筆調整'),'default category helper copy is present');
assert(html.includes('>預設類別<'),'multi-item category label is renamed');
assert(!html.includes('>套用類別<'),'retired category label is absent');

assert(html.includes('function clearLedgerHistoryFilters('),'history exposes one clear-filter action');
assert(html.includes('id="ledgerHistoryClearFilters"'),'filter panel renders the clear action');
assert(html.includes('historyQuery'),'history search remains separate from filter state');
assert(html.includes('ledger-history-compact-options'),'category and payment filters use scoped compact controls');
assert(/\.ledger-history-compact-options \.ledger-sheet-choice\{[^}]*min-height:3[2-6]px[^}]*border-radius:10px/.test(html),'history open-set controls are compact rounded rectangles');
assert(!/\.ledger-history-compact-options \.ledger-sheet-choice\{[^}]*border-radius:999px/.test(html),'history compact controls are not pills');
assert(html.includes('ledger-history-filter-group ledger-entry-divider'),'category and payment groups reuse the existing divider class');

const fullHistorySource=extractFunction(html,'renderLedgerFullHistory');
assert(fullHistorySource.includes('enterLedgerSelectionMode()'),'full history can enter the shared selection mode');
assert(fullHistorySource.includes('toggleLedgerSelectAll()'),'full history selection header can select the filtered result set');
assert(fullHistorySource.includes('cancelLedgerSelectionMode()'),'full history selection header can cancel and clear selection');
assert(fullHistorySource.includes('renderLedgerSelectionToolbar()')||extractFunction(html,'renderSplit').includes('renderLedgerSelectionToolbar()'),'full history renders the shared deletion toolbar');
assert(extractFunction(html,'setLedgerTestMode').includes("type:'reset-selection'"),'TEST/formal switching clears selection through the state seam');
const renderSplitSource=extractFunction(html,'renderSplit'),recentGroupsSource=extractFunction(html,'renderLedgerRecentGroups'),historyGroupedSource=extractFunction(html,'renderLedgerHistoryGrouped');
assert(renderSplitSource.includes('ledgerRecentDateLabel(recent,Date.now())'),'recent heading labels the absolute newest date and uses Today when appropriate');
assert(renderSplitSource.includes('renderLedgerDateSummary(recentDate,recent,true)'),'dashboard uses the shared latest-day summary');
assert(recentGroupsSource.includes('renderLedgerDateSummary(label,group.records,false)'),'date grouping uses the shared daily total summary');
assert(historyGroupedSource.includes("historyGrouping==='date'")&&historyGroupedSource.includes('renderLedgerDateSummary(key,groupRecords,false)'),'category grouping uses the shared dual-currency summary');
assert(!historyGroupedSource.includes('ledger-date-label'),'category grouping no longer renders the obsolete plain label');

const clearSandbox={
  ledgerUiState:{
    historyQuery:'松屋',historyCategories:['餐飲'],historyPayMethods:['現金'],historyProxy:'proxy',historyTaxExempt:'tax-exempt',
    historyFiltersOpen:true,selectionMode:true,selectedRecordIds:{a:true}
  },
  closeLedgerRecordActions(){},renderSplit(){}
};
clearSandbox.ledgerUiWorkflow=TripLedgerUiState.createWorkflow({
  readState(){return clearSandbox.ledgerUiState;},
  writeState(next){clearSandbox.ledgerUiState=next;},
  closeActions(){clearSandbox.closeLedgerRecordActions();},
  renderSplit(){clearSandbox.renderSplit();}
});
vm.createContext(clearSandbox);installCurrency(clearSandbox,currencyHtml());
vm.runInContext(extractFunction(html,'clearLedgerHistoryFilters'),clearSandbox);
clearSandbox.clearLedgerHistoryFilters();
assert.strictEqual(clearSandbox.ledgerUiState.historyQuery,'松屋','clear filters retains search');
assert.deepStrictEqual(plain(clearSandbox.ledgerUiState.historyCategories),[]);
assert.deepStrictEqual(plain(clearSandbox.ledgerUiState.historyPayMethods),[]);
assert.strictEqual(clearSandbox.ledgerUiState.historyProxy,'all');
assert.strictEqual(clearSandbox.ledgerUiState.historyTaxExempt,'all');
assert.strictEqual(clearSandbox.ledgerUiState.historyFiltersOpen,false);
assert.strictEqual(clearSandbox.ledgerUiState.selectionMode,false);
assert.deepStrictEqual(plain(clearSandbox.ledgerUiState.selectedRecordIds),{});

let deletedPersonalIds=null,openedSharedIds=null,cancelledSelections=0;
const deleteDispatchSandbox={
  ledgerUiState:{track:'personal'},ledgerSelectedRecords(){return [{id:'p1'},{id:'p2'}];},confirm(){return true;},
  deletePersonalLedgerRecords(ids){deletedPersonalIds=ids.slice();return ids.length;},cancelLedgerSelectionMode(){cancelledSelections++;},toast(){},openSharedLedgerDeleteBatch(ids){openedSharedIds=ids.slice();}
};
vm.createContext(deleteDispatchSandbox);installCurrency(deleteDispatchSandbox,currencyHtml());
vm.runInContext(extractFunction(html,'deleteSelectedLedgerRecords'),deleteDispatchSandbox);
deleteDispatchSandbox.deleteSelectedLedgerRecords();
assert.deepStrictEqual(plain(deletedPersonalIds),['p1','p2'],'history personal deletion reuses the true-delete batch helper');
assert.strictEqual(openedSharedIds,null,'personal deletion creates no shared tombstones');
deleteDispatchSandbox.ledgerUiState.track='shared';
deleteDispatchSandbox.deleteSelectedLedgerRecords();
assert.deepStrictEqual(plain(openedSharedIds),['p1','p2'],'history shared deletion routes every selected ID to the tombstone dialog');

const testSwitchSandbox={
  ledgerUiState:{selectionMode:true,selectedRecordIds:{a:true}},stored:null,
  lsSet(key,value){this.stored=[key,value];},closeLedgerRecordActions(){},renderSplit(){},memberIsAllowed(){return true;},getCurrentMember(){return 'Bar';},refreshMemberSelector(){},openMemberSelector(){},toast(){}
};
attachLedgerUiWorkflow(testSwitchSandbox);
vm.createContext(testSwitchSandbox);installCurrency(testSwitchSandbox,currencyHtml());
vm.runInContext(extractFunction(html,'setLedgerTestMode'),testSwitchSandbox);
testSwitchSandbox.setLedgerTestMode({checked:true});
assert.strictEqual(testSwitchSandbox.ledgerUiState.selectionMode,false,'TEST switching exits history selection');
assert.deepStrictEqual(plain(testSwitchSandbox.ledgerUiState.selectedRecordIds),{},'TEST switching clears selected IDs');

assert(html.includes('function returnLedgerDashboard('),'ledger owns a dashboard-return helper');
const switchSource=extractFunction(html,'switchView');
assert(switchSource.includes("v==='split'&&curView==='split'"),'re-tapping the visible Split tab is detected');
assert(switchSource.includes('returnLedgerDashboard()'),'Split child views return through the shared helper');
/* 平滑回頂已移到共用的 scrollCurrentViewToTop():四個分頁共用同一條路徑,
   且要一併處理 prefers-reduced-motion 與 viewUiState 的保存值歸零。
   斷言的意圖不變 —— 分帳 dashboard 再點一次要回頂 —— 只是改看新的落點。 */
assert(switchSource.includes('scrollCurrentViewToTop()'),'re-tapping the dashboard scrolls to the top');
const scrollTopSource=extractFunction(html,'scrollCurrentViewToTop');
assert(scrollTopSource.includes("behavior:reduced?'instant':'smooth'"),
  'the shared helper scrolls smoothly unless the user asked for reduced motion');
assert(scrollTopSource.includes('viewUiState[curView].scrollY=0'),
  'the shared helper also zeroes the saved scroll position');
assert(extractFunction(html,'returnLedgerDashboard').includes("classList.contains('ledger-sheet-open')"),'hidden-nav sheets protect unsaved form state');
assert(html.includes('aria-label="返回分帳首頁"'),'the history back button remains available');

assert.strictEqual(swVersion(),appVersion(),'sw.js 頂層版本標記與 app-version.js 一致');
assert.doesNotMatch(sw,/importScripts\('\.\/app-version\.js'\)/,'sw.js 不再以 imported APP_VERSION 作為 cache 名稱來源');

(async function(){
  const originals=[
    {id:'s1',member:'Bar',participants:'["Bar"]',recordType:'expense'},
    {id:'s2',member:'Bar',participants:'["Bar"]',recordType:'expense'}
  ],overlay={getAttribute(){return JSON.stringify(['s1','s2']);}},input={value:'共同原因'},button={disabled:false};
  const sharedDeleteSandbox={
    document:{getElementById(id){return {ledgerDeleteDialog:overlay,ledgerDeleteReason:input,ledgerDeleteError:null,ledgerDeleteConfirm:button}[id]||null;}},
    effectiveLedgerRecords:helperSandbox.effectiveLedgerRecords,
    mergedLedgerRecords(){return originals;},
    resolveSharedLedgerDeleteSelection:helperSandbox.resolveSharedLedgerDeleteSelection,
    canDeleteLedgerRecord:helperSandbox.canDeleteLedgerRecord,
    createLedgerDeletion(original,member,reason){return {id:'delete-'+original.id,recordType:'deletion',targetRecordId:original.id,member,deleteReason:reason};},
    getCurrentMember(){return 'Bar';},Date,JSON,Promise,
    /* 刪除路徑新增的「與我相關」重查:接真實實作而非放行樁,舊測資無 participants 走 legacy fail-open 全數保留。 */
    isLedgerRecordRelatedToMember:helperSandbox.isLedgerRecordRelatedToMember,
    enqueues:[],ledgerRepository:{enqueueBatch(records){sharedDeleteSandbox.enqueues.push(records);return {ok:true};},add(){throw new Error('batch deletion must not use add');}},
    closeSharedLedgerDelete(){},ledgerUiState:{selectionMode:true,selectedRecordIds:{s1:true,s2:true}},renderSplit(){},toast(){}
  };
  attachLedgerUiWorkflow(sharedDeleteSandbox);
  vm.createContext(sharedDeleteSandbox);installCurrency(sharedDeleteSandbox,currencyHtml());
  vm.runInContext(extractFunction(html,'submitSharedLedgerDeletion'),sharedDeleteSandbox);
  await sharedDeleteSandbox.submitSharedLedgerDeletion();
  assert.strictEqual(sharedDeleteSandbox.enqueues.length,1,'shared history deletion calls enqueueBatch exactly once');
  assert.deepStrictEqual(plain(sharedDeleteSandbox.enqueues[0].map(record=>record.targetRecordId)),['s1','s2'],'shared history deletion creates one tombstone per selected record');
  assert.deepStrictEqual(plain([...new Set(sharedDeleteSandbox.enqueues[0].map(record=>record.deleteReason))]),['共同原因'],'shared history tombstones reuse one deletion reason');
  assert.strictEqual(sharedDeleteSandbox.ledgerUiState.selectionMode,false,'shared deletion exits selection mode after enqueue');
  assert.deepStrictEqual(plain(sharedDeleteSandbox.ledgerUiState.selectedRecordIds),{},'shared deletion clears selected IDs after enqueue');

  const mixedOriginals=[
    {id:'own',member:'Bar',participants:'["Bar"]',recordType:'expense'},
    {id:'other',member:'Amy',participants:'["Bar","Amy"]',recordType:'expense'}
  ],mixedOverlay={getAttribute(){return JSON.stringify(['own','other']);}},mixedMessages=[],mixedError={textContent:''};
  const mixedDeleteSandbox=Object.assign({},sharedDeleteSandbox,{
    document:{getElementById(id){return {ledgerDeleteDialog:mixedOverlay,ledgerDeleteReason:input,ledgerDeleteError:mixedError,ledgerDeleteConfirm:{disabled:false}}[id]||null;}},
    mergedLedgerRecords(){return mixedOriginals;},
    enqueues:[],
    ledgerRepository:{enqueueBatch(records){mixedDeleteSandbox.enqueues.push(records);return {ok:true};},add(record){mixedDeleteSandbox.enqueues.push([record]);return Promise.resolve({ok:true});}},
    closeSharedLedgerDelete(){},ledgerUiState:{selectionMode:true,selectedRecordIds:{own:true,other:true}},renderSplit(){},toast(message){mixedMessages.push(message);}
  });
  attachLedgerUiWorkflow(mixedDeleteSandbox);
  vm.createContext(mixedDeleteSandbox);installCurrency(mixedDeleteSandbox,currencyHtml());
  vm.runInContext(extractFunction(html,'submitSharedLedgerDeletion'),mixedDeleteSandbox);
  const mixedResult=await mixedDeleteSandbox.submitSharedLedgerDeletion();
  assert.strictEqual(mixedResult.ok,false,'mixed-owner batch deletion is rejected');
  assert.strictEqual(mixedDeleteSandbox.enqueues.length,0,'mixed-owner rejection creates no tombstones');
  assert.strictEqual(mixedError.textContent,'其中 1 筆不是你建立的紀錄,請取消勾選後再試','mixed-owner rejection explains the unauthorized count');
  assert.strictEqual(mixedDeleteSandbox.ledgerUiState.selectionMode,true,'rejected batch preserves selection for correction');
  console.log('ledger 2.2.5 tests passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
