@echo off
cd /d "%~dp0web"
echo Cursor Custodian web version at http://localhost:8080
echo Press Ctrl+C to stop.
python -m http.server 8080
