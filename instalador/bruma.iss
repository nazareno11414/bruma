; Instalador de Bruma (Inno Setup 6.3 o posterior).
; Uso: ISCC /DAppVersion=3.0.2 instalador\bruma.iss   (después de ejecutar compilar.ps1)
; Este archivo debe guardarse en UTF-8 con BOM para que los acentos se vean bien.

#ifndef AppVersion
  #define AppVersion "3.0.2"
#endif

[Setup]
AppId={{E1812114-D7F2-43A1-AF36-CD1FF9E43418}
AppName=Bruma
AppVersion={#AppVersion}
AppPublisher=nazareno11414
AppPublisherURL=https://github.com/nazareno11414/bruma
AppSupportURL=https://github.com/nazareno11414/bruma/issues
AppUpdatesURL=https://github.com/nazareno11414/bruma/releases
VersionInfoVersion={#AppVersion}
VersionInfoProductName=Bruma
VersionInfoProductVersion={#AppVersion}
VersionInfoProductTextVersion={#AppVersion}
VersionInfoCompany=nazareno11414
VersionInfoDescription=Instalador de Bruma
VersionInfoCopyright=MIT License
DefaultDirName={localappdata}\Programs\Bruma
DisableDirPage=yes
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
; Bruma.exe no tiene ventana y Restart Manager no logra cerrarla; se pide cerrarla desde [Code].
CloseApplications=no
SetupIconFile=..\src\bruma.ico
UninstallDisplayIcon={app}\Bruma.exe
UninstallDisplayName=Bruma
OutputDir=..\dist
OutputBaseFilename=Bruma-Setup-{#AppVersion}
Compression=lzma2
SolidCompression=yes
WizardStyle=modern

[Languages]
Name: "es"; MessagesFile: "compiler:Languages\Spanish.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

[Files]
Source: "..\dist\Bruma\*"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\LICENSE"; DestDir: "{app}"; DestName: "LICENCIA-Bruma.txt"; Flags: ignoreversion

[Icons]
Name: "{autoprograms}\Bruma"; Filename: "{app}\Bruma.exe"
Name: "{autodesktop}\Bruma"; Filename: "{app}\Bruma.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\Bruma.exe"; Description: "{cm:LaunchProgram,Bruma}"; Flags: nowait postinstall skipifsilent

[Code]
const
  WebView2Key = 'Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}';
  WebView2Url = 'https://go.microsoft.com/fwlink/p/?LinkId=2124703';
  WebView2Page = 'https://developer.microsoft.com/es-es/microsoft-edge/webview2/';

function HasVersion(Root: Integer; Key: String): Boolean;
var
  V: String;
begin
  Result := RegQueryStringValue(Root, Key, 'pv', V) and (V <> '') and (V <> '0.0.0.0');
end;

function WebView2Installed: Boolean;
begin
  Result := HasVersion(HKLM32, 'SOFTWARE\' + WebView2Key)
    or HasVersion(HKLM64, 'SOFTWARE\' + WebView2Key)
    or HasVersion(HKCU, 'Software\' + WebView2Key);
end;

procedure InstallWebView2;
var
  Code: Integer;
begin
  WizardForm.StatusLabel.Caption := 'Instalando Microsoft WebView2...';
  try
    DownloadTemporaryFile(WebView2Url, 'MicrosoftEdgeWebview2Setup.exe', '', nil);
    if not Exec(ExpandConstant('{tmp}\MicrosoftEdgeWebview2Setup.exe'), '/silent /install', '', SW_HIDE, ewWaitUntilTerminated, Code) or (Code <> 0) then
      RaiseException('El instalador de WebView2 terminó con un error.');
  except
    MsgBox('Bruma quedó instalada, pero no se pudo instalar Microsoft WebView2, que hace falta para abrirla.' + #13#10#13#10 +
      'Podés bajarlo desde:' + #13#10 + WebView2Page, mbInformation, MB_OK);
  end;
end;

procedure CurStepChanged(CurStep: TSetupStep);
begin
  if (CurStep = ssPostInstall) and not WebView2Installed then
    InstallWebView2;
end;

function Locked(Name: String): Boolean;
var
  S: TFileStream;
begin
  Result := False;
  if not FileExists(ExpandConstant('{app}\') + Name) then
    exit;
  try
    S := TFileStream.Create(ExpandConstant('{app}\') + Name, fmOpenReadWrite or fmShareExclusive);
    S.Free;
  except
    Result := True;
  end;
end;

{ Un ejecutable en uso no se puede abrir para escritura: sirve para saber si Bruma está abierta. }
function AppInUse: Boolean;
var
  I: Integer;
begin
  { Al cerrar la ventana, el servidor tarda un instante en terminar. }
  for I := 1 to 10 do
  begin
    Result := Locked('Bruma.exe') or Locked('Ventana.exe');
    if not Result then
      exit;
    Sleep(300);
  end;
end;

function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  Result := '';
  while AppInUse do
  begin
    if WizardSilent then
    begin
      Result := 'Bruma está abierta. Cerrala y volvé a ejecutar el instalador.';
      exit;
    end;
    if MsgBox('Bruma está abierta. Cerrala y tocá Aceptar para seguir con la instalación.', mbError, MB_OKCANCEL) = IDCANCEL then
    begin
      Result := 'La instalación se canceló porque Bruma está abierta.';
      exit;
    end;
  end;
end;

function InitializeUninstall: Boolean;
begin
  Result := True;
  while AppInUse do
  begin
    if UninstallSilent then
    begin
      Result := False;
      exit;
    end;
    if MsgBox('Bruma está abierta. Cerrala y tocá Aceptar para seguir con la desinstalación.', mbError, MB_OKCANCEL) = IDCANCEL then
    begin
      Result := False;
      exit;
    end;
  end;
end;

procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
var
  Data: String;
begin
  if CurUninstallStep = usUninstall then
    RegDeleteValue(HKCU, 'Software\Microsoft\Windows\CurrentVersion\Run', 'Bruma');
  Data := ExpandConstant('{localappdata}\Bruma');
  if (CurUninstallStep = usPostUninstall) and not UninstallSilent and DirExists(Data) then
    if MsgBox('¿Borrar también tus favoritos, listas e historial?', mbConfirmation, MB_YESNO or MB_DEFBUTTON2) = IDYES then
      DelTree(Data, True, True, True);
end;
