@echo off
chcp 65001 >nul
title MJ 生图桥 - 一键修复并重启
echo.
echo   MJ 生图桥 - 一键修复「掉线自愈」并重启
echo   ================================================
echo.
echo   要修的问题：
echo     看护脚本想自动把桥拉起来，但每次拉都失败。
echo     从 12:05 到 14:33 连试 20 多次，一次都没成功。
echo.
echo   原因（已定位）：
echo     启动脚本顶部把错误策略设成了「一出错就整个停」，
echo     而服务自己的启动日志走的是错误输出通道。
echo     两者一撞，启动管道当场被拆掉，服务就死了。
echo     手动双击能起、自动拉就起不来，正是这个差别造成的。
echo.
echo   本脚本会：
echo     1. 备份原文件（可随时回滚）
echo     2. 精确修 5 处（每一处都要求「只命中一次」，否则整体不动）
echo     3. 语法体检，不过关自动回滚
echo     4. 把重复的看护循环收敛成 1 个
echo     5. 用修好的方式把桥拉起来，并等它真的健康
echo.
echo   红线：不登录、不出图、不发布、不扣积分。
echo.
echo   按任意键开始（想取消就直接关掉这个窗口）。
pause >nul
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0apply_fix.ps1" -CleanupLoops
echo.
echo   看完按任意键关闭。
pause >nul
