@echo off
echo Switching to STAGING environment...
copy .env.staging .env
echo ✅ Switched to staging environment
echo.
echo Current configuration:
node -e "const config = require('./config'); const info = config.getEnvironmentInfo(); console.log('Environment:', info.name); console.log('Vista URL:', info.vista.url); console.log('Database:', info.database.server + '\\' + info.database.database);"