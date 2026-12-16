@echo off
cd /d "%~dp0"
where gh >nul 2>&1 || (echo Install GitHub CLI from https://cli.github.com/ & pause & exit /b 1)
gh auth status || gh auth login --hostname github.com --git-protocol https --web
gh auth status || exit /b 1
git init -b main
git add .gitignore .vercelignore public api supabase tests package.json README.md vercel.json server.js start.cmd github.cmd
git commit -m "Build Bayan Arabic classroom"
gh auth setup-git
gh repo create bayan-arabic-school --private --source=. --remote=origin --push
pause
