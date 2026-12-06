; Stalker TV for Windows - installer (Inno Setup 6). Built by .github/workflows/build-pc.yml:
;   ISCC /DAppVer=3.8.0-pc /DSrc=<folder with StalkerTV.exe, vlc\, ffmpeg\> /O<out> pc-ci\installer.iss
; Per-user install (no admin rights). Your accounts and settings are never touched by setup or uninstall:
; they live in the "profile" folder next to the program (app window) or in your browser (browser mode).
#ifndef AppVer
  #define AppVer "0.0"
#endif
#ifndef Src
  #define Src "..\out\StalkerTV-PC"
#endif

[Setup]
AppId=StalkerTV-PC-Abdozakaria222
AppName=Stalker TV
AppVersion={#AppVer}
AppPublisher=Abdozakaria222
AppPublisherURL=https://github.com/Abdozakaria222/stalkeriptv
DefaultDirName={localappdata}\Programs\StalkerTV
DefaultGroupName=Stalker TV
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
OutputBaseFilename=StalkerTV-PC-Setup
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
UninstallDisplayIcon={app}\StalkerTV.exe
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
CloseApplications=yes

[Languages]
Name: "en"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
Source: "{#Src}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autoprograms}\Stalker TV"; Filename: "{app}\StalkerTV.exe"
Name: "{autodesktop}\Stalker TV"; Filename: "{app}\StalkerTV.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\StalkerTV.exe"; Description: "{cm:LaunchProgram,Stalker TV}"; Flags: nowait postinstall skipifsilent
