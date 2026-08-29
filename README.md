# PDF Мастер — офлайн-альтернатива iLovePDF для macOS и Windows

**30 инструментов для работы с PDF, которые работают прямо на вашем компьютере. Без интернета, без загрузки файлов на чужие серверы, без подписки и без лимитов.**

Объединить, разделить, сжать, распознать текст (OCR), конвертировать в Word/Excel/PowerPoint/JPG, поставить водяной знак и подпись, зашифровать паролем, безвозвратно скрыть данные — всё это бесплатно и полностью локально.

[![Лицензия MIT](https://img.shields.io/badge/license-MIT-6c5ce7)](LICENSE)
[![macOS](https://img.shields.io/badge/macOS-поддерживается-000000?logo=apple)](#установка-на-macos)
[![Windows](https://img.shields.io/badge/Windows-поддерживается-0078D6?logo=windows)](#установка-на-windows)
[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?logo=python&logoColor=white)](https://python.org)
[![Работает офлайн](https://img.shields.io/badge/интернет-не%20нужен-2ecc71)](#приватность)

---

## Зачем это нужно

Онлайн-сервисы вроде iLovePDF, Smallpdf и PDF24 удобны, но у них три проблемы:

1. **Ваши документы уходят на чужой сервер.** Договоры, паспорта, медицинские выписки, отчёты — всё это загружается в чужое облако.
2. **Подписка.** За снятие лимитов просят деньги каждый месяц — а инструменты те же самые.
3. **Ограничения.** Размер файла, число задач в день, водяные знаки на результате.

**PDF Мастер решает все три.** Это обычное настольное приложение: файлы не покидают компьютер, платить не за что, ограничений нет. Интернет не нужен вообще — можно работать в самолёте.

## Как выглядит

Каждый инструмент показывает **живой предпросмотр результата** ещё до нажатия кнопки: слева настройки, справа — то, что получится. Меняете угол водяного знака — картинка справа сразу обновляется. Переключатель «Было / Стало» сравнивает с оригиналом, а полоска миниатюр внизу — это все страницы будущего документа.

![Рабочее окно: настройки слева, живой предпросмотр справа](docs/03-watermark.png)

<p align="center"><i>Водяной знак: меняете настройку — результат справа обновляется сам</i></p>

![Каталог инструментов](docs/02-tools.png)

<p align="center"><i>30 инструментов, разложенных по категориям</i></p>

<details>
<summary>Ещё скриншоты: организация страниц и сжатие</summary>

![Организовать PDF — страницы перетаскиваются мышью](docs/04-organize.png)

![Сжатие PDF — сразу видно, насколько уменьшится файл](docs/05-compress.png)

</details>

---

## Все 30 инструментов

### Организовать PDF
| Инструмент | Что делает |
|---|---|
| **Объединить PDF** | Склеивает несколько файлов в один, порядок меняется перетаскиванием |
| **Разделить PDF** | По диапазонам, каждые N страниц или извлечь нужные |
| **Удалить страницы** | Убирает лишние страницы по номерам |
| **Организовать PDF** | Визуальный редактор: перетащить, повернуть, удалить страницы мышью |

### Оптимизация
| Инструмент | Что делает |
|---|---|
| **Сжатие PDF** | Три уровня, показывает насколько уменьшится файл ещё до сохранения |
| **Восстановить PDF** | Чинит повреждённые файлы, которые не открываются |
| **OCR (распознавание текста)** | Делает скан искомым и копируемым. Русский, английский и ещё 100+ языков |
| **Свести PDF** | Вжигает формы и аннотации в страницы |

### Конвертировать в PDF
| Инструмент | Что делает |
|---|---|
| **Изображение в PDF** | JPG, PNG, HEIC (с iPhone), TIFF, WebP. Размер страницы и поля настраиваются |
| **Office в PDF** | Word, Excel, PowerPoint, OpenDocument |
| **HTML в PDF** | Локальный HTML-файл или целый сайт по адресу |

### Конвертировать из PDF
| Инструмент | Что делает |
|---|---|
| **PDF в JPG/PNG** | Страницы в картинки, качество до 300 DPI |
| **PDF в Word** | Редактируемый DOCX с сохранением вёрстки |
| **PDF в Excel** | Вытаскивает таблицы в XLSX |
| **PDF в PowerPoint** | Каждая страница — отдельный слайд |
| **PDF в PDF/A** | Архивный формат ISO (1b, 2b, 3b) |
| **PDF в текст** | Весь текст в TXT |
| **PDF в Markdown** | Текст со структурой — для заметок и работы с ИИ |
| **Извлечь изображения** | Достаёт все картинки, встроенные в документ |

### Редактировать
| Инструмент | Что делает |
|---|---|
| **Повернуть PDF** | 90/180/270°, ко всем, чётным, нечётным или выбранным страницам |
| **Номера страниц** | 9 положений, 5 шрифтов, свой формат, пропуск обложки, зеркальные развороты |
| **Водяной знак** | Текст или картинка, любой угол 0–360°, прозрачность, мозаика, слой над или под текстом |
| **Обрезка PDF** | Рамкой мышью, с предпросмотром |
| **Редактировать PDF** | Добавить текст, картинки, рамки, овалы, выделение, замазку |
| **Метаданные** | Название, автор, тема, ключевые слова |

### Защита
| Инструмент | Что делает |
|---|---|
| **Защитить PDF** | Пароль и шифрование **AES-256**, права на печать и копирование |
| **Разблокировать PDF** | Снимает пароль (если вы его знаете) |
| **Подписать PDF** | Подпись мышью, печатным шрифтом или картинкой — ставится куда угодно |
| **Скрыть данные (редактирование)** | **Безвозвратно** удаляет текст из файла, а не закрашивает сверху |
| **Сравнение PDF** | Отчёт с отличиями двух версий документа |

---

## Установка на macOS

Одна команда в Терминале:

```bash
git clone https://github.com/theamir29/pdf-master.git && cd pdf-master && bash scripts/install_macos.sh
```

Скрипт сам поставит всё нужное (Homebrew должен быть установлен) и создаст приложение **«PDF Мастер»** в папке «Программы» — дальше запускайте его из Launchpad как обычную программу.

<details>
<summary>Если хочется вручную</summary>

```bash
brew install ghostscript tesseract tesseract-lang qpdf
brew install --cask libreoffice
python3 -m venv venv
./venv/bin/pip install -r requirements.txt
./venv/bin/python desktop.py
```
</details>

## Установка на Windows

В PowerShell:

```powershell
git clone https://github.com/theamir29/pdf-master.git
cd pdf-master
powershell -ExecutionPolicy Bypass -File scripts\install_windows.ps1
```

Скрипт поставит Python и движки через `winget`, а затем создаст ярлык **«PDF Мастер»** на рабочем столе и в меню «Пуск».

<details>
<summary>Если хочется вручную</summary>

```powershell
winget install ArtifexSoftware.GhostScript
winget install UB-Mannheim.TesseractOCR
winget install TheDocumentFoundation.LibreOffice
python -m venv venv
.\venv\Scripts\pip install -r requirements.txt
.\venv\Scripts\python desktop.py
```
</details>

## Установка на Linux

```bash
sudo apt install ghostscript tesseract-ocr tesseract-ocr-rus libreoffice qpdf
python3 -m venv venv && ./venv/bin/pip install -r requirements.txt
./venv/bin/python desktop.py
```

---

## Что должно быть установлено

Приложение не тащит с собой полтора гигабайта — оно использует проверенные программы с открытым кодом. Вкладка **Настройки → Компоненты** показывает, что найдено, а что нет, и даёт готовую команду установки.

| Компонент | Для чего | Без него |
|---|---|---|
| **Ghostscript** | Сжатие PDF, формат PDF/A | Работают остальные 28 инструментов |
| **Tesseract OCR** | Распознавание текста в сканах | Не работает только OCR |
| **LibreOffice** | Office → PDF | Не работает конвертация Word/Excel/PowerPoint |
| **Chrome или Edge** | HTML → PDF | Не работает только этот инструмент |

Ни один компонент не обязателен: чего нет — тот инструмент вежливо сообщит, что установить, остальные работают.

---

## Приватность

- Сервер поднимается на `127.0.0.1` — он доступен только вашему компьютеру и никому в сети.
- Ни один файл никуда не отправляется. В коде нет ни одного запроса в интернет.
- Проверить легко: отключите Wi-Fi — всё продолжит работать.
- Загруженные файлы лежат во временной папке и удаляются через сутки.
- Готовые файлы — в папке, которую вы выбрали (по умолчанию `Загрузки/PDF Master`).

## Как устроено

| Слой | Технологии |
|---|---|
| Интерфейс | HTML, CSS, JavaScript без фреймворков — грузится мгновенно |
| Окно приложения | [pywebview](https://pywebview.flowrl.com) (WebKit на macOS, WebView2 на Windows) |
| Сервер | [FastAPI](https://fastapi.tiangolo.com) + Uvicorn, только на localhost |
| PDF | [PyMuPDF](https://pymupdf.readthedocs.io), [pikepdf](https://pikepdf.readthedocs.io), Ghostscript |
| Конвертация | pdf2docx, pdfplumber, python-pptx, img2pdf, LibreOffice |
| OCR | [OCRmyPDF](https://ocrmypdf.readthedocs.io) + Tesseract |

```
app/env.py     — поиск движков и шрифтов, действия ОС (macOS / Windows / Linux)
app/ops.py     — все 30 операций над PDF
app/main.py    — HTTP API, включая предпросмотр результата
app/config.py  — настройки, история задач, папки
static/        — интерфейс
desktop.py     — запуск окна
```

Добавить свой инструмент просто: пишете функцию в `app/ops.py`, регистрируете её в словаре `TOOLS`, добавляете описание в `TOOLS` внутри `static/app.js`. Предпросмотр заработает сам.

## Частые вопросы

**Это правда бесплатно?** Да, лицензия MIT. Можно пользоваться, изменять и распространять, в том числе в компании.

**Файлы точно никуда не уходят?** Да. Код открыт — можно проверить. В нём нет сетевых запросов наружу.

**Чем отличается от iLovePDF Desktop?** Тем же набором инструментов, но без подписки и без отправки файлов в облако. Плюс живой предпросмотр результата у каждого инструмента, произвольный угол водяного знака и конвертация PDF в Markdown — этого в оригинале нет.

**Установка сложная?** Одна команда. Дальше — обычный значок в Launchpad или на рабочем столе.

**Работает на Apple Silicon (M1–M4)?** Да, и на Intel-маках тоже.

**Можно перевести интерфейс?** Пока он на русском. Строки лежат прямо в `static/app.js` — pull request с переводом будет очень кстати.

## Помощь проекту

Нашли ошибку или хотите инструмент, которого нет — открывайте [issue](https://github.com/theamir29/pdf-master/issues) или присылайте pull request. Подробности в [CONTRIBUTING.md](CONTRIBUTING.md).

## Лицензия

[MIT](LICENSE) — делайте что хотите, только сохраните упоминание авторства.

---

<details>
<summary><b>English summary</b></summary>

### PDF Master — offline iLovePDF alternative for macOS and Windows

A free, open-source desktop PDF toolkit with **30 tools**: merge, split, compress, OCR, convert to and from Word/Excel/PowerPoint/JPG/Markdown, watermark, page numbers, crop, edit, sign, AES-256 password protection, true redaction, and document comparison.

**Everything runs locally on your machine.** No uploads to third-party servers, no subscription, no file-size limits, no internet connection required. Unlike online services (iLovePDF, Smallpdf, PDF24), your contracts, passports, and medical records never leave your computer.

**Key feature:** every tool shows a **live preview of the result** before you commit — settings on the left, the actual output on the right, with a Before/After toggle.

**Install on macOS:**
```bash
git clone https://github.com/theamir29/pdf-master.git && cd pdf-master && bash scripts/install_macos.sh
```

**Install on Windows:**
```powershell
git clone https://github.com/theamir29/pdf-master.git; cd pdf-master
powershell -ExecutionPolicy Bypass -File scripts\install_windows.ps1
```

Built with Python, FastAPI, PyMuPDF, pikepdf, Ghostscript, Tesseract and LibreOffice. The interface is currently in Russian — translations are welcome.

**Keywords:** ilovepdf alternative, smallpdf alternative, adobe acrobat alternative, offline pdf editor, free pdf tools, pdf merge split compress, pdf ocr russian, pdf to word converter, local pdf toolkit, privacy-friendly pdf software, open source pdf app, macos pdf app, windows pdf app, no subscription pdf editor.

</details>
