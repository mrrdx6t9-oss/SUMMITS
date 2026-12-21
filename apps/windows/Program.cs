using System.Diagnostics;
using System.Drawing;
using System.Windows.Forms;

namespace FourSeasons;
internal static class Program
{
    [STAThread] static void Main(){ApplicationConfiguration.Initialize();Application.Run(new AcademyWindow());}
}

internal sealed class FieldKit : Form
{
    const string Workspace="https://summits-git-feat-premium-gateway-mrrdx6t9-7877.vercel.app/?workspace=learning";
    static readonly Color Bg=Color.FromArgb(16,39,44), Panel=Color.FromArgb(25,55,59), Ink=Color.FromArgb(243,238,226), Muted=Color.FromArgb(180,201,195), Green=Color.FromArgb(181,217,156);
    readonly string journal=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"SUMMITS","FourSeasonsPreview","field-notes.md");
    readonly TextBox topic=new(),notes=new(),saved=new();
    readonly Label status=new();
    public FieldKit(){
        Text="FOUR SEASONS · Field Kit Preview"; Size=new Size(1000,740); MinimumSize=new Size(650,540); StartPosition=FormStartPosition.CenterScreen;
        BackColor=Bg;ForeColor=Ink;Font=new Font("Segoe UI",11);Icon=System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        var layout=new TableLayoutPanel{Dock=DockStyle.Fill,ColumnCount=2,RowCount=2,Padding=new Padding(28),BackColor=Bg};
        layout.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,42));layout.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,58));layout.RowStyles.Add(new RowStyle(SizeType.Percent,100));layout.RowStyles.Add(new RowStyle(SizeType.Absolute,32));Controls.Add(layout);
        var left=new FlowLayoutPanel{FlowDirection=FlowDirection.TopDown,WrapContents=false,Dock=DockStyle.Fill,AutoScroll=true,Padding=new Padding(0,0,16,0)};
        layout.Controls.Add(left,0,0);
        var title=LabelOf("FOUR  SEASONS",26,Green);left.Controls.Add(LabelOf("SUMMITS / FIELD KIT",11,Muted));left.Controls.Add(title);
        left.Controls.Add(LabelOf("Every ascent starts here.",16,Ink));
        left.Controls.Add(MakeButton("Open my expedition ↗",true,(_,_)=>OpenWorkspace()));
        left.Controls.Add(LabelOf("Use your usual SUMMITS account for online lessons, Pebble AI and Premium progress. Free download; access rules are unchanged.",11,Muted,300));
        left.Controls.Add(LabelOf("Offline journal",20,Ink));
        left.Controls.Add(LabelOf("Capture notes without a connection. These local records do not sync or grant XP or mastery.",11,Muted,300));
        left.Controls.Add(MakeButton("Export Markdown",false,(_,_)=>Export()));
        left.Controls.Add(MakeButton("Clear local records",false,(_,_)=>Clear()));
        var right=new TableLayoutPanel{Dock=DockStyle.Fill,RowCount=8,ColumnCount=1,Padding=new Padding(18),BackColor=Panel};
        right.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,100));
        foreach(int h in new[]{32,44,30})right.RowStyles.Add(new RowStyle(SizeType.Absolute,h));
        right.RowStyles.Add(new RowStyle(SizeType.Percent,47));right.RowStyles.Add(new RowStyle(SizeType.Absolute,52));right.RowStyles.Add(new RowStyle(SizeType.Absolute,36));right.RowStyles.Add(new RowStyle(SizeType.Absolute,30));right.RowStyles.Add(new RowStyle(SizeType.Percent,53));layout.Controls.Add(right,1,0);
        right.Controls.Add(LabelOf("Today's topic",12,Ink),0,0);StyleBox(topic,false);topic.MaxLength=160;right.Controls.Add(topic,0,1);
        right.Controls.Add(LabelOf("Notes & observations",12,Ink),0,2);StyleBox(notes,true);notes.MaxLength=16000;right.Controls.Add(notes,0,3);
        var save=MakeButton("Save local field record",true,(_,_)=>Save());save.Dock=DockStyle.Fill;right.Controls.Add(save,0,4);
        status.Dock=DockStyle.Fill;status.ForeColor=Green;status.AutoEllipsis=true;right.Controls.Add(status,0,5);
        right.Controls.Add(LabelOf("Saved records · this device",12,Ink),0,6);StyleBox(saved,true);saved.ReadOnly=true;right.Controls.Add(saved,0,7);
        layout.Controls.Add(LabelOf("PREVIEW • LOCAL NOTES • SECURE BROWSER SIGN-IN",10,Muted),0,1);LoadRecords();
    }
    static Label LabelOf(string t,int size,Color color,int max=0)=>new(){Text=t,ForeColor=color,Font=new Font("Segoe UI",size),AutoSize=true,MaximumSize=max>0?new Size(max,0):Size.Empty,Margin=new Padding(0,5,0,9)};
    static Button MakeButton(string t,bool primary,EventHandler onClick){var b=new Button{Text=t,AutoSize=true,MinimumSize=new Size(220,44),FlatStyle=FlatStyle.Flat,BackColor=primary?Green:Panel,ForeColor=primary?Bg:Ink,Margin=new Padding(0,5,0,10)};b.FlatAppearance.BorderColor=primary?Green:Muted;b.Click+=onClick;return b;}
    static void StyleBox(TextBox b,bool multi){b.Dock=DockStyle.Fill;b.Multiline=multi;b.ScrollBars=multi?ScrollBars.Vertical:ScrollBars.None;b.BackColor=Bg;b.ForeColor=Ink;b.BorderStyle=BorderStyle.FixedSingle;b.Margin=new Padding(0,3,0,6);}
    void LoadRecords(){try{saved.Text=File.Exists(journal)?File.ReadAllText(journal):"No field records yet.";}catch(IOException){status.Text="Unable to read journal.";}catch(UnauthorizedAccessException){status.Text="Journal storage is inaccessible.";}}
    void Save(){if(string.IsNullOrWhiteSpace(topic.Text)){status.Text="Enter a topic first.";return;}try{Directory.CreateDirectory(Path.GetDirectoryName(journal)!);File.AppendAllText(journal,$"## {topic.Text.Trim()}\n{DateTime.Now:yyyy-MM-dd HH:mm}\n\n{notes.Text}\n\n---\n\n");topic.Clear();notes.Clear();LoadRecords();status.Text="Saved on this device.";}catch(IOException){status.Text="Unable to save. Check available storage.";}catch(UnauthorizedAccessException){status.Text="Journal storage is inaccessible.";}}
    void Export(){using var dialog=new SaveFileDialog{FileName="four-seasons-field-notes.md",Filter="Markdown (*.md)|*.md"};if(dialog.ShowDialog(this)==DialogResult.OK)try{File.WriteAllText(dialog.FileName,File.Exists(journal)?File.ReadAllText(journal):"# No field records yet");status.Text="Exported."; }catch(Exception e) when(e is IOException or UnauthorizedAccessException){status.Text="Unable to export.";}}
    void Clear(){if(MessageBox.Show(this,"Delete all local records? Export a copy first.","Confirm deletion",MessageBoxButtons.YesNo,MessageBoxIcon.Warning)!=DialogResult.Yes)return;try{File.Delete(journal);LoadRecords();status.Text="Local records cleared.";}catch(Exception e) when(e is IOException or UnauthorizedAccessException){status.Text="Unable to delete records.";}}
    void OpenWorkspace(){try{Process.Start(new ProcessStartInfo(Workspace){UseShellExecute=true});}catch(System.ComponentModel.Win32Exception){status.Text="Install or configure a browser first.";}}
}
