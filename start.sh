#!/bin/bash

# Go Multi-Language Coding System - Docker Setup and Launch Script

set -e

echo "=========================================="
echo "Go Multi-Language Coding System"
echo "Docker-based Multi-User Platform"
echo "=========================================="
echo ""

# Check if Docker is installed
if ! command -v docker &> /dev/null; then
    echo "❌ Docker is not installed. Please install Docker first."
    exit 1
fi

# Check if docker-compose is installed
if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose is not installed. Please install Docker Compose first."
    exit 1
fi

echo "✅ Docker and Docker Compose are installed"
echo ""

# Build images
echo "🏗️  Building Docker images..."
echo "   - code-executor: Multi-language execution environment"
echo "   - coding-backend: Go backend with multi-language support"
echo "   - coding-frontend: React frontend"
echo ""

docker-compose build --no-cache

echo ""
echo "✅ Docker images built successfully"
echo ""

# Start services
echo "🚀 Starting services..."
docker-compose up -d

echo ""
echo "✅ Services started successfully"
echo ""

# Wait for services to be ready
echo "⏳ Waiting for services to initialize..."
sleep 5

# Check service health
echo ""
echo "🔍 Checking service status..."
echo ""

# Check backend
if docker-compose exec -T backend curl -s http://localhost:8082/api/questions > /dev/null; then
    echo "✅ Backend is ready (http://localhost:8082)"
else
    echo "⚠️  Backend may still be initializing..."
fi

# Check frontend
if curl -s http://localhost:5173 > /dev/null 2>&1; then
    echo "✅ Frontend is ready (http://localhost:5173)"
else
    echo "⚠️  Frontend may still be initializing..."
fi

echo ""
echo "=========================================="
echo "🎉 System is ready!"
echo "=========================================="
echo ""
echo "📍 Access the system:"
echo "   Frontend: http://localhost:5173"
echo "   Backend API: http://localhost:8082/api"
echo ""
echo "📝 Useful commands:"
echo "   View logs:        docker-compose logs -f"
echo "   Stop services:    docker-compose down"
echo "   Restart:          docker-compose restart"
echo "   View DB:          docker-compose exec backend sqlite3 /app/data/coding.db"
echo ""
echo "📚 Database location:"
echo "   SQLite DB: ./coding-data/coding.db"
echo ""
echo "=========================================="
