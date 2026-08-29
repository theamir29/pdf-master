@echo off
rem PDF Мастер — запуск на Windows
cd /d "%~dp0.."
if not exist venv\Scripts\pythonw.exe (
  echo Сначала выполните установку:
  echo   powershell -ExecutionPolicy Bypass -File scripts\install_windows.ps1
  pause
  exit /b 1
)
start "" venv\Scripts\pythonw.exe desktop.py
