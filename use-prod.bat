@echo off
echo Switching to PRODUCTION environment...
echo.
echo WARNING: This will use your live production Vista system!
echo Press Ctrl+C to cancel, or any key to continue...
pause > nul
echo.

copy .env.prod .env
echo ✅ Switched to production environment
echo.
echo Current configuration:
node -e "const config = require('./config'); const info = config.getEnvironmentInfo(); console.log('Environment:', info.name); console.log('Vista URL:', info.vista.url); console.log('Database:', info.database.server + '\\' + info.database.database);"