@echo off
title jOsei WhatsApp link
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js is not installed. Get it from https://nodejs.org and start this again. & pause & exit /b 1)
if not exist node_modules\baileys (echo Preparing for the first time... & call npm ci --ignore-scripts --no-audit --no-fund || (echo It could not be prepared. Check the internet and try again. & pause & exit /b 1))
node index.js
pause
