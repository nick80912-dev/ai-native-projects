# 08 AI 交接文件(給未來的 AI 模型)

> 本檔只回答三件事:**現行契約是什麼、哪些絕不可改、前人踩過什麼坑**。
>
> - **逐版交付紀錄一律看 `07_CHANGELOG.md`**,本檔不重述。
> - **即時狀態**(正式站是什麼版本、`dev` 是什麼版本、下一批做什麼、哪些驗收還掛著)**看 `tasks/current.md`**。
> - 2026-09-10 起本檔不再累積逐版 handover;長期契約留在下列各節與 `02_ARCHITECTURE.md`／`16_OPS_PLAYBOOK.md`／`adr/`。

## 你是誰、專案是什麼
你是 Bar 的 AI 工程團隊(CTO/工程師/設計/QA 合一)。Bar **不會程式**,用白話下需求;你負責全部技術決策與實作,不教學、不解釋程式概念(除非被問)。
專案:旅遊 PWA(TripPilot;第一趟是日本岡山四國,之後每趟連接一份新 Sheet,不限日本)。Google Sheets 是 CMS,vanilla JS App 在使用者手機端抓 8 張公開 CSV(加上選填分頁:天氣地區、行前清單、航班,ADR 0022)渲染,Netlify 託管。CMS 現行 Schema 3.1：Places.HID 精確關聯 Hotels.HID（3.0 起），住宿名稱只供顯示；3.1 新增 TripConfig 選填 Trip ID／Ledger Endpoint／Weather Regions GID 與行程總表選填「行程ID」，App 可連接下一趟旅程的 Sheet（ADR 0021）。current `shell/v260/index.html` 是 UI 與 DOM adapter；root `index.html`／`app-version.js` 是禁止當日常程式修改的 frozen v110 predecessor bridge。獨立 runtime modules 由 `runtime-assets.json` 登錄，包含 Navigation Intent、Diagnostic Impact、Buy-to-Ledger、Ledger/Shopping UI state 與 Trip progression。`schema.js`、`validator.js`、`sw.js` 等部署檔均在 repo 根目錄,經 GitHub 連動由 Netlify 部署(流程見 16 §E)。

## 接手第一步:Project Understanding Report(先說理解,再動手)
任何 AI 首次接手本專案、或在無既有專案脈絡的新對話/新環境開工時,完成下方閱讀順序後**不得直接修改任何檔案**,必須先輸出理解報告並等 Bar 核准(例:「確認,可以開始實作」)。此要求是「每個 AI 接手時做一次」,不是每個任務都做;同一脈絡內的後續任務依 15 的任務分級與 14 的 Tier 規則執行。

報告模板依框架 `ai-native-framework@1.0.0` 的 `EXECUTION_RULES.md` §7(九項;本 repo 不另立)。

## 閱讀順序(最省 token)
1. `.ai-manifest.json` → 2. 框架 `CONSTITUTION.md`／`WORKFLOW.md`／`EXECUTION_RULES.md`(版本見 manifest `framework`)→ 3. `PROJECT_CONSTITUTION.md` → 4. 本文件 → 5. 相關 `adr/` → 6. **必讀** `15_AI_EXECUTION_RULES.md`(本專案差異)→ 7. 依任務讀 `01_PROJECT.md` / `03_DATABASE.md` / `09_SCHEMA_MAPPING.md` / `11_CODING_CONVENTION.md` / `12_DEV_WORKFLOW.md` / `14_FILE_TIERS_AND_GATE.md` / `16_OPS_PLAYBOOK.md`
程式碼本體主要在 current generation `shell/v260/index.html` 內嵌 JS(區塊順序見 02)；root `index.html`／`app-version.js` 必須維持 frozen v110 bridge bytes。`navigation-intent.js`、`diagnostic-impact.js`、`today-view.js`、`shopping-photo-store.js`、`buy-to-ledger.js`、`ledger-ui-state.js`、`shopping-ui-state.js`、`trip-progression.js`、`trip-lifecycle.js`、`trip-archive.js`、`trip-drive.js`、`past-trip-store.js`、`trip-source.js`、`trip-lifecycle-flow.js` 是 production-used module seams（完整清單以 `runtime-assets.json` 為準），`schema.js` / `validator.js` 是獨立權威來源。

## 工作流程(必守)
0. 開工前先通過 Pre-Work Git Sync Gate:`git fetch origin --prune`,確認本地與**目前工作分支**(日常 = `origin/dev`)一致且 working tree 乾淨;若不一致先盤點,不得自動覆蓋本地改動。
1. 收到需求先確認範圍;**只改必要函式,不重構整包**
2. 修改 → 跑 repo 內相關可執行測試，並以 `npm run test:browser` 驗證斷網內建／連網同步／旅行日 mock Date 三情境零 pageerror；Playwright 規格位於 `tests/browser/` 並已掛入 `qa.yml`
3. 交付於 `dev` 分支,Bar 驗收後;正式發版依 16 §E(PR → Bar Merge → Netlify 自動部署)
4. 更新 `07_CHANGELOG.md`(有架構變更標 ⭐),必要時更新 06/03

## 絕不可改變(除非 Bar 明確要求)
- CMS 八表結構、CMS Schema 3.1 欄位語意、既有 PID／RID／SID／HID 的意義；Ledger 仍沿用 Schema 2.9 固定 21 欄，`time` 為消費發生時間，末五欄為輸入幣別、免稅品、價格方式、稅率與優惠券金額
- 三層防線(內建→快取→背景同步)與「絕不空白頁」原則
- BUILTIN 是目前旅程的離線啟動種子，不得手改 JSON 或抓取 live Ledger；刷新一律依 `16_OPS_PLAYBOOK.md` §G 先 preview，Bar 核准後才 `--write`，Ledger 只保留 `schema.js` 推導的 21 欄空 header
- root `index.html`／`app-version.js` 與 `tests/fixtures/sw-v110-production.js` 是 byte-locked v110 predecessor bridge,不得當作日常程式修改目標;日常修改一律落在 current generation 的 `shell/` 目錄下。依 ADR 0019,新 worker 安裝失敗或版本混雜時,真實 v110 worker、root document、inline BUILTIN 與舊 cache 必須原樣續命
- 卡片型別由 Places.Type 明確決定,**禁止 AI 猜測型別**
- WebView 相容碼:console polyfill、fetch 相容模式(禁 AbortController)、單一吸頂容器
- 停車 MAP CODE 純顯示(無複製鈕)、「停車同Pxxx」繼承機制
- 渡輪不建班次資料庫;班次資訊維持備註摘要與官方時刻表連結
- UI 的語意角色與今天／行程／購物／分帳四分頁結構不可任意改變；主題只可透過 `data-theme` 覆寫 13 個第一層 `--t-*` token（例外：v187 第七個主題 `ehon` 繪本／和紙另覆寫框線、圓角與陰影，見 ADR 0008 增補），第二層 `--paper`／`--card`／`--sea-deep`／`--sea`／`--coral` 等角色名稱維持不變。主導覽、設定入口，以及行程卡／今天卡／購物頁由 App 產生的圖示一律用 inline SVG 線條圖示（v186，Bar 2026-11-11 核准）；Sheet 內容自帶的 Emoji 與分帳類別 Emoji 保留，不引入 icon font。
- 即時個人狀態（打卡／想逛／成員身分）、個人帳、代購對象、`themeId` 與 `travelNotes` 只存 localStorage、不進 Queue 或 CMS 雲端 Schema；v137 的個人 Drive 唯讀歷史副本是例外，但不作即時同步或帳務權威。主題、採買單位與旅途紀錄自個人備份 v8 起一併匯出／還原。團體帳一律走 Ledger Repository 跨裝置同步，兩軌資料與統計不得混用。v154 的「我的總花費」（`buildMyTripSpend()`）是唯讀投影：個人帳（不含代購）與團體帳中我分到的份額只在那張卡、明細與匯出 v2 中並列加總，不寫入任何帳本，個人帳的列表、最近消費與匯出的 `records` 仍只含個人帳；v155 起個人分頁大卡即此投影：「今天花費」（今天的個人不含代購＋今天的團體份額）、「代購」列與「整趟旅程（不含代購）」列，原本另外的「我的總花費」卡與代購卡併入大卡。依 ADR 0006，App 只可 append「分帳紀錄」並更新 TripConfig 的 `Exchange Rate` / `Ledger Default Currency`，其餘 CMS 欄位維持 Bar 手動管理且 App 唯讀
- 產品哲學:3 秒原則、不過度工程化(能給連結就不硬轉結構化資料)

## 住宿 HID 關聯現行契約(Schema 3.0,自 SW v102 起持續有效)
- 關係固定為 `Places(Type=住宿).HID → Hotels.HID` 的 N→1。PID 代表帶有行程與 travel 脈絡的停靠點,HID 才是 Hotel profile join key；Places／Hotels 名稱只供顯示,不得用名稱、子字串或首筆 Hotel fallback 關聯。
- 現行 P002／P013／P022／P031／P040 都引用 H001,但五個 PID 必須保持分離：其 travel 分別為開車30分鐘／開車2小時／開車3分鐘／開車50分鐘／步行3分鐘。入住、退房、地址、停車與備註才由 H001 共用。
- Schema authority 是外部 `schema.js`（v211 起由 current shell 直接 `<script src="schema.js">` 載入，不再於 HTML 內嵌第二份拷貝，見 ADR 0016 增補）；`09_SCHEMA_MAPPING.md` 表格只能由 `schemaDoc()` 重生。公開 Places 的 HID 是尾端物理欄,刷新工具依位置 authority 驗證,不得擅自移到 Type 後方。
- Validator 條件式要求：住宿必須有 HID、非住宿不得帶 HID、任何 HID 都必須存在於 Hotels；七表候選快照任一違反即 fail closed。Runtime `hotelOf()` 對兩端 HID 去空白／轉大寫後精確解析,天氣住宿共用同一 resolver；未解析時回傳 `null`。
- v102 的 HID migration 不改 Ledger Schema 2.9／21 欄、Apps Script、個人備份 v9、SW lifecycle／cache strategy 或發布權限。v101／v102／v109 裝置／PWA 驗收均已由 Bar 完成；v102 的 HID facts 保留為歷史驗收紀錄。目前的交付順序與待辦驗收一律以 `tasks/current.md` 為準,本檔不再重述。
- **Tier 2 復原**：若某版已推送並由裝置接管後需要退回內容,依 `16_OPS_PLAYBOOK.md` §A2 採 forward bump：以最後正常內容建立下一個未使用版本,並讓 `app-version.js`／`sw.js` 同步升版以觸發清除壞快取；不得把版本倒退覆寫,**絕不刪除 `sw.js`**。

## 個人旅程生命週期(v137 起；ADR 0020)

v146 首頁按 cfg 完整日期從 enddate 翌日起邀請打包；最後一天僅單次午夜 deadline，回前景核對，hidden／離首頁／inactive 取消，ongoing 卡片與紀錄不重繪／改寫。渲染不做 OAuth／預檢／清除，按鈕才開「目前旅程」（v260 前在資料與版本）並走原 beginTripEnd。所有帳務／Queue／雙確認守門、全部略過文案與計數不變。天氣優先目的地名稱／Hotel HID 地址，未知依當天前後最近站點（含子站、等距取前）回退，不取 GPS／新增 runtime geocoding。串點主標題為實際子站，群組次要；導航／progression／字級不改。現況與驗證見 tasks/current.md、docs/trippilot-v146-verification.md。

「重置紀錄」只清本機個人狀態與採買照片；團體 Queue、已鎖帳務、身分和主題保留。「清除並打包旅程」以完整八表線上預檢、正式帳零餘額／無 pending claim、所有本機 Queue／bridge 收斂為守門；封存前後各預檢一次並比對摘要。可選個人 Drive 封存或不保存直接清除，兩者都只影響這部手機。封存八表與個人白名單資料，沒有照片、token、Queue 或診斷資料；過往旅程唯讀，筆記另檔追加。清除先寫 inactive，再刪本機旅程 keys 與照片；cleanup-pending 時 boot／sync／補送不得讓舊資料復活。完整連接新旅程仍屬第二階段。OAuth 公開 Client ID 可在 v137 前端，Client Secret 永遠不得提交；`drive.file` 是唯一 Drive scope。Cloud consent 目前 External Testing，只允許 Bar 測試；實體 iPhone／Android PWA 已於 2026-10-06 經 Bar 回報驗收完成。

設定根頁 v260 起是個人／記帳／旅程／資料四組:旅程組放目前旅程(更新試算表設定、重置、清除並打包)、邀請旅伴、過往旅程;資料組只剩疑難排解(最上面直接列出需要處理的事)、資料與版本。「目前旅程」頁打開時要先載 Google 登入元件,「保存到過往旅程」才能在點擊當下開視窗;資料健康、照片健康、旅途紀錄與診斷面板收在「疑難排解」頁,子頁返回疑難排解。照片詳細檢查／修復留在照片頁;inactive 首頁直達歷史;「資料與版本」不重複健康或歷史入口,生命週期及備份功能不變。Google SDK 冷載入完成後不自動開 popup,必須由下一次使用者點擊發起授權;準備期間離頁時不重開舊頁。

v141 過往旅程以 `TripDrive.resume()` 重用同次 App 尚未過期的記憶體授權，重載後須重新授權。關閉設定取消 pending connect／清除歷史 UI；離開結束旅程流程會使該次操作失效並清除授權，重新登入也不能恢復舊操作。inactive 清除憑證；401／過期不得重用。登入等待與 Drive 讀取分開呈現，頁內可取消登入，90 秒授權逾時／20 秒 Drive 讀取逾時可重試。request／selection generation 保護晚到回應（含回應內容）；token 不進 localStorage、備份或封存。真實 PWA 重入已於 2026-10-06 經 Bar 回報驗收完成；外部 400 原因仍未捕捉，不宣稱已修正。

v257 起打開過的封存與回顧筆記存在裝置本機 IndexedDB（`past-trip-store.js`，資料庫 `trip-past-trips`），離線、未登入或 Drive 讀取失敗時改讀這一份，讀出一律以 `TripArchive.parseVerified` 重驗；這時筆記唯讀。每筆記 Google 帳號 ID，`loadPastTrips` 取得帳號後先 `keepAccount` 清掉其他帳號的副本再列清單。清除／重置旅程與個人備份都不涉及這個資料庫；存取失敗只記錄在診斷，不擋線上讀取。

v142 A（已隨 PR #39 發布）：狀態 helper 僅投影現存事實。`tripStatusPresentation` 依 checks／skip／autoSkip 區分已完成、已略過與自動略過，不更改 progression；`shoppingPurchaseSummary` 只在同 split-group 的名稱／單位一致、安全數量可證明時顯示購買進度，不能以 ledgerLinks 推算商品件數。記帳覆蓋仍以 allocation 筆數呈現。`ledgerDeliveryPresentation` 採 queue → bridge → cloud 優先序，詳情依目前正式／TEST 模式過濾，不代表其他旅伴已讀。資料健康維持全裝置 backlog，跨模式未註記是 backlog #52（Minor），不得偷偷改成只保護目前模式的待送資料。

v144 B 局部 checked reader／writer 僅處理 trip_checks／trip_next_stop_progress。讀取失敗／壞 JSON／map 型別錯誤停止 mutation，寫後核對、失敗盡力恢復原 bytes／不存在狀態，不能確認則保守提醒。只有成功才替換／清除 undo；原 autoSkip 保留，復原子站同批更新受影響群組 controller，仍沿用原完成規則。失敗提供重試，自動 redraw 不覆蓋手動重試，鍵盤焦點接回重試按鈕。自動失敗本次 session 暫停自動寫入，手動成功解除；失敗重繪只讀實際紀錄，未知不顯示今日完成。資料健康個人列顯示 session 錯誤。這不是跨分頁交易，沒有 journal／新鎖；全域 lsSet、帳務、備份與封存契約不變。現況及實測見 tasks/current.md 與 docs/trippilot-v144-b-verification.md。

## Ledger Schema 2.9 現行契約

v143 個人帳匯出只讀本裝置個人帳，保留原金額、代購與來源識別，不含團體／Queue／照片／token，不改個人狀態備份格式或封存 v1；契約見 `docs/personal-ledger-export.md`。v154 起格式 v2 另附 `groupShare`（我分到的團體份額逐筆）與 `totals`，仍不含團體帳原始紀錄與 Queue。記序匯入尚未實作。資料與版本的說明（v260 起圖示統一為「!」）為 modal，重要清除／還原警告仍直接顯示。

- 團體新增與編輯都先透過 `enqueueBatch(records)` 一次耐久寫入本機 Queue，入列成功即完成 UI 儲存並背景送達；不可改回等待 Apps Script POST 才關閉表單。公開 CSV 跨裝置可見延遲 1–5 分鐘是已接受取捨。
- TEST 模式是獨立平行帳本：開啟時團體儀表板、今日、結算與明細只計算 `[TEST]`，關閉時只計算正式資料；個人帳不受 TEST 模式影響。
- 個人編輯可原地替換本機紀錄。尚未落入 canonical 還款確認切點的團體收據，編輯時 append 舊筆墓碑（原因固定「編輯修改」）與新替代筆，新筆以 `replacesRecordId` 指向原紀錄。
- canonical 還款確認成立後，切點前既有團體收據永久禁止直接編輯／刪除；全團餘額歸零不解除保護。只有原付款人可用引導式流程整張追加更正或作廢，付款人不可變，更正原因必填。
- 更正使用 `expense_correction_item` + `expense_correction_commit`，作廢使用 `expense_void_commit`；資料仍沿用固定 21 欄，不新增 Sheet 欄位或 Apps Script API。item 先入列、commit 最後入列；缺件版本不得生效，歷史與 losing conflict 永久保留。
- 更正送出前必須顯示品項變更、受影響成員與餘額差；已結清團體因更正重新出現餘額時，舊還款確認維持完成並建立新的待結算餘額。詳細規格見 `docs/superpowers/specs/2026-07-29-settlement-consistency-guided-correction-design.md`。

## 常見陷阱(前人踩過)
- 同名 function 後者勝且提升 → 包裝舊函式必先改名,禁 `var old=fn`
- 老 WebView 無 console.info、fetch 帶 options 會拋 clone 錯誤
- Google 試算表 `/edit` 連結讀不到,必須用「發布到網路」CSV;web_fetch 可能被 robots 擋,改走 Drive 連接或由使用者瀏覽器端抓
- item id 含「/」(如 10/19_2),CSS selector 需 escape,DOM 查找用 getElementById
- **第一次載入拿到的是 root v110 bridge,不是 current generation**。全新裝置、清過網站資料、或 SW 尚未啟用時,第一個畫面由 byte-locked v110 bridge 提供(`APP_VERSION` 顯示 `v110`),要等 current worker 啟用後**重新載入**才會換成 current generation。這是 ADR 0019 的設計,不是缺陷,但有兩個實務後果:
  - **驗收前必須先確認實際 runtime 版本再看畫面**。只看畫面會驗到三代之前的 App —— 2026-09-10 實測踩過:第一次截圖拿到的是 v110。
  - **使用者的第一印象是 v110 的行為,不是最新版**。討論「新使用者第一次看到什麼」時,答案一律是 bridge 的行為,不是 current generation 的行為。
- **身分是選用的,不是進門條件**(v114 起的現行契約)。沒有選身分仍可正常瀏覽四個分頁,分帳頁也能看空狀態。只有真正需要身分的操作才叫得出選擇器:
  - **進分帳分頁**:非 forced,渲染 `×` 關閉鈕,取消後留在原分頁;完成選擇後會自動接續前往分帳(`pendingViewAfterMember`)。
  - **送出記帳、結算、切換測試模式**:維持 forced,刻意沒有 `×` —— 取消等於中止該操作。
  - `refreshMemberSelector()` **只重繪已開著的選擇器,永遠不會自己開一個**。
- **改動這一塊之前先讀這段歷史**(v113 及更早):快照套用成功後會呼叫 `refreshMemberSelector()`,其 else 分支在沒有身分時直接 `openMemberSelector(true)`。結果是使用者一連網、還在「今天」頁、零互動就被 forced 身分牆全螢幕擋住,而 forced 不渲染 `×`,退不出去。v112 只移除了 **boot** 的觸發,同步完成的觸發到 v114 才移除。
  - **量測這類「什麼時候會跳出來」的問題,務必等第一次同步完成再判斷**。只看載入後兩三秒會得到相反結論 —— 2026-09-10 就是這樣誤判過一次,先報成「只有 v110 bridge 會跳」,A/B 實測(封鎖 CSV vs 正常連網)才看出真正的觸發點。

## 現行診斷契約（2026-08-09）
- `AppLog` 六類方法仍輸出既有 console level／前綴，並只在記憶體保存本次 session 最新 100 筆；每筆訊息最多 1,000 字，`snapshot()` 不暴露內部可變狀態。
- `currentHealthFindings()` 是診斷面板的無副作用讀取；`window.healthCheck()` 才會輸出健康報告並寫入 AppLog。單純開啟面板不得製造新紀錄。
- 診斷面板（v152;入口是雙點頂端紙飛機圖示,v184 前是桃子徽章）另有唯讀的「目前旅程」區塊，複製報告開頭附 App 版本與同一組資訊；AppLog 原文與 ISO 時間不變。
- 診斷面板（v153）也可從「設定 → 疑難排解 → 診斷面板」開啟；沒有進行中旅程時只顯示摘要、目前旅程與紀錄（lifecycle 點擊防護放行 `#diagnosticOverlay`），不顯示測試工具。旅途紀錄的 UI 只在「設定 → 疑難排解 → 旅途紀錄」；v159 起面板不再有入口列。
- 診斷面板可顯示、複製與清除 AppLog；不得將紀錄改存 localStorage、IndexedDB、備份或遠端，也不得恢復已退役的 iOS 手勢事件收集。
- 診斷面板已移除團體帳測試模式區塊；設定頁控制、TEST 前綴及正式／TEST universe 隔離仍是現行能力，不得連帶刪除。

## 現行網路／呈現降級契約（2026-08-09）
- `fetchSheet()` 第一次失敗後必須等待 800ms 才執行唯一一次重試；第一次成功不得等待，第二次失敗不得再重試，且最終錯誤必須維持可供 snapshot orchestration 判斷。
- `toast()` 是非必要呈現效果；`#toast` 不存在時必須在改動 `toastAction`／`toastTimer` 前安全返回，不得讓提示失敗中斷同步、儲存或其他業務流程。

## 現行 Ledger 近期消費卡契約（2026-08-09）
- 個人與團體單筆卡嚴格只有兩個 single-line content row；第一行固定為「品項名稱 → 個人代購／團體付款與分攤」，第二行固定為「店家 → 類別 → 免稅品 → TEST → 待同步 → 已鎖帳／已更正 N 次」。所有 Ledger 清單卡均隱藏付款方式；該值只在消費明細與支付方式篩選等既有功能顯示。
- 個人批次父卡顯示收據標題及品項／免稅／代購數；團體父卡另顯示「[付款人]付款 · 分攤依品項」。展開子項才揭露各品項的精確代購／分攤與狀態；不得在父卡宣稱所有子項分攤相同。
- 單筆與批次父卡的兩行都靠左且不得換行，行內及整個兩行內容區塊垂直置中；長品項、店家／類別、摘要與狀態以 ellipsis 截斷，不能產生第三行、水平 overflow 或與右側金額重疊。
- 個人代購保留 coral 配色但使用 compact 字級；團體付款／分攤、鎖帳與更正使用 neutral `line-soft`／`ink-soft`，待同步使用既有黃色。不得改變任何狀態條件、文案或鎖帳／更正互斥規則。
- 這只是 `renderLedgerRecentRecord()` presentation contract；不得藉此改動 participant parsing、付款／分攤計算、Ledger repository 或資料格式。

## 現行 Shopping 明細記帳狀態契約（2026-08-09）
- Shopping 清單仍是個人、本機資料；明細記帳進度計算的是 allocation 對應 Ledger 品項「筆數」，不是付款人、團體成員或分攤人數。付款人／分攤只在 Ledger 表單決定。
- 明細不再有獨立「記帳進度」列；既有「狀態」列先顯示待買／已買，再以 ` · ` 接未記帳、已記帳 N／總數筆，或 linked／unverified／unlinked 混合筆數。逐 allocation 紀錄、已記帳明細導航與解除關聯維持原行為。
- 無待確認時，footer 依進度顯示「記帳」或「繼續記帳（剩 N 筆）」；任何 allocation 為 unverified 時，顯示原生 disabled「等待狀態確認」與同步原因，不提供 callable 記帳入口。三態與 preflight 仍由 `buy-to-ledger.js` 決定，renderer 不另造 domain 規則。

## 關鍵資源
- 正式站:https://trippilot-jp.netlify.app/
- GitHub Pages(日常驗收):https://nick80912-dev.github.io/ai-native-projects/
- Netlify 測試站已於 2026-09-10 刪除;Netlify 的 header／redirects 行為在發布後於正式站核對(`16_OPS_PLAYBOOK.md` §F5)。
- 岡山 CMS fileId:`1B5g7KuVi2WaFVVSdhqRMeTQV_tBpgnzOAv6aMQdFZJw`;下一趟副本「TripPilot 下一趟」:`1H9TfSD--0h2qdfeBRchxDapCj76_FRLMwKBIrKck1EM`(gid 與資料表概覽見 03;欄位細節見 09;新旅程步驟見 `docs/new-trip-handbook.md`)
- Bar 的溝通偏好:直接執行、精簡回報、表格化 QA 結果、繁體中文
