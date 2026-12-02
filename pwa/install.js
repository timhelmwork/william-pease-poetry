let installPrompt;
const installButton=document.querySelector('#install-app');
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;installButton.hidden=false;});
installButton.addEventListener('click',async()=>{if(!installPrompt)return;await installPrompt.prompt();installPrompt=null;installButton.hidden=true;});
window.addEventListener('appinstalled',()=>{installButton.hidden=true;document.querySelector('#install-status').textContent='App installed.';});
const home=new URL('./',location.href);home.search='';home.hash='';
const shortcut=document.querySelector('#desktop-shortcut');
shortcut.addEventListener('click',()=>{const blob=new Blob(['[InternetShortcut]\r\nURL='+home.href+'\r\n'],{type:'application/internet-shortcut'});const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download='William Pease Poetry.url';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);});
function offlineStatus(){document.querySelector('#offline-status').hidden=navigator.onLine;}
window.addEventListener('online',()=>{offlineStatus();location.reload();});window.addEventListener('offline',offlineStatus);offlineStatus();
if('serviceWorker' in navigator && location.protocol!=='file:'){navigator.serviceWorker.register('./sw.js').then(r=>{document.querySelector('#install-status').textContent='Offline access is ready when caching finishes.';return navigator.serviceWorker.ready;}).then(()=>{document.querySelector('#install-status').textContent='Offline reading ready.';}).catch(()=>{document.querySelector('#install-status').textContent='Offline setup unavailable. You can still read online.';});}
