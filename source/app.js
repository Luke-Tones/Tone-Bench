/* ---------- Installing as an app, and working without the internet ---------- */
const HOSTED=/^https?:$/.test(location.protocol),APP=matchMedia('(display-mode: standalone)').matches;let installer=null,installed=false;
if(HOSTED&&'serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(e=>log('offline copy: '+e.message));
const canInstall=()=>HOSTED&&!APP&&!installed&&!!navigator.usb; // from a browser without USB, the installed app could not reach the pedal either
const showInstall=()=>{for(const b of document.querySelectorAll('.inst'))b.hidden=!canInstall()};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installer=e});
addEventListener('appinstalled',()=>{installer=null;installed=true;showInstall();say('Installed. Open Tone Bench from its icon from now on.','ok')});
async function installApp(){
  if(installer){const e=installer;installer=null;try{await e.prompt();await e.userChoice;return}catch(x){log('install: '+x.message)}}
  await ask('Install Tone Bench',[PHONE?'In Chrome, tap the three dots at the top right, then “Add to Home screen”, then “Install”.':'In Chrome, click the three dots at the top right, then “Cast, save, and share”, then “Install page as app”. In Edge, open the same menu and look for “Apps”.','If that is not offered, it may be installed already. Look for the Tone Bench icon.'],[['Close',null,1]])}
const installBtn=()=>el('button',{class:'inst',hidden:!canInstall(),onclick:installApp},'Install as an app');
/* A shared song link opens in the app that is already running instead of a second copy, because only one copy can use the pedal. */
{const born=location.hash;let first=true;if('launchQueue'in window)launchQueue.setConsumer(p=>{const h=p.targetURL?new URL(p.targetURL).hash:'',same=first&&h===born;first=false;if(!same&&/^#songs=/.test(h))location.hash=h})}
