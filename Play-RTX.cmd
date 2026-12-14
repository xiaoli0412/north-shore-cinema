@echo off
setlocal DisableDelayedExpansion
set "CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" set "CHROME=%LocalAppData%\Google\Chrome\Application\chrome.exe"
if not exist "%CHROME%" (
  echo Google Chrome was not found. Open index.html in Edge or Chrome instead.
  pause
  exit /b 1
)
set "PAGE=%~dp0index.html"
if not exist "%PAGE%" exit /b 2
set "URL=file:///%PAGE:\=/%"
set "OPT=--force-high-performance-gpu --enable-gpu --enable-webgl --disable-background-networking --disable-sync --no-first-run --no-default-browser-check --disk-cache-size=16777216"
if /i "%~1"=="--verify" (
  "%CHROME%" %OPT% --user-data-dir="%TEMP%\North-Shore-Game-GPU-Check" --headless=new --dump-dom --window-size=1920,1080 --virtual-time-budget=1700 "%URL%"
  exit /b
)
start "" "%CHROME%" %OPT% --user-data-dir="%TEMP%\North-Shore-Game-GPU-View" --app="%URL%"
endlocal