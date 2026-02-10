; FlowCanvas 后端服务安装脚本 - 调试版本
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
OutputBaseFilename=FlowCanvas-Backend-Setup-Debug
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
; 包含所有文件和目录
Source: "D:\githup\Penguin-Magic\backend-cloud\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Dirs]
Name: "{app}\uploads"; Permissions: everyone-full
Name: "{app}\logs"; Permissions: everyone-full

[Icons]
Name: "{autoprograms}\{#MyAppName}"; Filename: "{app}\start-server.bat"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\start-server.bat"; Tasks: desktopicon
Name: "{autoprograms}\{#MyAppName} 管理后台"; Filename: "http://localhost:3000/admin"

[Run]
; 调试：只执行最基本的操作，不运行任何脚本
Filename: "{cmd}"; Parameters: "/c echo Installation complete > ""{app}\install.log"""; Description: "Create log file"; Flags: runhidden

[Code]
var
  LogFile: String;

procedure LogStep(StepName: String);
begin
  LogFile := ExpandConstant('{app}\install-debug.log');
  SaveStringToFile(LogFile, StepName + #13#10, True);
end;

procedure CurStepChanged(CurStep: TSetupStep);
begin
  if CurStep = ssInstall then
  begin
    LogStep('Step 1: Starting file installation...');
  end
  else if CurStep = ssPostInstall then
  begin
    LogStep('Step 2: File installation complete');
    LogStep('Step 3: Post-installation started');
    
    // 保存管理员密码到配置文件
    SaveStringToFile(ExpandConstant('{app}\admin-config.txt'), 'admin123', False);
    LogStep('Step 4: Admin password saved');
    
    LogStep('Step 5: Installation complete - No scripts executed');
  end;
end;

function InitializeSetup(): Boolean;
begin
  Result := True;
end;
