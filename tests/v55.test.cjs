'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const E=require('../js/v55-engine.js');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const expense={kind:'expense',status:'planned',paySource:'cash',date:'2026-12-25',amount:40};
const rows=[
  {kind:'income',incomeType:'first',date:'2026-12-10',status:'realized',amount:550},
  {kind:'income',incomeType:'second',date:'2026-12-28',status:'planned',amount:700},
  expense,{...expense,paySource:'flash'},{...expense,cardPurchaseId:'id'},
  {...expense,date:'2026-11-30',status:'realized',paidDate:'2026-12-15',amount:100},
  {...expense,date:'2026-11-29',amount:20}
];
assert.deepEqual(E.budget(rows,'2026-12','2026-12-18',120,20),
  {balance:450,bills:100,reserve:100,free:250,daily:25,late:1,days:10,next:'2026-12-28',end:'2027-01-01'});
const forecast=E.forecast(rows,['2026-12','2027-01','2027-02'],'2026-12-18',100,100,3,'2026-12');
assert.deepEqual(forecast.map(x=>x.purchase),[33.34,33.33,33.33]);
assert.equal(forecast[2].balance,600);
const log={id:'1',date:'2026-12-31',start:'22:00',end:'02:00'};
assert.equal(E.overlaps({...log,id:'2',date:'2027-01-01',start:'01:40',end:'03:00'},[log]),true);
assert.equal(E.overlaps({...log,id:'2',date:'2027-01-01',start:'02:00',end:'03:00'},[log]),false);
assert.equal(E.overlaps(log,[log]),false);
assert.equal(E.minutesTo(100,x=>x),100);
assert.equal(E.minutesTo(100,x=>0),null);
assert.equal(E.salary({hourBase:20,extraBase:0,baseSalary:1000,restDays:4,workDays:24},1,0,x=>x),1035);
const elements=new Map(),store=new Map();
function el(id){
  if(!elements.has(id))elements.set(id,{value:'',checked:false,validity:{valid:true},style:{},dataset:{},classList:{add(){},remove(){},toggle(){}},
    addEventListener(){},setAttribute(){},insertAdjacentHTML(){},append(){},querySelector:el,querySelectorAll:()=>[],reset(){},showModal(){},close(){}});
  return elements.get(id);
}
const ctx=vm.createContext({console,crypto:require('node:crypto'),setTimeout:()=>0,clearTimeout(){},
  alert(){},confirm:()=>true,applyPayrollImport(){},clearPayrollImport(){},
  localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
  document:{body:el('body'),getElementById:id=>el('#'+id),querySelector:el,querySelectorAll:()=>[],createElement:el},
  window:{addEventListener(){}},renderAll(){},addEventListener(){}});
const run=src=>vm.runInContext(src,ctx);
for(const name of ['core','recurrence','history','dashboard','calendar','transactions','payroll','overtime','v53-planning-engine','v55-engine']){
  vm.runInContext(read('js/'+name+'.js'),ctx,{filename:name});
}
el('#transactionStatusFilter').value=el('#transactionCategoryFilter').value='all';
el('#sp55Count').value='1';
ctx.rows=rows;
run("state.transactions=rows.map((x,i)=>({...x,id:String(i),description:'Conta'}));cursor=new Date(2026,11,1);state.payrollConfig.baseSalary=5000;save({history:false})");
for(const name of ['v55','v55-receipts'])vm.runInContext(read('js/'+name+'.js'),ctx,{filename:name});
assert.match(el('#sp55Budget').innerHTML,/Livre|Falta cobrir/);
assert.match(el('#sp55Year').innerHTML,/Saldo ao final/);
assert.match(el('#sp55Salary').innerHTML,/Líquido estimado/);
assert.equal(el('#sp55Attach').checked,false);
run('settleEntries([state.transactions[2]],15.35)');
assert.equal(run('state.transactions[2].amount'),24.65);
assert.equal(run('state.transactions.at(-1).amount'),15.35);
assert.equal(run('state.transactions.at(-1).paidDate'),run('localIsoDate()'));
assert.equal(run('restoreUndoSnapshot()'),true);
assert.equal(run('state.transactions[2].amount'),40);
run('settleEntries([state.transactions[1],state.transactions[2]])');
assert.equal(run("state.transactions.filter(x=>x.status==='realized').length"),4);
assert.equal(run("state.transactions[4].status"),'planned');
assert.equal(run('restoreUndoSnapshot()'),true);
assert.equal(run('state.transactions[1].status'),'planned');
run('duplicateEntry(state.transactions[2])');
assert.equal(el('#entryId').value,'');
assert.equal(el('#entryStatus').value,'planned');
const html=['dashboard','simulator','transactions','planning'].map(n=>read('views/'+n+'.html')).join('');
for(const ref of (read('js/v55.js')+read('js/v55-receipts.js')).matchAll(/by55\('(\w+)'\)/g)){
  if(!['Toast','Report'].includes(ref[1]))assert.ok(html.includes('id="sp55'+ref[1]+'"'),ref[1]);
}
for(const asset of read('sw.js').matchAll(/"\.\/([^"?]+)\?v=/g))assert.ok(fs.existsSync(path.join(__dirname,'..',asset[1])),asset[1]);
console.log('5.5 PASS · saldos, projeção, folha, sobreposição, telas, anexos opcionais, parcial, lote, desfazer e cópia');
const previous=run('JSON.stringify(state.transactions)');
store.set('saldoplan.profile.active.v4','guest');
run('settleEntries([state.transactions[2]])');
assert.equal(run('JSON.stringify(state.transactions)'),previous);
store.delete('saldoplan.profile.active.v4');
assert.equal(run('dueLabel(localIsoDate())'),'Vence hoje');
assert.ok(!run('JSON.stringify(state)').includes('receipts.enabled'));
assert.equal(run('SP55.budget([], "2027-02","2027-02-28",0,0).days'),1);
const css=read('css/history.css').split('@media(max-width:520px)')[0];
assert.match(css,/transaction-add-menu>summary\{display:block/);
assert.match(css,/transaction-add-menu\[open\][^{]+\{[^}]+display:grid/);
assert.match(html,/data-action="new-income"/);
assert.match(html,/data-action="new-overtime"/);
assert.match(read('css/v55.css'),/\.sp55-attach,[^{}]+\{display:none\}/);
const before=run('JSON.stringify(state.transactions)');
run('renderYear55();renderSalary55()');
assert.equal(run('JSON.stringify(state.transactions)'),before);
console.log('5.5 PASS · perfil, vencimentos, menu, privacidade e cenários sem mutação');
