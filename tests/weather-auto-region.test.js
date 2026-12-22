/* v256(Bar 2026-12-22 看過對照圖核准「Build v256」):天氣地區依序判斷 GPS → 天氣地區分頁 → 行程名稱 */
const assert=require('assert');
const vm=require('vm');
const {readIndexHtml,extractFunction}=require('./support/source');
const html=readIndexHtml();
const NAMES=['weatherGridValue','weatherGpsEligible','weatherGpsCity','requestWeatherGps','weatherNameQuery','weatherNameCityResult','weatherNameCity','weatherCityForHome'];

function fixture(opts={}){
  let now=Date.parse('2028-01-02T03:00:00Z'),repaints=0;
  const storage=new Map(),geo=[],fetches=[],logs=[];
  class D extends Date{static now(){return now;}}
  const ctx={Date:D,Promise,console,String,Math,isFinite,encodeURIComponent,
    localStorage:{getItem:k=>storage.has(k)?storage.get(k):null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
    AppLog:{data:m=>logs.push(m)},
    weatherTripActive:()=>opts.active!==false,
    isTimeSimulationActive:()=>!!opts.sim,
    currentTripSourceKey:()=>'sheet:sendai-2028',
    tripName:()=>opts.name===undefined?'Sendaitrip':opts.name,
    inferWeatherCityForDay:()=>opts.region||null,
    repaintVisibleHomeWeather:()=>{repaints++;},
    fetchWithTimeout:url=>new Promise((resolve,reject)=>fetches.push({url,resolve,reject}))
  };
  if(opts.gps!==false)ctx.navigator={geolocation:{getCurrentPosition:(ok,fail,o)=>geo.push({ok,fail,o})}};
  ctx.lsGet=(k,f)=>{const v=ctx.localStorage.getItem(k);return v?JSON.parse(v):f;};
  ctx.lsSet=(k,v)=>ctx.localStorage.setItem(k,JSON.stringify(v));
  vm.createContext(ctx);
  vm.runInContext("var WEATHER_GPS_KEY='trip_weather_gps',WEATHER_GPS_DENIED_KEY='trip_weather_gps_denied',WEATHER_GPS_MAX_AGE=15*60*1000,WEATHER_NAME_CITY_KEY='trip_weather_name_city',weatherGpsInFlight=false,weatherGpsLastAttempt=0,weatherNameInFlight=null;",ctx);
  for(const n of NAMES){assert(html.includes('function '+n+'('),'shell defines '+n);vm.runInContext(extractFunction(html,n),ctx);}
  return {ctx,storage,geo,fetches,logs,advance:ms=>{now+=ms;},get repaints(){return repaints;},tick:()=>new Promise(r=>setImmediate(r))};
}

/* 行程名稱 → 查詢地名 */
{
  const q=fixture().ctx.weatherNameQuery;
  assert.equal(q('Sendaitrip'),'Sendai');
  assert.equal(q('Sendai trip 2028'),'Sendai');
  assert.equal(q('仙台行'),'仙台');
  assert.equal(q('仙台六天五夜'),'仙台');
  assert.equal(q('2027 京都自由行'),'京都');
  assert.equal(q('北海道之旅'),'北海道');
  assert.equal(q('岡山・四國 7天6夜'),'岡山');
  assert.equal(q(''),'');
  assert.equal(q('行'),'','too short after stripping');
}
/* 查詢結果只收真的城市,同名小地方不算;多筆取人口最多 */
{
  const pick=fixture().ctx.weatherNameCityResult;
  assert.equal(pick([{name:'岡山',latitude:34.8,longitude:135.6,feature_code:'PPL'}]),null,'大阪府的小地名「岡山」不採用');
  const best=pick([{name:'岡山',latitude:34.8,longitude:135.6,feature_code:'PPL'},{name:'岡山市',latitude:34.66,longitude:133.93,feature_code:'PPLA',population:724691}]);
  assert.equal(best.name,'岡山市');
  assert.equal(pick([{name:'Sendai',latitude:38.27,longitude:140.87,population:1096704},{name:'川内市',latitude:31.8,longitude:130.3,population:92403}]).name,'Sendai');
  assert.equal(pick([{name:'某縣',latitude:1,longitude:2,feature_code:'ADM1'}]).name,'某縣','prefecture-level areas without population are fine');
}
(async()=>{
  /* ① GPS 優先;座標四捨五入到 0.05 度;位置 15 分鐘後過期 */
  {
    const f=fixture({region:{key:'r1',label:'仙台',lat:38.27,lon:140.87,words:['仙台']}});
    assert.equal(f.ctx.weatherCityForHome({}, {}).label,'仙台','no fix yet: falls back to the regions tab');
    assert.equal(f.geo.length,1,'asks for position once');
    assert.equal(f.geo[0].o.enableHighAccuracy,false);
    f.ctx.weatherCityForHome({}, {});assert.equal(f.geo.length,1,'no duplicate request while waiting');
    f.geo[0].ok({coords:{latitude:38.26012,longitude:140.88231}});
    assert.equal(f.repaints,1,'repaints after a fix');
    const stored=JSON.parse(f.storage.get('trip_weather_gps'));
    assert.deepEqual([stored.lat,stored.lon],[38.25,140.9],'only the 0.05° grid is stored');
    const gps=f.ctx.weatherCityForHome({}, {});
    assert.equal(gps.label,'📍 目前位置');assert.equal(gps.source,'gps');assert.equal(gps.key,'gps_38.25_140.90');
    f.advance(16*60*1000);
    assert.equal(f.ctx.weatherCityForHome({}, {}).label,'仙台','stale fix falls back');
    assert.equal(f.geo.length,2,'stale fix asks again');
  }
  /* 拒絕定位後本趟不再自動詢問;手動更新會再試 */
  {
    const f=fixture({region:{key:'r1',label:'仙台',lat:38,lon:140,words:['仙台']}});
    f.ctx.weatherCityForHome({}, {});f.geo[0].fail({code:1});
    assert.equal(f.storage.get('trip_weather_gps_denied'),'true');
    f.advance(60*60*1000);f.ctx.weatherCityForHome({}, {});
    assert.equal(f.geo.length,1,'denied: no automatic prompt');
    f.ctx.requestWeatherGps(true);assert.equal(f.geo.length,2,'manual refresh retries');
    f.geo[1].ok({coords:{latitude:38.1,longitude:140.1}});
    assert(!f.storage.has('trip_weather_gps_denied'),'allowing later clears the flag');
  }
  /* 逾時等其他錯誤:5 分鐘內不重試 */
  {
    const f=fixture({region:{key:'r1',label:'仙台',lat:38,lon:140,words:['仙台']}});
    f.ctx.weatherCityForHome({}, {});f.geo[0].fail({code:3});
    f.advance(60*1000);f.ctx.weatherCityForHome({}, {});assert.equal(f.geo.length,1);
    f.advance(5*60*1000);f.ctx.weatherCityForHome({}, {});assert.equal(f.geo.length,2);
  }
  /* 模擬時間、旅程未啟用、沒有定位功能時不用 GPS */
  for(const opts of [{sim:true},{active:false},{gps:false}]){
    const f=fixture(Object.assign({region:{key:'r1',label:'仙台',lat:38,lon:140,words:['仙台']}},opts));
    f.storage.set('trip_weather_gps',JSON.stringify({lat:25,lon:121.5,t:Date.parse('2028-01-02T03:00:00Z')}));
    assert.equal(f.ctx.weatherCityForHome({}, {}).label,'仙台',JSON.stringify(opts));
    assert.equal(f.geo.length,0,JSON.stringify(opts));
  }
  /* ③ 沒有分頁也沒有位置:用行程名稱查城市,查到後標「(推測)」並重畫 */
  {
    const f=fixture({gps:false});
    assert.equal(f.ctx.weatherCityForHome({}, {}),null,'first render has nothing yet');
    assert.equal(f.fetches.length,2,'Sendai: ja + zh (no 市 variant for latin names)');
    assert(f.fetches.every(x=>x.url.startsWith('https://geocoding-api.open-meteo.com/v1/search?name=Sendai&')));
    f.ctx.weatherCityForHome({}, {});assert.equal(f.fetches.length,2,'one lookup in flight');
    f.fetches[0].resolve({ok:true,json:()=>({results:[{name:'仙台',latitude:38.26889,longitude:140.87194,feature_code:'PPLA',population:1096704}]})});
    f.fetches[1].resolve({ok:true,json:()=>({results:[]})});
    await f.tick();await f.tick();
    assert.equal(f.repaints,1);
    const c=f.ctx.weatherCityForHome({}, {});
    assert.equal(c.label,'仙台（推測）');assert.equal(c.source,'name');assert.equal(c.key,'name_38.25_140.85');
    assert.equal(f.fetches.length,2,'cached: no new lookup');
  }
  {
    const f=fixture({gps:false,name:'岡山行'});
    f.ctx.weatherCityForHome({}, {});
    assert.equal(f.fetches.length,4,'kanji name also tries 岡山市');
    assert(f.fetches.some(x=>x.url.includes(encodeURIComponent('岡山市'))));
    f.fetches.forEach(x=>x.resolve({ok:true,json:()=>({results:[{name:'岡山',latitude:34.8,longitude:135.6,feature_code:'PPL'}]})}));
    await f.tick();await f.tick();
    assert.equal(f.ctx.weatherCityForHome({}, {}),null,'only a tiny namesake: show no weather instead of a wrong city');
    assert.equal(JSON.parse(f.storage.get('trip_weather_name_city')).city,null);
    assert.equal(f.repaints,0);
    f.ctx.weatherCityForHome({}, {});assert.equal(f.fetches.length,4,'not-found is remembered');
  }
  {
    const f=fixture({gps:false});
    f.ctx.weatherCityForHome({}, {});f.fetches.forEach(x=>x.reject(Error('offline')));
    await f.tick();await f.tick();
    assert(!f.storage.has('trip_weather_name_city'),'network failure is not cached');
    f.ctx.weatherCityForHome({}, {});assert.equal(f.fetches.length,4,'retries on the next render');
  }
  /* 分頁有符合的地區時,不查行程名稱 */
  {
    const f=fixture({gps:false,region:{key:'r1',label:'松島',lat:38.37,lon:141.06,words:['松島']}});
    assert.equal(f.ctx.weatherCityForHome({}, {}).label,'松島');assert.equal(f.fetches.length,0);
  }
  console.log('weather auto region tests passed');
})().catch(e=>{console.error(e);process.exit(1);});
