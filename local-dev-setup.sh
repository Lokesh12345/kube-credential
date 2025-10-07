#!/bin/bash

# Kube Credential - Local Development Setup

echo "🚀 Setting up Kube Credential for local development..."

# Fix npm cache permissions (if needed)
echo ""
echo "Note: If you encounter npm permission errors, run:"
echo "sudo chown -R \$(whoami) ~/.npm"
echo ""

# Install backend dependencies
echo "📦 Installing Issuer service dependencies..."
cd backend/issuer && npm install --legacy-peer-deps

echo ""
echo "📦 Installing Verifier service dependencies..."
cd ../verifier && npm install --legacy-peer-deps

# Install frontend dependencies
echo ""
echo "📦 Installing Frontend dependencies..."
cd ../../frontend && npm install --legacy-peer-deps

echo ""
echo "✅ Dependencies installed!"
echo ""
echo "To run the application locally:"
echo ""
echo "Option 1 - Run services individually:"
echo "  Terminal 1: cd backend/issuer && npm run dev"
echo "  Terminal 2: cd backend/verifier && npm run dev"
echo "  Terminal 3: cd frontend && npm run dev"
echo ""
echo "Option 2 - Run with Docker Compose:"
echo "  docker-compose up --build"
echo ""
echo "Option 3 - Run tests:"
echo "  cd backend/issuer && npm test"
echo "  cd backend/verifier && npm test"
echo ""
