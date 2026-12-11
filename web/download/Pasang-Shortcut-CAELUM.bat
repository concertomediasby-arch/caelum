@echo off
rem Puts a CAELUM shortcut with the diamond icon on the Windows desktop.
setlocal
set "DIR=%USERPROFILE%\Documents\CAELUM"
if not exist "%DIR%" mkdir "%DIR%"
copy /Y "%~dp0caelum.ico" "%DIR%\caelum.ico" >nul
if errorlevel 1 (
  echo caelum.ico tidak ditemukan. Ekstrak dulu file ZIP-nya, lalu jalankan lagi.
  pause
  exit /b 1
)
for /f "usebackq delims=" %%D in (`powershell -NoProfile -Command "[Environment]::GetFolderPath('Desktop')"`) do set "DESK=%%D"
(
  echo [InternetShortcut]
  echo URL=https://claude.ai/artifact/GQjGMcTjkeftPA912VAnzc
  echo IconFile=%DIR%\caelum.ico
  echo IconIndex=0
) > "%DESK%\CAELUM.url"
ie4uinit.exe -show >nul 2>&1
echo Selesai. Shortcut CAELUM dengan ikon diamond sudah ada di desktop.
pause
