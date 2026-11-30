@echo off
chcp 65001 >nul
setlocal
title DayAir 실행
cd /d "%~dp0"

echo ========================================
echo DayAir 원클릭 실행
echo ========================================
echo.
echo 압축 파일은 먼저 모두 풀어 주세요.
echo.

if not exist "%~dp0scripts\start-dayair-windows.ps1" (
    echo [ERROR] scripts\start-dayair-windows.ps1 파일이 없습니다.
    echo 이 BAT 파일을 package.json 및 scripts 폴더가 있는 dayair 폴더에 넣어 주세요.
    echo 현재 위치: %~dp0
    pause
    exit /b 1
)

powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\start-dayair-windows.ps1" -Run
set "EXIT_CODE=%ERRORLEVEL%"
echo.
if not "%EXIT_CODE%"=="0" (
    echo [ERROR] DayAir 실행 스크립트가 오류 코드 %EXIT_CODE% 로 종료되었습니다.
    echo 위 오류 메시지를 캡처해서 확인해 주세요.
) else (
    echo DayAir 실행 스크립트가 종료되었습니다.
)
pause
exit /b %EXIT_CODE%
