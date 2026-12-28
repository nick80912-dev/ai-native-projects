const {test,expect}=require('./support/test');
const {installFixedDate,installOfflineAppNetwork,openApp,waitForSyncToSettle}=require('./support/qa-fixture');

/* v263(Bar 2026-12-28 iPhone 截圖):採買表單點對象後跳回頂端;按鈕列下面露出一截表單內容。
   用 iPhone 14 的安全區(上 47、下 34)開頁,才看得到按鈕列下面的縫。 */
test.use({viewport:{width:390,height:844}});

async function openForm(page){
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:47,bottom:34}});
  await installOfflineAppNetwork(page);
  await page.addInitScript(()=>localStorage.setItem('trip_member','Bar'));
  await installFixedDate(page,'2026-10-20T12:30:00+09:00');
  await openApp(page);
  await waitForSyncToSettle(page);
  await page.evaluate(()=>{
    ['Jane','Mom','Dad'].forEach(name=>{try{ledgerProxyTargetStore.add(name);}catch(ignore){}});
    switchView('shop');openShoppingList();openShoppingForm('add');
  });
  await expect(page.locator('.shopping-form-sheet')).toBeVisible();
}
const scrollTo=(page,top)=>page.evaluate(top=>{const s=document.querySelector('.shopping-form-sheet');s.scrollTop=top;return s.scrollTop;},top);
const scrollTop=page=>page.evaluate(()=>document.querySelector('.shopping-form-sheet').scrollTop);

test('點對象、分類、新增對象或選站點後，表單停在原來的捲動位置',async({page})=>{
  await openForm(page);
  const actions={
    對象:()=>document.querySelector('.shopping-target-chip').click(),
    分類:()=>document.querySelector('.shopping-chip').click(),
    新增對象:()=>{document.getElementById('shoppingBuyForNew').value='Amy';addShoppingBuyFor();},
    站點:()=>{const s=document.getElementById('shoppingStopRef');s.selectedIndex=2;s.dispatchEvent(new Event('change'));}
  };
  for(const [name,action] of Object.entries(actions)){
    const before=await scrollTo(page,60);
    expect(before,name).toBe(60);
    await page.evaluate(action);
    expect(await scrollTop(page),name).toBe(60);
  }
  await expect(page.locator('.shopping-target-chip.on')).toHaveCount(2);
});

test('「儲存並新增」後換下一筆，表單回到最上面',async({page})=>{
  await openForm(page);
  await page.evaluate(()=>{document.getElementById('shoppingName').value='白桃果醬';updateShoppingFormField('name','白桃果醬',false);});
  expect(await scrollTo(page,60)).toBe(60);
  await page.locator('.shopping-save-another').click();
  await expect(page.locator('#shoppingName')).toHaveValue('');
  expect(await scrollTop(page)).toBe(0);
});

test('按鈕列貼齊視窗底部，下面不露出表單內容',async({page})=>{
  await openForm(page);
  for(const top of [0,60,9999]){
    await scrollTo(page,top);
    const edge=await page.evaluate(()=>{
      const bar=document.querySelector('.shopping-form-main-actions'),r=bar.getBoundingClientRect(),last=bar.lastElementChild.getBoundingClientRect();
      const below=[];
      for(let y=Math.ceil(last.bottom)+1;y<innerHeight;y+=4)for(let x=20;x<innerWidth-20;x+=30){const el=document.elementFromPoint(x,y);if(el&&!bar.contains(el))below.push(el.className||el.tagName);}
      return {gap:Math.round(document.querySelector('.shopping-form-sheet').getBoundingClientRect().bottom-r.bottom),space:Math.round(innerHeight-last.bottom),below:[...new Set(below)]};
    });
    expect(edge.gap,'捲到 '+top).toBe(0);
    expect(edge.below,'捲到 '+top).toEqual([]);
    /* 按鈕仍在 iPhone 底部橫條(34px)之上 */
    expect(edge.space).toBeGreaterThanOrEqual(34);
  }
});
