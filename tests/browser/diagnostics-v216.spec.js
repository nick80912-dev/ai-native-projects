/* v216 診斷面板 G1–G4 優化驗證
   - G1: 檢查 App 更新（偵測 waiting 新版／已是最新版）與立即重新同步按鈕（僅進行中旅程顯示）。
   - G2: 補上連線與離線（含 SW 狀態）與身分與空間列。
   - G3: 資料檢查有異常時提供可展開「查看全部問題（N 項）」完整清單。
   - G4: 點背景遮罩關閉、繪本主題邊框適配、清除紀錄提示「紀錄已清除」、頂欄 Logo 桌機 dblclick 開啟。 */
const {test,expect}=require('./support/test');
const {installOfflineAppNetwork,openApp,waitForSyncToSettle,collectPageErrors}=require('./support/qa-fixture');

test('v216 G1-G4: quick update check, runtime rows, expandable findings, backdrop close, dblclick & ehon theme',async({page})=>{
  const errors=collectPageErrors(page);
  await installOfflineAppNetwork(page);
  await openApp(page);
  await waitForSyncToSettle(page);
  await page.evaluate(()=>{
    closeMemberSelector();
    applyTheme('ehon',{persist:false});
    Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>true});
    /* 模擬 SW 已就緒，按檢查更新後發現 waiting 新版 */
    let updated=false;
    const reg={active:{state:'activated'},get waiting(){return updated?{state:'installed'}:null;},installing:null,update(){updated=true;return Promise.resolve();}};
    Object.defineProperty(navigator,'serviceWorker',{configurable:true,value:{getRegistration:()=>Promise.resolve(reg)}});
    window.currentHealthFindings=()=>['第 1 項異常：景點編號缺失','第 2 項異常：住宿日期重疊'];
  });

  /* G4: 頂欄 Logo 雙擊開啟診斷面板 */
  await page.locator('#diagnosticBadge').dblclick();
  const overlay=page.locator('#diagnosticOverlay');
  await expect(overlay).toBeVisible();

  /* G4: 繪本主題粗邊框適配 */
  const borderWidth=await page.locator('.diag-panel').evaluate(el=>getComputedStyle(el).borderTopWidth);
  expect(borderWidth).toBe('3px');

  /* G3: 資料檢查問題可原地展開看全部 2 項 */
  await expect(page.locator('#diagSummary')).toContainText('資料檢查 2 項提醒');
  await page.locator('.diag-findings summary').click();
  await expect(page.locator('.diag-findings ul')).toContainText('第 1 項異常：景點編號缺失');
  await expect(page.locator('.diag-findings ul')).toContainText('第 2 項異常：住宿日期重疊');

  /* G2: 連線與離線（含 SW 已就緒）＋ 身分與空間 */
  await expect(page.locator('#diagTripSection [data-key="network"]')).toContainText('已連線');
  await expect(page.locator('#diagSwStatus')).toHaveText('離線功能已就緒');
  await expect(page.locator('#diagTripSection [data-key="member"]')).toContainText('Bar');

  /* G1: 檢查 App 更新按鈕 → 偵測到 waiting 新版並同步更新 SW 狀態 */
  await page.getByRole('button',{name:'檢查 App 更新'}).click();
  await expect(page.locator('#diagActionStatus')).toContainText('發現新版，關閉重開 App 即可啟用');
  await expect(page.locator('#diagSwStatus')).toContainText('有新版已下載');
  await expect(page.getByRole('button',{name:'立即重新同步'})).toBeVisible();

  /* G4: 點擊背景遮罩關閉 */
  await overlay.click({position:{x:5,y:5}});
  await expect(overlay).toHaveCount(0);
  expect(errors).toEqual([]);
});
