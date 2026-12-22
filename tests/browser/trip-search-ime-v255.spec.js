/* v255(Bar 2026-12-21 iPhone 截圖:行程頁搜尋框用注音打字變成「ㄍㄍㄨ」):
   以前每次 input 都重建整個行程頁連同搜尋框,輸入法的選字被打斷,注音符號直接留在框裡。
   現在選字中不搜尋、選好字才搜;搜尋框正在使用時只換掉下面的結果,搜尋框留在原處。 */
const {test,expect}=require('./support/test');
const {installFixedDate,installOfflineAppNetwork,openApp,waitForSyncToSettle}=require('./support/qa-fixture');
test.use({timezoneId:'Asia/Tokyo',viewport:{width:390,height:844}});

async function setup(page){
  await installOfflineAppNetwork(page);
  await page.addInitScript(()=>{localStorage.setItem('trip_member','Bar');});
  await installFixedDate(page,'2026-10-20T11:30:00+09:00');
  await openApp(page);await waitForSyncToSettle(page);
  await page.evaluate(()=>{try{closeMemberSelector();}catch(e){}switchView('trip');});
  const title=await page.evaluate(()=>{for(const d of DB.trip.days)for(const it of d.items){const t=tripItemPresentation(it,resolveRef(it)).title;if(/[\u4e00-\u9fff]/.test(t||''))return t;}return '';});
  expect(title).not.toBe('');
  return title;
}
const marker=page=>page.evaluate(()=>{window.__searchInput=document.getElementById('tripSearchInput');});
const sameInput=page=>page.evaluate(()=>{const i=document.getElementById('tripSearchInput');return i===window.__searchInput&&document.activeElement===i;});

test('注音選字中不搜尋、不重建搜尋框，選好字才出現結果',async({page})=>{
  const title=await setup(page);
  const ch=title.match(/[\u4e00-\u9fff]/)[0];
  await page.focus('#tripSearchInput');await marker(page);
  const cdp=await page.context().newCDPSession(page);
  for(const t of ['ㄍ','ㄍㄨ','ㄍㄨㄛ','ㄍㄨㄛˊ']){
    await cdp.send('Input.imeSetComposition',{text:t,selectionStart:t.length,selectionEnd:t.length});
    await page.waitForTimeout(60);
    expect(await sameInput(page)).toBe(true);
    await expect(page.locator('#view-trip .empty-state')).toHaveCount(0);
    await expect(page.locator('.trip-search-hits')).toHaveCount(0);
  }
  await cdp.send('Input.insertText',{text:ch});
  await expect(page.locator('#tripSearchInput')).toHaveValue(ch);
  expect(await sameInput(page)).toBe(true);
  await expect(page.locator('.trip-search-hit').first()).toBeVisible();
  await expect(page.locator('#tripSearchClear')).toBeVisible();
});

test('一般打字仍然邊打邊搜，搜尋框不被換掉；× 與「清除搜尋」都會清空',async({page})=>{
  const title=await setup(page);
  await page.focus('#tripSearchInput');await marker(page);
  await page.keyboard.type('zzq');
  await expect(page.locator('#view-trip .empty-state')).toContainText('找不到符合「zzq」');
  expect(await sameInput(page)).toBe(true);
  await page.locator('.trip-search-empty-action button').click();
  await expect(page.locator('#tripSearchInput')).toHaveValue('');
  await expect(page.locator('#view-trip .tl')).toBeVisible();

  await page.focus('#tripSearchInput');await marker(page);
  await page.keyboard.type(title.slice(0,2));
  await expect(page.locator('.trip-search-hit').first()).toBeVisible();
  expect(await sameInput(page)).toBe(true);
  await page.locator('#tripSearchClear').click();
  await expect(page.locator('#tripSearchInput')).toHaveValue('');
  await expect(page.locator('.trip-search-hits')).toHaveCount(0);
  await expect(page.locator('#tripSearchClear')).toBeHidden();
});

test('點搜尋結果會跳到那一天並清掉搜尋字',async({page})=>{
  const title=await setup(page);
  const day=await page.evaluate(t=>DB.trip.days.findIndex(d=>d.items.some(it=>tripItemPresentation(it,resolveRef(it)).title===t)),title);
  await page.focus('#tripSearchInput');
  await page.keyboard.type(title);
  await page.locator('.trip-search-hit').first().click();
  await expect(page.locator('#tripSearchInput')).toHaveValue('');
  expect(await page.evaluate(()=>curDay)).toBe(day);
  await expect(page.locator('#view-trip .tl')).toBeVisible();
});

/* v255(Bar 2026-12-22 看過對照圖核准「Add to v255」):搜尋也比對卡片上的標籤與大類 */
const tagCounts=page=>page.evaluate(()=>{const c={};DB.trip.days.forEach(d=>d.items.forEach(it=>{const t=tripItemTag(it,resolveRef(it));if(t){c[t.cls]=(c[t.cls]||0)+1;const n=t.label.replace(/^\S+\s/,'');c['label:'+n]=(c['label:'+n]||0)+1;}}));return c;});

test('搜「景點」「美食」找得到同一大類，搜「拉麵」只找標成拉麵的店',async({page})=>{
  await setup(page);
  const c=await tagCounts(page);
  expect(c.play).toBeGreaterThan(0);expect(c.food).toBeGreaterThan(0);expect(c['label:拉麵']).toBeGreaterThan(0);
  for(const [q,min] of [['景點',c.play],['美食',c.food],['拉麵',c['label:拉麵']]]){
    await page.evaluate(q=>setTripSearchQuery(q),q);
    const n=await page.locator('.trip-search-hit').count();
    expect(n).toBeGreaterThanOrEqual(min);
    await expect(page.locator('.trip-search-count')).toHaveText('找到 '+n+' 站');
  }
  /* 「拉麵」的每一筆不是標籤是拉麵，就是站名或備註裡有拉麵 */
  await page.evaluate(()=>setTripSearchQuery('拉麵'));
  const rows=await page.locator('.trip-search-hit').evaluateAll(els=>els.map(e=>e.textContent));
  for(const r of rows)expect(r).toContain('拉麵');
});

test('每筆結果顯示和行程卡片一樣的標籤，沒有備註時時間後面不多一個「·」',async({page})=>{
  await setup(page);
  await page.evaluate(()=>setTripSearchQuery('景點'));
  const first=page.locator('.trip-search-hit').first();
  await expect(first.locator('.tag.play')).toContainText('景點');
  const smalls=await page.locator('.trip-search-hit small').allTextContents();
  for(const t of smalls)expect(t.trim()).not.toMatch(/·$/);
  /* 站名搜尋照舊 */
  const title=await page.evaluate(()=>{const it=DB.trip.days[0].items.find(x=>tripItemPresentation(x,resolveRef(x)).title);return tripItemPresentation(it,resolveRef(it)).title;});
  await page.evaluate(q=>setTripSearchQuery(q),title);
  await expect(page.locator('.trip-search-hit').first()).toContainText(title);
});
