# Helper script to start the local Redis 8.10.3 server for Finance Manager
$redisDir = "C:\Users\Shane\AppData\Local\Microsoft\WinGet\Packages\taizod1024.redis-windows-fork_Microsoft.Winget.Source_8wekyb3d8bbwe"
Set-Location $redisDir
Write-Host "Starting Redis 8.10.3 on 127.0.0.1:6379 (maxmemory: 256mb, policy: allkeys-lru)..." -ForegroundColor Green
& ".\redis-server.exe" "redis.conf"
