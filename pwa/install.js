let installPrompt;
const installButton=document.querySelector('#install-app');
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;installButton.hidden=false;});
installButton.addEventListener('click',async()=>{if(!installPrompt)return;await installPrompt.prompt();installPrompt=null;installButton.hidden=true;});
window.addEventListener('appinstalled',()=>{installButton.hidden=true;document.querySelector('#install-status').textContent='App installed.';});
const home=new URL(document.querySelector('link[rel="canonical"]')?.href || './',location.href);home.search='';home.hash='';
const shortcut=document.querySelector('#desktop-shortcut');
shortcut.addEventListener('click',()=>{const blob=new Blob(['[InternetShortcut]\r\nURL='+home.href+'\r\n'],{type:'application/internet-shortcut'});const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download='William Pease Poetry.url';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);});
const pageRelease=document.querySelector('meta[name="pease-release"]')?.content;
let registration, checking=false, lastCheck=0, lastReload=0;
function offlineStatus(){document.querySelector('#offline-status').hidden=navigator.onLine && !document.body.dataset.offlineCopy;}
function refreshPage(version){
  if(Date.now()-lastReload<60000)return;
  const key='pease-last-refresh';
  try{const previous=JSON.parse(sessionStorage.getItem(key)||'null');if(previous?.version===version && Date.now()-previous.time<60000)return;sessionStorage.setItem(key,JSON.stringify({version,time:Date.now()}));}catch{}
  lastReload=Date.now();
  const url=new URL(location.href);url.searchParams.set('__pease_refresh',version);location.replace(url.href);
}
// Keep the address clean after bypassing a stale browser response.
if(new URL(location.href).searchParams.has('__pease_refresh')){const url=new URL(location.href);url.searchParams.delete('__pease_refresh');history.replaceState(history.state,'',url.href);}
async function checkPublication(force=false){
  if(!navigator.onLine||checking||(!force&&Date.now()-lastCheck<15000))return;
  checking=true;lastCheck=Date.now();
  try{
    if(registration)registration.update().catch(()=>{});
    const url=new URL('release.json',location.href);url.searchParams.set('__pease_fresh',Date.now());
    const response=await fetch(url,{cache:'no-store'});if(!response.ok)return;
    const release=await response.json();
    if(typeof release.version==='string'&&/^[a-f0-9]{16}$/.test(release.version)&&(release.version!==pageRelease||document.body.dataset.offlineCopy))refreshPage(release.version);
  }catch{}finally{checking=false;}
}
window.addEventListener('online',()=>{offlineStatus();checkPublication(true);});window.addEventListener('offline',offlineStatus);offlineStatus();
window.addEventListener('focus',()=>checkPublication());window.addEventListener('pageshow',()=>checkPublication());
document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkPublication();});
setInterval(()=>{if(!document.hidden)checkPublication(true);},60000);
if('serviceWorker' in navigator && location.protocol!=='file:'){
  navigator.serviceWorker.addEventListener('controllerchange',()=>checkPublication(true));
  navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(r=>{registration=r;document.querySelector('#install-status').textContent='Offline access is ready when caching finishes.';checkPublication(true);return navigator.serviceWorker.ready;}).then(()=>{document.querySelector('#install-status').textContent='Offline reading ready.';}).catch(()=>{document.querySelector('#install-status').textContent='Offline setup unavailable. You can still read online.';});
}
checkPublication(true);

const privacy=document.getElementById('privacy');
if(privacy){const links=document.querySelectorAll('a[href="#privacy"]');function showPrivacy(open){privacy.hidden=!open;links.forEach(a=>a.setAttribute('aria-expanded',String(open)));}showPrivacy(location.hash==='#privacy');links.forEach(a=>{a.setAttribute('aria-controls','privacy');a.addEventListener('click',e=>{e.preventDefault();showPrivacy(privacy.hidden);if(!privacy.hidden){privacy.focus();privacy.scrollIntoView({block:'nearest'});}});});window.addEventListener('hashchange',()=>{if(location.hash==='#privacy')showPrivacy(true);});}
