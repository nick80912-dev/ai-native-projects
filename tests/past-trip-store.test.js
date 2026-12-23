/* v257 過往旅程的手機副本:只收目前 Google 帳號、換帳號清掉前一個、移除後晚到的筆記不會寫回、筆記不被重存的封存洗掉。 */
const assert=require('assert');
const PastTripStore=require('../past-trip-store.js');

function memoryDriver(){
  const rows=new Map(),copy=v=>v===undefined?null:JSON.parse(JSON.stringify(v));
  return {rows,
    put:async r=>{rows.set(r.id,copy(r));return r;},get:async id=>copy(rows.get(id)),
    remove:async id=>{rows.delete(id);return null;},list:async()=>[...rows.values()].map(copy)};
}
const entry=(id,accountId)=>({fileId:id,name:id+'.json',archiveId:'archive-'+id,createdTime:'2026-10-24T00:00:00.000Z',accountId,text:'{"a":1}',
  meta:{name:'岡山',startDate:'2026-10-18',endDate:'2026-10-23',archivedAt:'2026-10-24T00:00:00.000Z'}});

(async()=>{
  const driver=memoryDriver(),store=PastTripStore.createStore({driver,now:()=>Date.UTC(2026,11,23)});

  await assert.rejects(store.save(entry('f1','bar')),/account/,'nothing is stored before the account is known');
  assert.strictEqual(await store.keepAccount('bar'),0);
  await store.save(entry('f1','bar'));
  assert.deepStrictEqual(await store.list(),[{fileId:'f1',name:'f1.json',archiveId:'archive-f1',createdTime:'2026-10-24T00:00:00.000Z',meta:entry('f1').meta}],'the list carries only the card data');
  assert.deepStrictEqual(await store.read('f1'),{text:'{"a":1}',notes:[],notesAt:''},'notes that were never saved are told apart from an empty list');

  assert.strictEqual(await store.saveNotes('f1',[{id:'n1',text:'夕陽',createdAt:'t',extra:1}]),true);
  await store.save(entry('f1','bar'));
  const saved=await store.read('f1');
  assert.deepStrictEqual(saved.notes,[{id:'n1',text:'夕陽',createdAt:'t',replaces:''}],'saving the archive again keeps the notes');
  assert.strictEqual(saved.notesAt,'2026-12-23T00:00:00.000Z');

  const removing=store.remove('f1'),late=store.saveNotes('f1',[]);
  await removing;assert.strictEqual(await late,false,'late notes never bring a removed copy back');
  assert.strictEqual(driver.rows.size,0);
  await assert.rejects(store.read('f1'),/沒有存在這支手機/);

  await store.save(entry('f1','bar'));await store.save(entry('f2','bar'));
  const lateSave=store.keepAccount('jane'),stale=store.save(entry('f3','bar'));
  assert.strictEqual(await lateSave,2,'switching accounts removes the other account\'s copies');
  await assert.rejects(stale,/account/,'a save still running for the previous account is refused');
  assert.deepStrictEqual(await store.list(),[]);

  driver.put=async()=>{throw new Error('quota');};
  await assert.rejects(store.save(entry('f4','jane')),/quota/);
  assert.deepStrictEqual(await store.list(),[],'one failure does not block later work');
  await assert.rejects(store.keepAccount(''),/required/);
  console.log('past trip store tests passed');
})().catch(error=>{console.error(error);process.exit(1);});
