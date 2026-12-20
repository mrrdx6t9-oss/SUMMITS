const {app,BrowserWindow,shell}=require("electron");
const path=require("node:path");
function open(){
 const win=new BrowserWindow({width:1200,height:860,minWidth:360,minHeight:550,backgroundColor:"#101d19",autoHideMenuBar:true,webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true}});
 const external=url=>{try{if(new URL(url).protocol==="https:")shell.openExternal(url).catch(()=>{})}catch{}};
 win.webContents.setWindowOpenHandler(({url})=>{external(url);return {action:"deny"}});
 win.webContents.on("will-navigate",(e,url)=>{e.preventDefault();external(url)});
 win.loadFile(path.join(__dirname,"site","index.html"));
}
app.whenReady().then(open);app.on("window-all-closed",()=>app.quit());
