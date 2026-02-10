; FlowCanvas 后端服务安装脚本 - 步骤3测试版（完整版）
; 执行所有脚本：创建管理员 + 安装服务 + 配置防火墙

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
OutputBaseFilename=FlowCanvas-Backend-Setup-Step3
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
Name: "installservice"; Description: "Install as Windows Service"; GroupDescription: "Service Configuration"
Name: "createfirewall"; Description: "Configure Windows Firewall"; GroupDescription: "Firewall Configuration"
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
; 步骤1：创建管理员账号
Filename: "{cmd}"; Parameters: "/c ""{app}\create-admin.bat --silent"""; Description: "创建管理员账号"; Flags: runhidden waituntilterminated
; 步骤2：安装Windows服务
Filename: "{app}\install-service.bat"; Parameters: "--silent"; Description: "安装 Windows 服务"; Flags: runhidden waituntilterminated; Tasks: installservice
; 步骤3：配置防火墙
Filename: "{cmd}"; Parameters: "/c ""{app}\config-firewall.bat"""; Description: "配置防火墙"; Flags: runhidden; Tasks: createfirewall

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
