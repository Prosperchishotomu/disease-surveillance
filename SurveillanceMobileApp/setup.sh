#!/bin/bash

# Setup script for React Native Mobile App on macOS/Linux
echo "============================================"
echo " Surveillance System - Mobile App Setup"
echo "============================================"
echo ""

# Check if Node.js is installed
echo "[1/5] Checking Node.js installation..."
if ! command -v node &> /dev/null; then
    echo "ERROR: Node.js is not installed. Please install Node.js from https://nodejs.org"
    exit 1
fi
node --version
echo "OK"
echo ""

# Install dependencies
echo "[2/5] Installing dependencies..."
npm install
if [ $? -ne 0 ]; then
    echo "ERROR: Failed to install dependencies"
    exit 1
fi
echo "OK"
echo ""

# Create .env file
echo "[3/5] Creating .env configuration..."
if [ ! -f .env ]; then
    cp .env.example .env
    echo "CREATED: .env file (update with your backend URL)"
else
    echo ".env already exists"
fi
echo "OK"
echo ""

# Check Android SDK
echo "[4/5] Checking Android SDK..."
if [ -z "$ANDROID_HOME" ]; then
    echo "WARNING: ANDROID_HOME environment variable not set"
    echo "Please set ANDROID_HOME to your Android SDK path"
else
    echo "Android SDK found at: $ANDROID_HOME"
fi
echo "OK"
echo ""

# Summary
echo "[5/5] Setup complete!"
echo ""
echo "============================================"
echo "NEXT STEPS:"
echo "============================================"
echo ""
echo "1. Update .env file with your backend URL:"
echo "   - Edit: .env"
echo "   - Set: REACT_APP_API_URL=http://YOUR_IP:3000/api"
echo ""
echo "2. Run the development server:"
echo "   npm start"
echo ""
echo "3. In another terminal, run on Android:"
echo "   npm run android"
echo ""
echo "4. Or use Android Studio:"
echo "   - Open: android/ folder in Android Studio"
echo "   - Click: Run button"
echo ""
echo "============================================"
