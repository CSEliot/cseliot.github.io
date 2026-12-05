@echo off
setlocal
cd /d "%~dp0"
set PORT=8088

where py >nul 2>nul
if %ERRORLEVEL%==0 (
  echo Starting local server on http://localhost:%PORT% ...
  start "" "http://localhost:%PORT%/index.html"
  py -m http.server %PORT%
  exit /b 0
)

where python >nul 2>nul
if %ERRORLEVEL%==0 (
  echo Starting local server on http://localhost:%PORT% ...
  start "" "http://localhost:%PORT%/index.html"
  python -m http.server %PORT%
  exit /b 0
)

echo Python not found; opening index.html directly in your default browser.
start "" "%~dp0index.html"
