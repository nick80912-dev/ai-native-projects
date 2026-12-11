# CURRENT(現在正在做的)

> 現況更新於 2026-12-11。本檔只回答三件事：**現在線上是什麼、還掛著什麼、接下來做什麼**。
> 逐版交付紀錄看 `07_CHANGELOG.md`（2026-11-14 以前的已封存到 `docs/archive/`），正式待辦看 `tasks/backlog.md`，回滾步驟看 `16_OPS_PLAYBOOK.md`。2026-10-16 以前累積在本檔的歷史段落已原文移到 `tasks/done.md` 檔尾「封存」一節。

## 📌 現況

- **正式站是 v216**（2026-12-09 發布，PR #236，`main` `92b7cbb`），最新正式 tag 是 `production-v216`（v157–v216 每一版都有 tag）。
- **v217 採買頁面與清單全面升級（P2–P8）**（Bar 2026-12-11 審閱互動 Mockup 後核准，略過 P1）：商場「只看必逛／只看免稅」快篩與樓層／備註搜尋（P2）、想逛店家「＋清單」自動帶入站點（P3）、採買頁籤即時筆數與放寬對象快篩含「自己」（P4）、卡片／表單／詳情照片縮圖預覽與一鍵放大（P5）、已買頁最新排序＋對象分組／僅未記帳切換（P6）、新增選填「備註／規格」欄位並升個人備份格式至 v12（P7）、詳情頁點背景遮罩關閉（P8）。
- **下一趟「仙台行」**：試算表已建立並部署新版 Apps Script（版本 2026-11-19，收據辨識已設定）；TripConfig 的 Trip ID、名稱與日期待 Bar 填。填好後 Bar 先連接，再用「設定 → 邀請旅伴」分享連結（v205）。
- **岡山**：旅程（10/18–10/23）已結束、全員已結清；已封存手機自動脫離岡山設定，repo 內的 `builtin-snapshot.js` 與舊來源等所有手機都換到仙台後再整包移除。
- **工作方式**（Bar 選定）：每批一版、逐版送 main 給 Bar 手機審查；改畫面先截圖或 Mockup 給 Bar 確認，確認後才跑完整測試；上線後用 production-tags workflow 建 tag。

| 項目 | 值 |
|---|---|
| **正式站** | `https://trippilot-jp.netlify.app/` — **SW v216** |
| **`origin/main`** | `92b7cbb`（PR [#236](https://github.com/nick80912-dev/ai-native-projects/pull/236)，merge commit） |
| **`dev`** | v216（PR [#235](https://github.com/nick80912-dev/ai-native-projects/pull/235) 合併為 `612b482`）；v217 分支進行中 |
| 個人備份格式 | **v12**（v217 起；`PERSONAL_STATE_VERSION=12`；相容策略見 `docs/personal-state-compatibility.md`） |
| 最新正式 tag | **`production-v216`** → `92b7cbb`（v157–v216 都有 tag；上一個 `production-v215` → `12d6e8a`） |
| shell 世代 | repo 只保留最近三代（目前 v215 起；ADR 0019 增補段）；升版用 `node tools/bump-version.js`（2026-11-21 起） |
| CI | `sanity`／`browser-qa`（3-shard 並行）跑 `ubuntu-latest`、Node 22、Playwright 1.65.1；觸發：PR 與 main push（2026-11-21 起不再跑 dev push）；每 shard 時限 20 分鐘 |

## ⏳ 還掛著的事（只有 Bar 能做）

- 填「仙台行」TripConfig（Trip ID、Trip Name、Start／End Date、出發前的匯率），發布到網路後先用自己的手機連接。
- #58 Logo **維持現狀**（Bar 2026-12-09 看過三種候選風格後決定維持現行圖示）。

> 🔐 **Google OAuth 已改為正式版**（Bar 2026-11-16；隱私權政策 `privacy.html` 隨 v192 上線）：同行友人可用自己的 Google 帳號封存。

## 🔜 接下來

1. v217 發布與線上驗證。
2. 所有手機都換到仙台後：整包移除岡山專用程式與 `builtin-snapshot.js`（S4）。
3. 依 `tasks/backlog.md`：只剩 #3 驗收後微調；S2 過往旅程搜尋與離線快取暫緩；#58 Logo 維持現狀。

> 正式發布仍遵守 §E：PR 與 Actions 通過後才 merge；Netlify 線上驗證通過後才建立 production tag。tag 用 GitHub Actions 的 **production-tags**（`16_OPS_PLAYBOOK.md` §A5）。
