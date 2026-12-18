@echo off
cd /d "%~dp0"
where py >nul 2>nul
if not errorlevel 1 (
  echo Open http://127.0.0.1:8080/ in your browser.
  py -3 -m http.server 8080 --bind 127.0.0.1
) else (
  echo Open http://127.0.0.1:8080/ in your browser.
  python -m http.server 8080 --bind 127.0.0.1
)
pause
