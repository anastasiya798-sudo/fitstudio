param([int]$Port = 0, [switch]$NoBrowser)
$ErrorActionPreference = 'Continue'

# FitStudio: публичный доступ через ngrok (бесплатный статический домен).
# Домен хранится в server/.env (NGROK_DOMAIN), authtoken — в конфиге ngrok.
$studioRoot = Split-Path -Parent $PSScriptRoot
$serverDir = Join-Path $studioRoot 'server'
$envFile = Join-Path $serverDir '.env'

if (-not $Port) {
  $Port = 3100
  if (Test-Path $envFile) {
    $line = Select-String -Path $envFile -Pattern '^\s*PORT\s*=\s*(\d+)' | Select-Object -First 1
    if ($line) { $Port = [int]$line.Matches[0].Groups[1].Value }
  }
}
$domain = 'shriek-wisplike-curtain.ngrok-free.dev'
if (Test-Path $envFile) {
  $d = Select-String -Path $envFile -Pattern '^\s*NGROK_DOMAIN\s*=\s*"?([^"\r\n]+)"?' | Select-Object -First 1
  if ($d) { $domain = $d.Matches[0].Groups[1].Value.Trim() }
}

$exe = Join-Path $env:LOCALAPPDATA 'FitStudio\ngrok.exe'
if (-not (Test-Path $exe)) {
  Write-Host 'ngrok не установлен.' -ForegroundColor Yellow
  Write-Host 'Скачайте https://bin.ngrok.com/c/bNyj1mQVY4c/ngrok-v3-stable-windows-amd64.zip,'
  Write-Host "распакуйте ngrok.exe в $(Split-Path $exe -Parent) и выполните: ngrok config add-authtoken <токен>"
  exit 1
}

if (Get-Process ngrok -ErrorAction SilentlyContinue) {
  Write-Host 'ngrok уже запущен.' -ForegroundColor DarkGray
  Write-Host "  Портал:  https://$domain/client"
  Write-Host "  Админка: https://$domain/"
  if (-not $NoBrowser) { Start-Process "http://localhost:$Port/" }
  Start-Sleep -Seconds 3
  exit 0
}

$listening = [bool](Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)
if (-not $listening) {
  Write-Host "FitStudio не запущен — поднимаю сервер на порту $Port…" -ForegroundColor Green
  & (Join-Path $PSScriptRoot 'launch.ps1') -Target FitStudio -NoBrowser
}
if (-not $NoBrowser) { Start-Process "http://localhost:$Port/" }

Write-Host ''
Write-Host 'Публичная ссылка (пока это окно открыто):' -ForegroundColor Green
Write-Host "  Портал:  https://$domain/client" -ForegroundColor Green
Write-Host "  Админка: https://$domain/" -ForegroundColor Green
Write-Host 'Остановить доступ: закройте это окно или нажмите Ctrl+C.' -ForegroundColor DarkGray
Write-Host ''
& $exe http $Port --url="https://$domain"
