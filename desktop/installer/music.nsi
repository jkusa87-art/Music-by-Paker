; Instalator „Music by Paker” – NSIS 3, kodowanie UTF-8 z BOM
; Plik generowany: tools/gen-nsi.py z tools/music.nsi.in
Unicode true
ManifestDPIAware true
!define APPNAME "All Your Music by Paker"
!define EXE "Music by Paker.exe"
!ifndef VERSION
  !define VERSION "0.1.0"
!endif
!ifndef SRCDIR
  !define SRCDIR "..\dist\win-unpacked"
!endif
!define UNINSTKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\PakerMusic"

OutFile "Music-Setup-${VERSION}.exe"
InstallDir "$PROGRAMFILES64\Music by Paker"
InstallDirRegKey HKLM "${UNINSTKEY}" "InstallLocation"
RequestExecutionLevel admin
SetCompressor /SOLID lzma
SetCompressorDictSize 64
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "${APPNAME}"
VIAddVersionKey "FileDescription" "Instalator ${APPNAME}"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "Copyright © 2026 PakerSoft (pakersoft.com) – licencja GPL v3"
VIAddVersionKey "CompanyName" "PakerSoft"

!include "MUI2.nsh"
!include "x64.nsh"
!include "FileFunc.nsh"
!include "LogicLib.nsh"
!include "nsDialogs.nsh"
!include "skroty.nsh"

!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_WELCOMEFINISHPAGE_BITMAP "welcome.bmp"
!define MUI_UNWELCOMEFINISHPAGE_BITMAP "welcome.bmp"
!define MUI_HEADERIMAGE
!define MUI_HEADERIMAGE_RIGHT
!define MUI_HEADERIMAGE_BITMAP "header.bmp"
!define MUI_ABORTWARNING
!define MUI_LANGDLL_REGISTRY_ROOT "HKLM"
!define MUI_LANGDLL_REGISTRY_KEY "Software\Paker\Music"
!define MUI_LANGDLL_REGISTRY_VALUENAME "InstallerLanguage"

!define MUI_WELCOMEPAGE_TITLE "$(T_WELCOME)"
!define MUI_WELCOMEPAGE_TEXT "$(T_WELCOME_TEXT)"
!define MUI_PAGE_CUSTOMFUNCTION_SHOW WelcomeAnimShow
!define MUI_PAGE_CUSTOMFUNCTION_LEAVE WelcomeAnimLeave
!insertmacro MUI_PAGE_WELCOME
Page custom LangPageShow LangPageLeave

; ───── animowany ekran powitalny (4 klatki, kolejność tam i z powrotem) ─────
Var AnimIdx
Var AnimImg
Function WelcomeAnimShow
  InitPluginsDir
  File "/oname=$PLUGINSDIR\wa1.bmp" "welcome-1.bmp"
  File "/oname=$PLUGINSDIR\wa2.bmp" "welcome-2.bmp"
  File "/oname=$PLUGINSDIR\wa3.bmp" "welcome-3.bmp"
  File "/oname=$PLUGINSDIR\wa4.bmp" "welcome-4.bmp"
  StrCpy $AnimIdx 0
  StrCpy $AnimImg ""
  ${NSD_CreateTimer} WelcomeAnimTick 250
FunctionEnd
Function WelcomeAnimTick
  Push $0
  IntOp $AnimIdx $AnimIdx + 1
  ${If} $AnimIdx >= 6
    StrCpy $AnimIdx 0
  ${EndIf}
  ${If} $AnimIdx > 3
    IntOp $0 7 - $AnimIdx
  ${Else}
    IntOp $0 $AnimIdx + 1
  ${EndIf}
  ${If} $AnimImg != ""
    ${NSD_FreeImage} $AnimImg
  ${EndIf}
  ${NSD_SetStretchedImage} $mui.WelcomePage.Image "$PLUGINSDIR\wa$0.bmp" $AnimImg
  Pop $0
FunctionEnd
Function WelcomeAnimLeave
  ${NSD_KillTimer} WelcomeAnimTick
FunctionEnd

!insertmacro MUI_PAGE_LICENSE "license.txt"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES

!define MUI_FINISHPAGE_TITLE "$(T_FINISH)"
!define MUI_FINISHPAGE_TEXT "$(T_FINISH_TEXT)"
!define MUI_FINISHPAGE_RUN ""
!define MUI_FINISHPAGE_RUN_TEXT "$(T_RUN)"
!define MUI_FINISHPAGE_RUN_FUNCTION RunAsUser
!define MUI_PAGE_CUSTOMFUNCTION_SHOW FinishImgShow
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!define LP_FULL
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "Polish"
!insertmacro MUI_LANGUAGE "German"
!insertmacro MUI_LANGUAGE "French"
!insertmacro MUI_LANGUAGE "Spanish"
!insertmacro MUI_LANGUAGE "Italian"
!insertmacro MUI_LANGUAGE "PortugueseBR"
!insertmacro MUI_LANGUAGE "Dutch"
!insertmacro MUI_LANGUAGE "Czech"
!insertmacro MUI_LANGUAGE "Slovak"
!insertmacro MUI_LANGUAGE "Ukrainian"
!insertmacro MUI_LANGUAGE "Russian"
!insertmacro MUI_LANGUAGE "Turkish"
!insertmacro MUI_LANGUAGE "SimpChinese"
!include "langpage.nsh"
!insertmacro MUI_RESERVEFILE_LANGDLL

Name "$(APPTITLE)"
BrandingText "$(APPTITLE) ${VERSION}"
LangString T_WELCOME_TEXT ${LANG_ENGLISH} "Your music in one place.$\r$\n$\r$\nMusic services in their own windows and a player for your own files, with albums, artists and an equaliser.$\r$\n$\r$\nClick Next to continue."
LangString T_WELCOME_TEXT ${LANG_POLISH} "Twoja muzyka w jednym miejscu.$\r$\n$\r$\nSerwisy muzyczne w osobnych oknach oraz odtwarzacz własnych plików z albumami, wykonawcami i korektorem.$\r$\n$\r$\nKliknij Dalej, aby kontynuować."
LangString T_WELCOME_TEXT ${LANG_GERMAN} "Ihre Musik an einem Ort.$\r$\n$\r$\nMusikdienste in eigenen Fenstern und ein Player für eigene Dateien, mit Alben, Interpreten und Equalizer.$\r$\n$\r$\nKlicken Sie auf Weiter."
LangString T_WELCOME_TEXT ${LANG_FRENCH} "Votre musique au même endroit.$\r$\n$\r$\nLes services de musique dans leurs propres fenêtres et un lecteur pour vos fichiers, avec albums, artistes et égaliseur.$\r$\n$\r$\nCliquez sur Suivant pour continuer."
LangString T_WELCOME_TEXT ${LANG_SPANISH} "Tu música en un solo lugar.$\r$\n$\r$\nServicios de música en sus propias ventanas y un reproductor para tus archivos, con álbumes, artistas y ecualizador.$\r$\n$\r$\nHaz clic en Siguiente para continuar."
LangString T_WELCOME_TEXT ${LANG_ITALIAN} "La tua musica in un unico posto.$\r$\n$\r$\nServizi musicali in finestre separate e un lettore per i tuoi file, con album, artisti ed equalizzatore.$\r$\n$\r$\nFai clic su Avanti per continuare."
LangString T_WELCOME_TEXT ${LANG_PORTUGUESEBR} "A sua música num só lugar.$\r$\n$\r$\nServiços de música em janelas próprias e um leitor para os seus ficheiros, com álbuns, artistas e equalizador.$\r$\n$\r$\nClique em Seguinte para continuar."
LangString T_WELCOME_TEXT ${LANG_DUTCH} "Uw muziek op één plek.$\r$\n$\r$\nMuziekdiensten in eigen vensters en een speler voor uw eigen bestanden, met albums, artiesten en equalizer.$\r$\n$\r$\nKlik op Volgende om door te gaan."
LangString T_WELCOME_TEXT ${LANG_CZECH} "Vaše hudba na jednom místě.$\r$\n$\r$\nHudební služby ve vlastních oknech a přehrávač vašich souborů s alby, interprety a ekvalizérem.$\r$\n$\r$\nPokračujte kliknutím na Další."
LangString T_WELCOME_TEXT ${LANG_SLOVAK} "Vaša hudba na jednom mieste.$\r$\n$\r$\nHudobné služby vo vlastných oknách a prehrávač vašich súborov s albumami, interpretmi a ekvalizérom.$\r$\n$\r$\nPokračujte kliknutím na Ďalej."
LangString T_WELCOME_TEXT ${LANG_UKRAINIAN} "Ваша музика в одному місці.$\r$\n$\r$\nМузичні сервіси в окремих вікнах і програвач ваших файлів з альбомами, виконавцями та еквалайзером.$\r$\n$\r$\nНатисніть «Далі», щоб продовжити."
LangString T_WELCOME_TEXT ${LANG_RUSSIAN} "Ваша музыка в одном месте.$\r$\n$\r$\nМузыкальные сервисы в отдельных окнах и проигрыватель ваших файлов с альбомами, исполнителями и эквалайзером.$\r$\n$\r$\nНажмите «Далее», чтобы продолжить."
LangString T_WELCOME_TEXT ${LANG_TURKISH} "Müziğiniz tek bir yerde.$\r$\n$\r$\nKendi pencerelerinde müzik servisleri ve dosyalarınız için albüm, sanatçı ve ekolayzır destekli oynatıcı.$\r$\n$\r$\nDevam etmek için İleri’ye tıklayın."
LangString T_WELCOME_TEXT ${LANG_SIMPCHINESE} "您的音乐，尽在一处。$\r$\n$\r$\n音乐服务在独立窗口中打开，并可播放您自己的文件，支持专辑、艺人和均衡器。$\r$\n$\r$\n单击“下一步”继续。"
LangString T_FINISH ${LANG_ENGLISH} "Done"
LangString T_FINISH ${LANG_POLISH} "Gotowe"
LangString T_FINISH ${LANG_GERMAN} "Fertig"
LangString T_FINISH ${LANG_FRENCH} "Terminé"
LangString T_FINISH ${LANG_SPANISH} "Listo"
LangString T_FINISH ${LANG_ITALIAN} "Fatto"
LangString T_FINISH ${LANG_PORTUGUESEBR} "Pronto"
LangString T_FINISH ${LANG_DUTCH} "Klaar"
LangString T_FINISH ${LANG_CZECH} "Hotovo"
LangString T_FINISH ${LANG_SLOVAK} "Hotovo"
LangString T_FINISH ${LANG_UKRAINIAN} "Готово"
LangString T_FINISH ${LANG_RUSSIAN} "Готово"
LangString T_FINISH ${LANG_TURKISH} "Tamam"
LangString T_FINISH ${LANG_SIMPCHINESE} "完成"
LangString T_FINISH_TEXT ${LANG_ENGLISH} "All Your Music by Paker is installed."
LangString T_FINISH_TEXT ${LANG_POLISH} "Cała Twoja Muzyka by Paker – instalacja zakończona."
LangString T_FINISH_TEXT ${LANG_GERMAN} "Ihre ganze Musik by Paker ist installiert."
LangString T_FINISH_TEXT ${LANG_FRENCH} "Toute votre musique by Paker est installé."
LangString T_FINISH_TEXT ${LANG_SPANISH} "Toda tu música by Paker está instalado."
LangString T_FINISH_TEXT ${LANG_ITALIAN} "Tutta la tua musica by Paker è installato."
LangString T_FINISH_TEXT ${LANG_PORTUGUESEBR} "Toda a sua música by Paker está instalado."
LangString T_FINISH_TEXT ${LANG_DUTCH} "Al uw muziek by Paker is geïnstalleerd."
LangString T_FINISH_TEXT ${LANG_CZECH} "Všechna vaše hudba by Paker – instalace dokončena."
LangString T_FINISH_TEXT ${LANG_SLOVAK} "Všetka vaša hudba by Paker – inštalácia dokončená."
LangString T_FINISH_TEXT ${LANG_UKRAINIAN} "Уся ваша музика by Paker – встановлення завершено."
LangString T_FINISH_TEXT ${LANG_RUSSIAN} "Вся ваша музыка by Paker – установка завершена."
LangString T_FINISH_TEXT ${LANG_TURKISH} "Tüm Müziğiniz by Paker yüklendi."
LangString T_FINISH_TEXT ${LANG_SIMPCHINESE} "您的全部音乐 by Paker 已安装。"
LangString T_RUN ${LANG_ENGLISH} "Run All Your Music by Paker"
LangString T_RUN ${LANG_POLISH} "Uruchom Cała Twoja Muzyka by Paker"
LangString T_RUN ${LANG_GERMAN} "Starten: Ihre ganze Musik by Paker"
LangString T_RUN ${LANG_FRENCH} "Lancer Toute votre musique by Paker"
LangString T_RUN ${LANG_SPANISH} "Ejecutar Toda tu música by Paker"
LangString T_RUN ${LANG_ITALIAN} "Avvia Tutta la tua musica by Paker"
LangString T_RUN ${LANG_PORTUGUESEBR} "Executar Toda a sua música by Paker"
LangString T_RUN ${LANG_DUTCH} "Start Al uw muziek by Paker"
LangString T_RUN ${LANG_CZECH} "Spustit Všechna vaše hudba by Paker"
LangString T_RUN ${LANG_SLOVAK} "Spustiť Všetka vaša hudba by Paker"
LangString T_RUN ${LANG_UKRAINIAN} "Запустити Уся ваша музика by Paker"
LangString T_RUN ${LANG_RUSSIAN} "Запустить Вся ваша музыка by Paker"
LangString T_RUN ${LANG_TURKISH} "Çalıştır: Tüm Müziğiniz by Paker"
LangString T_RUN ${LANG_SIMPCHINESE} "运行 您的全部音乐 by Paker"
LangString M_X64 ${LANG_ENGLISH} "This program requires 64-bit Windows 10 or 11."
LangString M_X64 ${LANG_POLISH} "Ten program wymaga 64-bitowego Windows 10 lub 11."
LangString M_X64 ${LANG_GERMAN} "Dieses Programm benötigt Windows 10 oder 11 (64 Bit)."
LangString M_X64 ${LANG_FRENCH} "Ce programme nécessite Windows 10 ou 11 en 64 bits."
LangString M_X64 ${LANG_SPANISH} "Este programa requiere Windows 10 u 11 de 64 bits."
LangString M_X64 ${LANG_ITALIAN} "Questo programma richiede Windows 10 o 11 a 64 bit."
LangString M_X64 ${LANG_PORTUGUESEBR} "Este programa requer Windows 10 ou 11 de 64 bits."
LangString M_X64 ${LANG_DUTCH} "Dit programma vereist 64-bits Windows 10 of 11."
LangString M_X64 ${LANG_CZECH} "Tento program vyžaduje 64bitový Windows 10 nebo 11."
LangString M_X64 ${LANG_SLOVAK} "Tento program vyžaduje 64-bitový Windows 10 alebo 11."
LangString M_X64 ${LANG_UKRAINIAN} "Для програми потрібна 64-бітна Windows 10 або 11."
LangString M_X64 ${LANG_RUSSIAN} "Для программы нужна 64-разрядная Windows 10 или 11."
LangString M_X64 ${LANG_TURKISH} "Bu program 64 bit Windows 10 veya 11 gerektirir."
LangString M_X64 ${LANG_SIMPCHINESE} "本程序需要 64 位 Windows 10 或 11。"
LangString M_SHORTCUT ${LANG_ENGLISH} "Spotify, YouTube Music, TIDAL and your own files in one app"
LangString M_SHORTCUT ${LANG_POLISH} "Spotify, YouTube Music, TIDAL i muzyka z dysku w jednym programie"
LangString M_SHORTCUT ${LANG_GERMAN} "Spotify, YouTube Music, TIDAL und eigene Dateien in einem Programm"
LangString M_SHORTCUT ${LANG_FRENCH} "Spotify, YouTube Music, TIDAL et vos fichiers dans un seul programme"
LangString M_SHORTCUT ${LANG_SPANISH} "Spotify, YouTube Music, TIDAL y tus archivos en un solo programa"
LangString M_SHORTCUT ${LANG_ITALIAN} "Spotify, YouTube Music, TIDAL e i tuoi file in un solo programma"
LangString M_SHORTCUT ${LANG_PORTUGUESEBR} "Spotify, YouTube Music, TIDAL e os seus ficheiros num só programa"
LangString M_SHORTCUT ${LANG_DUTCH} "Spotify, YouTube Music, TIDAL en uw eigen bestanden in één programma"
LangString M_SHORTCUT ${LANG_CZECH} "Spotify, YouTube Music, TIDAL a vaše soubory v jednom programu"
LangString M_SHORTCUT ${LANG_SLOVAK} "Spotify, YouTube Music, TIDAL a vaše súbory v jednom programe"
LangString M_SHORTCUT ${LANG_UKRAINIAN} "Spotify, YouTube Music, TIDAL і ваші файли в одній програмі"
LangString M_SHORTCUT ${LANG_RUSSIAN} "Spotify, YouTube Music, TIDAL и ваши файлы в одной программе"
LangString M_SHORTCUT ${LANG_TURKISH} "Spotify, YouTube Music, TIDAL ve kendi dosyalarınız tek programda"
LangString M_SHORTCUT ${LANG_SIMPCHINESE} "Spotify、YouTube Music、TIDAL 和您自己的文件，尽在一个程序"
LangString APPTITLE ${LANG_ENGLISH} "All Your Music by Paker"
LangString T_WELCOME ${LANG_ENGLISH} "All Your Music by Paker"
LangString APPTITLE ${LANG_POLISH} "Cała Twoja Muzyka by Paker"
LangString T_WELCOME ${LANG_POLISH} "Cała Twoja Muzyka by Paker"
LangString APPTITLE ${LANG_GERMAN} "Ihre ganze Musik by Paker"
LangString T_WELCOME ${LANG_GERMAN} "Ihre ganze Musik by Paker"
LangString APPTITLE ${LANG_FRENCH} "Toute votre musique by Paker"
LangString T_WELCOME ${LANG_FRENCH} "Toute votre musique by Paker"
LangString APPTITLE ${LANG_SPANISH} "Toda tu música by Paker"
LangString T_WELCOME ${LANG_SPANISH} "Toda tu música by Paker"
LangString APPTITLE ${LANG_ITALIAN} "Tutta la tua musica by Paker"
LangString T_WELCOME ${LANG_ITALIAN} "Tutta la tua musica by Paker"
LangString APPTITLE ${LANG_PORTUGUESEBR} "Toda a sua música by Paker"
LangString T_WELCOME ${LANG_PORTUGUESEBR} "Toda a sua música by Paker"
LangString APPTITLE ${LANG_DUTCH} "Al uw muziek by Paker"
LangString T_WELCOME ${LANG_DUTCH} "Al uw muziek by Paker"
LangString APPTITLE ${LANG_CZECH} "Všechna vaše hudba by Paker"
LangString T_WELCOME ${LANG_CZECH} "Všechna vaše hudba by Paker"
LangString APPTITLE ${LANG_SLOVAK} "Všetka vaša hudba by Paker"
LangString T_WELCOME ${LANG_SLOVAK} "Všetka vaša hudba by Paker"
LangString APPTITLE ${LANG_UKRAINIAN} "Уся ваша музика by Paker"
LangString T_WELCOME ${LANG_UKRAINIAN} "Уся ваша музика by Paker"
LangString APPTITLE ${LANG_RUSSIAN} "Вся ваша музыка by Paker"
LangString T_WELCOME ${LANG_RUSSIAN} "Вся ваша музыка by Paker"
LangString APPTITLE ${LANG_TURKISH} "Tüm Müziğiniz by Paker"
LangString T_WELCOME ${LANG_TURKISH} "Tüm Müziğiniz by Paker"
LangString APPTITLE ${LANG_SIMPCHINESE} "您的全部音乐 by Paker"
LangString T_WELCOME ${LANG_SIMPCHINESE} "您的全部音乐 by Paker"

; Uruchomienie programu na koncie użytkownika (bez uprawnień administratora) – przez Eksploratora.
Function RunAsUser
  Exec '"$WINDIR\explorer.exe" "$INSTDIR\${EXE}"'
FunctionEnd

Var FinImg
Function FinishImgShow
  InitPluginsDir
  File "/oname=$PLUGINSDIR\fin.bmp" "welcome.bmp"
  ${NSD_SetStretchedImage} $mui.FinishPage.Image "$PLUGINSDIR\fin.bmp" $FinImg
FunctionEnd

Section "Program" SecMain
  SectionIn RO
  SetShellVarContext all
  nsExec::Exec 'taskkill /im "${EXE}" /f'
  Sleep 400
  ${GetFileName} "$INSTDIR" $0
  ${If} $0 != "Music by Paker"
    StrCpy $INSTDIR "$INSTDIR\Music by Paker"
  ${EndIf}
  SetOutPath "$INSTDIR"
  File /r /x "*.pdb" "${SRCDIR}\*.*"
  File "license.txt"
  WriteUninstaller "$INSTDIR\Odinstaluj.exe"

  WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\App Paths\${EXE}" "" "$INSTDIR\${EXE}"
  Delete "$SMPROGRAMS\All Your Music by Paker.lnk"
  Delete "$SMPROGRAMS\Cała Twoja Muzyka by Paker.lnk"
  Delete "$SMPROGRAMS\Ihre ganze Musik by Paker.lnk"
  Delete "$SMPROGRAMS\Toute votre musique by Paker.lnk"
  Delete "$SMPROGRAMS\Toda tu música by Paker.lnk"
  Delete "$SMPROGRAMS\Tutta la tua musica by Paker.lnk"
  Delete "$SMPROGRAMS\Toda a sua música by Paker.lnk"
  Delete "$SMPROGRAMS\Al uw muziek by Paker.lnk"
  Delete "$SMPROGRAMS\Všechna vaše hudba by Paker.lnk"
  Delete "$SMPROGRAMS\Všetka vaša hudba by Paker.lnk"
  Delete "$SMPROGRAMS\Уся ваша музика by Paker.lnk"
  Delete "$SMPROGRAMS\Вся ваша музыка by Paker.lnk"
  Delete "$SMPROGRAMS\Tüm Müziğiniz by Paker.lnk"
  Delete "$SMPROGRAMS\您的全部音乐 by Paker.lnk"
  Delete "$SMPROGRAMS\Hudba by Paker.lnk"
  Delete "$SMPROGRAMS\Music by Paker.lnk"
  Delete "$SMPROGRAMS\Musica by Paker.lnk"
  Delete "$SMPROGRAMS\Musik by Paker.lnk"
  Delete "$SMPROGRAMS\Musique by Paker.lnk"
  Delete "$SMPROGRAMS\Muziek by Paker.lnk"
  Delete "$SMPROGRAMS\Muzyka by Paker.lnk"
  Delete "$SMPROGRAMS\Música by Paker.lnk"
  Delete "$SMPROGRAMS\Müzik by Paker.lnk"
  Delete "$SMPROGRAMS\Музика by Paker.lnk"
  Delete "$SMPROGRAMS\Музыка by Paker.lnk"
  Delete "$SMPROGRAMS\音乐 by Paker.lnk"
  CreateShortCut "$SMPROGRAMS\$(APPTITLE).lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0 SW_SHOWNORMAL "" "$(M_SHORTCUT)"

  WriteRegStr HKLM "${UNINSTKEY}" "DisplayName" "$(APPTITLE)"
  WriteRegStr HKLM "${UNINSTKEY}" "DisplayIcon" "$INSTDIR\${EXE},0"
  WriteRegStr HKLM "${UNINSTKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKLM "${UNINSTKEY}" "Publisher" "pakersoft.com"
  WriteRegStr HKLM "${UNINSTKEY}" "URLInfoAbout" "https://pakersoft.com"
  WriteRegStr HKLM "${UNINSTKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKLM "${UNINSTKEY}" "UninstallString" '"$INSTDIR\Odinstaluj.exe"'
  WriteRegStr HKLM "${UNINSTKEY}" "QuietUninstallString" '"$INSTDIR\Odinstaluj.exe" /S'
  WriteRegDWORD HKLM "${UNINSTKEY}" "NoModify" 1
  WriteRegDWORD HKLM "${UNINSTKEY}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  WriteRegDWORD HKLM "${UNINSTKEY}" "EstimatedSize" "$0"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd

Function .onInstSuccess
  ${GetParameters} $R0
  ClearErrors
  ${GetOptions} $R0 "/RUN" $R1
  ${IfNot} ${Errors}
    Exec '"$WINDIR\explorer.exe" "$INSTDIR\${EXE}"'
  ${EndIf}
FunctionEnd

Function .onInit
  Call LangParse
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "$(M_X64)"
    Abort
  ${EndIf}
  SetRegView 64
FunctionEnd

Function un.onInit
  !insertmacro MUI_UNGETLANGUAGE
  SetRegView 64
FunctionEnd

Section "Uninstall"
  SetShellVarContext all
  nsExec::Exec 'taskkill /im "${EXE}" /f'
  Sleep 300
  DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\App Paths\${EXE}"
  DeleteRegKey HKLM "Software\Paker\Music"
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "com.pakersoft.music"
  Delete "$SMPROGRAMS\All Your Music by Paker.lnk"
  Delete "$SMPROGRAMS\Cała Twoja Muzyka by Paker.lnk"
  Delete "$SMPROGRAMS\Ihre ganze Musik by Paker.lnk"
  Delete "$SMPROGRAMS\Toute votre musique by Paker.lnk"
  Delete "$SMPROGRAMS\Toda tu música by Paker.lnk"
  Delete "$SMPROGRAMS\Tutta la tua musica by Paker.lnk"
  Delete "$SMPROGRAMS\Toda a sua música by Paker.lnk"
  Delete "$SMPROGRAMS\Al uw muziek by Paker.lnk"
  Delete "$SMPROGRAMS\Všechna vaše hudba by Paker.lnk"
  Delete "$SMPROGRAMS\Všetka vaša hudba by Paker.lnk"
  Delete "$SMPROGRAMS\Уся ваша музика by Paker.lnk"
  Delete "$SMPROGRAMS\Вся ваша музыка by Paker.lnk"
  Delete "$SMPROGRAMS\Tüm Müziğiniz by Paker.lnk"
  Delete "$SMPROGRAMS\您的全部音乐 by Paker.lnk"
  Delete "$SMPROGRAMS\Hudba by Paker.lnk"
  Delete "$SMPROGRAMS\Music by Paker.lnk"
  Delete "$SMPROGRAMS\Musica by Paker.lnk"
  Delete "$SMPROGRAMS\Musik by Paker.lnk"
  Delete "$SMPROGRAMS\Musique by Paker.lnk"
  Delete "$SMPROGRAMS\Muziek by Paker.lnk"
  Delete "$SMPROGRAMS\Muzyka by Paker.lnk"
  Delete "$SMPROGRAMS\Música by Paker.lnk"
  Delete "$SMPROGRAMS\Müzik by Paker.lnk"
  Delete "$SMPROGRAMS\Музика by Paker.lnk"
  Delete "$SMPROGRAMS\Музыка by Paker.lnk"
  Delete "$SMPROGRAMS\音乐 by Paker.lnk"
  !insertmacro PakerUsunSkroty "$INSTDIR\${EXE}" all
  !include "uninstall-files.nsh"
  Delete "$INSTDIR\Odinstaluj.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKLM "${UNINSTKEY}"
  System::Call 'shell32::SHChangeNotify(i 0x08000000, i 0, p 0, p 0)'
SectionEnd
