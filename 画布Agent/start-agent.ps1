param([switch]$StatusOnly)
$ErrorActionPreference = 'Stop'
$agentNode = 'C:\Program Files\nodejs\node.exe'
$agentEntry = Join-Path $PSScriptRoot 'mcp-server\dist\index.js'
function Read-AgentHealth {
    try { Invoke-RestMethod 'http://127.0.0.1:17371/health' -TimeoutSec 3 } catch { $null }
}
$agentHealth = Read-AgentHealth
if (-not $agentHealth -and -not $StatusOnly) {
    if (-not (Test-Path -LiteralPath $agentEntry)) { throw 'Agent entry missing.' }
    Start-Process -FilePath $agentNode -ArgumentList ('"' + $agentEntry + '"') -WorkingDirectory $PSScriptRoot -WindowStyle Hidden
    for ($attempt = 0; $attempt -lt 20; $attempt++) {
        Start-Sleep -Milliseconds 500
        $agentHealth = Read-AgentHealth
        if ($agentHealth) { break }
    }
}
if (-not $agentHealth) { throw 'Agent not listening.' }
if ($agentHealth.protocolVersion -ne 6) { throw 'Unexpected service protocol on port 17371.' }
$agentHealth | ConvertTo-Json -Depth 6
