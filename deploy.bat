@echo off
setlocal EnableDelayedExpansion

REM ScholarCheck Deployment Script for Windows
REM This script helps deploy the complete ScholarCheck application

set "RED=[91m"
set "GREEN=[92m"
set "YELLOW=[93m"
set "BLUE=[94m"
set "NC=[0m"

if "%1"=="setup" goto :setup
if "%1"=="build" goto :build
if "%1"=="start" goto :start
if "%1"=="stop" goto :stop
if "%1"=="restart" goto :restart
if "%1"=="status" goto :status
if "%1"=="logs" goto :logs
if "%1"=="cleanup" goto :cleanup
if "%1"=="deploy" goto :deploy
goto :help

:setup
echo %BLUE%[INFO]%NC% Checking dependencies...
docker --version >nul 2>&1
if errorlevel 1 (
    echo %RED%[ERROR]%NC% Docker is not installed. Please install Docker Desktop first.
    exit /b 1
)

docker-compose --version >nul 2>&1
if errorlevel 1 (
    echo %RED%[ERROR]%NC% Docker Compose is not installed. Please install Docker Compose first.
    exit /b 1
)

echo %GREEN%[SUCCESS]%NC% All dependencies are installed

echo %BLUE%[INFO]%NC% Setting up environment files...

if not exist "backend\.env" (
    if exist "backend\config.example.env" (
        copy "backend\config.example.env" "backend\.env" >nul
        echo %YELLOW%[WARNING]%NC% Created backend\.env from example. Please update with your configuration.
    ) else (
        echo %RED%[ERROR]%NC% Backend config.example.env not found
        exit /b 1
    )
)

if not exist "ai-service\.env" (
    if exist "ai-service\config.example.env" (
        copy "ai-service\config.example.env" "ai-service\.env" >nul
        echo %YELLOW%[WARNING]%NC% Created ai-service\.env from example. Please update with your configuration.
    ) else (
        echo %RED%[ERROR]%NC% AI Service config.example.env not found
        exit /b 1
    )
)

if not exist "Frontend\.env" (
    echo REACT_APP_API_URL=http://localhost:5000/api > "Frontend\.env"
    echo REACT_APP_WS_URL=ws://localhost:5000 >> "Frontend\.env"
    echo %GREEN%[SUCCESS]%NC% Created Frontend\.env
)

echo %GREEN%[SUCCESS]%NC% Environment files are ready
echo %GREEN%[SUCCESS]%NC% Setup completed. Please update the .env files with your configuration.
goto :end

:build
echo %BLUE%[INFO]%NC% Building Docker images...
docker-compose build --no-cache
if errorlevel 1 (
    echo %RED%[ERROR]%NC% Failed to build Docker images
    exit /b 1
)
echo %GREEN%[SUCCESS]%NC% Docker images built successfully
goto :end

:start
echo %BLUE%[INFO]%NC% Starting services...
docker-compose up -d
if errorlevel 1 (
    echo %RED%[ERROR]%NC% Failed to start services
    exit /b 1
)

echo %BLUE%[INFO]%NC% Waiting for services to be ready...
echo %BLUE%[INFO]%NC% Waiting for MongoDB...
:wait_mongo
docker-compose exec mongodb mongosh --eval "db.runCommand('ping')" >nul 2>&1
if errorlevel 1 (
    timeout /t 2 /nobreak >nul
    goto :wait_mongo
)
echo %GREEN%[SUCCESS]%NC% MongoDB is ready

echo %BLUE%[INFO]%NC% Waiting for AI Service...
:wait_ai
curl -f http://localhost:8000/health >nul 2>&1
if errorlevel 1 (
    timeout /t 2 /nobreak >nul
    goto :wait_ai
)
echo %GREEN%[SUCCESS]%NC% AI Service is ready

echo %BLUE%[INFO]%NC% Waiting for Backend...
:wait_backend
curl -f http://localhost:5000/api/health >nul 2>&1
if errorlevel 1 (
    timeout /t 2 /nobreak >nul
    goto :wait_backend
)
echo %GREEN%[SUCCESS]%NC% Backend is ready

echo %BLUE%[INFO]%NC% Waiting for Frontend...
:wait_frontend
curl -f http://localhost:3000 >nul 2>&1
if errorlevel 1 (
    timeout /t 2 /nobreak >nul
    goto :wait_frontend
)
echo %GREEN%[SUCCESS]%NC% Frontend is ready

echo %BLUE%[INFO]%NC% Service Status:
echo.
docker-compose ps
echo.
echo %BLUE%[INFO]%NC% Service URLs:
echo   Frontend:    http://localhost:3000
echo   Backend:     http://localhost:5000
echo   AI Service:  http://localhost:8000
echo   MongoDB:     mongodb://localhost:27017
echo.
goto :end

:stop
echo %BLUE%[INFO]%NC% Stopping services...
docker-compose down
echo %GREEN%[SUCCESS]%NC% Services stopped
goto :end

:restart
call :stop
call :start
goto :end

:status
echo %BLUE%[INFO]%NC% Service Status:
echo.
docker-compose ps
echo.
echo %BLUE%[INFO]%NC% Service URLs:
echo   Frontend:    http://localhost:3000
echo   Backend:     http://localhost:5000
echo   AI Service:  http://localhost:8000
echo   MongoDB:     mongodb://localhost:27017
echo.
goto :end

:logs
echo %BLUE%[INFO]%NC% Showing service logs...
docker-compose logs -f
goto :end

:cleanup
echo %BLUE%[INFO]%NC% Cleaning up...
docker-compose down -v
docker-compose down --rmi all
echo %GREEN%[SUCCESS]%NC% Cleanup completed
goto :end

:deploy
call :setup
call :build
call :start
echo %GREEN%[SUCCESS]%NC% Deployment completed successfully!
goto :end

:help
echo ScholarCheck Deployment Script for Windows
echo.
echo Usage: %0 {setup^|build^|start^|stop^|restart^|status^|logs^|cleanup^|deploy}
echo.
echo Commands:
echo   setup   - Setup environment files
echo   build   - Build Docker images
echo   start   - Start all services
echo   stop    - Stop all services
echo   restart - Restart all services
echo   status  - Show service status
echo   logs    - Show service logs
echo   cleanup - Stop services and remove images
echo   deploy  - Complete deployment (setup + build + start)
echo.
echo Examples:
echo   %0 setup    # Initial setup
echo   %0 deploy   # Full deployment
echo   %0 status   # Check status
echo   %0 logs     # View logs
goto :end

:end
endlocal
