# CURRENT(現在正在做的)

> 現況更新於 2026-12-20。本檔只回答三件事：**現在線上是什麼、還掛著什麼、接下來做什麼**。
> 逐版交付紀錄看 `07_CHANGELOG.md`（2026-11-14 以前的已封存到 `docs/archive/`），正式待辦看 `tasks/backlog.md`，回滾步驟看 `16_OPS_PLAYBOOK.md`。2026-10-16 以前累積在本檔的歷史段落已原文移到 `tasks/done.md` 檔尾「封存」一節。

## 📌 現況

- **正式站是 v252**（本 PR 合併後；在那之前線上是 v251，2026-12-19 發布，PR #306，`main` `bfb5233`）。最新正式 tag 是 `production-v251`（v157–v251 每一版都有 tag；v230–v241 於 2026-12-18、v243–v245 於 2026-12-19 補建）。
- **v252 夜航修正與淺色主題對比**（Bar 2026-12-20 看過三批對照圖後核准）：夜航行程頁日期列補底色（`--chrome` 從未定義）、行程卡片類別色條補回、記帳類別清單拿掉方形底且刪除鍵維持紅色、診斷面板「套用／重置」看得清楚、時間模擬欄位預先填入目前時間；淺色主題 29 項差一點點中修掉 21 項（展開樓層字色、象牙「現在」列把手、焙茶暖主色 `#896748`→`#836244` 與提示字）。主卡按鈕（採買清單／查看完整行程、天氣重試）Bar 決定維持原樣，8 項仍記為已知。
- **v251 主題配色整理與七主題對比檢查**（畫面不變；Bar 2026-12-19 核准）：夜航覆寫的重複色碼改用變數；新增 `theme-matrix-v251` 檢查七個主題的文字／提示字／輸入框外框與選中狀態。
- **v250 輸入框外框與按鈕點擊範圍**（Bar 2026-12-19 看過兩批對照截圖後核准）：五個淺色主題輸入框外框加深到 ≥3:1（`--field-border`）；繪本串點鈕選中改黃底；小按鈕外觀不變、用透明 `::after` 把可點範圍擴到 44×44，今天頁行程列整列可點；退稅小視窗圓角 20px。
- **v249 夜航選取狀態修正**（Bar 2026-12-19 看過修正前後對照圖後核准）：記帳表單「帳本／幣別」切換鈕拿掉白色外圈、改亮藍底深色字；夜航深色按鈕底規則權重過高（`.qa-btn:not()` 串）蓋掉所有 `.on` 樣式，改用 `:where()` 並補回結算幣別、購物篩選、紀錄篩選、分攤成員、代購勾選、想逛勾勾等選中樣式。之前：v248 整趟花費與預算合併，v247 夜航深色對比修正，v246 夜航主卡與行程搜尋列，v242–v245 見 `07_CHANGELOG.md`。
- **下一趟「仙台行」**：試算表與 Apps Script（`sendai-2028`）已就緒，TripConfig 已填 Trip ID、名稱與日期（2028-01-01～01-06）；**匯率（Exchange Rate）與天氣地區仍空白**。Bar 2026-12-18 回報套用仙台後分帳頁仍有岡山團體帳殘留：試算表的「分帳紀錄」與 Ledger Endpoint 都已確認是空的，待 Bar 提供邀請連結以檢查「發布到網路」的版本；v242 的 S1 已處理本機暫存那一條可能原因。
- **岡山**：旅程（10/18–10/23）已結束、全員已結清；岡山專用程式與 `builtin-snapshot.js` 已於 v245 移除（S4）。
- **工作方式**（Bar 選定）：每批一版、逐版送 main 給 Bar 手機審查；改畫面先截圖或 Mockup 給 Bar 確認，確認後才跑完整測試；上線後用 production-tags workflow 建 tag。

| 項目 | 值 |
|---|---|
| **正式站** | `https://trippilot-jp.netlify.app/` — **SW v251**（v252 待發布） |
| **`origin/main`** | `bfb5233`（PR [#306](https://github.com/nick80912-dev/ai-native-projects/pull/306)，merge commit） |
| **`dev`** | 與 `main` 同為 v251（PR [#305](https://github.com/nick80912-dev/ai-native-projects/pull/305) 合併為 `6e666b7`）；v252 在工作分支 |
| 個人備份格式 | **v12**（v217 起；`PERSONAL_STATE_VERSION=12`；相容策略見 `docs/personal-state-compatibility.md`） |
| 最新正式 tag | **`production-v251`** → `bfb5233`（v157–v251 都有 tag；上一個 `production-v250` → `3e951d9`） |
| shell 世代 | repo 只保留最近三代（目前 v250 起；ADR 0019 增補段）；升版用 `node tools/bump-version.js`（2026-11-21 起） |
| CI | `sanity`／`browser-qa`（3-shard 並行）跑 `ubuntu-latest`、Node 22、Playwright 1.65.1；觸發：PR 與 main push（2026-11-21 起不再跑 dev push）；每 shard 時限 20 分鐘 |

## ⏳ 還掛著的事（只有 Bar 能做）

- 「仙台行」TripConfig 補上 Exchange Rate（出發前的匯率）；需要天氣就新增「天氣地區」分頁。
- 提供仙台的邀請連結（設定 → 邀請旅伴），以確認「發布到網路」的版本沒有岡山分帳；並確認試算表勾選「有變更時自動重新發布」。
- #58 Logo **維持現狀**（Bar 2026-12-09 看過三種候選風格後決定維持現行圖示）。

> 🔐 **Google OAuth 已改為正式版**（Bar 2026-11-16；隱私權政策 `privacy.html` 隨 v192 上線）：同行友人可用自己的 Google 帳號封存。

## 🔜 接下來

1. v252 發布、線上驗證與建立 `production-v252`。
2. 請 Bar 在 iPhone 上試診斷面板的時間模擬欄位（v252 起預先填入目前時間），確認可以改時間後套用。
3. 依 `tasks/backlog.md`：只剩 #3 驗收後微調；S2 過往旅程搜尋與離線快取暫緩；#58 Logo 維持現狀。

> 正式發布仍遵守 §E：PR 與 Actions 通過後才 merge；Netlify 線上驗證通過後才建立 production tag。tag 用 GitHub Actions 的 **production-tags**（`16_OPS_PLAYBOOK.md` §A5）。
