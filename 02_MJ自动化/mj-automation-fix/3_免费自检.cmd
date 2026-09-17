@echo off
chcp 65001 >nul
title MJ 生图桥 - 免费自检
echo.
echo   MJ 生图桥 - 免费自检（不扣积分）
echo   ================================================
echo.
echo   检查三件事：
echo     1. 桥在不在、是不是最新版本
echo     2. 脚本语法有没有问题
echo     3. 9:16 这个画幅档位点不点得中（会开一次浏览器，但不提交出图）
echo.
echo   全程不出图、不扣积分。
echo.
echo   按任意键开始。
pause >nul
echo.
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Continue'; $OutputEncoding=[Console]::OutputEncoding=[Text.Encoding]::UTF8; Write-Host '--- 1. 桥健康 ---' -ForegroundColor Cyan; try { $h = Invoke-RestMethod -Uri http://127.0.0.1:8765/health -TimeoutSec 8; Write-Host ('   在跑，版本 ' + $h.bridge); Write-Host ('   出图主程序: ' + $h.runner + '  存在=' + $h.runnerExists); Write-Host ('   输出目录: ' + $h.outputDir); Write-Host ('   代理设置: ' + $h.proxy); Write-Host ('   超时: ' + $h.timeoutMs + ' 毫秒') } catch { Write-Host '   桥没在跑 —— 先双击 0_一键修复并重启.cmd'; exit 1 }"
echo.
echo   --- 2. 脚本语法体检 ---
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Continue'; $OutputEncoding=[Console]::OutputEncoding=[Text.Encoding]::UTF8; $b = @{ mode='lint' } | ConvertTo-Json; try { $r = Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8765/v1/maintenance -Body $b -ContentType 'application/json' -TimeoutSec 300; Write-Host ('   结果: ok=' + $r.ok + '  status=' + $r.status); if ($r.files) { foreach ($f in $r.files) { Write-Host ('     ' + $f) } } } catch { Write-Host ('   失败: ' + $_.Exception.Message) }"
echo.
echo   --- 3. 9:16 画幅档位（会开一次浏览器，不提交出图）---
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Continue'; $OutputEncoding=[Console]::OutputEncoding=[Text.Encoding]::UTF8; $b = @{ mode='aspect-check:9:16' } | ConvertTo-Json; try { $r = Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8765/v1/maintenance -Body $b -ContentType 'application/json' -TimeoutSec 300; Write-Host ('   ok=' + $r.ok + '  请求=' + $r.requested + '  实际选中=' + $r.applied); Write-Host ('   说明: ' + $r.note) } catch { Write-Host ('   失败: ' + $_.Exception.Message); Write-Host '   若是未登录，请在弹出的浏览器窗口里登录一次再重试。' }"
echo.
echo   自检结束。
pause >nul
