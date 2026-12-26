/* tests/browser/settings-grouped-root.spec.js — v74 設定根頁群組列表 Browser QA
   ============================================================
   對應設計規格 §6.2 必須重新驗證的項目。Node 契約測試證明「渲染字串長什麼樣」,
   這裡證明的是真實 layout 與跨頁狀態:三個寬度下的水平溢位、六主題可讀性、
   測試模式關→開→關的完整循環與根頁警告列同步、legacy deep link 真的抵達可關閉的頁面。
   ============================================================ */
const {test,expect}=require('./support/test');
const {collectPageErrors,installOfflineAppNetwork,openApp,waitForSyncToSettle}=require('./support/qa-fixture');

test.describe.configure({mode:'serial'});

const WIDTHS=[{w:320,h:700},{w:375,h:812},{w:390,h:844}];

async function openSettingsRoot(page){
  await page.evaluate(()=>{ if(document.getElementById('settingsOverlay'))closeSettings(); openSettings('root'); });
  await page.waitForSelector('#settingsOverlay .settings-panel');
}

async function setTestMode(page,on){
  await page.evaluate(value=>{
    openSettings('test-mode');
    const box=document.querySelector('#settingsOverlay #ledgerTestModeSection input[type=checkbox]');
    box.checked=value;
    setLedgerTestMode(box);
  },on);
}

test('四群組根頁在 320／375／390px 下沒有水平溢位,列高與觸控面積達標',async({page})=>{
  const pageErrors=collectPageErrors(page);
  await installOfflineAppNetwork(page);
  await openApp(page);
  await waitForSyncToSettle(page);
  await page.evaluate(()=>localStorage.setItem('trip_member','Bar 測試超長身分名稱 ABCDEFGHIJKLMNOPQRSTUVWXYZ'));

  for(const size of WIDTHS){
    await page.setViewportSize({width:size.w,height:size.h});
    await openSettingsRoot(page);
    const state=await page.evaluate(()=>{
      const panel=document.querySelector('#settingsOverlay .settings-panel');
      const rows=Array.from(panel.querySelectorAll('.settings-row'));
      const identityName=panel.querySelector('#settingsCurrentMember');
      const identityActions=panel.querySelector('.settings-identity-actions');
      const identityStyle=getComputedStyle(identityName);
      return {
        groups:Array.from(panel.querySelectorAll('.settings-group-title'),el=>el.textContent),
        docScrollWidth:document.documentElement.scrollWidth,
        docClientWidth:document.documentElement.clientWidth,
        docOverflow:document.documentElement.scrollWidth>document.documentElement.clientWidth,
        panelScrollWidth:panel.scrollWidth,
        panelClientWidth:panel.clientWidth,
        panelOverflow:panel.scrollWidth>panel.clientWidth,
        rootScrollHeight:panel.scrollHeight,
        viewportHeight:window.innerHeight,
        rowOverflow:rows.filter(row=>row.scrollWidth>row.clientWidth).length,
        minRowHeight:Math.min(...rows.map(row=>Math.round(row.getBoundingClientRect().height))),
        minActionHeight:Math.min(...Array.from(panel.querySelectorAll('.settings-identity-actions .btn'),
          btn=>Math.round(btn.getBoundingClientRect().height))),
        identityWhiteSpace:identityStyle.whiteSpace,
        identityOverflowX:identityStyle.overflowX,
        identityClearOfActions:identityName.getBoundingClientRect().right<=identityActions.getBoundingClientRect().left
      };
    });
    expect(state.groups,`群組順序 @${size.w}px`).toEqual(['個人','記帳','旅程','資料']);
    expect(state.docOverflow,`document 水平溢位 @${size.w}px`).toBe(false);
    expect(state.panelOverflow,`panel 水平溢位 @${size.w}px`).toBe(false);
    expect(state.rowOverflow,`列水平溢位 @${size.w}px`).toBe(0);
    expect(state.minRowHeight,`最小列高 @${size.w}px`).toBeGreaterThanOrEqual(52);
    expect(state.minActionHeight,`身分按鈕觸控高度 @${size.w}px`).toBeGreaterThanOrEqual(38);
    expect(state.identityWhiteSpace,`身分名稱不換行 @${size.w}px`).toBe('nowrap');
    expect(state.identityOverflowX,`身分名稱隱藏溢位 @${size.w}px`).toBe('hidden');
    expect(state.identityClearOfActions,`身分名稱不覆蓋動作按鈕 @${size.w}px`).toBe(true);

    for(const pageId of ['options','options-category','options-pay-method','options-shopping-unit']){
      await page.evaluate(id=>openSettings(id),pageId);
      const customLayout=await page.evaluate(()=>{
        const panel=document.querySelector('#settingsOverlay .settings-panel');
        const rows=Array.from(panel.querySelectorAll('.ledger-option-row'));
        return {
          page:settingsUiState.page,
          panelOverflow:panel.scrollWidth>panel.clientWidth,
          missingNamedRows:rows.filter(row=>!row.querySelector('.ledger-option-name')).length,
          overlappingRows:rows.filter(row=>{
            const name=row.querySelector('.ledger-option-name');
            const actions=row.querySelector(':scope>div');
            return name&&actions&&name.getBoundingClientRect().right>actions.getBoundingClientRect().left;
          }).length,
          tooShort:Array.from(panel.querySelectorAll('button,input')).filter(control=>control.getBoundingClientRect().height<36).length
        };
      });
      expect(customLayout.page).toBe(pageId);
      expect(customLayout.panelOverflow,`${pageId} panel overflow @${size.w}px`).toBe(false);
      expect(customLayout.missingNamedRows,`${pageId} option names use the layout contract @${size.w}px`).toBe(0);
      expect(customLayout.overlappingRows,`${pageId} option controls do not cover names @${size.w}px`).toBe(0);
      expect(customLayout.tooShort,`${pageId} controls retain touch height @${size.w}px`).toBe(0);
    }
  }
  expect(pageErrors).toEqual([]);
});

test('測試模式關→開→關的完整循環,根頁警告列即時同步且回到正式帳本',async({page})=>{
  const pageErrors=collectPageErrors(page);
  await installOfflineAppNetwork(page);
  await openApp(page);
  await waitForSyncToSettle(page);

  /* 關閉時:根頁完全不渲染測試模式,不留隱藏節點 */
  await openSettingsRoot(page);
  const off=await page.evaluate(()=>{
    const panel=document.querySelector('#settingsOverlay .settings-panel');
    return {
      warningRow:!!panel.querySelector('.settings-testmode-row'),
      mentionsTestMode:panel.innerHTML.includes('測試模式'),
      anyToggle:!!panel.querySelector('input[onchange*="setLedgerTestMode"]')
    };
  });
  expect(off.warningRow).toBe(false);
  expect(off.mentionsTestMode).toBe(false);
  expect(off.anyToggle).toBe(false);

  /* 診斷面板不再承擔測試模式入口；控制頁與 TEST universe 本身仍保留。 */
  await page.evaluate(()=>openDiagnostics());
  await expect(page.locator('#diagnosticOverlay')).not.toContainText('團體帳測試模式');
  await expect(page.locator('#diagnosticOverlay button[onclick="openTestModeSettings()"]')).toHaveCount(0);
  const controlPage=await page.evaluate(()=>{
    closeDiagnostics();
    openSettings('test-mode');
    return {
      page:settingsUiState.page,
      hasCheckbox:!!document.querySelector('#settingsOverlay #ledgerTestModeSection input[type=checkbox]')
    };
  });
  expect(controlPage.page).toBe('test-mode');
  expect(controlPage.hasCheckbox).toBe(true);

  /* 開啟後:根頁底部出現條件式警告列,且仍然沒有可直接切換的控制項 */
  await setTestMode(page,true);
  await openSettingsRoot(page);
  const on=await page.evaluate(()=>{
    const panel=document.querySelector('#settingsOverlay .settings-panel');
    const row=panel.querySelector('.settings-testmode-row');
    const groups=Array.from(panel.querySelectorAll('.settings-group'));
    return {
      present:!!row,
      text:row&&row.textContent,
      height:row&&Math.round(row.getBoundingClientRect().height),
      normalHeight:Math.round(panel.querySelector('.settings-row').getBoundingClientRect().height),
      insideLedgerGroup:!!(row&&groups[1].contains(row)),
      isLastInGroup:!!(row&&groups[1].querySelector('.settings-group-card').lastElementChild===row),
      anyToggle:!!panel.querySelector('input[onchange*="setLedgerTestMode"]')
    };
  });
  expect(on.present).toBe(true);
  expect(on.text).toContain('團體帳測試模式已開啟');
  expect(on.insideLedgerGroup).toBe(true);
  expect(on.isLastInGroup).toBe(true);
  expect(on.anyToggle).toBe(false);
  expect(on.height).toBeLessThanOrEqual(on.normalHeight);

  /* legacy deep link:分帳頁 TEST banner 用的正是這個 target,必須抵達可關閉的頁面 */
  const deepLink=await page.evaluate(()=>{
    closeSettings();
    openSettings('ledgerTestModeSection');
    const box=document.querySelector('#settingsOverlay #ledgerTestModeSection input[type=checkbox]');
    return {page:settingsUiState.page,reachedToggle:!!box,checked:!!(box&&box.checked)};
  });
  expect(deepLink.page).toBe('test-mode');
  expect(deepLink.reachedToggle).toBe(true);
  expect(deepLink.checked).toBe(true);

  /* 關閉後:警告列立即消失,分帳回到正式帳本 */
  await setTestMode(page,false);
  await openSettingsRoot(page);
  const after=await page.evaluate(()=>{
    const panel=document.querySelector('#settingsOverlay .settings-panel');
    return {
      warningRow:!!panel.querySelector('.settings-testmode-row'),
      mentionsTestMode:panel.innerHTML.includes('測試模式'),
      universe:String(ledgerUniverseMode())
    };
  });
  expect(after.warningRow).toBe(false);
  expect(after.mentionsTestMode).toBe(false);
  expect(after.universe).toBe('formal');
  expect(pageErrors).toEqual([]);
});

test('六個主題下群組卡片、分隔線與文字都保持可讀',async({page})=>{
  const pageErrors=collectPageErrors(page);
  await installOfflineAppNetwork(page);
  await openApp(page);
  await waitForSyncToSettle(page);
  await setTestMode(page,true);
  await openSettingsRoot(page);

  const readings=await page.evaluate(()=>{
    function luminance(color){
      const parts=color.match(/[\d.]+/g).slice(0,3).map(Number).map(value=>{
        const channel=value/255;
        return channel<=0.03928?channel/12.92:Math.pow((channel+0.055)/1.055,2.4);
      });
      return 0.2126*parts[0]+0.7152*parts[1]+0.0722*parts[2];
    }
    function contrast(a,b){
      const first=luminance(a),second=luminance(b);
      return (Math.max(first,second)+0.05)/(Math.min(first,second)+0.05);
    }
    const result={};
    THEME_IDS.forEach(id=>{
      applyTheme(id,{persist:false});
      closeSettings();
      openSettings('root');
      const panel=document.querySelector('#settingsOverlay .settings-panel');
      const card=panel.querySelector('.settings-group-card');
      const cardBg=getComputedStyle(card).backgroundColor;
      const paper=getComputedStyle(document.body).backgroundColor;
      const second=panel.querySelectorAll('.settings-group-card>*')[1];
      const warning=panel.querySelector('.settings-testmode-row');
      const warningTitle=warning.querySelector('.settings-row-main b');
      const warningSummary=warning.querySelector('.settings-row-summary');
      const warningTitleColor=getComputedStyle(warningTitle).color;
      const warningSummaryColor=getComputedStyle(warningSummary).color;
      result[id]={
        dividerWidth:parseFloat(getComputedStyle(second).borderTopWidth),
        groupTitle:contrast(getComputedStyle(panel.querySelector('.settings-group-title')).color,paper),
        rowTitle:contrast(getComputedStyle(panel.querySelector('.settings-row-main b')).color,cardBg),
        summary:contrast(getComputedStyle(panel.querySelector('.settings-row-summary')).color,cardBg),
        icon:contrast(getComputedStyle(panel.querySelector('.settings-row-icon')).color,cardBg),
        warningBackground:cardBg,
        warningTitleColor,
        warningTitle:contrast(warningTitleColor,cardBg),
        warningSummaryColor,
        warningSummary:contrast(warningSummaryColor,cardBg)
      };
      openSettings('options');
      const hub=document.querySelector('#settingsOverlay .settings-options-hub');
      const hubCard=hub.querySelector('.settings-group-card');
      const hubCardBg=getComputedStyle(hubCard).backgroundColor;
      result[id].hubHelp=contrast(getComputedStyle(hub.querySelector('.settings-help')).color,getComputedStyle(document.body).backgroundColor);
      result[id].hubTitle=contrast(getComputedStyle(hub.querySelector('.settings-row-main b')).color,hubCardBg);
      result[id].hubSummary=contrast(getComputedStyle(hub.querySelector('.settings-row-summary')).color,hubCardBg);
      openSettings('options-shopping-unit');
      result[id].defaultVisible=!!document.querySelector('#settingsOverlay .ledger-option-default');
    });
    applyTheme('ocean',{persist:false});
    return result;
  });

  for(const [id,reading] of Object.entries(readings)){
    expect(reading.warningTitle,`${id} test-mode warning title contrast`).toBeGreaterThanOrEqual(4.5);
    expect(reading.warningSummary,`${id} test-mode warning summary contrast`).toBeGreaterThanOrEqual(4.5);
  }

  for(const [id,reading] of Object.entries(readings)){
    /* 分隔線必須真的畫出來 —— .settings-row 的 border:0 曾經把它整個蓋掉 */
    expect(reading.dividerWidth,`${id} 群組分隔線`).toBeGreaterThan(0);
    expect(reading.groupTitle,`${id} 群組標題對比`).toBeGreaterThanOrEqual(4.5);
    expect(reading.rowTitle,`${id} 列標題對比`).toBeGreaterThanOrEqual(4.5);
    expect(reading.summary,`${id} 摘要對比`).toBeGreaterThanOrEqual(4.5);
    expect(reading.icon,`${id} 圖示對比`).toBeGreaterThanOrEqual(3);
    expect(reading.hubHelp,`${id} 自訂項目說明對比`).toBeGreaterThanOrEqual(4.5);
    expect(reading.hubTitle,`${id} 自訂項目標題對比`).toBeGreaterThanOrEqual(4.5);
    expect(reading.hubSummary,`${id} 自訂項目數量對比`).toBeGreaterThanOrEqual(4.5);
    expect(reading.defaultVisible,`${id} 預設採買單位標示`).toBe(true);
  }
  expect(pageErrors).toEqual([]);
});

test('根頁與各子頁(含 test-mode)各自保存捲動位置',async({page})=>{
  const pageErrors=collectPageErrors(page);
  await installOfflineAppNetwork(page);
  await openApp(page);
  await waitForSyncToSettle(page);

  /* 刻意用最窄視窗讓面板一定可捲動,否則 scrollTop 永遠是 0,這條就驗不到東西 */
  await page.setViewportSize({width:320,height:420});
  await openSettingsRoot(page);

  const state=await page.evaluate(()=>{
    const panel=()=>document.querySelector('#settingsOverlay .settings-panel');
    const scrollable=panel().scrollHeight>panel().clientHeight;
    panel().scrollTop=30;
    const rootScroll=Math.round(panel().scrollTop);
    openSettingsPage('data');
    const dataStart=Math.round(panel().scrollTop);
    panel().scrollTop=45;
    const dataScroll=Math.round(panel().scrollTop);
    openSettingsPage('root');
    const rootRestored=Math.round(panel().scrollTop);
    openSettingsPage('data');
    const dataRestored=Math.round(panel().scrollTop);
    openSettingsPage('root');
    openSettingsPage('test-mode');
    /* captureSettingsScroll() 是在「離開某頁」時才寫入該頁的 slot,
       所以 test-mode 的 slot 要等返回根頁之後才存在 —— 這裡刻意在離開後才讀。 */
    openSettingsPage('root');
    openSettingsPage('health');
    panel().scrollTop=10;
    const healthScroll=Math.round(panel().scrollTop);
    openSettingsPage('root');
    openSettingsPage('health');
    const healthRestored=Math.round(panel().scrollTop);
    openSettingsPage('root');
    const slots=Object.keys(settingsUiState.scrollTopByPage);
    return {scrollable,rootScroll,dataStart,dataScroll,rootRestored,dataRestored,healthScroll,healthRestored,slots};
  });

  expect(state.scrollable,'面板在此視窗下必須可捲動,否則本測試無效').toBe(true);
  expect(state.dataStart,'進入子頁時從自己的位置開始').toBe(0);
  expect(state.rootRestored,'返回根頁恢復根頁捲動位置').toBe(state.rootScroll);
  expect(state.dataRestored,'重新進入子頁恢復子頁捲動位置').toBe(state.dataScroll);
  expect(state.slots).toContain('test-mode');
  expect(state.slots).toContain('health');
  expect(state.healthRestored).toBe(state.healthScroll);

  await page.evaluate(()=>openSettings('options'));
  const categoryCount=await page.evaluate(()=>ledgerCategoryStore.all().length);
  await expect(page.getByRole('button',{name:new RegExp('記帳類別.*'+categoryCount+' 項')})).toBeVisible();
  await expect(page.getByRole('button',{name:/支付方式.*\d+ 項/})).toBeVisible();
  await expect(page.getByRole('button',{name:/採買單位.*\d+ 項/})).toBeVisible();

  await page.getByRole('button',{name:/記帳類別/}).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading',{name:'記帳類別'})).toBeVisible();
  await page.locator('#ledgerOptionInput_category').fill('旅費');
  await page.getByRole('button',{name:'新增'}).click();
  await expect(page.locator('.ledger-option-row',{hasText:'旅費'})).toBeVisible();
  expect(await page.evaluate(()=>settingsUiState.page)).toBe('options-category');
  await page.getByRole('button',{name:'上移 旅費'}).click();
  expect(await page.evaluate(()=>settingsUiState.page)).toBe('options-category');
  /* v163 L4:刪除前會確認,並說明舊紀錄仍保留名稱 */
  const deleteDialog=page.waitForEvent('dialog').then(async dialog=>{const message=dialog.message();await dialog.accept();return message;});
  await page.getByRole('button',{name:'刪除 旅費'}).click();
  expect(await deleteDialog).toContain('刪除「旅費」');
  await expect(page.locator('.ledger-option-row',{hasText:'旅費'})).toHaveCount(0);

  await page.getByRole('button',{name:'返回自訂項目'}).click();
  await expect(page.getByRole('heading',{name:'自訂項目'})).toBeVisible();
  expect(await page.evaluate(()=>ledgerCategoryStore.all().length)).toBe(categoryCount);
  await page.getByRole('button',{name:/支付方式/}).focus();
  await page.keyboard.press('Space');
  await expect(page.getByRole('heading',{name:'支付方式'})).toBeVisible();
  expect(await page.evaluate(()=>settingsUiState.page)).toBe('options-pay-method');

  await page.getByRole('button',{name:'返回自訂項目'}).click();
  await page.getByRole('button',{name:/採買單位/}).click();
  const defaultUnitRow=page.locator('.ledger-option-row').filter({has:page.locator('.ledger-option-name',{hasText:'個'})}).first();
  await expect(defaultUnitRow.locator('.ledger-option-default')).toHaveText('預設');
  await defaultUnitRow.getByRole('button',{name:'刪除 個'}).click();
  await expect(page.locator('#toast')).toContainText('無法刪除');
  expect(await page.evaluate(()=>({page:settingsUiState.page,hasDefault:shoppingUnitStore.all().includes('個')}))).toEqual({page:'options-shopping-unit',hasDefault:true});
  expect(pageErrors).toEqual([]);
});

test('照片健康狀態維持在資料群組並通過子頁路由與三種手機寬度',async({page})=>{
  const pageErrors=collectPageErrors(page);
  await installOfflineAppNetwork(page);
  await openApp(page);
  await waitForSyncToSettle(page);
  await openSettingsRoot(page);

  const storageRow=page.getByRole('button',{name:/資料與照片狀態/});  // v198:資料健康與照片健康合成一頁
  const ordering=await page.evaluate(()=>['旅程','資料'].map(title=>{
    const group=Array.from(document.querySelectorAll('#settingsOverlay .settings-group')).find(group=>group.querySelector('.settings-group-title').textContent===title);
    return Array.from(group.querySelectorAll('.settings-row-main b'),node=>node.textContent);
  }));
  /* v153：旅途紀錄與診斷面板加在照片健康狀態與過往旅程之間 */
  /* v185(Bar 2026-11-10):四個偏技術的入口收進「疑難排解」,不直接放在根頁 */
  /* v260:旅程的三列分到「旅程」群組(邀請旅伴只在進行中的旅程出現) */
  expect(ordering).toEqual([['目前旅程','邀請旅伴','過往旅程'],['疑難排解','資料與版本']]);
  await page.getByRole('button',{name:/^疑難排解/}).click();
  await expect(page.locator('#settingsTitle')).toHaveText('疑難排解');
  expect(await page.evaluate(()=>Array.from(document.querySelectorAll('#settingsOverlay .settings-row-main b'),node=>node.textContent))).toEqual(['資料與照片狀態','旅途紀錄','診斷面板']);
  await storageRow.click();
  await expect(page.getByRole('heading',{name:'資料與照片狀態'})).toBeVisible();

  for(const size of WIDTHS){
    await page.setViewportSize({width:size.w,height:size.h});
    const layout=await page.evaluate(()=>{
      const root=document.documentElement,panel=document.querySelector('#settingsOverlay .settings-panel');
      const actions=Array.from(panel.querySelectorAll('.shopping-photo-storage-action'));
      return {
        scrollWidth:root.scrollWidth,clientWidth:root.clientWidth,
        panelScrollWidth:panel.scrollWidth,panelClientWidth:panel.clientWidth,
        actionCount:actions.length,
        minActionHeight:actions.length?Math.min(...actions.map(node=>node.getBoundingClientRect().height)):0
      };
    });
    expect(layout.scrollWidth-layout.clientWidth,`document overflow @${size.w}`).toBe(0);
    expect(layout.panelScrollWidth-layout.panelClientWidth,`settings overflow @${size.w}`).toBe(0);
    expect(layout.actionCount).toBeGreaterThanOrEqual(2);
    expect(layout.minActionHeight).toBeGreaterThanOrEqual(52);
  }

  await page.getByRole('button',{name:/返回/}).click();
  await expect(page.getByRole('button',{name:/資料與照片狀態/})).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test('健康子頁立即重繪或關閉重開仍直接顯示所有明細',async({page})=>{
  await installOfflineAppNetwork(page);await openApp(page);await waitForSyncToSettle(page);
  await page.evaluate(()=>openSettings('health'));
  for(let attempt=0;attempt<4;attempt++){
    await page.evaluate(()=>rerenderOpenSettingsPage());
    await expect(page.locator('.settings-health-row')).toHaveCount(3);   // v202:照片沒問題時不在概況重複一列
    await expect(page.locator('.settings-health-list')).toBeVisible();
  }
  await page.evaluate(()=>{
    closeSettings();openSettings('health');
  });
  await expect(page.locator('.settings-health-list')).toBeVisible();
});

test('資料健康入口保留警告，明細更新與三種手機寬度正常',async({page})=>{
  const pageErrors=collectPageErrors(page);
  await installOfflineAppNetwork(page);await openApp(page);await waitForSyncToSettle(page);
  await page.evaluate(()=>{
    localStorage.removeItem('trip_sync_last_failure');if(typeof SHEETS!=='undefined'&&typeof SRC!=='undefined')SHEETS.forEach(s=>{SRC[s.key]='online';});if(typeof setSyncState==='function')setSyncState('online');localStorage.setItem('trip_ledger_queue',JSON.stringify([{id:'health-1'},{id:'health-2'}]));localStorage.setItem('trip_ledger_queue_owner','sheet:qa-trip');
    openSettings('root');
  });
  /* v185:警告先出現在根頁的「疑難排解」那一列,點進去才是資料健康狀態 */
  await expect(page.getByRole('button',{name:/^疑難排解/})).toContainText('1 項需注意');
  await page.getByRole('button',{name:/^疑難排解/}).click();
  const entry=page.getByRole('button',{name:/^資料與照片狀態/});  // v198:合成一頁
  /* v260:問題直接列在疑難排解最上面 */
  await expect(page.locator('.settings-issue')).toHaveCount(1);
  await expect(page.locator('.data-issue-shared')).toContainText('2 筆團體帳還沒送出');
  await entry.focus();await page.keyboard.press('Space');
  const health=page.locator('.settings-data-health');
  await expect(health.locator('.settings-health-list')).toBeVisible();
  await expect(health).toContainText('2 筆待送出');
  await page.evaluate(()=>{
    localStorage.removeItem('trip_ledger_queue');rerenderOpenSettingsPage();
  });
  await expect(health).toContainText('資料狀態正常');
  await expect(health.locator('.data-health-shared')).toContainText('本機無待送紀錄');
  await expect(health.locator('.settings-health-list')).toBeVisible();
  for(const size of WIDTHS){
    await page.setViewportSize({width:size.w,height:size.h});
    const layout=await page.evaluate(()=>{
      const panel=document.querySelector('#settingsOverlay .settings-panel');
      return {overflow:panel.scrollWidth>panel.clientWidth||document.documentElement.scrollWidth>document.documentElement.clientWidth};
    });
    expect(layout.overflow).toBe(false);
    await expect(health.locator('.settings-health-list')).toBeVisible();
  }
  await expect(page.getByRole('button',{name:'過往旅程',exact:true})).toHaveCount(0);
  expect(pageErrors).toEqual([]);
});
