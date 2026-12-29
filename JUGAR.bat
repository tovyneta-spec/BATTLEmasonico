@echo off
title BATTLEmasonico - no cierres esta ventana
cd /d "%~dp0"
set "NODE=node"
where node >nul 2>nul && goto jugar
set "NODE=%~dp0node.exe"
if exist "%NODE%" goto jugar
echo.
echo   Primera vez: descargando Node.js (unos 80 MB, solo ocurre una vez)...
echo.
curl.exe -fL --progress-bar -o "%~dp0node.tmp" https://nodejs.org/dist/v22.12.0/win-x64/node.exe
if errorlevel 1 (
  echo.
  echo   No se ha podido descargar. Instala Node.js desde https://nodejs.org y vuelve a abrir JUGAR.bat
  del "%~dp0node.tmp" >nul 2>nul
  pause
  exit /b 1
)
move /y "%~dp0node.tmp" "%NODE%" >nul
:jugar
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:3000"
"%NODE%" servidor.js
pause
