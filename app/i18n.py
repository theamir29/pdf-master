"""Переводы серверной части: сообщения об ошибках, имена файлов, названия инструментов.

Язык берётся из настроек (Настройки → Общие → Язык). Добавить новый язык —
это дописать колонку в словари ниже.
"""
from __future__ import annotations

DEFAULT_LANG = "ru"
LANGS = ("ru", "en")


def _lang() -> str:
    from . import config
    lang = config.load_settings().get("lang", DEFAULT_LANG)
    return lang if lang in LANGS else DEFAULT_LANG


# ─────────────────────── Сообщения ───────────────────────
MESSAGES: dict[str, dict[str, str]] = {
    "err.engine_missing": {
        "ru": "Не найден {name}. {hint}",
        "en": "{name} was not found. {hint}",
    },
    "hint.ghostscript": {
        "ru": "Установите его — команда указана в Настройках → Компоненты.",
        "en": "Install it — the command is shown in Settings → Components.",
    },
    "hint.libreoffice": {
        "ru": "Он нужен для конвертации Office-файлов. См. Настройки → Компоненты.",
        "en": "It is required to convert Office files. See Settings → Components.",
    },
    "err.tesseract_missing": {
        "ru": "Не найден Tesseract OCR. Установите его — команда указана "
              "в Настройках → Компоненты.",
        "en": "Tesseract OCR was not found. Install it — the command is shown "
              "in Settings → Components.",
    },
    "err.browser_missing": {
        "ru": "Не найден Chrome или Edge — он нужен для конвертации HTML. "
              "См. Настройки → Компоненты.",
        "en": "Chrome or Edge was not found — it is required for HTML conversion. "
              "See Settings → Components.",
    },
    "err.ocr_failed": {"ru": "OCR не удался: {err}", "en": "OCR failed: {err}"},
    "err.browser_failed": {
        "ru": "Браузер не смог создать PDF: {err}",
        "en": "The browser could not produce a PDF: {err}",
    },
    "err.convert_failed": {
        "ru": "Не удалось конвертировать {name}: {err}",
        "en": "Could not convert {name}: {err}",
    },
    "err.remove_all_pages": {
        "ru": "Нельзя удалить все страницы документа",
        "en": "You cannot delete every page of the document",
    },
    "err.no_pages_left": {"ru": "Все страницы удалены", "en": "No pages left"},
    "err.need_two_pdf": {"ru": "Нужно два PDF-файла", "en": "Two PDF files are required"},
    "err.no_images_found": {
        "ru": "В «{name}» не найдено изображений",
        "en": "No images were found in “{name}”",
    },
    "err.no_signature": {
        "ru": "Не передано изображение подписи",
        "en": "No signature image was provided",
    },
    "err.no_password": {"ru": "Укажите пароль", "en": "Enter a password"},
    "err.wrong_password": {
        "ru": "Неверный пароль или файл требует пароль",
        "en": "Wrong password, or the file requires one",
    },
    "err.nothing_redacted": {
        "ru": "Совпадений не найдено — ничего не скрыто",
        "en": "No matches found — nothing was redacted",
    },
    "err.no_html_source": {
        "ru": "Добавьте HTML-файл или укажите адрес страницы",
        "en": "Add an HTML file or enter a page address",
    },
    "err.no_files": {"ru": "Не выбраны файлы", "en": "No files selected"},
    "err.unknown_tool": {"ru": "Неизвестный инструмент", "en": "Unknown tool"},
    "err.file_gone": {
        "ru": "Файл не найден — загрузите заново",
        "en": "File not found — please upload it again",
    },
    "err.not_found": {"ru": "Файл не найден", "en": "File not found"},
    "err.render_failed": {
        "ru": "Не удалось отрисовать страницу: {err}",
        "en": "Could not render the page: {err}",
    },
    "err.generic": {"ru": "Ошибка: {err}", "en": "Error: {err}"},
    "err.timeout": {
        "ru": "Обработка заняла слишком много времени и была прервана. "
              "Попробуйте файл поменьше или другие настройки.",
        "en": "Processing took too long and was cancelled. "
              "Try a smaller file or different settings.",
    },
    "dlg.choose_folder": {
        "ru": "Выберите папку для готовых файлов",
        "en": "Choose a folder for finished files",
    },
    # Описания внешних компонентов
    "dep.ghostscript": {"ru": "Сжатие PDF и формат PDF/A",
                        "en": "PDF compression and PDF/A"},
    "dep.tesseract": {"ru": "Распознавание текста в сканах",
                      "en": "Text recognition in scans"},
    "dep.libreoffice": {"ru": "Word, Excel, PowerPoint → PDF",
                        "en": "Word, Excel, PowerPoint → PDF"},
    "dep.browser": {"ru": "HTML и сайты → PDF", "en": "HTML and websites → PDF"},
    "dep.langs": {"ru": "Языки: {list}", "en": "Languages: {list}"},
    "dep.install_chrome": {"ru": "Установите Google Chrome",
                           "en": "Install Google Chrome"},
}

# ─────────────────────── Части имён файлов ───────────────────────
FILE_PARTS: dict[str, dict[str, str]] = {
    "merged": {"ru": "объединено", "en": "merged"},
    "merged_file": {"ru": "объединено.pdf", "en": "merged.pdf"},
    "images_file": {"ru": "изображения.pdf", "en": "images.pdf"},
    "pages": {"ru": "стр", "en": "pages"},
    "extracted": {"ru": "извлечено", "en": "extracted"},
    "part": {"ru": "часть", "en": "part"},
    "split": {"ru": "разделено", "en": "split"},
    "pages_removed": {"ru": "без_страниц", "en": "pages_removed"},
    "organized": {"ru": "упорядочено", "en": "organized"},
    "compressed": {"ru": "сжато", "en": "compressed"},
    "repaired": {"ru": "восстановлено", "en": "repaired"},
    "ocr": {"ru": "OCR", "en": "OCR"},
    "pdfa": {"ru": "PDFA", "en": "PDFA"},
    "rotated": {"ru": "повёрнуто", "en": "rotated"},
    "numbered": {"ru": "нумерация", "en": "numbered"},
    "watermarked": {"ru": "водяной_знак", "en": "watermarked"},
    "cropped": {"ru": "обрезано", "en": "cropped"},
    "edited": {"ru": "изменено", "en": "edited"},
    "metadata": {"ru": "метаданные", "en": "metadata"},
    "protected": {"ru": "защищено", "en": "protected"},
    "unlocked": {"ru": "разблокировано", "en": "unlocked"},
    "signed": {"ru": "подписано", "en": "signed"},
    "redacted": {"ru": "скрыто", "en": "redacted"},
    "flattened": {"ru": "сведено", "en": "flattened"},
    "images": {"ru": "изображения", "en": "images"},
    "img": {"ru": "img", "en": "img"},
    "page": {"ru": "стр", "en": "page"},
    "comparison": {"ru": "сравнение", "en": "comparison"},
    "vs": {"ru": "и", "en": "vs"},
    "webpage": {"ru": "страница", "en": "webpage"},
    "compare_title": {"ru": "Сравнение PDF", "en": "PDF comparison"},
    "compare_page": {"ru": "Страница {n} — {state}", "en": "Page {n} — {state}"},
    "compare_diff": {"ru": "есть отличия", "en": "differences found"},
    "compare_same": {"ru": "отличий нет", "en": "identical"},
    "text_sheet": {"ru": "Текст", "en": "Text"},
    "wm_default": {"ru": "КОНФИДЕНЦИАЛЬНО", "en": "CONFIDENTIAL"},
}

# ─────────────────────── Названия инструментов ───────────────────────
TOOL_NAMES: dict[str, dict[str, str]] = {
    "merge": {"ru": "Объединить PDF", "en": "Merge PDF"},
    "split": {"ru": "Разделить PDF", "en": "Split PDF"},
    "remove_pages": {"ru": "Удалить страницы", "en": "Remove pages"},
    "organize": {"ru": "Организовать PDF", "en": "Organise PDF"},
    "compress": {"ru": "Сжатие PDF", "en": "Compress PDF"},
    "repair": {"ru": "Восстановить PDF", "en": "Repair PDF"},
    "ocr": {"ru": "OCR PDF", "en": "OCR PDF"},
    "images_to_pdf": {"ru": "Изображение в PDF", "en": "Images to PDF"},
    "office_to_pdf": {"ru": "Office в PDF", "en": "Office to PDF"},
    "html_to_pdf": {"ru": "HTML в PDF", "en": "HTML to PDF"},
    "pdf_to_images": {"ru": "PDF в JPG", "en": "PDF to JPG"},
    "extract_images": {"ru": "Извлечь изображения", "en": "Extract images"},
    "pdf_to_word": {"ru": "PDF в Word", "en": "PDF to Word"},
    "pdf_to_text": {"ru": "PDF в текст", "en": "PDF to text"},
    "pdf_to_markdown": {"ru": "PDF в Markdown", "en": "PDF to Markdown"},
    "pdf_to_pptx": {"ru": "PDF в PowerPoint", "en": "PDF to PowerPoint"},
    "pdf_to_excel": {"ru": "PDF в Excel", "en": "PDF to Excel"},
    "pdf_to_pdfa": {"ru": "PDF в PDF/A", "en": "PDF to PDF/A"},
    "rotate": {"ru": "Повернуть PDF", "en": "Rotate PDF"},
    "page_numbers": {"ru": "Номера страниц", "en": "Page numbers"},
    "watermark": {"ru": "Водяной знак", "en": "Watermark"},
    "crop": {"ru": "Обрезка PDF", "en": "Crop PDF"},
    "edit": {"ru": "Редактировать PDF", "en": "Edit PDF"},
    "metadata": {"ru": "Метаданные", "en": "Metadata"},
    "protect": {"ru": "Защитить PDF", "en": "Protect PDF"},
    "unlock": {"ru": "Разблокировать PDF", "en": "Unlock PDF"},
    "sign": {"ru": "Подписать PDF", "en": "Sign PDF"},
    "redact": {"ru": "Скрыть данные", "en": "Redact"},
    "compare": {"ru": "Сравнение PDF", "en": "Compare PDFs"},
    "flatten": {"ru": "Свести PDF", "en": "Flatten PDF"},
}


def t(key: str, **kwargs) -> str:
    """Перевод сообщения на текущий язык."""
    entry = MESSAGES.get(key)
    if not entry:
        return key
    text = entry.get(_lang()) or entry[DEFAULT_LANG]
    return text.format(**kwargs) if kwargs else text


def part(key: str) -> str:
    """Часть имени файла на текущем языке."""
    entry = FILE_PARTS.get(key)
    if not entry:
        return key
    return entry.get(_lang()) or entry[DEFAULT_LANG]


def tool_name(key: str) -> str:
    entry = TOOL_NAMES.get(key)
    if not entry:
        return key
    return entry.get(_lang()) or entry[DEFAULT_LANG]


class Err(ValueError):
    """Ошибка с уже переведённым текстом — её показываем пользователю как есть."""

    def __init__(self, key: str, **kwargs):
        super().__init__(t(key, **kwargs))
