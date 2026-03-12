#!/bin/bash

# Health check script for the coding system

set -e

echo "🏥 Starting health checks..."
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Counter
checks_passed=0
checks_failed=0

# Function to print status
check_status() {
    if [ $1 -eq 0 ]; then
        echo -e "${GREEN}✅ $2${NC}"
        ((checks_passed++))
    else
        echo -e "${RED}❌ $2${NC}"
        ((checks_failed++))
    fi
}

# Check Docker daemon
echo "1️⃣  Checking Docker daemon..."
if docker ps > /dev/null 2>&1; then
    check_status 0 "Docker daemon is running"
else
    check_status 1 "Docker daemon is not running"
fi
echo ""

# Check Docker Compose
echo "2️⃣  Checking Docker Compose..."
if docker-compose --version > /dev/null 2>&1; then
    check_status 0 "Docker Compose is installed"
else
    check_status 1 "Docker Compose is not installed"
fi
echo ""

# Check containers
echo "3️⃣  Checking containers..."
if docker ps --filter "name=coding-backend" --quiet | grep -q .; then
    check_status 0 "Backend container is running"
else
    check_status 1 "Backend container is not running"
fi

if docker ps --filter "name=coding-frontend" --quiet | grep -q .; then
    check_status 0 "Frontend container is running"
else
    check_status 1 "Frontend container is not running"
fi

if docker ps --filter "name=code-executor" --quiet | grep -q .; then
    check_status 0 "Executor container is running"
else
    check_status 1 "Executor container is not running"
fi
echo ""

# Check ports
echo "4️⃣  Checking ports..."

if nc -z localhost 8082 > /dev/null 2>&1; then
    check_status 0 "Backend port 8082 is open"
else
    check_status 1 "Backend port 8082 is not open"
fi

if nc -z localhost 5173 > /dev/null 2>&1; then
    check_status 0 "Frontend port 5173 is open"
else
    check_status 1 "Frontend port 5173 is not open"
fi
echo ""

# Check API endpoints
echo "5️⃣  Checking API endpoints..."

if curl -s http://localhost:8082/api/questions > /dev/null 2>&1; then
    check_status 0 "GET /api/questions is responding"
else
    check_status 1 "GET /api/questions is not responding"
fi

if curl -s http://localhost:8082/api/languages > /dev/null 2>&1; then
    check_status 0 "GET /api/languages is responding"
else
    check_status 1 "GET /api/languages is not responding"
fi
echo ""

# Check database
echo "6️⃣  Checking database..."

if docker-compose exec -T backend test -f /app/data/coding.db > /dev/null 2>&1; then
    check_status 0 "SQLite database exists"
else
    check_status 1 "SQLite database not found"
fi
echo ""

# Check volumes
echo "7️⃣  Checking volumes..."

if docker volume ls | grep -q "coding-data"; then
    check_status 0 "Data volume exists"
else
    check_status 1 "Data volume not found"
fi
echo ""

# Check network
echo "8️⃣  Checking Docker network..."

if docker network ls | grep -q "coding-network"; then
    check_status 0 "Coding network exists"
else
    check_status 1 "Coding network not found"
fi
echo ""

# Summary
echo "=========================================="
echo "📊 Health Check Summary"
echo "=========================================="
echo -e "Passed: ${GREEN}$checks_passed${NC}"
echo -e "Failed: ${RED}$checks_failed${NC}"

if [ $checks_failed -eq 0 ]; then
    echo ""
    echo -e "${GREEN}🎉 All checks passed! System is healthy.${NC}"
    exit 0
else
    echo ""
    echo -e "${YELLOW}⚠️  Some checks failed. Please investigate.${NC}"
    echo ""
    echo "Common fixes:"
    echo "  - Restart services: docker-compose restart"
    echo "  - View logs: docker-compose logs -f"
    echo "  - Rebuild: docker-compose build --no-cache && docker-compose up -d"
    exit 1
fi
