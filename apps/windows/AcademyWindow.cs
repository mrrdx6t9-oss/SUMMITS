using System.Diagnostics;
using System.Drawing;
using System.IO.Compression;
using System.Reflection;
using System.Text.Json;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace FourSeasons;
internal sealed class AcademyWindow : Form
{
    const string Host="academy.fourseasons.local";
    const string Home="https://"+Host+"/index.html";
    readonly string root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"SUMMITS","FourSeasonsPreview");
    readonly WebView2 web=new(){Dock=DockStyle.Fill,DefaultBackgroundColor=Color.FromArgb(12,25,30)};
    readonly Label splash=new(){Dock=DockStyle.Fill,Text="FOUR SEASONS\nPreparing your offline academy…",TextAlign=ContentAlignment.MiddleCenter,Font=new Font("Georgia",22),ForeColor=Color.FromArgb(181,217,156)};
    public AcademyWindow(){
        Text="FOUR SEASONS · Offline Academy Preview";Size=new Size(1350,900);MinimumSize=new Size(650,540);StartPosition=FormStartPosition.CenterScreen;BackColor=Color.FromArgb(12,25,30);Icon=System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        Controls.Add(web);Controls.Add(splash);splash.BringToFront();Shown+=async(_,_)=>await LoadAcademy();
    }
    async Task LoadAcademy(){
        try{
            string assets=Path.Combine(root,"academy-v2");
            await Task.Run(()=>ExtractPack(assets));
            var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(root,"webview-profile"));
            await web.EnsureCoreWebView2Async(env);
            var core=web.CoreWebView2;core.Settings.AreDevToolsEnabled=false;core.Settings.AreDefaultContextMenusEnabled=false;core.Settings.AreHostObjectsAllowed=false;
            core.SetVirtualHostNameToFolderMapping(Host,assets,CoreWebView2HostResourceAccessKind.DenyCors);
            core.NavigationStarting+=(_,e)=>{if(!AllowedLocal(e.Uri)){e.Cancel=true;if(e.IsUserInitiated)External(e.Uri);}};
            core.NewWindowRequested+=(_,e)=>{e.Handled=true;if(e.IsUserInitiated)External(e.Uri);};
            core.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
            core.WebResourceRequested+=(_,e)=>{if(!AllowedLocal(e.Request.Uri))e.Response=env.CreateWebResourceResponse(Stream.Null,403,"Blocked","Content-Type: text/plain");};
            core.WebMessageReceived+=(_,e)=>{if(!AllowedLocal(e.Source))return;try{using var json=JsonDocument.Parse(e.WebMessageAsJson);var v=json.RootElement;var action=v.GetProperty("action").GetString();if(action=="legacy")new FieldKit().Show(this);else if(action=="export"&&v.TryGetProperty("text",out var t)){var value=t.GetString();if(value!=null&&value.Length<=2_000_000)Export(value);}}catch(JsonException){}catch(InvalidOperationException){}};
            web.NavigationCompleted+=(_,e)=>{if(e.IsSuccess)splash.Visible=false;else ShowFallback("The local academy could not be opened.");};
            web.Source=new Uri(Home);
        }catch(Exception){ShowFallback("The offline academy needs Microsoft Edge WebView2 Runtime. The original journal remains available.");}
    }
    static bool AllowedLocal(string s)=>Uri.TryCreate(s,UriKind.Absolute,out var u)&&u.Scheme=="https"&&u.Host==Host;
    static void External(string s){if(!Uri.TryCreate(s,UriKind.Absolute,out var u)||u.Scheme!="https")return;try{Process.Start(new ProcessStartInfo(u.AbsoluteUri){UseShellExecute=true});}catch(System.ComponentModel.Win32Exception){}}
    void ShowFallback(string text){splash.Text=text;var button=new Button{Text="Open native field journal",Dock=DockStyle.Bottom,Height=55,BackColor=Color.FromArgb(181,217,156)};button.Click+=(_,_)=>new FieldKit().Show(this);Controls.Add(button);button.BringToFront();}
    static void ExtractPack(string target){
        if(File.Exists(Path.Combine(target,"index.html"))&&File.Exists(Path.Combine(target,"atlas.js")))return;
        string parent=Path.GetDirectoryName(target)!;Directory.CreateDirectory(parent);
        string stage=target+"-"+Guid.NewGuid().ToString("N");
        Directory.CreateDirectory(stage);
        try{
            using var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("FourSeasons.OfflinePack.zip")??throw new IOException("Offline pack missing");
            using var zip=new ZipArchive(stream,ZipArchiveMode.Read);
            zip.ExtractToDirectory(stage,true);
            if(!File.Exists(Path.Combine(stage,"index.html")))throw new IOException("Invalid pack");
            if(Directory.Exists(target))Directory.Delete(target,true);
            Directory.Move(stage,target);
        }finally{if(Directory.Exists(stage))Directory.Delete(stage,true);}
    }
    void Export(string content){using var dialog=new SaveFileDialog{FileName="four-seasons-field-notes.md",Filter="Markdown (*.md)|*.md"};if(dialog.ShowDialog(this)==DialogResult.OK)try{File.WriteAllText(dialog.FileName,content);MessageBox.Show(this,"Field notes exported.");}catch(Exception e)when(e is IOException or UnauthorizedAccessException){MessageBox.Show(this,"Unable to export the selected file.");}}
}
