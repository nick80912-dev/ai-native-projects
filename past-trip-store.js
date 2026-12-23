/* 過往旅程的手機副本(v257):打開過的封存與回顧筆記存在這支手機的 IndexedDB,離線或沒登入 Google 也能看。
   - 每筆記下所屬的 Google 帳號;keepAccount() 清掉其他帳號的副本,之後只收目前帳號的資料。
   - 封存以原文保存,讀取端一律再用 TripArchive.parseVerified 重驗檢查碼。
   - 所有動作排成一列依序執行,「移除」之後才到的筆記不會把副本寫回來。 */
(function(root,factory){
  var api=factory(root||{});
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.PastTripStore=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';

  var DB_NAME='trip-past-trips';
  var STORE_NAME='archives';

  function text(value){return String(value==null?'':value);}
  function summary(record){
    var meta=record.meta||{};
    return {
      fileId:text(record.id),name:text(record.name),archiveId:text(record.archiveId),createdTime:text(record.createdTime),
      meta:{name:text(meta.name),startDate:text(meta.startDate),endDate:text(meta.endDate),archivedAt:text(meta.archivedAt)}
    };
  }

  function createStore(options){
    var driver=options.driver,now=options.now||Date.now;
    var owner='',tail=Promise.resolve();
    function queued(work){
      var result=tail.then(work);
      tail=result.then(function(){},function(){});
      return result;
    }
    function stamp(){return new Date(now()).toISOString();}
    return {
      list:function(){return queued(function(){return Promise.resolve(driver.list()).then(function(records){return (records||[]).map(summary);});});},
      read:function(fileId){return queued(function(){return Promise.resolve(driver.get(text(fileId))).then(function(record){
        if(!record)throw new Error('這趟沒有存在這支手機');
        return {text:text(record.text),notes:Array.isArray(record.notes)?record.notes:[],notesAt:text(record.notesAt)};
      });});},
      /* 回傳清掉幾趟 */
      keepAccount:function(accountId){
        accountId=text(accountId);
        if(!accountId)return Promise.reject(new Error('Google account is required'));
        owner=accountId;
        return queued(function(){return Promise.resolve(driver.list()).then(function(records){
          var others=(records||[]).filter(function(record){return record.accountId!==accountId;});
          return Promise.all(others.map(function(record){return driver.remove(record.id);})).then(function(){return others.length;});
        });});
      },
      save:function(entry){return queued(function(){
        if(!entry||!entry.fileId||!entry.text)throw new Error('Past trip copy is incomplete');
        if(!owner||entry.accountId!==owner)throw new Error('Google account changed');
        return Promise.resolve(driver.get(text(entry.fileId))).then(function(previous){
          var item=summary({id:entry.fileId,name:entry.name,archiveId:entry.archiveId,createdTime:entry.createdTime,meta:entry.meta});
          return driver.put({id:item.fileId,name:item.name,archiveId:item.archiveId,createdTime:item.createdTime,meta:item.meta,
            accountId:owner,text:entry.text,savedAt:stamp(),
            notes:previous&&previous.notes||[],notesAt:previous&&previous.notesAt||''});
        }).then(function(){return true;});
      });},
      /* 只更新已存在的副本 */
      saveNotes:function(fileId,notes){return queued(function(){return Promise.resolve(driver.get(text(fileId))).then(function(record){
        if(!record)return false;
        record.notes=(notes||[]).map(function(note){return {id:text(note.id),text:text(note.text),createdAt:text(note.createdAt),replaces:text(note.replaces)};});
        record.notesAt=stamp();
        return Promise.resolve(driver.put(record)).then(function(){return true;});
      });});},
      remove:function(fileId){return queued(function(){return driver.remove(text(fileId));}).then(function(){});}
    };
  }

  return {DB_NAME:DB_NAME,STORE_NAME:STORE_NAME,createStore:createStore};
});
