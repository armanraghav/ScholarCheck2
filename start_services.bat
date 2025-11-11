@echo off
echo Starting ScholarCheck services...

REM Check if Docker is running
docker info >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo Docker is not running! Please start Docker Desktop and try again.
    exit /b 1
)

REM Navigate to the project directory
cd /d "%~dp0"

REM Check for environment files and create if missing
if not exist "backend\.env" (
    echo Creating backend environment file...
    copy backend\config.example.env backend\.env
)

if not exist "ai-service\.env" (
    echo Creating AI service environment file...
    copy ai-service\config.example.env ai-service\.env
)

REM Start the services using Docker Compose
echo Starting services with Docker Compose...
docker-compose up -d

echo.
echo ScholarCheck services are starting...
echo.
echo Frontend: http://localhost:3000
echo Backend API: http://localhost:5000
echo AI Service: http://localhost:8000
echo.
echo Press any key to stop the services...
pause

REM Stop the services when key is pressed
echo Stopping ScholarCheck services...
docker-compose down

echo Done!