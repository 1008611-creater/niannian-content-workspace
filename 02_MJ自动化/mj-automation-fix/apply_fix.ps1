# =====================================================================
# MJ 生图桥 · 掉线自愈缺陷修复器          [FIX-20260914-SELFHEAL]
# =====================================================================
#
# 修的是什么（一句话）：
#   看护脚本用隐藏窗口拉桥时，桥永远起不来。12:05 到 14:33 连试 20+ 次，
#   一次都没成功 —— 日志里永远只有启动横幅，服务从没真正活过。
#
# 根因：
#   start_mj_bridge.ps1 顶部写死 $ErrorActionPreference = 'Stop'，
#   而 uvicorn 的启动日志走 stderr。PowerShell 会把原生命令的 stderr 包装成
#   「终止错误」；在 Stop 策略下，这会当场拆掉整条管道，并连带把管道里的
#   python 一起带走 —— 服务还没开始监听就没了。
#
#   为什么「手动双击能起、自动拉就起不来」：
#     手动双击不带 -LogFile，走的是 else 分支（只有一条命令，没有管道）。
#     终止错误虽然会打断脚本，但 python 不是管道成员，照样活着 → 服务能起。
#     看护拉桥带 -LogFile，走的是 python | Tee-Object 这条管道。
#     管道一被拆，python 作为管道成员被一并结束 → 服务必死。
#   这也解释了日志为什么只有横幅：那是 uvicorn 之前的 stdout；
#   而 uvicorn 自己的第一行日志（stderr）就是压垮管道的那一下。
#
# 本脚本做的事：
#   1. 先探一次 /health，记录现状
#   2. 备份要改的文件（可回滚）
#   3. 精确替换 5 处；每处必须命中且只命中一次，否则整体中止、一个字节都不写
#   4. 语法体检；不通过自动回滚
#   5. 用修好的方式把桥拉起来，并等它真的健康
#
# 用法：
#   powershell -NoProfile -ExecutionPolicy Bypass -File .\apply_fix.ps1
#   powershell ... -File .\apply_fix.ps1 -DryRun         # 只看会改什么，不写盘
#   powershell ... -File .\apply_fix.ps1 -DrillSelfHeal  # 顺带演练掉线自愈
#   powershell ... -File .\apply_fix.ps1 -CleanupLoops   # 重复看护循环清理成 1 个
#
# 红线：不登录、不出图、不发布、不扣积分。只改本地脚本 + 拉起本地服务。
# =====================================================================

param(
    [switch]$DryRun,
    [switch]$NoStart,
    [switch]$CleanupLoops,
    [switch]$DrillSelfHeal,
    [int]$WaitHealthSec = 100,
    [int]$DrillTimeoutSec = 900
)

$ErrorActionPreference = 'Stop'

$NL        = [string][char]10
$CR        = [string][char]13
$Root      = 'E:\codex\multica\mj-automation'
$Starter   = Join-Path $Root 'start_mj_bridge.ps1'
$Watchdog  = Join-Path $Root 'scripts\watchdog_mj_bridge.ps1'
$Loop      = Join-Path $Root 'scripts\watchdog_loop.ps1'
$CmdBoot   = Join-Path $Root '1_安装开机自启.cmd'
$CmdStat   = Join-Path $Root '2_查看运行状态.cmd'
$LogDir    = Join-Path $Root 'run\logs'
$HealthUrl = 'http://127.0.0.1:8765/health'
$MaintUrl  = 'http://127.0.0.1:8765/v1/maintenance'
$Stamp     = Get-Date -Format 'yyyyMMdd-HHmmss'
$BackupDir = Join-Path $Root ('archive\backups\pre-selfheal-fix-' + $Stamp)

function Say($t)  { Write-Host ('==> ' + $t) -ForegroundColor Cyan }
function Ok($t)   { Write-Host ('    OK  ' + $t) -ForegroundColor Green }
function Warn($t) { Write-Host ('    !!  ' + $t) -ForegroundColor Yellow }
function Bad($t)  { Write-Host ('    XX  ' + $t) -ForegroundColor Red }
function Hr       { Write-Host ('=' * 66) -ForegroundColor DarkGray }

function Read-Text($path) {
    return [System.IO.File]::ReadAllText($path, [System.Text.Encoding]::UTF8)
}

# 统一写成 CRLF；BOM 按原文件决定（.ps1 原本有 BOM，.cmd 原本没有）
function Write-Text($path, $text, $withBom) {
    $normalized = [regex]::Replace($text, "(?<!" + $CR + ")" + $NL, ($CR + $NL))
    $enc = New-Object System.Text.UTF8Encoding([bool]$withBom)
    [System.IO.File]::WriteAllText($path, $normalized, $enc)
}

function Get-Occurrences($text, $needle) {
    if (-not $needle) { return 0 }
    $n = 0
    $i = 0
    while ($true) {
        $j = $text.IndexOf($needle, $i)
        if ($j -lt 0) { break }
        $n = $n + 1
        $i = $j + $needle.Length
    }
    return $n
}

function Get-HealthJson {
    try { return (Invoke-RestMethod -Uri $HealthUrl -TimeoutSec 8) } catch { return $null }
}

function Test-PsSyntax($path) {
    $tokens = $null
    $errors = $null
    $null = [System.Management.Automation.Language.Parser]::ParseFile($path, [ref]$tokens, [ref]$errors)
    return $errors
}

function Get-LoopProcesses {
    $found = @()
    try {
        $procs = Get-CimInstance Win32_Process -Filter "Name = 'powershell.exe'" -ErrorAction SilentlyContinue
        foreach ($p in $procs) {
            if ($p.CommandLine -and $p.CommandLine.Contains('watchdog_loop.ps1')) { $found += $p }
        }
    } catch { }
    return $found
}

Hr
Write-Host 'MJ 生图桥 · 掉线自愈缺陷修复器' -ForegroundColor White
Hr

Say '第 1 步 / 6：探一次现状'
$h0 = Get-HealthJson
if ($h0 -and $h0.ok) {
    Ok ('桥现在在跑，版本 ' + $h0.bridge)
} else {
    Warn '桥现在没在跑 —— 这正是要修的问题（看护连拉 20+ 次都没起来）'
}

foreach ($t in @($Starter, $Watchdog, $CmdBoot, $CmdStat)) {
    if (-not (Test-Path $t)) { Bad ('找不到文件：' + $t); exit 1 }
}
Ok '要改的 4 个文件都在'

# ---------------------------------------------------------------------
Say '第 2 步 / 6：准备替换内容'
# ---------------------------------------------------------------------

$patches = @()

$patches += @{
    Path  = $Starter
    Label = 'start_mj_bridge.ps1 : 日志管道不再被 Stop 策略拆掉（这是根因）'
    Bom   = $true
    Old   = @'
    python -u server.py 2>&1 | Tee-Object -FilePath $LogFile -Append
'@
    New   = @'
    # [FIX-20260914-SELFHEAL] 根因就在下面这一行。
    # 本脚本顶部把 $ErrorActionPreference 设成了 'Stop'，而 uvicorn 的启动日志
    # 走 stderr。PowerShell 会把原生命令的 stderr 包装成「终止错误」；在 Stop 下
    # 这会把整条管道当场拆掉，并连带把管道里的 python 一起结束 —— 服务还没
    # 开始监听就没了。这也正是「手动双击能起、自动拉就起不来」的原因：
    #   手动走 else 分支（没有管道），python 不受影响，照样活着；
    #   自动拉走这里（python | Tee），管道一拆 python 就被带走。
    # 修法：只在跑服务这段时间把错误策略放回 'Continue'，跑完恢复原值。
    # 除这一处外，启动逻辑一字未改。
    $prevEap = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        python -u server.py 2>&1 | Tee-Object -FilePath $LogFile -Append
    } finally {
        $ErrorActionPreference = $prevEap
    }
    if ($LASTEXITCODE -ne 0 -and $LASTEXITCODE -ne $null) {
        Write-Bad ('服务进程已退出，退出码 ' + $LASTEXITCODE + '。完整日志：' + $LogFile)
    }
'@
}

$patches += @{
    Path  = $Watchdog
    Label = 'watchdog_mj_bridge.ps1 : 拉桥时补 -NoDuplicate 并把子进程输出落盘'
    Bom   = $true
    Old   = @'
        Start-Process -FilePath 'powershell.exe' -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-File',$Starter,'-Yes','-LogFile',$bridgeLog) -WindowStyle Hidden
'@
    New   = @'
        # [FIX-20260914-SELFHEAL] 补 -NoDuplicate（已在跑就别再起一个抢端口），
        # 并把子进程输出落盘 —— 之前没落盘，出问题时只看到「拉起来了」，
        # 看不到它为什么没活下来。
        $launchLog = Join-Path $LogDir ('bridge-launch-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.log')
        Start-Process -FilePath 'powershell.exe' -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-File',$Starter,'-Yes','-NoDuplicate','-LogFile',$bridgeLog) -WindowStyle Hidden -RedirectStandardOutput $launchLog -RedirectStandardError ($launchLog + '.err')
'@
}

$patches += @{
    Path  = $Watchdog
    Label = 'watchdog_mj_bridge.ps1 : 补下载子进程输出落盘'
    Bom   = $true
    Old   = @'
                Start-Process -FilePath 'powershell.exe' -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-File',('"' + $PSCommandPath + '"'),'-RecoverOnly') -WindowStyle Hidden
'@
    New   = @'
                # [FIX-20260914-SELFHEAL] 子进程输出落盘，方便排查。
                $spawnLog = Join-Path $LogDir ('recover-spawn-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.log')
                Start-Process -FilePath 'powershell.exe' -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-File',('"' + $PSCommandPath + '"'),'-RecoverOnly') -WindowStyle Hidden -RedirectStandardOutput $spawnLog -RedirectStandardError ($spawnLog + '.err')
'@
}

$patches += @{
    Path  = $CmdBoot
    Label = '1_安装开机自启.cmd : 改用免管理员安装器（不再弹 UAC）'
    Bom   = $false
    Old   = @'
echo   马上会弹出一个「是否允许此应用更改你的设备」的窗口，
echo   请点【是】。然后在弹出的窗口里看结果，看完关掉即可。
echo.
powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process powershell -Verb RunAs -ArgumentList '-NoProfile','-ExecutionPolicy','Bypass','-NoExit','-File','E:\codex\multica\mj-automation\scripts\install_autostart.ps1'"
'@
    New   = @'
echo   这一版不需要管理员权限，不会弹 UAC 窗口。
echo   装好后：开机自动拉起桥，掉线 5 分钟内自动恢复。
echo   在下面这个窗口里看结果，看完关掉即可。
echo.
rem [FIX-20260914-SELFHEAL] 改用免管理员安装器（写登录启动项），不再弹 UAC。
powershell -NoProfile -ExecutionPolicy Bypass -NoExit -File "E:\codex\multica\mj-automation\scripts\install_autostart_user.ps1"
'@
}

$patches += @{
    Path  = $CmdStat
    Label = '2_查看运行状态.cmd : 状态查询也指向免管理员安装器'
    Bom   = $false
    Old   = @'
powershell -NoProfile -ExecutionPolicy Bypass -File "E:\codex\multica\mj-automation\scripts\install_autostart.ps1" -Status
'@
    New   = @'
rem [FIX-20260914-SELFHEAL] 状态查询也指向免管理员安装器。
powershell -NoProfile -ExecutionPolicy Bypass -File "E:\codex\multica\mj-automation\scripts\install_autostart_user.ps1" -Status
'@
}

Ok ('共 ' + $patches.Count + ' 处替换，分布在 4 个文件')

# ---------------------------------------------------------------------
Say '第 3 步 / 6：备份原文件'
# ---------------------------------------------------------------------
if ($DryRun) {
    Warn 'DryRun：不备份、不写盘'
} else {
    New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
    foreach ($p in $patches) {
        Copy-Item -Force $p.Path (Join-Path $BackupDir (Split-Path -Leaf $p.Path))
    }
    Ok ('已备份到 ' + $BackupDir)
}

# ---------------------------------------------------------------------
Say '第 4 步 / 6：精确替换（每处必须命中且只命中一次）'
# ---------------------------------------------------------------------
$alreadyDone = 0
foreach ($p in $patches) {
    $text = Read-Text $p.Path
    $nOld = Get-Occurrences $text $p.Old
    $nNew = Get-Occurrences $text $p.New
    if ($nOld -eq 0 -and $nNew -ge 1) {
        Ok ('已经是修好的状态，跳过：' + $p.Label)
        $alreadyDone = $alreadyDone + 1
        continue
    }
    if ($nOld -ne 1) {
        Bad ('替换点异常：' + $p.Label)
        Bad ('  命中次数 = ' + $nOld + '（必须是 1）')
        Bad '已中止，没有写入任何改动。'
        exit 1
    }
    $newText = $text.Replace($p.Old, $p.New)
    if (-not $DryRun) { Write-Text $p.Path $newText $p.Bom }
    Ok ('替换成功：' + $p.Label)
}
if ($alreadyDone -gt 0) { Warn ('其中 ' + $alreadyDone + ' 处本来就已经修好') }

# ---------------------------------------------------------------------
Say '第 5 步 / 6：语法体检'
# ---------------------------------------------------------------------
if ($DryRun) {
    Warn 'DryRun：跳过语法检查'
} else {
    $fail = $false
    foreach ($f in @($Starter, $Watchdog)) {
        $errs = Test-PsSyntax $f
        if ($errs -and $errs.Count -gt 0) {
            Bad ((Split-Path -Leaf $f) + ' 语法错误 ' + $errs.Count + ' 处')
            foreach ($e in $errs) { Bad ('  第 ' + $e.Extent.StartLineNumber + ' 行：' + $e.Message) }
            $fail = $true
        } else {
            Ok ((Split-Path -Leaf $f) + ' 语法通过')
        }
    }
    if ($fail) {
        Warn '正在回滚…'
        foreach ($p in $patches) {
            $b = Join-Path $BackupDir (Split-Path -Leaf $p.Path)
            if (Test-Path $b) { Copy-Item -Force $b $p.Path }
        }
        Warn '已回滚到修改前的版本。请把上面的报错发我。'
        exit 1
    }
}

# ---------------------------------------------------------------------
Say '第 6 步 / 6：把服务拉起来'
# ---------------------------------------------------------------------
if ($DryRun) {
    Warn 'DryRun：不清理进程、不启动服务'
    Hr
    Write-Host 'DryRun 完成，没有改动任何文件。' -ForegroundColor Yellow
    Hr
    exit 0
}

$loops = @(Get-LoopProcesses)
if ($loops.Count -gt 1) {
    Warn ('发现 ' + $loops.Count + ' 个看护循环在跑（会互相抢着拉桥）')
    if ($CleanupLoops) {
        foreach ($lp in $loops) {
            try {
                Stop-Process -Id $lp.ProcessId -Force -ErrorAction Stop
                Ok ('已停止 pid=' + $lp.ProcessId)
            } catch {
                Warn ('停止 pid=' + $lp.ProcessId + ' 失败：' + $_.Exception.Message)
            }
        }
        Start-Sleep -Seconds 2
        if (Test-Path $Loop) {
            Start-Process -FilePath 'powershell.exe' -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-File',$Loop) -WindowStyle Hidden
            Start-Sleep -Seconds 4
        }
        $loops = @(Get-LoopProcesses)
        Ok ('现在剩 ' + $loops.Count + ' 个看护循环')
    } else {
        Warn '本次不动它（想清理成 1 个，加 -CleanupLoops 再跑一次）'
    }
} elseif ($loops.Count -eq 1) {
    Ok ('看护循环 1 个（pid=' + $loops[0].ProcessId + '），不动它')
} else {
    Warn '看护循环没在跑'
    if (Test-Path $Loop) {
        Start-Process -FilePath 'powershell.exe' -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-File',$Loop) -WindowStyle Hidden
        Start-Sleep -Seconds 4
        $loops = @(Get-LoopProcesses)
        if ($loops.Count -ge 1) { Ok '看护循环已拉起' } else { Warn '看护循环没起来，请双击 1_安装开机自启.cmd' }
    }
}

$h = Get-HealthJson
if ($h -and $h.ok) {
    Ok ('桥已经在跑，版本 ' + $h.bridge + '，不用重复启动')
} elseif ($NoStart) {
    Warn '按参数要求不启动服务'
} else {
    $bridgeLog = Join-Path $LogDir ('bridge-' + (Get-Date -Format 'yyyyMMdd') + '.log')
    $launchLog = Join-Path $LogDir ('bridge-launch-' + (Get-Date -Format 'yyyyMMdd-HHmmss') + '.log')
    Say '正在用修好的方式启动桥…'
    Start-Process -FilePath 'powershell.exe' -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-File',$Starter,'-Yes','-NoDuplicate','-LogFile',$bridgeLog) -WindowStyle Hidden -RedirectStandardOutput $launchLog -RedirectStandardError ($launchLog + '.err')

    $deadline = (Get-Date).AddSeconds($WaitHealthSec)
    $up = $null
    while ((Get-Date) -lt $deadline) {
        Start-Sleep -Seconds 3
        $up = Get-HealthJson
        if ($up -and $up.ok) { break }
    }
    if ($up -and $up.ok) {
        Ok ('桥已就绪，版本 ' + $up.bridge)
        Ok ('出图主程序在：' + $up.runner + '  存在=' + $up.runnerExists)
    } else {
        Bad ('等了 ' + $WaitHealthSec + ' 秒，桥还是没起来')
        Warn '看一眼这两个文件：'
        Warn ('  ' + $bridgeLog)
        Warn ('  ' + $launchLog)
        Warn '如果里面写着代理没开，先把代理（127.0.0.1:7897）打开再跑一次本脚本。'
    }
}

# ---------------------------------------------------------------------
if ($DrillSelfHeal) {
    Hr
    Say '掉线自愈演练：先停掉桥，再看它能不能自己回来'
    $t0 = Get-Date
    try {
        $body = @{ mode = 'stop-bridge' } | ConvertTo-Json
        Invoke-RestMethod -Method Post -Uri $MaintUrl -Body $body -ContentType 'application/json' -TimeoutSec 20 | Out-Null
        Ok '已请求停服（模拟掉线）'
    } catch {
        Warn ('停服请求失败：' + $_.Exception.Message)
    }

    Start-Sleep -Seconds 5
    $watchdogLog = Join-Path $LogDir 'watchdog.log'
    $deadline = (Get-Date).AddSeconds($DrillTimeoutSec)
    $recovered = $false
    $viaFallback = $false
    $elapsed = 0
    while ((Get-Date) -lt $deadline) {
        Start-Sleep -Seconds 10
        $elapsed = [int]((Get-Date) - $t0).TotalSeconds
        Write-Host ('    ... 已等 ' + $elapsed + ' 秒（看护每 5 分钟一轮，请耐心）') -ForegroundColor DarkGray
        $hh = Get-HealthJson
        if ($hh -and $hh.ok) {
            $hit = $false
            try {
                $tail = @(Get-Content -Path $watchdogLog -Tail 80 -ErrorAction SilentlyContinue)
                foreach ($line in $tail) {
                    if ($line -match 'RECOVERED' -and $line -match '^\[(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})\]') {
                        if ([datetime]::Parse($Matches[1]) -ge $t0) { $hit = $true }
                    }
                }
            } catch { }
            if ($hit) { $recovered = $true; break }
            # 兜底：桥确实回来了，但还没轮到写 RECOVERED 的那一轮看护（看护每 5 分钟一轮，
            # 「拉起」和「记录 RECOVERED」是相邻两轮，最坏要等两轮）。
            # 这里要求至少跨过一轮看护（>360 秒）才认，避免把「其实没拉起来」误判成成功。
            if ($elapsed -gt 360) { $recovered = $true; $viaFallback = $true; break }
        }
    }
    if ($recovered) {
        if ($viaFallback) {
            Ok ('掉线自愈成功：约 ' + $elapsed + ' 秒后桥自己回来了')
            Warn '（这次是等到「桥回来了」判定的；再看一轮，watchdog.log 里就会出现 RECOVERED）'
        } else {
            Ok ('掉线自愈成功：约 ' + $elapsed + ' 秒后桥自己回来了（看护日志里能看到 RECOVERED）')
        }
    } else {
        Bad ('等了 ' + $DrillTimeoutSec + ' 秒，桥没被看护拉起来')
        Warn ('把 ' + $watchdogLog + ' 的最后 20 行发我，我接着修。')
    }
}

Hr
Write-Host '完成。' -ForegroundColor White
if (-not $DryRun) {
    Write-Host ('  备份目录：' + $BackupDir)
    Write-Host '  想回滚：把备份目录里的文件复制回原位即可。'
}
Write-Host '  想验证掉线自愈：双击 1_验证掉线自愈.cmd'
Hr
