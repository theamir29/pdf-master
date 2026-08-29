"""Все операции PDF Мастер: организация, оптимизация, конвертация, редактирование, защита.

Каждая функция принимает список входных файлов и словарь опций,
возвращает список путей к готовым файлам в папке вывода.
"""
from __future__ import annotations

import io
import os
import re
import shutil
import subprocess
import zipfile
from pathlib import Path

import pymupdf
import pikepdf
from PIL import Image, ImageChops, ImageDraw

from . import config, env, i18n
from .i18n import Err, t

try:
    import pillow_heif
    pillow_heif.register_heif_opener()
except ImportError:
    pass


def _require(path: str | None, name: str, hint_key: str) -> str:
    if not path:
        raise Err("err.engine_missing", name=name, hint=t(hint_key))
    return path


def _gs() -> str:
    return _require(env.ghostscript(), "Ghostscript", "hint.ghostscript")


def _soffice() -> str:
    return _require(env.soffice(), "LibreOffice", "hint.libreoffice")


def _run(cmd: list[str], timeout: int = 1800, check: bool = True):
    """Единая точка запуска утилит: общий PATH и без мигающих окон в Windows."""
    return subprocess.run(cmd, capture_output=True, check=check, timeout=timeout,
                          env=env.subprocess_env(), **env.run_flags())


def _font_file(bold: bool = False, family: str = "arial", style: str = "") -> str | None:
    if bold and not style:
        style = "bold"
    return env.font_file(family, style)


def _out(name: str) -> Path:
    return config.unique_path(config.output_dir(), name)


def _save(doc: pymupdf.Document, path: Path) -> Path:
    doc.save(str(path), garbage=3, deflate=True)
    doc.close()
    return path


def parse_ranges(spec: str, n_pages: int) -> list[int]:
    """'1-3,5,7-' -> [0,1,2,4,6..n-1] (индексы с нуля)."""
    pages: list[int] = []
    spec = (spec or "").strip()
    if not spec:
        return list(range(n_pages))
    for chunk in spec.split(","):
        chunk = chunk.strip()
        if not chunk:
            continue
        m = re.match(r"^(\d*)\s*-\s*(\d*)$", chunk)
        if m:
            a = int(m.group(1)) if m.group(1) else 1
            b = int(m.group(2)) if m.group(2) else n_pages
        elif chunk.isdigit():
            a = b = int(chunk)
        else:
            continue
        for p in range(max(1, a), min(n_pages, b) + 1):
            if p - 1 not in pages:
                pages.append(p - 1)
    return pages or list(range(n_pages))


# ─────────────────────────── ОРГАНИЗАЦИЯ ───────────────────────────

def merge(files: list[Path], opt: dict) -> list[Path]:
    out_doc = pymupdf.open()
    for f in files:
        with pymupdf.open(str(f)) as src:
            out_doc.insert_pdf(src)
    name = opt.get("filename") or i18n.part("merged_file")
    return [_save(out_doc, _out(name))]


def split(files: list[Path], opt: dict) -> list[Path]:
    f = files[0]
    src = pymupdf.open(str(f))
    n = src.page_count
    mode = opt.get("mode", "ranges")
    stem = Path(f).stem
    outs: list[Path] = []

    if mode == "every":
        step = max(1, int(opt.get("every", 1)))
        chunks = [(i, min(i + step - 1, n - 1)) for i in range(0, n, step)]
        for a, b in chunks:
            d = pymupdf.open()
            d.insert_pdf(src, from_page=a, to_page=b)
            label = f"{a + 1}" if a == b else f"{a + 1}-{b + 1}"
            outs.append(_save(d, _out(f"{stem}_{i18n.part('page')}_{label}.pdf")))
    elif mode == "extract":
        pages = parse_ranges(opt.get("pages", ""), n)
        d = pymupdf.open()
        for p in pages:
            d.insert_pdf(src, from_page=p, to_page=p)
        outs.append(_save(d, _out(f"{stem}_{i18n.part('extracted')}.pdf")))
    else:  # ranges: каждый диапазон -> отдельный файл
        spec = opt.get("pages", "") or f"1-{n}"
        for i, chunk in enumerate([s.strip() for s in spec.split(",") if s.strip()], 1):
            pages = parse_ranges(chunk, n)
            d = pymupdf.open()
            for p in pages:
                d.insert_pdf(src, from_page=p, to_page=p)
            outs.append(_save(d, _out(f"{stem}_{i18n.part('part')}_{i}.pdf")))
    src.close()

    if opt.get("merge_after") and len(outs) > 1:
        merged = pymupdf.open()
        for o in outs:
            with pymupdf.open(str(o)) as part_doc:
                merged.insert_pdf(part_doc)
            o.unlink(missing_ok=True)
        return [_save(merged, _out(f"{stem}_{i18n.part('split')}.pdf"))]

    if len(outs) > 3 and opt.get("zip", True):
        zpath = _out(f"{stem}_{i18n.part('split')}.zip")
        with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED) as z:
            for o in outs:
                z.write(o, o.name)
        for o in outs:
            o.unlink(missing_ok=True)
        return [zpath]
    return outs


def remove_pages(files: list[Path], opt: dict) -> list[Path]:
    f = files[0]
    doc = pymupdf.open(str(f))
    drop = set(parse_ranges(opt.get("pages", ""), doc.page_count))
    keep = [p for p in range(doc.page_count) if p not in drop]
    if not keep:
        doc.close()
        raise Err("err.remove_all_pages")
    doc.select(keep)
    return [_save(doc, _out(f"{Path(f).stem}_{i18n.part('pages_removed')}.pdf"))]


def organize(files: list[Path], opt: dict) -> list[Path]:
    """opt['order'] = [{'page': 0, 'rotation': 90}, ...] — новый порядок."""
    f = files[0]
    src = pymupdf.open(str(f))
    order = opt.get("order") or [{"page": i, "rotation": 0} for i in range(src.page_count)]
    if not order:
        raise Err("err.no_pages_left")
    doc = pymupdf.open()
    for item in order:
        p = int(item["page"])
        doc.insert_pdf(src, from_page=p, to_page=p)
        rot = int(item.get("rotation", 0)) % 360
        if rot:
            page = doc[-1]
            page.set_rotation((page.rotation + rot) % 360)
    src.close()
    return [_save(doc, _out(f"{Path(f).stem}_{i18n.part('organized')}.pdf"))]


# ─────────────────────────── ОПТИМИЗАЦИЯ ───────────────────────────

def compress(files: list[Path], opt: dict) -> list[Path]:
    level = opt.get("level") or config.load_settings()["compress_level"]
    preset = {"low": "/printer", "recommended": "/ebook", "extreme": "/screen"}.get(level, "/ebook")
    outs = []
    for f in files:
        out = _out(f"{Path(f).stem}_{i18n.part('compressed')}.pdf")
        cmd = [_gs(), "-sDEVICE=pdfwrite", "-dCompatibilityLevel=1.5",
               f"-dPDFSETTINGS={preset}", "-dNOPAUSE", "-dQUIET", "-dBATCH",
               "-dDetectDuplicateImages=true", "-dCompressFonts=true",
               f"-sOutputFile={out}", str(f)]
        _run(cmd)
        if out.stat().st_size >= f.stat().st_size:
            # ghostscript не помог — пробуем облегчённую пересборку pymupdf
            out.unlink(missing_ok=True)
            doc = pymupdf.open(str(f))
            out = _out(f"{Path(f).stem}_{i18n.part('compressed')}.pdf")
            doc.save(str(out), garbage=4, deflate=True, clean=True)
            doc.close()
            if out.stat().st_size >= f.stat().st_size:
                out.unlink(missing_ok=True)
                out = _out(f"{Path(f).stem}_{i18n.part('compressed')}.pdf")
                shutil.copy2(f, out)
        outs.append(out)
    return outs


def repair(files: list[Path], opt: dict) -> list[Path]:
    outs = []
    for f in files:
        out = _out(f"{Path(f).stem}_{i18n.part('repaired')}.pdf")
        try:
            with pikepdf.open(str(f)) as pdf:
                pdf.save(str(out))
        except Exception:
            _run([_gs(), "-o", str(out), "-sDEVICE=pdfwrite",
                  "-dPDFSETTINGS=/prepress", "-dNOPAUSE", "-dBATCH", str(f)])
        outs.append(out)
    return outs


def ocr(files: list[Path], opt: dict) -> list[Path]:
    langs = opt.get("langs") or config.load_settings()["ocr_langs"]
    lang = "+".join(langs) if langs else "rus+eng"
    outs = []
    for f in files:
        out = _out(f"{Path(f).stem}_{i18n.part('ocr')}.pdf")
        cmd = env.ocrmypdf_cmd() + ["-l", lang, "--output-type", "pdf",
                                    "--optimize", "1", "--jobs", "4"]
        if opt.get("deskew", True):
            cmd.append("--deskew")
        if opt.get("rotate", True):
            cmd += ["--rotate-pages"]
        cmd += ["--force-ocr"] if opt.get("force") else ["--skip-text"]
        cmd += [str(f), str(out)]
        if not env.tesseract():
            raise Err("err.tesseract_missing")
        r = _run(cmd, timeout=3600, check=False)
        if r.returncode not in (0, 10):  # 10 = выполнено с предупреждениями
            err = (r.stderr or b"").decode("utf-8", "ignore")
            raise RuntimeError(t("err.ocr_failed", err=err[-400:]))
        outs.append(out)
    return outs


# ─────────────────────────── КОНВЕРТАЦИЯ В PDF ───────────────────────────

def _normalize_image(f: Path, workdir: Path) -> Path:
    """HEIC/альфа/CMYK -> JPEG/PNG, поддерживаемые img2pdf."""
    ext = f.suffix.lower()
    if ext in (".jpg", ".jpeg", ".png", ".tif", ".tiff"):
        try:
            with Image.open(f) as im:
                if ext in (".png",) and im.mode in ("RGBA", "LA", "P"):
                    pass  # img2pdf умеет png с альфой через removal ниже
                else:
                    return f
        except Exception:
            return f
    with Image.open(f) as im:
        if im.mode in ("RGBA", "LA", "P"):
            im = im.convert("RGBA")
            bg = Image.new("RGB", im.size, (255, 255, 255))
            bg.paste(im, mask=im.split()[-1])
            im = bg
        elif im.mode != "RGB":
            im = im.convert("RGB")
        out = workdir / (f.stem + "_conv.jpg")
        im.save(out, "JPEG", quality=92)
    return out


def images_to_pdf(files: list[Path], opt: dict) -> list[Path]:
    import img2pdf
    workdir = config.new_workdir()
    imgs = [_normalize_image(f, workdir) for f in files]

    page = opt.get("page_size", "A4")   # A4 | fit | letter
    orient = opt.get("orientation", "portrait")
    margin = float(opt.get("margin", 10))  # мм

    layout = None
    if page != "fit":
        sizes = {"A4": (210, 297), "letter": (215.9, 279.4)}
        w, h = sizes.get(page, sizes["A4"])
        if orient == "landscape":
            w, h = h, w
        border = img2pdf.mm_to_pt(margin)
        layout = img2pdf.get_layout_fun(
            pagesize=(img2pdf.mm_to_pt(w), img2pdf.mm_to_pt(h)),
            border=(border, border), fit=img2pdf.FitMode.into)

    merge_all = opt.get("merge", True)
    outs = []
    if merge_all:
        out = _out(opt.get("filename") or i18n.part("images_file"))
        with open(out, "wb") as fh:
            fh.write(img2pdf.convert([str(i) for i in imgs], layout_fun=layout)
                     if layout else img2pdf.convert([str(i) for i in imgs]))
        outs.append(out)
    else:
        for src, im in zip(files, imgs):
            out = _out(f"{Path(src).stem}.pdf")
            with open(out, "wb") as fh:
                fh.write(img2pdf.convert([str(im)], layout_fun=layout)
                         if layout else img2pdf.convert([str(im)]))
            outs.append(out)
    return outs


def _lo_profile_url() -> str:
    from urllib.request import pathname2url
    return "file://" + pathname2url(str(config.CACHE_DIR / "lo_profile"))


def render_to_pdf(f: Path, workdir: Path) -> Path | None:
    """Офисный файл -> временный PDF ТОЛЬКО для предпросмотра. None, если нет LibreOffice."""
    if not env.soffice():
        return None
    cmd = [env.soffice(), "--headless", "--norestore",
           f"-env:UserInstallation={_lo_profile_url()}",
           "--convert-to", "pdf", "--outdir", str(workdir), str(f)]
    try:
        _run(cmd, timeout=240, check=False)
    except subprocess.TimeoutExpired:
        return None
    produced = workdir / (Path(f).stem + ".pdf")
    return produced if produced.exists() else None


def office_to_pdf(files: list[Path], opt: dict) -> list[Path]:
    workdir = config.new_workdir()
    profile_url = _lo_profile_url()
    outs = []
    for f in files:
        cmd = [_soffice(), "--headless", "--norestore",
               f"-env:UserInstallation={profile_url}",
               "--convert-to", "pdf", "--outdir", str(workdir), str(f)]
        r = _run(cmd, timeout=600, check=False)
        produced = workdir / (Path(f).stem + ".pdf")
        if not produced.exists():
            err = (r.stderr or b"").decode("utf-8", "ignore")
            raise RuntimeError(t("err.convert_failed", name=Path(f).name, err=err[-300:]))
        out = _out(Path(f).stem + ".pdf")
        shutil.move(str(produced), out)
        outs.append(out)
    return outs


# ─────────────────────────── КОНВЕРТАЦИЯ ИЗ PDF ───────────────────────────

def pdf_to_images(files: list[Path], opt: dict) -> list[Path]:
    dpi = int(opt.get("dpi", 150))
    fmt = opt.get("format", "jpg")
    outs = []
    for f in files:
        doc = pymupdf.open(str(f))
        pages = parse_ranges(opt.get("pages", ""), doc.page_count)
        imgs = []
        workdir = config.new_workdir()
        for p in pages:
            pix = doc[p].get_pixmap(dpi=dpi)
            ip = workdir / f"{Path(f).stem}_{i18n.part('page')}{p + 1}.{fmt}"
            if fmt == "jpg":
                pix.pil_save(str(ip), format="JPEG", quality=90)
            else:
                pix.save(str(ip))
            imgs.append(ip)
        doc.close()
        if len(imgs) == 1:
            out = _out(imgs[0].name)
            shutil.move(str(imgs[0]), out)
            outs.append(out)
        else:
            zpath = _out(f"{Path(f).stem}_{fmt}.zip")
            with zipfile.ZipFile(zpath, "w", zipfile.ZIP_DEFLATED) as z:
                for i in imgs:
                    z.write(i, i.name)
            outs.append(zpath)
    return outs


def extract_images(files: list[Path], opt: dict) -> list[Path]:
    outs = []
    for f in files:
        doc = pymupdf.open(str(f))
        workdir = config.new_workdir()
        imgs, seen = [], set()
        for p in range(doc.page_count):
            for info in doc[p].get_images(full=True):
                xref = info[0]
                if xref in seen:
                    continue
                seen.add(xref)
                base = doc.extract_image(xref)
                ip = workdir / f"{Path(f).stem}_{i18n.part('img')}{len(imgs) + 1}.{base['ext']}"
                ip.write_bytes(base["image"])
                imgs.append(ip)
        doc.close()
        if not imgs:
            raise Err("err.no_images_found", name=Path(f).name)
        if len(imgs) == 1:
            out = _out(imgs[0].name)
            shutil.move(str(imgs[0]), out)
            outs.append(out)
        else:
            zpath = _out(f"{Path(f).stem}_{i18n.part('images')}.zip")
            with zipfile.ZipFile(zpath, "w") as z:
                for i in imgs:
                    z.write(i, i.name)
            outs.append(zpath)
    return outs


def pdf_to_word(files: list[Path], opt: dict) -> list[Path]:
    from pdf2docx import Converter
    outs = []
    for f in files:
        out = _out(Path(f).stem + ".docx")
        cv = Converter(str(f))
        try:
            cv.convert(str(out))
        finally:
            cv.close()
        outs.append(out)
    return outs


def pdf_to_text(files: list[Path], opt: dict) -> list[Path]:
    outs = []
    for f in files:
        doc = pymupdf.open(str(f))
        text = "\n\n".join(doc[p].get_text() for p in range(doc.page_count))
        doc.close()
        out = _out(Path(f).stem + ".txt")
        out.write_text(text, "utf-8")
        outs.append(out)
    return outs


def pdf_to_pptx(files: list[Path], opt: dict) -> list[Path]:
    from pptx import Presentation
    from pptx.util import Emu
    EMU_PER_PT = 12700
    outs = []
    for f in files:
        doc = pymupdf.open(str(f))
        prs = Presentation()
        r0 = doc[0].rect
        prs.slide_width = Emu(int(r0.width * EMU_PER_PT))
        prs.slide_height = Emu(int(r0.height * EMU_PER_PT))
        blank = prs.slide_layouts[6]
        for p in range(doc.page_count):
            pix = doc[p].get_pixmap(dpi=150)
            buf = io.BytesIO(pix.tobytes("png"))
            slide = prs.slides.add_slide(blank)
            slide.shapes.add_picture(buf, 0, 0, width=prs.slide_width, height=prs.slide_height)
        doc.close()
        out = _out(Path(f).stem + ".pptx")
        prs.save(str(out))
        outs.append(out)
    return outs


def pdf_to_excel(files: list[Path], opt: dict) -> list[Path]:
    import pdfplumber
    from openpyxl import Workbook
    outs = []
    for f in files:
        wb = Workbook()
        wb.remove(wb.active)
        found = False
        with pdfplumber.open(str(f)) as pdf:
            for pno, page in enumerate(pdf.pages, 1):
                tables = page.extract_tables()
                if tables:
                    for t_i, table in enumerate(tables, 1):
                        title = (f"{i18n.part('page')}{pno}"
                                 + (f"_{t_i}" if len(tables) > 1 else ""))
                        ws = wb.create_sheet(title[:31])
                        for row in table:
                            ws.append([c if c is not None else "" for c in row])
                        found = True
            if not found:  # таблиц нет — выгружаем текст построчно
                with pdfplumber.open(str(f)) as pdf2:
                    ws = wb.create_sheet(i18n.part("text_sheet"))
                    for page in pdf2.pages:
                        for line in (page.extract_text() or "").splitlines():
                            ws.append([line])
        out = _out(Path(f).stem + ".xlsx")
        wb.save(str(out))
        outs.append(out)
    return outs


def html_to_pdf(files: list[Path], opt: dict) -> list[Path]:
    """HTML-файл или адрес сайта -> PDF через установленный Chrome или Edge."""
    chrome = env.browser()
    if not chrome:
        raise Err("err.browser_missing")
    sources: list[tuple[str, str]] = []   # (uri, имя результата)
    for f in files:
        sources.append((Path(f).as_uri(), Path(f).stem + ".pdf"))
    url = (opt.get("url") or "").strip()
    if url:
        if not re.match(r"^https?://", url):
            url = "https://" + url
        name = re.sub(r"[^\wа-яА-ЯёЁ.-]+", "_", url.split("//", 1)[-1])[:60] or i18n.part("webpage")
        sources.append((url, name + ".pdf"))
    if not sources:
        raise Err("err.no_html_source")
    outs = []
    for uri, name in sources:
        out = _out(name)
        # Свой --user-data-dir не задаём: с ним Chrome ждёт освобождения профиля
        cmd = [chrome, "--headless=new", "--disable-gpu", "--no-first-run",
               "--virtual-time-budget=8000",
               "--no-pdf-header-footer", f"--print-to-pdf={out}", uri]
        r = _run(cmd, timeout=180, check=False)
        if not out.exists():
            err = (r.stderr or b"").decode("utf-8", "ignore")
            raise RuntimeError(t("err.browser_failed", err=err[-300:]))
        outs.append(out)
    return outs


def pdf_to_markdown(files: list[Path], opt: dict) -> list[Path]:
    import pymupdf4llm
    outs = []
    for f in files:
        md = pymupdf4llm.to_markdown(str(f))
        out = _out(Path(f).stem + ".md")
        out.write_text(md, "utf-8")
        outs.append(out)
    return outs


def _find_pdfa_def() -> Path | None:
    base = Path("/opt/homebrew/share/ghostscript")
    if base.exists():
        for hit in base.rglob("PDFA_def.ps"):
            return hit
    return None


def pdf_to_pdfa(files: list[Path], opt: dict) -> list[Path]:
    level = opt.get("level") or config.load_settings().get("pdfa_level", "2b")
    part = {"1b": "1", "2b": "2", "3b": "3"}.get(level, "2")
    outs = []
    for f in files:
        out = _out(f"{Path(f).stem}_{i18n.part('pdfa')}.pdf")
        cmd = [_gs(), f"-dPDFA={part}", "-dBATCH", "-dNOPAUSE", "-dQUIET",
               "-sColorConversionStrategy=RGB", "-sDEVICE=pdfwrite",
               "-dPDFACompatibilityPolicy=1", f"-sOutputFile={out}"]
        pdfa_def = _find_pdfa_def()
        if pdfa_def:
            cmd.append(str(pdfa_def))
        cmd.append(str(f))
        _run(cmd)
        outs.append(out)
    return outs


# ─────────────────────────── РЕДАКТИРОВАНИЕ ───────────────────────────

def rotate(files: list[Path], opt: dict) -> list[Path]:
    angle = int(opt.get("angle", 90))
    which = opt.get("apply", "all")  # all | even | odd | range
    outs = []
    for f in files:
        doc = pymupdf.open(str(f))
        if which == "range":
            pages = parse_ranges(opt.get("pages", ""), doc.page_count)
        elif which == "even":
            pages = [p for p in range(doc.page_count) if (p + 1) % 2 == 0]
        elif which == "odd":
            pages = [p for p in range(doc.page_count) if (p + 1) % 2 == 1]
        else:
            pages = range(doc.page_count)
        for p in pages:
            doc[p].set_rotation((doc[p].rotation + angle) % 360)
        outs.append(_save(doc, _out(f"{Path(f).stem}_{i18n.part('rotated')}.pdf")))
    return outs


_POS = {  # 9-позиционная сетка -> (гориз, верт): 0..2
    "tl": (0, 0), "tc": (1, 0), "tr": (2, 0),
    "ml": (0, 1), "mc": (1, 1), "mr": (2, 1),
    "bl": (0, 2), "bc": (1, 2), "br": (2, 2),
}


def _grid_point(rect: pymupdf.Rect, pos: str, tw: float, th: float, margin: float = 28):
    gx, gy = _POS.get(pos, (1, 2))
    xs = [rect.x0 + margin, rect.x0 + (rect.width - tw) / 2, rect.x1 - margin - tw]
    ys = [rect.y0 + margin + th, rect.y0 + (rect.height + th) / 2, rect.y1 - margin]
    return xs[gx], ys[gy]


def page_numbers(files: list[Path], opt: dict) -> list[Path]:
    pos = opt.get("position", "bc")
    fmt = opt.get("format", "{n}")          # {n}, {n} из {total}, Стр. {n}
    size = float(opt.get("size", 12))
    start = int(opt.get("start", 1))
    first_cover = bool(opt.get("first_cover", False))
    facing = bool(opt.get("facing", False))
    color_hex = opt.get("color", "#000000")
    col = tuple(int(color_hex.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4))
    fontfile = _font_file(family=opt.get("font", "arial"))
    outs = []
    for f in files:
        doc = pymupdf.open(str(f))
        pages = parse_ranges(opt.get("pages", ""), doc.page_count)
        total = len(pages)
        for i, p in enumerate(pages):
            if first_cover and p == 0:
                continue
            page = doc[p]
            text = fmt.replace("{n}", str(start + i)).replace("{total}", str(total))
            font = pymupdf.Font(fontfile=fontfile) if fontfile else pymupdf.Font("helv")
            tw = font.text_length(text, fontsize=size)
            page_pos = pos
            if facing and pos[1] in "lr":  # зеркалим для разворотов книги
                flip = {"l": "r", "r": "l"}
                if (p + 1) % 2 == 1:  # нечётная (правая) страница
                    page_pos = pos[0] + flip.get(pos[1], pos[1])
            x, y = _grid_point(page.rect, page_pos, tw, size)
            wr = pymupdf.TextWriter(page.rect, color=col)
            wr.append((x, y), text, font=font, fontsize=size)
            wr.write_text(page)
        outs.append(_save(doc, _out(f"{Path(f).stem}_{i18n.part('numbered')}.pdf")))
    return outs


def watermark(files: list[Path], opt: dict, extra_files: dict | None = None) -> list[Path]:
    mode = opt.get("mode", "text")
    text = (opt.get("text") or config.load_settings().get("watermark_text")
            or i18n.part("wm_default"))
    size = float(opt.get("size", 48))
    opacity = float(opt.get("opacity", 0.25))
    rotation = float(opt.get("rotation", 45))
    pos = opt.get("position", "mc")
    mosaic = bool(opt.get("mosaic", False))
    overlay = opt.get("layer", "over") == "over"
    color_hex = opt.get("color", "#d53f4a")
    col = tuple(int(color_hex.lstrip("#")[i:i + 2], 16) / 255 for i in (0, 2, 4))
    style = opt.get("style", "bold")  # "", bold, italic
    fontfile = _font_file(family=opt.get("font", "arial"), style=style)

    img_path = None
    if mode == "image" and extra_files and extra_files.get("asset"):
        img_path = extra_files["asset"]
        with Image.open(img_path) as im:
            im = im.convert("RGBA")
            alpha = im.split()[3].point(lambda a: int(a * opacity))
            im.putalpha(alpha)
            img_path = Path(str(img_path) + "_op.png")
            im.save(img_path)

    outs = []
    for f in files:
        doc = pymupdf.open(str(f))
        pages = parse_ranges(opt.get("pages", ""), doc.page_count)
        for p in pages:
            page = doc[p]
            rect = page.rect
            if mode == "image" and img_path:
                iw, ih = Image.open(img_path).size
                scale = min(rect.width * 0.5 / iw, rect.height * 0.5 / ih, 1.0)
                w, h = iw * scale, ih * scale
                x, y = _grid_point(rect, pos, w, h)
                target = pymupdf.Rect(x, y - h, x + w, y)
                if mosaic:
                    ty = rect.y0
                    while ty < rect.y1:
                        tx = rect.x0
                        while tx < rect.x1:
                            page.insert_image(pymupdf.Rect(tx, ty, tx + w, ty + h),
                                              filename=str(img_path), overlay=overlay)
                            tx += w * 1.6
                        ty += h * 1.6
                else:
                    page.insert_image(target, filename=str(img_path), overlay=overlay)
            else:
                font = pymupdf.Font(fontfile=fontfile) if fontfile else pymupdf.Font("hebo")
                tw_len = font.text_length(text, fontsize=size)
                positions = []
                if mosaic:
                    step_x, step_y = tw_len + 80, size * 5
                    yy = rect.y0 + size
                    row = 0
                    while yy < rect.y1 + step_y:
                        xx = rect.x0 - (step_x / 2 if row % 2 else 0)
                        while xx < rect.x1:
                            positions.append((xx, yy))
                            xx += step_x
                        yy += step_y
                        row += 1
                else:
                    positions.append(_grid_point(rect, pos, tw_len, size))
                wr = pymupdf.TextWriter(rect, color=col, opacity=opacity)
                for (x, y) in positions:
                    wr.append((x, y), text, font=font, fontsize=size)
                if rotation:
                    pivot = pymupdf.Point((rect.x0 + rect.x1) / 2, (rect.y0 + rect.y1) / 2)
                    m = pymupdf.Matrix(1, 1).prerotate(-rotation)
                    wr.write_text(page, morph=(pivot, m), overlay=overlay)
                else:
                    wr.write_text(page, overlay=overlay)
        outs.append(_save(doc, _out(f"{Path(f).stem}_{i18n.part('watermarked')}.pdf")))
    if img_path and str(img_path).endswith("_op.png"):
        Path(img_path).unlink(missing_ok=True)
    return outs


def crop(files: list[Path], opt: dict) -> list[Path]:
    """opt['rect'] в пунктах относительно страницы-образца; применяем пропорционально."""
    r = opt["rect"]
    ref_w, ref_h = float(opt["ref_w"]), float(opt["ref_h"])
    outs = []
    for f in files:
        doc = pymupdf.open(str(f))
        pages = parse_ranges(opt.get("pages", ""), doc.page_count)
        for p in pages:
            page = doc[p]
            pr = page.rect
            sx, sy = pr.width / ref_w, pr.height / ref_h
            new = pymupdf.Rect(pr.x0 + r["x0"] * sx, pr.y0 + r["y0"] * sy,
                               pr.x0 + r["x1"] * sx, pr.y0 + r["y1"] * sy)
            new = new & pr
            if new.is_empty or new.width < 10 or new.height < 10:
                continue
            try:
                page.set_cropbox(new)
            except ValueError:
                pass  # прямоугольник вне mediabox повёрнутой страницы — пропускаем

        outs.append(_save(doc, _out(f"{Path(f).stem}_{i18n.part('cropped')}.pdf")))
    return outs


def edit_pdf(files: list[Path], opt: dict, extra_files: dict | None = None) -> list[Path]:
    """Наложение элементов: text / image / rect / ellipse / highlight / line.
    Координаты элементов — в пунктах PDF (фронтенд уже пересчитал масштаб)."""
    f = files[0]
    doc = pymupdf.open(str(f))
    fontfile = _font_file()
    for el in opt.get("elements", []):
        p = int(el["page"])
        if p >= doc.page_count:
            continue
        page = doc[p]
        x0, y0, x1, y1 = (float(el[k]) for k in ("x0", "y0", "x1", "y1"))
        rect = pymupdf.Rect(min(x0, x1), min(y0, y1), max(x0, x1), max(y0, y1))
        col = tuple(int(el.get("color", "#e5322d").lstrip("#")[i:i + 2], 16) / 255
                    for i in (0, 2, 4))
        t = el["type"]
        if t == "text":
            font = pymupdf.Font(fontfile=fontfile) if fontfile else pymupdf.Font("helv")
            size = float(el.get("size", 14))
            wr = pymupdf.TextWriter(page.rect, color=col)
            wr.fill_textbox(rect, el.get("text", ""), font=font, fontsize=size)
            wr.write_text(page)
        elif t == "image":
            key = el.get("asset", "asset")
            if extra_files and extra_files.get(key):
                page.insert_image(rect, filename=str(extra_files[key]))
        elif t == "rect":
            page.draw_rect(rect, color=col, width=float(el.get("width", 2)),
                           fill=col if el.get("fill") else None,
                           fill_opacity=0.35 if el.get("fill") else 1)
        elif t == "ellipse":
            page.draw_oval(rect, color=col, width=float(el.get("width", 2)))
        elif t == "highlight":
            page.draw_rect(rect, color=(1, 0.85, 0.1), fill=(1, 0.85, 0.1),
                           fill_opacity=0.35, width=0)
        elif t == "line":
            page.draw_line(pymupdf.Point(x0, y0), pymupdf.Point(x1, y1),
                           color=col, width=float(el.get("width", 2)))
    return [_save(doc, _out(f"{Path(f).stem}_{i18n.part('edited')}.pdf"))]


def metadata(files: list[Path], opt: dict) -> list[Path]:
    f = files[0]
    doc = pymupdf.open(str(f))
    md = doc.metadata or {}
    for key in ("title", "author", "subject", "keywords", "creator", "producer"):
        if key in opt:
            md[key] = opt[key]
    doc.set_metadata(md)
    return [_save(doc, _out(f"{Path(f).stem}_{i18n.part('metadata')}.pdf"))]


# ─────────────────────────── ЗАЩИТА ───────────────────────────

def protect(files: list[Path], opt: dict) -> list[Path]:
    pw = opt.get("password", "")
    if not pw:
        raise Err("err.no_password")
    allow_print = bool(opt.get("allow_print", True))
    allow_copy = bool(opt.get("allow_copy", False))
    outs = []
    for f in files:
        out = _out(f"{Path(f).stem}_{i18n.part('protected')}.pdf")
        perms = pikepdf.Permissions(extract=allow_copy, print_lowres=allow_print,
                                    print_highres=allow_print,
                                    modify_annotation=False, modify_assembly=False,
                                    modify_form=False, modify_other=False)
        with pikepdf.open(str(f)) as pdf:
            pdf.save(str(out), encryption=pikepdf.Encryption(
                user=pw, owner=opt.get("owner_password") or pw, R=6, allow=perms))
        outs.append(out)
    return outs


def unlock(files: list[Path], opt: dict) -> list[Path]:
    pw = opt.get("password", "")
    outs = []
    for f in files:
        out = _out(f"{Path(f).stem}_{i18n.part('unlocked')}.pdf")
        try:
            pdf = pikepdf.open(str(f), password=pw)
        except pikepdf.PasswordError:
            raise Err("err.wrong_password")
        with pdf:
            pdf.save(str(out))
        outs.append(out)
    return outs


def sign(files: list[Path], opt: dict, extra_files: dict | None = None) -> list[Path]:
    """Штамп подписи (картинка) на выбранных страницах в выбранном месте."""
    if not extra_files or not extra_files.get("asset"):
        raise Err("err.no_signature")
    sig = extra_files["asset"]
    placements = opt.get("placements", [])
    f = files[0]
    doc = pymupdf.open(str(f))
    for pl in placements:
        p = int(pl["page"])
        if p >= doc.page_count:
            continue
        rect = pymupdf.Rect(float(pl["x0"]), float(pl["y0"]),
                            float(pl["x1"]), float(pl["y1"]))
        doc[p].insert_image(rect, filename=str(sig), keep_proportion=True)
    return [_save(doc, _out(f"{Path(f).stem}_{i18n.part('signed')}.pdf"))]


def redact(files: list[Path], opt: dict) -> list[Path]:
    """Необратимое скрытие: поиск по словам + вручную отмеченные области."""
    terms = [t for t in (opt.get("terms") or []) if t.strip()]
    areas = opt.get("areas") or []   # [{page, x0,y0,x1,y1}] в пунктах
    outs = []
    for f in files:
        doc = pymupdf.open(str(f))
        hits = 0
        for p in range(doc.page_count):
            page = doc[p]
            for term in terms:
                for r in page.search_for(term):
                    page.add_redact_annot(r, fill=(0, 0, 0))
                    hits += 1
            for a in areas:
                if int(a["page"]) == p:
                    page.add_redact_annot(pymupdf.Rect(a["x0"], a["y0"], a["x1"], a["y1"]),
                                          fill=(0, 0, 0))
                    hits += 1
            page.apply_redactions()
        if opt.get("clean_metadata", True):
            doc.set_metadata({})
            doc.del_xml_metadata()
        if terms and hits == 0:
            doc.close()
            raise Err("err.nothing_redacted")
        outs.append(_save(doc, _out(f"{Path(f).stem}_{i18n.part('redacted')}.pdf")))
    return outs


def compare(files: list[Path], opt: dict) -> list[Path]:
    """Отчёт-сравнение двух PDF: страницы рядом, отличия обведены красным."""
    if len(files) < 2:
        raise Err("err.need_two_pdf")
    a, b = pymupdf.open(str(files[0])), pymupdf.open(str(files[1]))
    dpi = 100
    n = max(a.page_count, b.page_count)
    report = pymupdf.open()
    diff_pages = 0
    fontfile = _font_file()

    for p in range(n):
        ims = []
        for doc in (a, b):
            if p < doc.page_count:
                pix = doc[p].get_pixmap(dpi=dpi)
                ims.append(Image.open(io.BytesIO(pix.tobytes("png"))).convert("RGB"))
            else:
                ims.append(None)
        w = max(im.width for im in ims if im) if any(ims) else 800
        h = max(im.height for im in ims if im) if any(ims) else 1000
        norm = []
        for im in ims:
            canvas = Image.new("RGB", (w, h), "white")
            if im:
                canvas.paste(im, (0, 0))
            norm.append(canvas)

        diff = ImageChops.difference(norm[0], norm[1]).convert("L")
        bbox_all = diff.point(lambda v: 255 if v > 30 else 0)
        boxes = []
        block = 24
        px = bbox_all.load()
        marked = set()
        for by in range(0, h, block):
            for bx in range(0, w, block):
                found = False
                for yy in range(by, min(by + block, h), 4):
                    for xx in range(bx, min(bx + block, w), 4):
                        if px[xx, yy]:
                            found = True
                            break
                    if found:
                        break
                if found:
                    marked.add((bx // block, by // block))
        # объединяем соседние блоки в прямоугольники (грубо, по строкам)
        for (cx, cy) in sorted(marked):
            boxes.append((cx * block, cy * block, cx * block + block, cy * block + block))
        changed = len(marked) > 0
        if changed:
            diff_pages += 1
            draw = ImageDraw.Draw(norm[1], "RGBA")
            for (x0, y0, x1, y1) in boxes:
                draw.rectangle([x0, y0, x1, y1], fill=(229, 50, 45, 60))

        gap, header = 20, 34
        page_out = report.new_page(width=(w * 2 + gap * 3) * 72 / dpi,
                                   height=(h + header + gap) * 72 / dpi)
        s = 72 / dpi
        font = pymupdf.Font(fontfile=fontfile) if fontfile else pymupdf.Font("helv")
        wr = pymupdf.TextWriter(page_out.rect, color=(0.2, 0.2, 0.2))
        label = i18n.part("compare_page").format(
            n=p + 1, state=i18n.part("compare_diff" if changed else "compare_same"))
        wr.append((gap * s, (header - 10) * s), label, font=font, fontsize=11)
        wr.write_text(page_out)
        for i, im in enumerate(norm):
            buf = io.BytesIO()
            im.save(buf, "PNG")
            x0 = (gap + i * (w + gap)) * s
            page_out.insert_image(
                pymupdf.Rect(x0, header * s, x0 + w * s, (header + h) * s),
                stream=buf.getvalue())

    a.close(); b.close()
    out = _out(f"{i18n.part('comparison')}_{Path(files[0]).stem}_"
               f"{i18n.part('vs')}_{Path(files[1]).stem}.pdf")
    report.set_metadata({"title": i18n.part("compare_title"), "producer": "PDF Master"})
    result = [_save(report, out)]
    return result


def flatten(files: list[Path], opt: dict) -> list[Path]:
    """Сведение: аннотации и формы становятся частью страницы."""
    outs = []
    for f in files:
        doc = pymupdf.open(str(f))
        try:
            doc.bake()
        except Exception:
            pass
        outs.append(_save(doc, _out(f"{Path(f).stem}_{i18n.part('flattened')}.pdf")))
    return outs


# ─────────────────────────── РЕЕСТР ИНСТРУМЕНТОВ ───────────────────────────

TOOLS = {
    "merge": merge,
    "split": split,
    "remove_pages": remove_pages,
    "organize": organize,
    "compress": compress,
    "repair": repair,
    "ocr": ocr,
    "images_to_pdf": images_to_pdf,
    "office_to_pdf": office_to_pdf,
    "pdf_to_images": pdf_to_images,
    "extract_images": extract_images,
    "pdf_to_word": pdf_to_word,
    "pdf_to_text": pdf_to_text,
    "pdf_to_markdown": pdf_to_markdown,
    "html_to_pdf": html_to_pdf,
    "pdf_to_pptx": pdf_to_pptx,
    "pdf_to_excel": pdf_to_excel,
    "pdf_to_pdfa": pdf_to_pdfa,
    "rotate": rotate,
    "page_numbers": page_numbers,
    "watermark": watermark,
    "crop": crop,
    "edit": edit_pdf,
    "metadata": metadata,
    "protect": protect,
    "unlock": unlock,
    "sign": sign,
    "redact": redact,
    "compare": compare,
    "flatten": flatten,
}

TOOLS_WITH_ASSET = {"watermark", "edit", "sign"}
