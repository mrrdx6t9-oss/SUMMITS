if ("serviceWorker" in navigator && (new URLSearchParams(location.search).get("workspace")==="learning" || location.pathname==="/downloads.html" || location.pathname==="/offline.html" || matchMedia("(display-mode: standalone)").matches)) {
  window.addEventListener("load",()=>navigator.serviceWorker.register("/sw.js").catch(()=>{}));
}
