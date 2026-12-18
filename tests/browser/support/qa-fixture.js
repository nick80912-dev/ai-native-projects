const fs=require('fs');
const path=require('path');
const vm=require('vm');

function loadQaSheets(){
  const ctx={};
  const src=fs.readFileSync(path.resolve(__dirname,'../../fixtures/builtin-snapshot-v136-approved.js'),'utf8');
  vm.runInNewContext(src,ctx);
  return ctx.BUILTIN;
}
const QA_SHEETS=loadQaSheets();
const QA_PUB='2PACX-1vT'+'a'.repeat(70);
const QA_ENDPOINT='https://script.google.com/macros/s/AKfycbz'+'b'.repeat(60)+'/exec';
const QA_SOURCE={version:1,kind:'sheet',pubId:QA_PUB,ledgerEndpoint:QA_ENDPOINT,tripId:'qa-trip',tripName:'QA 旅程',startDate:'2026-10-18',endDate:'2026-10-23',connectedAt:1};

function collectPageErrors(page){
  const errors=[];
  page.on('pageerror',error=>errors.push(String(error&&error.stack||error)));
  return errors;
}

async function installBaseLocalState(page){
  await page.addInitScript(({source,sheets})=>{
    localStorage.clear();
    localStorage.setItem('trip_member','Bar');
    localStorage.setItem('trip_source',JSON.stringify(source));
    localStorage.setItem('trip_data_snapshot_state',JSON.stringify({
      formatVersion:1,
      active:{formatVersion:1,generationId:'qa-seed',createdAt:1790861998387,source:'online',sourceKey:'sheet:'+source.tripId,sheets:sheets,sheetMeta:{},validation:{warnings:[]}},
      previous:null
    }));
    localStorage.setItem('trip_weather_regions',JSON.stringify({
      version:1,
      sourceKey:'sheet:'+source.tripId,
      regions:[
        {key:'okayama',label:'岡山',lat:34.6618,lon:133.935,words:['岡山','後樂園','岡山城','吉備']},
        {key:'hiroshima',label:'廣島',lat:34.3853,lon:132.4553,words:['廣島','宮島','嚴島','本通','原爆']},
        {key:'kurashiki',label:'倉敷',lat:34.585,lon:133.772,words:['倉敷','美觀','兒島','鷲羽山']},
        {key:'takamatsu',label:'高松',lat:34.3428,lon:134.0466,words:['高松','栗林','屋島','金刀比羅','琴平','佛生山','小豆島']},
        {key:'iya',label:'祖谷',lat:33.87513,lon:133.8251,words:['祖谷','葛藤橋','大步危','小步危','劍山']},
        {key:'naoshima',label:'直島',lat:34.46,lon:133.996,words:['直島','宇野','豐島','瀨戶']},
        {key:'onomichi',label:'尾道',lat:34.409,lon:133.205,words:['尾道','千光寺','しまなみ','生口島','大三島']}
      ]
    }));
    /* v192: the today page defaults to the list; the existing suites describe the time-based card, so they keep it.
       List-mode specs switch to 'list' explicitly. */
    localStorage.setItem('trip_today_mode','"card"');
  },{source:QA_SOURCE,sheets:QA_SHEETS});
}

async function installOfflineAppNetwork(page){
  await installBaseLocalState(page);
  await page.addInitScript(()=>{
    try{
      Object.defineProperty(window.navigator,'onLine',{configurable:true,get:()=>false});
    }catch(ignore){}
    window.fetch=()=>Promise.reject(new TypeError('QA_OFFLINE'));
  });
}

async function installOnlineSheetMock(page){
  await installBaseLocalState(page);
  await page.addInitScript(sheets=>{
    window.fetch=input=>{
      const url=new URL(String(input&&input.url||input),window.location.href);
      const gid=url.searchParams.get('gid');
      const sheet=window.SHEETS&&window.SHEETS.find(candidate=>String(candidate.gid)===String(gid));
      if(!sheet||!sheets||typeof sheets[sheet.key]!=='string'){
        return Promise.reject(new TypeError('QA_UNMOCKED_FETCH '+url.hostname+url.pathname));
      }
      return Promise.resolve(new Response(sheets[sheet.key],{
        status:200,
        headers:{'Content-Type':'text/csv; charset=utf-8'}
      }));
    };
  },QA_SHEETS);
}

async function installFixedDate(page,isoValue){
  await page.addInitScript(value=>{
    const NativeDate=window.Date;
    const fixedTime=new NativeDate(value).getTime();
    function FixedDate(){
      const args=Array.prototype.slice.call(arguments);
      if(!(this instanceof FixedDate))return new NativeDate(fixedTime).toString();
      if(args.length===0)return new NativeDate(fixedTime);
      return new (Function.prototype.bind.apply(NativeDate,[null].concat(args)))();
    }
    FixedDate.prototype=NativeDate.prototype;
    Object.setPrototypeOf(FixedDate,NativeDate);
    FixedDate.now=()=>fixedTime;
    window.Date=FixedDate;
  },isoValue);
}

async function openApp(page){
  await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.hostname==='127.0.0.1')return route.fallback();
    return route.abort('blockedbyclient');
  });
  await page.goto('/',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>typeof CURRENT_SNAPSHOT!=='undefined'&&typeof syncInFlight!=='undefined'&&(CURRENT_SNAPSHOT||document.getElementById('builtinRecovery')));
}

async function waitForSyncToSettle(page){
  await page.waitForFunction(()=>CURRENT_SNAPSHOT&&syncInFlight===null);
  await page.waitForTimeout(50);
}

module.exports={
  collectPageErrors,
  installFixedDate,
  installOfflineAppNetwork,
  installOnlineSheetMock,
  openApp,
  waitForSyncToSettle,
  QA_SHEETS,
  QA_SOURCE
};
