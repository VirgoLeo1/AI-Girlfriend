; AI Girlfriend 一键安装脚本
; 使用 Inno Setup 编译：https://jrsoftware.org/isinfo.php

[Setup]
AppName=AI Girlfriend
AppVersion=1.0.3
AppPublisher=AI Girlfriend Team
AppId={{A1G2F3R4-I4E4-N4L4-D4T4-0123456789AB}
DefaultDirName={autopf}\AI Girlfriend
DefaultGroupName=AI Girlfriend
OutputDir=output
OutputBaseFilename=AI-Girlfriend-Setup-v1.0.3
Compression=lzma2/ultra64
SolidCompression=yes
WizardStyle=modern
SetupIconFile=..\src-tauri\icons\icon.ico
UninstallDisplayIcon={app}\AI-Girlfriend.exe
PrivilegesRequired=lowest
CreateAppDir=yes
DisableProgramGroupPage=yes
LicenseFile=LICENSE.txt

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

[Files]
; 主程序文件（从 Tauri release 构建产物复制）
Source: "dist\*"; DestDir: "{app}"; Flags: recursesubdirs createallsubdirs

[Icons]
Name: "{group}\AI Girlfriend"; Filename: "{app}\AI-Girlfriend.exe"
Name: "{group}\{cm:UninstallProgram,AI Girlfriend}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\AI Girlfriend"; Filename: "{app}\AI-Girlfriend.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\AI-Girlfriend.exe"; Description: "{cm:LaunchProgram,AI Girlfriend}"; Flags: nowait postinstall skipifsilent

[Code]
// 检查是否已安装 WebView2
function IsWebView2Installed: Boolean;
var
  version: string;
begin
  Result := RegQueryStringValue(HKEY_LOCAL_MACHINE,
    'SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}',
    'pv', version) or RegQueryStringValue(HKEY_LOCAL_MACHINE,
    'SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}',
    'pv', version);
end;

// 安装前检查
function PrepareToInstall(var NeedsRestart: Boolean): String;
begin
  if not IsWebView2Installed then
  begin
    Result := '需要先安装 Microsoft WebView2 运行时。' + #13#10 +
              '请访问 https://go.microsoft.com/fwlink/p/?LinkId=2124703 下载安装后重试。';
  end
  else
    Result := '';
end;
