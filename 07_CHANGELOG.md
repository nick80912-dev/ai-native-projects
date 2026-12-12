# 07 版本紀錄

## 2026-12-12 — v220 購物地點列固定與畫面細節打磨（V3, V6–V9）
- **購物地點列固定不重置**:`renderShopResults()` 重繪前保存 `#shopFilterBar.scrollLeft` 並於重繪後立即還原，`setShopPlaceFilter()` 移除 `centerShopFilterChip()` 自動置中，點選上方任意地點膠囊後保持當前橫向位置不跳回第一個。
- **V3 分帳空狀態收合**:`#view-split .ledger-recent-list .empty-state` 內距收斂為 `14px 16px`，避免無消費紀錄時整頁仍出現多餘捲動。
- **V6 分帳 FAB 上移避讓**:`.ledger-fab` 底部距導覽列由 `+ 14px` 調高為 `+ 22px`，與「分帳」分頁頂部高亮線拉開距離。
- **V7 橫向捲動條右緣淡出**:`.daybar` 與 `.shop-filter` 加上右側 22px `mask-image` 漸層淡出提示。
- **V8／V9 文案與圖示微調**:成員確認文案改用全形括號 `紀錄（可切回原身分處理）。`；行程中機場／航班移動類別改顯示 `🛫 移動`。
- **整理**:刪除 `shell/v217`，保留 `shell/v218–v220`；發布說明保留 `v216–v220`；新增 `tests/browser/ui-polish-v220.spec.js`。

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

## 2026-12-07 — v210 已上線 main，tag `production-v210`

- PR [#222](https://github.com/nick80912-dev/ai-native-projects/pull/222)（v210 `#1–#9`）與 PR [#223](https://github.com/nick80912-dev/ai-native-projects/pull/223)（Tier 1 整理與 3-shard CI）全綠合併進 `dev`（`a7e5725`）；Release PR [#224](https://github.com/nick80912-dev/ai-native-projects/pull/224) 全綠合併進 `main`（`61eb002`）。
- **線上核對**:正式站 `sw.js` 為 `SW_VERSION='v210'`、`Cache-Control: no-cache,no-store,must-revalidate`；`shell/v210/index.html` 與 `origin/main` SHA-256 完全一致；`v208–v210` 為 200、`v207` 為 404；安全標頭正常。
- **tag**:`production-tags` workflow 建立 `production-v210` → `61eb002`，並刪除舊分支 `claude/trusting-pascal-bld58l`。

## 2026-12-07 — Tier 1 工程整理（CI 3-shard 並行、雜檔防線與活文件對齊）

- **來源**:Bar 2026-12-07 核准先執行純 Tier 1 優化（`A1`、`A2`、`B1`；不動 App Shell 與 SW，免升版）。
- **A1 雜檔清理與防線**:刪除 v207 誤提交的 0-byte `.err` 檔；`tools/check-doc-titles.js` 規則 7 新增攔截 `.err` 與 `*.tmp`／`*.bak`。
- **A2 活文件與升版工具對齊**:`tools/bump-version.js` 的 `KEEP_FILES` 補入 `10_FOLDER_STRUCTURE.md`；對齊 `10_FOLDER_STRUCTURE.md`（保留範圍 `v208 起`）、`01_PROJECT.md`（六組主題）、`16_OPS_PLAYBOOK.md`（錨點 `production-v209`）與 `.ai-manifest.json`（個人備份 `v11`）。
- **B1 CI 加速**:`.github/workflows/qa.yml` 的 `browser-qa` 改以 Playwright 原生 `--shard=1/3..3/3` 三路並行（維持單機 `workers:1`、零 retry、失敗截圖依 shard 分開保存）。

## 2026-12-07 — v210 主題與旅途畫面更順眼

- **來源**:Bar 2026-12-06 請團隊盤點現行樣式、圖示與主題後提出 9 項建議，並於 2026-12-07 看過互動式 Before／After 示意頁後核准 `#1–#9` 全數採用（`#4` 選方案 A、`#6` 額外加上時間對齊參考線）。
- **#1 象牙靛主動作色**（ADR 0008 v210 增補）:`[data-theme="ivory"]` 的 `--t-action` 由 `#800000` 改為靛藍 `#264270`（`--t-select-bg` 改 `#dce5f2`），消除與固定刪除紅 `#8c1d2c` 撞色問題，白字與紙面對比皆達 WCAG AAA。
- **#2 採買＋鈕與預覽卡一致**:`.shopping-add-button` 同步改用 `--sea`（繪本維持 `--ehon-coral`）；設定頁主題小卡區分主按鈕圓點（`--t-action`）與強調色條（`--t-accent`）。
- **#3 地圖圓鈕防呆與繪本化**:`.tl-map`／`.today-next-map` 在 `color-mix()` 前補上 `var(--line-soft)` 舊裝置 fallback；繪本主題改為山吹黃底＋`1.5px` 墨框。
- **#4 主題去地名化**:顯示名稱改為 `海洋藍`、`象牙靛`、`藤紫`、`杉林綠`、`焙茶暖`、`繪本和紙`（`THEME_IDS` 不變，相容既有本機設定與備份）。
- **#5 回到頂部鈕改 inline SVG**:`#totop` 由文字 `↑` 換成 `.app-icon` 線條箭頭並補上 `aria-label="回到頂部"`。
- **#6 今天頁清單時間對齊**:`.today-list-time` 補 `font-variant-numeric:tabular-nums` 與右側淡色垂直分隔線（繪本主題於時間膠囊與內容間補淡虛線）。
- **#7 現在線與進行中強調**:`clock-now-line` 加圓點（今天頁在左側、行程頁落在時間軸線上）；正在進行的站加 `.clock-current` 淡底＋左側強調線與「進行中」標籤。
- **#8 底部目前分頁圖示淡填色**:四個 Tabbar SVG 加入 `.tab-fill`，目前分頁補淡主色填底（繪本搭淡珊瑚粉）。
- **#9 主題設定頂端即時預覽**:`renderSettingsThemePage()` 頂端新增即時迷你預覽卡，點選主題當下即可檢視頂欄、行程卡、交通標籤與按鈕效果。
- **整理**:刪除 `shell/v207`，保留 `shell/v208–v210`；發布說明保留 `v206–v210`。

## 2026-12-06 — v209 文字更清楚（已上線 main，tag `production-v209` → `7162bb3`）

- **來源**:Bar 2026-12-06 貼來 Gemini 的兩階段重構建議問我的看法。我對照 repo 後回報:多數依據舊版(v155)與錯誤檔名,其中 CI 5 分鐘上限、改台北時區、CI 自動重試會讓 CI 壞掉或藏住錯誤;建議只留四項。Bar「1、2、3、4 都做,先截圖」,看過示意圖後第 4 項(下一站複製地址與預約編號,需新增試算表欄位)不做。
- **1 CI**:`qa.yml` 的 browser-qa 失敗時用 `actions/upload-artifact@v4` 上傳 `test-results/`(截圖與 trace),保留 7 天。
- **2 對比度**:新增瀏覽器測試 `theme-contrast-v209`,量六個主題 × 七個主要畫面(今天、行程、購物、團體帳、個人帳、記帳、設定)所有文字的對比;v208 有 23 種文字未達 WCAG AA,v209 為 0。修法:海洋／象牙／藤紫／杉林的 `--t-ink-faint` 調深(#626f74／#697281／#736b7d／#606f64);新增 `--t-accent-ink`／`--coral-ink`(海洋 #bf431f、象牙 #be4c0d、杉林 #b74b23,其他主題同原色),所有 `color:var(--coral)` 與白字的珊瑚色底改用它,大面積珊瑚色不變;日期鈕未選中改純白字、底色 rgba(0,0,0,.16);`.tag.food`／`.tag.stay` 字色調深。茶色、繪本原本就達標。
- **3 等寬數字**:摘要卡金額與匯率、結算金額、全部紀錄小計、退稅與修正金額、金額輸入框等補上 `font-variant-numeric:tabular-nums`(放在樣式表最後,避免按鈕的 `font:inherit` 蓋掉)。
- **整理**:刪除 `shell/v206`,留 v207–v209;發布說明保留 v205–v209。

## 2026-11-22 — v208 已上線 main，tag `production-v208`

- PR [#218](https://github.com/nick80912-dev/ai-native-projects/pull/218) 全綠後合併進 `dev`(`876b0c9`);PR [#219](https://github.com/nick80912-dev/ai-native-projects/pull/219) 五項檢查全綠,以 merge commit 合併進 `main`(`ce0db88`)。
- **線上核對**:正式站 `sw.js` 為 `SW_VERSION='v208'`;全新 Chromium `APP_VERSION` v208、只剩 `okayama-trip-v208` 快取、發布說明「今天與行程頁看得出「現在」」、`clockStopState` 存在、`toggleTodayListDone` 已移除、主題 6 個、備份格式 11、無 pageerror;線上 `shell/v208/index.html` 與 `origin/main` 位元組相同;v206／v207 仍 200,v205 為 404。
- **tag**:production-tags workflow 建立 `production-v208` → `ce0db88`。
- 回滾:依 `16_OPS_PLAYBOOK.md` §A1 Publish `commit_ref` = `c8198a9`(`production-v207`)的部署,再往前 bump。

## 2026-11-22 — v208 今天與行程頁看得出「現在」

- **來源**:Bar 2026-11-22 問今天頁與行程頁的建議。看了清單模式(預設)的實際畫面後,Bar 說旅途中其實沒在按「完成」;改成依時鐘顯示,Bar 選 1–5、R2、R3,L4(把 ≡ 收進「調整順序」)不做,另要求「下一站」標籤放站名右邊、行程頁地圖圖示再小一點並調整樣式。
- **1**:清單模式拿掉「完成」鈕;完成／跳過只留在卡片模式(`toggleTodayListDone`、`refocusTodayListDone` 與對應樣式刪除)。卡片模式打過的完成紀錄,清單模式仍會變淡顯示。
- **2**:今天頁上方小卡由「完成 x/14」改成「下一站 時間 站名」(沒有下一站時顯示「共 N 站」)。
- **3**:新增 `clockStopState`:依實際順序(含今天頁拖拉)找第一個開始時間還沒到的站當下一站,「現在 HH:MM」線畫在它前面;它前一站是正在進行(不變淡),更前面的變淡;沒寫時間的站沿用前一站的時間。不寫任何完成紀錄、不自動略過(v192 規則不變)。「現在」線每 30 秒檢查、分鐘變了才重畫(頁面看得見、清單模式、沒在拖拉時)。
- **4**:下一站多一行交通時間(`tripStopDrive`)與地圖鈕;拖拉過順序時只留地圖(試算表的交通時間可能是別段路)。
- **5**:行程頁(清單模式的今天)同樣畫「現在」線與「下一站」,照今天頁拖拉後的順序,並顯示「已依今天頁調整順序(只在這支手機)· 恢復原順序」;從別的分頁點「行程」直接捲到「現在」線(新導航意圖 `trip-clock-now`,不加定位外框)。拖拉後若下一列比這站早,不畫「～結束時間」。
- **R2**:行程頁日期標題只留「共 N 站」(上排日期鈕已有第幾天與日期;`aria-label` 保留)。
- **R3**:地圖改成 34px 圓形圖示鈕(讀屏仍唸「在地圖上看」);Bar 從 6 種樣式選 B:不要框線、淡淡的主題色底,今天頁下一站的地圖鈕同一套;拿掉 ▾,原本的展開鈕鋪滿卡片頭,點整張卡片頭就展開。
- **測試**:瀏覽器 `today-list-v192` 改寫並新增依時鐘、拖拉後的下一站、行程頁捲到現在與 R2/R3;`view-context` 改為確認清單沒有「完成」、站名可用鍵盤打開;`trip-progress-persistence` 拿掉清單「完成」鍵的鍵盤失敗測試(功能移除,卡片模式的寫入失敗仍由 rollback 測試涵蓋)。
- **整理**:刪除 `shell/v205`,留 v206–v208;發布說明保留 v204–v208。

## 2026-11-21 — v207 已上線 main，tag `production-v207`

- PR [#216](https://github.com/nick80912-dev/ai-native-projects/pull/216) 全綠後合併進 `dev`(`3da61df`);PR [#217](https://github.com/nick80912-dev/ai-native-projects/pull/217) 五項檢查全綠(dev push 不再跑 CI 後的第一次),以 merge commit 合併進 `main`(`c8198a9`)。
- **線上核對**:正式站 `sw.js` 為 `SW_VERSION='v207'`;全新 Chromium `APP_VERSION` v207、只剩 `okayama-trip-v207` 快取、發布說明「專案整理」、`diagnosticGraceEndLabel` 已不存在、主題 6 個、備份格式 11、無 pageerror;線上 `shell/v207/index.html` 與 `origin/main` 位元組相同;v205／v206 仍 200,v204 為 404。
- **tag**:production-tags workflow 建立 `production-v207` → `c8198a9`。
- 回滾:依 `16_OPS_PLAYBOOK.md` §A1 Publish `commit_ref` = `aa2362c`(`production-v206`)的部署,再往前 bump。

## 2026-11-21 — v207 專案整理

- **來源**:Bar 2026-11-21 要求檢查專案可優化的地方,我列 6 項,Bar「1、2、3、4、6 都做」(第 5 項 Apps Script 端點加密碼不做)。
- **1 升版工具進 repo**:新增 `tools/bump-version.js`(`--check` 只檢查;不加參數就 vN→vN+1:複製 shell、改路徑、推保留範圍、更新雜湊與發布說明視窗、刪最舊一代、換 BUILTIN 標記),與單元測試 `tests/bump-version.test.js`;`16_OPS_PLAYBOOK.md` 加「升一版」段。v207 就是用它升的。順帶發現舊的手動腳本從 v203 起漏改保留範圍文字(文件停在 v200),已改正:`tasks/current.md`「目前 v205 起」、ADR 0019「目前為 v205–v207」。
- **2 CI 不重複跑**:`qa.yml` 拿掉 dev push 觸發,只留 PR 與 main push;同一份程式在 PR 上已經跑過。發布 PR(dev→main)的檢查從 7 項變 5 項。
- **3 岡山舊程式(安全的部分)**:診斷面板拿掉已過期的「岡山保護期」列(`diagnosticGraceEndLabel` 與篩選);開機的 legacy-grace 分支與 `TripSource.LEGACY_GRACE_UNTIL` 保留,因 Bar 的手機仍連著岡山、v205/v206 shell 仍在用。內建行程等岡山專用程式等所有手機換到仙台後再拿。
- **4 CSS 整理**:刪除 24 條被後面同選擇器、同條件的相同屬性覆蓋掉的宣告;6 個主題 × 20 個畫面共 120 張截圖前後逐像素比對 0 差異。
- **6 文件精簡**:`07_CHANGELOG.md` 2026-11-01～11-14 的 31 筆原文移到 `docs/archive/07_CHANGELOG-2026-11-01_to_2026-11-14.md`;`tasks/current.md` 改寫成條列並更新到 v206 上線。
- **測試**:瀏覽器 `diagnostics-app-log` 改為確認保護期列不存在;新增單元 `bump-version`。
- **整理**:刪除 `shell/v204`,留 v205–v207;發布說明保留 v203–v207。

## 2026-11-20 — v206 已上線 main，tag `production-v206`

- PR [#214](https://github.com/nick80912-dev/ai-native-projects/pull/214) 全綠後合併進 `dev`(`da7ba86`);PR [#215](https://github.com/nick80912-dev/ai-native-projects/pull/215) 七項檢查全綠,以 merge commit 合併進 `main`(`aa2362c`)。
- **線上核對**:正式站 `sw.js` 為 `SW_VERSION='v206'`;全新 Chromium `APP_VERSION` v206、發布說明「分帳列表更精簡」、無 pageerror;線上 `shell/v206/index.html` 與 `origin/main` 位元組相同;v204／v205 仍 200,v203 為 404。
- **tag**:production-tags workflow 建立 `production-v206` → `aa2362c`。
- 回滾:依 `16_OPS_PLAYBOOK.md` §A1 Publish `commit_ref` = `67af8e0`(`production-v205`)的部署,再往前 bump。

## 2026-11-20 — v206 分帳列表更精簡

- **來源**:Bar 2026-11-20 傳手機截圖,團體帳列表一筆的第二行擠了分類、「哈囉祺付款・4 人分攤」「PN 代記」「已鎖帳」,分類被擠成「··」,「已鎖帳」壓到台幣金額。我提 4 項,Bar「1-3 都做,4 收進明細」;看圖後要求分類名稱保留。
- **1**:列表不再標「已鎖帳」(全團結清後每筆都鎖帳);點開明細仍有鎖帳說明與「查看不可改寫歷史」。
- **2**:分類名稱保留,但改放在店名前面(`🍜 餐飲 · 店名`),窄螢幕省略的是店名。
- **3**:付款標籤縮短:「X付款 · N 人分攤」→「X付 · N 人」、「我付款 · 全員分攤」→「我付 · 全員」;多品項「X付款 · 分攤依品項」→「X付 · 依品項」。
- **4**:「X 代記」從列表移到點開後的明細(新列「代記:X 幫忙記的」),明細的備註同時拿掉〔X 代記〕標記避免重複。
- **測試**:單元 `ledger-dashboard`、`ledger-225`、`ledger-list-actions`;瀏覽器 `data-observability`、`proxy-recording-v157`。
- **整理**:刪除 `shell/v203`,留 v204–v206;發布說明保留 v202–v206。

## 2026-11-19 — v205 已上線 main，tag `production-v205`

- PR [#212](https://github.com/nick80912-dev/ai-native-projects/pull/212) 全綠後合併進 `dev`(`3faf4cd`);PR [#213](https://github.com/nick80912-dev/ai-native-projects/pull/213) 七項檢查全綠,以 merge commit 合併進 `main`(`67af8e0`)。
- **線上核對**:正式站 `sw.js` 為 `SW_VERSION='v205'`;全新 Chromium `APP_VERSION` v205、只剩 `okayama-trip-v205` 快取、發布說明「連接新旅程更順」、`TripSource.inviteLink` 與邀請頁存在、`SCRIPT_VERSION_REQUIRED` 為 `2026-11-19`、無 pageerror;線上 `shell/v205/index.html` 與根目錄 `trip-source.js` 皆與 `origin/main` 位元組相同;v203／v204 仍 200,v202 為 404。
- **Apps Script**:Bar 2026-11-19 已在「仙台行」試算表貼上新版並部署;`?action=info` 回 `scriptVersion:'2026-11-19'`、`receiptRecognition:true`、`ledgerHeaderOk:true`。該表 TripConfig 的 Trip ID 尚空、Trip Name／日期仍是岡山,待 Bar 填。
- **tag**:production-tags workflow 建立 `production-v205` → `67af8e0`。
- 回滾:依 `16_OPS_PLAYBOOK.md` §A1 Publish `commit_ref` = `a4ad8fd`(`production-v204`)的部署,再往前 bump。

## 2026-11-19 — v205 連接新旅程更順

- **來源**:Bar 2026-11-19 問連接新旅程的優化建議,我列 9 項;第 8 項(整理下一趟試算表)Bar 已自己完成,其餘選 1、2、3、5、6、7。看過截圖後 QR code 選「先不做」(下載來的第三方 QR 程式在工作環境裡不允許執行;邀請連結＋手機分享已夠用),第 7 項的 Apps Script 由 Bar 自己貼上部署。
- **1 邀請旅伴**:設定「資料」新增「邀請旅伴」(`TripSource.inviteLink`,`/?join=<發布 ID>`),可分享(手機的分享選單,例如 LINE)或複製。旅伴點開:開機讀 `?join=` → 存 `tp_join_pending`(7 天,清除旅程時保留)→ 清掉網址參數 → 打開「連接新旅程」;已清除的手機直接帶入並自動檢查。貼上邀請連結本身也接受。
- **2 清除後直接連接**:還在上一趟時連接頁有「前往清除並打包」;清除完成直接打開連接頁。
- **3 上一趟的名字**:`tp_last_member`(清除旅程時保留)。新旅程還沒選身分時,名字在名單上就直接問「這趟也是嗎?」,不在就預填新增欄。
- **4 預覽**:多列當地幣別、匯率、結算幣別,以及天氣地區／行前清單／航班有沒有。
- **5 選填分頁依名稱找**:讀 Google 的 `pubhtml?headers=false` 分頁清單(`TripSource.parseSheetTabs`),「天氣地區」「行前清單／行前確認」「航班」在 TripConfig GID 沒填時自動使用;快取 `trip_sheet_tabs`(6 小時)。已確認正式 Google 回應帶 CORS 且讀得到岡山表的分頁清單。
- **6 一次列出全部問題**:`inspect` 收集所有 TripConfig 與 Apps Script 錯誤(第一個錯的 code 照舊),畫面列出「試算表有 N 個地方要修」;匯率未填、Apps Script 舊版、收據辨識未設定列為提醒,不擋連接。
- **7 Apps Script**:`ledger-sync.gs` 加 `SCRIPT_VERSION='2026-11-19'`,`?action=info` 另回 `scriptVersion` 與 `receiptRecognition`(只回有沒有 `GEMINI_API_KEY`,不回金鑰);App 版本較舊或沒回報時提醒更新。
- **測試**:單元 `trip-source`(多問題、版本與金鑰提醒、分頁清單、邀請連結)、`apps-script-settings`、`weather-regions`;新增瀏覽器 `connect-trip-v205`(邀請連結自動檢查、還在旅程中、一次列出問題)。
- **整理**:刪除 `shell/v202`,留 v203–v205;發布說明保留 v201–v205。

## 2026-11-19 — v204 已上線 main，tag `production-v204`

- PR [#210](https://github.com/nick80912-dev/ai-native-projects/pull/210) 全綠後合併進 `dev`(`e03013d`);PR [#211](https://github.com/nick80912-dev/ai-native-projects/pull/211) 七項檢查全綠,以 merge commit 合併進 `main`(`a4ad8fd`)。
- **線上核對**:正式站 `sw.js` 為 `SW_VERSION='v204'`;全新 Chromium `APP_VERSION` v204、只剩 `okayama-trip-v204` 快取、發布說明「配色與按鈕整理」、主題 6 個且 `normalizeThemeId('mist')==='ocean'`、無 pageerror;線上 `shell/v204/index.html` 與 `origin/main` 位元組相同;v202／v203 仍 200,v201 為 404。
- **tag**:production-tags workflow 建立 `production-v204` → `a4ad8fd`。
- 回滾:依 `16_OPS_PLAYBOOK.md` §A1 Publish `commit_ref` = `5900e84`(`production-v203`)的部署,再往前 bump。

## 2026-11-19 — v204 配色與按鈕整理

- **來源**:Bar 2026-11-19 要主題配色與按鈕樣式的優化建議,我列 9 項並附 7 主題 × 6 畫面對照,Bar 選 1、2、3、5、6、7、8 並把 4 改成「合併成一個」;看過對照圖後第 5 項(小字放大到 12px)不要,其他確認。
- **1 開關**:設定頁開關關閉時一律淺色(原本繪本主題的線條色是深墨,關閉看起來像打開);繪本關閉白底、打開若竹綠。
- **2 主要按鈕同一色**:`--action-cta-bg` 改用 `--t-action`,儲存、分帳的＋與導航都是主題主色;橘色等強調色只留給時間標籤與提醒。
- **3 完成**:卡片模式的「完成」由固定的 `--green` 改成主題主色 `--sea`。
- **4 主題合併**:霧藍併入海洋,主題剩 6 個。`THEME_MERGED={mist:'ocean'}`:舊手機存的 mist 開啟時直接換成 ocean 並存回去,不記成未知主題。
- **6 中文標籤**:「TODAY · DAY 3」→「今天 · 第 3 天」、「NEXT STOP」→「下一站」、行程頁「Day 1」→「第 1 天」;購物分組、下拉選單、過往旅程與明日預覽的天數一起改,字距由 .14em 收成 .04em。
- **7 次要按鈕**:「儲存並再記一筆」(記帳與採買)改成框線按鈕。
- **8 繪本細框**:外層卡片保留粗框,卡片內的按鈕、輸入框改 1.5px,設定列的按鈕拿掉陰影。
- **測試**:`theme-system`、`help-note-style`(6 個主題)、`home-simplification`、`render-note`、`shopping-list` 跟著新文字與顏色改;霧藍合併有單元測試。
- **整理**:刪除 `shell/v201`,留 v202–v204;發布說明保留 v200–v204。

## 2026-11-19 — v203 已上線 main，tag `production-v203`

- PR [#208](https://github.com/nick80912-dev/ai-native-projects/pull/208) 在 head `c2eb789` 全綠後合併進 `dev`(`36f484a`);途中 CI 的 Chromium 159 讓 `today-live-info` 讀到 `flow-end`(等同 flex-end),測試改成兩者都接受並保留右緣對齊檢查;`view-context` 也改成等兩個畫格再讀位置。PR [#209](https://github.com/nick80912-dev/ai-native-projects/pull/209) 七項檢查全綠,以 merge commit 合併進 `main`(`5900e84`)。
- **線上核對**:正式站 `sw.js` 為 `SW_VERSION='v203'`;全新 Chromium `APP_VERSION` v203、只剩 `okayama-trip-v203` 快取、發布說明「診斷面板修正與健檢」、無 pageerror;線上 `shell/v203/index.html` 與 `origin/main` 位元組相同;v201／v202 仍 200,v200 為 404;回應標頭已有 `x-content-type-options: nosniff`、`referrer-policy`、`x-frame-options: DENY`、`frame-ancestors 'none'`。
- **tag**:production-tags workflow 建立 `production-v203` → `5900e84`。
- 回滾:依 `16_OPS_PLAYBOOK.md` §A1 Publish `commit_ref` = `0a76c46`(`production-v202`)的部署,再往前 bump。

## 2026-11-19 — v203 診斷面板修正與健檢

- **來源**:Bar 2026-11-19「點開診斷面板後滑動畫面,後方頁面會跟著滑動」。
- **原因**:診斷面板是蓋在頁面上的固定層,在暗底上滑、或面板內捲到底後,捲動會傳到後面的整頁。
- **修正**:打開時在 `html`／`body` 加 `diag-open`(`overflow:hidden`),關閉時移除;暗底 `touch-action:none`、`overscroll-behavior:contain`,面板內容 `touch-action:pan-y` 照常捲動。關閉後後面頁面維持原位置、可再捲動。
- **測試**:新增瀏覽器 `diagnostics-scroll-lock`(修正前 scrollY 200 → 689,修正後不變)。
- **健檢(Bar「A-F 都做」)**:
  - **A** CI 的 Node 20(2026-04 停止維護)→ 22。
  - **B** `@playwright/test` 1.62.0 → 1.65.1(Chromium 159)。本機較新 Chromium 才會失敗的 7 項都是測試寫法問題,已修:`view-context` 捲動前先等畫格(switchView 在下一個畫格才還原位置);`sw-update-cache` 改用 context 層 route 攔 SW 主程式;`trip-connect` 重新載入後等 App 起來再讀;`personal-ledger-export` 的檔名是本機缺 UTF-8 語系造成(Chromium 遇到非 ASCII 檔名改成 download),App 與手機不受影響。
  - **C** `netlify.toml` 全站加 `X-Content-Type-Options: nosniff`、`Referrer-Policy: strict-origin-when-cross-origin`、`X-Frame-Options: DENY`、`frame-ancestors 'none'`(`pwa-shell` 測試守著)。
  - **D** 刪除 23 個 App 已不呼叫的函式(約 7.9 KB),測試改測 App 實際在用的路徑(例如編輯權限改測 `assertCanEditLedgerRecord`、自動略過改用 `setItemCompletion(...,'auto-skip')`)。另有 4 個看似沒用的其實是具名事件監聽器,保留。
  - **E** 行程卡片、下一站按鈕、行前清單與退稅視窗的 ID 放進 `onclick` 前一律 `jsHtmlAttrString`;新增 `tests/inline-handler-escaping.test.js`。
  - **F** 新增 `adr/TEMPLATE.md`;新旅程手冊與設定規格裡兩個指向已刪除檔案的路徑改寫成說明文字。
- **整理**:刪除 `shell/v200`,留 v201–v203;發布說明保留 v199–v203。

## 2026-11-18 — v202 已上線 main，tag `production-v202`

- PR [#206](https://github.com/nick80912-dev/ai-native-projects/pull/206) 在 sanity／browser-qa 全綠後合併進 `dev`(`c31e0db`);PR [#207](https://github.com/nick80912-dev/ai-native-projects/pull/207) 七項檢查全綠,以 merge commit 合併進 `main`(`0a76c46`)。
- **線上核對**:正式站 `sw.js` 為 `SW_VERSION='v202'`;全新 Chromium `APP_VERSION` v202、只剩 `okayama-trip-v202` 快取、發布說明「設定與過往旅程整理」、`groupDiagnosticLogEntries`／`renderPastTripSummaryLine` 存在、無 pageerror;線上 `shell/v202/index.html` 與 `origin/main` 位元組相同;v200／v201 仍 200,v199 為 404。
- **tag**:production-tags workflow 建立 `production-v202` → `0a76c46`。
- 回滾:依 `16_OPS_PLAYBOOK.md` §A1 Publish `commit_ref` = `a1384fa`(`production-v201`)的部署,再往前 bump。

## 2026-11-18 — v202 設定與過往旅程整理

- **來源**:Bar 2026-11-18 要過往旅程、設定各分頁與診斷面板的優化建議,我列 10 項並附原圖對照,Bar「以上都採納」。
- **過往旅程**:點開一趟後只留左上「‹ 返回」(回旅程清單,`renderPastTripHeader`),拿掉「‹ 全部過往旅程」;大綠卡只在「總覽」,其他分頁縮成一行旅程名稱與日期(`renderPastTripSummaryLine`);總覽圓餅旁不再重複總額,改列「個人／團體分攤／不含代購」;清單說明不顯示帳號 Email。
- **設定**:設定頁的勾選框改成主題色滑動開關(只改外觀,仍是 checkbox);代購對象頁拿掉卡片內重複的標題;旅途紀錄的按鈕改整排,沒有紀錄時只寫「尚無旅途紀錄」;帳務頁「CSV 發布可能延遲 1–5 分鐘」改成「其他手機約幾分鐘內會看到」。
- **資料與照片狀態**:照片張數、手機剩餘空間與最近檢查合成一張卡;照片沒問題時概況不再列「照片附件」;「0 個附件待修復」只在真的有照片找不到時出現(改稱「N 張照片找不到」);團體帳說明改成「記帳都已送到雲端／送出後要等雲端確認才算完成」。
- **資料與版本**:「SW v202」→「目前版本 v202」;最新更新與「看更早的更新」之間只留一條線。
- **診斷面板**:「岡山舊旅程（內建）」→「岡山（App 內建行程）」;岡山保護期結束後畫面不再列(除錯報告仍有);沒有白話翻譯的工程訊息改用白話標題(原文留在「技術細節」),同類訊息合併並標「×N」(`groupDiagnosticLogEntries`)。
- **測試**:單元 `diagnostics-app-log`(新增合併與白話標題)、`settings-grouped-root`、`help-note-style`、`app-version-fallback`、`pwa-shell`、`theme-system`;瀏覽器 `past-trips`、`past-trips-v196`、`diagnostics-app-log`、`settings-health-page`、`settings-grouped-root`、`shopping-photo`、`status-clarity`。
- **整理**:刪除 `shell/v199`,留 v200–v202;發布說明保留 v198–v202。

## 2026-11-18 — v201 已上線 main，tag `production-v201`

- PR [#204](https://github.com/nick80912-dev/ai-native-projects/pull/204) 在 sanity／browser-qa 全綠後合併進 `dev`(`64d3d56`);PR [#205](https://github.com/nick80912-dev/ai-native-projects/pull/205) 七項檢查全綠,以 merge commit 合併進 `main`(`a1384fa`)。
- **線上核對**:正式站 `sw.js` 為 `SW_VERSION='v201'`;全新 Chromium `APP_VERSION` v201、只剩 `okayama-trip-v201` 快取、發布說明「購物與分帳小地方」、`formatLedgerDateKey('2026-10-19')` 為 `10/19(一)`、無 pageerror;線上 `shell/v201/index.html` 與 `origin/main` 位元組相同;v199／v200 仍 200,v198 為 404。
- **tag**:production-tags workflow 建立 `production-v201` → `a1384fa`。
- 回滾:依 `16_OPS_PLAYBOOK.md` §A1 Publish `commit_ref` = `df4b0d3`(`production-v200`)的部署,再往前 bump。

## 2026-11-18 — v201 購物與分帳小地方

- **來源**:Bar 2026-11-18 要購物頁與「最近消費」等小頁面的優化建議,我列 7 項,Bar「1-7 都做」並要求附原圖對照;看過對照圖後,第 2 項(店家標籤固定放第二行)維持原樣,其餘確認。
- **購物**:新增／編輯採買的關閉鈕改成與其他面板相同的圓底「×」;還沒有代購對象時,「幫誰買」只留輸入框與「新增」(不再顯示「尚未建立代購對象」「已選 0 位」),有選對象才顯示「已選 N 位」;想逛模式的「清除全部想逛」移到清單最下面。
- **分帳**:收款人結清按鈕「結清…」→「結清」;完整紀錄與最近消費的日期標題改成「今天 10/20(二)」「10/19(一)」(`formatLedgerDateKey`,星期以 `Date.UTC` 推算);帳務與採買的操作選單改用線條圖示(鉛筆、垃圾桶),刪除維持紅字。
- **測試**:`settlement-receiver-v160` 跟著改;單元測試 `ledger-225`、`ledger-dashboard`、`ledger-list-actions` 同步新日期寫法與圖示。
- **整理**:刪除 `shell/v198`,留 v199–v201;發布說明保留 v197–v201。

## 2026-11-18 — v200 已上線 main，tag `production-v200`

- PR [#202](https://github.com/nick80912-dev/ai-native-projects/pull/202)(原本是 v199 發布紀錄,之後一併放入 v200)在 head `154aeb8` 的 sanity／browser-qa 全綠後合併進 `dev`(`09b1f7d`);PR [#203](https://github.com/nick80912-dev/ai-native-projects/pull/203) 七項檢查全綠,以 merge commit 合併進 `main`(`df4b0d3`)。
- **線上核對**:正式站 `sw.js` 為 `SW_VERSION='v200'`;全新 Chromium `APP_VERSION` v200、只剩 `okayama-trip-v200` 快取、發布說明「分帳頁更好讀」、團體大卡標題「今天團體花費」、無 pageerror;線上 `shell/v200/index.html` 與 `origin/main` 位元組相同;v198／v199 仍 200,v197 為 404。
- **tag**:production-tags workflow 建立 `production-v200` → `df4b0d3`。
- 回滾:依 `16_OPS_PLAYBOOK.md` §A1 Publish `commit_ref` = `954aa00`(`production-v199`)的部署,再往前 bump。

## 2026-11-18 — v200 分帳頁更好讀

- **來源**:Bar 2026-11-18 要分帳頁的優化建議,我列 5 項,Bar「1-5 都做」。看截圖後:不要「你分攤」那一行(看「我的結算狀態」就好,大卡別變大);標題幾經討論定為「今天團體花費」,下一行維持「與我有關累計」;回「that's okay」。
- **通知位置**:今天頁頂部的通知,換到其他頁(`switchView`)時移到底部,不再擋住分帳頁的「個人／團體」切換。
- **團體大卡**:「與我相關 · 今日消費」→「今天團體花費 · N 筆」;「與我相關旅程累計」→「與我有關累計 · N 筆」。金額與計算不變。
- **說明收進 ⓘ**:大卡上方只留匯率,「個人帳留在本機；團體帳跨裝置同步」與「大卡是消費總額、自己的份額看我的結算狀態」收進 ⓘ(`openLedgerSummaryInfo`)。
- **消費列表**:「誰付款・幾人分攤」標籤字放大(9–10px → 11px),移到第二行和類別放一起。
- **新增消費**:金額還沒輸入時,換算位置留白(原本的「—」像負號)。
- **測試**:`data-observability` 跟著改;單元測試 `ledger-dashboard`、`ledger-entry-settings`、`ledger-list-actions`、`ledger-member-visibility` 同步新文字與 ⓘ。
- **整理**:刪除 `shell/v197`,留 v198–v200;發布說明保留 v196–v200。

## 2026-11-18 — v199 已上線 main，tag `production-v199`

- PR [#200](https://github.com/nick80912-dev/ai-native-projects/pull/200) 在 head `8278977` 的 sanity／browser-qa 全綠後合併進 `dev`(`de2cddd`);PR [#201](https://github.com/nick80912-dev/ai-native-projects/pull/201) 七項檢查全綠,以 merge commit 合併進 `main`(`954aa00`)。
- **線上核對**:正式站 `sw.js` 為 `SW_VERSION='v199'`;全新 Chromium `APP_VERSION` v199、只剩 `okayama-trip-v199` 快取、發布說明「各頁面清爽一點」、購物頁提示存在、無 pageerror;線上 `shell/v199/index.html` 與 `origin/main` 位元組相同;v197／v198 仍 200,v196 為 404。
- **tag**:production-tags workflow 建立 `production-v199` → `954aa00`。
- 回滾:依 `16_OPS_PLAYBOOK.md` §A1 Publish `commit_ref` = `97bdd2d`(`production-v198`)的部署,再往前 bump。

## 2026-11-18 — v199 各頁面清爽一點

- **來源**:Bar 2026-11-17 問其它頁面的優化建議,我列 5 項,Bar「1-5 都做」;看截圖後第 1 項改成「完成 ✓」(不寫「已完成」以免按鈕太寬),其餘「okay」。
- **今天頁**:「完成」按鈕沒完成時是框線樣式,完成後是實心「完成 ✓」(繪本主題:白底 → 綠底)。
- **行程頁**:交通段只留交通方式標籤,不再重複寫「A → B」起訖站名。
- **購物頁**:沒有想逛店家時,不再每個商場一列「想逛店家：0 家」,改成頁首提示一次;第一次勾選店家時,畫面會捲回讓剛點的那一列留在原位。商場營業時間同一行用「·」分隔;商場備註預設只露一行(`renderClampedNoteBlock(…,1)`)。
- **採買清單**:關閉按鈕改用與設定頁相同的圓底「×」。
- **測試**:`today-list-v192`、`trip-timeline-v194`、`shop-colour-v191`、`shop-interaction` 跟著改;`ui-ux-v112` 單元測試改成檢查「·」分隔。
- **整理**:刪除 `shell/v196`,留 v197–v199;發布說明保留 v195–v199。

## 2026-11-17 — v198 已上線 main，tag `production-v198`

- PR [#197](https://github.com/nick80912-dev/ai-native-projects/pull/197) 在 head `cc04691` 的 sanity／browser-qa 全綠後合併進 `dev`(`8bd6cbc`);PR [#198](https://github.com/nick80912-dev/ai-native-projects/pull/198) 七項檢查全綠,以 merge commit 合併進 `main`(`97bdd2d`)。
- **線上核對**:正式站 `sw.js` 為 `SW_VERSION='v198'`;全新 Chromium `APP_VERSION` v198、只剩 `okayama-trip-v198` 快取、發布說明「設定頁整理」、`renderSettingsStorageBody` 存在且更新說明有「看更早的更新」、無 pageerror;線上 `shell/v198/index.html` 與 `origin/main` 位元組相同;v196／v197 仍 200,v195 為 404。
- **tag**:production-tags workflow 建立 `production-v198` → `97bdd2d`。
- 回滾:依 `16_OPS_PLAYBOOK.md` §A1 Publish `commit_ref` = `741ec82`(`production-v197`)的部署,再往前 bump。

## 2026-11-17 — v198 設定頁整理

- **來源**:Bar 2026-11-17 問設定頁的優化建議,我列 5 項,Bar 回「1-5 都做」,看過截圖回「okay」。(之前另一個 v198「完成的站不變淡」做好後 Bar 改回保留變淡,已撤回、未發布。)
- **資料與版本**:順序改成 個人帳匯出 → 本機備份／還原 → 版本 → 目前旅程;「重置紀錄」「清除並打包旅程」移到最底、改成紅框按鈕(`btn danger-outline`);所有按鈕整排寬度;更新說明只顯示最新一版,其餘收進「看更早的更新(N 版)」(`renderAppReleaseNotes(true)`)。
- **資料與照片狀態**:疑難排解裡「資料健康狀態」「照片健康狀態」合成一列一頁(health 頁 = 資料概況＋照片附件,`renderSettingsStorageBody`);storage 頁保留為採買修復的深連結,畫面相同;App 內提示文字改指「資料與照片狀態」。
- **通知位置**:今天頁頂部的通知,打開設定時移到底部,不再擋住設定頁標題。
- **測試**:`settings-health-page`(新順序、紅框、只顯示最新一版、通知位置)、`settings-grouped-root`、`shopping-photo`、`data-observability`、`status-clarity`、`trip-progress-persistence` 跟著改;`theme-system`／`settings-grouped-root` 單元測試同步。
- **整理**:刪除 `shell/v195`,留 v196–v198;發布說明保留 v194–v198。

## 2026-11-17 — v197 已上線 main，tag `production-v197`

- PR [#194](https://github.com/nick80912-dev/ai-native-projects/pull/194) 在 head `aa0415c` 的 sanity／browser-qa 全綠後合併進 `dev`(`f24f97c`);PR [#195](https://github.com/nick80912-dev/ai-native-projects/pull/195) 七項檢查全綠、無衝突,以 merge commit 合併進 `main`(`741ec82`)。
- **線上核對**:正式站 `sw.js` 為 `SW_VERSION='v197'`;全新 Chromium `APP_VERSION` v197、只剩 `okayama-trip-v197` 快取、發布說明「小地方調整」、`pastTripRangeText` 回「去 2026/10/18（日） → 回 10/23（五）」(不含天數)、無 pageerror;線上 `shell/v197/index.html` 與 `origin/main` 位元組相同;v195／v196 仍 200,v194 為 404。
- **tag**:production-tags workflow 建立 `production-v197` → `741ec82`。
- 回滾:依 `16_OPS_PLAYBOOK.md` §A1 Publish `commit_ref` = `e0ab64b`(`production-v196`)的部署,再往前 bump。

## 2026-11-17 — v197 小地方調整

- **來源**:Bar 2026-11-17 問「其它微調優化部分？」,我列 3 項,Bar 選全做並補充:日期寫成 10/19(一)、幣別用那趟旅程當時的設定、只有代購的那天直接顯示代購金額、過往旅程清單卡片不寫天數並縮小高度、「匯出帳務到記序」改成「匯出帳本」。看過截圖回「okay」。
- **行程頁日期按鈕**:`10/19·一` → `10/19(一)`(「一」在小字裡像破折號)。
- **過往旅程幣別**:`pastTripJpy` 改用封存試算表 TripConfig 的幣別(`TripCurrency.normalizeCode(cfg.currency)`,沒有就 JPY),不再寫死 ¥。
- **個人帳每日小計**:分開算一般與代購;只有代購的那天顯示「代購 NT$x」,兩者都有時並列。
- **過往旅程清單**:卡片只留名稱與「去 … → 回 …」兩行(`pastTripRangeText` 不再加天數,摘要卡也一樣),內距縮小;封存日期只在摘要卡顯示。
- **匯出**:按鈕改名「匯出帳本」,格式不變(記序可匯入)。
- **測試**:新增 `tests/browser/day-chip-weekday-v197.spec.js`;`past-trips` 與 `past-trips-v196` 跟著改,另加幣別案例。
- **整理**:刪除 `shell/v194`,留 v195–v197;發布說明保留 v193–v197。

## 2026-11-17 — v196 已上線 main，tag `production-v196`

- PR [#189](https://github.com/nick80912-dev/ai-native-projects/pull/189) 在 head `8ea1282` 的 sanity／browser-qa 全綠後合併進 `dev`(`b60f38f`)。
- 發布 PR [#190](https://github.com/nick80912-dev/ai-native-projects/pull/190) 第一次顯示與 `main` 衝突:v195 以 squash 進 `main`(`85718e3`),git 不認得那與 `dev` 上的 v195 是同一份內容。`main` 的樹與 `dev`@`c97ae5b` 完全相同,所以 PR [#191](https://github.com/nick80912-dev/ai-native-projects/pull/191) 把 `main` 併回 `dev`、衝突全取 `dev` 這邊(檔案零變動)。之後 #190 七項檢查全綠,這次改用 **merge commit** 合併進 `main`(`e0ab64b`),往後發布不再因 squash 產生同樣衝突。
- **線上核對**:正式站 `sw.js` 為 `SW_VERSION='v196'`;全新 Chromium `APP_VERSION` v196、只剩 `okayama-trip-v196` 快取、發布說明「過往旅程分頁瀏覽」、過往旅程分頁／匯出／筆記修改函式存在、無 pageerror;線上 `shell/v196/index.html` 與 `origin/main` 位元組相同;v194／v195 仍 200,v193 為 404;線上 `trip-drive.js` 含 `replaces` 寫入。
- **tag**:production-tags workflow 建立 `production-v196` → `e0ab64b`。
- 回滾:依 `16_OPS_PLAYBOOK.md` §A1 Publish `commit_ref` = `85718e3`(`production-v195`)的部署,再往前 bump。

## 2026-11-17 — v196 過往旅程分頁瀏覽

- **來源**:backlog #64。Bar 2026-11-17 提出行程按天、團體帳與個人帳、採買分已買／沒買;我另外建議花費總覽、每天花費、住宿、筆記依天分組。Bar 選分頁按鈕、花費總覽加圓餅圖並要「匯出分帳紀錄到記序」、每天花費與住宿,不要筆記依天分組,回顧筆記要能修改。看過截圖後再要求:完成的站不特別處理也不記錄、原始資料放到不顯眼的按鈕、改過的筆記不標示;回「okay」。
- **分頁**:點開一趟旅程,摘要卡(我的花費、採買、個人帳、團體帳;不再顯示完成站數)下面是 總覽／行程／帳務／採買／筆記。資料由 `pastTripModel` 從封存的試算表 CSV(`createDB`)與個人紀錄算出,只讀。
- **總覽**:我的花費 = `buildMyTripSpend`(個人不含代購 ＋ 團體分攤),SVG 圓餅圖(前 5 類＋其他)與類別金額;「匯出帳務到記序」輸出與「匯出本趟個人帳」相同的 v2 格式(`pastTripLedgerExportJson`)。
- **行程**:DAY 按鈕切換;不顯示完成狀態;每天下面有當天花費(個人＋團體分攤,依手機時區日期)與當晚住宿(站點的 HID,或住宿「適用日期」10/18-10/23 = 入住到退房前一晚)。
- **帳務**:團體帳 = 結算結果(封存時未結清的轉帳建議,用結算幣別)、每人先付／分攤、全團有效支出依日期;個人帳依日期、每天小計不含代購。
- **採買**:已買／沒買切換,依店家(SID → 品牌,或站點)分組,顯示數量、買給誰與金額。
- **筆記**:鉛筆圖示修改回顧筆記 —— 新增一筆帶 `replaces` 的筆記檔(`trip-drive.js` 寫入並讀回驗證),只顯示最新版,不標示已修改(ADR 0020 增補)。
- **原始資料**:每個分頁最底一行灰色小字「顯示原始資料」,按了才展開。
- **測試**:新增 `tests/browser/past-trips-v196.spec.js`;`past-trips.spec.js` 改走分頁。
- **整理**:刪除 `shell/v193`,留 v194–v196;發布說明保留 v192–v196。

## 2026-11-17 — v195 已上線 main，tag `production-v195`

- PR [#186](https://github.com/nick80912-dev/ai-native-projects/pull/186) 在 head `6744de8` 的 sanity／browser-qa 全綠後合併進 `dev`(`c97ae5b`);PR [#187](https://github.com/nick80912-dev/ai-native-projects/pull/187) 七項檢查全綠後合併進 `main`(`85718e3`)。
- **線上核對**:正式站 `sw.js` 為 `SW_VERSION='v195'`;全新 Chromium `APP_VERSION` v195、只剩 `okayama-trip-v195` 快取、發布說明「繪本插圖跟著天氣換」、`ehonWeatherScene` 對 61／73／1 回 rain／snow／空字串、無 pageerror;線上 `shell/v195/index.html` 與 `origin/main` 位元組相同;v193／v194 仍 200,v192 為 404。
- **tag**:production-tags workflow 建立 `production-v195` → `85718e3`。
- 回滾:依 `16_OPS_PLAYBOOK.md` §A1 Publish `commit_ref` = `f911e58`(`production-v194`)的部署,再往前 bump。

## 2026-11-17 — v195 繪本插圖跟著天氣換

- **來源**:backlog #65 ⑧。Bar 2026-11-17 看場景示意後選「先做城市、雪景、下雨並再稍微豐富一點點」;再改為「通常都由天氣預報作判斷,下雨切雨天版、下雪切雪景,不透過試算表選填」;雪景「稍微修簡單一點點」;通用版「稍微修正豐富一些」,並要「關於插圖的開關,跟卡片模式開關放一起」。看過 App 截圖回「Okay」。
- **場景**:`renderEhonArt(weather)` 依 `ehonWeatherScene` —— 天氣為 fresh 時,WMO 51–67／80–82／95–99 → 雨天城市(雨絲兩層交錯落下、水窪、撐傘小人、電車);71–77／85–86 → 雪景(雪山、兩棵松、雪人、冒煙小屋,雪花飄落);其他或沒有天氣 → 晴天版。岡山／四國行程的晴天仍是桃子與大橋;其他旅程用加了細節的通用版(小屋窗與煙囪、樹、松、燈塔、海鷗、小帆船)。沒有 TripConfig 新鍵。
- **開關**:設定「個人」在「今天頁用卡片顯示」下面多一列「繪本插圖」(`trip_ehon_art`,只存這支手機,預設顯示);只在繪本主題出現。關掉時今天頁、旅程結束與無行程首頁都不畫插圖。
- **動畫**:雨、雪、炊煙、電車;「減少動態效果」由全域規則停掉。動畫的 CSS transform 會蓋掉 SVG `transform` 屬性,所以位置放內層、動畫 class 放外層。
- **測試**:新增 `tests/browser/ehon-weather-art-v195.spec.js`;`settings-grouped-root` 加 `ehonArtEnabled` stub。
- **整理**:刪除 `shell/v192`,留 v193–v195;發布說明保留 v191–v195。

## 2026-11-17 — v194 已上線 main，tag `production-v194`

- PR [#183](https://github.com/nick80912-dev/ai-native-projects/pull/183) 在 head `2bb8c73` 的 sanity／browser-qa 全綠後合併進 `dev`(`421f178`);PR [#184](https://github.com/nick80912-dev/ai-native-projects/pull/184) 七項檢查全綠後合併進 `main`(`f911e58`)。
- **線上核對**:正式站 `sw.js` 為 `SW_VERSION='v194'`;全新 Chromium `APP_VERSION` v194、只剩 `okayama-trip-v194` 快取、發布說明「行程頁改成時間軸」、時間軸函式存在、無 pageerror;線上 `shell/v194/index.html` 與 `origin/main` 位元組相同;v192／v193 仍 200,v191 為 404。
- **tag**:production-tags workflow 建立 `production-v194` → `f911e58`。
- 回滾:依 `16_OPS_PLAYBOOK.md` §A1 Publish `commit_ref` = `796c205`(`production-v193`)的部署,再往前 bump。

## 2026-11-16 — v194 行程頁改成時間軸

- **來源**:Bar 2026-11-16 提供別的旅遊 App 截圖,要求評估納入規劃(backlog #65);先看時間軸概念圖,回「好，用下一站時間推算」。之後依「想看交通與通勤時間」加做的「幾點離開／停留／來不及」版本,Bar 看過截圖回「看起來變複雜了，按照前次的時間軸規劃就好」—— 已撤回,不採用。也看過「依時間移動的現在標記」三種示意(另加紅點、用站點變色、站點沿線移動),Bar 回「放棄時間軸跟著動這個想法」。
- **時間軸**:`renderTripTimeline` —— 左邊時間欄(這站時間＋「～下一站時間」,下一站時間推算)、中間時間線與圓點、站卡左側色條依類型;站與站之間是交通段(沿用 v149 交通方式色彩標籤＋起訖站名;第一站自己有交通時畫在它上面)。站卡平常收起(標題、類型、「地圖」→ Google 地圖搜尋、▾),展開才有導航／停車／資訊／更多;展開狀態沿用 `viewUiState.trip.openPanels`(不存檔)。從今天頁點進來的那一站自動展開。過完的那天照實際順序、完成的站變淡且圓點填滿。
- **測試**:新增 `tests/browser/trip-timeline-v194.spec.js`;`navigation-target-matrix` 的「樓層」鈕案例先展開站卡。
- **整理**:刪除 `shell/v191`,留 v192–v194;發布說明保留 v190–v194。

## 2026-11-16 — v193 已上線 main，tag `production-v193`

- PR [#180](https://github.com/nick80912-dev/ai-native-projects/pull/180) 在 head `0bf4297` 的 sanity／browser-qa 全綠後合併進 `dev`(`24f402b`);PR [#181](https://github.com/nick80912-dev/ai-native-projects/pull/181) 七項檢查全綠後合併進 `main`(`796c205`)。
- **線上核對**:正式站 `sw.js` 為 `SW_VERSION='v193'`;全新 Chromium `APP_VERSION` v193、只剩 `okayama-trip-v193` 快取、發布說明「過往旅程更好讀」、`pastTripRangeText` 回「去 2026/10/18（日） → 回 10/23（五） · 6 天」、無 pageerror;線上 `shell/v193/index.html` 與 `origin/main` 位元組相同;v191／v192 仍 200,v190 為 404;`privacy.html` 200。
- **tag**:production-tags workflow 建立 `production-v193` → `796c205`。
- 回滾:依 `16_OPS_PLAYBOOK.md` §A1 Publish `commit_ref` = `a34bca0`(`production-v192`)的部署,再往前 bump。
- 過往旅程第二版(行程按天、帳務小計、採買分組)記入 backlog #64。

## 2026-11-16 — v193 過往旅程更好讀(第一版)

- **來源**:Bar 2026-11-16「過往旅程列出去與回的時程」,再問「過往旅程可以有哪些建議的呈現方式」;我列 9 項,Bar 選第一版先做 1、2、3、7、8、9,看過截圖回「Okay」。第二版(行程按天切換、帳務小計、採買分已買／沒買)之後再做。
- **清單**:每趟一張卡片 —— 名稱、「去 2026/10/18（日） → 回 10/23（五） · 6 天」(`pastTripRangeText`,星期以 `Date.UTC` 推算,不用 Date 物件)、封存日期。
- **點開是獨立一頁**:「‹ 全部過往旅程」回清單(`closePastTrip`,同時作廢進行中的筆記讀取／儲存回應)。順序:摘要卡(去回日期與天數、封存成員、封存日期;完成站數、採買已買／總數、個人帳筆數與台幣合計、團體帳筆數)→ 回顧筆記 → 旅程內容 → 「進階：原始資料」(最底、附說明)。日期一律 2026/11/15 格式(原本是 ISO 時間戳)。
- **測試**:`past-trips.spec.js` 新增 v193 案例(清單去回日期、獨立頁、摘要四格、區塊順序、回清單);「筆記儲存中切換旅程」改成經由清單切換。
- **整理**:刪除 `shell/v190`,留 v191–v193;發布說明保留 v189–v193。

## 2026-11-16 — v192 已上線 main，tag `production-v192`

- PR [#177](https://github.com/nick80912-dev/ai-native-projects/pull/177) 在 head `1f2fb02` 的 sanity／browser-qa 全綠後合併進 `dev`(`04403a9`);PR [#178](https://github.com/nick80912-dev/ai-native-projects/pull/178) 七項檢查全綠後合併進 `main`(`a34bca0`)。
- **線上核對**:正式站 `sw.js` 為 `SW_VERSION='v192'`;全新 Chromium `APP_VERSION` v192、只剩 `okayama-trip-v192` 快取、發布說明「今天頁改成行程清單」、清單模式函式存在、無 pageerror;線上 `shell/v192/index.html` 與 `origin/main` 位元組相同;v190／v191 仍 200,v189 為 404;`privacy.html` 200。
- **tag**:production-tags workflow 建立 `production-v192` → `a34bca0`。
- 回滾:依 `16_OPS_PLAYBOOK.md` §A1 Publish `commit_ref` = `495cfcd`(`production-v191`)的部署,再往前 bump。

## 2026-11-16 — v192 今天頁改成行程清單;行程頁單純顯示;封存後畫面與設定修正 ⭐

- **來源**:Bar 2026-11-15「今天頁會照時間顯示卡片,沒照時間走就亂掉;行程頁又卡在打卡／略過,要按好幾次才找到目前位置」。看過概念圖後決定:今天頁不判斷時間、不用卡片,改整頁清單;卡片改成功能開關;按鈕叫「完成」(按了該站變淡);可拖拉臨時調整;導航等細節到行程頁看;行程頁維持原順序,那天過完後照實際順序與完成紀錄。再補:上方資訊卡縮小、往下捲時凍結(與上排留空隙)、繪本插圖頂端完整／捲動後細長;拖拉時小卡不擋、會自動捲動(Bar 要求協助測試拖曳)。最後回「目前可以」。
- **今天頁(預設清單)**:`renderTodayList` —— 今天每一站一列(≡ 拖拉把手、時間、站名、「完成」、›)。不看時間、**不自動略過**(`pickNextStop` 與 `autoSkipStaleItem` 在清單模式不寫入)。「完成」走既有 `setItemCompletion`(trip_checks／trip_next_stop_progress),備份與封存照舊;重畫後焦點回到同一顆鍵。上方資訊卡精簡為一行日期＋完成數、一行天氣／採買;`position:sticky` 凍結於上排下方 8px,縫隙以頁面底色遮住;繪本插圖頂端完整、捲動超過 60px 收成細長版(8px 內展開,避免來回跳)。
- **拖拉**:只有按住 ≡ 才拖(`touch-action:none`),其他地方照常捲動;手指停在凍結小卡下方或分頁列上方時以 requestAnimationFrame 持續捲動(頁面設了平滑捲動,改用 `behavior:'instant'`);拖拉中不重繪、不切換插圖大小。順序存在 `trip_today_order`(依旅程 sourceKey,只在這支手機,不改試算表、不進備份),「恢復原順序」清除。
- **卡片模式**:設定 →「個人」→「今天頁用卡片顯示」(`trip_today_mode`,預設清單,不進備份)。打開後是原本依時間的卡片,行為不變。
- **行程頁**:一律單純瀏覽 —— 沒有打卡方塊、完成／略過數字、狀態小標與「隱藏已完成」;看別天時仍有「回到現在」。那一天過完後(在今天之前或旅程已結束)照當天實際順序與完成紀錄顯示(完成的站變淡、標「✓ 完成」,上方註明)。
- **封存後(旅程已清除)**:Bar 回報「設定頁面無法點選」—— 清除後的互動防護只放行卡片按鈕,右上設定鈕被擋;現在放行,設定根頁多了「主題」。首頁卡片改寫:說明上一趟有無封存、兩個選項同大小各附一句說明(可存取名稱仍是「連接新旅程」「過往旅程」)。
- **隱私權政策頁** `privacy.html`:Google OAuth 由「測試中」改正式版時,品牌設定要求首頁與隱私權政策網址(Bar 2026-11-16 已發布正式版,讓同行友人也能封存)。內容依實際資料流:無帳號與伺服器、個人資料只在手機、團體帳到旅程負責人的 Apps Script、收據辨識送 Gemini 不另存、Drive 只用 `drive.file`、不販售不廣告不追蹤、刪除與撤銷方式。
- **測試**:新增 `tests/browser/today-list-v192.spec.js`(清單不自動略過、完成變淡；凍結小卡下往上拖到頂(海洋／繪本)、往下拖到底、短拖／中斷／恢復原順序、手機真實觸控、卡片開關、過完的那天)。`qa-fixture` 預設 `trip_today_mode="card"`,讓既有描述卡片的測試維持原意;照「行程頁可以打卡／隱藏已完成」寫的測試改成新做法(view-context、status-clarity、pretrip-fixes-v156 T3、pretrip-polish-v158 T10、ux-v185、ux-v186、trip-progress-persistence 的鍵盤失敗案例改用今天頁「完成」鍵)。
- **本機完整 Chromium**:除下列已知只在本機失敗的項目外全數通過 —— `personal-ledger-export`、`trip-connect`「下載行程後…」、5 個 `view-context` 捲動測試、`sw-update-cache` readiness(後三類在未改動的 v191 本機同樣失敗)。
- **整理**:刪除 `shell/v189`,留 v190–v192;發布說明保留 v188–v192。

## 2026-11-15 — Bar 確認 v190／v191;#58 暫緩;下一趟未規劃

- Bar 手機確認 v191 購物頁顏色 OK(v190 藤紫同批)。
- #58 Logo 暫緩:「暫時不做,沒什麼特別的 Logo 想法」,維持紙飛機圖示。
- 下一趟旅程尚未規劃;試算表副本保留待用。

## 2026-11-15 — v191 已上線 main，tag `production-v191`

- 本機完整 Chromium:463 passed、7 failed(與 v190 相同的 7 項本機環境失敗;CI 全綠)。
- PR [#173](https://github.com/nick80912-dev/ai-native-projects/pull/173) 在 head `e95f400` 的 sanity／browser-qa 全綠後合併進 `dev`(`4bbbeaf`);PR [#174](https://github.com/nick80912-dev/ai-native-projects/pull/174) 七項檢查全綠後合併進 `main`(`495cfcd`)。
- **線上核對**:正式站 `sw.js` 為 `SW_VERSION='v191'`;全新 Chromium `APP_VERSION` v191、只剩 `okayama-trip-v191` 快取、發布說明「購物頁更有色彩」、無 pageerror;線上 `shell/v191/index.html` 與 `origin/main` 位元組相同(含 `sm-tone` 樣式);v189／v190 仍 200,v188 為 404。全新瀏覽器在本環境 10 秒內仍「同步中」、購物頁沒有資料,購物頁色彩以 CI 與本機截圖為準,待 Bar 手機確認。
- **tag**:production-tags workflow 建立 `production-v191` → `495cfcd`。
- 回滾:依 `16_OPS_PLAYBOOK.md` §A1 Publish `commit_ref` = `76a80cd`(`production-v190`)的部署,再往前 bump。

## 2026-11-15 — v191 購物頁更有色彩

- **來源**:Bar 2026-11-15「購物分頁顏色有點蒼白」;看過示意圖選 1–3 都做、只改繪本(「海洋與其它主題不用改」),再加「展開樓層加底色,其它主題也是」,看過實際截圖回「Great」。
- **繪本**:商場名稱整條上色,依商場順序五色輪流(`sm-tone-0..4`:珊瑚、水色、若竹、藤紫、山吹;同一間商場在搜尋與想逛畫面同色);樓層編號放進山吹黃膠囊;「想逛店家:0 家」改奶油底實線框。
- **所有主題**:樓層展開時,標題下緣變直角、與店家清單接成一塊有框的面板(一般主題用頁面底色 `--paper`、框線 `--sea`;繪本用奶油底、墨灰粗框)。
- **測試**:新增 `tests/browser/shop-colour-v191.spec.js`(繪本五色、膠囊、奶油底;七個主題的展開面板;其他主題的商場名稱與樓層編號不變)。
- **整理**:刪除 `shell/v188`,留 v189–v191;發布說明保留 v187–v191;`16_OPS_PLAYBOOK.md` 的錨點補為 `production-v190`。

## 2026-11-15 — v190 已上線 main，tag `production-v190`

- 本機完整 Chromium:462 passed、7 failed —— `personal-ledger-export`(已知只在本機失敗),以及 `trip-connect`「下載行程後…」與 5 個 `view-context` 捲動測試;後六個在未改動的 `origin/dev`(v189)本機也同樣失敗,屬本機環境,CI 全綠。
- PR [#170](https://github.com/nick80912-dev/ai-native-projects/pull/170) 在 head `78d1cca` 的 sanity／browser-qa 全綠後合併進 `dev`(`4be9860`);PR [#171](https://github.com/nick80912-dev/ai-native-projects/pull/171) 七項檢查全綠後合併進 `main`(`76a80cd`)。
- **線上核對**:正式站 `sw.js` 為 `SW_VERSION='v190'`;全新 Chromium `APP_VERSION` v190、只剩 `okayama-trip-v190` 快取、發布說明「繪本多一個顏色」、`--ehon-violet` 為 `#C9B8E3`、主題仍七組、無 pageerror;線上 `shell/v190/index.html` 與 `origin/main` 位元組相同;v188／v189 仍 200,v187 為 404。
- **tag**:production-tags workflow 建立 `production-v190` → `76a80cd`。
- 回滾:依 `16_OPS_PLAYBOOK.md` §A1 Publish `commit_ref` = `5cacb20`(`production-v189`)的部署,再往前 bump。

## 2026-11-15 — v190 繪本主題加第五色「藤紫」

- **來源**:Bar 2026-11-15 問繪本配色是否還能加顏色;看過示意圖後回「同意繪本加第五色」,同一批提的第八個主題「夏海／青海波」**不做**。
- **藤紫 `#C9B8E3`**:航班卡底色由水色改藤紫(原本和今天卡同為水色,出發前疊在一起分不開);住宿標籤由寫死的 `#d9cceb` 改用同一個藤紫。
- **整理**:繪本外觀層、主題預覽與首頁插圖的色碼全部改走 `--ehon-*` 變數(墨灰、珊瑚、山吹、水色、若竹、藤紫、海、奶油、今天),定義在 `[data-theme="ehon"]` 區塊;畫面除上述兩處外不變。
- **測試**:新增 `tests/browser/ehon-violet-v190.spec.js`(繪本的航班卡與住宿標籤是藤紫、今天卡仍是水色;海洋主題不受影響)。
- **整理**:刪除 `shell/v187`,留 v188–v190;發布說明保留 v186–v190。

## 更早的紀錄

- 2026-11-01（v177 上線）到 2026-11-14（v178–v189 手機審查通過）的紀錄已原文搬到 [`docs/archive/07_CHANGELOG-2026-11-01_to_2026-11-14.md`](docs/archive/07_CHANGELOG-2026-11-01_to_2026-11-14.md)(2026-11-21)。
- 2026-10-16(v157)到 2026-10-31(v177)的紀錄已原文搬到 [`docs/archive/07_CHANGELOG-2026-10-16_to_2026-10-31.md`](docs/archive/07_CHANGELOG-2026-10-16_to_2026-10-31.md)(2026-11-12)。
- 2026-07-03（基礎版）到 2026-10-15（v156 正式發布）的紀錄已原文搬到 [`docs/archive/07_CHANGELOG-2026-07-03_to_2026-10-15.md`](docs/archive/07_CHANGELOG-2026-07-03_to_2026-10-15.md)（Bar 2026-11-09 選「版本紀錄瘦身」），內容未改。
