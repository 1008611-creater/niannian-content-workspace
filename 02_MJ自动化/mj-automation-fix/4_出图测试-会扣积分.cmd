@echo off
chcp 65001 >nul
title MJ 生图桥 - 出图测试（会扣积分）
echo.
echo   MJ 生图桥 - 真实出图测试
echo   ================================================
echo.
echo   这会真的提交一次出图：
echo     - 约 6 积分
echo     - 本机实测要等 11~22 分钟
echo     - 只出一张 9:16 的测试图，提示词固定，不碰天宫漫剧的资产
echo.
echo   出好之后，图会落在：
echo     E:\codex\multica\mj-automation\output
echo.
echo   按任意键开始（想取消就直接关掉这个窗口）。
pause >nul
echo.
set /p OK=  确认要花约 6 积分出这一张吗？输入 y 再回车: 
if /i not "%OK%"=="y" (
  echo.
  echo   已取消，没有花任何积分。
  pause >nul
  exit /b 1
)
echo.
echo   正在提交…（提交约 2 秒返回，出图要等十几分钟，请别关窗口）
echo.
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Continue'; $OutputEncoding=[Console]::OutputEncoding=[Text.Encoding]::UTF8; $prompt = 'A single beautiful young Chinese woman in elegant white hanfu, standing in a bright celestial palace hall, ultra detailed 3D CG character render, stylized realistic, glowing rim light, cinematic, vertical composition --ar 9:16'; $body = @{ prompt = $prompt; size = '1080x1920'; n = 1 } | ConvertTo-Json; try { $r = Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8765/v1/jobs -Body $body -ContentType 'application/json' -TimeoutSec 60; Write-Host ('   已提交。作业号: ' + $r.jobId); Write-Host ('   查询地址: http://127.0.0.1:8765/v1/jobs/' + $r.jobId); Write-Host ('   预计: ' + $r.message) } catch { Write-Host ('   提交失败: ' + $_.Exception.Message) }"
echo.
echo   提交完可以用下面这个地址随时回来查（十几分钟后）：
echo     http://127.0.0.1:8765/v1/jobs/
echo.
pause >nul
