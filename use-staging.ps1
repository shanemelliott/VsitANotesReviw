# Switch to staging environment
Write-Host "Switching to STAGING environment..." -ForegroundColor Green
Copy-Item .env.staging .env
Write-Host "✅ Switched to staging environment" -ForegroundColor Green
Write-Host ""
Write-Host "Current configuration:"
node -e "const config = require('./config'); const info = config.getEnvironmentInfo(); console.log('Environment:', info.name); console.log('Vista URL:', info.vista.url); console.log('Database:', info.database.server + '\\' + info.database.database);"