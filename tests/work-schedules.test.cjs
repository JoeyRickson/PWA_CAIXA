'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'..');
const payroll=fs.readFileSync(path.join(root,'js/payroll.js'),'utf8');
const state={payrollConfig:{monthlyHours:220,baseSalary:5000,advance:2000,nightPct:20},overtimeLogs:[]};
const elements=new Map();
function get(id){if(!elements.has(id))elements.set(id,{value:'',checked:false,handlers:{},setAttribute(name,value){this[name]=value},classList:{toggle(){}},addEventListener(type,fn){this.handlers[type]=fn},reset(){},showModal(){},close(){}});return elements.get(id)}
const ctx=vm.createContext({state,document:{querySelector:get},formatDate:x=>x, hoursLabel:x=>String(x), confirm:()=>true,alert(){},applyPayrollImport(){},clearPayrollImport(){}, save(){},renderAll(){},simCursor:new Date(2026,11,1),baseDate:()=> '2026-12-15',payrollMonthConfig:()=>({}),simKey:()=> '2027-01', round2:x=>Math.round((x+Number.EPSILON)*100)/100,trunc2:x=>Math.trunc(x*100)/100});
vm.runInContext(payroll.slice(0,payroll.indexOf('function loadPayrollScript')),ctx);
vm.runInContext(fs.readFileSync(path.join(root,'js/overtime.js'),'utf8'),ctx);
const calc=ctx.calculateExtraRecord,legacy=ctx.calculateLegacyExtraRecord;
const r=(date,start,end,props={})=>({date,start,end,...props});
let checks=0;function check(name,fn){fn();checks++;console.log('PASS',name)}
check('Perfil sem configuração continua com registros integrais',()=>assert.equal(calc(r('2026-12-14','07:30','17:18')).minutes,588));
check('Ativação no perfil não altera divisor',()=>{get('#applyDecemberSchedule').onclick();assert.equal(state.payrollConfig.workSchedules.length,1);assert.equal(state.payrollConfig.monthlyHours,220);});
check('Histórico integral idêntico ao motor original',()=>{for(const date of ['2026-11-30','2026-12-11','2026-12-12','2026-12-13'])for(const [start,end] of [['17:18','19:18'],['06:00','07:30'],['22:00','00:00'],['07:30','17:18']])for(const props of [{},{holiday:true},{deductLunch:true,lunchStart:'11:00',lunchEnd:'12:00'}]){const row=r(date,start,end,props);assert.deepEqual(calc(row),legacy(row));}});
check('Limite 14/12: 24 minutos extras após 16:54',()=>assert.equal(calc(r('2026-12-14','07:30','17:18')).minutes,24));
check('Fim da nova jornada sem extra',()=>assert.equal(calc(r('2026-12-14','07:30','16:54')).minutes,0));
check('Duas horas após saída',()=>assert.equal(calc(r('2026-12-14','16:54','18:54')).minutes,120));
check('Noturno 22h à meia-noite',()=>{const a=calc(r('2026-12-14','22:00','00:00'));assert.equal(a.minutes,120);assert.equal(a.nightMinutes,120);assert.equal(a.hours50,2)});
check('Antes da entrada',()=>assert.equal(calc(r('2026-12-15','06:00','07:30')).minutes,90));
check('Antes e depois da jornada',()=>assert.equal(calc(r('2026-12-15','06:00','17:18')).minutes,114));
check('Sábado 50%, domingo e feriado marcado 100%',()=>{assert.equal(calc(r('2026-12-19','07:30','16:54')).hours50,9.4);assert.equal(calc(r('2026-12-20','07:30','09:30')).hours100,2);assert.equal(calc(r('2026-12-25','07:30','09:30',{holiday:true})).hours100,2)});
check('Almoço dentro da jornada não é descontado duas vezes',()=>assert.equal(calc(r('2026-12-15','07:30','17:18',{deductLunch:true,lunchStart:'11:00',lunchEnd:'12:00'})).minutes,24));
check('Desconto parcial no início e adicional noturno',()=>{const a=calc(r('2026-12-14','22:30','02:00',{deductLunch:true,lunchStart:'22:00',lunchEnd:'23:00'}));assert.equal(a.minutes,180);assert.equal(a.nightMinutes,180)});
check('Exceção dentro da jornada conta integral',()=>assert.equal(calc(r('2026-12-15','11:00','12:00',{manualExtra:true})).minutes,60));
check('Vigência inclui 31/12 mas não presume janeiro',()=>{assert.equal(calc(r('2026-12-31','16:54','17:18')).minutes,24);assert.equal(ctx.workScheduleForDate('2027-01-01'),null);assert.equal(calc(r('2027-01-04','16:00','17:00')).minutes,60)});
check('Rejeita sobreposição, datas inválidas e retroação',()=>{assert.equal(ctx.saveWorkSchedule({from:'2026-12-20',to:'2027-01-02',start:'07:30',end:'16:54',breakMinutes:60}),false);assert.equal(ctx.saveWorkSchedule({from:'2026-12-01',to:'2026-12-13',start:'07:30',end:'16:54',breakMinutes:60}),false);assert.equal(ctx.validScheduleDate('2027-02-30'),false)});
check('Adiciona nova vigência sem modificar dezembro',()=>{assert.equal(ctx.saveWorkSchedule({from:'2027-01-01',to:'2027-02-28',start:'07:30',end:'17:00',breakMinutes:60}),true);assert.equal(calc(r('2027-01-04','17:00','17:18')).minutes,18);assert.equal(calc(r('2026-12-31','16:54','17:18')).minutes,24)});
check('Formulário sugere horários por data, sem sobrescrever registro editado',()=>{ctx.openExtra();assert.equal(get('#extraStart').value,'16:54');assert.equal(get('#extraEnd').value,'18:54');get('#extraDate').value='2026-12-11';get('#extraDate').handlers.input();assert.equal(get('#extraStart').value,'17:18');assert.equal(get('#extraEnd').value,'19:18');get('#extraStart').value='06:00';get('#extraDate').value='2026-12-15';get('#extraDate').handlers.input();assert.equal(get('#extraStart').value,'06:00');ctx.openExtra({...r('2026-12-11','17:18','19:18'),id:'x'});get('#extraDate').value='2026-12-15';get('#extraDate').handlers.input();assert.equal(get('#extraStart').value,'17:18');});
// Real competence function from core, mixed old and new records in January payroll.
const core=fs.readFileSync(path.join(root,'js/core.js'),'utf8');
const competence=core.slice(core.indexOf('const PAYROLL_CUTOFF_DAY'),core.indexOf('function formatDate'));
ctx.monthKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
vm.runInContext(competence,ctx);
vm.runInContext(payroll.slice(payroll.indexOf('function payrollSimulation('),payroll.indexOf('function renderSimulator(')),ctx);
check('Competência de janeiro inclui dezembro e preserva cada regra',()=>{state.overtimeLogs=[r('2026-12-11','17:18','19:18'),r('2026-12-13','19:00','21:00'),r('2026-12-14','22:00','00:00'),r('2026-12-15','06:00','07:30'),r('2026-12-15','07:30','17:18')];const p=ctx.payrollSimulation('2027-01');assert.equal(p.logs.length,5);assert.equal(p.h50,5.9);assert.equal(p.h100,2);assert.equal(p.night,2);assert.equal(p.hourBase,5000/220)});
check('Cartões de jornada sem grade de lançamentos e botão já ativado oculto',()=>{ctx.renderWorkSchedules();const html=get('#workScheduleList').innerHTML;assert.match(html,/work-schedule-card/);assert.match(html,/Até 13\/12\/2026/);assert.match(html,/07:30 – 16:54/);assert.doesNotMatch(html,/item-main/);assert.equal(get('#applyDecemberSchedule').hidden,true);const saved=state.payrollConfig.workSchedules;state.payrollConfig.workSchedules=[];ctx.renderWorkSchedules();assert.equal(get('#applyDecemberSchedule').hidden,false);state.payrollConfig.workSchedules=saved;});
check('Perfil migrado mantém modo ativo e histórico sem campos novos',()=>{const old={workSchedules:[{from:'2026-12-14',to:'2026-12-31',start:'07:30',end:'16:54',breakMinutes:60}]};assert.equal(ctx.workSchedulesEnabled(old),true);assert.equal(ctx.workScheduleForDate('2026-12-11',old).legacy,true);assert.equal(calc(r('2026-12-15','07:30','17:18'),old).minutes,24)});
check('Desativar mantém as vigências, retorna ao cálculo integral e não sugere horário',()=>{const cfg=state.payrollConfig,before=JSON.stringify(cfg.workSchedules);get('#toggleWorkSchedules').onclick();assert.equal(cfg.workSchedulesEnabled,false);assert.equal(JSON.stringify(cfg.workSchedules),before);assert.equal(calc(r('2026-12-15','07:30','17:18')).minutes,588);assert.deepEqual(calc(r('2026-12-11','17:18','19:18')),legacy(r('2026-12-11','17:18','19:18')));ctx.openExtra();assert.equal(get('#extraStart').value,'');assert.equal(get('#extraEnd').value,'');ctx.renderWorkSchedules();assert.equal(get('#workScheduleSettings').hidden,true);assert.match(get('#workScheduleList').innerHTML,/não aplicadas/);assert.equal(get('#toggleWorkSchedules')['aria-pressed'],'false')});
check('Reativação restaura os cálculos e vigências',()=>{get('#toggleWorkSchedules').onclick();assert.equal(calc(r('2026-12-15','07:30','17:18')).minutes,24);assert.equal(calc(r('2027-01-04','17:00','17:18')).minutes,18);ctx.renderWorkSchedules();assert.equal(get('#workScheduleSettings').hidden,false);assert.equal(get('#toggleWorkSchedules')['aria-pressed'],'true')});
check('Cancelar desativação preserva configuração',()=>{const prev=ctx.confirm;ctx.confirm=()=>false;try{assert.equal(ctx.setWorkSchedulesEnabled(false),false);assert.equal(ctx.workSchedulesEnabled(),true)}finally{ctx.confirm=prev}});
check('Novo perfil manual não recebe modelo histórico nem sugestões da Bajaj',()=>{const old=state.payrollConfig;try{state.payrollConfig={monthlyHours:180};assert.equal(ctx.workSchedulesEnabled(),false);assert.equal(ctx.workScheduleForDate('2026-12-11'),null);ctx.renderWorkSchedules();assert.equal(get('#workScheduleList').hidden,true);assert.doesNotMatch(get('#workScheduleList').innerHTML,/07:30/);ctx.openExtra();assert.equal(get('#extraStart').value,'');assert.equal(get('#extraEnd').value,'');assert.equal(calc(r('2026-12-15','07:30','17:18')).minutes,588)}finally{state.payrollConfig=old}});
check('Outro perfil pode definir horário próprio e vigência anterior a dezembro',()=>{const old=state.payrollConfig;try{state.payrollConfig={monthlyHours:180};ctx.setWorkSchedulesEnabled(true);assert.equal(ctx.saveWorkSchedule({from:'2026-10-01',to:'2026-12-31',start:'09:00',end:'16:00',breakMinutes:60}),true);assert.equal(state.payrollConfig.workScheduleLegacy,false);assert.equal(calc(r('2026-11-02','09:00','17:00')).minutes,60);assert.equal(state.payrollConfig.monthlyHours,180);ctx.renderWorkSchedules();assert.doesNotMatch(get('#workScheduleList').innerHTML,/Até 13/);assert.match(get('#workScheduleList').innerHTML,/09:00 – 16:00/);assert.equal(get('#scheduleFrom').min,'');assert.equal(old.workSchedulesEnabled,true)}finally{state.payrollConfig=old}});
check('Configuração desativada permanece após serialização do perfil',()=>{const old=state.payrollConfig;try{ctx.setWorkSchedulesEnabled(false);const restored=JSON.parse(JSON.stringify(state.payrollConfig));assert.equal(ctx.workSchedulesEnabled(restored),false);assert.equal(ctx.getWorkSchedules(restored).length,2);assert.equal(calc(r('2026-12-15','07:30','17:18'),restored).minutes,588);assert.equal(restored.monthlyHours,220)}finally{state.payrollConfig=old;ctx.setWorkSchedulesEnabled(true)}});
check('Modelo Bajaj é opcional e formulário não traz horários predefinidos',()=>{const html=fs.readFileSync(path.join(root,'views/simulator.html'),'utf8');assert.match(html,/id="workSchedulePreset"/);assert.match(html,/Bajaj ·/);assert.match(html,/id="workScheduleSettings" hidden/);assert.doesNotMatch(html,/id="schedule(?:Start|End)"[^>]*value=/);assert.match(html,/id="toggleWorkSchedules"/)});
check('Atalhos da simulação abrem horas extras e mantêm entradas financeiras separadas',()=>{
  const read=file=>fs.readFileSync(path.join(root,file),'utf8');
  const ui=read('js/ui.js');
  let click,opened=0;
  const incomes=[];
  const sandbox=vm.createContext({
    addEventListener(type,fn){if(type==='click')click=fn},
    openExtra:ctx.openExtra,
    openEntry(...args){incomes.push(args)}
  });
  vm.runInContext(ui.slice(ui.indexOf("addEventListener('click',e=>{"),ui.indexOf("document.querySelector('#themeQuickBtn').onclick")),sandbox);
  const actions=view=>Array.from(read('views/'+view+'.html').matchAll(/<button[^>]*data-action="([^"]+)"[^>]*>([^<]+)<\/button>/g),m=>[m[2],m[1]]);
  function press(action){
    assert.ok(action);
    const button={dataset:{action},closest:()=>null};
    click({target:{closest:sel=>sel==='[data-action]'?button:null}});
  }
  const simulator=new Map(actions('simulator'));
  get('#extraDialog').showModal=()=>{opened++};
  for(const label of ['+ Hora extra','+ Adicionar']){
    press(simulator.get(label));
    assert.equal(incomes.length,0,label+' abriu entrada financeira');
    assert.equal(get('#extraFormTitle').textContent,'Novo registro');
  }
  assert.equal(opened,2);
  assert.equal(get('#extraId').value,'');
  const entries=new Map(actions('transactions'));
  press(entries.get('Entrada extra'));
  press(entries.get('Sobra anterior'));
  assert.deepEqual(incomes,[['income',null,'extra'],['income',null,'saved']]);
  assert.equal(opened,2);
});
check('Formulario salva data, horarios e HE 50% ou 100% sem alterar registros anteriores',()=>{
  const previous=state.overtimeLogs.slice();
  ctx.uid=()=>'he-'+state.overtimeLogs.length;
  for(const holiday of [false,true]){
    ctx.openExtra();
    get('#extraDate').value='2026-12-22';
    get('#extraStart').value='18:00';
    get('#extraEnd').value='20:00';
    get('#extraDescription').value='Teste de hora extra';
    get('#extraHoliday').checked=holiday;
    get('#extraHoliday').handlers.input();
    assert.match(get('#extraPreview').textContent,holiday?/HE 100%/:/HE 50%/);
    get('#extraForm').handlers.submit({preventDefault(){}});
    const saved=state.overtimeLogs.at(-1);
    assert.equal(saved.date,'2026-12-22');
    assert.equal(saved.start,'18:00');
    assert.equal(saved.end,'20:00');
    assert.equal(calc(saved)[holiday?'hours100':'hours50'],2);
  }
  assert.deepEqual(state.overtimeLogs.slice(0,-2),previous);
});
console.log(`Jornada por vigência: ${checks} cenários PASS`);
