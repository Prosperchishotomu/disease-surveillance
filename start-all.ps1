param(
  [int]$BackendPort = 3000,
  [int]$FrontendPort = 5173
)

$ErrorActionPreference = "Stop"

function Test-PortAvailable {
  param([int]$Port)
  $listener = $null
  try {
    $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $Port)
    $listener.Start()
    return $true
  } catch {
    return $false
  } finally {
    if ($listener) {
      $listener.Stop()
    }
  }
}

function Get-AvailablePort {
  param(
    [int]$Preferred,
    [int]$Limit = 40
  )

  for ($port = $Preferred; $port -lt ($Preferred + $Limit); $port++) {
    if (Test-PortAvailable -Port $port) {
      return $port
    }
  }

  throw "No available port found from $Preferred to $($Preferred + $Limit - 1)."
}

function Assert-Directory {
  param([string]$Path)
  if (-not (Test-Path -LiteralPath $Path)) {
    throw "Required directory not found: $Path"
  }
}

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$BackendDir = Join-Path $Root "surveillance-module\backend"
$FrontendDir = Join-Path $Root "surveillance-module\frontend"

Assert-Directory $BackendDir
Assert-Directory $FrontendDir

$BackendPort = Get-AvailablePort -Preferred $BackendPort
$FrontendPort = Get-AvailablePort -Preferred $FrontendPort
$ApiBaseUrl = "http://localhost:$BackendPort/api"

Write-Host ""
Write-Host "Starting Rural Health AI Disease Surveillance System" -ForegroundColor Cyan
Write-Host "Backend : $ApiBaseUrl" -ForegroundColor Green
Write-Host "Frontend: http://localhost:$FrontendPort" -ForegroundColor Green
Write-Host ""

$backendCommand = "`$env:PORT='$BackendPort'; Set-Location -LiteralPath '$BackendDir'; npm start"
$frontendCommand = "`$env:VITE_API_BASE_URL='$ApiBaseUrl'; Set-Location -LiteralPath '$FrontendDir'; npm run dev -- --host 127.0.0.1 --port $FrontendPort --strictPort"

Start-Process -FilePath "powershell.exe" -ArgumentList @(
  "-NoExit",
  "-ExecutionPolicy", "Bypass",
  "-Command", $backendCommand
) -WindowStyle Normal

Start-Sleep -Seconds 2

Start-Process -FilePath "powershell.exe" -ArgumentList @(
  "-NoExit",
  "-ExecutionPolicy", "Bypass",
  "-Command", $frontendCommand
) -WindowStyle Normal

Write-Host "Servers are starting in separate PowerShell windows." -ForegroundColor Cyan
Write-Host "Open the frontend after Vite finishes loading:" -ForegroundColor Cyan
Write-Host "http://localhost:$FrontendPort" -ForegroundColor Yellow
Write-Host ""
