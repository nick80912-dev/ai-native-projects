/* v256(Bar 2026-12-22 看過對照圖核准「Build v256」):天氣地區依序判斷 GPS → 天氣地區分頁 → 行程名稱 */
const {test,expect}=require('./support/test');
const {installFixedDate,installOfflineAppNetwork,openApp,waitForSyncToSettle}=require('./support/qa-fixture');
test.use({timezoneId:'Asia/Tokyo'});
function forecast(temp){return {utc_offset_seconds:32400,current:{temperature_2m:temp,weather_code:1},hourly:{time:['2026-10-18T20:00'],precipitation_probability:[10]}};}
async function start(page){
  await page.addInitScript(()=>{window.qaNativeFetch=window.fetch.bind(window);});
  await installFixedDate(page,'2026-10-18T13:30:00+09:00');
  await installOfflineAppNetwork(page);await openApp(page);await waitForSyncToSettle(page);
}
/* 只放行天氣與地名查詢,其餘維持離線 */
async function useWeatherNetwork(page){
  await page.evaluate(()=>{window.fetch=input=>/^https:\/\/(api|geocoding-api)\.open-meteo\.com\//.test(String(input))?qaNativeFetch(input):Promise.reject(Error('QA_OFFLINE'));});
}
async function showToday(page){await page.evaluate(()=>{homeWeatherState={};homeWeatherRequestId++;switchView('today');renderToday();});}

test('允許定位時顯示「目前位置」，座標只送到 0.05 度',async({page,context})=>{
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({latitude:34.66231,longitude:133.93412});
  await start(page);
  const urls=[];
  await page.route('https://api.open-meteo.com/**',route=>{urls.push(route.request().url());return route.fulfill({json:forecast(17)});});
  await useWeatherNetwork(page);await showToday(page);
  const summary=page.locator('.today-hero-weather-summary');
  await expect(summary).toContainText('📍 目前位置');await expect(summary).toContainText('17°');
  const gpsUrl=urls.find(u=>u.includes('latitude=34.65'));
  expect(gpsUrl,'forecast uses the rounded grid point').toBeTruthy();
  expect(gpsUrl).toContain('longitude=133.95');
  expect(urls.join(' ')).not.toContain('34.662');
  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('trip_weather_gps')));
  expect([stored.lat,stored.lon]).toEqual([34.65,133.95]);
});

test('不允許定位時用天氣地區分頁，且本趟不再自動詢問',async({page})=>{
  await page.addInitScript(()=>{window.qaGeoCalls=0;navigator.geolocation.getCurrentPosition=(ok,fail)=>{qaGeoCalls++;setTimeout(()=>fail({code:1}),0);};});
  await start(page);
  await page.route('https://api.open-meteo.com/**',route=>route.fulfill({json:forecast(21)}));
  await useWeatherNetwork(page);await showToday(page);
  const summary=page.locator('.today-hero-weather-summary');
  await expect(summary).toContainText('21°');
  await expect(summary).not.toContainText('目前位置');
  await expect.poll(()=>page.evaluate(()=>localStorage.getItem('trip_weather_gps_denied'))).toBe('true');
  await page.evaluate(()=>{weatherGpsLastAttempt=0;renderToday();});
  expect(await page.evaluate(()=>qaGeoCalls)).toBe(1);
});

test('模擬時間時不用 GPS',async({page})=>{
  await start(page);
  await page.route('https://api.open-meteo.com/**',route=>route.fulfill({json:forecast(19)}));
  await page.evaluate(()=>{applySimulationValue('2026-10-18T13:30');
    window.qaGeoCalls=0;navigator.geolocation.getCurrentPosition=()=>{qaGeoCalls++;};
    localStorage.setItem('trip_weather_gps',JSON.stringify({lat:25.05,lon:121.5,t:Date.now()}));});
  expect(await page.evaluate(()=>isTimeSimulationActive())).toBe(true);
  await useWeatherNetwork(page);await showToday(page);
  const summary=page.locator('.today-hero-weather-summary');
  await expect(summary).toContainText('19°');await expect(summary).not.toContainText('目前位置');
  expect(await page.evaluate(()=>qaGeoCalls)).toBe(0);
});

test('沒有分頁也沒有定位時，用行程名稱查到的城市並標「推測」',async({page})=>{
  await start(page);
  const geo=[];
  await page.route('https://geocoding-api.open-meteo.com/**',route=>{geo.push(route.request().url());
    return route.fulfill({json:{results:[{name:'仙台',latitude:38.26889,longitude:140.87194,feature_code:'PPLA',population:1096704},
      {name:'仙台',latitude:34.1,longitude:113.5,feature_code:'PPL'}]}});});
  const urls=[];
  await page.route('https://api.open-meteo.com/**',route=>{urls.push(route.request().url());return route.fulfill({json:forecast(3)});});
  await page.evaluate(()=>{navigator.geolocation.getCurrentPosition=(ok,fail)=>fail({code:2});
    localStorage.removeItem('trip_weather_regions');DB.cfg.tripname='Sendaitrip';});
  await useWeatherNetwork(page);await showToday(page);
  const summary=page.locator('.today-hero-weather-summary');
  await expect(summary).toContainText('仙台（推測）');await expect(summary).toContainText('3°');
  expect(geo.length).toBe(2);expect(geo.every(u=>u.includes('name=Sendai&'))).toBe(true);
  expect(urls.some(u=>u.includes('latitude=38.25')&&u.includes('longitude=140.85'))).toBe(true);
  /* 查到後記住,重畫不再查 */
  await showToday(page);await expect(summary).toContainText('仙台（推測）');expect(geo.length).toBe(2);
});

test('行程名稱只查到同名小地方時不亂猜，維持「暫無資料」',async({page})=>{
  await start(page);
  await page.route('https://geocoding-api.open-meteo.com/**',route=>route.fulfill({json:{results:[{name:'岡山',latitude:34.8,longitude:135.6,feature_code:'PPL'}]}}));
  let forecasts=0;await page.route('https://api.open-meteo.com/**',route=>{forecasts++;return route.fulfill({json:forecast(9)});});
  await page.evaluate(()=>{navigator.geolocation.getCurrentPosition=(ok,fail)=>fail({code:2});
    localStorage.removeItem('trip_weather_regions');DB.cfg.tripname='岡山行';});
  await useWeatherNetwork(page);await showToday(page);
  await expect.poll(()=>page.evaluate(()=>localStorage.getItem('trip_weather_name_city'))).toContain('"city":null');
  await expect(page.locator('.today-hero-weather-summary')).toContainText('暫無資料');
  expect(forecasts).toBe(0);
});
