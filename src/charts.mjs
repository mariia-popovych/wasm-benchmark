// Побудова графіків з results/*.json у PNG (для звіту і презентації).
// SVG генерується вручну, у PNG перетворюється бібліотекою @resvg/resvg-js.
// Запуск: node src/charts.mjs
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';

const root = new URL('..', import.meta.url);
const R = (f) => new URL(`results/${f}`, root);
const C = { js: '#257de0', wasm: '#f47230', wasm_O0: '#00b894', wasm_C: '#6a4ce2', nocopy: '#008a17', grid: '#e3e3e3', axis: '#666666', text: '#191919', muted: '#666666' };
const FONT = 'Arial';
const W = 900, H = 520, M = { l: 90, r: 150, t: 50, b: 70 };

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const fmt = (v) => {
  if (v >= 1e6) return (v / 1e6) + 'M';
  if (v >= 1e3) return (v / 1e3) + 'k';
  if (v >= 1) return String(+v.toPrecision(3));
  return String(+v.toPrecision(2));
};
const text = (x, y, s, o = {}) =>
  `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${o.size || 15}" fill="${o.fill || C.text}" ` +
  `text-anchor="${o.anchor || 'start'}" ${o.weight ? `font-weight="${o.weight}"` : ''} ${o.rotate ? `transform="rotate(${o.rotate} ${x} ${y})"` : ''}>${esc(s)}</text>`;
const marker = (shape, x, y, color) => shape === 'triangle'
  ? `<path d="M${x} ${y - 7}L${x + 7} ${y + 6}L${x - 7} ${y + 6}Z" fill="${color}" stroke="#fff" stroke-width="2"/>`
  : shape === 'square'
  ? `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" fill="${color}" stroke="#fff" stroke-width="2"/>`
  : shape === 'diamond'
    ? `<path d="M${x} ${y - 7}L${x + 7} ${y}L${x} ${y + 7}L${x - 7} ${y}Z" fill="${color}" stroke="#fff" stroke-width="2"/>`
    : `<circle cx="${x}" cy="${y}" r="5.5" fill="${color}" stroke="#fff" stroke-width="2"/>`;

function logTicks(min, max) {
  const out = [];
  for (let e = Math.floor(Math.log10(min)); e <= Math.ceil(Math.log10(max)); e++) out.push(10 ** e);
  return out;
}

// ---------- Лінійний графік (обидві осі логарифмічні) ----------
function lineChart({ title, xlabel, ylabel, series, xTicks }) {
  const pts = series.flatMap((s) => s.points);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const yt = logTicks(Math.min(...ys), Math.max(...ys));
  const [x0, x1] = [Math.log10(Math.min(...xs)), Math.log10(Math.max(...xs))];
  const [y0, y1] = [Math.log10(yt[0]), Math.log10(yt[yt.length - 1])];
  const pw = W - M.l - M.r, ph = H - M.t - M.b;
  const sx = (v) => M.l + ((Math.log10(v) - x0) / (x1 - x0 || 1)) * pw;
  const sy = (v) => M.t + ph - ((Math.log10(v) - y0) / (y1 - y0 || 1)) * ph;
  let g = `<rect width="${W}" height="${H}" fill="#fff"/>`;
  g += text(M.l, 30, title, { size: 18, weight: 'bold' });
  for (const t of yt) {
    g += `<line x1="${M.l}" x2="${M.l + pw}" y1="${sy(t)}" y2="${sy(t)}" stroke="${C.grid}"/>`;
    g += text(M.l - 10, sy(t) + 5, fmt(t), { anchor: 'end', fill: C.muted, size: 14 });
  }
  for (const t of xTicks || [...new Set(xs)]) {
    g += `<line x1="${sx(t)}" x2="${sx(t)}" y1="${M.t + ph}" y2="${M.t + ph + 6}" stroke="${C.axis}"/>`;
    g += text(sx(t), M.t + ph + 24, fmt(t), { anchor: 'middle', fill: C.muted, size: 14 });
  }
  g += `<line x1="${M.l}" x2="${M.l + pw}" y1="${M.t + ph}" y2="${M.t + ph}" stroke="${C.axis}"/>`;
  g += text(M.l + pw / 2, H - 18, xlabel, { anchor: 'middle', fill: C.muted });
  g += text(24, M.t + ph / 2, ylabel, { anchor: 'middle', fill: C.muted, rotate: -90 });
  // підписи ліній праворуч, розсунуті, щоб не накладались
  const ends = series.map((s) => ({ s, y: sy(s.points[s.points.length - 1][1]) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 20) ends[i].y = ends[i - 1].y + 20;
  for (const s of series) {
    const d = s.points.map((p, i) => `${i ? 'L' : 'M'}${sx(p[0]).toFixed(1)} ${sy(p[1]).toFixed(1)}`).join('');
    g += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.5" ${s.dash ? 'stroke-dasharray="7 5"' : ''}/>`;
    for (const p of s.points) g += marker(s.marker, sx(p[0]), sy(p[1]), s.color);
  }
  for (const e of ends) {
    const last = e.s.points[e.s.points.length - 1];
    g += marker(e.s.marker, M.l + pw + 18, e.y - 5, e.s.color);
    g += text(M.l + pw + 30, e.y, e.s.name, { size: 14 });
    void last;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${g}</svg>`;
}

// ---------- Згрупований стовпчиковий графік ----------
function barChart({ title, ylabel, categories, series, refLine, yMax, valueFmt = (v) => v.toFixed(2) + '×' }) {
  const pw = W - M.l - M.r, ph = H - M.t - M.b - 10;
  const top = yMax || Math.max(...series.flatMap((s) => s.values)) * 1.15;
  const step = top > 8 ? 2 : top > 3 ? 1 : 0.5;
  const sy = (v) => M.t + ph - (v / top) * ph;
  const gw = pw / categories.length;
  const bw = Math.min(34, (gw - 20) / series.length - 2);
  let g = `<rect width="${W}" height="${H}" fill="#fff"/>`;
  g += text(M.l, 30, title, { size: 18, weight: 'bold' });
  for (let v = 0; v <= top + 1e-9; v += step) {
    g += `<line x1="${M.l}" x2="${M.l + pw}" y1="${sy(v)}" y2="${sy(v)}" stroke="${C.grid}"/>`;
    g += text(M.l - 10, sy(v) + 5, String(+v.toFixed(1)), { anchor: 'end', fill: C.muted, size: 14 });
  }
  if (refLine !== undefined) {
    g += `<line x1="${M.l}" x2="${M.l + pw}" y1="${sy(refLine)}" y2="${sy(refLine)}" stroke="${C.text}" stroke-width="1.5" stroke-dasharray="6 4"/>`;
  }
  categories.forEach((cat, ci) => {
    const gx = M.l + ci * gw + (gw - series.length * (bw + 2)) / 2;
    series.forEach((s, si) => {
      const v = s.values[ci];
      if (v === undefined || v === null) return;
      const x = gx + si * (bw + 2), y = sy(v);
      const h = Math.max(1, sy(0) - y);
      g += `<path d="M${x} ${sy(0)}V${y + 4}Q${x} ${y} ${x + 4} ${y}H${x + bw - 4}Q${x + bw} ${y} ${x + bw} ${y + 4}V${sy(0)}Z" fill="${s.color}"/>`;
      if (s.labels !== false && series.length <= 3) g += text(x + bw / 2, y - 6, valueFmt(v), { anchor: 'middle', size: 12, fill: C.text });
      void h;
    });
    const lines = String(cat).split('\n');
    lines.forEach((ln, li) => { g += text(M.l + ci * gw + gw / 2, M.t + ph + 22 + li * 17, ln, { anchor: 'middle', size: 14, fill: C.muted }); });
  });
  g += `<line x1="${M.l}" x2="${M.l + pw}" y1="${sy(0)}" y2="${sy(0)}" stroke="${C.axis}"/>`;
  g += text(24, M.t + ph / 2, ylabel, { anchor: 'middle', fill: C.muted, rotate: -90 });
  series.forEach((s, i) => {
    const y = M.t + 20 + i * 24;
    g += `<rect x="${M.l + pw + 18}" y="${y - 11}" width="14" height="14" rx="3" fill="${s.color}"/>`;
    g += text(M.l + pw + 38, y, s.name, { size: 14 });
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${g}</svg>`;
}

async function save(name, svg) {
  const png = new Resvg(svg, { fitTo: { mode: 'zoom', value: 2 }, font: { loadSystemFonts: true, defaultFontFamily: FONT } }).render().asPng();
  await writeFile(new URL(`figures/${name}.png`, root), png);
  console.log('figures/' + name + '.png');
}

// ======================= Дані =======================
await mkdir(new URL('figures/', root), { recursive: true });
const main = JSON.parse(await readFile(R('node-default.json'), 'utf8'));
const get = (rows, task, impl) => rows.filter((r) => r.task === task && r.impl === impl).map((r) => [r.size, r.median_ms]);

const TASKS = {
  fib: ['Рекурсивний fib(n)', 'n (аргумент)'],
  mandelbrot: ['Множина Мандельброта, 256 ітерацій', 'Ширина = висота зображення, пікселів'],
  matmul: ['Множення матриць N×N (f64)', 'N'],
  sieve: ['Решето Ератосфена', 'Верхня межа n'],
  quicksort: ['Швидке сортування Int32', 'Кількість елементів'],
  sum: ['Сума масиву f64', 'Кількість елементів'],
  calls: ['Цикл викликів функції add()', 'Кількість викликів'],
};

for (const [task, [title, xlabel]] of Object.entries(TASKS)) {
  const series = [
    { name: 'JavaScript', color: C.js, marker: 'circle', points: get(main.rows, task, 'js') },
    { name: 'Wasm -O3', color: C.wasm, marker: 'square', points: get(main.rows, task, 'wasm') },
    { name: 'Wasm -O0', color: C.wasm_O0, marker: 'diamond', dash: true, points: get(main.rows, task, 'wasm_O0') },
    { name: 'Wasm (C, clang)', color: C.wasm_C, marker: 'triangle', points: get(main.rows, task, 'wasm_C') },
  ];
  if (task === 'sum') series.push({ name: 'Wasm без копії', color: C.nocopy, marker: 'circle', dash: true, points: get(main.rows, task, 'wasm_nocopy') });
  await save('fig_' + task, lineChart({ title, xlabel, ylabel: 'Медіанний час, мс (лог. шкала)', series }));
}

// Прискорення Wasm відносно JS для кожного розміру
const speed = (rows, task, impl = 'wasm') => {
  const js = Object.fromEntries(get(rows, task, 'js'));
  return get(rows, task, impl).map(([s, t]) => js[s] / t);
};
const order = Object.keys(TASKS);
const seq = ['#bcd8f7', '#89baef', '#5698e3', '#257de0', '#0f4f99']; // один тон: розмір задачі від малого до великого
await save('fig_speedup', barChart({
  title: 'Прискорення Wasm відносно JS (час JS / час Wasm)',
  ylabel: 'Разів (>1 — Wasm швидший)',
  categories: ['fib', 'Мандель-\nброт', 'matmul', 'решето', 'quick-\nsort', 'сума\n(з копією)', 'виклики'],
  series: [0, 1, 2, 3, 4].map((i) => ({ name: `розмір ${i + 1}${i === 0 ? ' (мін.)' : i === 4 ? ' (макс.)' : ''}`, color: seq[i], values: order.map((t) => speed(main.rows, t)[i]), labels: false })),
  refLine: 1,
}));

// Порівняння компіляторів: середнє геометричне прискорення по 5 розмірах
const gmean = (a) => Math.exp(a.reduce((x, y) => x + Math.log(y), 0) / a.length);
await save('fig_compilers', barChart({
  title: 'Середнє геометричне прискорення відносно JS (5 розмірів)',
  ylabel: 'Разів (>1 — Wasm швидший)', refLine: 1,
  categories: ['fib', 'Мандель-\nброт', 'matmul', 'решето', 'quick-\nsort', 'сума\n(з копією)', 'виклики'],
  series: [
    { name: 'AS -O3', color: C.wasm, values: order.map((t) => gmean(speed(main.rows, t, 'wasm'))) },
    { name: 'AS -O0', color: C.wasm_O0, values: order.map((t) => gmean(speed(main.rows, t, 'wasm_O0'))) },
    { name: 'C, clang -O3', color: C.wasm_C, values: order.map((t) => gmean(speed(main.rows, t, 'wasm_C'))) },
  ],
}));

// Холодний старт
if (existsSync(R('cold-start.json'))) {
  const cold = JSON.parse(await readFile(R('cold-start.json'), 'utf8'));
  const tasks = [...new Set(cold.map((c) => c.task))];
  const ratio = (t, impl) => { const c = cold.find((x) => x.task === t && x.impl === impl).curve; return c[0] / c[c.length - 1]; };
  await save('fig_cold_ratio', barChart({
    title: 'Холодний старт: 1-й виклик / 30-й виклик (новий процес)',
    ylabel: 'Разів повільніше',
    categories: tasks, refLine: 1,
    series: [
      { name: 'JavaScript', color: C.js, values: tasks.map((t) => ratio(t, 'js')) },
      { name: 'Wasm -O3', color: C.wasm, values: tasks.map((t) => ratio(t, 'wasm')) },
    ],
  }));
  for (const t of ['sieve', 'fib']) {
    const c = (impl) => cold.find((x) => x.task === t && x.impl === impl).curve.map((v, i) => [i + 1, v]);
    await save('fig_cold_' + t, lineChart({
      title: `Прогрів: час кожного виклику, ${t}(${cold.find((x) => x.task === t).size})`,
      xlabel: 'Номер виклику в новому процесі', ylabel: 'Час виклику, мс (лог. шкала)',
      xTicks: [1, 2, 3, 5, 10, 20, 30],
      series: [
        { name: 'JavaScript', color: C.js, marker: 'circle', points: c('js') },
        { name: 'Wasm -O3', color: C.wasm, marker: 'square', points: c('wasm') },
      ],
    }));
  }
}

// Рівні компіляції V8
if (existsSync(R('node-baseline-tiers.json')) && existsSync(R('node-maglev-max.json'))) {
  const base = JSON.parse(await readFile(R('node-baseline-tiers.json'), 'utf8')).rows;
  const mag = JSON.parse(await readFile(R('node-maglev-max.json'), 'utf8')).rows;
  const pick = { fib: 30, mandelbrot: 256, matmul: 256, sieve: 1e6, quicksort: 1e5 };
  const t = (rows, task, impl) => rows.find((r) => r.task === task && r.impl === impl && r.size === pick[task]).median_ms;
  const cats = Object.keys(pick);
  await save('fig_tiers', barChart({
    title: 'Сповільнення без оптимізуючих компіляторів (відносно звичайного режиму)',
    ylabel: 'Разів повільніше', categories: cats.map((c) => `${c}\n(${fmt(pick[c])})`), refLine: 1,
    series: [
      { name: 'JS: Sparkplug', color: C.js, values: cats.map((c) => t(base, c, 'js') / t(main.rows, c, 'js')) },
      { name: 'JS: Maglev', color: '#89baef', values: cats.map((c) => t(mag, c, 'js') / t(main.rows, c, 'js')) },
      { name: 'Wasm: Liftoff', color: C.wasm, values: cats.map((c) => t(base, c, 'wasm') / t(main.rows, c, 'wasm')) },
    ],
    valueFmt: (v) => v.toFixed(1),
  }));
}

// Браузер vs Node
if (existsSync(R('browser-chromium.json'))) {
  const br = JSON.parse(await readFile(R('browser-chromium.json'), 'utf8')).rows;
  const last = (rows, task) => { const s = speed(rows, task); return s[s.length - 1]; };
  await save('fig_browser', barChart({
    title: 'Прискорення Wasm/JS на найбільшому розмірі: Node.js і браузер',
    ylabel: 'Разів (>1 — Wasm швидший)', refLine: 1,
    categories: ['fib', 'Мандель-\nброт', 'matmul', 'решето', 'quick-\nsort', 'сума', 'виклики'],
    series: [
      { name: 'Node.js 26', color: C.js, values: order.map((t) => last(main.rows, t)) },
      { name: 'Браузер', color: C.wasm, values: order.map((t) => last(br, t)) },
    ],
  }));
}
