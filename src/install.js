// Never take control from a running match. The waiting worker activates
// once the last tab using the previous build closes.
let prompt=null,registration=null,cacheReady=false,failed=false,installed=false;
const displayMode=matchMedia('(display-mode: standalone)');
const standalone=()=>navigator.standalone||displayMode.matches;
const hosted=location.protocol!=='file:'&&import.meta.env.PROD;
const secure=()=>hosted&&window.isSecureContext;
function status(){
  if(!hosted)return 'This copy runs locally. Open the hosted game for installation and offline caching.';
  if(!secure())return 'Installation and offline play need a secure HTTPS page (or localhost). This LAN preview runs in the browser.';
  if(failed||!('serviceWorker' in navigator))return 'Offline cache unavailable. Keep this page open while playing.';
  if(registration?.waiting)return 'Update ready. Close all Ember Pact tabs and the installed game, then reopen to update.';
  if(registration?.installing&&cacheReady)return 'Downloading an update. Your current match can continue.';
  return cacheReady?'Game files cached. Frost and shared duels work offline.':'Preparing offline play…';
}
function refresh(){
  const text=document.querySelector('#cache-state');
  if(text)text.textContent=status();
  const button=document.querySelector('#install-game');
  if(button)button.hidden=!prompt||standalone()||installed;
  const home=document.querySelector('#home-install');
  if(home)home.hidden=!!(standalone()||installed);
  const check=document.querySelector('#check-build');
  if(check)check.disabled=!registration||!navigator.onLine;
  const note=document.querySelector('.play-footnote');
  if(note&&hosted)note.textContent=registration?.waiting?'Update ready · See Settings':cacheReady?'Local duels save here · Game files cached':status();
}
window.addEventListener('beforeinstallprompt',e=>{
  e.preventDefault();prompt=e;refresh();
});
window.addEventListener('appinstalled',()=>{prompt=null;installed=true;refresh();});
displayMode.addEventListener?.('change',refresh);
window.addEventListener('online',refresh);
window.addEventListener('offline',refresh);
export function installSheet(modal,btn){
  const install=standalone()||installed?'<p>Ember Pact is installed.</p>':secure()?btn('install-game','Install Ember Pact','primary')+`<div class="install-steps"><p><b>iPhone / iPad</b> · Open Safari, tap Share, then Add to Home Screen. Confirm Add.</p><p><b>Android</b> · Open Chrome’s menu and choose Install app or Add to Home screen.</p><p><b>Computer</b> · Look for the install icon in the address bar or browser menu.</p></div>`:'<p>Open the HTTPS edition on Decadence to install the full game. On this local copy you can still play in the browser.</p>';
  modal('Install & offline play',`<p id="cache-state" role="status"></p>
    ${install}
    <p>Room duels need a connection. Keep this browser’s site data to retain your unfinished local duel and preferences. Practice ends on reload.</p>
    ${secure()?btn('check-build','Check for updates','text'):''}`);
  refresh();
}
export async function installGame(){
  if(!prompt||standalone()||installed)return false;
  const event=prompt;prompt=null;refresh();
  try{await event.prompt();await event.userChoice;refresh();return true;}catch{refresh();return false;}
}
export async function checkBuild(){
  if(!registration)return;
  const button=document.querySelector('#check-build');
  button.disabled=true;button.textContent='Checking…';
  try{
    await registration.update();
    button.textContent=registration.waiting||registration.installing?'Update found':'Up to date';
  }catch{button.textContent='Could not check · Retry';}
  refresh();
}
export async function prepareOffline(){
  refresh();
  if(!secure()||!('serviceWorker' in navigator))return;
  try{
    registration=await navigator.serviceWorker.register('./sw.js');
    const watch=()=>{
      const worker=registration.installing;
      worker?.addEventListener('statechange',()=>{
        if(worker.state==='redundant'&&!registration.active)failed=true;
        refresh();
      });
      refresh();
    };
    registration.addEventListener('updatefound',watch);watch();
    await navigator.serviceWorker.ready;
    cacheReady=true;refresh();
  }catch{failed=true;refresh();}
}
