@echo off
rem Puts a "CAELUM Editor" shortcut with the editor icon on the Windows desktop
rem and in the Start menu.
setlocal
set "DIR=%USERPROFILE%\Documents\CAELUM"
if not exist "%DIR%" mkdir "%DIR%"
copy /Y "%~dp0caelum-editor.ico" "%DIR%\caelum-editor.ico" >nul
if errorlevel 1 (
  echo caelum-editor.ico tidak ditemukan. Ekstrak dulu file ZIP-nya, lalu jalankan lagi.
  pause
  exit /b 1
)
for /f "usebackq delims=" %%D in (`powershell -NoProfile -Command "[Environment]::GetFolderPath('Desktop')"`) do set "DESK=%%D"
for /f "usebackq delims=" %%D in (`powershell -NoProfile -Command "[Environment]::GetFolderPath('Programs')"`) do set "MENU=%%D"
for %%F in ("%DESK%" "%MENU%") do (
  (
    echo [InternetShortcut]
    echo URL=https://concertomediasby-arch.github.io/caelum/editor/
    echo IconFile=%DIR%\caelum-editor.ico
    echo IconIndex=0
  ) > "%%~F\CAELUM Editor.url"
)
ie4uinit.exe -show >nul 2>&1
echo Selesai. Shortcut "CAELUM Editor" sudah ada di desktop dan di menu Start.
pause
