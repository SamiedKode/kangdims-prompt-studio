@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js tidak ditemukan.
  echo Install Node.js terlebih dahulu dari https://nodejs.org/
  pause
  exit /b 1
)

if not exist "server.mjs" (
  echo Folder aplikasi tidak ditemukan: %cd%
  pause
  exit /b 1
)

echo Menjalankan RYULAB PROMPT STUDIO...
echo Browser akan dibuka di http://127.0.0.1:4173
start "" http://127.0.0.1:4173
npm start

echo.
echo Server berhenti.
pause
