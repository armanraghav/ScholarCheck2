@echo off
echo Starting ScholarCheck Services...
echo.

echo [1/3] Starting MongoDB...
start "MongoDB" cmd /k "echo MongoDB should be running on port 27017"

echo [2/3] Starting Backend...
cd backend
start "Backend" cmd /k "npm install && npm run dev"

echo [3/3] Starting AI Service...
cd ..\ai-service
start "AI Service" cmd /k "pip install -r requirements.txt && python app.py"

echo [4/4] Starting Frontend...
cd ..\Frontend
start "Frontend" cmd /k "npm install && npm run dev"

echo.
echo All services are starting...
echo Frontend will be available at: http://localhost:3000
echo Backend API will be available at: http://localhost:5000
echo AI Service will be available at: http://localhost:8000
echo.
pause
