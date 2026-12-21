param(
  [ValidateSet('FitStudio', 'All')]
  [string]$Target = 'FitStudio',
  [switch]$NoBrowser
)

$ErrorActionPreference = 'Continue'

# Пути не захардкожены: FitStudio ищется рядом со скриптом,
# второй проект можно переопределить переменной окружения ORG_DIR.
$studioRoot = Split-Path -Parent $PSScriptRoot
$fitDir = Join-Path $studioRoot 'server'
$orgDir = if ($env:ORG_DIR) { $env:ORG_DIR } else { 'F:\opencode\ypr' }
$orgPort = if ($env:ORG_PORT) { [int]$env:ORG_PORT } else { 3000 }

# Порт FitStudio берём из server/.env (по умолчанию 3100).
$fitPort = 3100
$envFile = Join-Path $fitDir '.env'
if (Test-Path $envFile) {
  $line = Select-String -Path $envFile -Pattern '^\s*PORT\s*=\s*(\d+)' | Select-Object -First 1
  if ($line) { $fitPort = [int]$line.Matches[0].Groups[1].Value }
}

function Test-PortOpen([int]$Port) {
  return [bool](Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)
}

function Start-App([string]$Name, [string]$Dir, [string]$Command, [int]$Port) {
  if (Test-PortOpen $Port) {
    Write-Host "[=] $Name уже запущен на порту $Port" -ForegroundColor DarkGray
    return
  }
  if (-not (Test-Path $Dir)) {
    Write-Host "[!] Не найдена папка $Dir" -ForegroundColor Yellow
    return
  }
  Write-Host "[>] Запускаю $Name на порту $Port…" -ForegroundColor Green
  $line = "/k cd /d `"$Dir`" && $Command"
  Start-Process -FilePath 'cmd.exe' -ArgumentList $line
  for ($i = 0; $i -lt 40; $i++) {
    Start-Sleep -Milliseconds 400
    if (Test-PortOpen $Port) { break }
  }
  if (Test-PortOpen $Port) { Write-Host "[ok] $Name работает: http://localhost:$Port" -ForegroundColor Green }
  else { Write-Host "[!] $Name не занял порт $Port. Посмотрите его окно консоли." -ForegroundColor Yellow }
}

Start-App 'FitStudio' $fitDir "set `"PORT=$fitPort`"&& node src\index.js" $fitPort
if ($Target -eq 'All') {
  Start-App 'OrgManager' $orgDir 'node server.js' $orgPort
}

if (-not $NoBrowser) {
  Start-Process "http://localhost:$fitPort/"
  if ($Target -eq 'All' -and (Test-PortOpen $orgPort)) { Start-Process "http://localhost:$orgPort/" }
}

Write-Host ''
Write-Host "FitStudio админка:  http://localhost:$fitPort/"
Write-Host "FitStudio портал:   http://localhost:$fitPort/client"
if ($Target -eq 'All') { Write-Host "OrgManager:         http://localhost:$orgPort/" }
Write-Host ''
Write-Host 'Чтобы остановить сервер, закройте его окно консоли.'
Start-Sleep -Seconds 3
