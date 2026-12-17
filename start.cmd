@echo off
cd /d "%~dp0"
where node >nul 2>&1 || (echo Node.js 24 is required & pause & exit /b 1)
setlocal
set PORT=3211
if not exist node_modules\pdfjs-dist\build\pdf.min.mjs (
 call npm ci --ignore-scripts || exit /b 1
)
node build-pdf.mjs || exit /b 1
set FIRST=0
if not exist teacher.local set FIRST=1
node -e "fetch('http://127.0.0.1:3211/app.js').then(r=>r.text()).then(s=>process.exit(s.includes('function renderPage()')?0:1)).catch(()=>process.exit(1))"
if errorlevel 1 (
 start "Bayan" /min node server.js
 timeout /t 2 >nul
)
start "" http://127.0.0.1:3211
if "%FIRST%"=="1" if exist teacher.local notepad teacher.local
endlocal
