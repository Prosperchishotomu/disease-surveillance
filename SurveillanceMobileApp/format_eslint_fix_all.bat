@echo off
setlocal

REM Runs prettier+eslint auto-fixes for JavaScript/TypeScript files.
REM Note: This project has many formatting errors currently, so this is intended to get you to a clean build quickly.

npm run lint -- --fix

echo.
echo Lint fix completed. Run: npm run build or eas build after checking.
endlocal
pause

