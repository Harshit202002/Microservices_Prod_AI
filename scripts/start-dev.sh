#!/bin/bash

# scripts/start-dev.sh
# Development startup script for RecruiterAI Platform

set -e

echo "🚀 Starting RecruiterAI Platform in Development Mode"

# Check if .env file exists
if [ ! -f .env ]; then
    echo "📝 Creating .env file from .env.example"
    cp .env.example .env
    echo "⚠️  Please update .env file with your configuration"
fi

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker first."
    exit 1
fi

# Check if docker-compose is available
if ! command -v docker-compose &> /dev/null; then
    echo "❌ docker-compose is not installed. Please install docker-compose first."
    exit 1
fi

echo "🔧 Building and starting services..."

# Start core infrastructure first
echo "📦 Starting databases..."
docker-compose up -d mongodb redis

# Wait for databases to be ready
echo "⏳ Waiting for databases to be ready..."
sleep 10

# Check MongoDB health
echo "🔍 Checking MongoDB connection..."
until docker-compose exec -T mongodb mongosh --eval "db.adminCommand('ping')" > /dev/null 2>&1; do
    echo "⏳ Waiting for MongoDB..."
    sleep 2
done
echo "✅ MongoDB is ready"

# Check Redis health
echo "🔍 Checking Redis connection..."
until docker-compose exec -T redis redis-cli ping > /dev/null 2>&1; do
    echo "⏳ Waiting for Redis..."
    sleep 2
done
echo "✅ Redis is ready"

# Start all services
echo "🚀 Starting all services..."
docker-compose up -d

# Wait for services to be ready
echo "⏳ Waiting for services to start..."
sleep 15

# Health check all services
echo "🏥 Performing health checks..."

services=("api-gateway:8000" "auth-service:3001" "tenant-service:3002" "notification-service:3005")

for service in "${services[@]}"; do
    IFS=':' read -r name port <<< "$service"
    echo "🔍 Checking $name..."
    
    max_attempts=30
    attempt=1
    
    while [ $attempt -le $max_attempts ]; do
        if curl -f -s "http://localhost:$port/health" > /dev/null 2>&1; then
            echo "✅ $name is healthy"
            break
        fi
        
        if [ $attempt -eq $max_attempts ]; then
            echo "❌ $name failed to start"
            docker-compose logs $name
            exit 1
        fi
        
        echo "⏳ Waiting for $name... (attempt $attempt/$max_attempts)"
        sleep 2
        ((attempt++))
    done
done

echo ""
echo "🎉 RecruiterAI Platform is running!"
echo ""
echo "📊 Service Status:"
echo "  🌐 API Gateway:      http://localhost:8000"
echo "  🔐 Auth Service:     http://localhost:3001"
echo "  🏢 Tenant Service:   http://localhost:3002"
echo "  📧 Notification:     http://localhost:3005"
echo "  🗄️  MongoDB:          localhost:27017"
echo "  🔴 Redis:            localhost:6379"
echo ""
echo "📚 API Documentation:"
echo "  📖 Postman Collection: ./RecruiterAI.postman_collection.json"
echo "  📋 API Guide:          ./API_TESTING_GUIDE.md"
echo ""
echo "🔧 Management Commands:"
echo "  📊 View logs:         docker-compose logs -f [service-name]"
echo "  🛑 Stop services:     docker-compose down"
echo "  🔄 Restart service:   docker-compose restart [service-name]"
echo "  📈 Monitor:           docker-compose ps"
echo ""
echo "🌐 Test Subdomain (add to /etc/hosts):"
echo "  127.0.0.1 test-company.localhost"
echo "  Then visit: http://test-company.localhost:8000/api/tenant/theme"
echo ""

# Show running containers
echo "📦 Running Containers:"
docker-compose ps