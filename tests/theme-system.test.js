const assert=require('assert');
const {appVersion}=require('./support/version');
const fs=require('fs');
const vm=require('vm');

function escapeRegExp(value){return String(value).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}
function themeBlock(html,id){
  const selector=id==='ocean'?':root,[data-theme="ocean"]':'[data-theme="'+id+'"]';
  const start=html.indexOf(selector);
  assert(start>=0,'theme block exists: '+id);
  const open=html.indexOf('{',start);
  const close=html.indexOf('}',open);
  return html.slice(open+1,close);
}
function cssValue(block,name){
  const match=block.match(new RegExp(escapeRegExp(name)+':\\s*([^;]+)'));
  assert(match,'CSS value exists: '+name);
  return match[1].trim();
}
function presentationBlock(html){
  const start=html.indexOf(':root{');
  assert(start>=0,'non-theme presentation token block exists');
  return html.slice(start+6,html.indexOf('}',start));
}
function hexToRgb(hex){
  const value=hex.replace('#','');
  return [0,2,4].map(index=>parseInt(value.slice(index,index+2),16));
}
function relativeLuminance(hex){
  const channels=hexToRgb(hex).map(value=>{
    const channel=value/255;
    return channel<=0.03928?channel/12.92:Math.pow((channel+0.055)/1.055,2.4);
  });
  return 0.2126*channels[0]+0.7152*channels[1]+0.0722*channels[2];
}
function contrastRatio(first,second){
  const a=relativeLuminance(first);
  const b=relativeLuminance(second);
  return (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);
}
function rgbDistance(first,second){
  const a=hexToRgb(first),b=hexToRgb(second);
  return Math.sqrt(a.reduce((sum,value,index)=>sum+Math.pow(value-b[index],2),0));
}
function hueDegrees(hex){
  const [red,green,blue]=hexToRgb(hex).map(value=>value/255);
  const max=Math.max(red,green,blue),min=Math.min(red,green,blue),delta=max-min;
  if(!delta)return 0;
  let hue=max===red?(green-blue)/delta:max===green?2+(blue-red)/delta:4+(red-green)/delta;
  hue=(hue*60+360)%360;
  return hue;
}
function hueDistance(first,second){
  const distance=Math.abs(hueDegrees(first)-hueDegrees(second));
  return Math.min(distance,360-distance);
}
function extractThemeIds(html){
  const match=html.match(/var THEME_IDS=(\[[^;]+\]);/);
  assert(match,'THEME_IDS declaration exists');
  return vm.runInNewContext(match[1]);
}

(function(){
  const html=fs.readFileSync('shell/'+appVersion()+'/index.html','utf8');
  const themeIds=['ocean','ivory','wisteria','cedar','tea','ehon','night'];   // v204:霧藍併入海洋; v227:新增夜航深色
  const tokenNames=[
    '--t-paper','--t-card','--t-chrome','--t-action','--t-select-bg','--t-cta-bg','--t-accent','--t-accent-bg',
    '--t-ink','--t-ink-soft','--t-ink-faint','--t-line','--t-line-soft','--t-tabbar','--t-secondary'
  ];
  themeIds.forEach(id=>{
    const block=themeBlock(html,id);
    tokenNames.forEach(name=>assert(block.includes(name+':'),id+' defines '+name));
    const paper=cssValue(block,'--t-paper');
    assert(contrastRatio(cssValue(block,'--t-action'),paper)>=4.5,id+' action contrast');
    assert(contrastRatio(cssValue(block,'--t-accent'),paper)>=3,id+' accent contrast');
    assert(contrastRatio(cssValue(block,'--t-ink'),paper)>=4.5,id+' ink contrast');
    assert(contrastRatio(cssValue(block,'--t-ink-soft'),paper)>=4.5,id+' soft ink contrast');
    assert(contrastRatio('#ffffff',cssValue(block,'--t-chrome'))>=4.5,id+' chrome contrast');
    /* --t-select-bg 是選取狀態底色,其上是 --t-chrome 文字、--t-action 邊框。
       2026-09-12:原為固定的 --mint:#d6e8e4,只服務 ocean 系;同一顆 chip 的邊框與文字卻逐主題,
       三分之二跟主題走、三分之一不跟。改為逐主題後三者一致。 */
    assert(contrastRatio(cssValue(block,'--t-chrome'),cssValue(block,'--t-select-bg'))>=4.5,id+' select-bg carries chrome text');
  });
  const cedarBlock=themeBlock(html,'cedar');
  assert.strictEqual(cssValue(cedarBlock,'--t-action'),'#2f6b4f');
  assert(contrastRatio('#ffffff',cssValue(cedarBlock,'--t-action'))>=4.5,'cedar action supports white text');
  assert.strictEqual(cssValue(themeBlock(html,'tea'),'--t-action'),'#836244');

  /* Break caught: Cedar, Mist and Tea drift back to near-identical white surfaces,
     coral accents and the same purple secondary color, making the theme picker cosmetic. */
  const priorityThemes=['cedar','tea','wisteria'].map(id=>({id,block:themeBlock(html,id)}));
  for(let i=0;i<priorityThemes.length;i++){
    for(let j=i+1;j<priorityThemes.length;j++){
      assert(
        rgbDistance(cssValue(priorityThemes[i].block,'--t-paper'),cssValue(priorityThemes[j].block,'--t-paper'))>=10,
        priorityThemes[i].id+' and '+priorityThemes[j].id+' keep visibly different page surfaces'
      );
      assert(
        hueDistance(cssValue(priorityThemes[i].block,'--t-accent'),cssValue(priorityThemes[j].block,'--t-accent'))>=20,
        priorityThemes[i].id+' and '+priorityThemes[j].id+' keep distinct accent families'
      );
    }
  }
  const prioritySecondaries=priorityThemes.map(theme=>cssValue(theme.block,'--t-secondary'));
  assert.strictEqual(new Set(prioritySecondaries).size,3,'priority themes no longer share one secondary color');
  assert(prioritySecondaries.every(color=>color!=='#7659a0'),'priority themes do not inherit the old shared purple secondary');
  /* v204(Bar 2026-11-19):霧藍和海洋太像,合併成海洋 */
  assert(!/\[data-theme="mist"\]\{/.test(html),'the mist theme block is gone');
  assert(html.includes("var THEME_MERGED={mist:'ocean'};"),'old mist devices map to ocean');
  assert(hueDegrees(cssValue(themeBlock(html,'tea'),'--t-accent'))>=195&&hueDegrees(cssValue(themeBlock(html,'tea'),'--t-accent'))<=225,'Tea uses a Kurashiki indigo accent');

  const baseBlock=themeBlock(html,'ocean');
  const sharedPresentation=presentationBlock(html);
  const presentationTokens={
    '--font-caption':'11px','--font-meta':'12px','--font-body':'14px','--font-title':'20px','--font-display':'24px',
    '--space-1':'4px','--space-2':'8px','--space-3':'12px','--space-4':'16px','--space-5':'24px',
    '--radius-sm':'6px','--radius-control':'10px','--radius-card':'14px','--radius-pill':'999px',
    '--status-pending-bg':'#fff3cf','--status-pending-ink':'#80600d',
    '--entry-secondary-border':'#cfe0dd','--entry-secondary-bg':'#f3f8f6',
    '--shopping-category-bg':'#fff7dc','--shopping-category-ink':'#8a6416',
    '--status-partial-bg':'#e8f0f2','--status-unverified-bg':'#fdf0e2',
    '--status-unverified-ink':'#9a5b18','--status-wait-ink':'#8b531a'
  };
  Object.keys(presentationTokens).forEach(name=>{
    assert.strictEqual(cssValue(sharedPresentation,name),presentationTokens[name],name+' keeps the approved non-theme scale');
  });
  [
    '--action-primary-bg','--action-primary-ink','--action-secondary-bg','--action-secondary-ink',
    '--action-secondary-border','--action-quiet-bg','--action-quiet-ink','--action-cta-bg','--action-cta-ink','--action-destructive-bg',
    '--action-destructive-ink','--diagnostic-success','--diagnostic-warning','--diagnostic-degraded','--diagnostic-error'
  ].forEach(name=>assert(sharedPresentation.includes(name+':'),name+' defines the shared presentation role'));
  [
    ['--paper','--t-paper'],['--card','--t-card'],['--sea-deep','--t-chrome'],
    ['--sea','--t-action'],['--coral','--t-accent'],['--coral-bg','--t-accent-bg'],
    ['--ink','--t-ink'],['--ink-soft','--t-ink-soft'],['--ink-faint','--t-ink-faint'],
    ['--line','--t-line'],['--line-soft','--t-line-soft'],['--violet','--t-secondary']
  ].forEach(([legacy,token])=>{
    assert.match(baseBlock,new RegExp(escapeRegExp(legacy)+':var\\('+escapeRegExp(token)+'\\)'));
  });
  assert.match(html,/\.btn\{[^}]*background:var\(--action-primary-bg\)[^}]*color:var\(--action-primary-ink\)/,
    'shared primary buttons consume action-role tokens');
  assert.match(html,/\.btn\.ghost\{[^}]*background:var\(--action-secondary-bg\)[^}]*color:var\(--action-secondary-ink\)[^}]*border:1px solid var\(--action-secondary-border\)/,
    'shared secondary buttons consume action-role tokens');
  assert.match(html,/\.btn\.cta\{[^}]*background:var\(--action-cta-bg\)/,
    'the commit CTA consumes the cta action role');
  assert.match(html,/\.btn\.danger\{[^}]*background:var\(--action-destructive-bg\)/,
    'destructive buttons consume the destructive action role');
  assert.doesNotMatch(html,/\.btn\.coral\{|class="btn coral"/,
    'the old .btn.coral class is gone from both CSS and markup');
  /* v125(backlog #39):destructive 不再是主題 accent。--coral 六主題下分別是
     橙紅／橙／粉紅／橙／琥珀／藍(焙茶 #405c7a),危險訊號不得隨佈景主題改變。
     固定紅 #8c1d2c 白字 9.02:1,紅字對各主題卡片 8.63-9.02。 */
  assert.match(sharedPresentation,/--action-destructive-bg:#8c1d2c/,
    'the destructive role is a fixed red, not the theme accent');
  assert.doesNotMatch(sharedPresentation,/--action-destructive-bg:var\(--coral\)/,
    'the destructive role no longer follows the theme accent');
  /* CTA 底色白字必須過 AA —— 這正是舊 .btn.coral 在海洋 3.60／象牙 3.68 的缺陷。 */
  themeIds.forEach(id=>{
    const ctaBg=cssValue(themeBlock(html,id),'--t-cta-bg');
    assert(contrastRatio('#ffffff',ctaBg)>=4.5,id+' cta background carries white text');
    assert(contrastRatio(id==='night'?'#f28b82':'#8c1d2c',cssValue(themeBlock(html,id),'--t-card'))>=4.5,id+' destructive red reads on the card surface');
  });
  assert.match(html,/\.ledger-sheet-back\{[^}]*border-radius:var\(--radius-pill\)[^}]*background:var\(--action-quiet-bg\)[^}]*color:var\(--action-quiet-ink\)[^}]*font-size:var\(--font-body\)/,
    'quiet sheet action consumes the shared quiet, radius, and typography roles');
  assert.match(html,/\.ledger-recent-badge\.pending\{background:var\(--status-pending-bg\);color:var\(--status-pending-ink\)\}/,
    'new Ledger pending badges consume fixed semantic status colors');
  assert.match(html,/\.ledger-entry-summary\{[^}]*border:1px solid var\(--entry-secondary-border\)[^}]*background:var\(--entry-secondary-bg\)/,
    'new Ledger entry disclosure consumes semantic surface colors');
  assert.match(html,/\.ledger-entry-secondary\{[^}]*border:1px solid var\(--entry-secondary-border\)[^}]*background:var\(--entry-secondary-bg\)/,
    'new Ledger entry disclosure body consumes semantic surface colors');
  assert.match(html,/\.shopping-category-badge\{[^}]*background:var\(--shopping-category-bg\)[^}]*color:var\(--shopping-category-ink\)/,
    'new Shopping category badge consumes semantic colors');
  assert.match(html,/\.shopping-link-partial\{background:var\(--status-partial-bg\)/,
    'new Shopping partial status consumes its semantic surface');
  assert.match(html,/\.shopping-link-unverified\{background:var\(--status-unverified-bg\);color:var\(--status-unverified-ink\)\}/,
    'new Shopping unverified status consumes semantic colors');
  assert.match(html,/\.shopping-detail-ledger-wait-note\{[^}]*background:var\(--status-unverified-bg\)[^}]*color:var\(--status-wait-ink\)/,
    'new Shopping wait note consumes semantic colors');
  assert.match(html,/--green:#367055/);
  assert.match(html,/--gold-ink:#85661c/);
  assert.match(html,/\.hotel \.h-lbl\{[^}]*color:var\(--gold-ink\)/);
  assert.match(html,/\.pretrip-count\{[^}]*color:var\(--gold-ink\)/);
  assert.match(html,/\.pc-rest-r\{[^}]*color:var\(--gold-ink\)/);

  assert.deepStrictEqual(Array.from(extractThemeIds(html)),themeIds);
  /* v80:六個主題一律淺色。系統深色外觀不得改寫任何 token —— 六組調色盤是照淺色設計的,
     而元件層還有約 108 處硬編碼淺色背景,token 級的深色模式永遠對不齊。
     改以 color-scheme:light 讓原生控制項與捲軸也維持淺色。 */
  assert(html.indexOf('@media(prefers-color-scheme:dark)')<0,'no automatic dark override remains');
  assert.match(html,/html\{[^}]*color-scheme:light/,'the document opts out of system dark rendering');
  const reducedStart=html.indexOf('@media(prefers-reduced-motion:reduce)');
  assert(reducedStart>=0,'reduced-motion override is defined');
  const reducedCss=html.slice(reducedStart,html.indexOf('}',reducedStart)+1);
  assert.match(reducedCss,/scroll-behavior:auto!important/,'reduced motion removes smooth scrolling');
  assert.match(reducedCss,/animation-duration:\.01ms!important/,'reduced motion collapses animation duration');
  assert.match(html,/var THEME_STORAGE_KEY='trip_theme'/);
  assert.match(html,/function normalizeThemeId\(/);
  assert.match(html,/function applyTheme\(/);
  assert.match(html,/function selectTheme\(/);
  assert.match(html,/function renderThemeSettingsSheet\(/);
  assert.match(html,/class="settings-theme-grid"/);
  const themeSheetSource=html.slice(html.indexOf('function renderThemeSettingsSheet('),html.indexOf('function renderSettingsProxyPage('));
  assert.doesNotMatch(themeSheetSource,/只影響這台裝置|成熟俐落|柔和安靜|自然沉穩/);

  /* v74 設定根頁群組列表:六個主題共用同一組語意 token,不得硬編碼任何顏色,
     否則在非 ocean 主題下分隔線／摘要文字會失去對比。 */
  const groupCssStart=html.indexOf('.settings-group{');
  assert(groupCssStart>=0,'grouped Settings CSS is present');
  const groupCss=html.slice(groupCssStart,html.indexOf('\n',groupCssStart));
  ['.settings-group-title','.settings-group-card','.settings-row','.settings-row-summary','.settings-testmode-row']
    .forEach(function(selector){
      assert(groupCss.includes(selector),'grouped Settings CSS defines '+selector);
    });
  assert.doesNotMatch(groupCss,/#[0-9a-fA-F]{3,8}\b/,'grouped Settings CSS declares no literal hex colors');
  assert.doesNotMatch(groupCss,/rgba?\(/,'grouped Settings CSS declares no literal rgb colors');
  assert.match(groupCss,/\.settings-row\{[^}]*min-height:52px/,'grouped Settings rows keep a 52px touch target');
  assert.match(groupCss,/\.settings-testmode-row \.settings-row-main b\{[^}]*var\(--ink\)/,
    'the warning row uses the high-contrast semantic text color');
  assert.doesNotMatch(groupCss,/\.settings-testmode-row \.settings-row-main b\{[^}]*var\(--coral\)/,
    'the warning row does not use coral for its main text');
  /* 實測過的回歸:.settings-row 的 border:0 與分隔線規則特異性相同,
     分隔線若寫在前面會被整個蓋掉,群組看起來就是一團沒有分隔的列。 */
  const dividerAt=html.indexOf('.settings-group-card>*+*{border-top:1px solid var(--line-soft)}');
  const rowResetAt=html.indexOf('.settings-row{');
  assert(dividerAt>=0,'the group divider rule is present');
  assert(dividerAt>rowResetAt,'the group divider rule follows .settings-row so its border:0 cannot erase it');

  const moduleStart=html.indexOf("var THEME_STORAGE_KEY='trip_theme'");
  const moduleEnd=html.indexOf('</script>',moduleStart);
  assert(moduleStart>=0&&moduleEnd>moduleStart,'theme module is bounded in a head script');
  const values={};
  let failedKey='';
  const storage={
    getItem(key){return Object.prototype.hasOwnProperty.call(values,key)?values[key]:null;},
    setItem(key,value){if(key===failedKey){failedKey='';throw new Error('storage denied');}values[key]=String(value);},
    failOnceOn(key){failedKey=key;}
  };
  const root={dataset:{}};
  const meta={content:'#0e3a44',setAttribute(name,value){if(name==='content')this.content=value;}};
  const logMessages=[];
  const sandbox={
    console,
    localStorage:storage,
    document:{
      documentElement:root,
      querySelector(selector){return selector==='meta[name="theme-color"]'?meta:null;}
    },
    AppLog:{repo(message){logMessages.push(message);}},
    toast(){},
    openSettings(){},
    Object,String,Array,JSON
  };
  vm.createContext(sandbox);
  vm.runInContext(html.slice(moduleStart,moduleEnd),sandbox);
  assert.strictEqual(sandbox.applyTheme('tea').id,'tea');
  assert.strictEqual(root.dataset.theme,'tea');
  assert.strictEqual(meta.content,'#49362b');
  assert.strictEqual(storage.getItem('trip_theme'),'tea');
  /* v204:霧藍併入海洋 —— 舊的 mist 直接換成海洋並存回去,不算未知主題 */
  assert.strictEqual(sandbox.applyTheme('mist').id,'ocean');
  assert.strictEqual(root.dataset.theme,'ocean');
  assert.strictEqual(storage.getItem('trip_theme'),'ocean');
  assert.strictEqual(logMessages.length,0,'a merged theme is not reported as unknown');
  assert.strictEqual(sandbox.applyTheme('unknown').id,'ocean');
  assert.strictEqual(root.dataset.theme,'ocean');
  assert.strictEqual(logMessages.length,1,'unknown stored theme is recorded once for diagnostics');
  storage.failOnceOn('trip_theme');
  const failed=sandbox.selectTheme('tea');
  assert.deepStrictEqual(JSON.parse(JSON.stringify(failed)),{ok:false});
  assert.strictEqual(root.dataset.theme,'ocean');
  assert.strictEqual(meta.content,'#0e3a44');

  const navStart=html.indexOf('<div class="tabbar">');
  const navMarkup=html.slice(navStart,html.indexOf('</div>',navStart)+6);
  ['🏠','🗺️','🏬','💴'].forEach(icon=>assert(!navMarkup.includes(icon),'main tab removes '+icon));
  const settingsStart=html.indexOf('<button class="settings-btn"');
  const settingsButtonMarkup=html.slice(settingsStart,html.indexOf('</button>',settingsStart)+9);
  assert(!settingsButtonMarkup.includes('⚙'),'Settings removes the gear Emoji');
  assert.strictEqual((navMarkup.match(/<svg /g)||[]).length,4,'four tabs use inline SVG');
  assert.match(settingsButtonMarkup,/<svg /);
  assert.match(html,/\.app-icon\{[^}]*stroke:currentColor[^}]*stroke-width:2/);
  assert.match(html,/\.tabbar-btn\.active\{[^}]*color:var\(--sea-deep\)/);
  assert.match(html,/\.tabbar-btn\.active::before/);
  const activeTabCss=html.match(/\.tabbar-btn\.active\{[^}]*\}/)[0];
  assert.doesNotMatch(activeTabCss,/var\(--coral\)/);
  assert.match(navMarkup,/id="splitTabBadge"/);
  assert.match(navMarkup,/aria-hidden="true"/);
  assert.match(settingsButtonMarkup,/aria-label="設定"/);
  assert.match(html,/<span class="logo logo-mark" id="diagnosticBadge"/);   // v184:紙飛機取代岡山桃子
  /* v149:交通 Emoji 改由 transportModeOf() 決定(並加上顏色),內容 Emoji 仍保留 */
  assert(html.includes("var mode=transportModeOf(drive),driveIcon=mode.icon;"),'content transport Emoji remains');
  ["{key:'flight',icon:'✈️'}","{key:'drive',icon:'🚗'}","{key:'walk',icon:'🚶'}","{key:'ferry',icon:'⛴'}","{key:'transit',icon:'🚌'}"].forEach(function(fragment){
    assert(html.includes(fragment),'transport Emoji kept: '+fragment);
  });

  assert.match(html,/var APP_RELEASE_NOTES=\[/);
  assert.match(html,/function renderAppReleaseNotes\(/);
  const releaseMatch=html.match(/var APP_RELEASE_NOTES=(\[[\s\S]*?\]);/);
  assert(releaseMatch,'release-note data is extractable');
  const notes=vm.runInNewContext(releaseMatch[1]);
  /* 「恰好五筆」是 v72 核准的設計,升版時由最新一筆擠掉最舊一筆,不是讓清單長大。
     最新一筆必須是目前版本(推導);其餘為歷史 release note,依裁定保留原字面。 */
  assert.strictEqual(notes.length,5,'Settings exposes exactly five user-facing releases');
  assert.strictEqual(notes[0].version,appVersion(),'the newest release note is the current version');
  /* v113 的主題辨識度說明已於 2026-09-12 隨 v118 加入而滾出五筆視窗(v72 核定的固定視窗設計),
     守著它的斷言完成任務後移除 —— 與 v111 的離線啟動說明同一處理。 */
  /* 滾動的五筆視窗:最新一筆是目前版本,其餘四筆是緊接在後的歷史版本。
     歷史版本刻意寫死字面值(見 tests/support/version.js 的適用範圍說明)。 */
  /* v144 的保存可靠性說明已於 2026-10-11 隨 v149 加入而滾出五筆視窗,同前一個處理。
     v145 的天氣說明隨 v150 加入而滾出,同前一個處理。
     v146 的首頁階段說明已於 2026-10-13 隨 v151 加入而滾出,同前一個處理。
     v147 的清除旅程說明已於 2026-10-13 隨 v152 加入而滾出,同前一個處理。
     v148 的同區串點說明已於 2026-10-13 隨 v153 加入而滾出,同前一個處理。
     v149 的首頁／交通標籤／字型說明已於 2026-10-14 隨 v154 加入而滾出,同前一個處理。
     v150 的連接新旅程說明已於 2026-10-14 隨 v155 加入而滾出,同前一個處理。
     v151 的出發前首頁說明已於 2026-10-15 隨 v156 加入而滾出,同前一個處理。
     v152 的診斷面板說明已於 2026-10-16 隨 v157 加入而滾出,同前一個處理。
     v153 的診斷面板重整說明已於 2026-10-16 隨 v158 加入而滾出,同前一個處理。
     v154 的我的總花費說明已於 2026-10-16 隨 v159 加入而滾出,同前一個處理。
     v155 的個人大卡說明已於 2026-10-30 隨 v160 加入而滾出,同前一個處理。
     v156 的出發前小修正說明已於 2026-10-30 隨 v161 加入而滾出,同前一個處理。
     v157 的代記團體帳說明已於 2026-10-30 隨 v162 加入而滾出,同前一個處理。
     v158 的串點卡說明已於 2026-10-30 隨 v163 加入而滾出,同前一個處理。
     v159 的旅途紀錄說明已於 2026-10-30 隨 v164 加入而滾出,同前一個處理。
     v160 的收款人結清說明已於 2026-10-30 隨 v165 加入而滾出,同前一個處理。
     v161 的還原與分帳設定說明已於 2026-10-30 隨 v166 加入而滾出,同前一個處理。
     v162 的付款人選單說明已於 2026-10-30 隨 v167 加入而滾出,同前一個處理。
     v163 的下一站與記帳小修正說明已於 2026-10-31 隨 v168 加入而滾出,同前一個處理。
     v164 的日本時間說明已於 2026-10-31 隨 v169 加入而滾出,同前一個處理。
     v165 的手機時區說明已於 2026-10-31 隨 v170 加入而滾出,同前一個處理。
     v166 的離線讀回說明已於 2026-10-31 隨 v171 加入而滾出,同前一個處理。
     v167 的收據照片說明已於 2026-10-31 隨 v172 加入而滾出,同前一個處理。
     v168 的當地幣別說明已於 2026-10-31 隨 v173 加入而滾出,同前一個處理。
     v169 的每趟稅說明已於 2026-10-31 隨 v174 加入而滾出,同前一個處理。
     v170 的不限日本說明已於 2026-10-31 隨 v175 加入而滾出,同前一個處理。
     v171 的收據辨識說明已於 2026-10-31 隨 v176 加入而滾出,同前一個處理。
     v172 的收據說明「!」已於 2026-10-31 隨 v177 加入而滾出,同前一個處理。
     v173 的支付方式與類別說明已於 2026-11-01 隨 v178 加入而滾出,同前一個處理。
     v174 的辨識結果彈出視窗說明已於 2026-11-03 隨 v179 加入而滾出,同前一個處理。
     v175 的收據照片下方品項按鈕說明已於 2026-11-03 隨 v180 加入而滾出,同前一個處理。
     v176 的收據免稅與稅率說明已於 2026-11-09 隨 v181 加入而滾出,同前一個處理。
     v177 的收據稅額說明已於 2026-11-09 隨 v182 加入而滾出,同前一個處理。
     v178 的退稅追蹤說明已於 2026-11-10 隨 v183 加入而滾出,同前一個處理。
     v179 的退稅清單分頁說明已於 2026-11-10 隨 v184 加入而滾出,同前一個處理。
     v180 的可退稅移到金額下方說明已於 2026-11-10 隨 v185 加入而滾出,同前一個處理。
     v185 的表單與設定精簡說明已於 2026-11-15 隨 v190 加入而滾出,同前一個處理。
     v186 的畫面清爽說明已於 2026-11-15 隨 v191 加入而滾出,同前一個處理。
     v187 的繪本主題說明已於 2026-11-15 隨 v192 加入而滾出,同前一個處理。
     v188 的航班卡說明已於 2026-11-16 隨 v193 加入而滾出,同前一個處理。
     v189 的資料健康說明已於 2026-11-16 隨 v194 加入而滾出,同前一個處理。 */
  assert.deepStrictEqual(Array.from(notes.slice(1),function(note){return note.version;}),['v258','v257','v256','v255']);
  /* v117 的選取表達說明已於 2026-09-12 隨 v122 加入而滾出五筆視窗，同前一個處理。
  /* v118 的顏色語意收斂說明已於 2026-09-13 隨 v123 加入而滾出五筆視窗,同前一個處理。
  /* v119 的攤疊區塊說明已於 2026-09-13 隨 v124 加入而滾出五筆視窗,同前一個處理。
  /* v120 的攤疊外框說明已於 2026-09-13 隨 v125 加入而滾出五筆視窗,同前一個處理。
  /* v121 的選取色說明已於 2026-09-23 隨 v126 加入而滾出五筆視窗,同前一個處理。
  /* v122 的採買存檔鈕說明已於 2026-09-23 隨 v127 加入而滾出五筆視窗,同前一個處理。
  /* v123 的篩選面板說明已於 2026-09-23 隨 v128 加入而滾出五筆視窗,同前一個處理。
  /* v124 的低對比字色說明已於 2026-09-23 隨 v129 加入而滾出五筆視窗,同前一個處理。
  /* v125 的刪除鈕定色說明已於 2026-09-23 隨 v130 加入而滾出五筆視窗,同前一個處理。
  /* v126 的死 CSS 清除說明已於 2026-09-23 隨 v131 加入而滾出五筆視窗,同前一個處理。
  /* v127 的「已處理」措辭說明已於 2026-09-24 隨 v132 加入而滾出五筆視窗,同前一個處理。
  /* v128 的決策鈕截斷說明已於 2026-09-24 隨 v133 加入而滾出五筆視窗,同前一個處理。
  /* v129 的串點卡片用詞說明已於 2026-09-24 隨 v134 加入而滾出五筆視窗,同前一個處理。
  /* v130 的鍵盤焦點說明已於 2026-09-24 隨 v135 加入而滾出五筆視窗,同前一個處理。
  /* v131 的交通 chip 換行說明已於 2026-09-24 隨 v136 加入而滾出五筆視窗,同前一個處理。
  /* v142 的狀態與紀錄摘要說明已於 2026-10-06 隨 v147 加入而滾出五筆視窗,同前一個處理。
     (v132–v141 的滾出由其他 session 處理,註解未逐筆補記。) */
  /* v143 的個人帳匯出說明已於 2026-10-07 隨 v148 加入而滾出五筆視窗,同前一個處理。 */
  /* v144 的行程紀錄保存說明已於 2026-10-08 隨 v149 加入而滾出五筆視窗,同前一個處理。 */
  /* v111 的離線啟動說明已於 2026-09-12 隨 v116 加入而滾出五筆視窗(v72 核定的固定視窗設計),
     原本守著它的斷言完成任務後移除。日後若要保留某一筆說明,應改變視窗規則而非加回斷言。 */
  notes.forEach(note=>{
    assert(note.title&&note.title.length<=24,'release title is short and present');
    assert(Array.isArray(note.items)&&note.items.length>=1,'release has user-readable items');
  });
  assert(!JSON.stringify(notes).includes('canonical'),'user notes avoid internal implementation jargon');
  const dataPageSource=html.slice(html.indexOf('function renderSettingsDataPage('),html.indexOf('function renderSettingsPage('));
  assert(dataPageSource.includes('renderAppReleaseNotes(true)'),'release notes render only in Data and Version (v198: latest first, older folded)');
  assert.strictEqual((dataPageSource.match(/目前版本 /g)||[]).length,1,'Data and Version shows the current version once (v202: 目前版本 instead of SW)');

  /* v123:v121 把選取底色抽成 --t-select-bg(--mint)後,仍有三處寫死 ocean 青綠調。
   .ledger-participant-choice.on 由 tests/ledger-entry-p0.test.js 守著;另外兩處在此。
   04_UI_GUIDELINES 形狀語意節明訂「可選取的膠囊必須有明確的選取外觀 —— 慣例是填色」。 */
assert.match(html,/\.nx-cluster-expand\.on\{[^}]*background:var\(--mint\)/,'cluster expand selection uses the per-theme selection surface');
assert.match(html,/\.floor-head\.on\{[^}]*background:var\(--mint\)/,'floor head selection uses the per-theme selection surface');
assert.doesNotMatch(html,/background:#f1f8f8|background:#f2f8f8|background:#d6e8e4/,'the three hardcoded ocean selection tints are gone');

/* v123:測試帳本提示裡的「前往設定關閉」是純導覽,不應與確認刪除同色(backlog #39)。 */
assert.doesNotMatch(html,/class="btn coral" onclick="openSettings\(/,'the test-ledger navigation button no longer uses the destructive role');
assert.match(html,/class="btn ghost" onclick="openSettings\(/,'the test-ledger navigation button uses the secondary role');

/* v124:三組低於 WCAG AA 4.5:1 的按鈕文字。--ink-faint 是給輔助說明用的,
   不該拿來當按鈕標籤;#9a7620 改為專案既有的 #8a6416(同一個金色家族的深階)。
   實測六主題:qa-btn.mo 2.92-3.99 -> 4.52-6.46;skip 3.22-4.73 -> 4.98-7.14;
   qa-btn.nf 3.80 -> 4.84。ocean 的 qa-btn.mo 落在 4.52,只比門檻高一點。 */
assert.match(html,/\.qa-btn\.mo\{[^}]*color:var\(--ink-soft\)/,'the quiet quick-action label meets AA');
assert.match(html,/\.nx-decision-btn\.skip\{[^}]*color:var\(--ink-soft\)/,'the skip decision label meets AA');
assert.match(html,/\.qa-btn\.nf\{[^}]*color:#8a6416/,'the info quick-action label meets AA');
assert.doesNotMatch(html,/\.qa-btn\.mo\{[^}]*color:var\(--ink-faint\)|\.nx-decision-btn\.skip\{[^}]*color:var\(--ink-faint\)|color:#9a7620[^}]*background:#faf3df/,'the three sub-AA button labels are gone');

/* v126:此處原有 v124 的 .payer-opt.on / .sw-opt.on 一致性斷言,現已移除。
   事後查證:這兩個 class 在整個 App 與所有 runtime module 都只出現在 CSS,
   從未被任何 markup 輸出 —— 它們是分帳頁改版後未清的死樣式。v124 那次
   「把分攤成員對齊付款人」的修正因此對使用者是零效果,斷言也只是在守死碼。
   整組舊分帳樣式已於 v126 清除,連同這些斷言。
   教訓:不要只憑 CSS 選擇器的名字推論 UI 結構,要回頭確認它在 markup 裡存在。 */

/* v124:.settings-member-add 只有一個 + 字符、靠 aria-label 命名、38x38 近正方,
   條件上就是 04_UI_GUIDELINES 形狀語意節的「純圖示按鈕」,應為正圓。 */
assert.match(html,/\.settings-member-add\{[^}]*border-radius:50%/,'the identity add button is a round icon button');

/* v130(backlog #40):鍵盤焦點通則。原本 235 個 <button> 只有 13 條 :focus-visible,
   其餘吃瀏覽器預設焦點環,在深色實心鈕上對比很差。outline-offset:2px 讓環落在按鈕
   外面的頁面底色上,所以深色「按鈕」本身不需例外;需要白環的是深色「容器」裡的按鈕。 */
assert.match(html,/button:focus-visible,[^{]*\{outline:2px solid var\(--sea\);outline-offset:2px\}/,
  'every button gets a visible keyboard focus ring');
assert.match(html,/\.topbar button:focus-visible[^{]*\{outline-color:(?:#fff|var\(--on-accent\))\}/,
  'buttons on dark surfaces switch to a white focus ring');
/* v131(backlog #47):交通 chip 保留資料原文的換行。P000 的交通時間欄本來就寫成兩行,
   折成一行後整串變成一個長 run,瀏覽器就在 CJK 任意位置斷開 —— 375px 下斷在「桃|園」。
   同一份 CMS 的多行慣例在 .detail .sec(資訊面板)早就以 pre-line 保留,本條只是讓
   交通 chip 與它一致,不是新發明的規則。 */
assert.match(html,/.drive-chip{[^}]*white-space:pre-line/,
  'the transit chip keeps the line breaks the CMS author wrote');

/* v210(Bar 2026-12-07 核准 #1–#9):
   #1 象牙靛改靛藍 #264270 與刪除紅 #8c1d2c 拉開距離;
   #2 採買＋鈕對齊主色、預覽小卡區分主色與強調色;
   #3 地圖圓鈕補 color-mix fallback＋繪本山吹黃細框;
   #4 六主題名稱去日本地名化(方案 A);
   #5 .totop 改 inline SVG;
   #6 今天頁清單時間補 tabular-nums＋淡色垂直對齊線;
   #7 現在線圓點＋進行中淡強調;
   #8 底部目前分頁圖示淡填色;
   #9 主題設定頁頂端即時迷你預覽卡。 */
const ivoryBlock=themeBlock(html,'ivory');
assert.strictEqual(cssValue(ivoryBlock,'--t-action'),'#264270','ivory primary action is indigo');
assert(contrastRatio('#ffffff',cssValue(ivoryBlock,'--t-action'))>=4.5,'ivory indigo supports white text');
assert(hueDistance(cssValue(ivoryBlock,'--t-action'),'#8c1d2c')>=120,'ivory primary action is distinct from destructive red');
assert.match(html,/\.shopping-add-button\{background:var\(--sea\)\}/,'shopping add button follows theme primary action');
assert.match(html,/\.tl-map,\.today-next-map\{[^}]*background:var\(--line-soft\);background:color-mix\(/,'map buttons keep a fallback background before color-mix');
assert.match(html,/html\[data-theme="ehon"\] \.tl-map,html\[data-theme="ehon"\] \.today-next-map\{[^}]*border:1\.5px solid var\(--ehon-ink\);background:var\(--ehon-yellow\)/,'ehon map buttons use yellow fill with ink border');
['海洋藍','象牙靛','藤紫','杉林綠','焙茶暖','繪本和紙'].forEach(label=>{
  assert(html.includes("name:'"+label+"'"),'theme display name updated: '+label);
});
assert.match(html,/<button class="totop" id="totop"[^>]*><svg class="app-icon"/,'totop uses inline SVG icon');
assert.match(html,/\.today-list-time\{[^}]*border-right:1\.5px solid var\(--line-soft\)[^}]*font-variant-numeric:tabular-nums/,'today list time uses tabular-nums and alignment divider');
assert.match(html,/\.today-list-row\.clock-current\{[^}]*box-shadow:inset 4px 0 0 var\(--sea\)/,'ongoing today stop gets subtle left highlight');
assert.match(html,/\.tabbar-btn\.active \.tab-fill\{[^}]*fill:/,'active tabbar icon receives soft tint fill');
assert.match(html,/function renderSettingsThemeLivePreview\(/,'settings theme page renders live mini preview');

console.log('theme system tests passed');
})();
