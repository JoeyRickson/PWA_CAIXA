const by55=id=>document.getElementById('sp55'+id);
const br55=value=>fmt.format(value);
const stats55=values=>'<div class="sp55-stats">'+values.map(([label,value])=>
  `<div><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`).join('')+'</div>';
const table55=(head,rows)=>`<div class="sp55-scroll" tabindex="0"><table><thead><tr>${head.map(x=>`<th>${escapeHtml(x)}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(row=>`<tr>${row.map(x=>`<td>${escapeHtml(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
let timer55;
function notifySettlement(label,undoLabel,before){
  if(by55('Buzz').checked&&typeof navigator!=='undefined')navigator.vibrate?.(25);
  const box=by55('Toast'),last=readUndoHistory().at(-1),snapshot=JSON.stringify(state);
  const undo=state.historySettings?.enabled!==false&&last?.label===undoLabel&&last.id!==before;
  box.textContent=label+' ✓';
  if(undo){
    const button=document.createElement('button');
    button.textContent='Desfazer';
    button.onclick=()=>{
      box.hidden=true;
      if(JSON.stringify(state)===snapshot&&localStorage.getItem(STORAGE_KEY)===snapshot&&
        readUndoHistory().at(-1)?.id===last.id&&
        (localStorage.getItem(PROFILE_ACTIVE_KEY)||'legacy')===PROFILE_ACTIVE_SCOPE)restoreUndoSnapshot();
      else alert('Houve outra alteração. Confira o histórico em Dados.');
    };
    box.append(button);
  }
  box.hidden=false;
  clearTimeout(timer55);
  timer55=setTimeout(()=>box.hidden=true,8000);
}
function resetBatch(){
  by55('Settle').hidden=true;
  by55('Batch').textContent='Selecionar vários';
  document.getElementById('transactionList').classList.remove('sp55-batch');
}
function renderBudget55(){
  const now=localIsoDate(),month=key();
  const {monthNet}=savingsMetrics(month);
  const b=SP55.budget(state.transactions,month,now,state.savingGoal,monthNet);
  const until=SaldoPlanPlanningEngine.plusDays(b.next,-1);
  const horizon=SaldoPlanPlanningEngine.plusDays(now,state.planningSettings?.alertDays||7);
  const upcoming=state.transactions.filter(t=>t.kind==='expense'&&t.status==='planned'&&t.date>=now&&t.date<=horizon&&t.date.startsWith(month));
  const late=state.transactions.filter(t=>t.kind==='expense'&&t.status==='planned'&&t.date<now&&t.date.slice(0,7)<=month);
  const short=b.free<0;
  by55('Budget').innerHTML=`<p class="helper">Até ${formatDate(until)} · ${b.days} dia(s) · ${b.next===b.end?'fim do mês':'antes da próxima entrada salarial'}</p>
    ${stats55([[short?'Falta cobrir':'Livre no período',br55(Math.abs(b.free))],['Por dia',br55(b.daily)],['Saldo do mês',br55(b.balance)],['A pagar',br55(b.bills)],['Falta reservar',br55(b.reserve)]])}
    <p class="${short?'negative':'positive'}">${short?'O saldo não cobre todos os compromissos e a meta.':'Os compromissos do período e a meta estão cobertos.'}</p>
    ${late.length||upcoming.length?`<button class="btn ghost small" data-nav="calendar">${late.length} vencida(s) · ${upcoming.length} a vencer até ${formatDate(horizon)}</button>`:''}
    <details><summary>Como foi calculado?</summary><p class="helper">Entradas recebidas menos pagamentos pela data de baixa no mês selecionado. Descontamos pendências em dinheiro até a data acima, incluindo atrasadas e parcelas uma vez, e o que falta para a meta mensal. Flash fica separado. Só entram registros já gerados. Não é saldo bancário.</p></details>`;
  by55('Budget').querySelector('strong').className=short?'negative':'positive';
}
function renderYear55(){
  const E=SaldoPlanPlanningEngine,pref=state.planningSettings||{},host=by55('Year');
  const start=E.validDate(pref.openingDate)?pref.openingDate:localIsoDate(),first=by55('First');
  if(start.slice(0,4)>'9994'||start.slice(0,4)<'0100'){host.textContent='Confira a data inicial do planejamento.';return}
  if(!first.value||first.value<start.slice(0,7))first.value=start.slice(0,7);
  first.min=start.slice(0,7);first.max='9995-12';
  if(!by55('Count').value||!['Cost','Count','First'].every(id=>by55(id).validity.valid)){
    host.textContent='Confira o valor e o número inteiro de parcelas de 1 a 48.';return;
  }
  const months=Array.from({length:12},(_,i)=>E.plusMonths(start.slice(0,7),i));
  const rows=state.transactions.slice(),markers=new Set(rows.map(x=>x.recurringMarker));
  for(const t of state.fixedTemplates){
    const from=recurringStartDate(t,months[0],state.transactions,'templateId'),to=recurringEndDate(t);
    for(const month of months){
      const date=recurrenceDateForMonth(month,recurrenceAnchorDay(t));
      if(!from||date<from||date<start||(to&&date>to)||markers.has(t.id+':'+month))continue;
      rows.push({...t,date,status:'planned',kind:t.kind||'expense',paySource:t.paySource||'cash'});
    }
  }
  const cost=Number(by55('Cost').value),count=Number(by55('Count').value);
  const data=SP55.forecast(rows,months,start,pref.openingBalance,cost,count,first.value);
  const low=data.find(x=>x.balance<0),end=E.plusMonths(first.value,count-1);
  const patrimony=typeof patrimonyMetrics==='function'?patrimonyMetrics():null;
  const goals=(state.financialGoals||[]).map(g=>({...g,currentAmount:patrimony?goalCurrentValue(g,patrimony):g.currentAmount}));
  const goalsTable=E.goals({financialGoals:goals},localIsoDate()).map(g=>[g.name,g.deadline?formatDate(g.deadline):'Sem prazo',br55(g.remaining),g.overdue?'Prazo vencido':g.monthlyAmount===null?'—':br55(g.monthlyAmount)]);
  const paid=data.reduce((n,r)=>n+r.purchase,0);
  host.innerHTML=`<p class="helper">${pref.openingDate?'Base de '+br55(pref.openingBalance)+' em '+formatDate(start):'Exemplo com saldo inicial zero. Salve seu ponto de partida abaixo.'} Inclui pendências em dinheiro, gastos vencidos e recorrências. Sem juros ou alteração dos seus lançamentos.</p>
    ${stats55([['Saldo ao final',br55(data.at(-1).balance)],['Primeiro mês negativo',low?.month||'Nenhum'],['Última parcela',cost?end:'—'],['Compra após 12 meses',br55(Math.max(0,cost-paid))]])}
    ${table55(['Mês','Entradas','Gastos','Compra','Saldo'],data.map(r=>[r.month,...[r.income,r.expense,r.purchase,r.balance].map(br55)]))}
    <details><summary>Metas e reservas</summary>
      <p class="helper">Contribuições mensais necessárias com base no saldo de cada meta, sem juros.</p>
      ${goalsTable.length?table55(['Meta','Prazo','Falta','Por mês'],goalsTable):'<p class="helper">Crie a primeira meta em Patrimônio.</p>'}
      <button type="button" class="btn ghost small" data-nav="patrimony">Ver patrimônio</button>
    </details>`;
}
function salaryRows55(p){
  return p.logs.slice().sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start)).map(x=>{
    const c=calculateExtraRecord(x);
    return [formatDate(x.date),x.start,x.end,c.is100?'100%':'50%',hoursLabel(c.minutes/60),hoursLabel(c.nightHours||0),x.description];
  });
}
const salaryHead55=['Data','Início','Fim','HE','Total','Noturno','Atividade'];
function renderSalary55(){
  const p=payrollSimulation(simKey(),false),target=Number(by55('Target').value);
  const host=by55('Salary'),calendar=by55('Calendar');
  const net=g=>payrollTaxEstimate(g).net;
  const estimate=(a,b)=>SP55.salary(p,a,b,net);
  const a=Number(by55('Fifty').value),b=Number(by55('Hundred').value);
  const goal=rate=>{
    const minutes=SP55.minutesTo(target,h=>rate===50?estimate(h/60,0):estimate(0,h/60));
    return minutes===null?'Fora da faixa':hoursLabel(minutes/60);
  };
  const baseline=estimate(0,0),scenario=estimate(a,b);
  if(!p.hourBase)host.textContent='Informe o salário base para simular.';
  else if(a<0||b<0||a+b>744||target<0)host.textContent='Confira a meta e as horas informadas.';
  else host.innerHTML=`<p class="helper">${escapeHtml(p.k)} · Estimativa do mês antes do adiantamento. Usa as tabelas de 2026 do app e DSR, sem adicionais noturnos futuros. Não altera a folha.</p>
    ${stats55([['Líquido estimado',br55(baseline)],['Com horas adicionais',br55(scenario)],['Acréscimo',br55(scenario-baseline)],['+1h a 50%',br55(estimate(1,0)-baseline)],['+1h a 100%',br55(estimate(0,1)-baseline)]])}
    ${target?stats55([['Falta na base',br55(Math.max(0,target-baseline))],['Só HE 50%',goal(50)],['Ou só HE 100%',goal(100)]]):''}
    ${p.imported?`<p>Folha importada · líquido calculado com os descontos importados ${br55(p.netMonth)}. Diferença para a estimativa ${br55(p.netMonth-baseline)}.</p>`:''}
    <p class="helper">As duas metas de horas são alternativas a partir da base. Não avaliam disponibilidade ou limites de jornada.</p>`;
  const days=new Map();
  for(const x of p.logs){
    const c=calculateExtraRecord(x),d=days.get(x.date)||[0,0,0];
    d[0]+=c.hours50;d[1]+=c.hours100;d[2]+=c.nightHours||0;days.set(x.date,d);
  }
  const history=Array.from({length:12},(_,i)=>payrollSimulation(p.k.slice(0,4)+'-'+String(i+1).padStart(2,'0'),false))
    .filter(x=>x.logs.length||x.reference||x.imported);
  calendar.innerHTML=`<div class="sp55-days">${[...days.keys()].sort().map(date=>{
    const [f,h,n]=days.get(date);
    return `<div class="${h?'sp55-holiday':''}"><b>${escapeHtml(formatDate(date).slice(0,5))}</b> ${f?hoursLabel(f)+' a 50%':''} ${h?hoursLabel(h)+' a 100%':''} ${n?' · '+hoursLabel(n)+' not.':''}</div>`;
  }).join('')}</div><details><summary>Histórico anual com registros</summary>
    <p class="helper">Meses sem contracheque importado usam a base atual.</p>
    ${table55(['Folha','HE 50%','HE 100%','Noturno','Líquido'],history.map(x=>[x.k,hoursLabel(x.h50),hoursLabel(x.h100),hoursLabel(x.night),br55(x.netMonth)]))}</details>`;
}
function report55(excel){
  const p=payrollSimulation(simKey(),false),rows=salaryRows55(p);
  const summary=['Totais',hoursLabel(p.h50)+' a 50%',hoursLabel(p.h100)+' a 100%','',hoursLabel(p.h50+p.h100),hoursLabel(p.night),p.reference?'Referência da folha':''];
  if(excel){
    // Planilha SpreadsheetML com conteúdo textual, sem fórmulas em campos livres.
    const xml=[salaryHead55,...rows,summary].map(row=>'<Row>'+row.map(x=>
      '<Cell><Data ss:Type="String">'+escapeHtml(String(x||'').replace(/[\x00-\x08\x0b-\x1f]/g,''))+'</Data></Cell>').join('')+'</Row>').join('');
    const data=`<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Horas ${p.k}"><Table><Column ss:Width="95" ss:Span="5"/><Column ss:Width="450"/>${xml}</Table></Worksheet></Workbook>`;
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([data],{type:'application/xml'}));
    link.download='Horas-'+p.k+'.xml';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000);
    return;
  }
  const report=by55('Report');
  report.innerHTML=`<h1>Relatório de horas extras</h1><p>SaldoPlan · Competência ${p.k}</p>
    <p>50% · ${hoursLabel(p.h50)}　 100% · ${hoursLabel(p.h100)}　 Noturno · ${hoursLabel(p.night)}　 Total · ${hoursLabel(p.h50+p.h100)}</p>
    ${p.reference?'<p>Referência da folha sem registros individuais.</p>':''}
    ${table55(salaryHead55,rows)}<p>Conferido por _____________________________________　 Data ____ / ____ / ______</p>`;
  document.body.classList.add('sp55-print');
  window.print();
}
function initialize55(){
  document.body.insertAdjacentHTML('beforeend','<div id="sp55Toast" role="status" hidden></div><section id="sp55Report"></section>');
  window.addEventListener('afterprint',()=>{document.body.classList.remove('sp55-print');by55('Report').replaceChildren()});
  for(const [id,initial] of [['Fab',true],['Compact',false],['Buzz',false]]){
    const control=by55(id),key=sp4ScopedKey('saldoplan.55.'+id);
    control.checked=localStorage.getItem(key)===null?initial:localStorage.getItem(key)==='1';
    const apply=()=>document.body.classList.toggle('sp55-'+id,id==='Fab'?!control.checked:control.checked);
    control.onchange=()=>{apply();localStorage.setItem(key,control.checked?'1':'0')};
    apply();
  }
  const sync=document.getElementById('sp51LiveStatus');
  const update=()=>{by55('Sync').textContent=sync?.textContent||'Consulte o status em Dados.'};
  update();
  if(sync&&typeof MutationObserver!=='undefined')new MutationObserver(update).observe(sync,{subtree:true,childList:true,characterData:true});
  const list=document.getElementById('transactionList');
  by55('All').onchange=renderTransactions;
  by55('Batch').onclick=()=>{
    if(list.classList.contains('sp55-batch'))return renderTransactions();
    list.classList.add('sp55-batch');
    by55('Batch').textContent='Cancelar seleção';
  };
  const selected=()=>Array.from(list.querySelectorAll('[data-batch]:checked'),el=>el.dataset.batch);
  list.addEventListener('change',()=>{
    const n=selected().length;
    by55('Settle').hidden=!n;
    by55('Settle').textContent=`Confirmar (${n})`;
  });
  by55('Settle').onclick=()=>{
    const ids=new Set(selected()),items=state.transactions.filter(x=>ids.has(String(x.id))&&canQuickRealize(x));
    const total=kind=>br55(sum(items.filter(x=>x.kind===kind)));
    if(items.length&&items.length===ids.size&&confirm(`Confirmar ${items.length} registro(s)?\nDespesas: ${total('expense')}\nEntradas: ${total('income')}`))settleEntries(items);
  };
  list.addEventListener('click',event=>{
    const button=event.target.closest('[data-partial],[data-copy-entry]');
    if(!button)return;
    event.stopPropagation();
    const x=state.transactions.find(x=>String(x.id)===(button.dataset.partial||button.dataset.copyEntry));
    if(!x||x.cardPurchaseId)return;
    if(button.hasAttribute('data-copy-entry'))return duplicateEntry(x);
    if(!canQuickRealize(x))return;
    const input=prompt(`${x.description} · Em aberto ${br55(x.amount)}\nQuanto foi pago hoje? Exemplo: 80,50`);
    if(input===null)return;
    const value=money(input);
    if(!/^\d+([,.]\d{1,2})?$/.test(input.trim())||value<=0||value>=Number(x.amount))return alert('Informe uma parte menor que o saldo, com até duas casas decimais, sem separador de milhar.');
    settleEntries([x],value);
  });
  by55('Privacy').onclick=()=>{
    const hidden=document.getElementById('view-dashboard').classList.toggle('sp55-private');
    by55('Privacy').textContent=hidden?'Exibir valores':'Ocultar valores';
    by55('Privacy').setAttribute('aria-pressed',String(hidden));
  };
  for(const id of ['Cost','Count','First'])by55(id).oninput=renderYear55;
  for(const id of ['Target','Fifty','Hundred'])by55(id).oninput=renderSalary55;
  by55('Print').onclick=()=>report55(false);
  by55('Excel').onclick=()=>report55(true);
  for(const id of ['view-transactions','view-dashboard','view-simulator']){
    const row=document.querySelector('#'+id+' .month-row');
    if(!row)continue;
    let point;
    row.addEventListener('touchstart',e=>{point=e.touches.length===1?e.touches[0]:null},{passive:true});
    row.addEventListener('touchend',e=>{
      if(!point)return;
      const t=e.changedTouches[0],dx=t.clientX-point.clientX,dy=t.clientY-point.clientY;
      point=null;
      if(Math.abs(dx)>65&&Math.abs(dy)<35)row.querySelectorAll('button')[dx<0?1:0]?.click();
    },{passive:true});
  }
  renderDashboard();renderTransactions();renderSalary55();renderYear55();
}
initialize55();
