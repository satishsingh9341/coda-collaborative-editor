@echo off
title Coda - Collaborative Code Editor
cd /d "%~dp0"

echo ============================================
echo   Starting Coda Collaborative Code Editor
echo ============================================
echo.
echo Frontend URL : http://localhost:5173
echo Backend URL  : http://localhost:3001
echo.
echo Press Ctrl+C to stop the servers.
echo.

call npm.cmd run dev
pause
