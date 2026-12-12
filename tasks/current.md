# CURRENT(現在正在做的)

> 現況更新於 2026-12-12。本檔只回答三件事：**現在線上是什麼、還掛著什麼、接下來做什麼**。
> 逐版交付紀錄看 `07_CHANGELOG.md`（2026-11-14 以前的已封存到 `docs/archive/`），正式待辦看 `tasks/backlog.md`，回滾步驟看 `16_OPS_PLAYBOOK.md`。2026-10-16 以前累積在本檔的歷史段落已原文移到 `tasks/done.md` 檔尾「封存」一節。

## 📌 現況

- **正式站是 v218**（2026-12-12 發布，PR #240，`main` `9cffd23`），最新正式 tag 是 `production-v218`（v157–v218 每一版都有 tag）。
- **v219 全站彈窗手感與繪本主題統一拋光（U1–U3, U5）**（Bar 2026-12-12 審閱全站按鈕、彈窗與主題盤點後核准）：7 個確認／備份彈窗補齊遮罩點擊關閉（U1）、`.state-dialog-overlay` 改用 `var(--paper)`（U2）、繪本主題（`ehon`）補齊邊框與圓角（U3）、次要膠囊與切換鈕觸控目標升級至 `30–36px`（U5）；主題對比盤點維持現狀（U4）。
- **下一趟「仙台行」**：試算表已建立並部署新版 Apps Script（版本 2026-11-19，收據辨識已設定）；TripConfig 的 Trip ID、名稱與日期待 Bar 填。填好後 Bar 先連接，再用「設定 → 邀請旅伴」分享連結（v205）。
- **岡山**：旅程（10/18–10/23）已結束、全員已結清；已封存手機自動脫離岡山設定，repo 內的 `builtin-snapshot.js` 與舊來源等所有手機都換到仙台後再整包移除。
- **工作方式**（Bar 選定）：每批一版、逐版送 main 給 Bar 手機審查；改畫面先截圖或 Mockup 給 Bar 確認，確認後才跑完整測試；上線後用 production-tags workflow 建 tag。

| 項目 | 值 |
|---|---|
| **正式站** | `https://trippilot-jp.netlify.app/` — **SW v218** |
| **`origin/main`** | `9cffd23`（PR [#240](https://github.com/nick80912-dev/ai-native-projects/pull/240)，merge commit） |
| **`dev`** | v218（PR [#239](https://github.com/nick80912-dev/ai-native-projects/pull/239) 合併為 `f60244c`）；v219 分支進行中 |
| 個人備份格式 | **v12**（v217 起；`PERSONAL_STATE_VERSION=12`；相容策略見 `docs/personal-state-compatibility.md`） |
| 最新正式 tag | **`production-v218`** → `9cffd23`（v157–v218 都有 tag；上一個 `production-v217` → `193ffb3`） |
| shell 世代 | repo 只保留最近三代（目前 v217 起；ADR 0019 增補段）；升版用 `node tools/bump-version.js`（2026-11-21 起） |
| CI | `sanity`／`browser-qa`（3-shard 並行）跑 `ubuntu-latest`、Node 22、Playwright 1.65.1；觸發：PR 與 main push（2026-11-21 起不再跑 dev push）；每 shard 時限 20 分鐘 |

## ⏳ 還掛著的事（只有 Bar 能做）

- 填「仙台行」TripConfig（Trip ID、Trip Name、Start／End Date、出發前的匯率），發布到網路後先用自己的手機連接。
- #58 Logo **維持現狀**（Bar 2026-12-09 看過三種候選風格後決定維持現行圖示）。

> 🔐 **Google OAuth 已改為正式版**（Bar 2026-11-16；隱私權政策 `privacy.html` 隨 v192 上線）：同行友人可用自己的 Google 帳號封存。

## 🔜 接下來

1. v219 發布與線上驗證。
2. 所有手機都換到仙台後：整包移除岡山專用程式與 `builtin-snapshot.js`（S4）。
3. 依 `tasks/backlog.md`：只剩 #3 驗收後微調；S2 過往旅程搜尋與離線快取暫緩；#58 Logo 維持現狀。

> 正式發布仍遵守 §E：PR 與 Actions 通過後才 merge；Netlify 線上驗證通過後才建立 production tag。tag 用 GitHub Actions 的 **production-tags**（`16_OPS_PLAYBOOK.md` §A5）。
