// Recurso local e opcional. A base só é aberta quando o usuário solicita um arquivo.
(()=>{
  const pref=sp4ScopedKey('saldoplan.receipts.enabled'),dbName=sp4ScopedKey('saldoplan.receipts.v1');
  const toggle=by55('Attach');
  const active=()=>(localStorage.getItem(PROFILE_ACTIVE_KEY)||'legacy')===PROFILE_ACTIVE_SCOPE;
  function show(enabled){
    toggle.checked=enabled;
    document.body.classList.toggle('sp55-files',enabled);
  }
  show(localStorage.getItem(pref)==='1');
  toggle.onchange=()=>{
    localStorage.setItem(pref,toggle.checked?'1':'0');
    show(toggle.checked);
  };
  function fileOp(action,id,file){
    return new Promise((resolve,reject)=>{
      if(!active()||!toggle.checked)return reject();
      const request=indexedDB.open(dbName,1);
      request.onupgradeneeded=()=>request.result.createObjectStore('files');
      request.onerror=request.onblocked=()=>reject();
      request.onsuccess=()=>{
        const db=request.result;
        if(!active()||!toggle.checked){db.close();reject();return}
        const tx=db.transaction('files',action==='get'?'readonly':'readwrite');
        const store=tx.objectStore('files');
        const op=action==='put'?store.put(file,id):store[action](id);
        tx.oncomplete=()=>{db.close();resolve(op.result)};
        tx.onabort=()=>{db.close();reject()};
      };
    });
  }
  by55('Purge').onclick=()=>{
    if(!active()||!confirm('Excluir todos os comprovantes deste perfil neste navegador? Esta ação não pode ser desfeita.'))return;
    if(typeof indexedDB==='undefined'){alert('Armazenamento indisponível.');return}
    const r=indexedDB.deleteDatabase(dbName);
    r.onsuccess=()=>alert('Arquivos locais excluídos.');
    r.onerror=()=>alert('Não foi possível excluir. Verifique o armazenamento do navegador.');
  };
  const modal=document.createElement('dialog');
  modal.className='sp55-file-dialog';
  modal.innerHTML=`<form method="dialog" class="dialog-form"><div class="section-head"><h3>Comprovante local</h3><button aria-label="Fechar" class="icon-btn">×</button></div>
    <p class="helper">Opcional · PDF, JPEG ou PNG de até 5 MB. Só neste navegador. Excluir o lançamento não apaga o arquivo local.</p>
    <p role="status"></p><input type="file" aria-label="Escolher comprovante" accept="image/png,image/jpeg,application/pdf">
    <a class="btn ghost" hidden>Baixar original</a><button class="btn ghost" type="button" hidden>Remover arquivo</button></form>`;
  document.body.append(modal);
  const status=modal.querySelector('[role=status]'),input=modal.querySelector('input'),link=modal.querySelector('a'),remove=modal.querySelector('[type=button]');
  let current,url;
  function clear(){
    if(url)URL.revokeObjectURL(url);
    url=null;link.removeAttribute('href');link.hidden=remove.hidden=true;input.value='';
  }
  modal.onclose=()=>{current=null;clear()};
  function display(file){
    clear();
    status.textContent=file?file.name:'Nenhum comprovante.';
    if(!file)return;
    link.href=url=URL.createObjectURL(file);link.download=file.name;
    link.hidden=remove.hidden=false;
  }
  async function perform(action,file){
    const id=current;
    input.disabled=remove.disabled=true;
    try{
      const result=await fileOp(action,id,file);
      if(id===current&&active())display(action==='put'?file:result);
    }catch{status.textContent='Armazenamento local indisponível. O lançamento permanece intacto.'}
    finally{input.disabled=remove.disabled=false}
  }
  document.getElementById('transactionList').addEventListener('click',e=>{
    const button=e.target.closest('[data-receipt]');
    if(!button||!toggle.checked||!active())return;
    if(!state.transactions.some(t=>String(t.id)===button.dataset.receipt&&!t.cardPurchaseId))return;
    e.stopPropagation();current=button.dataset.receipt;
    status.textContent='Consultando este navegador…';
    modal.showModal();perform('get');
  });
  remove.onclick=()=>{if(confirm('Remover o comprovante local?'))perform('delete')};
  input.onchange=()=>{
    const file=input.files[0];if(!file)return;
    if(file.size>5242880||!['image/jpeg','image/png','application/pdf'].includes(file.type)){
      input.value='';alert('Escolha um PDF, PNG ou JPEG de até 5 MB.');return;
    }
    if(url&&!confirm('Substituir o arquivo atual?')){input.value='';return}
    perform('put',file);
  };
})();
