const assert = require('assert');
const fs = require('fs');
const vm = require('vm');
const {appHtml}=require('./support/version');

const sandbox = {
  console:{log:function(){},warn:function(){},error:function(){}},
  AppLog:{schema:function(){},data:function(){}}
};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync('schema.js','utf8'), sandbox);
vm.runInContext(fs.readFileSync('validator.js','utf8'), sandbox);

assert.strictEqual(sandbox.SCHEMA.version,'3.1 (2026-10-08)','global Schema version is 3.1 while Ledger retains its 2.9 contract');
assert.deepStrictEqual(
  Array.from(sandbox.SCHEMA.sheets.ledger.columns,function(column){return column.field;}),
  ['id','time','member','category','detail','amountJpy','amountTwd','note','participants','payMethod','recordType','targetRecordId','deleteReason','batchId','storeName','replacesRecordId','inputCurrency','isTaxFree','priceMode','taxRate','couponAmount'],
  'Ledger Schema appends the five structured 2.8 tax and coupon fields'
);
assert(/消費發生時間/.test(sandbox.SCHEMA.sheets.ledger.columns[1].desc),'time means expense occurrence time');
assert.strictEqual(sandbox.SCHEMA.sheets.ledger.columns[14].header,'店名');
assert.strictEqual(sandbox.SCHEMA.sheets.ledger.columns[15].header,'取代紀錄ID');
assert.deepStrictEqual(
  Array.from(sandbox.SCHEMA.sheets.ledger.columns.slice(16),function(column){return column.header;}),
  ['輸入幣別','免稅品','價格方式','稅率','優惠券金額']
);

const html = appHtml();
const schemaSource = fs.readFileSync('schema.js','utf8');
assert.match(html,/<script\s+src="schema\.js"><\/script>/,'current shell loads standalone schema.js');
assert.match(schemaSource,/version:\s*'3\.1 \(2026-10-08\)'/,'standalone Schema version is 3.1');
['expense_correction_item','expense_correction_commit','expense_void_commit'].forEach(function(type){
  assert.match(schemaSource,new RegExp("'"+type+"':'"+type+"'"),'schema.js contains '+type);
});
['inputCurrency','isTaxFree','priceMode','taxRate','couponAmount'].forEach(function(field){
  assert.match(schemaSource,new RegExp("field:'"+field+"'"),'schema.js contains '+field);
});
const parserStart = html.indexOf('function parseCSV(text)');
const parserEnd = html.indexOf('function parseKeyValue(csvText, sheetKey)');
assert.notStrictEqual(parserStart,-1,'parseCSV source exists');
assert.notStrictEqual(parserEnd,-1,'parseTable source boundary exists');
vm.runInContext(html.slice(parserStart,parserEnd), sandbox);

const csv = [
  '紀錄ID,時間,成員,類別,明細,日幣,台幣,備註,分攤成員,支付方式,紀錄類型,目標紀錄ID,刪除原因,批次ID,未知欄位',
  'ledger-20,2026-07-18T08:00:00.000Z,Bar,交通,租車,1200,252,roundtrip,"[""Bar"",""Amy""]",現金,expense,,,batch-001,ignored'
].join('\n');
const rows = sandbox.parseTable(csv,'ledger');

assert.strictEqual(rows.length,1,'Ledger 2.0 row parses');
assert.strictEqual(rows[0].participants,'["Bar","Amy"]','participants JSON array string round-trips unchanged');
assert.strictEqual(rows[0].payMethod,'現金');
assert.strictEqual(rows[0].recordType,'expense');
assert.strictEqual(rows[0].targetRecordId,'');
assert.strictEqual(rows[0].deleteReason,'');
assert.strictEqual(rows[0].batchId,'batch-001');
assert.strictEqual(Object.prototype.hasOwnProperty.call(rows[0],'未知欄位'),false,'unknown Sheet fields are ignored');

console.log('Ledger Schema 2.9 contract tests passed');
