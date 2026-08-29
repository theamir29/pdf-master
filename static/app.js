/* PDF Мастер — интерфейс. Всё выполняется локально, без интернета. */
"use strict";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

const fmtSize = (b) => {
  if (b == null) return "";
  if (b < 1024) return b + " Б";
  if (b < 1048576) return (b / 1024).toFixed(1) + " КБ";
  if (b < 1073741824) return (b / 1048576).toFixed(2) + " МБ";
  return (b / 1073741824).toFixed(2) + " ГБ";
};
const toast = (msg, ms = 2800) => {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove("show"), ms);
};

const PDF_ACCEPT = ".pdf";
const IMG_ACCEPT = ".jpg,.jpeg,.png,.tif,.tiff,.bmp,.gif,.heic,.heif,.webp";
const OFFICE_ACCEPT = ".doc,.docx,.xls,.xlsx,.ppt,.pptx,.odt,.ods,.odp,.rtf,.txt";

/* ─────────── Иконки: собственный SVG-набор ─────────── */
const I = {
  doc: `<path d="M7 3.5h6.8L18.5 8v11a1.8 1.8 0 0 1-1.8 1.8H7A1.8 1.8 0 0 1 5.2 19V5.3A1.8 1.8 0 0 1 7 3.5Z"/><path d="M13.5 3.8V8h4.8"/>`,
  merge: `<path d="M6 4v3.2c0 3 2.4 4.8 6 4.8m6-8v3.2c0 3-2.4 4.8-6 4.8"/><path d="M12 12v6.6"/><path d="m9.4 16.3 2.6 2.9 2.6-2.9"/>`,
  split: `<circle cx="6" cy="6.8" r="2.3"/><circle cx="6" cy="17.2" r="2.3"/><path d="M8 8.2 19.5 16M8 15.8 19.5 8"/>`,
  remove_pages: `<path d="M7 3.5h6.8L18.5 8v11a1.8 1.8 0 0 1-1.8 1.8H7A1.8 1.8 0 0 1 5.2 19V5.3A1.8 1.8 0 0 1 7 3.5Z"/><path d="M13.5 3.8V8h4.8"/><path d="M9.2 14.5h5.6"/>`,
  organize: `<path d="M4 7h3c6 0 7 10 13 10"/><path d="M4 17h3c2.6 0 4.3-1.9 5.6-3.9M13.4 10.9C14.7 8.9 16.4 7 19 7"/><path d="m17.6 4.6 2.9 2.4-2.9 2.4M17.6 14.6l2.9 2.4-2.9 2.4"/>`,
  compress: `<path d="m5 5 5.2 5.2M10.2 6.6v3.6H6.6"/><path d="m19 19-5.2-5.2M13.8 17.4v-3.6h3.6"/><path d="M5 19 8.4 15.6M19 5l-3.4 3.4"/>`,
  repair: `<path d="M13.6 6.8a4.3 4.3 0 0 0-5.5 5.5l-4.3 4.3a2.05 2.05 0 1 0 2.9 2.9l4.3-4.3a4.3 4.3 0 0 0 5.5-5.5l-2.5 2.5-2.9-2.9 2.5-2.5Z"/>`,
  ocr: `<circle cx="10.5" cy="10.5" r="5.8"/><path d="M14.8 14.8 20 20"/><path d="M8.2 9.2h4.6M8.2 12h3.2"/>`,
  flatten: `<path d="m12 3.5 8.5 4.7L12 12.9 3.5 8.2 12 3.5Z"/><path d="m4 13.6 8 4.4 8-4.4"/>`,
  images_to_pdf: `<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="8.7" cy="9.8" r="1.5"/><path d="m6 16 3.8-3.8 2.7 2.7 2.6-2.6 3 3"/>`,
  office_to_pdf: `<path d="M7 3.5h6.8L18.5 8v11a1.8 1.8 0 0 1-1.8 1.8H7A1.8 1.8 0 0 1 5.2 19V5.3A1.8 1.8 0 0 1 7 3.5Z"/><path d="M13.5 3.8V8h4.8"/><path d="M8.5 12.5h7M8.5 15.7h5"/>`,
  html_to_pdf: `<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 3.9 5.2 3.9 8.5s-1.3 6.1-3.9 8.5c-2.6-2.4-3.9-5.2-3.9-8.5S9.4 5.9 12 3.5Z"/>`,
  pdf_to_images: `<rect x="3.5" y="7" width="17" height="12.5" rx="2"/><path d="m9 7 1.3-2.2h3.4L15 7"/><circle cx="12" cy="13" r="3.2"/>`,
  pdf_to_word: `<rect x="4" y="4" width="16" height="16" rx="4"/><text x="12" y="15.9" text-anchor="middle" font-size="10" font-weight="700" fill="currentColor" stroke="none" font-family="-apple-system,Segoe UI,Arial">W</text>`,
  pdf_to_pptx: `<rect x="4" y="4" width="16" height="16" rx="4"/><text x="12" y="15.9" text-anchor="middle" font-size="10" font-weight="700" fill="currentColor" stroke="none" font-family="-apple-system,Segoe UI,Arial">P</text>`,
  pdf_to_excel: `<rect x="4" y="4" width="16" height="16" rx="4"/><text x="12" y="15.9" text-anchor="middle" font-size="10" font-weight="700" fill="currentColor" stroke="none" font-family="-apple-system,Segoe UI,Arial">X</text>`,
  pdf_to_pdfa: `<rect x="4" y="4.5" width="16" height="4.6" rx="1.4"/><path d="M6 9.5V18a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V9.5"/><path d="M10 13.4h4"/>`,
  pdf_to_text: `<path d="M5 6h14M5 10.2h14M5 14.4h9M5 18.6h6"/>`,
  pdf_to_markdown: `<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M6.2 15v-5l2.1 2.4L10.4 10v5M17.8 10v5m0 0-1.9-2m1.9 2 1.9-2" stroke-width="1.5"/>`,
  extract_images: `<rect x="4" y="3.8" width="16" height="11.4" rx="2"/><circle cx="8.6" cy="7.6" r="1.3"/><path d="m6.2 12.8 3.2-3.2 2.3 2.3 2.2-2.2 3.6 3.4"/><path d="M12 17.4v4.2M9.7 19.6l2.3 2.2 2.3-2.2"/>`,
  rotate: `<path d="M20.8 5v4.2h-4.2"/><path d="M20.5 9.2a8.6 8.6 0 1 0 .5 3.6"/>`,
  page_numbers: `<path d="M9.8 4 8.2 20M15.8 4l-1.6 16M4.8 9.2h15M4.2 14.8h15"/>`,
  watermark: `<path d="M12 3.6s6 6.3 6 10a6 6 0 1 1-12 0c0-3.7 6-10 6-10Z"/><path d="M9.4 13.6a2.7 2.7 0 0 0 2.5 2.7"/>`,
  crop: `<path d="M7 2.5v12.7a1.8 1.8 0 0 0 1.8 1.8H21.5"/><path d="M2.5 7h12.7A1.8 1.8 0 0 1 17 8.8V21.5"/>`,
  edit: `<path d="m4 20 .9-3.9L16.3 4.7a2.15 2.15 0 0 1 3 3L7.9 19.1 4 20Z"/><path d="m14.6 6.4 3 3"/>`,
  metadata: `<path d="M12.9 3.5H19a1.5 1.5 0 0 1 1.5 1.5v6.1a1.5 1.5 0 0 1-.44 1.06l-8.3 8.3a1.5 1.5 0 0 1-2.12 0l-6.1-6.1a1.5 1.5 0 0 1 0-2.12l8.3-8.3a1.5 1.5 0 0 1 1.06-.44Z"/><circle cx="15.8" cy="8.2" r="1.2"/>`,
  protect: `<rect x="5.5" y="10.5" width="13" height="9" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/><path d="M12 13.8v2.4"/>`,
  unlock: `<rect x="5.5" y="10.5" width="13" height="9" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 6.9-.9"/><path d="M12 13.8v2.4"/>`,
  sign: `<path d="M3.5 17.5c2.6-6.5 4.4-9.8 5.7-9.8 1.9 0 .6 7.6 2.4 7.6 1.5 0 2.2-6 4-6 1.7 0 .7 6.6 2.5 6.6 1 0 1.7-1 2.4-2.2"/><path d="M3.5 21h17"/>`,
  redact: `<rect x="3.8" y="6.6" width="16.4" height="4.4" rx="1.2" fill="currentColor" stroke="none"/><path d="M4.6 15h10M4.6 18.4h6.5"/>`,
  compare: `<rect x="3.5" y="4.5" width="7.2" height="15" rx="1.6"/><rect x="13.3" y="4.5" width="7.2" height="15" rx="1.6"/><path d="M6 9h2.2M6 12.2h2.2M15.8 9H18M15.8 15.4H18"/>`,
  fileimg: `<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="8.7" cy="9.8" r="1.5"/><path d="m6 16 3.8-3.8 2.7 2.7 2.6-2.6 3 3"/>`,
  check: `<circle cx="12" cy="12" r="8.5"/><path d="m8.4 12.4 2.5 2.5 4.7-5.2"/>`,
  eye: `<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.9"/>`,
  refresh: `<path d="M20.5 5.5v4.6h-4.6"/><path d="M20 10a8.2 8.2 0 1 0-.6 5"/>`,
  zip: `<rect x="4.5" y="3.5" width="15" height="17" rx="2"/><path d="M11 4v2.2M13 6.2v2.2M11 8.4v2.2M13 10.6v2.2"/><rect x="10.6" y="13" width="2.8" height="3.6" rx="1"/>`,
  lock_done: `<rect x="5.5" y="10.5" width="13" height="9" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>`,
};

function svgIcon(id, size = 26) {
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${I[id] || I.doc}</svg>`;
}

/* ─────────── Каталог инструментов ─────────── */
const TOOLS = {
  merge:        { n: "Объединить PDF", d: "Собрать несколько PDF в один файл", ic: "#ff6b81", accept: PDF_ACCEPT, multi: true, min: 2 },
  split:        { n: "Разделить PDF", d: "Разбить документ на части или страницы", ic: "#ff9d5c", accept: PDF_ACCEPT },
  remove_pages: { n: "Удалить PDF-страницы", d: "Убрать ненужные страницы", ic: "#ff7070", accept: PDF_ACCEPT },
  organize:     { n: "Организовать PDF", d: "Переставить, повернуть, удалить страницы", ic: "#f78fb3", accept: PDF_ACCEPT, view: "organize" },
  compress:     { n: "Сжатие PDF", d: "Уменьшить размер без потери качества", ic: "#2ecc8f", accept: PDF_ACCEPT, multi: true },
  repair:       { n: "Восстановить PDF", d: "Починить повреждённый файл", ic: "#82c76d", accept: PDF_ACCEPT, multi: true },
  ocr:          { n: "OCR PDF", d: "Распознать текст в сканах", ic: "#35c4a2", accept: PDF_ACCEPT, multi: true },
  images_to_pdf:{ n: "Изображение в PDF", d: "JPG, PNG, HEIC → PDF", ic: "#f2c038", accept: IMG_ACCEPT, multi: true },
  office_to_pdf:{ n: "Office в PDF", d: "Word, Excel, PowerPoint → PDF", ic: "#5da8ff", accept: OFFICE_ACCEPT, multi: true },
  html_to_pdf:  { n: "HTML в PDF", d: "Сайт или HTML-файл → PDF", ic: "#ffa94d", accept: ".html,.htm", multi: true, filesOptional: true },
  pdf_to_images:{ n: "PDF в JPG", d: "Страницы → картинки JPG или PNG", ic: "#f5a623", accept: PDF_ACCEPT, multi: true },
  pdf_to_word:  { n: "PDF в Word", d: "Конвертация в редактируемый DOCX", ic: "#4a9df8", accept: PDF_ACCEPT, multi: true },
  pdf_to_pptx:  { n: "PDF в PowerPoint", d: "Страницы → слайды PPTX", ic: "#ff7f50", accept: PDF_ACCEPT, multi: true },
  pdf_to_excel: { n: "PDF в Excel", d: "Извлечь таблицы в XLSX", ic: "#34b36e", accept: PDF_ACCEPT, multi: true },
  pdf_to_pdfa:  { n: "PDF в PDF/A", d: "Архивный формат ISO", ic: "#7d8cff", accept: PDF_ACCEPT, multi: true },
  pdf_to_text:  { n: "PDF в текст", d: "Извлечь весь текст в TXT", ic: "#a99f8e", accept: PDF_ACCEPT, multi: true },
  pdf_to_markdown:{ n: "PDF в Markdown", d: "Текст со структурой для заметок и ИИ", ic: "#8d99ae", accept: PDF_ACCEPT, multi: true },
  extract_images:{ n: "Извлечь изображения", d: "Достать все картинки из PDF", ic: "#e8b23c", accept: PDF_ACCEPT, multi: true },
  rotate:       { n: "Повернуть PDF", d: "Повернуть страницы на 90/180/270°", ic: "#f48fb1", accept: PDF_ACCEPT, multi: true },
  page_numbers: { n: "Номера страниц", d: "Добавить нумерацию", ic: "#b388f5", accept: PDF_ACCEPT },
  watermark:    { n: "Водяной знак", d: "Текст или картинка поверх страниц", ic: "#64b5f6", accept: PDF_ACCEPT },
  crop:         { n: "Обрезка PDF", d: "Обрезать поля страниц", ic: "#f06292", accept: PDF_ACCEPT, view: "crop" },
  edit:         { n: "Редактировать PDF", d: "Текст, фигуры, картинки, выделение", ic: "#ba68c8", accept: PDF_ACCEPT, view: "edit" },
  metadata:     { n: "Метаданные PDF", d: "Название, автор, ключевые слова", ic: "#4db6ac", accept: PDF_ACCEPT, view: "metadata" },
  protect:      { n: "Защитить PDF", d: "Пароль и шифрование AES-256", ic: "#8fa3ad", accept: PDF_ACCEPT, multi: true },
  unlock:       { n: "Разблокировать PDF", d: "Снять пароль с файла", ic: "#4fc3f7", accept: PDF_ACCEPT, multi: true },
  sign:         { n: "Подписать PDF", d: "Поставить подпись на документ", ic: "#7986cb", accept: PDF_ACCEPT, view: "sign" },
  redact:       { n: "Скрыть данные", d: "Безвозвратно замазать текст", ic: "#6b7f8c", accept: PDF_ACCEPT, view: "redact" },
  compare:      { n: "Сравнение PDF", d: "Найти отличия двух документов", ic: "#4dd0e1", accept: PDF_ACCEPT, multi: true, min: 2, max: 2 },
  flatten:      { n: "Свести PDF", d: "Вжечь формы и аннотации в страницы", ic: "#b0a08d", accept: PDF_ACCEPT, multi: true },
};

const CATS = [
  ["Организовать PDF", ["merge", "split", "remove_pages", "organize"]],
  ["Оптимизация PDF", ["compress", "repair", "ocr", "flatten"]],
  ["Конвертировать в PDF", ["images_to_pdf", "office_to_pdf", "html_to_pdf"]],
  ["Конвертировать из PDF", ["pdf_to_images", "pdf_to_word", "pdf_to_pptx", "pdf_to_excel", "pdf_to_pdfa", "pdf_to_text", "pdf_to_markdown", "extract_images"]],
  ["Редактировать PDF", ["rotate", "page_numbers", "watermark", "crop", "edit", "metadata"]],
  ["Защита PDF", ["protect", "unlock", "sign", "redact", "compare"]],
];

/* Инструменты, где предпросмотр запускается сам (быстрые). Остальные — по кнопке. */
const AUTO_PREVIEW = new Set(["merge", "split", "remove_pages", "compress", "repair",
  "images_to_pdf", "office_to_pdf", "pdf_to_images", "rotate", "page_numbers",
  "watermark", "flatten", "extract_images", "metadata", "unlock", "protect"]);
/* Требуют явного нажатия «Показать» — операция долгая */
const HEAVY_PREVIEW = new Set(["ocr", "pdf_to_word", "pdf_to_pptx", "pdf_to_excel",
  "pdf_to_pdfa", "pdf_to_text", "pdf_to_markdown", "compare", "html_to_pdf"]);

/* ─────────── Состояние ─────────── */
const state = {
  view: "home", tool: null, files: [], pendingFiles: [],
  settings: {}, deps: [], running: false,
};

/* ─────────── API ─────────── */
async function apiUpload(fileList) {
  const fd = new FormData();
  [...fileList].forEach((f) => fd.append("files", f));
  const r = await fetch("/api/upload", { method: "POST", body: fd });
  if (!r.ok) throw new Error("Ошибка загрузки");
  return (await r.json()).files;
}

async function apiRun(tool, fileIds, options, assetBlob) {
  const fd = new FormData();
  fd.append("payload", JSON.stringify({ files: fileIds, options }));
  if (assetBlob) fd.append("asset", assetBlob, assetBlob.name || "asset.png");
  const r = await fetch("/api/run/" + tool, { method: "POST", body: fd });
  const data = await r.json();
  if (!r.ok || data.error) throw new Error(data.error || "Ошибка обработки");
  return data;
}

const apiJSON = (url, method = "GET", body) =>
  fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  }).then((r) => r.json());

/* ─────────── Навигация ─────────── */
function show(view) {
  state.view = view;
  $$(".view").forEach((v) => v.classList.remove("active"));
  $("#view-" + view).classList.add("active");
  $$(".nav-item").forEach((n) =>
    n.classList.toggle("active", n.dataset.view === (view === "tool" ? "tools" : view)));
  $("#content").scrollTop = 0;
  if (view === "home") renderHome();
  if (view === "tools") renderCatalog();
  if (view === "history") renderHistory();
  if (view === "settings") renderSettings();
}
$$(".nav-item").forEach((n) => n.addEventListener("click", () => show(n.dataset.view)));

/* ─────────── Утилиты DOM ─────────── */
function el(html) {
  const d = document.createElement("div");
  d.innerHTML = html.trim();
  return d.firstChild;
}
function pickFiles(accept, multiple, cb) {
  const inp = $("#global-file-input");
  inp.accept = accept;
  inp.multiple = !!multiple;
  inp.onchange = () => { cb([...inp.files]); inp.value = ""; };
  inp.click();
}
function setupDrop(zone, cb) {
  zone.addEventListener("dragover", (e) => { e.preventDefault(); zone.classList.add("drag"); });
  zone.addEventListener("dragleave", () => zone.classList.remove("drag"));
  zone.addEventListener("drop", (e) => {
    e.preventDefault(); zone.classList.remove("drag");
    cb([...e.dataTransfer.files]);
  });
}
function optRow(label, control, hint) {
  const row = el(`<div class="opt-row"><label class="opt-label">${label}${hint ? `<span class="opt-hint">${hint}</span>` : ""}</label></div>`);
  row.appendChild(control);
  return row;
}
function mkSelect(options, value) {
  const s = document.createElement("select");
  for (const [v, label] of options) {
    const o = document.createElement("option");
    o.value = v; o.textContent = label;
    s.appendChild(o);
  }
  if (value != null) s.value = value;
  return s;
}
function mkInput(type, value, attrs = {}) {
  const i = document.createElement("input");
  i.type = type;
  if (value != null) i.value = value;
  Object.assign(i, attrs);
  return i;
}
function mkSwitch(checked) {
  const w = el(`<label class="switch"><input type="checkbox"><span class="sl"></span></label>`);
  w.querySelector("input").checked = !!checked;
  return w;
}
function mkSeg(options, value) {
  const w = el(`<div class="seg"></div>`);
  for (const [v, label] of options) {
    const b = document.createElement("button");
    b.textContent = label; b.dataset.v = v;
    b.classList.toggle("on", v === value);
    b.addEventListener("click", () => {
      $$("button", w).forEach((x) => x.classList.remove("on"));
      b.classList.add("on");
    });
    w.appendChild(b);
  }
  return w;
}
const segVal = (w) => $("button.on", w)?.dataset.v;
function mkPosGrid(value = "bc") {
  const w = el(`<div class="pos-grid"></div>`);
  for (const p of ["tl", "tc", "tr", "ml", "mc", "mr", "bl", "bc", "br"]) {
    const b = document.createElement("button");
    b.dataset.v = p;
    b.classList.toggle("on", p === value);
    b.addEventListener("click", () => {
      $$("button", w).forEach((x) => x.classList.remove("on"));
      b.classList.add("on");
    });
    w.appendChild(b);
  }
  return w;
}

/* ─────────── Главная ─────────── */
async function renderHome() {
  const { history } = await apiJSON("/api/history");
  const seen = new Set(), recent = [];
  for (const h of history) {
    if (!seen.has(h.tool) && TOOLS[h.tool]) { seen.add(h.tool); recent.push(h.tool); }
    if (recent.length >= 6) break;
  }
  const box = $("#recent-tools");
  box.innerHTML = "";
  if (!recent.length) {
    box.innerHTML = '<div class="empty-note">Здесь появятся инструменты, которыми вы пользовались</div>';
  }
  recent.forEach((id) => box.appendChild(toolCard(id)));
}

function toolCard(id) {
  const t = TOOLS[id];
  const c = document.createElement("div");
  c.className = "tool-card";
  c.innerHTML = `<div class="tool-ico" style="background:${t.ic}1e;color:${t.ic}">${svgIcon(id)}</div>
    <div class="t-name">${t.n}</div><div class="t-desc">${t.d}</div>`;
  c.addEventListener("click", () => openTool(id));
  return c;
}

const homeDrop = $("#home-drop");
homeDrop.addEventListener("click", () =>
  pickFiles(PDF_ACCEPT + "," + IMG_ACCEPT + "," + OFFICE_ACCEPT, true, handleHomeFiles));
setupDrop(homeDrop, handleHomeFiles);

async function handleHomeFiles(files) {
  if (!files.length) return;
  toast("Загружаю файлы…");
  const infos = await apiUpload(files);
  const names = infos.map((f) => f.name.toLowerCase());
  const allImg = names.every((n) => /\.(jpe?g|png|tiff?|bmp|gif|heic|heif|webp)$/.test(n));
  const allOffice = names.every((n) => /\.(docx?|xlsx?|pptx?|odt|ods|odp|rtf|txt)$/.test(n));
  state.pendingFiles = infos;
  if (allImg) return openTool("images_to_pdf");
  if (allOffice) return openTool("office_to_pdf");
  show("tools");
  toast(`Файлов загружено: ${infos.length}. Выберите инструмент`, 3800);
}

/* ─────────── Каталог ─────────── */
function renderCatalog() {
  const box = $("#tools-catalog");
  box.innerHTML = "";
  if (state.pendingFiles.length) {
    box.appendChild(el(`<div class="pending-banner">${svgIcon("check", 18)}
      <span>Готово к работе файлов: <b>${state.pendingFiles.length}</b> — выберите, что с ними сделать</span></div>`));
  }
  for (const [cat, ids] of CATS) {
    box.appendChild(el(`<h2 class="cat-title">${cat}</h2>`));
    const grid = document.createElement("div");
    grid.className = "tool-grid";
    ids.forEach((id) => grid.appendChild(toolCard(id)));
    box.appendChild(grid);
  }
}

/* ═════════════ Просмотр результата ═════════════ */
class ResultView {
  constructor({ title = "Предпросмотр результата", onRefresh = null, compact = false } = {}) {
    this.data = null; this.outIdx = 0; this.page = 0; this.mode = "after";
    this.source = null;
    this.el = el(`<section class="result-view${compact ? " compact" : ""}">
      <header class="rv-head">
        <h3>${title}</h3>
        <div class="rv-head-actions"></div>
      </header>
      <div class="rv-tabs"></div>
      <div class="rv-body"></div>
      <footer class="rv-foot"></footer>
    </section>`);
    this.body = $(".rv-body", this.el);
    this.tabs = $(".rv-tabs", this.el);
    this.foot = $(".rv-foot", this.el);
    if (onRefresh) {
      const b = el(`<button class="btn secondary small">${svgIcon("refresh", 15)} Обновить</button>`);
      b.addEventListener("click", onRefresh);
      $(".rv-head-actions", this.el).appendChild(b);
      this.refreshBtn = b;
    }
    this.idle();
  }
  idle(msg = "Загрузите файл — здесь появится то, что получится") {
    this.tabs.innerHTML = ""; this.foot.innerHTML = "";
    this.body.innerHTML = `<div class="rv-empty">${svgIcon("eye", 30)}<div>${msg}</div></div>`;
  }
  loading(msg = "Готовлю предпросмотр…") {
    this.tabs.innerHTML = ""; this.foot.innerHTML = "";
    this.body.innerHTML = `<div class="rv-empty"><div class="spinner"></div><div>${msg}</div></div>`;
  }
  error(msg) {
    this.tabs.innerHTML = ""; this.foot.innerHTML = "";
    this.body.innerHTML = `<div class="rv-error">${msg}</div>`;
  }
  setSource(file) { this.source = file || null; }
  show(data) {
    this.data = data; this.outIdx = 0; this.page = 0; this.mode = "after";
    this.render();
  }
  get out() { return this.data?.outputs?.[this.outIdx]; }

  render() {
    const d = this.data, o = this.out;
    this.tabs.innerHTML = ""; this.foot.innerHTML = "";
    if (!d || !o) return this.idle("Нет результата");

    // переключение между несколькими файлами результата
    if (d.outputs.length > 1) {
      const chips = el(`<div class="rv-chips"></div>`);
      d.outputs.forEach((x, i) => {
        const c = el(`<button class="${i === this.outIdx ? "on" : ""}">${x.name.length > 22 ? x.name.slice(0, 20) + "…" : x.name}</button>`);
        c.addEventListener("click", () => { this.outIdx = i; this.page = 0; this.render(); });
        chips.appendChild(c);
      });
      if (d.more) chips.appendChild(el(`<span class="rv-more">+${d.more}</span>`));
      this.tabs.appendChild(chips);
    }
    // было / стало
    if (this.source && (o.kind === "pdf" || o.kind === "encrypted")) {
      const sw = el(`<div class="seg rv-ba"><button data-m="before">Было</button><button data-m="after">Стало</button></div>`);
      $$("button", sw).forEach((b) => {
        b.classList.toggle("on", b.dataset.m === this.mode);
        b.addEventListener("click", () => { this.mode = b.dataset.m; this.render(); });
      });
      this.tabs.appendChild(sw);
    }

    this.body.innerHTML = "";
    if (o.kind === "text") {
      this.body.appendChild(el(`<pre class="rv-text">${escapeHtml(o.text || "")}</pre>`));
    } else if (o.kind === "zip") {
      const list = (o.entries || []).map((n) => `<li>${escapeHtml(n)}</li>`).join("");
      this.body.appendChild(el(`<div class="rv-zip">${svgIcon("zip", 26)}
        <div><b>Архив из ${o.count} файлов</b><ul>${list}</ul>
        ${o.count > (o.entries || []).length ? `<div class="opt-hint">…и ещё ${o.count - o.entries.length}</div>` : ""}</div></div>`));
    } else if (o.kind === "encrypted") {
      this.body.appendChild(el(`<div class="rv-locked">${svgIcon("lock_done", 34)}
        <div><b>Файл будет защищён паролем</b>
        <div class="opt-hint">Содержимое зашифровано — открыть можно только с паролем.
        Переключитесь на «Было», чтобы проверить исходные страницы.</div></div></div>`));
    } else if (o.kind === "office" && !o.id) {
      this.body.appendChild(el(`<div class="rv-empty">${svgIcon(state.tool, 28)}
        <div>Файл <b>${escapeHtml(o.name)}</b> будет создан.<br>
        <span class="opt-hint">Для показа страниц нужен LibreOffice (Настройки → Компоненты)</span></div></div>`));
    } else if (o.kind === "pdf" || o.kind === "image" || o.kind === "office") {
      this.renderPages(o);
    } else {
      this.body.appendChild(el(`<div class="rv-empty">${svgIcon("doc", 28)}
        <div>Будет создан файл <b>${escapeHtml(o.name)}</b></div></div>`));
    }

    // подпись под просмотром
    const parts = [];
    if (o.size != null) parts.push(fmtSize(o.size));
    if (o.pages) parts.push(`${o.pages} стр.`);
    if (state.tool === "compress" && d.in_size && o.size) {
      const pct = Math.max(0, 100 - (o.size / d.in_size) * 100).toFixed(0);
      parts.push(`<b class="good">меньше на ${pct}%</b>`);
    }
    this.foot.innerHTML = `<span class="rv-name">${escapeHtml(o.name)}</span>
      <span class="rv-meta">${parts.join(" · ")}</span>`;
    if (d.trimmed) {
      this.foot.appendChild(el(`<div class="rv-note">Предпросмотр по первым ${d.trim_pages} страницам — так быстрее. Кнопка «Выполнить» обработает весь документ.</div>`));
    }
    if (o.text_head && ["ocr", "redact", "pdf_to_text"].includes(state.tool)) {
      this.foot.appendChild(el(`<div class="rv-note">Текст в файле: «${escapeHtml(o.text_head.slice(0, 150))}…»</div>`));
    }
  }

  renderPages(o) {
    const showingBefore = this.mode === "before" && this.source;
    const fid = showingBefore ? this.source.id : o.id;
    const total = showingBefore ? (this.source.pages || 1) : (o.pages || 1);
    if (!fid) return this.body.appendChild(el(`<div class="rv-empty">Нет предпросмотра</div>`));
    this.page = Math.min(this.page, total - 1);

    const stage = el(`<div class="rv-stage"><img alt="Страница ${this.page + 1}"></div>`);
    const img = $("img", stage);
    img.src = `/api/thumb/${fid}?page=${this.page}&w=760`;
    img.addEventListener("click", () => openLightbox(fid, this.page, total));
    this.body.appendChild(stage);

    if (total > 1) {
      const nav = el(`<div class="rv-nav">
        <button ${this.page === 0 ? "disabled" : ""}>‹</button>
        <span>Страница ${this.page + 1} из ${total}</span>
        <button ${this.page >= total - 1 ? "disabled" : ""}>›</button></div>`);
      const [prev, next] = $$("button", nav);
      prev.addEventListener("click", () => { this.page--; this.render(); });
      next.addEventListener("click", () => { this.page++; this.render(); });
      this.body.appendChild(nav);
      if (total <= 12) {
        const strip = el(`<div class="rv-strip"></div>`);
        for (let k = 0; k < total; k++) {
          const th = el(`<img class="${k === this.page ? "on" : ""}" loading="lazy" src="/api/thumb/${fid}?page=${k}&w=90">`);
          th.addEventListener("click", () => { this.page = k; this.render(); });
          strip.appendChild(th);
        }
        this.body.appendChild(strip);
      }
    }
  }
}

const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function openLightbox(fid, page, total) {
  const m = $("#lightbox");
  const img = $("#lb-img");
  let cur = page;
  const load = () => {
    img.src = `/api/thumb/${fid}?page=${cur}&w=1500`;
    $("#lb-label").textContent = `Страница ${cur + 1} из ${total}`;
    $("#lb-prev").disabled = cur === 0;
    $("#lb-next").disabled = cur >= total - 1;
  };
  $("#lb-prev").onclick = () => { if (cur > 0) { cur--; load(); } };
  $("#lb-next").onclick = () => { if (cur < total - 1) { cur++; load(); } };
  load();
  m.classList.add("open");
}
$("#lightbox").addEventListener("click", (e) => {
  if (e.target.id === "lightbox" || e.target.id === "lb-close") e.currentTarget.classList.remove("open");
});
addEventListener("keydown", (e) => {
  if (e.key === "Escape") $$(".modal-bg.open").forEach((m) => m.classList.remove("open"));
});

/* ─────────── Движок предпросмотра ─────────── */
class PreviewController {
  constructor(view, { collect, asset }) {
    this.view = view; this.collect = collect; this.asset = asset;
    this.timer = null; this.ctrl = null; this.token = 0;
  }
  schedule(delay = 800) {
    if (!AUTO_PREVIEW.has(state.tool)) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.run(), delay);
  }
  async run() {
    if (!state.files.length && !TOOLS[state.tool].filesOptional) return this.view.idle();
    clearTimeout(this.timer);
    this.ctrl?.abort();
    const ctrl = new AbortController();
    this.ctrl = ctrl;
    const my = ++this.token;
    this.view.setSource(state.files[0] || null);
    this.view.loading(HEAVY_PREVIEW.has(state.tool)
      ? "Считаю результат, это может занять несколько секунд…" : "Готовлю предпросмотр…");
    try {
      let o;
      try { o = this.collect(); }
      catch (e) { return this.view.error(e.message); }
      const fd = new FormData();
      fd.append("payload", JSON.stringify({ files: state.files.map((f) => f.id), options: o }));
      const ab = this.asset?.();
      if (ab) fd.append("asset", ab, ab.name || "asset.png");
      const r = await fetch("/api/preview/" + state.tool, { method: "POST", body: fd, signal: ctrl.signal });
      const data = await r.json();
      if (my !== this.token) return;
      if (data.error) return this.view.error(data.error);
      this.view.show(data);
    } catch (e) {
      if (e.name !== "AbortError" && my === this.token) this.view.error(e.message);
    }
  }
}

/* ─────────── Открытие инструмента ─────────── */
function openTool(id) {
  const t = TOOLS[id];
  state.tool = id;
  state.files = [];
  $("#tool-ico").innerHTML = svgIcon(id, 22);
  $("#tool-ico").style.background = t.ic + "1e";
  $("#tool-ico").style.color = t.ic;
  $("#tool-title").textContent = t.n;
  $("#tool-sub").textContent = t.d;
  show("tool");

  if (state.pendingFiles.length) {
    const ok = state.pendingFiles.filter((f) => {
      const ext = "." + f.name.split(".").pop().toLowerCase();
      return t.accept.includes(ext);
    });
    if (ok.length) state.files = (t.multi || t.min > 1) ? ok : [ok[0]];
    state.pendingFiles = [];
  }
  renderToolBody();
}
$("#tool-back").addEventListener("click", () => show("tools"));

function renderToolBody() {
  const t = TOOLS[state.tool];
  const body = $("#tool-body");
  const actions = $("#tool-actions");
  body.innerHTML = "";
  actions.innerHTML = "";

  // Шаг 1 — файлы ещё не выбраны
  if (!state.files.length && !t.filesOptional) {
    const dz = el(`<div class="dropzone big"><div class="dz-ico">${svgIcon(state.tool, 34)}</div>
      <button class="btn">Выбрать файлы</button>
      <div class="dz-note">или перетащите сюда${t.min === 2 ? " — нужно минимум 2 файла" : ""}<br>
      <span class="dz-formats">Поддерживается: ${t.accept.replace(/\./g, " ").toUpperCase().trim()}</span></div></div>`);
    dz.addEventListener("click", () => pickFiles(t.accept, t.multi || t.min > 1, onToolFiles));
    setupDrop(dz, onToolFiles);
    body.appendChild(dz);
    return;
  }

  if (t.view === "organize") return renderOrganize(body, actions);
  if (t.view === "crop") return renderCrop(body, actions);
  if (t.view === "sign") return renderSign(body, actions);
  if (t.view === "edit") return renderEdit(body, actions);
  if (t.view === "redact") return renderRedact(body, actions);
  if (t.view === "metadata") return renderMetadata(body, actions);

  // Стандартная раскладка: слева файлы и настройки, справа живой результат
  const layout = el(`<div class="tool-layout"><div class="tool-main"></div><aside class="tool-side"></aside></div>`);
  const main = $(".tool-main", layout), side = $(".tool-side", layout);
  body.appendChild(layout);

  main.appendChild(sectionTitle("1", "Файлы"));
  main.appendChild(fileListBox());
  const { panel, collect, asset } = buildOptions(state.tool);
  if (panel) {
    main.appendChild(sectionTitle("2", "Настройки"));
    main.appendChild(panel);
  }

  const view = new ResultView({ onRefresh: () => ctrl.run() });
  const ctrl = new PreviewController(view, { collect: collect || (() => ({})), asset });
  side.appendChild(view.el);
  if (HEAVY_PREVIEW.has(state.tool)) {
    const b = el(`<button class="btn secondary preview-cta">${svgIcon("eye", 16)} Показать, что получится</button>`);
    b.addEventListener("click", () => ctrl.run());
    side.appendChild(b);
    view.idle("Нажмите «Показать, что получится» — операция небыстрая, поэтому запускается вручную");
  }
  if (panel) {
    const kick = () => ctrl.schedule();
    panel.addEventListener("input", kick);
    panel.addEventListener("change", kick);
    panel.addEventListener("click", (e) => {
      if (e.target.closest(".seg button, .pos-grid button, .switch")) kick();
    });
  }
  if (state.files.length) ctrl.schedule(250);

  actions.appendChild(runButton(async () => {
    const o = collect ? collect() : {};
    return apiRun(state.tool, state.files.map((f) => f.id), o, asset?.());
  }));
}

const sectionTitle = (num, text) =>
  el(`<div class="step-title"><span class="step-num">${num}</span>${text}</div>`);

async function onToolFiles(files) {
  if (!files.length) return;
  const t = TOOLS[state.tool];
  toast("Загружаю…");
  try {
    const infos = await apiUpload(files);
    state.files = (t.multi || t.min > 1) ? state.files.concat(infos) : [infos[0]];
    if (t.max && state.files.length > t.max) state.files = state.files.slice(0, t.max);
    renderToolBody();
  } catch (e) { toast("Ошибка загрузки: " + e.message); }
}

function fileListBox() {
  const t = TOOLS[state.tool];
  const box = el(`<div></div>`);
  const list = el(`<div class="file-list"></div>`);
  state.files.forEach((f, i) => {
    const isDoc = /\.(pdf|docx?|xlsx?|pptx?|html?|txt|rtf|odt|ods|odp)$/i.test(f.name);
    const row = el(`<div class="file-row">
      <span class="f-ico">${svgIcon(isDoc ? "doc" : "fileimg", 20)}</span>
      <span class="f-name" title="${escapeHtml(f.name)}">${escapeHtml(f.name)}</span>
      <span class="f-meta">${f.pages ? f.pages + " стр · " : ""}${fmtSize(f.size)}${f.encrypted ? " · защищён" : ""}</span>
      <button class="f-del" title="Убрать">✕</button></div>`);
    if (state.files.length > 1 && (t.multi || t.min > 1)) {
      row.setAttribute("draggable", "true");
      row.classList.add("draggable");
      row.addEventListener("dragstart", (e) => { e.dataTransfer.setData("text/plain", i); row.classList.add("dragging"); });
      row.addEventListener("dragend", () => row.classList.remove("dragging"));
      row.addEventListener("dragover", (e) => { e.preventDefault(); row.classList.add("dragover"); });
      row.addEventListener("dragleave", () => row.classList.remove("dragover"));
      row.addEventListener("drop", (e) => {
        e.preventDefault(); row.classList.remove("dragover");
        const from = +e.dataTransfer.getData("text/plain");
        const [m] = state.files.splice(from, 1);
        state.files.splice(i, 0, m);
        renderToolBody();
      });
    }
    row.querySelector(".f-del").addEventListener("click", () => {
      state.files.splice(i, 1);
      renderToolBody();
    });
    list.appendChild(row);
  });
  box.appendChild(list);
  if (t.multi || t.min > 1) {
    const add = el(`<button class="btn secondary small add-files">+ Добавить файлы</button>`);
    add.addEventListener("click", () => pickFiles(t.accept, true, onToolFiles));
    box.appendChild(add);
    if (state.files.length > 1)
      box.appendChild(el(`<div class="opt-hint">Порядок можно менять перетаскиванием</div>`));
  }
  return box;
}

/* ─────────── Кнопка запуска и результат ─────────── */
function runButton(runFn, label = "Выполнить") {
  const btn = el(`<button class="btn run-btn">${label}</button>`);
  btn.addEventListener("click", async () => {
    if (state.running) return;
    const t = TOOLS[state.tool];
    if (t.min && state.files.length < t.min) return toast(`Нужно минимум ${t.min} файла`);
    state.running = true;
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner tiny"></span> Обработка…`;
    const t0 = Date.now();
    const timer = setInterval(() => {
      btn.innerHTML = `<span class="spinner tiny"></span> Обработка… ${Math.round((Date.now() - t0) / 1000)} c`;
    }, 500);
    try {
      const res = await runFn();
      showResult(res);
    } catch (e) {
      showRunError(e.message);
    } finally {
      clearInterval(timer);
      btn.disabled = false;
      btn.textContent = label;
      state.running = false;
    }
  });
  return btn;
}

function showRunError(msg) {
  $$("#done-modal .error-box").forEach((x) => x.remove());
  toast("Не получилось: " + msg, 5000);
  const body = $("#tool-body");
  $$(".error-box", body).forEach((x) => x.remove());
  const box = el(`<div class="error-box">${escapeHtml(msg)}</div>`);
  body.prepend(box);
  box.scrollIntoView({ behavior: "smooth", block: "center" });
}

function showResult(res) {
  const m = $("#done-modal");
  const body = $("#done-body");
  body.innerHTML = "";
  $("#done-title").textContent = `Готово за ${res.duration} c`;

  const view = new ResultView({ title: "Что получилось", compact: true });
  view.setSource(state.files[0] || null);
  view.show({ outputs: res.outputs, in_size: res.in_size, more: 0 });
  body.appendChild(view.el);

  const list = el(`<div class="done-files"></div>`);
  for (const o of res.outputs) {
    const row = el(`<div class="out-row"><span class="o-ico">${svgIcon("check", 19)}</span>
      <span class="o-name">${escapeHtml(o.name)}</span>
      <span class="f-meta">${fmtSize(o.size)}</span></div>`);
    const open = el(`<button class="btn secondary small">Открыть</button>`);
    open.addEventListener("click", () => apiJSON("/api/openfile", "POST", { path: o.path }));
    const rev = el(`<button class="btn secondary small">Показать в папке</button>`);
    rev.addEventListener("click", () => apiJSON("/api/reveal", "POST", { path: o.path }));
    row.append(open, rev);
    list.appendChild(row);
  }
  body.appendChild(list);
  m.classList.add("open");
}
$("#done-close").addEventListener("click", () => $("#done-modal").classList.remove("open"));
$("#done-new").addEventListener("click", () => {
  $("#done-modal").classList.remove("open");
  state.files = [];
  renderToolBody();
});
$("#done-modal").addEventListener("click", (e) => {
  if (e.target.id === "done-modal") e.currentTarget.classList.remove("open");
});

/* ─────────── Панели настроек ─────────── */
function buildOptions(tool) {
  const p = el(`<div class="options-panel"></div>`);
  const add = (label, ctrl, hint) => { p.appendChild(optRow(label, ctrl, hint)); return ctrl; };
  const S = state.settings;

  switch (tool) {
    case "merge": {
      const name = add("Имя итогового файла", mkInput("text", "объединено.pdf"));
      return { panel: p, collect: () => ({ filename: name.value || "объединено.pdf" }) };
    }
    case "split": {
      const mode = add("Режим", mkSeg([["ranges", "Диапазоны"], ["every", "Каждые N"], ["extract", "Извлечь"]], "ranges"));
      const pages = add("Страницы", mkInput("text", "", { placeholder: "1-3, 4-8, 10" }),
        "Диапазоны через запятую. Каждый станет отдельным файлом");
      const every = add("Страниц в части", mkInput("number", 1, { min: 1, style: "min-width:90px" }));
      const ma = add("Собрать всё обратно в один PDF", mkSwitch(false));
      return { panel: p, collect: () => ({ mode: segVal(mode), pages: pages.value,
        every: +every.value || 1, merge_after: ma.querySelector("input").checked }) };
    }
    case "remove_pages": {
      const pages = add("Удалить страницы", mkInput("text", "", { placeholder: "2, 5-7" }),
        "Остальные останутся на месте");
      return { panel: p, collect: () => ({ pages: pages.value }) };
    }
    case "compress": {
      const lvl = add("Степень сжатия", mkSeg([["low", "Слабая"], ["recommended", "Рекомендуемая"], ["extreme", "Максимальная"]], S.compress_level || "recommended"),
        "Максимальная сильнее ужимает картинки");
      return { panel: p, collect: () => ({ level: segVal(lvl) }) };
    }
    case "repair": case "flatten": case "office_to_pdf": case "extract_images":
    case "pdf_to_word": case "pdf_to_pptx": case "pdf_to_excel": case "pdf_to_text":
    case "pdf_to_markdown": case "compare":
      return { panel: null, collect: () => ({}) };
    case "ocr": {
      const langs = S.ocr_langs || ["rus", "eng"];
      const avail = state.ocrLangs || ["rus", "eng"];
      const names = { rus: "Русский", eng: "Английский", uzb: "Узбекский", kaz: "Казахский",
        deu: "Немецкий", fra: "Французский", spa: "Испанский", ukr: "Украинский", tur: "Турецкий" };
      const boxes = {};
      for (const code of avail.filter((c) => names[c]).slice(0, 6)) {
        boxes[code] = add(names[code], mkSwitch(langs.includes(code)));
      }
      const force = add("Распознать заново", mkSwitch(false), "Даже если текстовый слой уже есть");
      const deskew = add("Выровнять перекос", mkSwitch(true));
      return { panel: p, collect: () => ({
        langs: Object.keys(boxes).filter((c) => boxes[c].querySelector("input").checked),
        force: force.querySelector("input").checked,
        deskew: deskew.querySelector("input").checked,
      }) };
    }
    case "images_to_pdf": {
      const size = add("Размер страницы", mkSeg([["A4", "A4"], ["letter", "Letter"], ["fit", "По фото"]], "A4"));
      const orient = add("Ориентация", mkSeg([["portrait", "Книжная"], ["landscape", "Альбомная"]], "portrait"));
      const margin = add("Поля, мм", mkInput("number", 10, { min: 0, max: 50, style: "min-width:90px" }));
      const merge = add("Все фото в один PDF", mkSwitch(true));
      return { panel: p, collect: () => ({
        page_size: segVal(size), orientation: segVal(orient),
        margin: +margin.value || 0, merge: merge.querySelector("input").checked,
      }) };
    }
    case "html_to_pdf": {
      const url = add("Адрес страницы", mkInput("text", "", { placeholder: "wikipedia.org" }),
        "Или добавьте HTML-файлы — можно и то и другое");
      return { panel: p, collect: () => ({ url: url.value.trim() }) };
    }
    case "pdf_to_images": {
      const fmt = add("Формат", mkSeg([["jpg", "JPG"], ["png", "PNG"]], "jpg"));
      const dpi = add("Качество, DPI", mkSeg([["100", "100"], ["150", "150"], ["300", "300"]], "150"));
      const pages = add("Страницы", mkInput("text", "", { placeholder: "все" }));
      return { panel: p, collect: () => ({ format: segVal(fmt), dpi: +segVal(dpi), pages: pages.value }) };
    }
    case "pdf_to_pdfa": {
      const lvl = add("Уровень соответствия", mkSeg([["1b", "PDF/A-1b"], ["2b", "PDF/A-2b"], ["3b", "PDF/A-3b"]], S.pdfa_level || "2b"));
      return { panel: p, collect: () => ({ level: segVal(lvl) }) };
    }
    case "rotate": {
      const angle = add("Угол", mkSeg([["90", "90° вправо"], ["180", "180°"], ["270", "90° влево"]], "90"));
      const apply = add("Применить к", mkSeg([["all", "Всем"], ["odd", "Нечётным"], ["even", "Чётным"], ["range", "Выбранным"]], "all"));
      const pages = add("Страницы", mkInput("text", "", { placeholder: "1-3" }));
      return { panel: p, collect: () => ({ angle: +segVal(angle), apply: segVal(apply), pages: pages.value }) };
    }
    case "page_numbers": {
      const pos = add("Положение", mkPosGrid("bc"));
      const fmt = add("Формат", mkSelect([["{n}", "1"], ["{n} из {total}", "1 из N"], ["Стр. {n}", "Стр. 1"], ["— {n} —", "— 1 —"]], "{n}"));
      const font = add("Шрифт", mkSelect([["arial", "Arial"], ["times", "Times New Roman"], ["courier", "Courier"], ["verdana", "Verdana"], ["georgia", "Georgia"]], "arial"));
      const size = add("Размер", mkInput("number", 12, { min: 6, max: 48, style: "min-width:90px" }));
      const start = add("Начать с числа", mkInput("number", 1, { min: 1, style: "min-width:90px" }));
      const color = add("Цвет", mkInput("color", "#000000"));
      const pages = add("Страницы", mkInput("text", "", { placeholder: "все" }));
      const cover = add("Пропустить обложку", mkSwitch(false), "Первая страница без номера");
      const facing = add("Зеркально для разворотов", mkSwitch(false), "Номера снаружи, как в книге");
      return { panel: p, collect: () => ({
        position: $("button.on", pos)?.dataset.v || "bc", format: fmt.value, font: font.value,
        size: +size.value || 12, start: +start.value || 1, color: color.value, pages: pages.value,
        first_cover: cover.querySelector("input").checked,
        facing: facing.querySelector("input").checked,
      }) };
    }
    case "watermark": {
      const mode = add("Тип", mkSeg([["text", "Текст"], ["image", "Картинка"]], "text"));
      const text = add("Текст", mkInput("text", S.watermark_text || "КОНФИДЕНЦИАЛЬНО"));
      let imgFile = null;
      const pick = el(`<button class="btn secondary small">Выбрать картинку…</button>`);
      pick.addEventListener("click", () => pickFiles(IMG_ACCEPT, false, (fs) => {
        imgFile = fs[0];
        pick.textContent = imgFile ? imgFile.name : "Выбрать картинку…";
        pick.dispatchEvent(new Event("change", { bubbles: true }));
      }));
      add("Файл картинки", pick);
      const font = add("Шрифт", mkSelect([["arial", "Arial"], ["times", "Times New Roman"], ["courier", "Courier"], ["verdana", "Verdana"], ["georgia", "Georgia"]], "arial"));
      const style = add("Начертание", mkSeg([["", "Обычный"], ["bold", "Жирный"], ["italic", "Курсив"]], "bold"));
      const size = add("Размер", mkInput("number", 48, { min: 8, max: 200, style: "min-width:90px" }));
      const color = add("Цвет", mkInput("color", "#d53f4a"));
      const op = add("Прозрачность", mkSelect([["0.15", "15%"], ["0.25", "25%"], ["0.5", "50%"], ["0.8", "80%"], ["1", "Без прозрачности"]], "0.25"));
      const rot = add("Поворот, °", mkInput("number", 45, { min: 0, max: 360, style: "min-width:90px" }));
      const pos = add("Положение", mkPosGrid("mc"));
      const mosaic = add("Мозаикой по всей странице", mkSwitch(false));
      const layer = add("Слой", mkSeg([["over", "Поверх"], ["under", "Под текстом"]], "over"));
      const pages = add("Страницы", mkInput("text", "", { placeholder: "все" }));
      return {
        panel: p,
        collect: () => ({
          mode: segVal(mode), text: text.value, size: +size.value || 48,
          font: font.value, style: segVal(style), color: color.value,
          opacity: +op.value, rotation: +rot.value || 0,
          position: $("button.on", pos)?.dataset.v || "mc",
          mosaic: mosaic.querySelector("input").checked, layer: segVal(layer),
          pages: pages.value,
        }),
        asset: () => (segVal(mode) === "image" ? imgFile : null),
      };
    }
    case "protect": {
      const pw = add("Пароль", mkInput("password", "", { placeholder: "обязательно" }));
      const pw2 = add("Повторите пароль", mkInput("password", ""));
      const pr = add("Разрешить печать", mkSwitch(true));
      const cp = add("Разрешить копирование текста", mkSwitch(false));
      return { panel: p, collect: () => {
        if (!pw.value) throw new Error("Укажите пароль");
        if (pw.value !== pw2.value) throw new Error("Пароли не совпадают");
        return { password: pw.value, allow_print: pr.querySelector("input").checked,
                 allow_copy: cp.querySelector("input").checked };
      } };
    }
    case "unlock": {
      const pw = add("Пароль файла", mkInput("password", "", { placeholder: "если требуется" }));
      return { panel: p, collect: () => ({ password: pw.value }) };
    }
    default: return { panel: null, collect: () => ({}) };
  }
}

/* ═════════════ Организовать PDF ═════════════ */
function renderOrganize(body, actions) {
  const f = state.files[0];
  let order = Array.from({ length: f.pages || 0 }, (_, i) => ({ page: i, rotation: 0 }));
  body.appendChild(el(`<div class="editor-hint">Перетаскивайте страницы мышью, поворачивайте и удаляйте.
    Сетка ниже — это и есть будущий документ, страница за страницей.</div>`));
  const grid = el(`<div class="page-grid"></div>`);
  const counter = el(`<div class="opt-hint org-count"></div>`);

  function draw() {
    grid.innerHTML = "";
    counter.textContent = `В итоговом документе будет страниц: ${order.length} (было ${f.pages})`;
    order.forEach((item, idx) => {
      const cell = el(`<div class="page-cell" draggable="true">
        <img src="/api/thumb/${f.id}?page=${item.page}&w=220" style="transform:rotate(${item.rotation}deg)">
        <div class="p-num">${idx + 1} <span>(была ${item.page + 1})</span></div>
        <div class="p-actions"><button title="Повернуть">↻</button><button title="Удалить">✕</button></div></div>`);
      const [rotB, delB] = $$("button", cell);
      rotB.addEventListener("click", () => { item.rotation = (item.rotation + 90) % 360; draw(); });
      delB.addEventListener("click", () => { order.splice(idx, 1); draw(); });
      cell.addEventListener("dragstart", (e) => { e.dataTransfer.setData("text/plain", idx); cell.classList.add("dragging"); });
      cell.addEventListener("dragend", () => cell.classList.remove("dragging"));
      cell.addEventListener("dragover", (e) => { e.preventDefault(); cell.classList.add("dragover"); });
      cell.addEventListener("dragleave", () => cell.classList.remove("dragover"));
      cell.addEventListener("drop", (e) => {
        e.preventDefault(); cell.classList.remove("dragover");
        const from = +e.dataTransfer.getData("text/plain");
        const [moved] = order.splice(from, 1);
        order.splice(idx, 0, moved);
        draw();
      });
      grid.appendChild(cell);
    });
  }
  draw();
  body.append(counter, grid);
  actions.appendChild(previewButton(() => ({ order })));
  actions.appendChild(runButton(() => {
    if (!order.length) throw new Error("Не осталось ни одной страницы");
    return apiRun("organize", [f.id], { order });
  }, "Сохранить порядок"));
}

/* Кнопка «Предпросмотр» для инструментов с холстом — открывает окно с результатом */
function previewButton(collect, asset) {
  const b = el(`<button class="btn secondary">${svgIcon("eye", 16)} Предпросмотр</button>`);
  b.addEventListener("click", async () => {
    const m = $("#preview-modal");
    const box = $("#preview-body");
    box.innerHTML = "";
    const view = new ResultView({ title: "Так будет выглядеть результат", compact: true });
    view.setSource(state.files[0] || null);
    box.appendChild(view.el);
    m.classList.add("open");
    view.loading();
    try {
      const fd = new FormData();
      fd.append("payload", JSON.stringify({ files: state.files.map((f) => f.id), options: collect() }));
      const ab = asset?.();
      if (ab) fd.append("asset", ab, ab.name || "asset.png");
      const r = await fetch("/api/preview/" + state.tool, { method: "POST", body: fd });
      const data = await r.json();
      if (data.error) view.error(data.error); else view.show(data);
    } catch (e) { view.error(e.message); }
  });
  return b;
}
$("#preview-close").addEventListener("click", () => $("#preview-modal").classList.remove("open"));
$("#preview-modal").addEventListener("click", (e) => {
  if (e.target.id === "preview-modal") e.currentTarget.classList.remove("open");
});

/* ═════════════ Постраничный редактор ═════════════ */
class StageEditor {
  constructor(container, file, opts = {}) {
    this.file = file;
    this.page = 0;
    this.pages = file.pages || 1;
    this.elements = [];
    this.sel = null;
    this.opts = opts;
    this.displayW = opts.width || 680;

    this.wrap = el(`<div class="editor-canvas-box">
      <div class="page-nav">
        <button data-nav="-1">‹</button><span class="pn-label"></span><button data-nav="1">›</button>
      </div>
      <div class="editor-stage"><img></div></div>`);
    container.appendChild(this.wrap);
    this.stage = $(".editor-stage", this.wrap);
    this.img = $("img", this.stage);
    $$("button[data-nav]", this.wrap).forEach((b) =>
      b.addEventListener("click", () => this.goto(this.page + +b.dataset.nav)));
    this.stage.addEventListener("mousedown", (e) => this.onStageDown(e));
    this.render();
  }
  async goto(p) {
    if (p < 0 || p >= this.pages) return;
    this.page = p; this.sel = null;
    this.render();
  }
  async render() {
    $(".pn-label", this.wrap).textContent = `Страница ${this.page + 1} из ${this.pages}`;
    const info = await apiJSON(`/api/pageinfo/${this.file.id}?page=${this.page}`);
    this.ptW = info.w; this.ptH = info.h;
    this.scale = this.displayW / info.w;
    const dpr = (devicePixelRatio >= 1 && devicePixelRatio <= 3) ? devicePixelRatio : 1;
    this.img.src = `/api/thumb/${this.file.id}?page=${this.page}&w=${Math.round(this.displayW * dpr)}`;
    this.img.style.width = this.displayW + "px";
    this.img.style.height = Math.round(info.h * this.scale) + "px";
    $$(".ed-el", this.stage).forEach((x) => x.remove());
    this.elements.filter((e) => e.page === this.page).forEach((e) => this.mount(e));
  }
  add(elm) {
    elm.page = this.page;
    this.elements.push(elm);
    this.mount(elm);
    this.select(elm);
  }
  mount(elm) {
    const d = el(`<div class="ed-el"></div>`);
    elm._dom = d;
    this.position(elm);
    if (elm.type === "text") {
      const t = el(`<div class="ed-text"></div>`);
      t.textContent = elm.text || "";
      t.style.cssText = `font-size:${(elm.size || 14) * this.scale}px;color:${elm.color};font-family:Arial,sans-serif`;
      d.appendChild(t);
    } else if (elm.type === "image" || elm.type === "signature") {
      const im = document.createElement("img");
      im.src = elm.dataUrl;
      d.appendChild(im);
    } else if (elm.type === "rect") {
      d.style.border = `2px solid ${elm.color}`;
      if (elm.fill) d.style.background = elm.color + "44";
    } else if (elm.type === "ellipse") {
      d.style.border = `2px solid ${elm.color}`;
      d.style.borderRadius = "50%";
    } else if (elm.type === "highlight") {
      d.style.background = "rgba(255,217,26,.4)";
    } else if (elm.type === "redact") {
      d.style.background = "rgba(10,10,10,.85)";
    }
    const h = el(`<div class="ed-handle"></div>`);
    const x = el(`<button class="ed-del">✕</button>`);
    x.addEventListener("click", (e) => {
      e.stopPropagation();
      this.elements = this.elements.filter((z) => z !== elm);
      d.remove();
    });
    d.append(h, x);
    d.addEventListener("mousedown", (e) => {
      e.stopPropagation();
      this.select(elm);
      if (e.target === h) this.track(e, (dx, dy) => {
        elm.x1 = Math.max(elm.x0 + 8, elm.x1 + dx / this.scale);
        elm.y1 = Math.max(elm.y0 + 8, elm.y1 + dy / this.scale);
        this.position(elm); this.refreshInner(elm);
      });
      else this.track(e, (dx, dy) => {
        const w = elm.x1 - elm.x0, hh = elm.y1 - elm.y0;
        elm.x0 = Math.min(Math.max(0, elm.x0 + dx / this.scale), this.ptW - w);
        elm.y0 = Math.min(Math.max(0, elm.y0 + dy / this.scale), this.ptH - hh);
        elm.x1 = elm.x0 + w; elm.y1 = elm.y0 + hh;
        this.position(elm);
      });
    });
    this.stage.appendChild(d);
  }
  refreshInner(elm) {
    if (elm.type === "text") {
      const t = $(".ed-text", elm._dom);
      if (t) t.style.fontSize = (elm.size || 14) * this.scale + "px";
    }
  }
  position(elm) {
    const d = elm._dom;
    d.style.left = elm.x0 * this.scale + "px";
    d.style.top = elm.y0 * this.scale + "px";
    d.style.width = (elm.x1 - elm.x0) * this.scale + "px";
    d.style.height = (elm.y1 - elm.y0) * this.scale + "px";
  }
  select(elm) {
    this.sel = elm;
    $$(".ed-el", this.stage).forEach((x) => x.classList.remove("sel"));
    if (elm?._dom) elm._dom.classList.add("sel");
    this.opts.onSelect?.(elm);
  }
  track(e0, move) {
    let px = e0.clientX, py = e0.clientY;
    const mm = (e) => { move(e.clientX - px, e.clientY - py); px = e.clientX; py = e.clientY; };
    const up = () => { removeEventListener("mousemove", mm); removeEventListener("mouseup", up); };
    addEventListener("mousemove", mm);
    addEventListener("mouseup", up);
  }
  onStageDown(e) {
    if (!this.opts.drawMode?.()) { this.select(null); return; }
    const r = this.stage.getBoundingClientRect();
    const x = (e.clientX - r.left) / this.scale, y = (e.clientY - r.top) / this.scale;
    const elm = this.opts.createAt(x, y);
    if (!elm) return;
    this.add(elm);
    this.track(e, (dx, dy) => {
      elm.x1 = Math.max(elm.x0 + 4, elm.x1 + dx / this.scale);
      elm.y1 = Math.max(elm.y0 + 4, elm.y1 + dy / this.scale);
      this.position(elm);
    });
  }
  collect() { return this.elements.map(({ _dom, ...rest }) => rest); }
}

/* ─────────── Подписать PDF ─────────── */
let sigBlob = null, sigDataUrl = null;

function renderSign(body, actions) {
  const f = state.files[0];
  const wrap = el(`<div class="editor-wrap"></div>`);
  const side = el(`<div class="editor-side">
    <div class="options-panel" style="margin-top:0">
      <div class="opt-title">Подпись</div>
      <button class="btn" id="sig-make" style="width:100%">Создать подпись</button>
      <div id="sig-preview" class="sig-preview"></div>
      <button class="btn secondary small" id="sig-place" style="width:100%" disabled>Поставить на страницу</button>
      <div class="opt-hint" style="margin-top:10px">Подпись можно двигать и растягивать.
      Ставьте её на нужные страницы, потом нажмите «Подписать».</div>
    </div></div>`);
  wrap.appendChild(side);
  const editor = new StageEditor(wrap, f, {});
  body.appendChild(wrap);

  $("#sig-make", side).addEventListener("click", () => openSigModal((blob, dataUrl) => {
    sigBlob = blob; sigDataUrl = dataUrl;
    $("#sig-preview", side).innerHTML = `<img src="${dataUrl}">`;
    $("#sig-place", side).disabled = false;
  }));
  $("#sig-place", side).addEventListener("click", () => {
    if (!sigDataUrl) return;
    const w = editor.ptW * 0.3, h = w * 0.4;
    editor.add({ type: "signature", dataUrl: sigDataUrl,
      x0: editor.ptW / 2 - w / 2, y0: editor.ptH * 0.7,
      x1: editor.ptW / 2 + w / 2, y1: editor.ptH * 0.7 + h });
  });

  const collect = () => {
    const placements = editor.collect().filter((e) => e.type === "signature")
      .map(({ page, x0, y0, x1, y1 }) => ({ page, x0, y0, x1, y1 }));
    if (!placements.length) throw new Error("Поставьте подпись хотя бы на одну страницу");
    if (!sigBlob) throw new Error("Сначала создайте подпись");
    return { placements };
  };
  actions.appendChild(previewButton(collect, () => sigBlob));
  actions.appendChild(runButton(() => apiRun("sign", [f.id], collect(), sigBlob), "Подписать"));
}

function openSigModal(cb) {
  const m = $("#sig-modal");
  m.classList.add("open");
  const canvas = $("#sig-canvas");
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#16233f";
  let drawing = false, last = null, drawn = false, uploadedFile = null, tab = "draw";

  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) * canvas.width / r.width,
            (e.clientY - r.top) * canvas.height / r.height];
  };
  canvas.onpointerdown = (e) => { drawing = true; last = pos(e); };
  canvas.onpointermove = (e) => {
    if (!drawing) return;
    const p = pos(e);
    ctx.beginPath(); ctx.moveTo(...last); ctx.lineTo(...p); ctx.stroke();
    last = p; drawn = true;
  };
  canvas.onpointerup = () => (drawing = false);

  $$("[data-sigtab]").forEach((b) => (b.onclick = () => {
    tab = b.dataset.sigtab;
    $$("[data-sigtab]").forEach((x) => x.classList.toggle("on", x === b));
    $("#sig-draw-pane").style.display = tab === "draw" ? "" : "none";
    $("#sig-type-pane").style.display = tab === "type" ? "" : "none";
    $("#sig-upload-pane").style.display = tab === "upload" ? "" : "none";
  }));
  $("#sig-upload-btn").onclick = () => pickFiles(IMG_ACCEPT, false, (fs) => {
    uploadedFile = fs[0];
    $("#sig-upload-name").textContent = uploadedFile ? uploadedFile.name : "";
  });
  $("#sig-clear").onclick = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height); drawn = false;
    $("#sig-type-input").value = "";
  };
  $("#sig-cancel").onclick = () => m.classList.remove("open");
  $("#sig-done").onclick = async () => {
    let blob, dataUrl;
    if (tab === "upload" && uploadedFile) {
      dataUrl = await new Promise((res) => {
        const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(uploadedFile);
      });
      blob = uploadedFile;
    } else if (tab === "type" && $("#sig-type-input").value.trim()) {
      const c2 = document.createElement("canvas");
      c2.width = 1040; c2.height = 300;
      const x2 = c2.getContext("2d");
      x2.font = "120px 'Snell Roundhand', 'Segoe Script', cursive";
      x2.fillStyle = "#16233f"; x2.textAlign = "center"; x2.textBaseline = "middle";
      x2.fillText($("#sig-type-input").value.trim(), 520, 150);
      dataUrl = c2.toDataURL("image/png");
      blob = await new Promise((res) => c2.toBlob(res, "image/png"));
    } else if (drawn) {
      dataUrl = canvas.toDataURL("image/png");
      blob = await new Promise((res) => canvas.toBlob(res, "image/png"));
    } else return toast("Нарисуйте, напечатайте или загрузите подпись");
    m.classList.remove("open");
    cb(blob, dataUrl);
  };
}

/* ─────────── Редактировать PDF ─────────── */
function renderEdit(body, actions) {
  const f = state.files[0];
  let mode = null, imgAsset = null, imgAssetUrl = null;
  const wrap = el(`<div class="editor-wrap"></div>`);
  const side = el(`<div class="editor-side"><div class="options-panel" style="margin-top:0">
    <div class="opt-title">Добавить на страницу</div>
    <div class="ed-toolbar">
      <button data-m="text">Текст</button>
      <button data-m="image">Картинка</button>
      <button data-m="rect">Рамка</button>
      <button data-m="ellipse">Овал</button>
      <button data-m="highlight">Выделение</button>
      <button data-m="redact-white">Замазка</button>
    </div>
    <div class="opt-row"><label class="opt-label">Текст</label></div>
    <textarea id="ed-text" rows="2" style="width:100%" placeholder="Введите текст…"></textarea>
    <div class="opt-row"><label class="opt-label">Размер</label><input id="ed-size" type="number" value="14" min="6" max="96" style="min-width:80px"></div>
    <div class="opt-row"><label class="opt-label">Цвет</label><input id="ed-color" type="color" value="#e5322d"></div>
    <div class="opt-hint">Выберите режим и нарисуйте область на странице.</div>
  </div></div>`);
  wrap.appendChild(side);

  const editor = new StageEditor(wrap, f, {
    drawMode: () => !!mode,
    createAt: (x, y) => {
      const color = $("#ed-color", side).value;
      const size = +$("#ed-size", side).value || 14;
      if (mode === "text") {
        const text = $("#ed-text", side).value.trim() || "Текст";
        return { type: "text", text, size, color, x0: x, y0: y,
                 x1: x + Math.max(80, text.length * size * 0.55), y1: y + size * 1.6 };
      }
      if (mode === "image") {
        if (!imgAssetUrl) { toast("Сначала выберите картинку"); return null; }
        return { type: "image", dataUrl: imgAssetUrl, x0: x, y0: y, x1: x + 150, y1: y + 100 };
      }
      const t = mode === "redact-white" ? "rect" : mode;
      const elmt = { type: t, color: mode === "redact-white" ? "#ffffff" : color, x0: x, y0: y, x1: x + 10, y1: y + 10 };
      if (mode === "redact-white") elmt.fill = true;
      return elmt;
    },
  });
  body.appendChild(wrap);

  $$("[data-m]", side).forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.m === "image" && !imgAsset) {
      pickFiles(IMG_ACCEPT, false, async (fs) => {
        if (!fs[0]) return;
        imgAsset = fs[0];
        imgAssetUrl = await new Promise((res) => {
          const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(fs[0]);
        });
        toast("Теперь нарисуйте область для картинки");
      });
    }
    mode = mode === b.dataset.m ? null : b.dataset.m;
    $$("[data-m]", side).forEach((x) => x.classList.toggle("on", x.dataset.m === mode));
  }));

  const collect = () => {
    const elements = editor.collect().map((e) => {
      const { dataUrl, ...rest } = e;
      if (rest.type === "image") rest.asset = "asset";
      return rest;
    });
    if (!elements.length) throw new Error("Добавьте хотя бы один элемент");
    return { elements };
  };
  actions.appendChild(previewButton(collect, () => imgAsset));
  actions.appendChild(runButton(() => apiRun("edit", [f.id], collect(), imgAsset), "Сохранить"));
}

/* ─────────── Скрыть данные ─────────── */
function renderRedact(body, actions) {
  const f = state.files[0];
  let drawOn = false;
  const wrap = el(`<div class="editor-wrap"></div>`);
  const side = el(`<div class="editor-side"><div class="options-panel" style="margin-top:0">
    <div class="opt-title">Что скрыть</div>
    <div class="opt-row"><label class="opt-label">Слова и фразы<span class="opt-hint">по одному в строке — найдём на всех страницах</span></label></div>
    <textarea id="rd-terms" rows="4" style="width:100%" placeholder="Иванов Иван&#10;+7 999 123-45-67"></textarea>
    <div class="opt-row"><label class="opt-label">Рисовать области мышью</label><span id="rd-draw"></span></div>
    <div class="opt-row"><label class="opt-label">Очистить метаданные</label><span id="rd-meta"></span></div>
    <div class="opt-hint">Скрытие необратимо: текст удаляется из файла, а не закрашивается сверху.</div>
  </div></div>`);
  wrap.appendChild(side);
  const swDraw = mkSwitch(false), swMeta = mkSwitch(true);
  $("#rd-draw", side).replaceWith(swDraw);
  $("#rd-meta", side).replaceWith(swMeta);
  swDraw.querySelector("input").addEventListener("change", (e) => (drawOn = e.target.checked));

  const editor = new StageEditor(wrap, f, {
    drawMode: () => drawOn,
    createAt: (x, y) => ({ type: "redact", x0: x, y0: y, x1: x + 10, y1: y + 10 }),
  });
  body.appendChild(wrap);

  const collect = () => {
    const terms = $("#rd-terms", side).value.split("\n").map((s) => s.trim()).filter(Boolean);
    const areas = editor.collect().filter((e) => e.type === "redact")
      .map(({ page, x0, y0, x1, y1 }) => ({ page, x0, y0, x1, y1 }));
    if (!terms.length && !areas.length) throw new Error("Укажите слова или нарисуйте области");
    return { terms, areas, clean_metadata: swMeta.querySelector("input").checked };
  };
  actions.appendChild(previewButton(collect));
  actions.appendChild(runButton(() => apiRun("redact", [f.id], collect()), "Скрыть данные"));
}

/* ─────────── Обрезка PDF ─────────── */
function renderCrop(body, actions) {
  const f = state.files[0];
  const wrap = el(`<div class="editor-wrap"></div>`);
  const side = el(`<div class="editor-side"><div class="options-panel" style="margin-top:0">
    <div class="opt-title">Обрезка</div>
    <div class="opt-hint" style="margin-bottom:10px">Рамка показывает, что останется. Двигайте и растягивайте её.</div>
    <div class="opt-row"><label class="opt-label">Страницы</label><input id="cr-pages" type="text" placeholder="все" style="min-width:100px"></div>
  </div></div>`);
  wrap.appendChild(side);
  const editor = new StageEditor(wrap, f, {});
  body.appendChild(wrap);

  setTimeout(() => {
    const w = editor.ptW, h = editor.ptH;
    if (!w) return;
    editor.add({ type: "rect", color: "#6c5ce7",
      x0: w * 0.05, y0: h * 0.05, x1: w * 0.95, y1: h * 0.95 });
  }, 500);

  const collect = () => {
    const rect = editor.collect().find((e) => e.type === "rect");
    if (!rect) throw new Error("Нет рамки обрезки");
    return { rect: { x0: rect.x0, y0: rect.y0, x1: rect.x1, y1: rect.y1 },
             ref_w: editor.ptW, ref_h: editor.ptH, pages: $("#cr-pages", side).value };
  };
  actions.appendChild(previewButton(collect));
  actions.appendChild(runButton(() => apiRun("crop", [f.id], collect()), "Обрезать"));
}

/* ─────────── Метаданные ─────────── */
async function renderMetadata(body, actions) {
  const f = state.files[0];
  const { metadata } = await apiJSON(`/api/metadata/${f.id}`);
  const layout = el(`<div class="tool-layout"><div class="tool-main"></div><aside class="tool-side"></aside></div>`);
  const main = $(".tool-main", layout), side = $(".tool-side", layout);
  body.appendChild(layout);
  main.appendChild(sectionTitle("1", "Файл"));
  main.appendChild(fileListBox());
  main.appendChild(sectionTitle("2", "Свойства документа"));
  const p = el(`<div class="options-panel"></div>`);
  const fields = [["title", "Название"], ["author", "Автор"], ["subject", "Тема"],
                  ["keywords", "Ключевые слова"], ["creator", "Программа"]];
  const inputs = {};
  for (const [k, label] of fields) {
    inputs[k] = mkInput("text", metadata[k] || "", { style: "min-width:260px" });
    p.appendChild(optRow(label, inputs[k]));
  }
  main.appendChild(p);

  const collect = () => {
    const o = {};
    for (const k in inputs) o[k] = inputs[k].value;
    return o;
  };
  const view = new ResultView({ title: "Что получится", onRefresh: () => ctrl.run() });
  const ctrl = new PreviewController(view, { collect });
  side.appendChild(view.el);
  p.addEventListener("input", () => ctrl.schedule());
  ctrl.schedule(200);
  actions.appendChild(runButton(() => apiRun("metadata", [f.id], collect()), "Сохранить"));
}

/* ─────────── История ─────────── */
async function renderHistory() {
  const { history } = await apiJSON("/api/history");
  const box = $("#hist-list");
  box.innerHTML = "";
  if (!history.length) {
    box.innerHTML = '<div class="empty-note">История пуста — выполните первую задачу</div>';
    return;
  }
  let lastDay = "";
  for (const h of history) {
    const d = new Date(h.ts * 1000);
    const day = d.toLocaleDateString("ru-RU");
    if (day !== lastDay) {
      lastDay = day;
      box.appendChild(el(`<div class="hist-day">${day}</div>`));
    }
    const t = TOOLS[h.tool];
    const row = el(`<div class="hist-row">
      <span class="h-time">${d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}</span>
      <span class="h-ico" style="color:${t ? t.ic : "var(--muted)"}">${svgIcon(h.tool, 19)}</span>
      <span class="h-tool">${h.tool_ru || h.tool}<span class="opt-hint">${h.n_files} файл(ов) · ${h.duration ?? "?"} c</span></span>
      <span class="h-status">Готово</span>
      <span class="h-size">${fmtSize(h.size)}</span>
      <button class="icon-btn" title="Показать в папке">${svgIcon("doc", 17)}</button>
      <button class="icon-btn" title="Удалить запись">✕</button></div>`);
    const [revB, delB] = $$(".icon-btn", row);
    revB.addEventListener("click", () => {
      const first = h.outputs?.[0];
      if (first) apiJSON("/api/reveal", "POST", { path: first.path });
    });
    delB.addEventListener("click", async () => {
      await fetch("/api/history/" + h.id, { method: "DELETE" });
      renderHistory();
    });
    box.appendChild(row);
  }
}
$("#hist-clear").addEventListener("click", async () => {
  await fetch("/api/history", { method: "DELETE" });
  renderHistory();
});

/* ─────────── Настройки ─────────── */
let settingsTab = "general";
$$("[data-stab]").forEach((b) => b.addEventListener("click", () => {
  settingsTab = b.dataset.stab;
  $$("[data-stab]").forEach((x) => x.classList.toggle("on", x === b));
  renderSettings();
}));

async function renderSettings() {
  state.settings = await apiJSON("/api/settings");
  const S = state.settings;
  const box = $("#settings-body");
  box.innerHTML = "";
  const save = async (patch) => {
    state.settings = await apiJSON("/api/settings", "POST", patch);
    toast("Сохранено");
  };

  if (settingsTab === "general") {
    const p = el(`<div class="options-panel"></div>`);
    const dark = mkSwitch(S.dark_mode);
    dark.querySelector("input").addEventListener("change", (e) => {
      document.body.classList.toggle("light", !e.target.checked);
      save({ dark_mode: e.target.checked });
    });
    p.appendChild(optRow("Тёмная тема", dark));
    const reveal = mkSwitch(S.reveal_after);
    reveal.querySelector("input").addEventListener("change", (e) => save({ reveal_after: e.target.checked }));
    p.appendChild(optRow("Открывать папку с результатом", reveal));
    box.appendChild(p);

    const p2 = el(`<div class="options-panel">
      <div class="opt-title">Папка для готовых файлов</div>
      <div class="opt-row"><span class="path-line">${escapeHtml(S.output_dir)}</span>
      <button class="btn secondary small">Изменить…</button></div></div>`);
    $("button", p2).addEventListener("click", async () => {
      const { dir } = await apiJSON("/api/choose_dir", "POST", {});
      if (dir) { await save({ output_dir: dir }); renderSettings(); }
    });
    box.appendChild(p2);
  } else if (settingsTab === "tools") {
    const p = el(`<div class="options-panel"></div>`);
    const lvl = mkSeg([["low", "Слабая"], ["recommended", "Рекомендуемая"], ["extreme", "Максимальная"]], S.compress_level);
    $$("button", lvl).forEach((b) => b.addEventListener("click", () => save({ compress_level: b.dataset.v })));
    p.appendChild(optRow("Сжатие по умолчанию", lvl));
    const wm = mkInput("text", S.watermark_text);
    wm.addEventListener("change", () => save({ watermark_text: wm.value }));
    p.appendChild(optRow("Текст водяного знака", wm));
    const pdfa = mkSeg([["1b", "PDF/A-1b"], ["2b", "PDF/A-2b"], ["3b", "PDF/A-3b"]], S.pdfa_level);
    $$("button", pdfa).forEach((b) => b.addEventListener("click", () => save({ pdfa_level: b.dataset.v })));
    p.appendChild(optRow("Уровень PDF/A", pdfa));
    const names = { rus: "Русский", eng: "Английский", uzb: "Узбекский", kaz: "Казахский",
      deu: "Немецкий", fra: "Французский", spa: "Испанский", ukr: "Украинский" };
    for (const l of (state.ocrLangs || []).filter((x) => names[x])) {
      const sw = mkSwitch((S.ocr_langs || []).includes(l));
      sw.querySelector("input").addEventListener("change", () => {
        const set = new Set(state.settings.ocr_langs || []);
        sw.querySelector("input").checked ? set.add(l) : set.delete(l);
        save({ ocr_langs: [...set] });
      });
      p.appendChild(optRow("OCR: " + names[l], sw));
    }
    box.appendChild(p);
  } else {
    const data = await apiJSON("/api/deps");
    state.deps = data.deps;
    state.ocrLangs = data.ocr_langs;
    const p = el(`<div class="options-panel"><div class="opt-title">Внешние компоненты</div>
      <div class="opt-hint" style="margin-bottom:12px">Программа работает офлайн и использует то,
      что установлено на компьютере. Чего нет — можно поставить одной командой.</div></div>`);
    for (const d of data.deps) {
      const row = el(`<div class="dep-row ${d.ok ? "ok" : "miss"}">
        <span class="dep-dot"></span>
        <div class="dep-info"><b>${d.name}</b><span class="opt-hint">${d.what}${d.extra ? " · " + escapeHtml(d.extra) : ""}</span>
        ${d.ok ? `<span class="dep-path">${escapeHtml(d.path)}</span>`
                : `<code class="dep-cmd">${escapeHtml(d.install)}</code>`}</div>
        <span class="dep-state">${d.ok ? "установлен" : "не найден"}</span></div>`);
      p.appendChild(row);
    }
    p.appendChild(el(`<div class="opt-hint" style="margin-top:14px">Система: ${data.system.os} ${data.system.release} · Python ${data.system.python} · ${data.system.arch}</div>`));
    box.appendChild(p);
  }
}

/* ─────────── Запуск ─────────── */
(async function init() {
  state.settings = await apiJSON("/api/settings");
  document.body.classList.toggle("light", !state.settings.dark_mode);
  try {
    const d = await apiJSON("/api/deps");
    state.deps = d.deps; state.ocrLangs = d.ocr_langs;
    const missing = d.deps.filter((x) => !x.ok);
    if (missing.length) {
      const badge = $("#deps-badge");
      badge.textContent = missing.length;
      badge.style.display = "grid";
    }
  } catch { /* диагностика необязательна */ }
  show("home");
  addEventListener("dragover", (e) => e.preventDefault());
  addEventListener("drop", (e) => {
    if (e.target.closest(".dropzone")) return;
    e.preventDefault();
    const files = [...e.dataTransfer.files];
    if (!files.length) return;
    if (state.view === "tool") onToolFiles(files);
    else handleHomeFiles(files);
  });
})();
