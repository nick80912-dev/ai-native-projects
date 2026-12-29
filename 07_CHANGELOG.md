# 07 版本紀錄

## 2026-12-29 — v264 行前準備更完整

- **來源**：Bar 2026-12-29 問「Are there any other area on the home page or 行前準備 page that need to be fixed or improvement?」。提出八項並做對照圖，Bar 選第 1–6 項，「items 7 and 8 don't need to do」（航班卡寬度、首頁標題維持原樣）。
- **內建提醒不再消失**：以前試算表只要有一項，護照效期、Visit Japan Web、eSIM、現金與信用卡、行動電源五項就全部不見（仙台試算表兩列即是如此）。改成固定列在「出國提醒」；之前的勾選紀錄沿用。
- **顯示說明**：試算表「說明」欄原本只有舊的清單視窗會顯示，而首頁已經沒有入口。
- **打到一半的字不再被清掉**：首頁重畫時保留新增欄的字、分類與游標；注音選字中先不重畫（同 v255）。
- **× 可以復原**：自己新增的與內建提醒按 × 直接移除，6 秒內可「復原」。內建提醒的移除只記在這支手機（`trip_prep_state.hidden`）。
- **已過期**：超過期限且未完成的加紅框標籤。只寫月/日時，取出發日當天或之前最近的那一天（2028/1/1 出發，12/20 是 2027 年）。
- **已完成收成一列**「已完成 N 項」，點開可以取消勾選。
- **測試**：新增 `prep-reminders-v264`；`prep-checklist-v184`、`flight-pack-v188` 配合內建提醒更新數字。
- **整理**：刪除 `shell/v261`，保留 `shell/v262–v264`；發布說明保留 v260–v264。

## 2026-12-28 — v263 發布紀錄

- PR [#329](https://github.com/nick80912-dev/ai-native-projects/pull/329) 併入 `dev`（`cefc4d5`），發布 PR [#330](https://github.com/nick80912-dev/ai-native-projects/pull/330) 併入 `main`（`89b542c`）；線上 SW v263、檔案與 main 一致、v260 已 404、更新說明「採買表單不再跳回頂端」；`production-v263` → `89b542c`。
- 兩個 PR 合併前 CI 全部通過（含完整瀏覽器測試）。

## 2026-12-28 — v263 採買表單不再跳回頂端

- **來源**：Bar 2026-12-28 傳 iPhone 截圖：「該頁面如果畫面往下拖曳, bottom bar 下面會怪怪的」「點選代購人時會面會 refresh 一次導致頁面要重滑一次」。
- **點選後停在原位置**：點對象、分類、新增對象、選行程站點、加照片都會重畫整張表單，捲動位置因此歸零。改成同一次填寫（同一個 `sessionId`）重畫後放回原位置；「儲存並新增」換成新的一筆，仍回到最上面。
- **按鈕列貼齊底部**：採買表單的視窗自己有下方留白（18px 加 iPhone 底部安全區），按鈕列停在留白上方，底下露出「選擇照片」等內容。改成留白放進按鈕列裡。
- **測試**：新增 `shopping-form-v263`（用 iPhone 的底部安全區模擬，兩項在 v262 都會失敗）。
- **整理**：刪除 `shell/v260`，保留 `shell/v261–v263`；發布說明保留 v259–v263。

## 2026-12-28 — v262 發布紀錄

- PR [#327](https://github.com/nick80912-dev/ai-native-projects/pull/327) 併入 `dev`（`be21494`），發布 PR [#328](https://github.com/nick80912-dev/ai-native-projects/pull/328) 併入 `main`（`01f08dc`）；線上 SW v262、六個檔案與 main 一致、v259 已 404、更新說明「按鈕不再遮住內容、夜航更清楚」；`production-v262` → `01f08dc`。
- #327 第一次 CI 有 2 項失敗，是新測試沒等平滑捲動停穩就量測，已修正測試；App 程式沒有改動。合併前兩個 PR 的 CI 全部通過。

## 2026-12-28 — v262 按鈕不再遮住內容、夜航更清楚

- **來源**：Bar 2026-12-27 問圖示、底部與按鈕是否都正常，再問「Do other page and windows have the same issues?」。檢查五十多個畫面與視窗（象牙靛、夜航深色、繪本）後做兩批對照圖，Bar 核准「Build v262」。
- **分帳：浮動按鈕不蓋住內容**：捲到最下面時「＋」蓋住最後一筆的「⋯」；清單較長時「↑」也會。首頁底部多留 48px，「↑」改排在「＋」左邊；完整紀錄頁（沒有「＋」）的「↑」回到和其他頁相同位置；多選時排在工具列上方。
- **夜航深色：亮色底改深色字**（原本白字對比 2.0–2.4）：採買清單件數、篩選數字、「按日期／按類別」、「立即重新同步」、選擇身分、旅程清除後首頁的主要按鈕、多品項的代購／分攤勾勾、渡輪時刻按鈕、主題預覽。「僅團體帳」標籤改深底亮字。
- **夜航深色：關閉的開關**：圓鈕與底色原本只差 1.12，改成淺色圓鈕加外框。開啟時不變。
- **夜航深色：可退稅／退稅編輯小視窗**：原本仍是米白底（用到沒定義的 `--surface`），改成和其他視窗一樣的深色。
- **彩色 emoji 改線條圖示**：購物搜尋框 🔍、採買照片 🔍、餐廳 ⭐ 評分、出發前「行程重點」的 🏨。天氣圖示維持原樣。
- **測試**：新增 `icons-night-v262`；`ui-polish`、`pretrip-hotel-v259` 配合新位置與圖示更新。
- **整理**：刪除 `shell/v259`，保留 `shell/v260–v262`；發布說明保留 v258–v262。

## 2026-12-27 — v261 發布紀錄

- PR [#325](https://github.com/nick80912-dev/ai-native-projects/pull/325) 併入 `dev`（`b47dbb9`），發布 PR [#326](https://github.com/nick80912-dev/ai-native-projects/pull/326) 併入 `main`（`9eb3c6a`）；線上 SW v261、`shell/v261/index.html` 與 main 一致、v258 已 404、更新說明「今天頁更好找下一站」；`production-v261` → `9eb3c6a`。
- 兩個 PR 合併前 CI 全部通過（含完整瀏覽器測試）；Bar 2026-12-28 在 iPhone 確認今天、分帳、購物三項都正常。

## 2026-12-26 — v261 今天頁更好找下一站

- **來源**：Bar 2026-12-26 問「Another thoughts about other pages?」。看過今天、行程、購物、分帳四頁後提出三項；第一輪對照圖 Bar 圈出「下一站」那列太大，並選購物備註 B；修改後核准。
- **今天：已過的站收成一列**「已過 N 站 7:00–11:50」，點了展開。岡山第 3 天 12:30 有十站已過，原本要往下捲才看得到「進行中」與「下一站」。只有一站已過時不收；展開狀態只記在這次開啟期間。收合的列仍在 DOM，拖拉調整順序才拿得到完整站序，但不當放置目標。
- **今天：「下一站」和其他站一樣高**（104 → 66px）：交通時間接在說明後面（最多兩行），地圖改成和行程頁一樣的圓形按鈕。
- **今天：站名太長時不再擠壓日期**：上方卡片「第 3 天 10/20」原本會變成直排，改成縮短右邊的標籤。
- **分帳：旅程結束後**大卡由「今天花費 ¥0」改成「整趟花費」（團體：團體累計），下方卡片改為「花費分布」，不重複總數。有預算時保留百分比，並拿掉結束後仍出現的「N 天，每天約」。旅程中不變。
- **分帳：說明圖示**「ⓘ」改成「!」，和設定頁一致。
- **購物：商場備註**收合時露出完整三行（v199 起只有一行，而且正在淡出，看不清楚）；估計四行以內直接全部顯示。
- **測試**：新增 `today-split-shop-v261`；`today-list-v192`、`ux-v213` 改成先展開或只點看得到的列。
- **整理**：刪除 `shell/v258`，保留 `shell/v259–v261`；發布說明保留 v257–v261。

## 2026-12-26 — v260 發布紀錄

- PR [#323](https://github.com/nick80912-dev/ai-native-projects/pull/323) 併入 `dev`（`7375529`），發布 PR [#324](https://github.com/nick80912-dev/ai-native-projects/pull/324) 併入 `main`（`58787e6`）；線上 SW v260、`shell/v260/index.html` 與 main 一致、v257 已 404、更新說明「設定頁整理：旅程集中、沒儲存會提醒」；`production-v260` → `58787e6`。
- 本機完整測試 580/580；兩個 PR 合併前 CI 全部通過。

## 2026-12-26 — v260 設定頁整理：旅程集中、沒儲存會提醒

- **來源**：Bar 2026-12-26 問「Do you have any thoughts on setting page?」。提出四項，做對照圖時又發現夜航深色的紅字太暗，看過五項對照圖後核准「Build v260」。
- **帳務沒儲存就離開**：按返回或 × 時，先列出改了什麼（例如「匯率 0.21 → 0.33」），再選「不儲存」或「儲存並返回」；點視窗外面繼續編輯。離線、格式不對或雲端沒收到時留在原頁，輸入都還在。比對的是頁面打開時的值，別台手機剛同步進來的新值不會被當成這台改的。
- **分開儲存不再互相清掉**：儲存預算會重畫頁面，原本把還沒存的匯率清掉；儲存共用設定會跳回設定主頁，原本把還沒存的預算清掉。現在都會保留。
- **旅程集中**：設定主頁新增「旅程」群組：目前旅程（新頁，放更新試算表設定、重置紀錄、清除並打包旅程）、邀請旅伴、過往旅程。「資料與版本」只剩匯出、備份與版本。首頁的「清除並打包旅程」與邀請連結的「前往清除並打包」都改到新頁；Google 登入元件改由新頁預先載入，「保存到過往旅程」才能在點擊當下開登入視窗。
- **疑難排解**：有狀況時最上面多一塊「需要處理」，寫出問題並附按鈕（重新同步、重新送出、查看）。
- **小修飾**：設定裡的說明圖示統一用「!」；過往旅程的「連接 Google Drive」不再貼著上面的字。
- **夜航深色**：紅框按鈕（重置紀錄、清除並打包旅程）文字對比原本只有 1.76，改用同主題既有的淺紅字。
- **測試**：新增 `settings-v260`；`trip-lifecycle` 等測試改到新頁。
- **整理**：刪除 `shell/v257`，保留 `shell/v258–v260`；發布說明保留 v256–v260。

## 2026-12-23 — v259 發布紀錄

- PR [#321](https://github.com/nick80912-dev/ai-native-projects/pull/321) 併入 `dev`（`fb77bd1`），發布 PR [#322](https://github.com/nick80912-dev/ai-native-projects/pull/322) 併入 `main`（`ce7d3ad`）；線上 SW v259、`shell/v259/index.html` 與 main 一致、v256 已 404、更新說明「行程重點顯示完整飯店名稱」；`production-v259` → `ce7d3ad`。
- 本機完整測試 570/570；兩個 PR 合併前 CI 全部通過。

## 2026-12-23 — v259 行程重點顯示完整飯店名稱

- **來源**：Bar 2026-12-23 傳 iPhone 截圖，圈出出發前首頁「行程重點」右上角的飯店標籤：「圈起來的地方字被剪掉」。看過 A（留在右上角、放不下顯示「…」）與 B（移到站名下面）的對照圖後選 B。
- **原因**：`.today-pretrip-hotel` 限寬 58%，而且是 `inline-flex`，`text-overflow:ellipsis` 對它裡面的文字不起作用，超出的字直接被切掉。
- **修正**：飯店名稱移到站名下面自己一行（12px 灰字，沒有底色），名稱太長會換行；拿掉只剩一個元素的 `.today-pretrip-day-head` 與繪本主題對這個標籤的外框規則。每張卡片多約 19px。
- **測試**：新增 `pretrip-hotel-v259`（320／393px 都完整顯示、位置在站名下面、沒有住宿的那天不顯示、七個主題對比 ≥4.5）；換回 v258 的頁面時失敗。另外用測試行程掃過今天（出發前）、行程、購物、分帳四個主畫面，沒有其他文字被直接切掉。
- **整理**：刪除 `shell/v256`，保留 `shell/v257–v259`；發布說明保留 v255–v259。

## 2026-12-23 — v258 發布紀錄

- PR [#319](https://github.com/nick80912-dev/ai-native-projects/pull/319) 併入 `dev`（`730d168`），發布 PR [#320](https://github.com/nick80912-dev/ai-native-projects/pull/320) 併入 `main`（`f36e385`）；線上 SW v258、`shell/v258/index.html` 與 main 一致、v255 已 404、更新說明「修正過往旅程無法登入 Google」；`production-v258` → `f36e385`。
- 本機完整測試 567 項：566 項通過，1 項是新測試本身的時序問題，修正後在負載下連跑 96 次全過；兩個 PR 合併前 CI 全部通過。

## 2026-12-23 — v258 修正過往旅程無法登入 Google

- **來源**：Bar 2026-12-23 傳 iPhone 截圖：過往旅程顯示「Google 登入已取消，可以重新登入」，按「重新登入並重試」沒有反應。
- **原因**（v257 造成）：`openPastTrips` 改成先查手機副本（IndexedDB）再開登入視窗。iPhone 只允許在點擊當下同步開視窗，晚了就擋掉（`popup_failed_to_open`），而且被歸類成「已取消」。只在 Google 登入元件已載入時發生；重新開啟 App 後第一次進過往旅程會先顯示按鈕，不受影響。Chromium 在點擊後幾秒內都允許開視窗，所以 v257 的測試沒抓到。
- **修正**：
  - 「重新登入並重試」改走 `connectPastTrips`，在點擊當下直接開登入視窗，中間不查任何資料。
  - 進過往旅程時不再自動跳登入，一律先顯示「連接 Google Drive」按鈕（手機有副本時直接列副本，和 v257 相同；仍在登入中則直接讀清單）。
  - 視窗被擋時改寫「Google 登入視窗沒有打開，請再按一次」。
- **測試**：新增 `past-trips-login-v258`（3 項），假造的登入元件照 iPhone 規則，不在點擊當下呼叫就回 `popup_failed_to_open`；v257 的頁面 3 項全部失敗。`past-trips`、`past-trips-v196`、`past-trips-offline-v257` 的進入步驟加上按「連接 Google Drive」。
- **整理**：刪除 `shell/v255`，保留 `shell/v256–v258`；發布說明保留 v254–v258。

## 2026-12-23 — v257 發布紀錄

- PR [#317](https://github.com/nick80912-dev/ai-native-projects/pull/317) 併入 `dev`（`9d16b33`），發布 PR [#318](https://github.com/nick80912-dev/ai-native-projects/pull/318) 併入 `main`（`8757404`）；線上 SW v257、`shell/v257/index.html`／`past-trip-store.js`／`privacy.html` 與 main 一致、v254 已 404、更新說明「過往旅程離線也能看」；`production-v257` → `8757404`。
- 本機完整測試 564/564；兩個 PR 的 CI 全部通過。

## 2026-12-23 — v257 過往旅程離線也能看

- **來源**：Bar 2026-12-22 提出 S2「過往旅程搜尋與離線快取」並問我的看法。我建議離線快取先做、跨旅程搜尋等仙台封存後再做；Bar 看過改前／改後對照圖後核准「Build v257」。以前離線時過往旅程完全看不到，有網路也要先登入 Google 並重新下載。
- **存在手機**：新模組 `past-trip-store.js`，獨立的 IndexedDB `trip-past-trips`。登入後打開一趟，封存與回顧筆記就存一份；再打開同一趟會更新。不自動下載全部。讀出時一律重驗封存檢查碼。
- **清單**：離線或還沒登入時直接列出手機裡的旅程；有網路時下面有「連接 Google Drive 看全部旅程」。已存的標「已存在這支手機」。
- **只能看的情況**：離線、沒登入、Drive 讀取失敗、封存已從 Drive 刪掉時，筆記不能新增或修改，並寫出原因。
- **Drive 讀不到時**（清單、封存或筆記）退回手機副本，錯誤原因留在畫面上。
- **移除**：總覽最下面「從這支手機移除」，會先確認。封存已經不在 Drive 的那一趟，文字改寫「移除後就看不到了」。
- **帳號**：用另一個 Google 帳號登入時，前一個帳號的副本會清掉並顯示提示。
- **不受影響**：清除或重置目前旅程、個人備份都不動這份資料；手機存不進去時照常線上看。
- **隱私**：封存含個人帳，能使用已解鎖手機的人不用登入就看得到；`privacy.html` 已補上說明與移除方法（更新日期 2026-12-23）。
- **測試**：新增 `tests/past-trip-store.test.js` 與瀏覽器測試 `past-trips-offline-v257`（9 項：重新開啟 App 後離線、沒登入、寫筆記後更新副本、移除、換帳號、Drive 失敗與封存已刪、副本被改過、存不進去、七個主題對比與 320px）。
- **文件**：`03_DATABASE.md`、`08_AI_HANDOVER.md`、`10_FOLDER_STRUCTURE.md`、ADR 0020 增補。
- **整理**：刪除 `shell/v254`，保留 `shell/v255–v257`；發布說明保留 v253–v257。

## 2026-12-23 — v256 發布紀錄

- PR [#315](https://github.com/nick80912-dev/ai-native-projects/pull/315) 併入 `dev`（`299fd14`），發布 PR [#316](https://github.com/nick80912-dev/ai-native-projects/pull/316) 併入 `main`（`a4f6636`）；線上 SW v256、`shell/v256/index.html` 與 main 一致、v253 已 404、更新說明「天氣自動判斷地區」；`production-v256` → `a4f6636`。
- 本機完整測試 555/555；兩個 PR 的 CI 全部通過。

## 2026-12-22 — v256 天氣自動判斷地區

- **來源**：Bar 2026-12-22 問「天氣卡可以透過行程名稱判斷嗎？或 GPS」。我試過 Open-Meteo 地名查詢：漢字常查不到（京都、札幌在日文查詢下沒有結果），日文查「岡山」第一筆是大阪府的小地名；所以提議三段依序判斷，Bar 看過改前／改後對照圖後核准「Build v256」。
- **依序判斷**（`weatherCityForHome`，取代首頁天氣原本直接呼叫的 `inferWeatherCityForDay`）：
  1. **GPS**：旅程啟用、沒有模擬時間、手機有定位功能時才用。低精度、10 分鐘內的舊位置可用；位置四捨五入到 0.05 度（約 5 公里）才存（`trip_weather_gps`）與拿去查天氣，15 分鐘後過期。卡片顯示「📍 目前位置」。拒絕定位（code 1）記 `trip_weather_gps_denied`，本趟不再自動詢問；按卡片上的「更新於…↻」會再試。其他錯誤 5 分鐘內不重試。
  2. **天氣地區分頁**：原本的關鍵字比對，不變。
  3. **行程名稱**：TripConfig 的 Trip Name 去掉年份、「N天N夜」、「之旅／自由行／行／trip」等字後取第一段（例：「Sendaitrip」→「Sendai」、「仙台六天五夜」→「仙台」），用 Open-Meteo 地名查詢日文、中文各一次，漢字名稱再加「市」各一次；只收人口 ≥1000 或首都／縣市層級的結果，取人口最多的一筆。卡片顯示「仙台（推測）」。結果存 `trip_weather_name_city`（查不到記 `null`，換名稱才重查；網路失敗不存）。
- 拿到位置或查到城市後重畫天氣卡（`repaintVisibleHomeWeather`）。
- **測試**：新增 `tests/weather-auto-region.test.js`（名稱整理、只收真的城市、GPS 優先與過期、拒絕後不再問但手動會再試、模擬時間不用 GPS、行程名稱查詢與快取、網路失敗不快取、分頁有符合時不查名稱）；`weather-freshness.test.js` 的 harness 補上新函式。新增瀏覽器測試 `weather-auto-region-v256`。
- **文件**：`03_DATABASE.md` 補三個新的 `trip_` key。
- **整理**：刪除 `shell/v253`，保留 `shell/v254–v256`；發布說明保留 v252–v256。

## 2026-12-22 — v255 發布紀錄

- PR [#313](https://github.com/nick80912-dev/ai-native-projects/pull/313) 併入 `dev`（`7123c0d`），發布 PR [#314](https://github.com/nick80912-dev/ai-native-projects/pull/314) 併入 `main`（`1c84116`）；線上 SW v255、`shell/v255/index.html` 與 main 一致、v252 已 404、更新說明「行程搜尋：注音與標籤」；`production-v255` → `1c84116`。
- 本機完整測試 550/550；兩個 PR 的 CI 全部通過。Bar 在 iPhone 確認注音搜尋與搜「美食」都正常。

## 2026-12-22 — v255 行程搜尋：注音與標籤

- **來源**：Bar 2026-12-21 傳 iPhone 截圖（仙台行第 2 天），行程頁搜尋框打注音變成「ㄍㄍㄨ」，顯示「找不到符合「ㄍㄍㄨ」的行程站點」。
- **原因**：搜尋框每次 `input` 都呼叫 `renderTrip()`，用 `innerHTML` 重建整個行程頁，連搜尋框也換成新的。輸入法正在選字時框被換掉，選字中斷，注音符號直接留成文字。Chromium 重現：用注音打「國」得到「ㄍㄍㄨㄍㄨㄛㄍㄨㄛˊ國」。購物與記帳的搜尋只更新結果、不換搜尋框，沒有這個問題。
- **修正**：
  - 選字中（`isComposing`）不搜尋，選好字（`compositionend`）才搜。`compositionstart`／`compositionend` 沒有 HTML 屬性可用，掛在 `document` 上用 `addEventListener`。
  - 新增 `applyTripViewHtml`：搜尋框正在使用時，只換掉搜尋列以外的內容，並更新站數、清除鈕與搜尋框文字；搜尋框沒在使用時照舊整頁重繪。
  - 值沒有變就不重繪。
- **測試**：新增 `trip-search-ime-v255`（3 項）：注音選字中搜尋框不被換掉、不顯示「找不到」，選好字才出現結果；一般打字邊打邊搜、× 與「清除搜尋」都會清空；點結果跳到那一天並清掉搜尋字。**負向檢查**：換回 v254 的頁面時前兩項失敗。
- **標籤搜尋**（Bar 2026-12-22 問「Can I search for tags using the search box?」，看過改前／改後對照圖後核准「Add to v255」）：
  - 以前只比對站名、備註、時間；測試資料裡 29 個「景點」，搜「景點」卻是 0 筆。
  - 現在也比對卡片上的標籤（`tripItemTag`，行程卡片與搜尋共用，原本卡片裡的備援判斷搬進來）：打「拉麵」找出標成拉麵的店；打大類名稱「美食／吃／餐廳」「景點」「購物」「住宿／飯店」「移動／交通」一次找出同一類（`TRIP_TAG_SEARCH_GROUPS`；只打一個字時要完全相同，例如「吃」，避免「食」「點」這種單字比對到太多）。
  - 每筆結果下方顯示和卡片一樣的標籤；結果上方加「找到 N 站」。
  - 沒有備註的站，時間後面不再多一個「·」。
  - 七個主題的標籤與筆數對比都 ≥4.5（最低 4.63）。
  - 測試：`trip-search-ime-v255` 加 2 項（大類與單一標籤的筆數、結果顯示標籤、不多「·」、站名搜尋照舊）；換回只有注音修正的 v255 時這 2 項失敗。
- **整理**：刪除 `shell/v252`，保留 `shell/v253–v255`；發布說明保留 v251–v255。

## 2026-12-21 — v254 發布紀錄

- PR [#311](https://github.com/nick80912-dev/ai-native-projects/pull/311) 併入 `dev`（`4c95041`），發布 PR [#312](https://github.com/nick80912-dev/ai-native-projects/pull/312) 併入 `main`（`ac7ca47`）；線上 SW v254、`shell/v254/index.html` 與 main 一致、v251 已 404、更新說明「按鈕與視窗統一」；`production-v254` → `ac7ca47`。
- 本機完整測試 545/545；兩個 PR 的 CI 全部通過。

## 2026-12-21 — v254 按鈕與視窗統一

- **來源**：Bar 2026-12-21 問「Have any ideas for buttons and windows?」。我把 19 個視窗截圖比對後提出 4 項；Bar 看過改前／改後對照圖後核准（「1-4 都做 Mockup」「Confirm」）。按鈕小於 44px 的地方依 2026-11-09 的裁定不列入。
- **新增採買項目**：改成和新增消費同一種視窗。
  - 最高只到標題列下方（`max-height` 和 `.ledger-sheet` 一樣扣掉 56px），原本蓋滿整個畫面。
  - 拿掉中間那層白色卡片（`.shopping-form` 在視窗裡改透明、無內距）。
  - 拿掉「取消」，用右上角 × 關閉（兩者本來就是同一個 `cancelShoppingForm`）；「儲存」整排，「儲存並新增」在它下面。
  - 只動主表單（新 class `shopping-form-main-actions`）；共用 `.shopping-form-actions` 的確認視窗（修正已買數量、拆成兩筆、改回未記帳）不變。
- **結清確認的「取消」**：改成沒有外框的灰字（`--ink-soft`，新 class `dialog-text-cancel`），不會和「不用付了」看起來一樣。七個主題對比都 ≥4.5。
- **資料與版本的備份／還原**：
  - 只留「下載備份 (.json)」和「還原…」兩顆按鈕；「複製備份 JSON」改成下方的小連結。
  - 按「還原…」跳出小視窗「從哪裡還原？」，選「選擇備份檔」或「貼上備份文字」，並再提醒一次還原會覆蓋這支手機的資料。
  - 「選擇備份檔」在同一次點擊裡觸發檔案選擇，iPhone 才會打開檔案視窗。
  - 小視窗打開時焦點放在視窗本身（不放在按鈕上，避免 iPhone 畫出焦點框）；Esc 只關掉小視窗，設定頁留著；點遮罩也會關閉。
- **樣式統一**：選成員按鈕、診斷面板「檢查 App 更新／立即重新同步／複製除錯報告」圓角 10→14；採買「幫誰買」的「新增」虛線框改實線、圓角 14。繪本本來就是 14，不受影響。
- **測試**：
  - 新增 `buttons-windows-v254`（11 項）：採買視窗位置、透明、按鈕整排與編輯時只有「儲存」；七個主題的結清「取消」；還原流程（Esc、遮罩、檔案、貼上、焦點）；圓角與實線框。
  - **負向檢查**：換回 v253 的頁面時 11 項全部失敗。
  - 更新 `settings-health-page`、`ui-polish`、`restore-and-settings-v161`（改走「還原…」→「貼上備份文字」）與單元測試 `shopping-list`、`app-version-fallback`、`settings-backup-ux`。
- **整理**：刪除 `shell/v251`，保留 `shell/v252–v254`；發布說明保留 v250–v254。

## 2026-12-20 — v253 發布紀錄

- PR [#309](https://github.com/nick80912-dev/ai-native-projects/pull/309) 併入 `dev`（`e0d24d4`），發布 PR [#310](https://github.com/nick80912-dev/ai-native-projects/pull/310) 併入 `main`（`6d3358d`）；線上 SW v253、`shell/v253/index.html` 與 main 一致、v250 已 404、更新說明「時間模擬與夜航跳過鈕」；`production-v253` → `6d3358d`。
- 本機完整測試 534/534；兩個 PR 的 CI 全部通過。

## 2026-12-20 — v253 時間模擬與夜航跳過鈕

- **來源**：Bar 2026-12-20 問「還有其它建議的修正嗎？」，看過建議 1–4 與對照圖後核准（「1-4 一起」「Okay」）。
- **時間模擬切到模擬的那一天**：`applySimulationValue` 設好模擬後，若模擬日落在旅程內，`curDay` 改成那一天。原本行程頁停在之前選的那天，要再按「回到現在」。`endTimeSimulation` 也同樣切回真實的今天。
- **「測試工具」不再畫出焦點框**：原本展開／收合時用 `outerHTML` 重建整區，再對新按鈕呼叫 `focus()`。iPhone Safari 把程式移焦點當成鍵盤操作，畫出藍色 `:focus-visible` 大框（Bar 的截圖）。現在按鈕節點留在原處，只換它下面的內容，不再呼叫 `focus()`。用鍵盤操作時焦點本來就在按鈕上，框照常顯示。
- **夜航圖卡「跳過」**：原本固定 `#f7f3ea` 米白底，是夜航裡唯一的淺色按鈕，改成 `--raised-bg` 底、`--ink` 字、`--raised-line` 框。
- **七主題對比檢查擴大**（`theme-matrix-v251`）：
  - 新增「記帳類別」「診斷測試工具」兩個畫面。
  - 新增一項檢查：行程頁往下捲後，上方的標題列與日期列背景不能透明。
  - 把 v252 修掉的夜航日期列（`--chrome`）與「套用」按鈕放回去時，這支測試會失敗。夜航失敗兩項：日期列透明；「套用」1.35:1。
  - 新增的畫面在七個主題都沒有發現新問題。
  - 焙茶暖主色微調後，行前主卡按鈕由 3.72 升到 3.94、「重試」由 3.86 升到 4.11，仍記在 `KNOWN`。
- **測試**：新增 `simulation-skip-v253`（3 項：模擬切換天數與結束時切回、測試工具按鈕節點與焦點、夜航跳過鈕）。換回 v252 的頁面時 3 項都會失敗。
- **整理**：刪除 `shell/v250`，保留 `shell/v251–v253`；發布說明保留 v249–v253。

## 2026-12-20 — v252 發布紀錄

- PR [#307](https://github.com/nick80912-dev/ai-native-projects/pull/307) 併入 `dev`（`9ac0815`），發布 PR [#308](https://github.com/nick80912-dev/ai-native-projects/pull/308) 併入 `main`（`f9e3ac4`）；線上 SW v252、`shell/v252/index.html` 與 main 一致、v249 已 404；`production-v252` → `f9e3ac4`。
- Bar 已在 iPhone 確認時間模擬欄位可以設定時間並套用。

## 2026-12-20 — v252 夜航修正與淺色主題對比

- **來源**：Bar 2026-12-20 看過三批對照圖後核准（「Build v252」）。內容：v251 之後 Bar 回報的夜航記帳類別畫面；淺色主題 29 項差一點點中 Bar 選定的 ②③；Bar 模擬仙台行時看到的夜航問題。主卡按鈕（「採買清單／查看完整行程」、天氣「重試」）Bar 決定維持現在樣式。
- **夜航行程頁日期列**：`html[data-theme="night"] .daybar` 用了從未定義的 `--chrome`，背景失效變透明，往下捲時內容從日期鈕後面透出來。「現在」時間線捲到上方時，線從後面透出、「現在 8:00」字被日期鈕擋住，看起來像沒有時間軸。改用 `--sea-deep`，與標題列同色。
- **夜航行程卡片類別色條**：夜航卡片統一框線色（`border-color`）時連左側 5px 類別色條一起蓋掉。補回：預設主色 `--sea-ink`，美食／住宿／購物用新增的夜航變數 `--cat-food`、`--cat-stay`、`--cat-shop`（與淺色主題同色），景點用 `--coral`。
- **夜航自訂項目（記帳類別、支付方式、採買單位）**：深色按鈕底規則清單裡的 `.ledger-option-group` 讓整個清單多一塊沒有圓角、沒有內距的方形底，拿掉。刪除鍵 × 被同一批規則蓋成白字，補回 `--action-destructive-ink-on-surface`。
- **診斷面板時間模擬**：
  - 時間欄位原本只在舊的 `custom` 模式才填值，現在的模擬是 `offset` 模式，所以欄位永遠空白（iPhone 上顯示成一格空白）。改成預先填入 `appNow()`（模擬中就是模擬時間）。
  - 夜航「套用」「重置…」被深色按鈕底規則蓋掉主色與珊瑚色，改成 `.diag-tool-btn:where(:not(.primary,.danger))`。
  - 時間欄位後面的 `.diag-time-row` 方形底拿掉；「測試工具」焦點框改圓角。
- **淺色主題對比**（v251 記為已知的 29 項中修掉 21 項）：
  - 展開樓層的「1F／6 家／▼」改 `--sea-deep`，繪本用 `--ehon-ink`（14 項）。
  - 今天清單「現在」那列的拖曳把手改 `--ink-soft`（象牙靛 1 項）。
  - 焙茶暖主色 `--t-action` 由 `#896748` 微調為 `#836244`，「現在」那列的時間字達標（1 項）；輸入框提示字改用 `--ink-faint`（5 項）。
  - `theme-matrix-v251` 的 `KNOWN` 只剩主卡按鈕與天氣「重試」8 項。
- **測試**：新增 `night-fixes-v252`（4 項：日期列底色與卡片色條、記帳類別清單與刪除鍵、夜航與海洋的時間模擬欄位和按鈕）。拿掉修正時這 4 項與六個淺色主題的 `theme-matrix` 都會失敗。焙茶暖主色寫死的檢查（`theme-system.test.js`、`ui-ux-hardening`）與 `04_UI_GUIDELINES.md` 色票表同步改為 `#836244`。
- **整理**：刪除 `shell/v249`，保留 `shell/v250–v252`；發布說明保留 v248–v252。

## 2026-12-19 — v251 發布紀錄

- PR [#305](https://github.com/nick80912-dev/ai-native-projects/pull/305) 併入 `dev`（`6e666b7`），發布 PR [#306](https://github.com/nick80912-dev/ai-native-projects/pull/306) 併入 `main`（`bfb5233`）；線上 SW v251、`shell/v251/index.html` 與 main 一致、v248 已 404；`production-v251` → `bfb5233`。

## 2026-12-19 — v251 主題配色整理與七主題對比檢查（畫面不變）

- **來源**：Bar 2026-12-19 看過建議（A1 顏色收進變數、A2 七個主題自動對比檢查）後核准（「Do it」）。
- **A1 夜航配色收成變數**：夜航覆寫規則裡重複寫死的色碼改用變數。原本就有的變數：`--raised-bg`、`--sea-ink`、`--ink`、`--paper`、`--action-primary-ink`、`--field-bg`、`--line-soft`、`--sea-deep`、`--coral-ink`、`--coral-bg`、`--action-destructive-ink-on-surface`。新增三個：`--raised-line #344860`、`--select-soft-bg #1d4f63`、`--night-gold #f3c065`。共換掉 38 處。只出現一次的警示色、綠色等語意色維持原樣。
- **沒有做的部分**：原本考慮把各按鈕的選中樣式全部改由變數決定、拿掉夜航的逐一覆寫。實際評估後，各按鈕白天的未選中底色都不同，要整套改寫才拿得掉覆寫，風險大、畫面上又看不出差別。v249 已經把權重問題修掉，所以這次只集中色碼，再用 A2 的測試把關。
- **畫面完全不變的驗證**：把 v251 和 v250 的樣式逐一比對。範圍是七個主題 × 清單／圖卡 × 旅途中／行前 × 17 個畫面（今天、行程、購物含展開樓層與勾選、分帳兩種帳本含紀錄篩選、記帳表單展開、多品項、退稅、計算機、紀錄明細、設定、帳務、主題、資料、代購彙總、結算、成員），共 71,683 個元素與偽元素。比對每個的底色、漸層、字色、四邊框色、外框、陰影、fill/stroke、透明度與圓角，差異為 0。
- **A2 七主題對比檢查**：新增 `theme-matrix-v251`（7 項）。把 v247 的夜航檢查搬到共用的 `tests/browser/support/contrast-audit.js`，套到七個主題的行前今天、今天、行程、購物、分帳兩種帳本、記帳表單、帳務設定與設定頁，檢查文字對比、提示字與輸入框外框；另外檢查 13 種會切換的按鈕，選中與未選中必須看得出差別。拿掉 v249 或 v250 的修正時這支測試會失敗（夜航選中狀態；五個淺色主題外框）。
- **已知、尚未處理**（記在測試的 `KNOWN`，只允許維持或變好，新的問題一律失敗）：淺色主題共 29 項差一點點（3.7–4.49:1）。
  - 行前主卡的「採買清單 →」「查看完整行程 →」：海洋藍、杉林綠、焙茶暖。
  - 天氣「重試」：海洋藍、焙茶暖。
  - 展開樓層的「1F／6 家／▼」：六個淺色主題。
  - 象牙靛的拖拉把手「≡」。
  - 焙茶暖的時間字與輸入框提示字（4.4）。
- **規範**：`11_CODING_CONVENTION.md` 補上主題覆寫規則：用變數不寫色碼、需要排除時用 `:where(:not())`、新增會切換 `.on` 的按鈕時要加進選中狀態清單。
- **整理**：刪除 `shell/v248`，保留 `shell/v249–v251`；發布說明保留 v247–v251。

## 2026-12-19 — v250 發布紀錄

- PR [#303](https://github.com/nick80912-dev/ai-native-projects/pull/303) 併入 `dev`（`1a21d10`），發布 PR [#304](https://github.com/nick80912-dev/ai-native-projects/pull/304) 併入 `main`（`3e951d9`）；線上 SW v250、`shell/v250/index.html` 與 main 一致、v247 已 404；`production-v250` → `3e951d9`。

## 2026-12-19 — v250 輸入框外框與按鈕點擊範圍

- **來源**：v249 發布後 Bar 問「還有其它建議嗎」「還有其它架構與按鈕、視窗建議嗎」；看過兩批對照截圖後核准（「Build v250」）。
- **淺色主題輸入框外框**：五個淺色主題的輸入框外框用 `--line`，對頁面底色只有 1.2–1.5:1（WCAG 1.4.11 要 3:1）。新增 `--field-border`，每個主題各配一個同色調、對頁面底與卡片底都 ≥3.1:1 的顏色（海洋藍 `#838a8a`、象牙靛 `#888e95`、藤紫 `#8f8797`、杉林綠 `#7e8c80`、焙茶暖 `#978578`），套到所有輸入框、下拉選單、文字框（`:not(:focus)`，聚焦時原本的藍框不變）；行前「新增待辦」分類選單是 inline style，另加 `!important` 規則。夜航沿用 v247 的 `--night-field-border`，繪本本來就是深色粗框，不動。
- **繪本串點展開鈕**：選中與未選中一模一樣（只有文字不同），選中改繪本黃底，跟購物篩選選中一致。
- **點擊範圍**：Apple 建議至少 44×44。外觀不變，用透明 `::after` 擴大可點範圍：分帳頁「記帳說明 ⓘ」（32×32）、匯率標籤（高 32）、「＋ 設定預算」（36）、今天頁「在地圖上看」（32）與行程列「›」（30×36）、記帳表單「帳本・幣別」「可退稅」「多品項」（36）、「看全部」摺疊鈕（32）；今天頁行程列的站名按鈕（高 28）往上下延伸到整列，列與列之間不再點空。付款人下拉選單是系統元件，要放大只能加高外觀，維持 36；設定頁開關整列文字本來就能點，不用改。`::after` 用 `isolation:isolate`＋`z-index:-1` 墊在按鈕內容下面：第一次完整測試發現「可退稅／代購」標籤裡的勾選框被蓋住、無法直接點（4 項逾時），改墊底後勾選框直接點得到，外圍才由 `::after` 接手。
- **退稅／退款小視窗圓角**：`.ledger-refund-edit` 由 14px 改 20px，跟 v245 統一的置中小視窗一致。
- **測試**：新增瀏覽器 `field-border-tap-v250`：五個淺色主題輸入框外框 ≥3:1、聚焦時仍是藍框；各小按鈕在原本範圍外、44px 內點得到；繪本串點鈕選中與未選中不同；退稅小視窗圓角 20px。
- **整理**：刪除 `shell/v247`，保留 `shell/v248–v250`；發布說明保留 v246、v247、v248、v249、v250。

## 2026-12-19 — v249 發布紀錄

- PR [#301](https://github.com/nick80912-dev/ai-native-projects/pull/301) 併入 `dev`（`ef8983d`），發布 PR [#302](https://github.com/nick80912-dev/ai-native-projects/pull/302) 併入 `main`（`5b1fe9b`）；線上 SW v249、`shell/v249/index.html` 與 main 一致、v246 已 404；`production-v249` → `5b1fe9b`。

## 2026-12-19 — v249 夜航選取狀態修正

- **來源**：Bar 2026-12-19 傳夜航主題「編輯消費」截圖，圈出幣別 JPY/TWD 切換鈕：「紅框處的按鈕對比色怪怪的，還有其它地方也是嗎？」；看過修正前後對照圖後核准（「Okay, let’s do v249」）。
- **幣別／帳本切換鈕**：選中時外層按鈕被夜航「淺色選取底」`--t-select-bg` 塗成淺藍外圈，裡面的 `.ledger-segment-face` 還是海洋主題的亮藍底白字（2.4:1）。夜航改成外層透明、內層 `--t-action` 底配 `--action-primary-ink` 深色字（7.6:1），沒有白色外圈。
- **選中狀態被蓋掉**：夜航「深色按鈕底」規則的第一個選擇器是 `.qa-btn:not(.pk):not(.nf):not(.fr):not(.sp):not(.drv)`，`:is()` 取最高權重，整條規則權重變成 (0,7,1)，把後面所有 `.on` 規則（0,3,1）都蓋掉：設定的結算幣別、購物頁篩選、紀錄篩選、旅途紀錄類型／篩選、分攤成員、代購／單項分攤勾選、首頁串點展開、購物樓層展開與想逛勾勾，選中和沒選中在夜間一模一樣。改用 `.qa-btn:where(:not(.pk,.nf,.fr,.sp,.drv))`（比對結果不變、權重降到 (0,1,0)），再在後面補夜航選中樣式：
  - 實心類（白天是海洋藍底白字）：`--t-action` 底、深色字；
  - 淡色類（白天是薄荷底）：`#1d4f63` 底、亮藍框、淺色字；
  - 購物想逛勾勾恢復金色 `#f3c065`；展開中的樓層與串點只加亮藍框（試過整塊上色，樓層文字只剩 3:1，不採用）。
- **為什麼 v247 沒抓到**：v247 的檢查開的是團體帳本、沒有展開「帳本・幣別」，也沒有點出各種選中狀態；只檢查文字對比，不會發現「選中跟沒選中一樣」。
- **測試**：新增瀏覽器 `theme-selected-night-v249`：夜航下逐一比對選中與未選中的底色必須不同，幣別／帳本切換鈕文字對比至少 4.5:1、外層不得有淺色底。
- **整理**：刪除 `shell/v246`，保留 `shell/v247–v249`；發布說明保留 v245、v246、v247、v248、v249。

## 2026-12-19 — v248 發布紀錄

- PR [#299](https://github.com/nick80912-dev/ai-native-projects/pull/299) 併入 `dev`（`39eab0e`），發布 PR [#300](https://github.com/nick80912-dev/ai-native-projects/pull/300) 併入 `main`（`af8f462`）；線上 SW v248、`shell/v248/index.html` 與 main 一致、v245 已 404；`production-v248` → `af8f462`。

## 2026-12-19 — v248 整趟花費與預算合併

- **來源**：Bar 2026-12-19 傳仙台行分帳頁截圖（花 ¥50,000、預算 ¥50,000 卻顯示「已花 0%」），問「預算與花費分布可以 combine 嗎」。看過兩輪 Mockup 後：類別只放色票（選 B：色票＋百分比）、點進去看金額、卡片縮小、圓角與其他卡片一致；類別多時全部列出、最多兩行。
- **預算一直 0% 的錯誤**：v229 加預算進度時讀 `period.tripJpy`／`myTripSpendSnapshot().tripJpy`，這兩個欄位不存在，個人與公費預算都永遠 0%；改用各自的 `total.amountJpy`。原本的測試只檢查「已花」兩個字，所以沒抓到。
- **合併卡 `renderLedgerPlanCard`**：取代「花費分布」卡與大卡裡的預算框、「整趟旅程」列（團體是「與我有關累計」列）。長條＝已花（依類別上色），灰底＝剩下的預算；超出時長條填滿並畫一條預算線。下方「還剩 ¥X · N 天，每天約 ¥Y」或「已超出預算 ¥X」。類別色票＋百分比，最多 8 個，超過把最小的併成「其餘 N 類」。
- **點卡片**：個人開「我的總花費」（原本點「整趟旅程」那頁）；團體開新的「團體花費分布」抽屜，列出各類別金額。
- **個人的類別基準改成跟總額一致**：以前花費分布只算個人帳，整趟旅程卻含團體分攤；現在都用「含團體分攤、不含代購」（`buildMyTripSpend` 的類別）。
- **自訂類別配色**：以前一律 `#95a5a6`，跟「其他」一樣灰；改從 6 色依名稱固定挑一個，同一張圖不重複（`ledgerCategoryColorMap`）。
- **圓角**：這張卡原本是 0px，改 20px 跟上方大卡一致。
- **測試**：新增瀏覽器 `ledger-plan-v248`（5 項）；`my-trip-spend`、`ledger-ux-v218`、`ui-polish`、`data-observability` 與單元 `ledger-dashboard` 改指向新卡。
- **整理**：刪除 `shell/v245`，保留 `shell/v246–v248`；發布說明保留 v241、v245、v246、v247、v248。

## 2026-12-19 — v247 發布紀錄

- PR [#297](https://github.com/nick80912-dev/ai-native-projects/pull/297) 併入 `dev`（`4c35e0d`），發布 PR [#298](https://github.com/nick80912-dev/ai-native-projects/pull/298) 併入 `main`（`fa68771`）；線上 SW v247、`shell/v247/index.html` 與 main 一致、v244 已 404；`production-v247` → `fa68771`。

## 2026-12-19 — v247 夜航深色對比修正

- **來源**：Bar 2026-12-19 要求檢查「夜航深色」還有沒有其他對比問題；看過問題截圖後指示「Execute directly」（直接做，不另做 Mockup）。
- **檢查方式**：夜航主題逐一看今天（行前／旅途中、清單／圖卡）、行程、購物（含展開樓層）、分帳、新增消費、結算抽屜、代購彙總、設定、診斷；比 v209 的檢查多算漸層底（取每個色標最差值）、輸入框提示字與輸入框外框（3:1）。
- **深藍字壓深色底（原 1.0–1.2:1）**：海洋主題的 `--sea-deep`／`--action-quiet-ink` 在夜航等於頂欄深藍。「計算明細」「結清紀錄」的「‹ 返回」、代購對象彙總的名字／金額／「複製明細」、收據標籤、店家「＋採買」鈕、篩選結果列改用夜航淺藍 `--sea-ink`；旅途紀錄與採買選擇視窗的小標題改 `--ink`。
- **淺色底上的白字**：圖卡模式「步行」（原 2.4:1）與店家「必逛」標籤（原 2.0:1）改深色字 `--action-primary-ink`；「免稅」綠字（原 3.1:1）改 `#6cc79a`；「目前淨額」小字（原 2.2:1）改 `#3d5266`。
- **輸入框外框**：夜航輸入框外框由 `#33465d`（1.3–1.9:1）改為新變數 `--night-field-border: #647d9b`（3.1–4.2:1）；行前「新增待辦」的分類選單原本寫在 inline style，另加夜航規則覆寫。
- **測試**：新增瀏覽器 `theme-contrast-night-v247`（行前、旅途中兩項），並確認把舊顏色放回去時這兩項會失敗。
- **整理**：刪除 `shell/v244`，保留 `shell/v245–v247`；發布說明保留 v228、v241、v245、v246、v247。

## 2026-12-19 — v246 發布紀錄

- PR [#295](https://github.com/nick80912-dev/ai-native-projects/pull/295) 併入 `dev`（`692ca66`），發布 PR [#296](https://github.com/nick80912-dev/ai-native-projects/pull/296) 併入 `main`（`8798d55`）；線上 SW v246、`shell/v246/index.html` 與 main 一致、v243 已 404；`production-v246` → `8798d55`。

## 2026-12-19 — v246 夜航主卡對比與行程搜尋列合併

- **來源**：Bar 2026-12-19 傳兩張夜航主題 iPhone 截圖：「第一張對比色需微調」「第二張搜尋框與共N站 可以併成一欄嗎？」；看過 Mockup 後核准（「Merge it」）。
- **夜航行前主卡**：主卡漸層由 `#132638`→`#58b4cb` 改為 `#132638`→`#1d4f63`，白字在右下角也有足夠對比；標題列原本被夜航規則塗上 `var(--line-soft)`，造成一條深色帶，改為透明。
- **行程頁搜尋列**：搜尋框移進當天標題列（`.day-head.day-head-search`），左邊搜尋、右邊「共 N 站」，一列取代原本兩列；提示字改為「搜尋全部天數（站名、備註）…」。這一列仍是日期切換與「回到現在」的定位點（`id=tripday_N`）。三個主題（海洋、夜航、繪本）都已截圖確認。
- **版本工具**：`tools/bump-version.js` 不再假設上一版一定有雜湊、也不再假設有 `builtin-snapshot.js`：會刪掉被丟棄版本的所有雜湊行、補齊保留兩版缺的雜湊，發布說明測試的版本視窗改從原始碼的前 4 筆發布說明取得。
- **整理**：刪除 `shell/v243`，保留 `shell/v244–v246`；發布說明保留 v227、v228、v241、v245、v246。

## 2026-12-19 — v242–v245 production tag

- v242 發布時建立 `production-v242`（→ `a9da373`）；v243–v245 於 2026-12-19 以 production-tags workflow 補建，每個 tag 指向該版的發布 merge commit，到 `production-v245`（→ `93b7338`）為止都已齊全。

## 2026-12-18 — v245 CSS 語意 Token 清理（第 3 項）＋ 移除岡山專用碼與 builtin-snapshot.js（第 5 項 S4）
- **CSS 寫死顏色清理（第 3 項）**：將元件樣式中的 `#fff`／`#ffffff` 底色改為 `var(--card)`、文字 `#fff` 改為 `var(--on-accent)`、`#f3f8f6` 改為 `var(--chip-bg,var(--paper))`、`#3e3a39` 改為 `var(--ehon-ink,var(--ink))`，並修正 `night` 主題 `.ledger-summary-card .ledger-track-btn.on` 文字對比為 `var(--sea-ink,var(--sea-deep))`；通過全 7 主題 WCAG AA 測試。
- **S4 移除岡山專用碼與 `builtin-snapshot.js`（第 5 項）**：移除 `shell/v245/builtin-snapshot.js`、`builtinSnapshotMarker`、`PUB`、`LEDGER_POST_URL` 與 `isLegacyTripSource()`／`WEATHER_CITIES` 岡山後備（未連接裝置一律顯示「尚未連接旅程」）。
- **工具與測試同步**：更新 `tools/check-app-version.js`、`sw.js`、`runtime-assets.json`、Node 單元測試與 `tests/browser/support/qa-fixture.js`／相關 Playwright 測試改用 `sheet:qa-trip` 測試夾具；刪除 `shell/v242`，保留 `shell/v243–v245`。

## 2026-12-18 — v244 修復「選擇你的成員身分」輸入框游標在 iOS 上下錯位（已上線 main）
- **成員身分彈窗改為頂端對齊**：`.member-panel` 移除 `min-height: calc(100dvh - 48px)` 與 `justify-content: center`，改為 `justify-content: flex-start; padding-top: 24px`，避免 iOS 鍵盤彈出縮小 `100dvh` 時把 `#memberNameInput` 往上推、造成原生藍色游標與自動填入氣泡停在輸入框上方錯位。
- **避免切換分頁時主動搶焦點**：只有使用者主動點「＋／新成員」時才對 `#memberNameInput` 執行 `focus({preventScroll:true})`，切換分帳頁自動開啟身分選擇器時不再未點先彈鍵盤。
- **整理**：刪除 `shell/v241`，保留 `shell/v242–v244`，更新 `tests/trip-lifecycle-wiring.test.js` 不可變雜湊。

## 2026-12-18 — v243 「更新試算表設定」徹底清除讀回暫存、CSV 防快取與除錯報告分帳來源欄位（已上線 main）
- **強制清讀回暫存**：[`refreshTripSourceConfig`](shell/v243/index.html) 無論 `Ledger Endpoint` 字串是否改變，皆清空 `ledgerFastPullReadback`／`ledgerFastPullReadAt` 並重設 `ledgerFastPullState` 後再同步，避免本機舊讀回殘留。
- **試算表 CSV 防快取**：[`fetchSheet`](shell/v243/index.html) 加上 `_ts` 時間戳避免瀏覽器回傳舊版 `pub?output=csv` 快取。
- **除錯報告分帳來源診斷**：[`diagnosticReportContext`](shell/v243/index.html) 於複製出的除錯報告「目前旅程」加入「分帳來源」行（顯示 CSV 筆數、讀回暫存筆數、DB 筆數、Endpoint 與發布連結尾碼），方便直接定位殘留來源。
- **整理**：刪除 `shell/v240`，保留 `shell/v241–v243`，更新 `tests/trip-lifecycle-wiring.test.js` 不可變雜湊。

## 2026-12-18 — v242 視窗、字體與圖示整理＋換旅程分帳殘留修正（已上線 main）

- **來源**：Bar 2026-12-18 要求檢視全專案的字重、圖示、視窗；看過 Mockup 後核准 W／F／I，並加入 S1／S2／S3。同日回報套用「仙台行」後分帳頁仍有岡山團體帳殘留。
- **W 視窗**：整頁（設定、新增消費、採買清單）維持；底部抽屜（說明、結算、代購）上方 20px 圓角加拉把；確認類 6 個（結清、刪除、退回、重複提醒、關閉確認、還原）由整頁改為置中小視窗（`.state-dialog-overlay` 置中、遮罩、卡片 358px）；遮罩統一 `--win-scrim`；關閉鈕統一 36px 灰底圓形、點擊範圍維持 44px（繪本保留自己的粗墨線）；視窗標題統一 18px／700，設定頁標題 17px／700。
- **F 字重與字級**：900／950 → 700，800 只留給 20px 以上的大數字（236 處）；字級最小 11px，收成固定級距（152 處），16px 輸入框（iOS 防縮放）不動；採買「幫／買」小字 11px、對象名稱 12px，維持差 1px。
- **S2 圓角**：收成 6／10／14／20／999（162 處），4px 以下的細條不動。
- **I 圖示**：分帳類別、「新成員」、診斷摘要的 emoji 改線條圖示（`LINE_ICON_PATHS` 新增 11 個，經 `iconLabelHtml`／`lineIcon` 繪製）；線條粗細統一 2。
- **S3**：非付款人按「⋯」不再跳出紀錄旁的唯讀小框，改用 `toast`。
- **S1 換旅程分帳殘留**：查明原因：仙台行是複製岡山表做的，「分帳紀錄」清空前手機用 Apps Script 即時讀回了岡山帳；讀回只在公開 CSV 出現同一筆時才移除，表清空後就永遠留著。修法：①讀回記下時間（`ledgerFastPullReadAt`，存進 `trip_ledger_readback.readAt`），網路下載的分帳 CSV 超過 1 小時仍沒有的不再補回（離線開 App 不判斷；v241 以前存的沒有時間，視為過期）；②「已送出待確認」橋接加上所屬旅程（`trip_ledger_delivery_bridge_owner`），不是目前這趟的直接丟掉。已確認仙台的試算表、公開 CSV（自動重新發布、發布版 96）與 Ledger Endpoint（`sendai-2028`）都沒有岡山紀錄。
- **測試**：新增瀏覽器 `ledger-trip-residue-v242`（4 項）；單元測試中寫死舊字級／圓角／筆畫的 14 處改成新級距，`ledger-member-visibility` 改驗 toast，`diagnostics-app-log`／`ledger-225`／`registered-member-identity` 的沙盒補上圖示函式。
- **文件**：`tasks/current.md` 更新到 v241 上線、v242 待發布。
- **整理**：刪除 `shell/v239`，保留 `shell/v240–v242`；發布說明保留 v226–v242（v229–v240 當初未寫發布說明）。

## 2026-12-18 — v230–v241 補建 production tag

- 這 12 版上線時沒有建 tag；2026-12-18 以 production-tags workflow 補建，每個 tag 指向該版的發布 merge commit（`production-v230` → `ed21703` … `production-v241` → `20f0eab`）。

## 2026-12-18 — v241 清空「分帳紀錄」分頁與更換 Ledger Endpoint 時正確清除舊分帳殘留
- **清空分帳紀錄分頁不再回退舊資料**：[`fetchSheet`](shell/v241/index.html) 針對 `ledger` 分頁遇到 HTTP 200 空 CSV 時改為回傳僅含表頭的空分帳 CSV（而非拋出「CSV為空」導致沿用舊快照或岡山內建 26 筆分帳）。
- **隔絕岡山內建分帳**：`downloadAllSheets` 與 `hydrateSnapshotLedger` 於非岡山旅程（`sheet`）不再回退至 `BUILTIN.ledger`。
- **更換 Endpoint 清除暫存讀回**：[`refreshTripSourceConfig`](shell/v241/index.html) 偵測 `Ledger Endpoint` 變更時會同步清空 `ledgerFastPullReadback` 與重設 `ledgerFastPullState`。
- **整理**：刪除 `shell/v238`，保留 `shell/v239–v241`，更新 `tests/trip-lifecycle-wiring.test.js` 與 `tests/browser/ui-polish.spec.js`。

## 2026-12-18 — v240 修復「更新試算表設定」呼叫不存在函式導致失敗（已上線 main）
- **修復「更新試算表設定」失敗**：[`refreshTripSourceConfig`](shell/v240/index.html) 誤呼叫不存在的 `refreshOptionalSheetTabs(src.pubId)` 導致點擊後直接進入失敗分支，已改為呼叫正確的 `refreshSheetTabs()`；並移除 `tests/browser/ui-polish.spec.js` 中的假 mock 以確保真實路徑被覆蓋。
- **整理**：刪除 `shell/v237`，保留 `shell/v238–v240`，更新 `tests/trip-lifecycle-wiring.test.js` 不可變雜湊。

## 2026-12-18 — v239 「設定 → 資料與版本」新增更新試算表設定按鈕（已上線 main）
- **免清除更新試算表設定**：於「設定 → 資料與版本」的「目前旅程」區塊新增「更新試算表設定」按鈕（`#refreshTripSourceBtn`／`refreshTripSourceConfig()`），可直接重新讀取 `TripConfig`（含 `Ledger Endpoint`、旅程名稱與日期）與選填分頁 GID 並觸發同步，不清除手機既有打卡、個人記帳與採買紀錄（若 `Trip ID` 變更則提示先清除並打包再重連）。
- **整理**：刪除 `shell/v236`，保留 `shell/v237–v239`；擴充 `tests/browser/ui-polish.spec.js` 與更新 `tests/trip-lifecycle-wiring.test.js`。

## 2026-12-18 — v238 夜航深色行程卡片地圖鈕與展開資訊面板對比修復（已上線 main）
- **行程卡片地圖鈕對比修復**：`.tl-map` 與 `.today-next-map` 改用語意 token `var(--sea-ink)`（`night` 主題為 `#8fd3e6`），修復圓形地圖圖示在深底上幾乎隱形的問題。
- **展開資訊面板文字對比修復**：`.pc-v` 由寫死 `#3f4a50` 改為 `var(--ink)`、`.pc-k` 由 `var(--ink-faint)` 提升為 `var(--ink-soft)`，確保入住／退房／地址／停車等資訊在 `night` 主題清晰可讀。
- **測試與整理**：`tests/browser/theme-contrast-v209.spec.js` 於行程頁稽核展開前 4 張站卡以覆蓋 `.panel`／`.pc-k`／`.pc-v`；刪除 `shell/v235`，保留 `shell/v236–v238`。

## 2026-12-18 — v237 行前準備二合一、時間模擬修復、行程卡一點展開與購物頁精簡（已上線 main）
- **行前準備二合一**：移除出發前 Hero 內重複的 `行前準備` 按鈕，統一由首頁單一可收合「行前準備」卡片承載 `prepChecklistModel()`（支援 Google 試算表 `checklist` 分頁、待辦／行李分類、注意事項與手機自訂，無試算表設定時自動帶入 5 項預設）。
- **診斷面板時間模擬修復**：[`resolveSimulationDateInput`](shell/v237/index.html) 自動補零 `MM-DD` 並推算跨年年份，點「第 N 天」直接套用時間模擬，若超出 `TripConfig` 開始／結束日會提示原因。
- **行程卡片一點即展開資訊**：時間軸行程卡（`.tl-card`）移除純切換用的「資訊／停車／更多」按鈕，點一下標題列即直接展開完整資訊面板（僅保留導航／樓層動作鈕）。
- **購物頁精簡**：移除「只看必逛／只看免稅」標籤膠囊列與「在樓層裡勾選店家，就會加入『想逛』」提示列。
- **整理**：刪除 `shell/v234`，保留 `shell/v235–v237`；更新 `tests/browser/ui-polish.spec.js`、`tests/browser/shopping-ux-v217.spec.js`、`tests/browser/view-context.spec.js`、`tests/browser/overlay-and-retap.spec.js` 與 `tests/trip-lifecycle-wiring.test.js`。

## 2026-12-18 — v236 分帳未設定預算精簡為單行顯示（已上線 main）
- **未設定預算精簡單行**：移除分帳總覽卡片未設定預算時的「尚未設定預算（可至設定 → 帳務設定上限）」副行文字，並為 `.ledger-budget-box.is-empty .ledger-budget-head` 移除底部留白，未設定時僅保留標題與右側「設定預算」按鈕單行呈現。
- **整理**：刪除 `shell/v233`，保留 `shell/v234–v236`；更新 `tests/browser/ui-polish.spec.js` 與 `tests/trip-lifecycle-wiring.test.js`。

## 2026-12-18 — v235 行前準備檢查卡片圓角與收合視覺提示（已上線 main）
- **修正圓角一致**：將 `.pretrip-checklist-card` 無效變數 `var(--r)` 修正為 `var(--card-radius, 20px)` 並納入全站卡片 `20px` 圓角群組（`ehon` 維持 `22px`）。
- **明確收合提示**：`.pretrip-checklist-head` 右側於進度膠囊旁新增收合箭頭（`.pretrip-checklist-chevron`，展開／收合旋轉 180°），點擊標題列即可收合或展開行前準備清單。
- **整理**：刪除 `shell/v232`，保留 `shell/v233–v235`；擴充 `tests/browser/ui-polish.spec.js` 與更新 `tests/trip-lifecycle-wiring.test.js`。

## 2026-12-18 — v234 預算設定移至「設定 → 帳務」修復窄螢幕版面溢出（已上線 main）
- **預算設定搬移至設定頁面**：移除分帳總覽卡片內的行內輸入表單（`.ledger-budget-form`），解決 16px 輸入框在窄螢幕撐寬 `.ledger-summary-card` 導致水平溢出的問題。
- **設定 → 帳務預算專區**：`renderSettingsLedgerPage()` 新增「預算上限（只存這支手機）」區塊（`#ledgerBudgetPersonalInput` 個人預算、`#ledgerBudgetSharedInput` 公費預算）；分帳頁「設定預算／調整預算」按鈕改為直接開啟「設定 → 帳務」。
- **整理**：刪除 `shell/v231`，保留 `shell/v232–v234`；更新 `tests/browser/ui-polish.spec.js` 與 `tests/trip-lifecycle-wiring.test.js`。

## 2026-12-18 — v233 跨頁操作細節、行程搜尋與浮動元件拋光（#2、#4、#5、#6、#7、#8）（已上線 main）
- **行程搜尋體驗升級（#2、#6）**：`#tripSearchInput` 新增右側 `40×40` 一鍵清除按鈕（`#tripSearchClear`），查無結果的空狀態補上「清除搜尋」按鈕；跨天搜尋結果卡片以 `<mark class="search-mark">` 高亮命中關鍵字並適配全 7 主題。
- **一致觸控回饋與浮動鈕避讓（#4）**：主要按鈕／分頁列／日期膠囊補齊 `:active` 微縮放回饋（配合 `prefers-reduced-motion`）；分帳頁（`body.view-split`）將 `.totop` 上移避開 `.ledger-fab`。
- **Toast 防裁切、表單吸底與日期列自動置中（#5、#7、#8）**：`.toast` 統一支援 `max-width:calc(100vw - 24px)` 與自動換行；`.shopping-form-actions` 改為吸底操作列並為 `.ledger-sheet-actions` 補上頂部分隔線；`renderDaybar()` 切換天數時自動水平置中 `.day-chip.active`。
- **整理**：刪除 `shell/v230`，保留 `shell/v231–v233`；擴充 `tests/browser/ui-polish.spec.js`。

## 2026-12-18 — v232 主頁上方狀態欄、天氣狀態欄升級與 CSS 結構整理（已上線 main）
- **主頁上方狀態欄微調**：`.brand` 改為對稱 `padding:0 0 8px`；`.brand .sync` 調高文字對比至 `rgba(255,255,255,.94)` 並於 `#syncTxt` 加上 `max-width:132px` 省略；`night` 主題 `.hdr` 改以 `border-bottom:1px solid var(--line)` 取代陰影；`.sim-marker.on` 改為半透明金黃膠囊標籤；無進行中旅程（`trip-inactive`）時同步膠囊顯示「未連接」與灰點。
- **天氣狀態欄升級**：副標改為可點擊手動更新膠囊按鈕，含「降雨 N% · 更新於 HH:MM ↻」（15 秒節流，保留無降雨資料時不顯示 `0%`）；溫度字級提升、無法取得資料精簡為「暫無資料」搭配 `40px` 圓角膠囊「重試」按鈕。
- **CSS 結構整理與測試覆蓋延伸**：新增語意 token `--raised-bg`、`--field-bg`、`--sea-ink` 取代 15 處基礎 `#fff` 寫死規則並折疊 4 組重複選擇器；於 `tests/browser/theme-contrast-v209.spec.js` 補入 `calculator`、`shoppingList`、`pastTrips` 全 7 主題 WCAG AA 稽核並修復 `night` 採買清單頁首／按鈕對比；刪除 `shell/v229`，保留 `shell/v230–v232`。

## 2026-12-17 — v231 夜航深色過往旅程／封存頁與診斷面板對比修復（已上線 main）
- **過往旅程／封存頁（`past-trip-*`）夜航深色對比修復**：修正 `.past-trip-card b`、`.past-trip-donut-center b`、`.past-trip-shop-sum .amt b`（`var(--ink)`）、`.past-trip-time`／`.past-trip-back`／`.past-trip-map`／`.past-trip-dayspend-toggle`（`#8fd3e6`）、`.past-trip-summary` 深海藍漸層底、`aria-selected="true"`／`aria-pressed="true"` 選中按鈕（`var(--t-action)` 配 `#111822`）與 `.past-trip-row.past-trip-member-me` 半透明青藍高亮。
- **診斷面板（`diag-*`）夜航深色對比修復**：修正 `.diag-findings summary`（「查看全部問題」）、`.diag-quick-btn`（「檢查 App 更新」）、`.diag-actions button`、`.diag-text-btn`／`.diag-more`／`.diag-tools-toggle` 與 `.diag-copy`（「複製除錯報告」`#111822` 深字）。
- **測試與整理**：將 `diagnostics` 畫面納入 `tests/browser/theme-contrast-v209.spec.js` 全 7 主題 WCAG AA 稽核；刪除 `shell/v228`，保留 `shell/v229–v231`。

## 2026-12-17 — v230 夜航深色 WCAG AA 對比修復、凹槽輸入框層次與工程整理（已上線 main）
- **夜航深色主題全面對比修復**：補齊 `night` 主題所有 WCAG AA 對比弱區（底欄選中圖示文字、`.daybar`／`.day-chip`、`.clock-next-tag`、`--action-cta-ink:#111822` 主按鈕與 `.ledger-fab`、`.pc-tip`／`.want-box`／`.note-alert`／`.note-clamp-btn`、記帳彈窗 `.ledger-single-primary`／`--entry-secondary-bg`／`.ledger-entry-context`／`.ledger-compact-check`、`.travel-note-card` 及高對比標題與金額），並將 `'night'` 納入 `tests/browser/theme-contrast-v209.spec.js` 回歸測試。
- **方案 A 凹槽式輸入框與視窗層次分離**：全站 `night` 主題所有 `input`、`select`、`textarea`、`.trip-search-input`、`.state-dialog-copy`、`.state-box`、`.ledger-delete-reason` 統一採用凹槽深色 `#0f1620` ＋ 框線 `#33465d` ＋ `#58b4cb` Focus 外光暈；彈窗／卡片維持 `#192330`；彈窗內選項群組與膠囊提亮至 `#223144`。
- **活文件版本同步檢查與 CSS 整理**：於 `tools/check-doc-generation.js` 補上 `tasks/current.md`「正式站是 vNNN」同步檢查（含 `tests/doc-generation.test.js` 正負向測試）；折疊重複 CSS 規則（`.tl-map .ln-ico`、`.shop-search`、`.diag-overlay`、`.diag-body`）。
- **整理**：刪除 `shell/v227`，保留 `shell/v228–v230`；擴充 `tests/browser/ui-polish.spec.js` 驗證夜航輸入框層次。

## 2026-12-16 — v229 分帳預算進度條、圖示線條化與夜航深色完整適配（1+2+3）
- **1 夜航深色主題淺底修復**：為 `html[data-theme="night"]` 補齊 `.ledger-dashboard`（`var(--paper)`）、`.detail`／`.panel`／`.diag-summary`（`var(--line-soft)`）及表單／採買／診斷／成員彈窗寫死 `#fff` 區塊的深底與淺字覆寫，並鎖定粉彩標籤深色文字對比。
- **2 SVG 線條圖示統一微調**：將繪本關閉插圖郵票（`ehonArtOffStampHtml()`）、行前準備檢查、花費分布與行程待買徽章改為單色向量線條 SVG。
- **3 分帳預算進度條**：`renderLedgerBudgetBox()` 於分帳總覽卡片內提供個人／公費獨立日幣預算上限設定，顯示已花百分比、進度條警示變色（80% 黃／100% 紅）與剩餘天數日均可用金額。
- **整理**：刪除 `shell/v226`，保留 `shell/v227–v229`；發布說明保留 `v225–v229`；擴充 `tests/browser/ui-polish.spec.js`。

## 2026-12-16 — v228 夜航深色設定頁無邊界融合（已上線 main，tag `production-v228`）
- **夜航深色設定頁背景修正**：將 `html[data-theme="night"]` 中的 `.settings-panel` 改為僅針對彈窗 `.state-dialog-overlay > .settings-panel` 與 `.settings-info-panel` 套用 `var(--card)`，讓設定頁 `#settingsOverlay > .settings-panel` 維持透明並與外層 `var(--paper)` 完全融合，並補上 `color-scheme:dark`。
- **整理**：刪除 `shell/v225`，保留 `shell/v226–v228`；發布說明保留 `v224–v228`；擴充 `tests/browser/ui-polish.spec.js`。
- **線上核對與 tag**：PR [#259](https://github.com/nick80912-dev/ai-native-projects/pull/259)（`83ed5ca`）與 Release PR [#260](https://github.com/nick80912-dev/ai-native-projects/pull/260)（`main` `e635ec2`）全綠合併；正式站 `sw.js` 為 `v228`、`shell/v228/index.html` SHA-256 與 `origin/main` 一致，`v226–v228` 為 200、`v225` 為 404；`production-tags` workflow 建立 `production-v228` → `e635ec2`。

## 2026-12-16 — v227 夜航深色主題、跨主題一致性與行程跨天搜尋（已上線 main，tag `production-v227`）
- **夜航深色主題與全主題 Hero 升級**：新增第 7 組 `night`（「夜航深色」）主題；各主題 `.today-hero::after` 光暈改吃 `--hero-glow` 並依主題微調 `--card-radius`。
- **五組主題 Token 與配色柔和化**：修正 `.pretrip-checklist-card`（`var(--shadow)`）與 `.pretrip-checklist-row`（`var(--line-soft)`）變數；`LEDGER_CAT_COLORS` 改為柔和質感色階；`.ledger-settle-chip` 改吃 `var(--mint)` 隨主題連動。
- **視窗與按鈕細節 1–4**：計算金額「套用金額」改為 `.btn.cta`；修復照片彈窗改為左「移除附件引用」（`.btn.danger-outline`）／右「重新選擇照片」（`.btn.cta`）；補上 `html[data-theme="ehon"] .btn.danger-outline` 紅框白底；統一 `.ledger-calculator-close`／`.diag-close` 為 `44×44` 與繪本圓框。
- **行程頁跨天數快速搜尋**：`renderTrip()` 新增 `#tripSearchInput` 搜尋框，輸入關鍵字即時跨全部天數列出命中站點與 `第 N 天`，點一下直接跳轉該天。
- **整理**：刪除 `shell/v224`，保留 `shell/v225–v227`；發布說明保留 `v223–v227`；擴充 `tests/browser/ui-polish.spec.js` 與 `tests/theme-system.test.js`。
- **線上核對與 tag**：PR [#257](https://github.com/nick80912-dev/ai-native-projects/pull/257)（`97516dc`）與 Release PR [#258](https://github.com/nick80912-dev/ai-native-projects/pull/258)（`main` `43fa2ee`）全綠合併；正式站 `sw.js` 為 `v227`、`shell/v227/index.html` SHA-256 與 `origin/main` 一致，`v225–v227` 為 200、`v224` 為 404；`production-tags` workflow 建立 `production-v227` → `43fa2ee`。

## 2026-12-16 — v226 繪本和紙升級、行前檢查卡與分帳花費分布（繪本 1–4, E1, F1, F2，已上線 main，tag `production-v226`）
- **繪本 1–4 修復與層次**：補上 `html[data-theme="ehon"] .btn.danger` 磚紅白字樣式（修復原本被覆蓋成黃色的問題）；選中退回膠囊與彈窗輸入框統一為和紙黃／`2px` 墨線；純狀態標籤降為 `1.5px` 輕量邊框；關閉繪本插圖時於 `.today-hero.ehon-art-off::after` 顯示小郵票印章。
- **E1 繪本進階**：加入 `<1KB` inline SVG 和紙纖維紋理，並於分帳／採買空狀態補上輕量手繪插畫（`ehonEmptyArtSvg()`）。
- **F1 出發前首頁行前準備檢查卡**：`renderPreTripChecklistCard()` 於出發前「今天」頁提供可折疊檢查清單（預設 5 項，支援勾選進度條與自訂新增），出發後自動退場。
- **F2 分帳花費分布占比卡**：`renderLedgerCategoryBreakdown()` 於分帳頁即時以堆疊長條顯示餐飲、購物、交通、住宿等分類金額與比例。
- **整理**：刪除 `shell/v223`，保留 `shell/v224–v226`；發布說明保留 `v222–v226`；擴充 `tests/browser/ui-polish.spec.js`。
- **線上核對與 tag**：PR [#255](https://github.com/nick80912-dev/ai-native-projects/pull/255)（`695ec95`）與 Release PR [#256](https://github.com/nick80912-dev/ai-native-projects/pull/256)（`main` `7058247`）全綠合併；正式站 `sw.js` 為 `v226`、`shell/v226/index.html` SHA-256 與 `origin/main` 一致，`v224–v226` 為 200、`v223` 為 404；`production-tags` workflow 建立 `production-v226` → `7058247`。

## 2026-12-16 — v225 視窗按鈕階層與互動微調（Item 1–4，已上線 main，tag `production-v225`）
- **1 視窗按鈕階層統一**：`openPersonalStateCopy()`（「再次複製」）、`openPersonalStateRestore()`（「驗證並還原」）與重複記帳提醒（「仍要儲存」）主按鈕統一為 `.btn.cta`；`openSettlementRejectDialog()`（「退回」）改為 `.btn.danger`。
- **2 退回結清防誤觸**：`openSettlementRejectDialog()` 常用原因膠囊改為 `selectSettlementRejectChip()` 先帶入 `#ledgerSettleRejectReason` 並加上 `.is-selected` 高亮與提示，不再一點即送出。
- **3 備份／還原視窗瘦身**：移除「手動複製備份」與右上 `×` 重複的「關閉」按鈕；「從 JSON 還原」提醒文字濃縮為單段 2 行。
- **4 手機版確認框等寬對齊**：`@media (max-width:480px)` 下 `.state-dialog-panel .settings-actions > .btn` 改為 `flex: 1` 均分寬度。
- **整理**：刪除 `shell/v222`，保留 `shell/v223–v225`；發布說明保留 `v221–v225`；擴充 `tests/browser/ui-polish.spec.js`。
- **線上核對與 tag**：PR [#253](https://github.com/nick80912-dev/ai-native-projects/pull/253)（`eb5aa66`）與 Release PR [#254](https://github.com/nick80912-dev/ai-native-projects/pull/254)（`main` `ed93e38`）全綠合併；正式站 `sw.js` 為 `v225`、`shell/v225/index.html` SHA-256 與 `origin/main` 一致，`v223–v225` 為 200、`v222` 為 404；`production-tags` workflow 建立 `production-v225` → `ed93e38`。

## 2026-12-14 — v224 分帳每人試算與退稅狀態標記（L1–L4, L6，已上線 main，tag `production-v224`）
- **L4 分攤成員即時每人試算**：`ledgerParticipantSummaryText()` 與 `updateLedgerConversionPreview()` 串聯，團體記帳輸入金額或增減分攤旅伴時，`#ledgerParticipantSummaryText` 即時顯示 `· 每人約 ¥XXX`。
- **L6 個人帳退稅狀態微標記**：`renderLedgerRecentRecord()` 對個人帳可退稅紀錄依 `refundAmount`／`refundMethod` 區分顯示 `待退`（`.refund-pending`）、`已退`（`.refund-done`）或 `不退`；團體帳維持 `可退稅`。
- **L1–L3 既有能力核對**：`儲存並再記一筆`（`.ledger-save-another-quiet`）、`其他資訊（選填）` 摺疊、金額旁即時換算 `#ledgerConvertedPreview` 均已於現行介面就緒並納入驗收（`L5` 依 Bar 裁定不施作）。
- **整理**：刪除 `shell/v221`，保留 `shell/v222–v224`；發布說明保留 `v220–v224`；擴充 `tests/browser/ui-polish.spec.js`。
- **線上核對與 tag**：PR [#251](https://github.com/nick80912-dev/ai-native-projects/pull/251)（`6ba654d`）與 Release PR [#252](https://github.com/nick80912-dev/ai-native-projects/pull/252)（`main` `044fa1b`）全綠合併；正式站 `sw.js` 為 `v224`、`shell/v224/index.html` SHA-256 與 `origin/main` 一致，`v222–v224` 為 200、`v221` 為 404；`production-tags` workflow 建立 `production-v224` → `044fa1b`。

## 2026-12-13 — v223 出發前住宿標示與行程待買提示（H2, P3，已上線 main，tag `production-v223`）
- **H2 出發前預覽對比與住宿標籤**：提升 `.pretrip-first-stop` 不透明度至 `.96`，並於出發前 `行程重點` 每日卡片右上方透過 `preTripDayHotelName()` 顯示當晚住宿膠囊（`🏨`）。
- **P3 行程站點待買提示**：`renderTripTimeline()` 透過 `nextStopBuyModel(it.id)` 檢查該站未買採買項目，有待買項目時於標籤列顯示可點擊的 `.trip-buy-badge`（`🛍 待買 N`），點一下直達該站採買清單；同步適配繪本主題樣式。
- **整理**：刪除 `shell/v220`，保留 `shell/v221–v223`；發布說明保留 `v219–v223`；擴充 `tests/browser/ui-polish.spec.js`（依 Bar 裁定僅施作 H2、P3）。
- **線上核對與 tag**：PR [#249](https://github.com/nick80912-dev/ai-native-projects/pull/249)（`c118c2d`）與 Release PR [#250](https://github.com/nick80912-dev/ai-native-projects/pull/250)（`main` `ff1e804`）全綠合併；正式站 `sw.js` 為 `v223`、`shell/v223/index.html` SHA-256 與 `origin/main` 一致，`v221–v223` 為 200、`v220` 為 404；`production-tags` workflow 建立 `production-v223` → `ff1e804`。

## 2026-12-13 — v222 設定頁備份檔案化與輔助說明瘦身（S1–S4, S6，已上線 main，tag `production-v222`）
- **S1 本機備份檔案下載與匯入**：`renderSettingsDataPage()` 新增「下載備份 (.json)」（`downloadPersonalStateFile()`）與「從檔案匯入」（`importPersonalStateFile()`），保留「複製備份 JSON」與「從 JSON 還原」作為備援。
- **S2 設定頁鎖定底層捲動**：開啟 `#settingsOverlay` 時為 `document.body` 加上 `.settings-overlay-open`（`overflow: hidden`），關閉時移除，消除手機雙捲軸與背景穿透。
- **S3 疑難排解異常提醒膠囊**：`settingsNavRow()` 支援 `.settings-row-summary.is-alert` 醒目膠囊，異常時於設定根頁一眼可見。
- **S4 主題頁同步顯示繪本插圖開關**：切至繪本主題時，`renderSettingsThemePage()` 同步提供 `#settingsThemeEhonArt` 開關。
- **S6 打包清除前阻擋預覽**：`tripEndLocalBlockerSummary()` 於按鈕上方預先提示待同步或未結清阻擋（已就緒時不佔版面）。
- **輔助說明字級統一 10px 與版面瘦身**：全站 `.settings-help`／`.diag-help`／`.ledger-spend-notes` 統一為 `10px`，並移除 `資料與版本` 頁與 `ⓘ` 重複的長段說明（`S5` 依 Bar 裁定不施作）。
- **整理**：刪除 `shell/v219`，保留 `shell/v220–v222`；發布說明保留 `v218–v222`；擴充 `tests/browser/ui-polish.spec.js`。
- **線上核對與 tag**：PR [#247](https://github.com/nick80912-dev/ai-native-projects/pull/247)（`49392b0`）與 Release PR [#248](https://github.com/nick80912-dev/ai-native-projects/pull/248)（`main` `c444a84`）全綠合併；正式站 `sw.js` 為 `v222`、`shell/v222/index.html` SHA-256 與 `origin/main` 一致，`v220–v222` 為 200、`v219` 為 404；`production-tags` workflow 建立 `production-v222` → `c444a84`。

## 2026-12-13 — v221 購物清單局部重繪與測試／文件瘦身（已上線 main，tag `production-v221`）
- **1-1 局部容器更新**：`renderShopResults()` 拆出 `#shopCardsHost`，後續篩選、搜尋或勾選想逛時僅原地更新 `#shopFilterBar` 按鈕狀態與 `#shopWantTotal`，不再重建上方地點列 DOM，徹底根除橫向捲動跳回問題。
- **1-2 單一來源前置**：岡山專用來源與 `builtin-snapshot.js` 維持現狀，待「仙台行」全數換機後整包執行 S4 移除。
- **二 測試瘦身**：合併 `ui-polish-v219.spec.js`＋`ui-polish-v220.spec.js` 為 [ui-polish.spec.js](tests/browser/ui-polish.spec.js)，並合併 `past-trips-v212/214/215.spec.js` 為 [past-trips.spec.js](tests/browser/past-trips.spec.js)（全數 121 支 Node 單元測試與 `v1–v12` 備份相容邏輯維持不動）。
- **三 文件瘦身**：將 `v190–v210`（2026-11-15 ～ 2026-12-07）原文封存至 `docs/archive/07_CHANGELOG-2026-11-15_to_2026-12-07.md`；將 `docs/ui-font-audit-2026-10-03.md` 移入 `docs/archive/`；清理 `tasks/backlog.md` 已結案劃線項目。
- **整理**：刪除 `shell/v218`，保留 `shell/v219–v221`；發布說明保留 `v217–v221`。
- **線上核對與 tag**：PR [#245](https://github.com/nick80912-dev/ai-native-projects/pull/245)（`04891f5`）與 Release PR [#246](https://github.com/nick80912-dev/ai-native-projects/pull/246)（`main` `1137178`）全綠合併；正式站 `sw.js` 為 `v221`、`shell/v221/index.html` SHA-256 與 `origin/main` 一致，`v219–v221` 為 200、`v218` 為 404；`production-tags` workflow 建立 `production-v221` → `1137178`。

## 2026-12-12 — v220 購物地點列固定與畫面細節打磨（V3, V6–V9，已上線 main，tag `production-v220`）
- **購物地點列固定不重置**:`renderShopResults()` 重繪前保存 `#shopFilterBar.scrollLeft` 並於重繪後立即還原，`setShopPlaceFilter()` 移除 `centerShopFilterChip()` 自動置中，點選上方任意地點膠囊後保持當前橫向位置不跳回第一個。
- **V3 分帳空狀態收合**:`#view-split .ledger-recent-list .empty-state` 內距收斂為 `14px 16px`，避免無消費紀錄時整頁仍出現多餘捲動。
- **V6 分帳 FAB 上移避讓**:`.ledger-fab` 底部距導覽列由 `+ 14px` 調高為 `+ 22px`，與「分帳」分頁頂部高亮線拉開距離。
- **V7 橫向捲動條右緣淡出**:`.daybar` 與 `.shop-filter` 加上右側 22px `mask-image` 漸層淡出提示。
- **V8／V9 文案與圖示微調**:成員確認文案改用全形括號 `紀錄（可切回原身分處理）。`；行程中機場／航班移動類別改顯示 `🛫 移動`。
- **整理**:刪除 `shell/v217`，保留 `shell/v218–v220`；發布說明保留 `v216–v220`；新增 `tests/browser/ui-polish-v220.spec.js`。
- **線上核對與 tag**：PR [#243](https://github.com/nick80912-dev/ai-native-projects/pull/243)（`9241185`）與 Release PR [#244](https://github.com/nick80912-dev/ai-native-projects/pull/244)（`main` `87d388a`）全綠合併；正式站 `sw.js` 為 `v220`、`shell/v220/index.html` SHA-256 與 `origin/main` 一致，`v218–v220` 為 200、`v217` 為 404；`production-tags` workflow 建立 `production-v220` → `87d388a`。

## 2026-12-12 — v219 全站彈窗手感與繪本主題統一拋光（U1–U3, U5，已上線 main，tag `production-v219`）
- **背景遮罩點擊關閉補齊（U1）**：為 `shoppingCompletedEditDialog`、`shoppingReleaseDialog`、`personalStateDialog`（複製備份 fallback 與匯入還原）、`ledgerDuplicateDialog`、`ledgerDeleteDialog`、`ledgerSettlementRejectDialog`、`ledgerReceiverSettleDialog` 等 7 個確認／備份彈窗補上遮罩點擊關閉（`event.target === overlay`），與全站其餘 modal 一致。
- **備份彈窗底色語意化（U2）**：將 `.state-dialog-overlay` 硬編碼背景 `rgba(247,245,238,.98)` 改為 `var(--paper)`，確保 7 套主題切換時底色一致。
- **繪本主題（Ehon）邊框補完（U3）**：為 `.shopping-choice-panel`、`.ledger-refund-edit`、`.state-dialog-overlay>.settings-panel` 補上 `html[data-theme="ehon"]` 專屬 `3px solid var(--ehon-ink)`、`border-radius:22px`、`box-shadow:none`，並為 `.state-dialog-copy` 補上 `2px` 描邊。
- **次要膠囊／切換鈕觸控目標升級（U5）**：在不更動既有單測鎖定元件的前提下，將 `.shopping-target-chips button`、`.shop-tag-btn`、`.shop-tag-reset`、`.store-add-list-btn`、`.shopping-done-views button`、`.ledger-recent-window button`、`.ledger-history-active-pill`、`.ledger-store-chip` 的 `min-height` 提升至 `30–36px`。
- **主題對比盤點（U4）**：盤點 7 套主題 token 與對比度，維持現狀。
- **線上核對與 tag**：PR [#241](https://github.com/nick80912-dev/ai-native-projects/pull/241)（`372a30d`）與 Release PR [#242](https://github.com/nick80912-dev/ai-native-projects/pull/242)（`main` `3e78ff1`）全綠合併；正式站 `sw.js` 為 `v219`、`shell/v219/index.html` SHA-256 與 `origin/main` 一致，`v217–v219` 為 200、`v216` 為 404；`production-tags` workflow 建立 `production-v219` → `3e78ff1`。

## 2026-12-12 — v218 分帳頁面與記帳體驗全面升級（F1–F7）

- **來源**:Bar 2026-12-11 審閱分帳頁面互動 Mockup 後核准實作 `F1–F7`（其中 `F5` 僅保留公式拆解、不加複製轉帳鈕；`F7` 改為最常記的 3 間店名膠囊）。
- **F1 明細遮罩關閉＋編輯／複製再記**:`openLedgerRecordDetail()` 與 `openLedgerInfoSheet()` 補點擊背景遮罩即關閉；明細底部補「編輯」（未鎖帳時）與「複製再記」（`duplicateLedgerRecord()` 自動帶入店名、類別、支付方式、分攤成員或代購對象並聚焦金額）。
- **F2 代購對象彙總展開與一鍵複製請款**:`openLedgerProxyPanel()` 每位對象可展開逐筆消費明細與金額，並附「複製明細」鈕（`copyLedgerProxyBill()`）產出可直接貼到 LINE 的請款清單。
- **F3 完整紀錄進階篩選＋可移除條件膠囊**:`filterLedgerHistory()` 與 `renderLedgerFullHistory()` 團體帳補「付款人（全部／我付的／成員）」與「僅看與我有關」，個人帳補特定「幫 XX」對象快篩；上方即時顯示可單顆移除的條件膠囊（`renderLedgerHistoryActivePills()`）。
- **F4 我的總花費日均＋類別佔比條與鑽取**:`renderMyTripSpendPanel()` 頂部補「日均花費／天」與個人／團體比例條；各類別補佔比色條並可點擊直跳完整紀錄套用該類別篩選（`openMyTripSpendCategory()`）。
- **F5 團體結算公式拆解**:`openSettlementBreakdownSheet()` 補「我先墊付 − 我分攤 − 已確認結清 = 目前淨額」公式拆解卡。
- **F6 列表單行備註＋首頁近 3 天切換**:`renderLedgerRecentRecord()` 顯示單行 `.ledger-recent-note` 備註；`renderSplit()` 在多日紀錄時提供 `最新一天` / `近 3 天` 切換（`selectRecentLedgerDateExpenses()`）。
- **F7 表單最常記 3 間店名快選**:`renderLedgerStoreField()` 透過 `ledgerTopFrequentStores(3)` 自動統計本趟最常記的 3 間店名膠囊，點一下直接填入。
- **整理**:刪除 `shell/v215`，保留 `shell/v216–v218`；發布說明保留 `v214–v218`；新增 `tests/browser/ledger-ux-v218.spec.js`。
- **線上核對與 tag**:PR [#239](https://github.com/nick80912-dev/ai-native-projects/pull/239)（`f60244c`）與 Release PR [#240](https://github.com/nick80912-dev/ai-native-projects/pull/240)（`main` `9cffd23`）全綠合併；正式站 `sw.js` 為 `v218`、`shell/v218/index.html` SHA-256 與 `origin/main` 一致，`v216–v218` 為 200、`v215` 為 404；`production-tags` workflow 建立 `production-v218` → `9cffd23`。

## 2026-12-11 — v217 採買頁面與清單全面升級（P2–P8，已上線 main，tag `production-v217`）

- **來源**:Bar 2026-12-11 審閱採買頁面與清單互動 Mockup（`P2–P8`，略過 `P1`）後核准實作與合併。
- **P2 商場快篩與擴大搜尋**:`renderShopResults()` 補上「⭐ 只看必逛」「🏷 只看免稅」快篩與重設鈕；`shopStoreMatches()` 擴充比對樓層、櫃位備註與必逛／免稅標籤。
- **P3 想逛店家一鍵加入採買**:在「想逛」分頁與展開的想逛框每列旁補「＋清單」（`storeWantRowWithAdd()`，保持 `.store-row` 原有無障礙 `role="checkbox"` 結構不動），點一下直接開採買新增表單並自動帶入該商場的行程站點（`shoppingStopRefForMall()`）與「店名 購買」備註提示。
- **P4 頁籤即時筆數與放寬對象篩選**:`renderShoppingListOverlay()` 待買／已買頁籤補即時筆數；`shoppingListTargetsFor()` 補入「自己」並置首；只要有 2 種以上對象即顯示對象快篩，搜尋框改為 ≥4 筆即顯示。
- **P5 照片縮圖預覽與一鍵放大**:新增本機 ObjectURL 縮圖快取（`hydrateShoppingPhotoThumbs()`）；卡片右側、新增／編輯表單與詳情頁直接顯示照片縮圖，點縮圖一次開大圖比對包裝；遺失附件維持原修復按鈕契約。
- **P6 已買頁最新排序與檢視切換**:`renderShoppingGroups()` 已買頁預設依 `completedAt` 由新到舊排序（`sortShoppingDoneItemsLatest()`），並新增「全部（最新）／依對象分組／僅未記帳」三段切換；依對象分組時每人分別列出所分配數量，方便回國分裝伴手禮與補記帳。
- **P7 採買備註／規格欄位（備份格式 v11 → v12）**:表單新增單行選填「備註／規格（最多 120 字）」，卡片顯示一行摘要、詳情顯示全文並納入搜尋；`PERSONAL_STATE_VERSION` 升為 `12`（`SUPPORTED=[1..12]`），v1–v11 舊備份自動補空字串，同步更新 `docs/personal-state-compatibility.md` 與還原矩陣測試。
- **P8 詳情背景遮罩關閉**:`openShoppingItemDetail()` 補點擊背景遮罩即關閉，對齊診斷面板手感。
- **整理**:刪除 `shell/v214`，保留 `shell/v215–v217`；發布說明保留 `v213–v217`；新增 `tests/browser/shopping-ux-v217.spec.js` 並更新個人備份 v12 單元測試。
- **線上核對與 tag**:PR [#237](https://github.com/nick80912-dev/ai-native-projects/pull/237)（`77eaa88`）與 Release PR [#238](https://github.com/nick80912-dev/ai-native-projects/pull/238)（`main` `193ffb3`）全綠合併；正式站 `sw.js` 為 `v217`、`shell/v217/index.html` SHA-256 與 `origin/main` 一致，`v215–v217` 為 200、`v214` 為 404；`production-tags` workflow 建立 `production-v217` → `193ffb3`。

## 2026-12-09 — v216 診斷面板優化（G1–G4，已上線 main，tag `production-v216`）

- **來源**:Bar 2026-12-09 審閱診斷面板實機截圖與 App 主 Icon 三風格候選後，裁定 App 主 Icon 維持現狀，核准執行診斷面板全數 4 項優化（`G1–G4`）。
- **G1 快速操作鈕**:新增「檢查 App 更新」（主動呼叫 `reg.update()` 並回報新版／最新狀態）與「立即重新同步」（僅進行中旅程顯示，完成後原地刷新診斷狀態）。
- **G2 關鍵執行狀態列**:`diagnosticTripModel()` 補上「連線與離線」（線上／離線 ＋ SW 離線就緒或有新版待重開）與「身分與空間」（成員名 ＋ 採買照片數／本機快取估算）。
- **G3 資料檢查完整展開**:`renderDiagnosticSummary()` 在資料檢查發現問題時提供可展開的 `<details class="diag-findings">` 完整清單，不再需先複製除錯報告才能看第二項以後。
- **G4 互動與視覺收尾**:點擊背景遮罩可關閉診斷面板；補上繪本（Ehon）主題 3px 墨灰粗邊框與山吹黃按鈕適配；頂欄 Logo 補桌機 `dblclick` 開啟；清除紀錄提示改為白話「紀錄已清除」。
- **整理**:刪除 `shell/v213`，保留 `shell/v214–v216`；發布說明保留 `v212–v216`；新增 `tests/browser/diagnostics-v216.spec.js` 並對齊 `tests/diagnostics-app-log.test.js`。
- **線上核對與 tag**:PR [#235](https://github.com/nick80912-dev/ai-native-projects/pull/235)（`612b482`）與 Release PR [#236](https://github.com/nick80912-dev/ai-native-projects/pull/236)（`main` `92b7cbb`）全綠合併；正式站 `sw.js` 為 `v216`、`shell/v216/index.html` SHA-256 與 `origin/main` 一致，`v214–v216` 為 200、`v213` 為 404；`production-tags` workflow 建立 `production-v216` → `92b7cbb`。

## 2026-12-08 — v215 過往旅程防自動退出與行程時間無感更新（已上線 main，tag `production-v215`）

- **來源**:Bar 2026-12-08 回報在已封存狀態檢視過往旅程一段時間後會自動退出，並確認進行中旅程不因背景重繪干擾閱讀與操作。
- **修正已封存狀態自動退出**:`tickClockNowLine()` 加入 `TripLifecycle.readState(localStorage).mode !== 'active'` 守衛，不再於已封存狀態每分鐘觸發 `renderToday()` → `renderInactiveHome()` 關閉設定頁與中斷 Google Drive；`pageshow` 監聽器在畫面已是 `trip-inactive` 時略過重複呼叫 `renderInactiveHome()`，切去開地圖再回 App 也不會退出過往旅程。
- **進行中旅程無感更新「現在」線**:`clockNowLineHtml()` 記錄 `data-line-at`；同一站段內每分鐘跳字改為原地只更新 `span.textContent`（不重建整個 `#view-today`／`#view-trip` DOM、不中斷選字／長按／捲動），僅跨站時才重繪；並新增 `hasBlockingOverlay()`，開啟設定／採買／記帳／診斷等彈窗時略過背景重繪。
- **整理**:刪除 `shell/v212`，保留 `shell/v213–v215`；發布說明保留 `v211–v215`；新增 `tests/browser/past-trips-stay-open-v215.spec.js`。
- **線上核對與 tag**:PR [#233](https://github.com/nick80912-dev/ai-native-projects/pull/233)（`1374749`）與 Release PR [#234](https://github.com/nick80912-dev/ai-native-projects/pull/234)（`main` `12d6e8a`）全綠合併；正式站 `sw.js` 為 `v215`、`shell/v215/index.html` SHA-256 與 `origin/main` 一致，`v213–v215` 為 200、`v212` 為 404；`production-tags` workflow 建立 `production-v215` → `12d6e8a`。

## 2026-12-08 — v214 封存旅程儀表板與分頁全面升級（D1–D4 / A1–A6 / N1–N2，已上線 main，tag `production-v214`）

- **來源**:Bar 2026-12-08 檢視封存旅程儀表板與各分頁 UI/UX，審閱互動 Mockup 後核准全數 12 項（`D1–D4`、`A1–A6`、`N1–N2`）。
- **D1 Hero 摘要格口徑對齊**:`renderPastTripSummary()` 四格改為統一兩行結構並可點擊跳轉；「個人帳」排除代購與下方圓餅圖口徑一致（副標註明筆數與代購筆數），「團體帳」補上我的分攤金額與參與筆數。
- **D2 圓餅圖日均＋付款分佈**:`renderPastTripDonut()` 中心顯示日均花費與天數；總覽補上個人帳付款方式比例條（`renderPastTripPayBar()`）。
- **D3 每日花費長條圖**:`renderPastTripDailyChart()` 依天呈現個人＋團體分攤花費、高亮最高花費日，點擊任一天直跳行程該天並展開當天花費明細。
- **D4 儀表板鑽取跳轉**:點擊 Hero 4 格直達對應分頁；點擊圓餅圖任一類別自動切往該類別花費較多之帳本（個人帳或團體帳）並套用篩選（含合併後的「其他」類別）。
- **A1–A2 行程頁優化**:`renderPastTripDayPanel()` 僅在有綁定地點 (`place`／`addr`) 時顯示地圖鈕；底部「這天的花費」改為可原地展開個人＋團體分攤明細與前往帳務捷徑。
- **A3–A4 帳務頁升級**:團體帳結算將「我」置頂高亮並標示應收／應付／已結清淨額，明細補店家名、「我分攤」標籤、未參與分攤降對比與備註，並支援類別篩選；個人帳新增代購對象小結（點對象篩選）、類別／僅代購／僅退稅快速篩選與單筆備註。
- **A5 採買頁升級**:「已買」分頁頂部新增已買已記帳合計（日圓＋折合台幣＋已關聯／未記帳項數），單列補台幣金額、採買備註與「未記帳」標籤。
- **A6 筆記頁升級**:既有筆記顯示 `建立日期 · 已修改 YYYY/MM/DD`；已有筆記且無草稿時預設收合新增輸入框（改以「＋ 新增回顧筆記」展開）。
- **N1–N2 導覽與框架**:5 分頁列（與非總覽頁簡稱列）改為 `.past-trip-sticky` 捲動置頂；「顯示原始資料」收斂至僅於總覽頁最底出現。
- **整理**:刪除 `shell/v211`，保留 `shell/v212–v214`；發布說明保留 `v210–v214`；新增 `tests/browser/past-trips-v214.spec.js` 並對齊 `past-trips*.spec.js`。
- **線上核對與 tag**:PR [#231](https://github.com/nick80912-dev/ai-native-projects/pull/231)（`c9e2a7f`）與 Release PR [#232](https://github.com/nick80912-dev/ai-native-projects/pull/232)（`main` `cfa4904`）全綠合併；正式站 `sw.js` 為 `v214`、`shell/v214/index.html` SHA-256 與 `origin/main` 一致，`v212–v214` 為 200、`v211` 為 404；`production-tags` workflow 建立 `production-v214` → `cfa4904`。

## 2026-12-08 — v213 日常操作手感與換旅程整理（S1/S3/T1/M1/M2/L1–L3，已上線 main，tag `production-v213`）

- **來源**:Bar 2026-12-08 檢視換旅程流程與各頁面操作邏輯後核准執行 `S1 + S3 + T1 + M1 + M2 + L1 + L2 + L3`（`S2` 暫緩、`S4` 維持已封存手機自動隔離、實體 `builtin-snapshot.js` 等全員換完仙台再移除）。
- **S1 封存完成不強制蓋頁**:`finishTripEnd()` 改為僅在帶有旅伴邀請連結（`readPendingJoin()`）時自動開啟「連接新旅程」，否則停在封存完成首頁讓使用者明確看到封存成功與「過往旅程」入口。
- **S3 連接預覽補分帳程式與收據辨識狀態**:`trip-source.js` 將既有 `info.scriptVersion`／`receiptRecognition` 透出至 `preview`，`renderConnectTripDetails()` 同步列出「分帳程式」與「收據辨識」狀態，不增加網路請求。
- **T1 今天頁清單全列可點擊**:`.today-list-row` 點擊時間或空白處也能直接跳行程頁（左側 `≡` 拖拉把手與地圖連結獨立不受影響）。
- **M1 採買清單搜尋與對象篩選**:項目 ≥ 6 項時顯示搜尋欄（原地更新不掉輸入焦點）與對象快速篩選 chip；關頁或切頁自動重設。
- **M2 已買未記帳批次捷徑**:「已買」分頁若有未關聯帳務的項目，頂端顯示「還有 N 項已買尚未記帳 → 一次記帳」，複用 `openShoppingMultiLedgerEntry()` 開啟多品項記帳。
- **L1 記帳表單防誤關**:新增記帳表單若已填金額／品項／店名／備註或附上收據照片，點 `×` 跳出確認對話框（空白表單照舊直接關閉，未改動之自動帶入採買品名不誤觸）。
- **L2 分帳完整紀錄清除搜尋鈕**:`#ledgerHistorySearch` 補上 `×` 一鍵清除鈕，對齊購物頁搜尋手感。
- **L3 首頁匯率膠囊直達設定**:無待同步紀錄時點擊分帳首頁匯率膠囊直接開啟「設定 → 帳務」調整匯率（有待同步時維持開啟待同步面板）。
- **整理**:刪除 `shell/v210`，保留 `shell/v211–v213`；發布說明保留 `v209–v213`；新增 `tests/browser/ux-v213.spec.js` 並補齊 `tests/trip-source.test.js`。
- **線上核對與 tag**:PR [#229](https://github.com/nick80912-dev/ai-native-projects/pull/229)（`87275c6`）與 Release PR [#230](https://github.com/nick80912-dev/ai-native-projects/pull/230)（`main` `edcd38c`）全綠合併；正式站 `sw.js` 為 `v213`、`shell/v213/index.html`／`trip-source.js` SHA-256 與 `origin/main` 一致，`v211–v213` 為 200、`v210` 為 404；`production-tags` workflow 建立 `production-v213` → `edcd38c`。

## 2026-12-07 — v212 過往旅程優化（P1–P9，已上線 main，tag `production-v212`）

- **來源**:Bar 2026-12-07 詢問旅程封存後點開過往旅程的可優化項目，確認採用全數 9 項（P1–P9）。
- **P1 摘要卡統計對齊**:`renderPastTripSummary()` 改用 `pastTripModel(archive)` 計算，團體帳只算有效正式支出（排除刪除／結算／身分註冊／`[TEST]`），個人帳改依封存成員篩選並扣實際退稅。
- **P2 退稅扣除一致與標示**:共用 `pastTripRecordNet()` 換算退稅；總覽補顯示「已扣退稅 -NT$…」，行程當天花費（`pastTripDaySpend`）與帳務個人帳每日小計同步扣除實際退稅，單筆紀錄加註「退稅 -¥…」標籤。
- **P3 過時提示文案修正**:團體帳頁尾改為「可點頁面最底『顯示原始資料』查看」。
- **P4 圓餅圖不再重複「其他」**:`pastTripPieSlices()` 超過 5 類且前五名已含「其他」時自動合併其餘類別金額，不重複顯示兩筆「其他」。
- **P5 採買分頁補齊團體帳金額**:`renderPastTripShopPanel()` 改依 `buy-to-ledger` 現行規則解析最後一筆未解除關聯，同時查個人帳與團體帳（含 `replacesRecordId` 取代紀錄）並防重複加總。
- **P6 Drive 列表按需載入與排序**:`trip-drive.js` 的 `upsertPrepared()` 寫入 UTF-8 安全長度內的 `trippilot_trip_name`／`trippilot_start_date`／`trippilot_end_date`／`trippilot_archived_at`；過往旅程清單依出發日由新到舊排序，有新屬性的封存檔點開才下載並支援失敗重試，無新屬性的舊封存自動降級相容。
- **P7 筆記草稿保留與顯示旅途紀錄**:新增回顧筆記草稿存於 `pastTripView().newDraft`，跨分頁不遺失、送出成功後清空；封存含 `travelNotes` 時於筆記頁下方唯讀顯示「旅途中的紀錄」。
- **P8 行程頁地圖捷徑與等寬時間**:`.past-trip-time` 補 `tabular-nums`，各站與當晚住宿卡片補上 Google Maps 圖示捷徑（相容繪本主題）。
- **P9 切頁自動捲回頂端**:切換過往旅程分頁／進入或退出旅程時自動將 `.settings-panel` 捲回頁首。
- **整理**:刪除 `shell/v209`，保留 `shell/v210–v212`；發布說明保留 `v208–v212`；新增 `tests/browser/past-trips-v212.spec.js` 與 `tests/trip-drive.test.js` metadata 測試。
- **線上核對與 tag**:PR [#227](https://github.com/nick80912-dev/ai-native-projects/pull/227)（`1849f53`）與 Release PR [#228](https://github.com/nick80912-dev/ai-native-projects/pull/228)（`main` `ab8616d`）全綠合併；正式站 `sw.js` 為 `v212`、`shell/v212/index.html`／`trip-drive.js` SHA-256 與 `origin/main` 一致，`v210–v212` 為 200、`v209` 為 404；`production-tags` workflow 建立 `production-v212` → `ab8616d`。

## 2026-12-07 — v211 捲動更順與移除內嵌重複程式（Tier 2：A3 + B2，已上線 main，tag `production-v211`）

- **來源**:Bar 2026-12-07 核准執行 Tier 2 優化（`A3`＋`B2`；純幕後效能與程式去重複，畫面與資料規格不變）。
- **A3 捲動監聽 passive 化**:`closeShoppingItemActions`、`closeLedgerRecordActions` 改為 `{capture:true, passive:true}`，`.totop` 捲動監聽改為 `{passive:true}`，減少 iPhone Safari 滑動等待。
- **B2 消除雙份內嵌 `schema.js`／`validator.js`**（⭐ ADR 0016 v211 增補）:`shell/v211/index.html` 移除重複內嵌的 548 行（27 KB）`schema.js` 與 `validator.js`，改直接以 `<script src="schema.js"></script>`／`<script src="validator.js"></script>` 載入 SW `SHELL` 原先即快取的獨立檔（root v110 bridge 不動）；同步更新 `tools/check-doc-titles.js` 規則 6、`tests/schema-types.test.js`、`tests/atomic-sheet-sync.test.js`。
- **清理**:修正 `sw.js` 頂部過時註解 `shell/v143/` → `shell/<version>/`；刪除 `shell/v208`，保留 `shell/v209–v211`；發布說明保留 `v207–v211`。
- **線上核對與 tag**:PR [#225](https://github.com/nick80912-dev/ai-native-projects/pull/225)（`fc5e6c5`）與 Release PR [#226](https://github.com/nick80912-dev/ai-native-projects/pull/226)（`main` `87016bd`）全綠合併；正式站 `sw.js` 為 `v211`、`shell/v211/index.html`／`schema.js`／`validator.js` SHA-256 與 `origin/main` 一致，`v209–v211` 為 200、`v208` 為 404；`production-tags` workflow 建立 `production-v211` → `87016bd`。

## 更早的紀錄

- 2026-11-15（v190）到 2026-12-07（v210 上線）的紀錄已原文搬到 [`docs/archive/07_CHANGELOG-2026-11-15_to_2026-12-07.md`](docs/archive/07_CHANGELOG-2026-11-15_to_2026-12-07.md)（2026-12-13）。
- 2026-11-01（v177 上線）到 2026-11-14（v178–v189 手機審查通過）的紀錄已原文搬到 [`docs/archive/07_CHANGELOG-2026-11-01_to_2026-11-14.md`](docs/archive/07_CHANGELOG-2026-11-01_to_2026-11-14.md)(2026-11-21)。
- 2026-10-16(v157)到 2026-10-31(v177)的紀錄已原文搬到 [`docs/archive/07_CHANGELOG-2026-10-16_to_2026-10-31.md`](docs/archive/07_CHANGELOG-2026-10-16_to_2026-10-31.md)(2026-11-12)。
- 2026-07-03（基礎版）到 2026-10-15（v156 正式發布）的紀錄已原文搬到 [`docs/archive/07_CHANGELOG-2026-07-03_to_2026-10-15.md`](docs/archive/07_CHANGELOG-2026-07-03_to_2026-10-15.md)（Bar 2026-11-09 選「版本紀錄瘦身」），內容未改。
