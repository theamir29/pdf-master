"""PDF Мастер — запуск в отдельном окне (pywebview + локальный сервер).

Работает на macOS, Windows и Linux. Сервер слушает только 127.0.0.1.
"""
from __future__ import annotations

import socket
import sys
import threading
import time
import urllib.request
from pathlib import Path

import uvicorn

APP_NAMES = {"ru": "PDF Мастер", "en": "PDF Master"}


def app_name() -> str:
    """Название окна на языке, выбранном в настройках."""
    try:
        from app import config
        return APP_NAMES.get(config.load_settings().get("lang", "ru"), APP_NAMES["ru"])
    except Exception:
        return APP_NAMES["ru"]


ROOT = Path(__file__).resolve().parent
ICON_PNG = ROOT / "assets" / "icon_1024.png"
ICON_ICO = ROOT / "assets" / "icon.ico"


def free_port(preferred: int = 8765) -> int:
    for port in (preferred, 0):
        try:
            with socket.socket() as s:
                s.bind(("127.0.0.1", port))
                return s.getsockname()[1]
        except OSError:
            continue
    return 0


def macos_branding() -> None:
    """Имя в строке меню и иконка в Dock вместо стандартного «Python»."""
    if sys.platform != "darwin":
        return
    try:
        from Foundation import NSBundle
        info = NSBundle.mainBundle().infoDictionary()
        if info is not None:
            info["CFBundleName"] = app_name()
            info["CFBundleDisplayName"] = app_name()
    except Exception:
        pass
    try:
        from AppKit import NSApplication, NSImage
        if ICON_PNG.exists():
            image = NSImage.alloc().initWithContentsOfFile_(str(ICON_PNG))
            if image:
                NSApplication.sharedApplication().setApplicationIconImage_(image)
    except Exception:
        pass


def main() -> None:
    port = free_port()
    url = f"http://127.0.0.1:{port}"

    def serve():
        uvicorn.run("app.main:app", host="127.0.0.1", port=port, log_level="warning")

    threading.Thread(target=serve, daemon=True).start()

    for _ in range(150):
        try:
            urllib.request.urlopen(url + "/api/health", timeout=0.3)
            break
        except Exception:
            time.sleep(0.1)

    macos_branding()
    try:
        import webview
        window = webview.create_window(app_name(), url, width=1360, height=900,
                                       min_size=(1000, 640))
        if sys.platform.startswith("win") and ICON_ICO.exists():
            try:
                webview.start(func=macos_branding, icon=str(ICON_ICO))
                return
            except TypeError:                       # старая версия pywebview
                pass
        webview.start(func=macos_branding)
    except Exception as e:
        print(f"Окно не открылось ({e}); открываю в браузере: {url}")
        import webbrowser
        webbrowser.open(url)
        while True:
            time.sleep(3600)


if __name__ == "__main__":
    import os
    os.chdir(ROOT)
    sys.path.insert(0, str(ROOT))
    main()
