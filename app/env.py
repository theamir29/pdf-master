"""Кроссплатформенный слой: поиск внешних движков, шрифтов и действия ОС.

Поддерживаются macOS, Windows и Linux. Модуль ничего не скачивает из сети —
только ищет то, что уже установлено на компьютере.
"""
from __future__ import annotations

import functools
import os
import platform
import re
import shutil
import subprocess
import sys
from pathlib import Path

IS_MAC = sys.platform == "darwin"
IS_WIN = sys.platform.startswith("win")
IS_LINUX = not IS_MAC and not IS_WIN

# Скрывает чёрное окно консоли при запуске утилит в Windows
CREATE_NO_WINDOW = 0x08000000 if IS_WIN else 0


def run_flags() -> dict:
    return {"creationflags": CREATE_NO_WINDOW} if IS_WIN else {}


def _first_existing(paths: list[str]) -> str | None:
    for p in paths:
        if p and Path(p).exists():
            return p
    return None


def _usable(path: str | None) -> str | None:
    """Отсеивает «висячие» ярлыки: скрипт-обёртку, чья программа удалена.

    Такое остаётся, например, после удаления LibreOffice.app мимо Homebrew.
    """
    if not path:
        return None
    p = Path(path)
    if not p.exists():
        return None
    try:
        if p.stat().st_size < 4096:
            head = p.read_bytes()[:2]
            if head == b"#!":                      # это shell-обёртка
                text = p.read_text("utf-8", errors="ignore")
                for m in re.finditer(r'["\']?(/(?:[^"\'\n]+))["\']?', text):
                    target = m.group(1).strip().strip('"\'')
                    if target.startswith("/") and " " not in target[:1]:
                        if target.endswith(("soffice", "gs", "tesseract")) and not Path(target).exists():
                            return None
    except OSError:
        return None
    return path


def _glob_first(pattern_root: str, pattern: str) -> str | None:
    root = Path(pattern_root)
    if not root.exists():
        return None
    hits = sorted(root.glob(pattern), reverse=True)
    return str(hits[0]) if hits else None


# ─────────────────────────── Внешние движки ───────────────────────────

@functools.lru_cache(maxsize=None)
def ghostscript() -> str | None:
    """Ghostscript — сжатие PDF и PDF/A."""
    if IS_WIN:
        return (shutil.which("gswin64c") or shutil.which("gswin32c")
                or _glob_first(r"C:\Program Files\gs", r"*\bin\gswin64c.exe")
                or _glob_first(r"C:\Program Files (x86)\gs", r"*\bin\gswin32c.exe"))
    return _usable(shutil.which("gs")) or _first_existing([
        "/opt/homebrew/bin/gs", "/usr/local/bin/gs", "/usr/bin/gs"])


@functools.lru_cache(maxsize=None)
def soffice() -> str | None:
    """LibreOffice — конвертация Office ↔ PDF."""
    if IS_WIN:
        return (shutil.which("soffice") or _first_existing([
            r"C:\Program Files\LibreOffice\program\soffice.exe",
            r"C:\Program Files (x86)\LibreOffice\program\soffice.exe"]))
    if IS_MAC:
        return _first_existing([
            "/Applications/LibreOffice.app/Contents/MacOS/soffice",
            str(Path.home() / "Applications/LibreOffice.app/Contents/MacOS/soffice"),
        ]) or _usable(shutil.which("soffice"))
    return _usable(shutil.which("soffice")) or _usable(shutil.which("libreoffice"))


@functools.lru_cache(maxsize=None)
def browser() -> str | None:
    """Chrome/Edge в headless-режиме — конвертация HTML в PDF."""
    if IS_WIN:
        return _first_existing([
            r"C:\Program Files\Google\Chrome\Application\chrome.exe",
            r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
            r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
            r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        ]) or shutil.which("chrome") or shutil.which("msedge")
    if IS_MAC:
        return _first_existing([
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            "/Applications/Chromium.app/Contents/MacOS/Chromium",
            "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
            "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
        ])
    return (shutil.which("google-chrome") or shutil.which("chromium")
            or shutil.which("chromium-browser") or shutil.which("microsoft-edge"))


@functools.lru_cache(maxsize=None)
def tesseract() -> str | None:
    """Tesseract — распознавание текста (OCR)."""
    if IS_WIN:
        return shutil.which("tesseract") or _first_existing([
            r"C:\Program Files\Tesseract-OCR\tesseract.exe",
            r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe"])
    return _usable(shutil.which("tesseract")) or _first_existing([
        "/opt/homebrew/bin/tesseract", "/usr/local/bin/tesseract", "/usr/bin/tesseract"])


def ocrmypdf_cmd() -> list[str]:
    """OCRmyPDF запускается как модуль текущего интерпретатора — работает везде."""
    return [sys.executable, "-m", "ocrmypdf"]


def subprocess_env() -> dict:
    """PATH с каталогами найденных движков — нужно OCRmyPDF, который зовёт gs и tesseract."""
    env = os.environ.copy()
    extra = [str(Path(p).parent) for p in (ghostscript(), tesseract(), soffice()) if p]
    if extra:
        env["PATH"] = os.pathsep.join(extra + [env.get("PATH", "")])
    return env


def ocr_languages() -> list[str]:
    """Языковые пакеты, реально установленные для Tesseract."""
    exe = tesseract()
    if not exe:
        return []
    try:
        r = subprocess.run([exe, "--list-langs"], capture_output=True, text=True,
                           timeout=20, env=subprocess_env(), **run_flags())
        langs = [ln.strip() for ln in r.stdout.splitlines()[1:] if ln.strip()]
        return [x for x in langs if "/" not in x and x != "osd"]
    except Exception:
        return []


# ─────────────────────────── Шрифты ───────────────────────────

_FONT_DIRS = ([
    "/System/Library/Fonts/Supplemental", "/System/Library/Fonts",
    "/Library/Fonts", str(Path.home() / "Library/Fonts"),
] if IS_MAC else [
    r"C:\Windows\Fonts", str(Path.home() / "AppData/Local/Microsoft/Windows/Fonts"),
] if IS_WIN else [
    "/usr/share/fonts", "/usr/local/share/fonts", str(Path.home() / ".fonts"),
])

# Для каждого семейства — варианты имён файлов в разных ОС
FONT_FAMILIES: dict[str, dict[str, list[str]]] = {
    "arial": {
        "": ["Arial.ttf", "arial.ttf", "LiberationSans-Regular.ttf", "DejaVuSans.ttf"],
        "bold": ["Arial Bold.ttf", "arialbd.ttf", "LiberationSans-Bold.ttf", "DejaVuSans-Bold.ttf"],
        "italic": ["Arial Italic.ttf", "ariali.ttf", "LiberationSans-Italic.ttf", "DejaVuSans-Oblique.ttf"],
    },
    "times": {
        "": ["Times New Roman.ttf", "times.ttf", "LiberationSerif-Regular.ttf", "DejaVuSerif.ttf"],
        "bold": ["Times New Roman Bold.ttf", "timesbd.ttf", "LiberationSerif-Bold.ttf", "DejaVuSerif-Bold.ttf"],
        "italic": ["Times New Roman Italic.ttf", "timesi.ttf", "LiberationSerif-Italic.ttf"],
    },
    "courier": {
        "": ["Courier New.ttf", "cour.ttf", "LiberationMono-Regular.ttf", "DejaVuSansMono.ttf"],
        "bold": ["Courier New Bold.ttf", "courbd.ttf", "LiberationMono-Bold.ttf"],
        "italic": ["Courier New Italic.ttf", "couri.ttf", "LiberationMono-Italic.ttf"],
    },
    "verdana": {
        "": ["Verdana.ttf", "verdana.ttf", "DejaVuSans.ttf"],
        "bold": ["Verdana Bold.ttf", "verdanab.ttf", "DejaVuSans-Bold.ttf"],
        "italic": ["Verdana Italic.ttf", "verdanai.ttf"],
    },
    "georgia": {
        "": ["Georgia.ttf", "georgia.ttf", "DejaVuSerif.ttf"],
        "bold": ["Georgia Bold.ttf", "georgiab.ttf", "DejaVuSerif-Bold.ttf"],
        "italic": ["Georgia Italic.ttf", "georgiai.ttf"],
    },
}


@functools.lru_cache(maxsize=256)
def font_file(family: str = "arial", style: str = "") -> str | None:
    """Путь к TTF с кириллицей. Ищет запрошенный стиль, затем обычный, затем любой запасной."""
    fam = FONT_FAMILIES.get(family, FONT_FAMILIES["arial"])
    for names in (fam.get(style) or [], fam.get("") or [], FONT_FAMILIES["arial"][""]):
        for name in names:
            for d in _FONT_DIRS:
                p = Path(d) / name
                if p.exists():
                    return str(p)
            # в Linux шрифты лежат во вложенных папках
            for d in _FONT_DIRS:
                hit = _glob_first(d, f"**/{name}")
                if hit:
                    return hit
    return None


# ─────────────────────────── Действия ОС ───────────────────────────

def reveal(path: Path) -> None:
    """Показать файл в Finder / Проводнике / файловом менеджере."""
    p = str(path)
    try:
        if IS_MAC:
            subprocess.Popen(["open", "-R", p])
        elif IS_WIN:
            subprocess.Popen(["explorer", "/select,", os.path.normpath(p)])
        else:
            subprocess.Popen(["xdg-open", str(Path(p).parent)])
    except OSError:
        pass


def open_file(path: Path) -> None:
    """Открыть файл в программе по умолчанию."""
    p = str(path)
    try:
        if IS_MAC:
            subprocess.Popen(["open", p])
        elif IS_WIN:
            os.startfile(p)  # type: ignore[attr-defined]
        else:
            subprocess.Popen(["xdg-open", p])
    except OSError:
        pass


def choose_directory(prompt: str = "Выберите папку") -> str | None:
    """Нативный диалог выбора папки."""
    try:
        if IS_MAC:
            script = f'POSIX path of (choose folder with prompt "{prompt}")'
            r = subprocess.run(["osascript", "-e", script], capture_output=True,
                               text=True, timeout=180)
            if r.returncode == 0 and r.stdout.strip():
                return r.stdout.strip()
            return None
        if IS_WIN:
            ps = ("Add-Type -AssemblyName System.Windows.Forms;"
                  "$d=New-Object System.Windows.Forms.FolderBrowserDialog;"
                  f"$d.Description='{prompt}';"
                  "if($d.ShowDialog() -eq 'OK'){$d.SelectedPath}")
            r = subprocess.run(["powershell", "-NoProfile", "-STA", "-Command", ps],
                               capture_output=True, text=True, timeout=180, **run_flags())
            out = r.stdout.strip()
            return out or None
        for tool in (["zenity", "--file-selection", "--directory", f"--title={prompt}"],
                     ["kdialog", "--getexistingdirectory", str(Path.home())]):
            if shutil.which(tool[0]):
                r = subprocess.run(tool, capture_output=True, text=True, timeout=180)
                if r.returncode == 0 and r.stdout.strip():
                    return r.stdout.strip()
        return None
    except Exception:
        return None


# ─────────────────────────── Диагностика ───────────────────────────

def dependencies() -> list[dict]:
    """Что установлено, а что нет — показывается в Настройках."""
    langs = ocr_languages()
    items = [
        {"key": "ghostscript", "name": "Ghostscript",
         "what": "Сжатие PDF и формат PDF/A", "path": ghostscript(),
         "install": "brew install ghostscript" if IS_MAC else
                    "winget install ArtifexSoftware.GhostScript" if IS_WIN else
                    "sudo apt install ghostscript"},
        {"key": "tesseract", "name": "Tesseract OCR",
         "what": "Распознавание текста в сканах", "path": tesseract(),
         "extra": ("Языки: " + ", ".join(langs)) if langs else "",
         "install": "brew install tesseract tesseract-lang" if IS_MAC else
                    "winget install UB-Mannheim.TesseractOCR" if IS_WIN else
                    "sudo apt install tesseract-ocr tesseract-ocr-rus"},
        {"key": "libreoffice", "name": "LibreOffice",
         "what": "Word, Excel, PowerPoint → PDF", "path": soffice(),
         "install": "brew install --cask libreoffice" if IS_MAC else
                    "winget install TheDocumentFoundation.LibreOffice" if IS_WIN else
                    "sudo apt install libreoffice"},
        {"key": "browser", "name": "Chrome или Edge",
         "what": "HTML и сайты → PDF", "path": browser(),
         "install": "Установите Google Chrome" if not IS_WIN else
                    "winget install Google.Chrome"},
    ]
    for it in items:
        it["ok"] = bool(it["path"])
    return items


def system_info() -> dict:
    return {"os": platform.system(), "release": platform.release(),
            "python": platform.python_version(), "arch": platform.machine()}
