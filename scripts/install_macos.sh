#!/bin/bash
# PDF Мастер — установка на macOS одной командой.
# Запуск:  bash scripts/install_macos.sh
set -e

cd "$(dirname "$0")/.."
ROOT="$(pwd)"
echo "PDF Мастер — установка в $ROOT"
echo

# ── 1. Homebrew ───────────────────────────────────────────────
if ! command -v brew >/dev/null 2>&1; then
  echo "Не найден Homebrew — менеджер программ для macOS."
  echo "Установите его командой с https://brew.sh и запустите этот скрипт снова."
  exit 1
fi

# ── 2. Движки для PDF ────────────────────────────────────────
echo "[1/4] Ставлю движки: Ghostscript, Tesseract (распознавание текста), qpdf…"
brew list ghostscript      >/dev/null 2>&1 || brew install ghostscript
brew list tesseract        >/dev/null 2>&1 || brew install tesseract
brew list tesseract-lang   >/dev/null 2>&1 || brew install tesseract-lang
brew list qpdf             >/dev/null 2>&1 || brew install qpdf

echo "[2/4] Проверяю LibreOffice (нужен для Word/Excel/PowerPoint → PDF)…"
if [ ! -x "/Applications/LibreOffice.app/Contents/MacOS/soffice" ]; then
  brew install --cask libreoffice
fi

# ── 3. Python и библиотеки ───────────────────────────────────
echo "[3/4] Создаю окружение Python и ставлю библиотеки…"
PY="$(command -v python3.13 || command -v python3.12 || command -v python3)"
"$PY" -m venv venv
./venv/bin/pip install --upgrade pip --quiet
./venv/bin/pip install -r requirements.txt --quiet

# ── 4. Приложение в «Программы» ──────────────────────────────
echo "[4/4] Собираю приложение «PDF Мастер»…"
bash scripts/make_macos_app.sh

echo
echo "Готово. Приложение лежит в папке «Программы» — запускайте из Launchpad."
echo "Или из терминала:  ./venv/bin/python desktop.py"
