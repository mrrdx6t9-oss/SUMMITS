let promptEvent;
const install=document.querySelector("#install"),help=document.querySelector("#install-help");
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();promptEvent=e;install.hidden=false;help.textContent="Install a dedicated experience on your device."});
install.addEventListener("click",async()=>{if(!promptEvent)return;const e=promptEvent;promptEvent=null;install.hidden=true;await e.prompt();const result=await e.userChoice;help.textContent=result.outcome==="accepted"?"Installation requested.":"You can still install from the browser menu."});
window.addEventListener("appinstalled",()=>{install.hidden=true;help.textContent="FOUR SEASONS has been installed."});
