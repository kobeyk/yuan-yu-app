Unicode true
RequestExecutionLevel user
ManifestDPIAware true
SetCompressor zlib
AllowSkipFiles off
!include "MUI2.nsh"
!include "x64.nsh"

!define DEST "$LOCALAPPDATA\Programs\Yuanyu"
!define ARP "Software\Microsoft\Windows\CurrentVersion\Uninstall\com.kobeyk.yuanyu"
Name "${APP}"
OutFile "..\dist\release\Yuanyu-${VERSION}-Windows-x64-Setup.exe"
VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=2052 "ProductName" "${APP}"
VIAddVersionKey /LANG=2052 "ProductVersion" "${VERSION}"
VIAddVersionKey /LANG=2052 "FileDescription" "${APP} 安装程序"
VIAddVersionKey /LANG=2052 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=2052 "LegalCopyright" "© kobeyk"

!define MUI_ICON "..\assets\icon.ico"
!define MUI_UNICON "..\assets\icon.ico"
!define MUI_WELCOMEPAGE_TITLE "安装${APP} ${VERSION}"
!define MUI_WELCOMEPAGE_TEXT "安装后，你可以离线阅读 24 篇经典诗文，逐句对照拼音、译意和插画。$\r$\n$\r$\n应用仅为当前用户安装，会在桌面和开始菜单创建快捷方式。$\r$\n$\r$\n如果${APP}正在运行，请先退出。"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\${APP}.exe"
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "SimpChinese"

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_OK|MB_ICONSTOP "请在 64 位 Windows 上安装${APP}。" /SD IDOK
    Abort
  ${EndIf}
  StrCpy $INSTDIR "${DEST}"
FunctionEnd

Section
  SetOutPath "$INSTDIR"
  File /r /x .DS_Store "..\dist\${APP}-win32-x64\*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\${APP}.lnk" "$INSTDIR\${APP}.exe"
  CreateShortcut "$SMPROGRAMS\${APP}.lnk" "$INSTDIR\${APP}.exe"
  WriteRegStr HKCU "${ARP}" "DisplayName" "${APP}"
  WriteRegStr HKCU "${ARP}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${ARP}" "Publisher" "kobeyk"
  WriteRegStr HKCU "${ARP}" "DisplayIcon" "$INSTDIR\${APP}.exe"
  WriteRegStr HKCU "${ARP}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${ARP}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${ARP}" "EstimatedSize" ${SIZE_KB}
  WriteRegDWORD HKCU "${ARP}" "NoModify" 1
  WriteRegDWORD HKCU "${ARP}" "NoRepair" 1
SectionEnd

Function un.onInit
  StrCpy $INSTDIR "${DEST}"
FunctionEnd

Section "Uninstall"
  ClearErrors
  Delete "$INSTDIR\${APP}.exe"
  ${If} ${Errors}
    MessageBox MB_OK|MB_ICONSTOP "无法移除程序文件。请退出${APP}后再试。" /SD IDOK
    Abort
  ${EndIf}
  !include /CHARSET=UTF8 "${MANIFEST}"
  Delete "$DESKTOP\${APP}.lnk"
  Delete "$SMPROGRAMS\${APP}.lnk"
  DeleteRegKey HKCU "${ARP}"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
