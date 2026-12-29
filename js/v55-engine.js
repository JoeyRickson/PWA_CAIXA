// Projeções sem alterar os lançamentos ou as regras da folha.
const SP55=(()=>{
  const cents=n=>Math.round((Number(n)||0)*100);
  const cash=x=>x.kind==='income'?x.incomeType!=='flash':x.kind==='expense'&&x.paySource==='cash';
  const stamp=date=>Date.parse(date+'T00:00:00Z');
  function overlaps(row,logs){
    function range(x){
      const time=t=>Number(t.slice(0,2))*60+Number(t.slice(3,5));
      const start=time(x.start||''),end=time(x.end||''),date=stamp(x.date)/60000;
      return [date+start,date+end+(end<=start?1440:0)];
    }
    const [a,b]=range(row);
    return logs.some(x=>{
      if(x.id===row.id)return false;
      const [c,d]=range(x);
      return a<d&&c<b;
    });
  }
  function budget(rows,month,today,goal,saved){
    const current=today.startsWith(month),from=current?today:month+'-01';
    const [y,m]=month.split('-').map(Number);
    const end=new Date(Date.UTC(y,m,1)).toISOString().slice(0,10);
    const money=rows.filter(cash);
    const next=money.filter(x=>x.kind==='income'&&['first','second'].includes(x.incomeType)&&x.status==='planned'&&x.date>from&&x.date<end)
      .map(x=>x.date).sort()[0]||end;
    let balance=0,bills=0,late=0;
    for(const x of money){
      if(x.status==='realized'){
        const date=x.kind==='expense'?x.paidDate||x.date:x.date;
        if(date.startsWith(month))balance+=(x.kind==='income'?1:-1)*cents(x.amount);
      }else if(x.status==='planned'&&x.kind==='expense'&&x.date<next){
        bills+=cents(x.amount);
        if(x.date<today)late++;
      }
    }
    const reserve=Math.max(0,cents(goal)-Math.max(0,cents(saved))),free=balance-bills-reserve;
    const days=Math.max(1,(stamp(next)-stamp(from))/86400000);
    return {balance:balance/100,bills:bills/100,reserve:reserve/100,free:free/100,
      daily:Math.max(0,Math.floor(free/days))/100,days,late,next,end};
  }
  function forecast(rows,months,start,opening,cost,count,first){
    let balance=cents(opening);
    const total=cents(cost),base=Math.floor(total/count),extra=total%count;
    const index=m=>Number(m.slice(0,4))*12+Number(m.slice(5,7));
    return months.map((month,i)=>{
      let income=0,expense=0;
      for(const t of rows){
        if(!cash(t)||t.status!=='planned')continue;
        const overdue=i===0&&t.date<start&&t.kind==='expense';
        if(!overdue&&(t.date<start||!t.date.startsWith(month)))continue;
        if(t.kind==='income')income+=cents(t.amount);
        else expense+=cents(t.amount);
      }
      const n=index(month)-index(first);
      const purchase=n>=0&&n<count?base+(n<extra?1:0):0;
      balance+=income-expense-purchase;
      return {month,income:income/100,expense:expense/100,purchase:purchase/100,balance:balance/100};
    });
  }
  function salary(p,h50,h100,net){
    const extra=Number.isFinite(p.h50)?(cents((p.h50+h50)*p.hourBase*1.5)+cents((p.h100+h100)*p.hourBase*2)+cents(p.nightValue))/100:
      Math.round((p.extraBase+p.hourBase*(1.5*h50+2*h100))*100)/100;
    const dsr=Math.round(extra*p.restDays/p.workDays*100)/100;
    return net(Math.round((p.baseSalary+extra+dsr)*100)/100);
  }
  function minutesTo(target,estimate){
    if(estimate(0)>=target)return 0;
    let lo=0,hi=744*60;
    if(estimate(hi)<target)return null;
    while(hi-lo>1){
      const mid=Math.floor((lo+hi)/2);
      if(estimate(mid)>=target)hi=mid;
      else lo=mid;
    }
    return hi;
  }
  return {budget,forecast,overlaps,salary,minutesTo};
})();
if(typeof module!=='undefined')module.exports=SP55;
