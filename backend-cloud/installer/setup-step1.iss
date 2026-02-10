; FlowCanvas 后端服务安装脚本 - 步骤1测试版
; 只执行创建管理员账号

#define MyAppName "FlowCanvas 后端服务"
#define MyAppVersion "1.0.0"
#define MyAppPublisher "FlowCanvas Team"
#define MyAppURL "https://flowcanvas.cn"

[Setup]
AppId={{B8E5A1C2-3D4F-4A5B-9C8D-7E6F5A4B3C2D}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
AppSupportURL={#MyAppURL}
AppUpdatesURL={#MyAppURL}
DefaultDirName=C:\FlowCanvas\Backend
DisableProgramGroupPage=yes
LicenseFile=..\..\LICENSE.txt
OutputDir=..\..\release-new
OutputBaseFilename=FlowCanvas-Backend-Setup-Step1
SetupIconFile=..\..\resources\icon.ico
Compression=lzma2/ultra64
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=admin
RestartApplications=no
CloseApplications=no

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "Create Desktop Shortcut"; GroupDescription: "Shortcuts"

[Files]
Source: "D:\githup\Penguin-Magic\backend-cloud\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Dirs]
Name: "{app}\uploads"; Permissions: everyone-full
Name: "{app}\logs"; Permissions: everyone-full

[Icons]
Name: "{autoprograms}\{#MyAppName}"; Filename: "{app}\start-server.bat"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\start-server.bat"; Tasks: desktopicon
Name: "{autoprograms}\{#MyAppName} 管理后台"; Filename: "http://localhost:3000/admin"

[Run]
; 步骤1：只测试创建管理员账号
Filename: "{cmd}"; Parameters: "/c ""{app}\create-admin.bat --silent"""; Description: "创建管理员账号"; Flags: runhidden waituntilterminated

[Code]
procedure CurStepChanged(CurStep: TSetupStep);
var
  AdminPassword: String;
  ConfigFile: String;
begin
  if CurStep = ssPostInstall then
  begin
    // 保存管理员密码到配置文件
    AdminPassword := 'admin123';
    ConfigFile := ExpandConstant('{app}\admin-config.txt');
    SaveStringToFile(ConfigFile, AdminPassword, False);
  end;
end;

function InitializeSetup(): Boolean;
begin
  Result := True;
end;
