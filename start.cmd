@echo off
cd /d "%~dp0"
where node >nul 2>&1 || (echo Node.js 24 is required & pause & exit /b 1)
set FIRST=0
if not exist teacher.local set FIRST=1
start "Bayan" /min node server.js
timeout /t 2 >nul
start "" http://127.0.0.1:3210
if "%FIRST%"=="1" if exist teacher.local notepad teacher.local
