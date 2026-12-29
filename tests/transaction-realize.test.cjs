'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

// Em Manaus ainda é dia 29, embora o relógio UTC já indique dia 30.
process.env.TZ='America/Manaus';
class Clock extends Date{
  constructor(...args){super(...(args.length?args:['2026-12-30T02:30:00Z']));}
}
const storage=new Map(),elements=new Map();
function element(selector){
  if(!elements.has(selector))elements.set(selector,{
    value:'',handlers:{},classList:{toggle(){},add(){},remove(){}},
    addEventListener(type,fn){this.handlers[type]=fn;}
  });
  return elements.get(selector);
}
let renders=0;
const ctx=vm.createContext({
  Date:Clock,crypto:require('node:crypto'),console,window:{},alert(){},
  localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
  document:{querySelector:element,querySelectorAll:()=>[]},
  renderAll(){renders++;ctx.renderTransactions();ctx.renderCycles();}
});
const run=code=>vm.runInContext(code,ctx);
for(const name of ['core','recurrence','history','calendar','dashboard','transactions']){
  const filename=path.join(__dirname,'../js',name+'.js');
  vm.runInContext(fs.readFileSync(filename,'utf8'),ctx,{filename});
}
ctx.openEntry=()=>assert.fail('O atalho abriu o editor');
element('#transactionStatusFilter').value='all';
element('#transactionCategoryFilter').value='all';
run(`
  state.transactions=[
    {id:'e',kind:'expense',description:'Luz',date:'2026-12-12',amount:80,status:'planned',paySource:'cash'},
    {id:'i',kind:'income',description:'Salário',date:'2026-12-28',amount:500,status:'planned',incomeType:'second'},
    {id:'c',kind:'expense',description:'Parcela',date:'2026-12-22',amount:20,status:'planned',cardPurchaseId:'p'}
  ];
  save({history:false});
  renderTransactions();
  renderPending(metrics().exp);
`);
const list=()=>element('#transactionList').innerHTML;
const cached=()=>JSON.parse(storage.get(run('STORAGE_KEY'))).transactions;
function click(id,selector='#transactionList'){
  let stopped=false,prevented=false;
  element(selector).handlers.click({
    target:{closest:s=>s==='[data-realize]'?{dataset:{realize:id}}:null},
    preventDefault(){prevented=true;},stopPropagation(){stopped=true;}
  });
  assert.ok(stopped&&prevented);
}
assert.match(list(),/<\/button>\s*<button [^>]*data-realize="e"[^>]*>Marcar como paga</);
assert.match(list(),/data-realize="i"[^>]*>Marcar como recebida</);
assert.match(list(),/data-card-purchase="p"/);
assert.doesNotMatch(list(),/data-realize="c"/);
assert.match(element('#pendingList').innerHTML,/data-realize="e"/);
assert.equal(ctx.cycleWindow('first').plannedExpense,80);
click('e','#pendingList');
assert.equal(cached()[0].status,'realized');
assert.equal(cached()[0].paidDate,'2026-12-29');
assert.equal(cached()[0].date,'2026-12-12');
assert.equal(ctx.metrics().cashNow,-80);
assert.equal(ctx.cycleWindow('first').plannedExpense,0);
assert.equal(ctx.cycleWindow('second').paid,80);
assert.match(element('#cycleSecondCard').innerHTML,/Pago em 29\/12\/2026/);
assert.doesNotMatch(list(),/data-realize="e"/);
click('e');
click('c');
click('missing');
assert.equal(renders,1);
assert.equal(ctx.readUndoHistory().length,1);
assert.equal(ctx.restoreUndoSnapshot(),true);
assert.equal(cached()[0].status,'planned');
assert.ok(!cached()[0].paidDate);
assert.equal(ctx.cycleWindow('second').paid,0);
assert.equal(ctx.cycleWindow('first').plannedExpense,80);
click('i');
assert.equal(cached()[1].status,'realized');
assert.equal(cached()[1].paidDate,undefined);
assert.equal(ctx.metrics().cashNow,500);
assert.equal(ctx.cycleWindow('second').received,500);
assert.equal(ctx.cycleWindow('second').plannedIncome,0);
assert.equal(cached()[2].status,'planned');
assert.equal(ctx.restoreUndoSnapshot(),true);
assert.equal(cached()[1].status,'planned');
assert.equal(ctx.metrics().cashNow,0);
console.log('OK: ação rápida, data local, ciclos, clique, cartão e desfazer');
