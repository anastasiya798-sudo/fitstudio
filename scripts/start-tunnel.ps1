param([int]$Port = 0)
$ErrorActionPreference = 'Stop'

# FitStudio: временный публичный HTTPS-туннель через Cloudflare Quick Tunnel.
# Пока окно открыто, портал доступен с любого интернета по ссылке https://....trycloudflare.com
# Ссылка одноразовая и меняется при каждом запуске. Для постоянного адреса нужен
# именованный туннель Cloudflare с доменом или деплой сервера в облако.

$studioRoot = Split-Path -Parent $PSScriptRoot
$serverDir = Join-Path $studioRoot 'server'

if (-not $Port) {
  $Port = 3100
  $envFile = Join-Path $serverDir '.env'
  if (Test-Path $envFile) {
    $line = Select-String -Path $envFile -Pattern '^\s*PORT\s*=\s*(\d+)' | Select-Object -First 1
    if ($line) { $Port = [int]$line.Matches[0].Groups[1].Value }
  }
}

$toolDir = Join-Path $env:LOCALAPPDATA 'FitStudio'
$exe = Join-Path $toolDir 'cloudflared.exe'
if (-not (Test-Path $exe)) {
  Write-Host 'Скачиваю cloudflared (нужен один раз)…' -ForegroundColor Yellow
  New-Item -ItemType Directory -Force -Path $toolDir | Out-Null
  Invoke-WebRequest -Uri 'https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe' -OutFile $exe
}

$listening = [bool](Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)
if (-not $listening) {
  Write-Host "FitStudio не запущен — поднимаю сервер на порту $Port…" -ForegroundColor Green
  & (Join-Path $PSScriptRoot 'launch.ps1') -Target FitStudio -NoBrowser
}

Write-Host ''
Write-Host 'Открываю временный публичный туннель Cloudflare.' -ForegroundColor Green
Write-Host 'Ссылка работает с любого интернета, пока это окно открыто.' -ForegroundColor DarkGray
Write-Host 'Внимание: ссылка публичная — не выкладывайте её в открытые каналы.' -ForegroundColor Yellow
Write-Host ''

$found = $false
$ErrorActionPreference = 'Continue'
& $exe tunnel --url "http://localhost:$Port" --no-autoupdate 2>&1 | ForEach-Object {
  $lineText = [string]$_
  if (-not $found -and $lineText -match '(https://[a-z0-9-]+\.trycloudflare\.com)') {
    $found = $true
    $url = $Matches[1]
    try { Set-Clipboard -Value $url } catch {}
    Write-Host ''
    Write-Host '========================================' -ForegroundColor Green
    Write-Host " ПУБЛИЧНАЯ ССЫЛКА: $url" -ForegroundColor Green
    Write-Host " Портал: $url/client" -ForegroundColor Green
    Write-Host ' Ссылка скопирована в буфер обмена.' -ForegroundColor Green
    Write-Host '========================================' -ForegroundColor Green
    Write-Host ''
  }
  if (-not $found) { Write-Host $lineText -ForegroundColor DarkGray }
}
