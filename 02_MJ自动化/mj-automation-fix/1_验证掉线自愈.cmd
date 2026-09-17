@echo off
chcp 65001 >nul
title MJ 生图桥 - 验证掉线自愈
echo.
echo   MJ 生图桥 - 验证「掉线自愈」真的修好了
echo   ================================================
echo.
echo   做法：先主动把桥停掉（模拟掉线），再看护脚本会不会
echo         在 5 分钟内自己把它拉回来。
echo.
echo   这一步只停本地服务、再拉起来：
echo     不出图、不登录、不发布、不扣积分。
echo.
echo   注意：看护每 5 分钟跑一轮，所以最多要等 5~7 分钟。
echo         窗口里会显示已经等了多少秒，别急着关。
echo.
echo   按任意键开始（想取消就直接关掉这个窗口）。
pause >nul
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0apply_fix.ps1" -DrillSelfHeal
echo.
echo   看完按任意键关闭。
pause >nul
