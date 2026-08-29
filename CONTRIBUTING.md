# Contributing

Thanks for your interest! This project runs on enthusiasm, and any help is welcome.

## Getting started

```bash
git clone https://github.com/theamir29/pdf-master.git
cd pdf-master
python3 -m venv venv
./venv/bin/pip install -r requirements.txt

# run with auto-reload while you edit
./venv/bin/uvicorn app.main:app --reload --port 8765
# open http://127.0.0.1:8765

# or launch the normal app window
./venv/bin/python desktop.py
```

## How the code is organised

| File | Responsibility |
|---|---|
| `app/env.py` | Locates Ghostscript, Tesseract, LibreOffice, a browser and system fonts on macOS, Windows and Linux. Opens files and folders through the OS |
| `app/ops.py` | Every PDF operation. Each one is a plain function: `(files, options) -> [result paths]` |
| `app/main.py` | HTTP API: upload, run a tool, preview, thumbnails, settings, history |
| `app/config.py` | Settings, task history, temporary folders |
| `app/i18n.py` | Server-side translations: error messages, output file names, tool names |
| `static/i18n.js` | Interface dictionary — every string the user sees |
| `static/app.js` | The whole interface: tool catalogue, option panels, preview, page editors |
| `static/style.css` | Styling, dark and light themes |

## Adding a new tool

1. **Write the function in `app/ops.py`:**

```python
def my_tool(files: list[Path], opt: dict) -> list[Path]:
    """One line describing what the tool does."""
    doc = pymupdf.open(str(files[0]))
    # ... work with the document ...
    return [_save(doc, _out(f"{files[0].stem}_result.pdf"))]
```

2. **Register it** in the `TOOLS` dictionary at the bottom of the same file.

3. **Describe it in `static/app.js`**, inside the `TOOLS` object:

```js
my_tool: { ic: "#6c5ce7", accept: PDF_ACCEPT },
```

   …and add its name and description to **both language blocks** in `static/i18n.js`:

```js
"tool.my_tool.n": "Display name", "tool.my_tool.d": "What it does",
```

4. **Draw an icon** — add an SVG path to the `I` object under the same key. Use a 24×24 viewBox, outlines only (`fill="none"`), stroke width 1.7.

5. **Add options** (if the tool needs any) — a `case "my_tool":` branch in `buildOptions`.

6. **Pick a category** — add the key to the `CATS` array.

The preview wires itself up automatically. If the operation is fast (under a couple of seconds) list it in `AUTO_PREVIEW`; if it is slow, list it in `HEAVY_PREVIEW` so the preview runs on an explicit button press instead.

## Ground rules

- **No network access.** The app must work with the internet switched off. A pull request that adds an outbound request will not be merged.
- **Stay cross-platform.** Get program paths from `app/env.py` only — never hard-code `/Applications/...` or `C:\Program Files\...` elsewhere.
- **No hard-coded user-visible text.** Every string the user reads goes through `t("key")` in the frontend or `app/i18n.py` on the server, with both an English and a Russian version.
- **Error messages in plain language.** Not "Errno 2", but "Ghostscript was not found, install it with…".
- **Comments explain *why*,** not what the line does.

## Before submitting

```bash
# imports and tool registry
./venv/bin/python -c "from app import ops, env, main; print('imports ok,', len(ops.TOOLS), 'tools')"
```

Manually run the tools your change touches and confirm the preview shows the correct result.

## Adding a language

The app ships with English and Russian. A third one takes two files:

1. `static/i18n.js` — copy the whole `en: { … }` block, rename it to your language code and translate the values. Static markup is translated automatically through `data-i18n` attributes.
2. `app/i18n.py` — add your language code to `LANGS` and a column to each dictionary: error messages, output file name parts and tool names.
3. `static/app.js` — add the language to the selector in `renderSettings`.

Anything you leave untranslated falls back to Russian, so a partial translation still works.

## Reporting a bug

Open an [issue](https://github.com/theamir29/pdf-master/issues) and include: your OS (macOS/Windows and version), which tool, what you expected and what happened instead. The contents of **Settings → Components** help a lot too.
