# CURRENT(現在正在做的)

> 現況更新於 2026-12-19。本檔只回答三件事：**現在線上是什麼、還掛著什麼、接下來做什麼**。
> 逐版交付紀錄看 `07_CHANGELOG.md`（2026-11-14 以前的已封存到 `docs/archive/`），正式待辦看 `tasks/backlog.md`，回滾步驟看 `16_OPS_PLAYBOOK.md`。2026-10-16 以前累積在本檔的歷史段落已原文移到 `tasks/done.md` 檔尾「封存」一節。

## 📌 現況

- **正式站是 v247**（本 PR 合併後；在那之前線上是 v246，2026-12-19 發布，PR #296，`main` `8798d55`）。最新正式 tag 是 `production-v246`（v157–v246 每一版都有 tag；v230–v241 於 2026-12-18、v243–v245 於 2026-12-19 補建）。
- **v247 夜航深色對比修正**（Bar 2026-12-19 要求檢查夜航對比後，指示直接執行）：返回鈕、代購對象彙總、收據標籤等深藍字改淺藍；圖卡「步行」與「必逛」改深色字、「免稅」改亮綠；輸入框外框調亮到 3:1；新增 `theme-contrast-night-v247` 測試（含漸層底、圖卡模式、抽屜與輸入框外框）。之前：v246 夜航主卡與行程搜尋列，v242–v245 見 `07_CHANGELOG.md`。
- **下一趟「仙台行」**：試算表與 Apps Script（`sendai-2028`）已就緒，TripConfig 已填 Trip ID、名稱與日期（2028-01-01～01-06）；**匯率（Exchange Rate）與天氣地區仍空白**。Bar 2026-12-18 回報套用仙台後分帳頁仍有岡山團體帳殘留：試算表的「分帳紀錄」與 Ledger Endpoint 都已確認是空的，待 Bar 提供邀請連結以檢查「發布到網路」的版本；v242 的 S1 已處理本機暫存那一條可能原因。
- **岡山**：旅程（10/18–10/23）已結束、全員已結清；岡山專用程式與 `builtin-snapshot.js` 已於 v245 移除（S4）。
- **工作方式**（Bar 選定）：每批一版、逐版送 main 給 Bar 手機審查；改畫面先截圖或 Mockup 給 Bar 確認，確認後才跑完整測試；上線後用 production-tags workflow 建 tag。

| 項目 | 值 |
|---|---|
| **正式站** | `https://trippilot-jp.netlify.app/` — **SW v246**（v247 待發布） |
| **`origin/main`** | `8798d55`（PR [#296](https://github.com/nick80912-dev/ai-native-projects/pull/296)，merge commit） |
| **`dev`** | 與 `main` 同為 v246（PR [#295](https://github.com/nick80912-dev/ai-native-projects/pull/295) 合併為 `692ca66`）；v247 在工作分支 |
| 個人備份格式 | **v12**（v217 起；`PERSONAL_STATE_VERSION=12`；相容策略見 `docs/personal-state-compatibility.md`） |
| 最新正式 tag | **`production-v246`** → `8798d55`（v157–v246 都有 tag；上一個 `production-v245` → `93b7338`） |
| shell 世代 | repo 只保留最近三代（目前 v245 起；ADR 0019 增補段）；升版用 `node tools/bump-version.js`（2026-11-21 起） |
| CI | `sanity`／`browser-qa`（3-shard 並行）跑 `ubuntu-latest`、Node 22、Playwright 1.65.1；觸發：PR 與 main push（2026-11-21 起不再跑 dev push）；每 shard 時限 20 分鐘 |

## ⏳ 還掛著的事（只有 Bar 能做）

- 「仙台行」TripConfig 補上 Exchange Rate（出發前的匯率）；需要天氣就新增「天氣地區」分頁。
- 提供仙台的邀請連結（設定 → 邀請旅伴），以確認「發布到網路」的版本沒有岡山分帳；並確認試算表勾選「有變更時自動重新發布」。
- #58 Logo **維持現狀**（Bar 2026-12-09 看過三種候選風格後決定維持現行圖示）。

> 🔐 **Google OAuth 已改為正式版**（Bar 2026-11-16；隱私權政策 `privacy.html` 隨 v192 上線）：同行友人可用自己的 Google 帳號封存。

## 🔜 接下來

1. v247 發布、線上驗證與建立 `production-v247`。
2. 依 `tasks/backlog.md`：只剩 #3 驗收後微調；S2 過往旅程搜尋與離線快取暫緩；#58 Logo 維持現狀。

> 正式發布仍遵守 §E：PR 與 Actions 通過後才 merge；Netlify 線上驗證通過後才建立 production tag。tag 用 GitHub Actions 的 **production-tags**（`16_OPS_PLAYBOOK.md` §A5）。
