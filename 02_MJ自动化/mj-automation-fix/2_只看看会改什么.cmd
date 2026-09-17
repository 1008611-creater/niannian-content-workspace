@echo off
chcp 65001 >nul
title MJ 生图桥 - 预览修复内容
echo.
echo   MJ 生图桥 - 只预览，不改任何文件
echo   ================================================
echo.
echo   跑这个只会打印「准备改哪 5 处」，
echo   不写盘、不备份、不重启、不拉服务。
echo.
echo   按任意键开始。
pause >nul
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0apply_fix.ps1" -DryRun
echo.
echo   看完按任意键关闭。
pause >nul
