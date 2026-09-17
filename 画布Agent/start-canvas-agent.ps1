# 画布 Agent 启动器（hb.cauai.fun 直连）
#
# 编码要求：本文件含中文，必须保存为「UTF-8 带 BOM + LF 换行」。
# 原因：Windows PowerShell 5.1 读无 BOM 的 UTF-8 会按 ANSI(GBK) 解码，中文全部乱码。
# 由 scripts/encoding-check.mjs 自动校验（S-015）。
$ErrorActionPreference = "Stop"

$agentDir = Join-Path $PSScriptRoot "mcp-server"
$entry    = Join-Path $agentDir "dist\index.js"
$cfgPath  = Join-Path $env:USERPROFILE ".infinite-canvas\canvas-agent.json"
$canvas   = "https://hb.cauai.fun/"

$nodeCandidates = @(
    "C:\Program Files\nodejs\node.exe",
    (Join-Path $env:ProgramFiles "nodejs\node.exe"),
    (Join-Path $env:LOCALAPPDATA "Programs\nodejs\node.exe")
)
$node = $nodeCandidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1

Write-Host ""
Write-Host "=== 画布 Agent 启动器 ===" -ForegroundColor Cyan

if (-not $node) { Write-Host "找不到 node.exe，请先安装 Node.js。" -ForegroundColor Red; Read-Host "按回车退出"; exit 1 }
if (-not (Test-Path -LiteralPath $entry))   { Write-Host "找不到 Agent 入口: $entry" -ForegroundColor Red; Read-Host "按回车退出"; exit 1 }
if (-not (Test-Path -LiteralPath $cfgPath)) { Write-Host "找不到配置: $cfgPath" -ForegroundColor Red; Read-Host "按回车退出"; exit 1 }

$cfg    = Get-Content -Raw -LiteralPath $cfgPath | ConvertFrom-Json
$base   = $cfg.url.TrimEnd("/")
$health = "$base/health"

function Test-Agent {
    try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 $health | Out-Null; return $true }
    catch { return $false }
}

if (Test-Agent) {
    Write-Host "[1/2] Agent 已在运行：$base" -ForegroundColor Green
} else {
    Write-Host "[1/2] 正在启动 Agent ..." -ForegroundColor Yellow
    Start-Process -FilePath $node -ArgumentList @("`"$entry`"") -WorkingDirectory $agentDir -WindowStyle Minimized
    $up = $false
    for ($i = 0; $i -lt 25; $i++) {
        Start-Sleep -Milliseconds 700
        if (Test-Agent) { $up = $true; break }
    }
    if (-not $up) {
        Write-Host "Agent 启动失败：20 秒内没监听端口。" -ForegroundColor Red
        Write-Host "把最小化窗口里的报错截图发我。" -ForegroundColor Red
        Read-Host "按回车退出"; exit 1
    }
    Write-Host "      启动成功：$base" -ForegroundColor Green
}

$link = $canvas + "#agentUrl=" + $cfg.url + "&agentToken=" + $cfg.token
Write-Host "[2/2] 正在打开画布并自动连接 ..." -ForegroundColor Yellow
Start-Process $link

Write-Host ""
Write-Host "画布打开后，右上角 Agent 面板应自动显示已连接。" -ForegroundColor Cyan
Write-Host "若显示未连接，点右上角 Agent，手动点一次 Connect 即可。" -ForegroundColor Cyan
Write-Host ""
Write-Host "这个窗口可以最小化；关掉它不影响已在后台运行的 Agent。" -ForegroundColor DarkGray
Read-Host "按回车关闭本窗口"
