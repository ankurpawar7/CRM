@echo off
setlocal
cd /d "%~dp0"
title SmartCRM
where node.exe >nul 2>&1
if errorlevel 1 (
 echo Install Node.js 22 or newer from https://nodejs.org/en/download and reopen this file.
 pause
 exit /b 1
)
if not exist "start.mjs" (
 echo Right-click the ZIP and choose Extract All. Start from the extracted folder.
 pause
 exit /b 1
)
echo SmartCRM - keep this window open while using the app.
echo When the server is ready open the printed localhost address in a browser.
node.exe start.mjs
if errorlevel 1 pause
