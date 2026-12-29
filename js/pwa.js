// PWA
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;document.querySelector('#installBtn').classList.remove('hidden')});
document.querySelector('#installBtn').onclick=async()=>{if(!deferredPrompt)return;deferredPrompt.prompt();await deferredPrompt.userChoice;deferredPrompt=null;document.querySelector('#installBtn').classList.add('hidden')};
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});

if('serviceWorker' in navigator&&navigator.serviceWorker.controller){
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(document.getElementById('sp55Update'))return;
    const button=document.createElement('button');
    button.id='sp55Update';
    button.className='btn';
    button.textContent='Atualização disponível · Recarregar';
    button.onclick=()=>{if(confirm('Recarregar agora? Salve os formulários abertos antes de continuar.'))location.reload()};
    document.body.append(button);
  });
}

if(handleCloudOAuthCallback()){}else{applyTheme();
initLiveClock();renderAll()}
