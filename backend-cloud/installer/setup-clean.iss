; FlowCanvas Backend Service Setup Script
; Clean version with proper encoding

#define MyAppName "FlowCanvas Backend"
#define MyAppVersion "1.0.0"
#define MyAppPublisher "FlowCanvas Team"

[Setup]
AppId={{B8E5A1C2-3D4F-4A5B-9C8D-7E6F5A4B3C2D}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
DefaultDirName=C:\FlowCanvas\Backend
DisableProgramGroupPage=yes
OutputDir=..\..\release-new
OutputBaseFilename=FlowCanvas-Backend-Setup-v2
SetupIconFile=..\..\resources\icon.ico
Compression=lzma2/ultra64
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=admin

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "installservice"; Description: "Install as Windows Service"; GroupDescription: "Service Options:"
Name: "createfirewall"; Description: "Configure Windows Firewall"; GroupDescription: "Firewall Options:"
Name: "desktopicon"; Description: "Create Desktop Shortcut"; GroupDescription: "Additional Options:"

[Files]
Source: "D:\githup\Penguin-Magic\backend-cloud\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Dirs]
Name: "{app}\uploads"; Permissions: everyone-full
Name: "{app}\logs"; Permissions: everyone-full

[Icons]
Name: "{autoprograms}\{#MyAppName}"; Filename: "{app}\start-server.bat"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\start-server.bat"; Tasks: desktopicon
Name: "{autoprograms}\{#MyAppName} Admin"; Filename: "http://localhost:3000/admin"

[Run]
Filename: "{cmd}"; Parameters: "/c ""{app}\create-admin.bat --silent"""; Description: "Create admin account"; Flags: runhidden waituntilterminated
Filename: "{app}\install-service.bat"; Parameters: "--silent"; Description: "Install Windows Service"; Flags: runhidden waituntilterminated; Tasks: installservice
Filename: "{cmd}"; Parameters: "/c ""{app}\config-firewall.bat"""; Description: "Configure firewall"; Flags: runhidden; Tasks: createfirewall
Filename: "{app}\start-server.bat"; Description: "Start service now"; Flags: nowait postinstall skipifsilent

[UninstallRun]
Filename: "{app}\uninstall-service.bat"; Flags: runhidden

[Code]
procedure CurStepChanged(CurStep: TSetupStep);
var
  AdminPassword: String;
  ConfigFile: String;
begin
  if CurStep = ssPostInstall then
  begin
    AdminPassword := 'admin123';
    ConfigFile := ExpandConstant('{app}\admin-config.txt');
    SaveStringToFile(ConfigFile, AdminPassword, False);
  end;
end;

function InitializeSetup(): Boolean;
begin
  Result := True;
end;
