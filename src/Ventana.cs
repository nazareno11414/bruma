using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Windows.Forms;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;
using System.Runtime.InteropServices;
using Microsoft.Win32;
class Bruma:Form {
 [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
 [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h,int n);
 [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
 [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr h,int a,ref int v,int n);
 [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
 WebView2 w=new WebView2();
 string origin="http://localhost:38549/";
 bool test,mini,tall=true;
 Rectangle before;
 FormWindowState previous;
 // Con video, el área útil deja 356x200 para el reproductor de YouTube; sin video es una tira.
 void SizeMini(){
  float s;using(var g=CreateGraphics())s=g.DpiX/96f;
  ClientSize=new Size((int)Math.Ceiling(376*s),(int)Math.Ceiling((tall?272:96)*s));
 }
 void ToggleMini(){
  mini=!mini;
  if(mini){
   previous=WindowState;
   before=previous==FormWindowState.Normal?Bounds:RestoreBounds;
   var area=Screen.FromControl(this).WorkingArea;
   WindowState=FormWindowState.Normal;MinimumSize=new Size(200,100);SizeMini();
   Location=new Point(test?-4000:area.Right-Width-12,area.Bottom-Height-12);
  }else{
   MinimumSize=new Size(875,620);Bounds=before;WindowState=previous;
  }
  TopMost=mini;
  w.CoreWebView2.PostWebMessageAsString(mini?"mini":"full");
 }
 // Arranque con Windows: un valor en la clave Run del usuario, sin permisos de administrador.
 const string RunKey=@"Software\Microsoft\Windows\CurrentVersion\Run";
 string Launcher(){return "\""+Path.Combine(Application.StartupPath,"Bruma.exe")+"\"";}
 bool Autostart(){
  try{using(var k=Registry.CurrentUser.OpenSubKey(RunKey)){return k!=null&&String.Equals(k.GetValue("Bruma") as string,Launcher(),StringComparison.OrdinalIgnoreCase);}}
  catch(Exception){return false;}
 }
 void SetAutostart(bool on){
  if(test)return;
  try{using(var k=Registry.CurrentUser.CreateSubKey(RunKey)){if(on)k.SetValue("Bruma",Launcher());else k.DeleteValue("Bruma",false);}}
  catch(Exception){}
 }
 void Message(string m){
  if(m=="\"mini\""){ToggleMini();return;}
  if(m=="\"mini:tall\""||m=="\"mini:short\""){
   bool want=m=="\"mini:tall\"";
   if(want!=tall){tall=want;if(mini){int r=Right,b=Bottom;SizeMini();Location=new Point(r-Width,b-Height);}}
   return;
  }
  if(m=="\"autostart:on\"")SetAutostart(true);
  else if(m=="\"autostart:off\"")SetAutostart(false);
  else if(m!="\"autostart?\"")return;
  w.CoreWebView2.PostWebMessageAsString("autostart:"+(Autostart()?"1":"0"));
 }
 [STAThread] static void Main(string[] args){
  if(Array.IndexOf(args,"--activate")>=0){
   // El puerto está en uso: o Bruma ya está abierta, o lo ocupa otro programa.
   for(int attempt=0;attempt<20;attempt++){
    foreach(var p in Process.GetProcessesByName("Ventana")){
     try{
      if(p.MainWindowTitle!="Bruma")continue;
      if(!String.Equals(p.MainModule.FileName,Application.ExecutablePath,StringComparison.OrdinalIgnoreCase)){MessageBox.Show("Cerrá la versión anterior de Bruma y volvé a abrir Bruma desde el escritorio. Se conservarán tus listas.","Bruma");return;}
      var h=p.MainWindowHandle;if(IsIconic(h))ShowWindow(h,9);SetForegroundWindow(h);return;
     }catch(Exception){}
    }
    // Si hay un servidor de Bruma en marcha, su ventana puede no haber aparecido todavía.
    if(Process.GetProcessesByName("Bruma").Length==0)break;
    System.Threading.Thread.Sleep(300);
   }
   MessageBox.Show("Bruma no pudo iniciarse porque otro programa usa el puerto 38549. Cerrá ese programa y volvé a abrir Bruma.","Bruma");
   return;
  }
  SetProcessDPIAware();Application.EnableVisualStyles();
  Application.Run(new Bruma(Array.IndexOf(args,"--probe")>=0));
 }
 Bruma(bool probe){
  test=probe;if(test)origin="http://localhost:38551/";Text="Bruma";Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
  BackColor=w.DefaultBackgroundColor=Color.FromArgb(16,16,20);
  MinimumSize=new Size(875,620);Size=new Size(1400,900);StartPosition=FormStartPosition.CenterScreen;
  if(test){StartPosition=FormStartPosition.Manual;Location=new Point(-4000,0);ShowInTaskbar=false;}
  else if(Screen.PrimaryScreen.WorkingArea.Width<1450||Screen.PrimaryScreen.WorkingArea.Height<940)WindowState=FormWindowState.Maximized;
  w.Dock=DockStyle.Fill;Controls.Add(w);
  Shown+=async delegate{
   try{
    int yes=1;DwmSetWindowAttribute(Handle,20,ref yes,4);
    var dir=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Bruma",test?"Pruebas":"Perfil");
    var env=await CoreWebView2Environment.CreateAsync(null,dir);
    await w.EnsureCoreWebView2Async(env);
    var core=w.CoreWebView2;
    core.Settings.IsStatusBarEnabled=false;
    core.WebMessageReceived+=(o,e)=>{if(e.Source==origin)Message(e.WebMessageAsJson);};
    core.NavigationStarting+=(o,e)=>{if(!e.Uri.StartsWith(origin))e.Cancel=true;};
    core.NewWindowRequested+=(o,e)=>{e.Handled=true;if(e.Uri.StartsWith("https://"))Process.Start(e.Uri);};
    if(test){core.IsMuted=true;core.NavigationCompleted+=async(o,e)=>{
      await System.Threading.Tasks.Task.Delay(900);
      string initial=await core.ExecuteScriptAsync("[performance.getEntriesByName('homeReady')[0]?.startTime,document.querySelectorAll('.genre').length,document.querySelectorAll('#trends .card').length]");
      initial+=await core.ExecuteScriptAsync("performance.getEntriesByType('paint').map(x=>x.startTime)");
      using(var photo=File.Create(Path.Combine(dir,"inicio.png"))) await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,photo);
      await core.ExecuteScriptAsync("document.querySelector('#trends .card').click()");
      await System.Threading.Tasks.Task.Delay(6500);
      string result=initial+await core.ExecuteScriptAsync("[ready,player?.getPlayerState?.(),player?.getCurrentTime?.(),document.querySelector('#msg').textContent]");
      await core.ExecuteScriptAsync("document.querySelector('#ranking .hit').click()");
      await System.Threading.Tasks.Task.Delay(7200);
      result+=await core.ExecuteScriptAsync("[current.title,ready,player?.getPlayerState?.(),player?.getCurrentTime?.(),document.querySelector('#msg').textContent]");
      await core.ExecuteScriptAsync("start(radios[0]);document.getElementById('mini').click()");
      await System.Threading.Tasks.Task.Delay(450);
      result+=await core.ExecuteScriptAsync("document.body.classList.contains('mini')");
      await core.ExecuteScriptAsync("document.getElementById('mini').click()");
      await System.Threading.Tasks.Task.Delay(5200);
      result+=await core.ExecuteScriptAsync("[audio.currentTime,audio.paused,document.querySelector('#msg').textContent]");
      // El perfil pregunta a la ventana por el arranque con Windows: la opción debe aparecer sin cambiar de modo.
      await core.ExecuteScriptAsync("editProfile()");
      await System.Threading.Tasks.Task.Delay(400);
      result+=await core.ExecuteScriptAsync("[!document.querySelector('#profileBox .boot').hidden,document.body.classList.contains('mini')]");
      File.WriteAllText(Path.Combine(dir,"test.txt"),result);Close();
    };}
    w.Source=new Uri(origin);
   }catch(WebView2RuntimeNotFoundException){
    if(!test&&MessageBox.Show("Bruma necesita Microsoft WebView2, que no está instalado en esta PC. ¿Abrir la página de descarga?","Bruma",MessageBoxButtons.YesNo)==DialogResult.Yes)Process.Start("https://developer.microsoft.com/es-es/microsoft-edge/webview2/");
    Close();
   }catch(Exception ex){if(!test)MessageBox.Show(ex.Message,"Bruma");Close();}
  };
 }
}
