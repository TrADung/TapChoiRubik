@echo off
chcp 65001 >nul
title Tap Choi Rubik - Local Web Server
cd /d "%~dp0"

echo ==================================================
echo   TAP CHOI RUBIK - KHOI DONG SERVER LOCAL
echo ==================================================
echo.

if not exist "node_modules" (
    echo [1/2] Dang cai dat thu vien lan dau...
    call npm.cmd install
    if errorlevel 1 (
        echo Loi khi cai dat thu vien!
        pause
        exit /b 1
    )
)

echo [2/2] Dang mo trinh duyet tai http://localhost:3000 ...
start "" cmd /c "timeout /t 3 /nobreak >nul & start http://localhost:3000"

echo Dang chay Next.js Dev Server (Nhan Ctrl+C de dung)...
call npm.cmd run dev
pause
