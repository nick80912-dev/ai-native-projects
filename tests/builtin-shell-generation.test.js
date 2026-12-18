const assert=require('assert');
const vm=require('vm');
const {appHtml}=require('./support/version');

const html=appHtml();
const start=html.indexOf('function builtinAssetState(){');
const end=html.indexOf('\n}\n\nfunction createDataSnapshot',start);
assert(start>=0&&end>start,'builtinAssetState has a stable extraction boundary');
const source=html.slice(start,end+2);

function state(overrides={}){
  const context=Object.assign({
    APP_VERSION:'v111',
    BUILTIN_HTML_VERSION:'v111',
    BUILTIN_HTML_TS:1234,
    BUILTIN_ASSET_VERSION:'v111',
    BUILTIN_TS:1234,
    SHELL_GENERATION_ERROR:'',
    BUILTIN:{itin:'value',places:'value',rest:'value',shop:'value',hotels:'value',exp:'value',ledger:'value',cfg:'value'},
    SHEETS:['itin','places','rest','shop','hotels','exp','ledger','cfg'].map(key=>({key})),
    isFinite
  },overrides);
  context.appVersion=()=>context.APP_VERSION;
  vm.createContext(context);
  vm.runInContext(source,context);
  return context.builtinAssetState();
}

assert.strictEqual(state().ok,false,'S4 retired BUILTIN asset returns ok:false');
assert.match(state().reason,/S4|removed/i,'reason explains S4 removal');

console.log('BUILTIN shell generation tests passed');
