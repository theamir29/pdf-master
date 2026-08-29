#!/bin/bash
# PDF Мастер — запуск на macOS и Linux
cd "$(dirname "$0")/.."
if [ ! -x venv/bin/python ]; then
  echo "Сначала выполните установку:  bash scripts/install_macos.sh"
  exit 1
fi
exec ./venv/bin/python desktop.py
