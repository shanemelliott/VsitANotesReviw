# Switch to production environment
Write-Host "Switching to PRODUCTION environment..." -ForegroundColor Red
Write-Host ""
Write-Host "WARNING: This will use your live production Vista system!" -ForegroundColor Yellow
Write-Host "Press Ctrl+C to cancel, or any key to continue..." -ForegroundColor Yellow
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
Write-Host ""

Copy-Item .env.prod .env
Write-Host "✅ Switched to production environment" -ForegroundColor Green
Write-Host ""
Write-Host "Current configuration:"
node -e "const config = require('./config'); const info = config.getEnvironmentInfo(); console.log('Environment:', info.name); console.log('Vista URL:', info.vista.url); console.log('Database:', info.database.server + '\\' + info.database.database);"