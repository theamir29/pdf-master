# Contributing

Thanks for your interest! This project runs on enthusiasm, and any help is welcome.

**Language:** [Русский](CONTRIBUTING.md) · **English**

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
my_tool: { n: "Display name", d: "What it does", ic: "#6c5ce7", accept: PDF_ACCEPT },
```

4. **Draw an icon** — add an SVG path to the `I` object under the same key. Use a 24×24 viewBox, outlines only (`fill="none"`), stroke width 1.7.

5. **Add options** (if the tool needs any) — a `case "my_tool":` branch in `buildOptions`.

6. **Pick a category** — add the key to the `CATS` array.

The preview wires itself up automatically. If the operation is fast (under a couple of seconds) list it in `AUTO_PREVIEW`; if it is slow, list it in `HEAVY_PREVIEW` so the preview runs on an explicit button press instead.

## Ground rules

- **No network access.** The app must work with the internet switched off. A pull request that adds an outbound request will not be merged.
- **Stay cross-platform.** Get program paths from `app/env.py` only — never hard-code `/Applications/...` or `C:\Program Files\...` elsewhere.
- **Error messages in plain language.** Not "Errno 2", but "Ghostscript was not found, install it with…". Messages are currently written in Russian; if you don't speak it, write them in English and note that in the PR — a maintainer will translate.
- **Comments explain *why*,** not what the line does.

## Before submitting

```bash
# imports and tool registry
./venv/bin/python -c "from app import ops, env, main; print('imports ok,', len(ops.TOOLS), 'tools')"
```

Manually run the tools your change touches and confirm the preview shows the correct result.

## Translating the interface

This is the most valuable contribution right now. All user-facing strings live in two places:

- `static/app.js` — the `TOOLS` object (tool names and descriptions), option labels inside `buildOptions`, and the various UI strings
- `static/index.html` — the sidebar, modal windows and the settings tabs

A pull request that extracts these into a simple dictionary and adds an English locale would be merged happily.

## Reporting a bug

Open an [issue](https://github.com/theamir29/pdf-master/issues) and include: your OS (macOS/Windows and version), which tool, what you expected and what happened instead. The contents of **Settings → Components** help a lot too.
