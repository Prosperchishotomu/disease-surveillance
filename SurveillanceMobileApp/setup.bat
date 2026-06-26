@echo off
REM Setup script for React Native Mobile App on Windows
echo ============================================
echo  Surveillance System - Mobile App Setup
echo ============================================
echo.

REM Check if Node.js is installed
echo [1/5] Checking Node.js installation...
node --version
if errorlevel 1 (
    echo ERROR: Node.js is not installed. Please install Node.js from https://nodejs.org
    exit /b 1
)
echo OK

REM Install dependencies
echo.
echo [2/5] Installing dependencies...
call npm install
if errorlevel 1 (
    echo ERROR: Failed to install dependencies
    exit /b 1
)
echo OK

REM Create .env file
echo.
echo [3/5] Creating .env configuration...
if not exist .env (
    copy .env.example .env
    echo CREATED: .env file (update with your backend URL)
) else (
    echo .env already exists
)
echo OK

REM Check Android SDK
echo.
echo [4/5] Checking Android SDK...
if exist "%ANDROID_HOME%" (
    echo Android SDK found at: %ANDROID_HOME%
) else (
    echo WARNING: ANDROID_HOME environment variable not set
    echo Please set ANDROID_HOME to your Android SDK path
)
echo OK

REM Summary
echo.
echo [5/5] Setup complete!
echo.
echo ============================================
echo NEXT STEPS:
echo ============================================
echo.
echo 1. Update .env file with your backend URL:
echo    - Edit: .env
echo    - Set: REACT_APP_API_URL=http://YOUR_IP:3000/api
echo.
echo 2. Run the development server:
echo    npm start
echo.
echo 3. In another terminal, run on Android:
echo    npm run android
echo.
echo 4. Or use Android Studio:
echo    - Open: android/ folder in Android Studio
echo    - Click: Run button
echo.
echo ============================================
pause
