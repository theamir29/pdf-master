"""PDF Мастер — локальный сервер. Работает только на 127.0.0.1, без интернета."""
from __future__ import annotations

import json
import shutil
import subprocess
import time
import traceback
import uuid
from pathlib import Path

import pymupdf
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles

from . import config, env, ops

app = FastAPI(title="PDF Master", docs_url=None, redoc_url=None)

STATIC = Path(__file__).parent.parent / "static"

# id -> {"path": Path, "name": str}
FILES: dict[str, dict] = {}
# временные папки предпросмотра — держим только последние
_PREVIEW_DIRS: list[Path] = []

TOOL_NAMES_RU = {
    "merge": "Объединить PDF", "split": "Разделить PDF",
    "remove_pages": "Удалить страницы", "organize": "Организовать PDF",
    "compress": "Сжатие PDF", "repair": "Восстановить PDF", "ocr": "OCR PDF",
    "images_to_pdf": "Изображение в PDF", "office_to_pdf": "Office в PDF",
    "pdf_to_images": "PDF в JPG", "extract_images": "Извлечь изображения",
    "pdf_to_word": "PDF в Word", "pdf_to_text": "PDF в текст",
    "pdf_to_markdown": "PDF в Markdown", "html_to_pdf": "HTML в PDF",
    "pdf_to_pptx": "PDF в PowerPoint", "pdf_to_excel": "PDF в Excel",
    "pdf_to_pdfa": "PDF в PDF/A", "rotate": "Повернуть PDF",
    "page_numbers": "Номера страниц", "watermark": "Водяной знак",
    "crop": "Обрезка PDF", "edit": "Редактировать PDF", "metadata": "Метаданные",
    "protect": "Защитить PDF", "unlock": "Разблокировать PDF",
    "sign": "Подписать PDF", "redact": "Скрыть данные", "compare": "Сравнение PDF",
    "flatten": "Свести PDF",
}

# Медленные операции: для предпросмотра берём только первые страницы
SLOW_TOOLS = {"ocr", "pdf_to_word", "pdf_to_pptx", "pdf_to_excel", "pdf_to_pdfa",
              "pdf_to_markdown", "compare", "pdf_to_text"}
PREVIEW_TRIM_PAGES = 2
RENDERABLE = {".pdf", ".jpg", ".jpeg", ".png", ".tif", ".tiff", ".bmp", ".gif", ".webp"}
TEXTUAL = {".txt", ".md", ".csv"}
OFFICE_OUT = {".docx", ".xlsx", ".pptx", ".doc", ".xls", ".ppt", ".odt", ".ods", ".odp"}


@app.get("/")
def index():
    return FileResponse(STATIC / "index.html")


@app.get("/api/health")
def health():
    return {"ok": True}


@app.get("/api/deps")
def deps():
    """Какие внешние движки найдены — показываем в Настройках."""
    return {"deps": env.dependencies(), "system": env.system_info(),
            "ocr_langs": env.ocr_languages()}


def _register(path: Path) -> str:
    fid = uuid.uuid4().hex[:16]
    FILES[fid] = {"path": path, "name": path.name}
    return fid


@app.post("/api/upload")
async def upload(files: list[UploadFile] = File(...)):
    workdir = config.new_workdir()
    result = []
    for uf in files:
        fid = uuid.uuid4().hex[:16]
        safe_name = Path(uf.filename or "file").name
        (workdir / fid).mkdir(exist_ok=True)
        dest = workdir / fid / safe_name
        dest.write_bytes(await uf.read())
        info = {"id": fid, "name": safe_name, "size": dest.stat().st_size,
                "pages": None, "encrypted": False}
        if safe_name.lower().endswith(".pdf"):
            try:
                with pymupdf.open(str(dest)) as d:
                    if d.needs_pass:
                        info["encrypted"] = True
                    else:
                        info["pages"] = d.page_count
                        r = d[0].rect
                        info["page_w"], info["page_h"] = r.width, r.height
            except Exception:
                info["pages"] = None
        elif dest.suffix.lower() in RENDERABLE:
            info["pages"] = 1
        FILES[fid] = {"path": dest, "name": safe_name}
        result.append(info)
    return {"files": result}


def _file(fid: str) -> Path:
    entry = FILES.get(fid)
    if not entry or not entry["path"].exists():
        raise HTTPException(404, "Файл не найден — загрузите заново")
    return entry["path"]


@app.get("/api/thumb/{fid}")
def thumb(fid: str, page: int = 0, w: int = 200, password: str = ""):
    path = _file(fid)
    try:
        doc = pymupdf.open(str(path))
        if doc.needs_pass:
            doc.authenticate(password)
        page_obj = doc[min(page, doc.page_count - 1)]
        scale = max(0.05, min(w / page_obj.rect.width, 6))
        pix = page_obj.get_pixmap(matrix=pymupdf.Matrix(scale, scale))
        data = pix.tobytes("png")
        doc.close()
        return Response(content=data, media_type="image/png",
                        headers={"Cache-Control": "public, max-age=60"})
    except Exception as e:
        raise HTTPException(400, f"Не удалось отрисовать страницу: {e}")


@app.get("/api/pageinfo/{fid}")
def pageinfo(fid: str, page: int = 0):
    path = _file(fid)
    with pymupdf.open(str(path)) as doc:
        p = doc[min(page, doc.page_count - 1)]
        return {"w": p.rect.width, "h": p.rect.height, "pages": doc.page_count,
                "rotation": p.rotation}


@app.get("/api/metadata/{fid}")
def get_metadata(fid: str):
    path = _file(fid)
    with pymupdf.open(str(path)) as doc:
        return {"metadata": doc.metadata or {}}


def _describe(p: Path, workdir: Path, for_preview: bool) -> dict:
    """Описание готового файла для интерфейса: миниатюры, текст или список содержимого."""
    suffix = p.suffix.lower()
    info: dict = {"name": p.name, "path": str(p), "size": p.stat().st_size,
                  "kind": "other", "id": None, "pages": None}
    try:
        if suffix == ".pdf":
            with pymupdf.open(str(p)) as d:
                if d.needs_pass:                       # результат «Защитить PDF»
                    info["kind"] = "encrypted"
                    return info
                info["kind"] = "pdf"
                info["pages"] = d.page_count
                head = d[0].get_text().strip()
                if head:
                    info["text_head"] = head[:400]
            info["id"] = _register(p)
        elif suffix in RENDERABLE:
            info["kind"] = "image"
            info["pages"] = 1
            info["id"] = _register(p)
        elif suffix in TEXTUAL:
            info["kind"] = "text"
            info["text"] = p.read_text("utf-8", errors="replace")[:2500]
        elif suffix == ".zip":
            import zipfile
            info["kind"] = "zip"
            with zipfile.ZipFile(p) as z:
                names = z.namelist()
            info["entries"] = names[:14]
            info["count"] = len(names)
        elif suffix in OFFICE_OUT:
            info["kind"] = "office"
            rendered = ops.render_to_pdf(p, workdir / "render") if for_preview else None
            if rendered:
                with pymupdf.open(str(rendered)) as d:
                    info["pages"] = d.page_count
                info["id"] = _register(rendered)
    except Exception:
        pass
    return info


@app.post("/api/run/{tool}")
async def run_tool(tool: str,
                   payload: str = Form(...),
                   asset: UploadFile | None = File(None)):
    if tool not in ops.TOOLS:
        raise HTTPException(404, "Неизвестный инструмент")
    data = json.loads(payload)
    file_ids = data.get("files", [])
    options = data.get("options", {})
    paths = [_file(fid) for fid in file_ids]
    if not paths and tool != "html_to_pdf":
        raise HTTPException(400, "Не выбраны файлы")

    extra = {}
    if asset is not None:
        workdir = config.new_workdir()
        apath = workdir / (Path(asset.filename or "asset.png").name)
        apath.write_bytes(await asset.read())
        extra["asset"] = apath

    t0 = time.time()
    try:
        fn = ops.TOOLS[tool]
        if tool in ops.TOOLS_WITH_ASSET:
            outputs = fn(paths, options, extra_files=extra)
        else:
            outputs = fn(paths, options)
    except ValueError as e:
        return JSONResponse(status_code=422, content={"error": str(e)})
    except subprocess.TimeoutExpired:
        return JSONResponse(status_code=504, content={
            "error": "Обработка заняла слишком много времени и была прервана. "
                     "Попробуйте файл поменьше или другие настройки."})
    except Exception as e:
        traceback.print_exc()
        return JSONResponse(status_code=500, content={"error": f"Ошибка: {e}"})

    render_dir = config.new_workdir()
    out_info = [_describe(p, render_dir, for_preview=False) for p in outputs]
    total = sum(o["size"] for o in out_info)
    config.add_history({
        "tool": tool, "tool_ru": TOOL_NAMES_RU.get(tool, tool),
        "n_files": len(paths), "outputs": [{"name": o["name"], "path": o["path"],
                                            "size": o["size"]} for o in out_info],
        "size": total, "duration": round(time.time() - t0, 1), "status": "ok",
    })
    if config.load_settings().get("reveal_after") and out_info:
        env.reveal(Path(out_info[0]["path"]))
    return {"outputs": out_info, "duration": round(time.time() - t0, 1),
            "in_size": sum(p.stat().st_size for p in paths)}


def _trim_inputs(paths: list[Path], workdir: Path) -> tuple[list[Path], bool]:
    """Для медленных операций оставляем первые страницы — предпросмотр готовится быстро."""
    trimmed = False
    result = []
    for p in paths:
        if p.suffix.lower() != ".pdf":
            result.append(p)
            continue
        try:
            with pymupdf.open(str(p)) as src:
                if src.page_count <= PREVIEW_TRIM_PAGES:
                    result.append(p)
                    continue
                short = pymupdf.open()
                short.insert_pdf(src, from_page=0, to_page=PREVIEW_TRIM_PAGES - 1)
                dest = workdir / ("trim_" + p.name)
                short.save(str(dest))
                short.close()
            result.append(dest)
            trimmed = True
        except Exception:
            result.append(p)
    return result, trimmed


@app.post("/api/preview/{tool}")
async def preview_tool(tool: str,
                       payload: str = Form(...),
                       asset: UploadFile | None = File(None)):
    """Выполняет инструмент во временную папку и отдаёт то, что получится в итоге."""
    if tool not in ops.TOOLS:
        raise HTTPException(404, "Неизвестный инструмент")
    data = json.loads(payload)
    options = dict(data.get("options") or {})
    paths = [_file(fid) for fid in data.get("files", [])]
    if not paths and tool != "html_to_pdf":
        raise HTTPException(400, "Не выбраны файлы")

    workdir = config.new_workdir()
    _PREVIEW_DIRS.append(workdir)
    while len(_PREVIEW_DIRS) > 10:                      # чистим старые предпросмотры
        shutil.rmtree(_PREVIEW_DIRS.pop(0), ignore_errors=True)

    if tool == "split":
        options["zip"] = False
    if tool == "pdf_to_images" and not options.get("pages"):
        options["pages"] = "1-3"

    trimmed = False
    if tool in SLOW_TOOLS:
        paths, trimmed = _trim_inputs(paths, workdir)

    extra = {}
    if asset is not None:
        apath = workdir / (Path(asset.filename or "asset.png").name)
        apath.write_bytes(await asset.read())
        extra["asset"] = apath

    t0 = time.time()
    config.set_output_override(workdir)
    try:
        fn = ops.TOOLS[tool]
        if tool in ops.TOOLS_WITH_ASSET:
            outputs = fn(paths, options, extra_files=extra)
        else:
            outputs = fn(paths, options)
    except ValueError as e:
        return JSONResponse(status_code=422, content={"error": str(e)})
    except subprocess.TimeoutExpired:
        return JSONResponse(status_code=504, content={
            "error": "Обработка заняла слишком много времени и была прервана. "
                     "Попробуйте файл поменьше или другие настройки."})
    except Exception as e:
        return JSONResponse(status_code=500, content={"error": f"Ошибка: {e}"})
    finally:
        config.set_output_override(None)

    res = [_describe(p, workdir, for_preview=True) for p in outputs[:6]]
    for r in res:
        r.pop("path", None)                            # временный путь наружу не отдаём
    return {"outputs": res, "more": max(0, len(outputs) - 6),
            "in_size": sum(x.stat().st_size for x in paths),
            "trimmed": trimmed, "trim_pages": PREVIEW_TRIM_PAGES,
            "duration": round(time.time() - t0, 1)}


@app.post("/api/reveal")
async def reveal(body: dict):
    p = Path(body.get("path", ""))
    if p.exists():
        env.reveal(p)
        return {"ok": True}
    raise HTTPException(404, "Файл не найден")


@app.post("/api/openfile")
async def openfile(body: dict):
    p = Path(body.get("path", ""))
    if p.exists():
        env.open_file(p)
        return {"ok": True}
    raise HTTPException(404, "Файл не найден")


@app.post("/api/choose_dir")
def choose_dir():
    return {"dir": env.choose_directory("Выберите папку для готовых файлов")}


@app.get("/api/settings")
def get_settings():
    return config.load_settings()


@app.post("/api/settings")
async def set_settings(body: dict):
    return config.save_settings(body)


@app.get("/api/history")
def history():
    return {"history": config.load_history()}


@app.delete("/api/history")
def clear_history():
    config.delete_history(None)
    return {"ok": True}


@app.delete("/api/history/{entry_id}")
def delete_history_entry(entry_id: str):
    config.delete_history(entry_id)
    return {"ok": True}


app.mount("/static", StaticFiles(directory=str(STATIC)), name="static")

config.cleanup_uploads()
