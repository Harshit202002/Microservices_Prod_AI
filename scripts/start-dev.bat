@echo off
REM scripts/start-dev.bat
REM Development startup script for RecruiterAI Platform (Windows)

echo 🚀 Starting RecruiterAI Platform in Development Mode

REM Check if .env file exists
if not exist .env (
    echo 📝 Creating .env file from .env.example
    copy .env.example .env
    echo ⚠️  Please update .env file with your configuration
)

REM Check if Docker is running
docker info >nul 2>&1
if errorlevel 1 (
    echo ❌ Docker is not running. Please start Docker first.
    exit /b 1
)

REM Check if docker-compose is available
docker-compose --version >nul 2>&1
if errorlevel 1 (
    echo ❌ docker-compose is not installed. Please install docker-compose first.
    exit /b 1
)

echo 🔧 Building and starting services...

REM Start core infrastructure first
echo 📦 Starting databases...
docker-compose up -d mongodb redis

REM Wait for databases to be ready
echo ⏳ Waiting for databases to be ready...
timeout /t 10 /nobreak >nul

REM Start all services
echo 🚀 Starting all services...
docker-compose up -d

REM Wait for services to be ready
echo ⏳ Waiting for services to start...
timeout /t 15 /nobreak >nul

echo.
echo 🎉 RecruiterAI Platform is running!
echo.
echo 📊 Service Status:
echo   🌐 API Gateway:      http://localhost:8000
echo   🔐 Auth Service:     http://localhost:3001
echo   🏢 Tenant Service:   http://localhost:3002
echo   📧 Notification:     http://localhost:3005
echo   🗄️  MongoDB:          localhost:27017
echo   🔴 Redis:            localhost:6379
echo.
echo 📚 API Documentation:
echo   📖 Postman Collection: ./RecruiterAI.postman_collection.json
echo   📋 API Guide:          ./API_TESTING_GUIDE.md
echo.
echo 🔧 Management Commands:
echo   📊 View logs:         docker-compose logs -f [service-name]
echo   🛑 Stop services:     docker-compose down
echo   🔄 Restart service:   docker-compose restart [service-name]
echo   📈 Monitor:           docker-compose ps
echo.
echo 🌐 Test Subdomain (add to hosts file):
echo   127.0.0.1 test-company.localhost
echo   Then visit: http://test-company.localhost:8000/api/tenant/theme
echo.

REM Show running containers
echo 📦 Running Containers:
docker-compose ps

pause