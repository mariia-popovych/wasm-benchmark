// Схеми для звіту (рис. 2.1 і 3.1). Запуск: node src/schemes.mjs
import { writeFile, mkdir } from 'node:fs/promises';
import { Resvg } from '@resvg/resvg-js';

const root = new URL('..', import.meta.url);
const F = 'Arial';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

function box(x, y, w, h, title, sub, fill, stroke) {
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`;
  const lines = [title, ...(sub ? sub.split('\n') : [])];
  const top = y + h / 2 - (lines.length - 1) * 9;
  lines.forEach((ln, i) => {
    s += `<text x="${x + w / 2}" y="${top + i * 18 + 5}" font-family="${F}" font-size="${i ? 13 : 15}" ${i ? 'fill="#555"' : 'font-weight="bold" fill="#191919"'} text-anchor="middle">${esc(ln)}</text>`;
  });
  return s;
}
function arrow(x1, y1, x2, y2, label, dashed) {
  let s = `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#555" stroke-width="1.5" marker-end="url(#a)" ${dashed ? 'stroke-dasharray="5 4"' : ''}/>`;
  if (label) s += `<text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 7}" font-family="${F}" font-size="12" fill="#555" text-anchor="middle">${esc(label)}</text>`;
  return s;
}
const defs = `<defs><marker id="a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#555"/></marker></defs>`;
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#fff"/>${defs}${body}</svg>`;
const BLUE = ['#e8f1fc', '#257de0'], ORANGE = ['#fdeee6', '#f47230'], GRAY = ['#f3f3f3', '#999999'];

// ---- Рис. 2.1: рівні виконання в V8 ----
{
  let b = '';
  b += `<text x="20" y="34" font-family="${F}" font-size="16" font-weight="bold" fill="#257de0">JavaScript</text>`;
  b += box(20, 50, 150, 70, 'Парсер', 'текст → AST', ...GRAY);
  b += box(210, 50, 150, 70, 'Ignition', 'байт-код,\nзбір типів', ...BLUE);
  b += box(400, 50, 150, 70, 'Sparkplug', 'без аналізу', ...BLUE);
  b += box(590, 50, 150, 70, 'Maglev', 'швидка\nоптимізація', ...BLUE);
  b += box(780, 50, 150, 70, 'TurboFan', 'повна\nоптимізація', ...BLUE);
  b += arrow(170, 85, 208, 85) + arrow(360, 85, 398, 85) + arrow(550, 85, 588, 85) + arrow(740, 85, 778, 85);
  b += `<path d="M855 122 C855 175 285 175 285 124" fill="none" stroke="#c0392b" stroke-width="1.5" stroke-dasharray="5 4" marker-end="url(#a)"/>`;
  b += `<text x="570" y="172" font-family="${F}" font-size="12" fill="#c0392b" text-anchor="middle">деоптимізація при порушенні припущень про типи</text>`;
  b += `<text x="20" y="224" font-family="${F}" font-size="16" font-weight="bold" fill="#f47230">WebAssembly</text>`;
  b += box(20, 240, 150, 70, 'Декодер', 'валідація типів', ...GRAY);
  b += box(400, 240, 150, 70, 'Liftoff', 'базовий,\nодин прохід', ...ORANGE);
  b += box(780, 240, 150, 70, 'TurboFan', 'гарячі функції', ...ORANGE);
  b += arrow(170, 275, 398, 275, 'одразу після завантаження') + arrow(550, 275, 778, 275, 'динамічне підвищення рівня');
  b += `<text x="475" y="345" font-family="${F}" font-size="13" fill="#555" text-anchor="middle">Чим правіше рівень — тим довша компіляція і швидший код</text>`;
  b += arrow(150, 365, 800, 365);
  await save('scheme_v8', svg(950, 385, b));
}

// ---- Рис. 3.1: структура проєкту ----
{
  let b = '';
  b += box(20, 20, 200, 60, 'assembly/index.ts', 'AssemblyScript', ...ORANGE);
  b += box(20, 100, 200, 60, 'c/kernels_ptr.c', 'C', ...ORANGE);
  b += box(20, 200, 200, 60, 'src/kernels.js', 'JavaScript', ...BLUE);
  b += box(280, 20, 200, 60, 'asc -O3 / -O0', 'Binaryen', ...GRAY);
  b += box(280, 100, 200, 60, 'clang -O3', 'LLVM', ...GRAY);
  b += box(540, 40, 200, 100, 'build/*.wasm', 'optimized.wasm\ndebug.wasm\nc_kernels.wasm', ...ORANGE);
  b += box(540, 190, 200, 80, 'src/bench.js', 'задачі, методика,\nстатистика', ...BLUE);
  b += box(800, 120, 200, 60, 'src/run-node.mjs', 'Node.js', ...GRAY);
  b += box(800, 200, 200, 60, 'web/index.html', 'браузер', ...GRAY);
  b += box(800, 280, 200, 60, 'src/cold-start.mjs', 'нові процеси', ...GRAY);
  b += box(1060, 190, 170, 80, 'results/', 'CSV, JSON', ...GRAY);
  b += box(1060, 310, 170, 60, 'src/charts.mjs', '→ figures/*.png', ...GRAY);
  b += arrow(220, 50, 278, 50) + arrow(220, 130, 278, 130) + arrow(480, 50, 538, 70) + arrow(480, 130, 538, 115);
  b += arrow(220, 230, 538, 230) + arrow(740, 90, 798, 145) + arrow(740, 230, 798, 230);
  b += arrow(1000, 150, 1058, 215) + arrow(1000, 230, 1058, 230) + arrow(1000, 310, 1058, 250) + arrow(1145, 270, 1145, 308);
  await save('scheme_project', svg(1250, 390, b));
}

// ---- Діаграма послідовності одного вимірювання (UML sequence) ----
{
  const cols = [['run-node.mjs', 90], ['bench.js: runAll()', 300], ['bench.js: measure()', 510], ['kernels.js', 720], ['модуль Wasm', 930], ['results/', 1130]];
  let b = '';
  const top = 20, bottom = 560;
  for (const [name, x] of cols) {
    b += box(x - 85, top, 170, 40, name, '', ...(name.includes('Wasm') ? ORANGE : name.includes('kernels') ? BLUE : GRAY));
    b += `<line x1="${x}" y1="${top + 40}" x2="${x}" y2="${bottom}" stroke="#999" stroke-dasharray="4 4"/>`;
  }
  const msg = (y, from, to, label, ret) => {
    const x1 = cols[from][1], x2 = cols[to][1];
    return arrow(x1, y, x2 + (x2 > x1 ? -2 : 2), y, label, ret);
  };
  let y = 95;
  b += msg(y, 0, 4, 'WebAssembly.instantiate(*.wasm)'); y += 40;
  b += msg(y, 0, 1, 'runAll(makeTasks(js, wasm), now)'); y += 40;
  b += `<rect x="150" y="${y - 15}" width="1040" height="290" fill="none" stroke="#257de0" stroke-dasharray="6 3"/>`;
  b += `<text x="158" y="${y + 2}" font-family="${F}" font-size="12" fill="#257de0">loop [для кожної задачі × розміру × реалізації]</text>`;
  y += 30;
  b += `<text x="310" y="${y + 4}" font-family="${F}" font-size="12" fill="#555">prepare(size): генерація даних (LCG), копіювання в лінійну пам'ять</text>`; y += 40;
  b += msg(y, 1, 2, 'measure(fn, now)'); y += 40;
  b += msg(y, 2, 3, 'холодний запуск + 5 прогрівів (JS)'); y += 35;
  b += msg(y, 2, 4, 'холодний запуск + 5 прогрівів (Wasm)'); y += 35;
  b += `<text x="520" y="${y + 4}" font-family="${F}" font-size="12" fill="#555">калібрування reps: вибірка ≥ 10 мс; до 15 вибірок у межах 2,5 с</text>`; y += 35;
  b += msg(y, 2, 1, 'медіана, CV, min, check', true); y += 40;
  b += `<text x="310" y="${y + 4}" font-family="${F}" font-size="12" fill="#555">ok = (check == check еталонної JS-реалізації)</text>`; y += 60;
  b += msg(y, 1, 0, 'rows[]', true); y += 40;
  b += msg(y, 0, 5, 'node-default.csv / .json + meta середовища');
  await save('scheme_sequence', svg(1230, 580, b));
}

async function save(name, s) {
  await mkdir(new URL('figures/', root), { recursive: true });
  const png = new Resvg(s, { fitTo: { mode: 'zoom', value: 2 }, font: { loadSystemFonts: true, defaultFontFamily: F } }).render().asPng();
  await writeFile(new URL(`figures/${name}.png`, root), png);
  console.log('figures/' + name + '.png');
}
