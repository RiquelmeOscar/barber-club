@echo off
rem Starts Barber Club on this computer. Close the window (or Ctrl+C) to stop it.
cd /d "%~dp0"
if exist "D:\tools\node\node.exe" set "PATH=D:\tools\node;%PATH%"
where node >nul 2>nul
if errorlevel 1 (
  echo No se encontro Node. Mira "Usar la version local" en README.md
  if not defined CI pause
  exit /b 1
)
if not exist node_modules call pnpm install
echo.
echo   Barber Club: http://127.0.0.1:5173
echo.
call pnpm dev
