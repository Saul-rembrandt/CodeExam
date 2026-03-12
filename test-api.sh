#!/bin/bash

# Quick API test script

echo "🧪 Testing API endpoints..."
echo ""

BASE="http://localhost:8082"

# Register user
echo "1️⃣  Testing user registration..."
curl -X POST $BASE/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com","password":"pass123"}' \
  -s | jq . || echo "Failed"
echo ""

# Login
echo "2️⃣  Testing user login..."
curl -X POST $BASE/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"pass123"}' \
  -s | jq . || echo "Failed"
echo ""

# Get questions
echo "3️⃣  Testing get questions..."
curl $BASE/api/questions -s | jq '. | length' || echo "Failed"
echo "questions loaded"
echo ""

# Get languages
echo "4️⃣  Testing get languages..."
curl $BASE/api/languages -s | jq 'length' || echo "Failed"
echo "languages available"
echo ""

echo "✅ API tests complete"
