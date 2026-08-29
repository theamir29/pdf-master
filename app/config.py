"""Настройки, история задач и рабочие каталоги PDF Мастер."""
import json
import os
import time
import uuid
from pathlib import Path

APP_NAME = "PDF Master"
SUPPORT_DIR = Path.home() / "Library" / "Application Support" / APP_NAME
CACHE_DIR = Path.home() / "Library" / "Caches" / APP_NAME
UPLOADS_DIR = CACHE_DIR / "uploads"
SETTINGS_FILE = SUPPORT_DIR / "settings.json"
HISTORY_FILE = SUPPORT_DIR / "history.json"

DEFAULT_SETTINGS = {
    "lang": "ru",
    "output_dir": str(Path.home() / "Downloads" / "PDF Master"),
    "dark_mode": True,
    "compress_level": "recommended",
    "watermark_text": "КОНФИДЕНЦИАЛЬНО",
    "ocr_langs": ["rus", "eng"],
    "reveal_after": True,
    "pdfa_level": "2b",
}

for d in (SUPPORT_DIR, CACHE_DIR, UPLOADS_DIR):
    d.mkdir(parents=True, exist_ok=True)


def load_settings() -> dict:
    try:
        data = json.loads(SETTINGS_FILE.read_text("utf-8"))
    except Exception:
        data = {}
    merged = {**DEFAULT_SETTINGS, **data}
    return merged


def save_settings(data: dict) -> dict:
    cur = load_settings()
    cur.update({k: v for k, v in data.items() if k in DEFAULT_SETTINGS})
    SETTINGS_FILE.write_text(json.dumps(cur, ensure_ascii=False, indent=2), "utf-8")
    return cur


_tl = __import__("threading").local()


def set_output_override(path: Path | None) -> None:
    """Временная папка вывода для предпросмотра (в рамках текущего потока)."""
    _tl.override = str(path) if path else None


def output_dir() -> Path:
    ov = getattr(_tl, "override", None)
    p = Path(ov) if ov else Path(load_settings()["output_dir"]).expanduser()
    p.mkdir(parents=True, exist_ok=True)
    return p


def unique_path(directory: Path, name: str) -> Path:
    """out.pdf -> out (2).pdf если занято."""
    p = directory / name
    if not p.exists():
        return p
    stem, suffix = p.stem, p.suffix
    for i in range(2, 1000):
        p2 = directory / f"{stem} ({i}){suffix}"
        if not p2.exists():
            return p2
    return directory / f"{stem}-{uuid.uuid4().hex[:6]}{suffix}"


def new_workdir() -> Path:
    d = UPLOADS_DIR / uuid.uuid4().hex
    d.mkdir(parents=True, exist_ok=True)
    return d


def load_history() -> list:
    try:
        return json.loads(HISTORY_FILE.read_text("utf-8"))
    except Exception:
        return []


def add_history(entry: dict) -> None:
    hist = load_history()
    entry["id"] = uuid.uuid4().hex[:12]
    entry["ts"] = time.time()
    hist.insert(0, entry)
    HISTORY_FILE.write_text(json.dumps(hist[:500], ensure_ascii=False, indent=1), "utf-8")


def delete_history(entry_id: str | None) -> None:
    if entry_id is None:
        HISTORY_FILE.write_text("[]", "utf-8")
        return
    hist = [h for h in load_history() if h.get("id") != entry_id]
    HISTORY_FILE.write_text(json.dumps(hist, ensure_ascii=False, indent=1), "utf-8")


def cleanup_uploads(max_age_hours: float = 24) -> None:
    now = time.time()
    try:
        for d in UPLOADS_DIR.iterdir():
            try:
                if now - d.stat().st_mtime > max_age_hours * 3600:
                    import shutil
                    shutil.rmtree(d, ignore_errors=True)
            except OSError:
                pass
    except OSError:
        pass
