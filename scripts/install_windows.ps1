# PDF Мастер — установка на Windows одной командой.
# Запуск в PowerShell:  powershell -ExecutionPolicy Bypass -File scripts\install_windows.ps1

$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)
$Root = (Get-Location).Path
Write-Host "PDF Мастер — установка в $Root`n" -ForegroundColor Cyan

function Have($name) { return [bool](Get-Command $name -ErrorAction SilentlyContinue) }

# ── 1. Python ────────────────────────────────────────────────
if (-not (Have "python")) {
  Write-Host "[1/5] Ставлю Python…" -ForegroundColor Yellow
  winget install --id Python.Python.3.12 -e --accept-source-agreements --accept-package-agreements
  Write-Host "Python установлен. Закройте это окно, откройте PowerShell заново и запустите скрипт ещё раз." -ForegroundColor Green
  exit 0
}

# ── 2. Движки для PDF ───────────────────────────────────────
Write-Host "[2/5] Проверяю движки для работы с PDF…" -ForegroundColor Yellow

if (-not (Get-Command gswin64c -ErrorAction SilentlyContinue) -and
    -not (Test-Path "C:\Program Files\gs")) {
  Write-Host "  • Ghostscript (сжатие PDF, PDF/A)"
  winget install --id ArtifexSoftware.GhostScript -e --accept-package-agreements --accept-source-agreements
}

if (-not (Test-Path "C:\Program Files\Tesseract-OCR\tesseract.exe") -and
    -not (Have "tesseract")) {
  Write-Host "  • Tesseract OCR (распознавание текста)"
  winget install --id UB-Mannheim.TesseractOCR -e --accept-package-agreements --accept-source-agreements
}

if (-not (Test-Path "C:\Program Files\LibreOffice\program\soffice.exe")) {
  Write-Host "  • LibreOffice (Word, Excel, PowerPoint → PDF)"
  winget install --id TheDocumentFoundation.LibreOffice -e --accept-package-agreements --accept-source-agreements
}

# ── 3. Библиотеки Python ────────────────────────────────────
Write-Host "[3/5] Создаю окружение Python и ставлю библиотеки…" -ForegroundColor Yellow
python -m venv venv
& .\venv\Scripts\python.exe -m pip install --upgrade pip --quiet
& .\venv\Scripts\pip.exe install -r requirements.txt --quiet

# ── 4. Ярлык на рабочем столе и в меню «Пуск» ───────────────
Write-Host "[4/5] Создаю ярлыки…" -ForegroundColor Yellow
$icon = Join-Path $Root "assets\icon.ico"
$targets = @(
  [Environment]::GetFolderPath("Desktop"),
  (Join-Path $env:APPDATA "Microsoft\Windows\Start Menu\Programs")
)
$shell = New-Object -ComObject WScript.Shell
foreach ($dir in $targets) {
  $lnk = $shell.CreateShortcut((Join-Path $dir "PDF Мастер.lnk"))
  $lnk.TargetPath = Join-Path $Root "venv\Scripts\pythonw.exe"
  $lnk.Arguments = "desktop.py"
  $lnk.WorkingDirectory = $Root
  if (Test-Path $icon) { $lnk.IconLocation = $icon }
  $lnk.Description = "PDF Мастер — работа с PDF без интернета"
  $lnk.Save()
}

# ── 5. Проверка ─────────────────────────────────────────────
Write-Host "[5/5] Проверяю компоненты…" -ForegroundColor Yellow
& .\venv\Scripts\python.exe -c "from app import env; [print(('  OK  ' if d['ok'] else ' НЕТ  ') + d['name']) for d in env.dependencies()]"

Write-Host "`nГотово. Ярлык «PDF Мастер» на рабочем столе и в меню «Пуск»." -ForegroundColor Green
Write-Host "Или из командной строки:  .\venv\Scripts\python.exe desktop.py"
