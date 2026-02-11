; FlowCanvas 后端服务安装脚本
; 使用 Inno Setup 编译
; 下载地址: https://jrsoftware.org/isdl.php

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
OutputBaseFilename=FlowCanvas-Backend-Setup-v2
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
Name: "installservice"; Description: "Install as Windows Service (recommended, auto-start)"; GroupDescription: "Service Configuration"
Name: "createfirewall"; Description: "Configure Windows Firewall (open port 3000)"; GroupDescription: "Firewall Configuration"
Name: "desktopicon"; Description: "Create Desktop Shortcut"; GroupDescription: "Shortcuts"

[Files]
; 包含所有文件和目录 - 使用 ** 通配符递归所有子目录
Source: "D:\githup\Penguin-Magic\backend-cloud\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Dirs]
Name: "{app}\uploads"; Permissions: everyone-full
Name: "{app}\logs"; Permissions: everyone-full

[Icons]
Name: "{autoprograms}\{#MyAppName}"; Filename: "{app}\start-server.bat"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\start-server.bat"; Tasks: desktopicon
Name: "{autoprograms}\{#MyAppName} 管理后台"; Filename: "http://localhost:3000/admin"

[Run]
; 注意: 所有依赖已包含在安装程序中，无需运行 npm install
; 注意: 数据库文�?dev.db)已包含在安装包中，无需初始�?
; 创建管理员账号（如果尚未创建�?
Filename: "{cmd}"; Parameters: "/c ""{app}\create-admin.bat --silent"""; Description: "创建管理员账�?; Flags: runhidden waituntilterminated
; 安装 Windows 服务（静默模式）
Filename: "{app}\install-service.bat"; Parameters: "--silent"; Description: "安装 Windows 服务"; Flags: runhidden waituntilterminated; Tasks: installservice
; 配置防火�?
Filename: "{cmd}"; Parameters: "/c ""{app}\config-firewall.bat"""; Description: "配置防火�?; Flags: runhidden; Tasks: createfirewall
; 启动服务
Filename: "{app}\start-server.bat"; Description: "立即启动服务"; Flags: nowait postinstall skipifsilent

[UninstallRun]
; 卸载时停止并删除服务
Filename: "{app}\uninstall-service.bat"; Flags: runhidden

[Code]
var
  AdminPasswordPage: TInputQueryWizardPage;

procedure InitializeWizard;
begin
  // 创建管理员密码设置页�?
  AdminPasswordPage := CreateInputQueryPage(wpSelectTasks,
    '管理员账号设�?, 
    '请设置管理员账号的初始密�?,
    '管理员账�? admin');
  
  AdminPasswordPage.Add('密码:', True);
  AdminPasswordPage.Add('确认密码:', True);
  AdminPasswordPage.Values[0] := 'admin123';
  AdminPasswordPage.Values[1] := 'admin123';
end;

function NextButtonClick(CurPageID: Integer): Boolean;
begin
  Result := True;
  
  if CurPageID = AdminPasswordPage.ID then
  begin
    if AdminPasswordPage.Values[0] = '' then
    begin
      MsgBox('密码不能为空�?, mbError, MB_OK);
      Result := False;
    end
    else if AdminPasswordPage.Values[0] <> AdminPasswordPage.Values[1] then
    begin
      MsgBox('两次输入的密码不一致！', mbError, MB_OK);
      Result := False;
    end;
  end;
end;

procedure CurStepChanged(CurStep: TSetupStep);
var
  AdminPassword: String;
  ConfigFile: String;
begin
  if CurStep = ssPostInstall then
  begin
    // 保存管理员密码到配置文件
    AdminPassword := AdminPasswordPage.Values[0];
    ConfigFile := ExpandConstant('{app}\admin-config.txt');
    SaveStringToFile(ConfigFile, AdminPassword, False);
  end;
end;

function InitializeSetup(): Boolean;
begin
  Result := True;
end;

