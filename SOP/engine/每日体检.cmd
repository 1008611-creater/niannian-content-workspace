@echo off
chcp 65001 >nul 2>&1
title L0 零 Token 每日体检
cd /d "%~dp0"

echo.
echo ============================================================
echo   L0 零 Token 每日体检
echo   本步骤不调用任何模型，不消耗 token
echo ============================================================
echo.

"C:\Users\lsb\.workbuddy\binaries\node\versions\22.22.2-2\node.exe" daily_scan.cjs

echo.
set REP=%~dp0..\reports\%date:~0,4%-%date:~5,2%-%date:~8,2%.md
if exist "%REP%" (
    echo 报告已生成，正在打开...
    start "" "%REP%"
) else (
    echo 报告未生成，请检查上方错误信息。
)

echo.
echo 按任意键关闭...
pause >nul
