# 個人狀態備份 v1–v12 相容策略

> 由 Bar 於 2026-07-30 核可(批次一 P3)。本檔是**契約定義**,不是說明文;與程式衝突時以 `index.html` 為準,但衝突本身即為缺陷,必須修到一致。
> 對應的可執行契約在 `tests/personal-state-restore-matrix.test.js` —— 該檔注入 `index.html` 的**真實** store 實作,斷言還原後 `localStorage` 的實際內容,不是只驗版本號被接受。改本檔而不改測試(或反之)一律視為交付缺陷。

## 為什麼需要這份文件

備份格式從 v1 演進到 v12 共十二個版本,但相容規則一直只存在於 `validatePersonalStatePayload()` 與 `restorePersonalState()` 的少數幾行 `if` 裡。旅伴之間裝置版本不一致、換手機還原舊備份,都會踩到這些規則,而規則本身沒有任何文字定義 —— 出事時無從判斷「這是預期行為還是 bug」。

## 現行版本

| 項目 | 值 |
|---|---|
| 目前匯出版本 | `PERSONAL_STATE_VERSION = 12` |
| 可還原版本 | `PERSONAL_STATE_SUPPORTED_VERSIONS = [1,2,3,4,5,6,7,8,9,10,11,12]`(v10 起另需旅程相符,見「旅程身分(v10)」) |
| 格式標記 | `format: 'trip-personal-state'`(不符即拒絕) |

## 一、向後相容:v1–v12 還原到 v12 的行為

**原則:缺欄位補該版本當時的語意預設值;`version` 欄位是唯一權威,payload 夾帶的欄位若不屬於該版本一律忽略。**

| 版本 | 該版新增 | 還原時對缺失欄位的處置 |
|---|---|---|
| v1 | 打卡／想逛／成員／團體帳佇列 | `personalLedger` → `[]`;`ledgerCategories` → 預設類別;`ledgerPayMethods` → 預設支付方式 |
| v2 | 個人帳、自訂類別／支付方式 | `proxyTargets` → `[]` |
| v3 | 代購對象 | `shoppingItems` → `[]` |
| v4 | 採買清單(`qty` 自由文字、`buyFor` 單一對象) | 見下方「採買項目的欄位遷移」 |
| v5 | `completedAt`／`splitGroupId`／`ledgerLinks` | `done:true` 但缺 `completedAt` → **空字串,不編造完成時間** |
| v6 | 結構化數量 `quantity`／`unit`／`legacyQtyText` | 無 `quantity` 時由 `qty` 遷移,無法安全解析則保留為 `legacyQtyText` |
| v7 | `allocations[]` 逐人分配 | 無 `allocations` 時由 `buyFor`／`targets` 遷移成單筆;缺 `allocationId` 自動補發 |
| v8 | `themeId`／`shoppingUnits`／`travelNotes` | **v<8 一律保留裝置現值,不重設為預設值** |
| v9 | `wants` 的 key 由索引型改為 placeId 型 | v<9 一律對 `payload.wants` 執行 key 轉換,見下方「想逛 key 的識別語意變更」 |
| v10 | `trip:{sourceKey,tripId,tripName}` 旅程身分 | v<10 沒有旅程身分,**只能還原到岡山舊旅程**(`sourceKey === 'legacy'`)的裝置,見下方「旅程身分(v10)」 |
| v11 | 個人帳每筆可帶 `taxAmount`、`refundAmount`、`refundMethod`、`refundDate`(v178 退稅追蹤) | v<11 的個人帳沒有這幾欄,還原後 `taxAmount`／`refundAmount` 為 `null`、`refundMethod`／`refundDate` 為空字串:**沒有稅額、還沒退**;預計退稅改照稅率從金額算 |
| v12 | 採買項目每筆可帶 `note`（備註／規格，最多 120 字，v217 P7） | v<12 的採買項目沒有 `note`，還原後一律補空字串 `''` |

### 三項 v8 新狀態的保留規則(最容易誤解的一條)

還原 v1–v7 的備份時,主題、採買單位與旅途紀錄**取自還原當下裝置上的值**,不是預設值、也不是清空:

```js
if(payload.version<8){
  payload.themeId=currentThemeId();
  payload.shoppingUnits=shoppingUnitStore.all();
  payload.travelNotes=travelNoteStore.all();
}
```

**理由**:舊備份不知道這三項的存在,若讓它「還原」成預設值,等於用一份不含該資訊的備份去清掉使用者現有的設定 —— 資訊從無到有,不該由缺乏該資訊的來源決定。

**推論(已由測試鎖住)**:手動在 v7 備份裡加上 `themeId` 也不會生效。版本號決定行為,不是欄位存在與否。

### 採買項目的欄位遷移

| 來源 | 結果 |
|---|---|
| `qty: '3 盒'` | `quantity: 3`、`unit: '盒'`、`legacyQtyText: ''` |
| `qty: '約 3～5 個'` | `quantity: null`、`unit: ''`、`legacyQtyText: '約 3～5 個'`(**不猜測數字**) |
| `buyFor: '媽媽'` | 單筆 allocation,`target: '媽媽'` |
| `targets: [...]` | 逐一展開成多筆 allocation |
| 皆無 | 單筆 allocation,`target: ''`(自己的) |
| item 級 `ledgerLinks` | 下放到該筆 allocation,**已記帳關聯不得遺失** |
| `category: '代購'` | 清為 `''`(該分類已於 v64 移除) |

### 想逛 key 的識別語意變更(v9)

v8 以前,`wants` 的 key 是 `w_<mallIndex>_<floor>_<store name>`,其中 `mallIndex` 是 `shopMalls()` 的**列舉索引**。該陣列依「行程出現順序 → 名稱」排序,因此新增或移除任何一個購物地點都會位移索引,已存的標記於是靜默指向別家店。**這在實際資料中已經發生**:加入 P048 之後,P007 由索引 1 變成 2。

v9 起改用唯一權威 helper `shopWantStoreKey(place,index,store)` 產生:

```text
w2:p<encoded placeId>:<encoded floor>:<encoded store name>
```

各段以 `encodeURIComponent()` 編碼,`:` 會被編成 `%3A`,故店名或樓層內含冒號也不可能切斷分隔。只有在 place 連 `placeId` 與 `name` 都缺席時才會退到索引(`shopMalls()` 目前兩個分支都會跳過沒有 `placeId` 的項目,該路徑不可達)。

**v<9 還原時的轉換規則**(`migrateShopWantKeys()`,與本機一次性轉換共用同一份實作):

| 情況 | 處置 |
|---|---|
| key 不符 `^w_<digits>_` | **原樣保留**,不動也不計數 |
| 以「樓層＋店名」搜尋後恰好 1 個候選 | 轉為該候選的 stable key |
| 候選 0 個或多於 1 個 | **移除**,計入無法安全轉換的筆數 |

**不得**把舊 index 直接換成「目前同一 index 的 placeId」—— 順序可能早已改變,那只會把錯誤映射永久固定下來。備份 payload 內的 index 同樣不可信,一律不採信。

轉換是**冪等**的:舊格式 key 第一次就被消化完,重跑不會再變更資料。本機轉換發生在購物頁渲染時;有無法安全轉換的標記時,吐一次「有 N 筆舊想逛標記無法安全對應，請重新勾選。」匯出時亦會先轉換,確保 v9 備份不帶出索引型 key。

### 旅程身分(v10)

v150 起 App 可以連接下一趟旅程(ADR 0021)。打卡、想逛與待送團體帳都只對匯出它的那一趟有意義:把岡山的待送帳還原到九州的手機,補送時就會寫進九州的試算表。因此 v10 匯出時帶上目前旅程:

```text
trip: { sourceKey: 'legacy' | 'sheet:<Trip ID>', tripId: '<Trip ID 或空字串>', tripName: '<旅程名稱或空字串>' }
```

| 備份 | 裝置目前的旅程 | 結果 |
|---|---|---|
| v10 起,`trip.sourceKey` 與裝置相同 | 任一 | 照常還原;待送帳非空時把 `trip_ledger_queue_owner` 設為目前旅程,空的就移除 |
| v10 起,`trip.sourceKey` 不同 | 任一 | **拒絕**,吐「這份備份屬於另一趟旅程「<名稱>」，不能還原到目前的旅程」 |
| v10 起,缺 `trip` 或 `sourceKey` 不是非空字串 | 任一 | **拒絕**,吐「個人狀態格式驗證失敗」 |
| v1–v9(沒有 `trip`) | 岡山舊旅程(`legacy`) | 照常還原(行為與 v9 時代相同) |
| v1–v9(沒有 `trip`) | 新旅程(`sheet:…`) | **拒絕**,吐「這是舊版備份，只能還原到岡山旅程」 |

旅程比對排在成員名單檢查**之前**:別趟旅程的成員名單本來就不同,先講清楚「旅程不符」才不會讓使用者以為是檔案壞了。拒絕時同樣全有或全無,裝置一字不動。

## 二、向前相容:未來版本被舊 App 讀到

**裁定:拒絕,不忽略未知欄位。**

`isSupportedPersonalStateVersion()` 只接受 `[1..12]`。v13 或更高的 payload 會在 `restorePersonalState()` 的第一道驗證就被擋下,吐「個人狀態格式驗證失敗」,**裝置原狀態一字不動**。

**v12 對舊版 App 的實際影響**:v216 以前的 App 其 `SUPPORTED` 仍是 `[1..11]`,會直接拒絕 v12 備份。這是刻意的:舊 App 的 `normalizeShoppingItem()` 只留白名單欄位,若照單全收,採買項目的備註／規格與預算上限會在還原後靜默消失。

**v11 對舊版 App 的實際影響**:v177 以前的 App 其 `SUPPORTED` 仍是 `[1..10]`,會直接拒絕 v11 備份。這是刻意的:舊 App 的 `normalizePersonalLedgerRecord()` 只留白名單欄位,若照單全收,實際收到的退稅會靜默消失、那張收據又變回待退,`我的總花費` 也跟著變多。

**v10 對舊版 App 的實際影響**:v149 以前的 App 其 `SUPPORTED` 仍是 `[1..9]`,會直接拒絕 v10 備份。這是刻意的:舊 App 看不懂 `trip`,若照單全收就無從阻擋跨旅程還原。

**v9 對舊版 App 的實際影響**:v8 版本的 App 其 `SUPPORTED` 仍是 `[1..8]`,會直接拒絕 v9 備份 —— 這正是升版的目的。若不升版,舊 App 會把 v9 當成 v8 照單全收那些它無法解讀的 key,使用者看到的是「還原成功但想逛全空」。

**理由**:這是刻意選擇,不是疏漏。`index.html` 的版本註解已經寫明後果 —— 若舊版 App 把新格式當成相容而忽略未知欄位,還原時會靜默丟掉新欄位:**已記帳的採買項目會重新顯示成未記帳而重複入帳,數量也會整批消失**。寧可讓使用者看到明確的失敗訊息,也不要產生看似成功的錯誤資料。

**對旅伴裝置版本不一致的實際影響**:版本較舊的裝置無法還原較新裝置匯出的備份。這是預期行為 —— 處理方式是把舊裝置更新到同版,而不是放寬驗證。

**同版本的未知欄位**:v8 payload 夾帶額外欄位不影響還原,且該欄位不會被寫進 `localStorage`(`applyPersonalStatePayload()` 只寫白名單內的 key)。

### v75 裝置照片不屬於備份格式

採買項目的 `photoId` 只是在目前裝置上指向 IndexedDB Blob 的引用,不是可攜資料。`personalStateJson()` 匯出每筆採買項目時會移除 `photoId`;`validatePersonalStatePayload()` 還原時也會剝除手動夾帶的 `photoId`,避免在另一台裝置產生指向不存在 Blob 的懸空引用。照片既然不進備份,v75 當時**未因此升版**,格式維持 v8(後續 v9 的升版原因與照片無關,見上方想逛 key 一節)。

清除網站資料、移除 App 儲存空間或換手機時照片不會跟著備份還原；設定頁必須明示「照片附件只保存在本裝置，不包含於備份。」

## 三、採買單位的既有規則如何與還原互動

| 規則 | 還原時是否適用 | 說明 |
|---|---|---|
| 單位最多 **6 個字** | ✅ 適用 | `SHOPPING_UNIT_MAX_LENGTH = 6`。超過即整批還原失敗,訊息為「採買單位最多 6 個字」 |
| 單位不可重複 | ✅ 適用 | 訊息為「採買單位不可重複」 |
| 單位不可空白 | ✅ 適用 | 訊息為「採買單位不可空白」 |
| 「個」不可刪除 | ✅ 適用 | 備份裡沒有「個」時,還原後自動補回**清單最前面** |
| 單位**筆數**上限 | ❌ 不存在 | — |

> **釐清一個常見誤解**:6 是**字數**上限,不是**筆數**上限。程式中沒有任何限制單位筆數的邏輯(`normalizeShoppingUnitBackupOptions` 只做長度、空白與重複檢查)。設定頁輸入框的 `maxlength="6"` 與 placeholder「最多 6 個字」講的也是字數。

## 四、失敗語意:全有或全無

還原是**原子操作**。`applyPersonalStatePayload()` 先快照 12 個 key 的原值,任一 `setItem` 失敗即逐一回復並向上拋出;`restorePersonalState()` 的所有驗證都在寫入之前完成。

**任何一項驗證失敗 → 整批不還原,裝置維持原狀,不套用主題,只吐一則錯誤訊息。** 不存在「還原了一半」的狀態。

## 五、複驗紀錄(2026-07-30)

> ⚠️ **本節為當時的歷史裁定,其中「不升 v9」一條已被第六節取代。** v81 因想逛 key 的識別語意變更而升版,現行版本為 **v9**(見本檔開頭「現行版本」與第六節)。保留本節是為了記錄當時的判斷理由,不是現行契約。

- **無安全還原斷點**:v1–v8 逐版本實測,全部可還原成功,無需犧牲任何版本。
- **不升 v9**:P3 原提案要升版納入 `trip_shopping_units`,複驗發現該欄位已於 SW v72 的 v8 納入(`personalStateJson()` 已含 `shoppingUnits`)。無新欄位卻升版,只會讓已發出的 v8 備份被 v8 裝置拒絕,憑空製造相容斷點。經 Bar 裁定維持 `PERSONAL_STATE_VERSION = 8`。
- **測試覆蓋缺口已補**:此前僅 v1／v2／v4／v8 有還原測試,v3／v5／v6／v7 完全沒有;且既有 `settings-backup-ux.test.js` 用簡化假 store,跑不到真正的遷移邏輯。新增的矩陣測試注入真實實作,並經對照驗證(破壞 `payload.version<8` 分支後測試確實失敗)。

## 六、複驗紀錄(2026-08-02,v9)

- **升版原因是識別語意變更,不是新增欄位**:`wants` 欄位本身沒變,但 key 的意義變了。若讓新舊格式都宣稱是 v8,兩種互不相容的 key 會共用同一個版本號,還原時無從判斷該不該轉換。
- **轉換不採信任何 index**:本機與備份的舊 key 都只以「樓層＋店名」搜尋候選,唯一才轉、模糊即棄。已由測試鎖住(`tests/shop-want-stable-key.test.js` 與還原矩陣的模糊案例)。
- **`shopWantKey()` 更名為 `shopWantListStateKey()`**:原名同時暗示「想逛清單展開狀態」與「想逛標記」兩種用途,而它其實只負責前者。更名以免日後再被誤用為 store want key。

## 七、複驗紀錄(2026-10-08,v10)

- **升版原因是新增旅程身分**:Bar 於 2026-10-08 核准第二階段「連接新旅程」。待送團體帳若跨旅程還原,會在補送時寫進另一份試算表;舊版 App 若不拒絕 v10,也就擋不住。
- **舊備份的處理**:v1–v9 沒有旅程身分,只可能來自岡山旅程,因此只允許還原到岡山舊旅程的裝置。
- **測試**:`tests/personal-state-restore-matrix.test.js` 新增 v10 共同契約與六種旅程比對情境,並以刪除比對的對照實驗確認測試會失敗。

## 八、複驗紀錄(2026-11-01,v11)

- **升版原因是個人帳的新欄位**:Bar 於 2026-10-31～11-01 核准退稅追蹤(backlog #63)。稅額與實際退稅存在每筆個人帳上(個人帳只在手機,不進試算表),舊版 App 會在正規化時丟掉。
- **舊備份的處理**:v1–v10 沒有這幾欄,還原後視為「沒有稅額、還沒退」;不編造退稅。
- **測試**:`tests/personal-state-restore-matrix.test.js` 加入 v11 共同契約與退稅欄位原樣還原;`tests/browser/refund-tracking-v178.spec.js` 以真實的 `personalStateJson()` 與 `normalizePersonalLedgerRecord()` 驗證欄位保留、舊帳補 `null`。

## 九、複驗紀錄(2026-12-11,v12)

- **升版原因是採買清單新增備註／規格欄位**:Bar 於 2026-12-11 核准採買優化 `P7`,每筆採買項目新增選填 `note`（最多 120 字,記顏色、容量或預算上限）。舊版 App 的 `normalizeShoppingItem()` 會丟棄該欄位,因此升版讓舊 App 明確拒絕。
- **舊備份的處理**:v1–v11 沒有 `note`,還原時由 `normalizeShoppingItem()` 一律補空字串 `''`。
- **測試**:`tests/personal-state-restore-matrix.test.js` 加入 v12 共同契約與 `note` 原樣還原（v13 明確拒絕）;`tests/shopping-ledger-links.test.js` 驗證空白摺疊、型別與 120 字上限。

## 未來新增備份欄位時

1. **必須升版**,並在 `PERSONAL_STATE_SUPPORTED_VERSIONS` 加入新版本。
2. 在 `validatePersonalStatePayload()` 為低版本定義該欄位的預設值 —— 「保留裝置現值」與「補空值」是兩種不同語意,依欄位性質選擇並寫入本檔表格。
3. 於 `tests/personal-state-restore-matrix.test.js` 補上新版本的代表性 payload 與斷言。
4. 同步更新本檔。**四項缺一即為交付缺陷。**
