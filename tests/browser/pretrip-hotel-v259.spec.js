/* v259 出發前首頁「行程重點」的飯店名稱(Bar 2026-12-23 截圖回報字被剪掉,選 B:移到站名下面自己一行) */
const {test,expect}=require('./support/test');
const {installFixedDate,installOfflineAppNetwork,openApp,waitForSyncToSettle}=require('./support/qa-fixture');
test.use({timezoneId:'Asia/Tokyo'});
const LONG='仙台西口大和ROYNET飯店 PREMIER 東館別邸 AVeryLongUnbrokenHotelNameThatNeverStopsAtAll';

async function boot(page,width){
  await page.setViewportSize({width,height:852});
  await installOfflineAppNetwork(page);await installFixedDate(page,'2026-10-10T10:00:00+09:00');await openApp(page);await waitForSyncToSettle(page);
}

for(const width of [320,393])test(`the full hotel name shows on its own line under the stops at ${width}px`,async({page})=>{
  await boot(page,width);
  await expect(page.locator('.today-pretrip-hotel').first()).toHaveText('🏨 Guest House Life Field 生命領域公寓');
  await page.evaluate(name=>{const real=preTripDayHotelName;preTripDayHotelName=(day,index,total)=>index===1?name:real(day,index,total);renderToday();},LONG);
  const days=await page.evaluate(()=>[...document.querySelectorAll('.today-pretrip-day')].map(card=>{
    const hotel=card.querySelector('.today-pretrip-hotel');if(!hotel)return null;
    const range=document.createRange();range.selectNodeContents(hotel);
    const text=range.getBoundingClientRect(),box=card.getBoundingClientRect(),stops=card.querySelector('.h-name').getBoundingClientRect();
    return {text:hotel.textContent,cut:hotel.scrollWidth>hotel.clientWidth,inside:text.left>=box.left&&text.right<=box.right&&text.bottom<=box.bottom,below:text.top>=stops.bottom};
  }));
  expect(days).toHaveLength(6);
  expect(days[1].text).toBe('🏨 '+LONG);
  for(const day of days.slice(0,5))expect(day).toMatchObject({cut:false,inside:true,below:true});
  expect(days[5]).toBeNull();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('the hotel line is readable in every theme',async({page})=>{
  await boot(page,393);
  const ratios=await page.evaluate(()=>Object.keys(THEME_REGISTRY).map(theme=>{
    applyTheme(theme,{persist:false});
    const rgb=text=>{const c=document.createElement('canvas').getContext('2d');c.fillStyle=text;c.fillRect(0,0,1,1);return [...c.getImageData(0,0,1,1).data];};
    const lum=c=>{const v=c.slice(0,3).map(x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4);});return .2126*v[0]+.7152*v[1]+.0722*v[2];};
    const el=document.querySelector('.today-pretrip-hotel');let node=el,bg;
    do{bg=rgb(getComputedStyle(node).backgroundColor);node=node.parentElement;}while(node&&bg[3]<250);
    const a=lum(rgb(getComputedStyle(el).color)),b=lum(bg);return [theme,(Math.max(a,b)+.05)/(Math.min(a,b)+.05)];
  }));
  expect(ratios).toHaveLength(7);
  for(const [theme,ratio] of ratios)expect(ratio,theme).toBeGreaterThanOrEqual(4.5);
});
