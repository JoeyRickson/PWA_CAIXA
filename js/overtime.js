// Horas extras
// Horas extras
let extraSuggestedTimes=null;
const extraDlg=document.querySelector('#extraDialog'),extraForm=document.querySelector('#extraForm');
function openExtra(obj=null){
  const monthCfg=payrollMonthConfig();if(!obj&&monthCfg.referenceHours&&state.overtimeLogs.filter(
  x => payrollCompetenceKey(x.date) === simKey()
).length === 0){if(!confirm('Esta competência está usando a referência do contracheque. Ao adicionar um registro real, a referência será removida. Continuar?'))return;monthCfg.referenceHours=null;save()}
  extraForm.reset();document.querySelector('#extraId').value=obj?.id||'';document.querySelector('#extraFormTitle').textContent=obj?'Editar registro':'Novo registro';document.querySelector('#extraDate').value=obj?.date||baseDate(simCursor);document.querySelector('#extraDescription').value=obj?.description||'';extraSuggestedTimes=null;document.querySelector('#extraStart').value=obj?.start||'';document.querySelector('#extraEnd').value=obj?.end||'';if(!obj)applyExtraTimeSuggestion();document.querySelector('#extraManual').checked=!!obj?.manualExtra;document.querySelector('#extraDeductLunch').checked=!!obj?.deductLunch;document.querySelector('#extraLunchStart').value=obj?.lunchStart||'11:00';document.querySelector('#extraLunchEnd').value=obj?.lunchEnd||'12:00';document.querySelector('#extraHoliday').checked=!!obj?.holiday;document.querySelector('#lunchFields').classList.toggle('hidden',!obj?.deductLunch);document.querySelector('#deleteExtra').classList.toggle('hidden',!obj);updateExtraPreview();extraDlg.showModal();
}
function currentExtraDraft(){return {date:document.querySelector('#extraDate').value,start:document.querySelector('#extraStart').value,end:document.querySelector('#extraEnd').value,deductLunch:document.querySelector('#extraDeductLunch').checked,lunchStart:document.querySelector('#extraLunchStart').value,lunchEnd:document.querySelector('#extraLunchEnd').value,holiday:document.querySelector('#extraHoliday').checked,manualExtra:document.querySelector('#extraManual').checked}}
function applyExtraTimeSuggestion(){
  const start=document.querySelector('#extraStart'),end=document.querySelector('#extraEnd');
  if(extraSuggestedTimes&&(start.value!==extraSuggestedTimes.start||end.value!==extraSuggestedTimes.end))return;
  const date=document.querySelector('#extraDate').value,s=workScheduleForDate(date);
  const nextStart=s?.end||'',nextEnd=s?`${String(Math.floor((timeToMinutes(s.end)+120)%1440/60)).padStart(2,'0')}:${String((timeToMinutes(s.end)+120)%60).padStart(2,'0')}`:'';
  start.value=nextStart;end.value=nextEnd;extraSuggestedTimes={start:nextStart,end:nextEnd};
}
function updateExtraPreview(){const draft=currentExtraDraft(),s=workScheduleForDate(draft.date),c=calculateExtraRecord(draft);
  document.querySelector('#extraManualRow').classList.toggle('hidden',!s||s.legacy||draft.holiday||[0,6].includes(scheduleDay(draft.date)));
  document.querySelector('#extraScheduleInfo').textContent=workScheduleDescription(draft.date,draft.holiday,draft.manualExtra);document.querySelector('#extraPreview').textContent=`Total calculado: ${hoursLabel(c.minutes/60)} · HE ${c.is100?'100%':'50%'}: ${hoursLabel(c.minutes/60)} · adicional noturno: ${hoursLabel(c.nightHours||0)}`}
document.querySelector('#extraDate').addEventListener('input',()=>{if(!document.querySelector('#extraId').value)applyExtraTimeSuggestion();updateExtraPreview()});
['#extraStart','#extraEnd','#extraLunchStart','#extraLunchEnd','#extraHoliday','#extraManual'].forEach(sel=>document.querySelector(sel).addEventListener('input',updateExtraPreview));document.querySelector('#extraDeductLunch').addEventListener('change',e=>{document.querySelector('#lunchFields').classList.toggle('hidden',!e.target.checked);updateExtraPreview()});
document.querySelector('#closeExtraDialog').onclick=()=>extraDlg.close();
extraForm.addEventListener('submit',e=>{e.preventDefault();const id=document.querySelector('#extraId').value,obj={id:id||uid(),date:document.querySelector('#extraDate').value,description:document.querySelector('#extraDescription').value.trim(),start:document.querySelector('#extraStart').value,end:document.querySelector('#extraEnd').value,deductLunch:document.querySelector('#extraDeductLunch').checked,lunchStart:document.querySelector('#extraLunchStart').value,lunchEnd:document.querySelector('#extraLunchEnd').value,holiday:document.querySelector('#extraHoliday').checked};if(document.querySelector('#extraManual').checked)obj.manualExtra=true;const c=calculateExtraRecord(obj);if(!obj.date||!obj.description||!obj.start||!obj.end)return;if(c.minutes<=0){alert('Nenhuma hora extra calculada. Confira a jornada, o intervalo ou marque a exceção quando aplicável.');return;}if(typeof SP55!=='undefined'&&SP55.overlaps(obj,state.overtimeLogs)&&!confirm('Este horário coincide com outro registro, inclusive na virada do dia. Salvar mesmo assim?'))return;const ix=state.overtimeLogs.findIndex(x=>x.id===id);if(ix>=0)state.overtimeLogs[ix]=obj;else state.overtimeLogs.push(obj);save();extraDlg.close();renderAll()});
document.querySelector('#deleteExtra').onclick=()=>{const id=document.querySelector('#extraId').value;if(!id||!confirm('Excluir este registro de hora extra?'))return;state.overtimeLogs=state.overtimeLogs.filter(x=>x.id!==id);save();extraDlg.close();renderAll()};


function setWorkSchedulesEnabled(enabled){
  const config=state.payrollConfig,status=document.querySelector('#workScheduleStatus');
  if(enabled===workSchedulesEnabled(config))return true;
  const schedules=getWorkSchedules(config);
  if(schedules.length&&!confirm(enabled?'Reativar as jornadas salvas? Os registros nas vigências serão recalculados pela jornada.':'Desativar o cálculo por jornada? Os registros nas vigências passam a contar integralmente como HE (menos o almoço informado). Os totais podem mudar. As jornadas salvas não serão excluídas.'))return false;
  config.workScheduleLegacy=hasLegacyWorkSchedule(config);
  config.workSchedulesEnabled=enabled;
  save();renderAll();status.textContent=enabled?'Modo por jornada ativado neste perfil.':'Modo manual ativado. As vigências continuam salvas.';return true;
}
function saveWorkSchedule(schedule,{preset=false}={}){
  const status=document.querySelector('#workScheduleStatus'),config=state.payrollConfig;
  const schedules=getWorkSchedules(config);
  const legacy=hasLegacyWorkSchedule(config)||(preset&&!schedules.some(s=>s.from<WORK_SCHEDULE_CUTOFF));
  if(!validWorkSchedule(schedule)||(legacy&&schedule.from<WORK_SCHEDULE_CUTOFF)){status.textContent=legacy?'Informe datas válidas a partir de 14/12/2026, entrada, saída e intervalo válidos.':'Informe datas, entrada, saída e intervalo válidos.';return false;}
  if(schedules.some(s=>s.from<=schedule.to&&s.to>=schedule.from)){status.textContent='Já existe uma vigência neste período. Não é permitido sobrepor jornadas.';return false;}
  const effect=!workSchedulesEnabled(config)&&schedules.length?' Todas as vigências salvas também serão reativadas.':'';
  if(!confirm(`Aplicar jornada de ${formatDate(schedule.from)} a ${formatDate(schedule.to)}? Registros nesse período serão calculados pela nova jornada.${effect}`))return false;
  config.workScheduleLegacy=legacy;
  config.workSchedulesEnabled=true;
  config.workSchedules=[...schedules,{...schedule}].sort((a,b)=>a.from.localeCompare(b.from));
  save();renderAll();status.textContent='Jornada salva neste perfil.';return true;
}
document.querySelector('#toggleWorkSchedules').onclick=()=>setWorkSchedulesEnabled(!workSchedulesEnabled());
document.querySelector('#applyDecemberSchedule').onclick=()=>saveWorkSchedule(DECEMBER_WORK_SCHEDULE,{preset:true});
document.querySelector('#addWorkSchedule').onclick=()=>{
  const value=id=>document.querySelector('#'+id).value;
  const rawBreak=value('scheduleBreak');
  const s={from:value('scheduleFrom'),to:value('scheduleTo'),start:value('scheduleStart'),end:value('scheduleEnd'),breakMinutes:rawBreak===''?NaN:Number(rawBreak)};
  if(saveWorkSchedule(s)){document.querySelector('#scheduleFrom').value='';document.querySelector('#scheduleTo').value='';}
};

document.querySelector('#savePayrollConfig').onclick=()=>{state.payrollConfig.baseSalary=money(document.querySelector('#simBaseSalary').value);state.payrollConfig.monthlyHours=Math.max(1,decimal(document.querySelector('#simMonthlyHours').value));state.payrollConfig.advance=money(document.querySelector('#simAdvance').value);state.payrollConfig.nightPct=Math.max(0,decimal(document.querySelector('#simNightPct').value));state.payrollConfig.extraGoal=Math.max(0,decimal(document.querySelector('#simExtraGoal').value));payrollMonthConfig().holidayCount=Math.max(0,Number(document.querySelector('#simHolidayCount').value||0));save();renderAll();alert('Parâmetros da simulação salvos.')};
document.querySelector('#payrollImportFile').addEventListener('change',e=>importPayrollFile(e.target.files?.[0]));
document.querySelector('#applyPayrollImport').addEventListener('click',applyPayrollImport);
document.querySelector('#clearPayrollImport').addEventListener('click',clearPayrollImport);
document.querySelector('#loadJulyReference').onclick=()=>{simCursor=new Date(2026,8,1);const m=payrollMonthConfig('2026-09');m.holidayCount=0;m.referenceHours={h50:60,h100:0,night:6};state.payrollConfig.baseSalary=5000;state.payrollConfig.monthlyHours=220;state.payrollConfig.advance=2000;state.payrollConfig.nightPct=20;save();renderSimulator()};
document.querySelector('#useSimulationIncome').onclick=()=>{const p=payrollSimulation(),[y,m]=p.k.split('-').map(Number),last=new Date(y,m,0).getDate(),date=`${y}-${String(m).padStart(2,'0')}-${String(last).padStart(2,'0')}`;let x=state.transactions.find(t=>t.source==='payroll-simulation'&&t.date?.slice(0,7)===p.k);const obj={id:x?.id||uid(),kind:'income',incomeType:'second',description:'Salário - final do mês (simulação)',amount:Math.max(0,p.finalPay),date,status:'planned',source:'payroll-simulation'};if(x)Object.assign(x,obj);else state.transactions.push(obj);cursor=new Date(y,m-1,1);save();renderAll();alert('Entrada prevista atualizada em Lançamentos.')};
