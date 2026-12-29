'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
async function test(){
  const files=new Map(),controls=new Map(),storage=new Map();
  const get=id=>{
    if(!controls.has(id))controls.set(id,{classList:{toggle(){}},append(){},removeAttribute(){},showModal(){},querySelector:get,addEventListener(name,fn){this[name]=fn}});
    return controls.get(id);
  };
  let opens=0;
  const request=fn=>{const obj={};queueMicrotask(()=>fn(obj));return obj};
  const indexedDB={open(name){assert.equal(name,'saldoplan.receipts.v1.user_test');opens++;
    return request(r=>{
      r.result={close(){},transaction(){
        const tx={objectStore(){return {
          put(file,id){files.set(id,file);return {result:id}},
          get(id){return {result:files.get(id)}},delete(id){files.delete(id);return {}}
        }}};
        queueMicrotask(()=>tx.oncomplete());return tx;
      }};r.onsuccess();
    });
  }};
  const state={transactions:[{id:'x',amount:20}]};
  const ctx={state,document:{getElementById:get,createElement:get,body:get('body')},by55:get,sp4ScopedKey:k=>k+'.user_test',
    localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},indexedDB,PROFILE_ACTIVE_KEY:'profile',PROFILE_ACTIVE_SCOPE:'user_test',
    URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}},confirm:()=>true,alert(){}};
  storage.set('profile','user_test');
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../js/v55-receipts.js'),'utf8'),ctx);
  const show=()=>get('transactionList').click({target:{closest:()=>({dataset:{receipt:'x'}})},stopPropagation(){}});
  const flush=()=>new Promise(resolve=>setImmediate(resolve));
  show();assert.equal(opens,0);
  get('Attach').checked=true;get('Attach').onchange();show();await flush();
  assert.equal(opens,1);
  get('input').files=[{type:'application/pdf',name:'teste.pdf',size:5242881}];
  get('input').onchange();await flush();assert.equal(files.size,0);
  get('input').files[0].size=1024;get('input').onchange();await flush();
  assert.equal(files.get('x').name,'teste.pdf');assert.equal(get('a').download,'teste.pdf');
  assert.deepEqual(state.transactions,[{id:'x',amount:20}]);
  get('[type=button]').onclick();await flush();assert.equal(files.size,0);
  storage.set('profile','user_other');show();assert.equal(opens,3);
  console.log('Comprovantes PASS · opcional, limite, gravar, baixar, excluir e separar perfis');
}
test().catch(e=>{console.error(e);process.exitCode=1});
