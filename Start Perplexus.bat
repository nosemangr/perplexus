@echo off
setlocal
title Perplexus
cd /d "%~dp0"

set "NODE=%~dp0app\node\node.exe"
if not exist "%NODE%" set "NODE=C:\Program Files\nodejs\node.exe"
if not exist "%NODE%" set "NODE=node"
"%NODE%" --version >nul 2>&1
if errorlevel 1 (
  echo Node.js was not found. Install it from https://nodejs.org and run this again.
  pause
  exit /b 1
)

netstat -ano | findstr /r /c:"127.0.0.1:8795 .*LISTENING" >nul
if errorlevel 1 (
  start "Perplexus server - close this window to stop" "%NODE%" "app\server.cjs"
  timeout /t 2 /nobreak >nul
) else (
  echo The Perplexus server is already running.
)

start "" "http://127.0.0.1:8795/"
endlocal
