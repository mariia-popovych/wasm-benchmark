// Збирає курсову роботу у Word (.docx) з файлів report/content/*.md,
// результатів results/*.json і графіків figures/*.png.
// Створює два файли (вимога Moodle):
//   Курсова_текст.docx   – основний текст без додатків;
//   Курсова_додатки.docx – додатки А–Г (README, структура, код, повні результати).
// Запуск з кореня проєкту: node report/build-report.mjs [--start N]
//   --start N – номер першої сторінки додатків (наскрізна нумерація: сторінок тексту + 1).
import { readFile, writeFile, readdir } from 'node:fs/promises';
import {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, ImageRun, Table, TableRow, TableCell,
  WidthType, BorderStyle, Header, PageNumber, TableOfContents, LevelFormat, ShadingType, VerticalAlign,
} from 'docx';

const root = new URL('..', import.meta.url);
const P = (p) => new URL(p, root);
const FONT = 'Times New Roman';
const SZ = 28;                 // 14 pt
const LINE = 360;              // інтервал 1,5
const INDENT = 709;            // абзацний відступ 1,25 см (5 знаків)
const GAP = 360;               // вільний рядок між заголовком і текстом
// Поля за методичними вказівками: верхнє, нижнє, ліве – 20 мм, праве – 10 мм
const PAGE_W = 11906, PAGE_H = 16838, MT = 1134, MB = 1134, ML = 1134, MR = 567;
const TEXT_W = PAGE_W - ML - MR;            // 10205 twips

const pkg = JSON.parse(await readFile(P('package.json'), 'utf8'));
const REPO = pkg.repository?.url || 'https://github.com/USERNAME/wasm-benchmark';
const argStart = process.argv.indexOf('--start');
const APP_START = argStart > 0 ? Number(process.argv[argStart + 1]) : 1;

// ======================= Джерела (ДСТУ 8302:2015) =======================
const ACC = '(дата звернення: 14.12.2026)';
const REFS = {
  wirfsbrock2020: 'Wirfs-Brock A., Eich B. JavaScript: the first 20 years. Proceedings of the ACM on Programming Languages. 2020. Vol. 4, HOPL. Article 77. DOI: 10.1145/3386327.',
  ecma262: `ECMAScript 2024 Language Specification : Standard ECMA-262. 15th ed. Geneva : Ecma International, 2024. URL: https://ecma-international.org/publications-and-standards/standards/ecma-262/ ${ACC}.`,
  jobs2010: `Jobs S. Thoughts on Flash. Apple Inc. 2010. URL: https://www.apple.com/hotnews/thoughts-on-flash/ ${ACC}.`,
  whatwg: `HTML Living Standard. WHATWG. URL: https://html.spec.whatwg.org/ ${ACC}.`,
  webgl: `WebGL Specification. Version 1.0. Khronos Group, 2011. URL: https://registry.khronos.org/webgl/specs/1.0/ ${ACC}.`,
  adobe2017: `Flash & The Future of Interactive Content. Adobe Blog. 25.07.2017. URL: https://blog.adobe.com/en/publish/2017/07/25/adobe-flash-update ${ACC}.`,
  gal2009: 'Gal A., Eich B., Shaver M. et al. Trace-based just-in-time type specialization for dynamic languages. Proceedings of the 30th ACM SIGPLAN Conference on Programming Language Design and Implementation (PLDI \'09). 2009. P. 465–478. DOI: 10.1145/1542476.1542528.',
  holzle1991: 'Hölzle U., Chambers C., Ungar D. Optimizing dynamically-typed object-oriented languages with polymorphic inline caches. ECOOP\'91 European Conference on Object-Oriented Programming. Lecture Notes in Computer Science. Vol. 512. Berlin : Springer, 1991. P. 21–38.',
  v8ignition: `Launching Ignition and TurboFan. V8 JavaScript engine : blog. 15.05.2017. URL: https://v8.dev/blog/launching-ignition-and-turbofan ${ACC}.`,
  v8sparkplug: `Swirski L. Sparkplug – a non-optimizing JavaScript compiler. V8 JavaScript engine : blog. 27.05.2021. URL: https://v8.dev/blog/sparkplug ${ACC}.`,
  v8maglev: `Maglev – V8's fastest optimizing JIT. V8 JavaScript engine : blog. 2023. URL: https://v8.dev/blog/maglev ${ACC}.`,
  barrett2017: 'Barrett E., Bolz-Tereick C. F., Killick R., Mount S., Tratt L. Virtual machine warmup blows hot and cold. Proceedings of the ACM on Programming Languages. 2017. Vol. 1, OOPSLA. Article 52. DOI: 10.1145/3133876.',
  yee2009: 'Yee B., Sehr D., Dardyk G. et al. Native Client: a sandbox for portable, untrusted x86 native code. 2009 30th IEEE Symposium on Security and Privacy. 2009. P. 79–93. DOI: 10.1109/SP.2009.25.',
  zakai2011: 'Zakai A. Emscripten: an LLVM-to-JavaScript compiler. Proceedings of the ACM International Conference Companion on Object Oriented Programming Systems Languages and Applications (OOPSLA \'11). 2011. P. 301–312. DOI: 10.1145/2048147.2048224.',
  asmjs: `Herman D., Wagner L., Zakai A. asm.js : Working Draft. 2014. URL: http://asmjs.org/spec/latest/ ${ACC}.`,
  haas2017: 'Haas A., Rossberg A., Schuff D. L. et al. Bringing the web up to speed with WebAssembly. Proceedings of the 38th ACM SIGPLAN Conference on Programming Language Design and Implementation (PLDI 2017). 2017. P. 185–200. DOI: 10.1145/3062341.3062363.',
  wasmspec: `WebAssembly Core Specification : W3C Recommendation, 5 December 2019 / ed. A. Rossberg. URL: https://www.w3.org/TR/wasm-core-1/ ${ACC}.`,
  wasm3: `WebAssembly : news. WebAssembly Community Group. URL: https://webassembly.org/news/ ${ACC}.`,
  wasi: `WASI : WebAssembly System Interface. Bytecode Alliance. URL: https://wasi.dev/ ${ACC}.`,
  figma2017: `Wallace E. WebAssembly cut Figma's load time by 3x. Figma Blog. 2017. URL: https://www.figma.com/blog/webassembly-cut-figmas-load-time-by-3x/ ${ACC}.`,
  photoshop2021: `Al-Shamma N., Nattestad T. Photoshop's journey to the web. web.dev. 2021. URL: https://web.dev/articles/ps-on-the-web ${ACC}.`,
  musch2019: 'Musch M., Wressnegger C., Johns M., Rieck K. New kid on the web: a study on the prevalence of WebAssembly in the wild. Detection of Intrusions and Malware, and Vulnerability Assessment (DIMVA 2019). Lecture Notes in Computer Science. Vol. 11543. Cham : Springer, 2019. P. 23–42.',
  hilbig2021: 'Hilbig A., Lehmann D., Pradel M. An empirical study of real-world WebAssembly binaries: security, languages, use cases. Proceedings of the Web Conference 2021 (WWW \'21). 2021. P. 2696–2708. DOI: 10.1145/3442381.3450138.',
  lehmann2020: 'Lehmann D., Kinder J., Pradel M. Everything old is new again: binary security of WebAssembly. 29th USENIX Security Symposium. 2020. P. 217–234.',
  assemblyscript: `AssemblyScript : documentation. URL: https://www.assemblyscript.org/ ${ACC}.`,
  jangda2019: 'Jangda A., Powers B., Berger E. D., Guha A. Not so fast: analyzing the performance of WebAssembly vs. native code. 2019 USENIX Annual Technical Conference (USENIX ATC 19). 2019. P. 107–120.',
  herrera2018: 'Herrera D., Chen H., Lavoie E., Hendren L. Numerical computing on the web: benchmarking for the future. Proceedings of the 14th ACM SIGPLAN International Symposium on Dynamic Languages (DLS 2018). 2018. P. 88–100. DOI: 10.1145/3276945.3276968.',
  yan2021: 'Yan Y., Tu T., Zhao L., Zhou Y., Wang W. Understanding the performance of WebAssembly applications. Proceedings of the 21st ACM Internet Measurement Conference (IMC \'21). 2021. P. 533–549. DOI: 10.1145/3487552.3487827.',
  wang2021: 'Wang W. Empowering web applications with WebAssembly: are we there yet? 36th IEEE/ACM International Conference on Automated Software Engineering (ASE 2021). 2021. P. 1301–1305.',
  georges2007: 'Georges A., Buytaert D., Eeckhout L. Statistically rigorous Java performance evaluation. Proceedings of the 22nd ACM SIGPLAN Conference on Object-Oriented Programming Systems, Languages and Applications (OOPSLA \'07). 2007. P. 57–76. DOI: 10.1145/1297027.1297033.',
  kalibera2013: 'Kalibera T., Jones R. Rigorous benchmarking in reasonable time. Proceedings of the 2013 International Symposium on Memory Management (ISMM \'13). 2013. P. 63–74. DOI: 10.1145/2464157.2464160.',
  fleming1986: 'Fleming P. J., Wallace J. J. How not to lie with statistics: the correct way to summarize benchmark results. Communications of the ACM. 1986. Vol. 29, No. 3. P. 218–221. DOI: 10.1145/5666.5673.',
  v8liftoff: `Backes C. Liftoff: a new baseline compiler for WebAssembly in V8. V8 JavaScript engine : blog. 2018. URL: https://v8.dev/blog/liftoff ${ACC}.`,
  v8tiering: `WebAssembly Dynamic Tiering ready to try in Chrome 96. V8 JavaScript engine : blog. 2021. URL: https://v8.dev/blog/wasm-dynamic-tiering ${ACC}.`,
  nodeabout: `About Node.js. OpenJS Foundation. URL: https://nodejs.org/en/about ${ACC}.`,
  kocher2019: 'Kocher P., Horn J., Fogh A. et al. Spectre attacks: exploiting speculative execution. 2019 IEEE Symposium on Security and Privacy. 2019. P. 1–19. DOI: 10.1109/SP.2019.00002.',
  nodeperf: `Node.js v26 documentation : Performance measurement APIs (perf_hooks). OpenJS Foundation. URL: https://nodejs.org/api/perf_hooks.html ${ACC}.`,
  mdnwasm: `WebAssembly. MDN Web Docs. Mozilla. URL: https://developer.mozilla.org/en-US/docs/WebAssembly ${ACC}.`,
};
const refOrder = [];
function cite(text) {
  return text.replace(/\[(@[^\]]+)\]/g, (_, inner) => {
    const nums = inner.split(';').map((k) => k.trim().replace(/^@/, '')).map((k) => {
      if (!REFS[k]) throw new Error('Невідоме джерело: ' + k);
      if (!refOrder.includes(k)) refOrder.push(k);
      return refOrder.indexOf(k) + 1;
    }).sort((a, b) => a - b);
    // послідовні номери стискаються в діапазон: [3, 4, 5] -> [3–5]
    const parts = [];
    for (let i = 0; i < nums.length; i++) {
      let j = i;
      while (j + 1 < nums.length && nums[j + 1] === nums[j] + 1) j++;
      parts.push(j - i >= 2 ? `${nums[i]}–${nums[j]}` : nums.slice(i, j + 1).join(', '));
      i = j;
    }
    return '[' + parts.join(', ') + ']';
  }).replace(/\{\{REPO\}\}/g, REPO);
}

// ======================= Базові елементи =======================
const run = (text, o = {}) => new TextRun({ text, font: o.font || FONT, size: o.size || SZ, bold: o.bold, italics: o.italics });
const para = (text, o = {}) => new Paragraph({
  children: Array.isArray(text) ? text : [run(text, o)],
  alignment: o.align || AlignmentType.JUSTIFIED,
  indent: o.noIndent ? undefined : { firstLine: o.firstLine ?? INDENT },
  spacing: { line: o.line || LINE, before: o.before || 0, after: o.after || 0 },
  keepNext: o.keepNext, keepLines: o.keepLines, pageBreakBefore: o.pageBreakBefore,
});
const center = (text, o = {}) => para(text, { ...o, align: AlignmentType.CENTER, noIndent: true });
const right = (text, o = {}) => para(text, { ...o, align: AlignmentType.RIGHT, noIndent: true });
const empty = () => para('', { noIndent: true });

// Заголовок розділу: по центру, великими літерами, без крапки, з нової сторінки
function h1(text, o = {}) {
  return new Paragraph({
    heading: o.toc === false ? undefined : HeadingLevel.HEADING_1, alignment: AlignmentType.CENTER, pageBreakBefore: o.pageBreak !== false,
    spacing: { line: LINE, before: 0, after: GAP }, keepNext: true,
    children: [run(text, { bold: true })],
  });
}
// Заголовок підрозділу / пункту: з абзацного відступу, з великої літери, без крапки
function h2(text, level = 2) {
  return new Paragraph({
    heading: level === 2 ? HeadingLevel.HEADING_2 : HeadingLevel.HEADING_3, alignment: AlignmentType.LEFT, indent: { firstLine: INDENT },
    spacing: { line: LINE, before: GAP, after: GAP }, keepNext: true,
    children: [run(text, { bold: true })],
  });
}

const cellBorder = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
const borders = { top: cellBorder, bottom: cellBorder, left: cellBorder, right: cellBorder };
// widths – відносні ширини стовпців; масштабуються до ширини тексту
function table(headers, rows, widths, o = {}) {
  const sum = widths.reduce((a, b) => a + b, 0);
  const w = widths.map((x) => Math.floor((x * TEXT_W) / sum));
  w[w.length - 1] += TEXT_W - w.reduce((a, b) => a + b, 0);
  const sz = o.size || 24;
  const cell = (t, i, head, keep) => new TableCell({
    width: { size: w[i], type: WidthType.DXA }, borders,
    shading: head ? { type: ShadingType.CLEAR, fill: 'EDEDED', color: 'auto' } : undefined,
    verticalAlign: VerticalAlign.CENTER, margins: { left: 60, right: 60, top: 20, bottom: 20 },
    children: [new Paragraph({
      alignment: !head && (o.alignLeftAll || (o.alignLeft && i === 0)) ? AlignmentType.LEFT : AlignmentType.CENTER,
      spacing: { line: 240 }, keepNext: keep, keepLines: true, children: [run(cite(String(t)), { size: sz, bold: head })],
    })],
  });
  // невеликі таблиці не розриваються між сторінками (інакше потрібен напис «Продовження таблиці»)
  const keepAll = rows.length <= 16;
  const tr = (cells, head, last) => new TableRow({ tableHeader: head, cantSplit: true, children: cells.map((t, i) => cell(t, i, head, keepAll && !last)) });
  return new Table({ width: { size: TEXT_W, type: WidthType.DXA }, columnWidths: w, rows: [tr(headers, true, false), ...rows.map((r, k) => tr(r, false, k === rows.length - 1))] });
}

function codeBlock(lines, size = 20) {
  return lines.map((ln, i) => new Paragraph({
    spacing: { line: 240, before: i === 0 ? 120 : 0, after: i === lines.length - 1 ? 120 : 0 },
    indent: { left: 284 }, keepLines: true,
    children: [new TextRun({ text: ln.replace(/\t/g, '  ') || ' ', font: 'Courier New', size })],
  }));
}

// ======================= Нумерація рисунків і таблиць =======================
let chapter = '0', figN = 0, tabN = 0;
async function figure(path, caption, maxW = path.includes('/fig_') ? 500 : 620) {
  figN++;
  const buf = await readFile(P(path));
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
  let width = Math.min(maxW, w), height = Math.round((h / w) * width);
  if (height > 560) { height = 560; width = Math.round((w / h) * height); }
  return [
    new Paragraph({ alignment: AlignmentType.CENTER, keepNext: true, spacing: { before: 120, after: 60 }, children: [new ImageRun({ type: 'png', data: buf, transformation: { width, height }, altText: { title: caption, description: caption, name: path } })] }),
    center(`Рисунок ${chapter}.${figN} – ${cite(caption)}`, { after: 240 }),
  ];
}
function tableCaption(caption) {
  tabN++;
  return para(`Таблиця ${chapter}.${tabN} – ${caption}`, { noIndent: true, align: AlignmentType.LEFT, keepNext: true, before: 120 });
}

// ======================= Дані для таблиць =======================
const main = JSON.parse(await readFile(P('results/node-default.json'), 'utf8'));
const base = JSON.parse(await readFile(P('results/node-baseline-tiers.json'), 'utf8')).rows;
const mag = JSON.parse(await readFile(P('results/node-maglev-max.json'), 'utf8')).rows;
const get = (rows, t, s, i) => rows.find((r) => r.task === t && r.size === s && r.impl === i)?.median_ms;
const f = (v) => v === undefined ? '–' : v >= 100 ? v.toFixed(1) : v >= 1 ? v.toFixed(2) : v >= 0.01 ? v.toFixed(3) : v.toFixed(4);
const dec = (s) => String(s).replace('.', ',');
const fx = (v) => dec(f(v));
const sizeStr = (s) => s >= 1e3 && Math.log10(s) % 1 === 0 ? '10' + String(Math.log10(s)).split('').map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('') : String(s);
const TASK_UA = { fib: 'fib', mandelbrot: 'Мандельброт', matmul: 'matmul', sieve: 'решето', quicksort: 'quicksort', sum: 'сума (з копією)', calls: 'виклики add()' };

async function pilotRows() {
  const runs = [];
  for (const k of [1, 2, 3]) {
    const txt = (await readFile(P(`results_${k}.csv`), 'utf8')).trim().split(/\r?\n/).slice(1);
    runs.push(txt.map((l) => l.split(',')));
  }
  return runs[0].map((r, i) => [
    r[0], sizeStr(+r[1]),
    runs.map((x) => dec((+x[i][2]).toFixed(1))).join(' / '),
    runs.map((x) => dec((+x[i][4]).toFixed(1))).join(' / '),
    runs.map((x) => dec((+x[i][6]).toFixed(2))).join(' / '),
  ]);
}

const TABLES = {
  pilot: async () => [tableCaption('Результати пілотного експерименту (медіана, мс; три прогони)'),
    table(['Задача', 'Розмір', 'JS, мс', 'Wasm (C), мс', 'Прискорення, разів'], await pilotRows(), [13, 12, 25, 23, 20], { size: 22 })],
  studies: async () => [tableCaption('Порівняння існуючих досліджень продуктивності WebAssembly'),
    table(['Робота', 'Що порівнюється', 'Набір задач', 'Основний висновок'], [
      ['Haas та ін., 2017 [@haas2017]', 'Wasm, asm.js, нативний код', 'PolyBenchC', 'більшість тестів повільніші за нативний код не більше ніж на 10 %'],
      ['Herrera та ін., 2018 [@herrera2018]', 'Wasm, JS, нативний код', 'Ostrich (чисельні задачі)', 'Wasm швидший за JS на більшості задач'],
      ['Jangda та ін., 2019 [@jangda2019]', 'Wasm, нативний код', 'SPEC CPU', 'сповільнення Wasm у середньому на 45–55 %'],
      ['Yan та ін., 2021 [@yan2021]', 'Wasm, JS, рівні оптимізації, браузери', 'стандартні набори тестів на C', 'перевага Wasm зменшується зі зростанням вхідних даних'],
      ['Wang, 2021 [@wang2021]', 'Wasm, JS', 'реальні бібліотеки', 'на великих вхідних даних перевага Wasm зникає'],
      ['Ця робота', 'JS, Wasm з AssemblyScript (-O3, -O0) і C; рівні компіляції V8', '7 задач × 5 розмірів, Node.js і браузер', 'див. розділ 6'],
    ], [20, 24, 22, 34], { alignLeftAll: true, size: 22 })],
  techchoice: async () => [tableCaption('Порівняння варіантів отримання модуля WebAssembly'),
    table(['Варіант', 'Що потрібно встановити', 'Відмінність коду від JS-версії', 'Рішення'], [
      ['C/C++ + Emscripten', 'SDK emsdk (LLVM, Python, Node.js)', 'інша мова, вказівники', 'не використано'],
      ['C + clang (wasm32)', 'LLVM/clang', 'інша мова, вказівники', 'додатковий варіант'],
      ['Rust + wasm-pack', 'rustup, ціль wasm32, wasm-pack', 'інша мова, модель володіння', 'не використано'],
      ['AssemblyScript', 'пакет npm', 'лише анотації типів', 'основний варіант'],
    ], [22, 30, 28, 20], { alignLeftAll: true, size: 24 })],
  tasks: async () => [tableCaption('Набір тестових задач'),
    table(['Задача', 'Що навантажує', 'Розмір'], [
      ['fib(n), рекурсія', 'виклики функцій, цілочисельна арифметика', 'n = 15…32'],
      ['Множина Мандельброта', 'арифметика f64 у регістрах, розгалуження', '64²…1024² пікселів'],
      ['Множення матриць f64', 'послідовний доступ до масивів, арифметика f64', 'N = 32…512'],
      ['Решето Ератосфена', 'запис байтів з кроком, кеш і пам\'ять', 'n = 10³…10⁷'],
      ['Швидке сортування Int32', 'розгалуження, довільний доступ, рекурсія', '10²…10⁶ елементів'],
      ['Сума масиву f64', 'передача даних JS → Wasm', '10³…10⁷ елементів'],
      ['Виклики add(a, b)', 'перехід через межу JS/Wasm', '10³…10⁷ викликів'],
    ], [29, 44, 27], { alignLeftAll: true, size: 24 })],
  modules: async () => [tableCaption('Основні модулі системи'),
    table(['Модуль', 'Призначення', 'Інтерфейс'], [
      ['assembly/index.ts', 'ядра на AssemblyScript', 'fib, mandelbrot, matmul, sieve, quicksort, sumF64, add'],
      ['c/kernels_ptr.c', 'ядра на C', 'ті самі функції'],
      ['src/kernels.js', 'ядра на JavaScript (еталон)', 'ті самі функції над TypedArray'],
      ['src/bench.js', 'задачі, методика, статистика', 'lcg, makeTasks, measure, runAll, stats, toCSV'],
      ['src/run-node.mjs', 'запуск у Node.js', '--label, --only, --quick, --no-o0, --no-c'],
      ['src/cold-start.mjs', 'холодний старт у нових процесах', 'координатор / --worker <задача> <реалізація>'],
      ['web/index.html', 'запуск у браузері', 'кнопки «Запустити», «Завантажити CSV», «Зберегти в results/»'],
      ['src/serve.mjs', 'локальний HTTP-сервер', 'GET статичних файлів, POST /save'],
      ['src/charts.mjs, src/schemes.mjs', 'графіки і схеми', 'results/*.json → figures/*.png'],
    ], [26, 30, 44], { alignLeftAll: true, size: 22 })],
  fields: async () => [tableCaption('Структура рядка файлу результатів'),
    table(['Поле', 'Тип', 'Опис'], [
      ['task', 'рядок', 'ідентифікатор задачі (fib, mandelbrot, …)'],
      ['size', 'число', 'розмір задачі'],
      ['impl', 'рядок', 'реалізація: js, wasm, wasm_O0, wasm_C, …_nocopy'],
      ['median_ms', 'число', 'медіана часу однієї операції, мс'],
      ['mean_ms, min_ms, sd_ms', 'число', 'середнє, мінімум і стандартне відхилення, мс'],
      ['cv', 'число', 'коефіцієнт варіації (частка)'],
      ['samples, reps', 'ціле', 'кількість вибірок і повторів у вибірці'],
      ['cold_ms', 'число', 'час першого (холодного) виклику, мс'],
      ['check', 'число або рядок', 'контрольна сума результату'],
      ['ok', 'логічне', 'чи збігся результат з еталонним'],
    ], [26, 18, 56], { alignLeftAll: true, size: 24 })],
  env: async () => {
    const m = main.meta;
    return [tableCaption('Апаратне і програмне середовище експерименту'),
      table(['Параметр', 'Значення'], [
        ['Комп\'ютер', 'Ноутбук HP ENVY 13-ba1xxx'],
        ['Процесор', 'Intel Core i7-1165G7 (11-е покоління), 4 ядра / 8 потоків, базова частота 2,8 ГГц'],
        ['Оперативна пам\'ять', '16 ГБ'],
        ['Операційна система', 'Windows 11 Home Single Language, збірка 26200, x64'],
        ['Node.js / V8', `${m.node} / ${m.v8}`],
        ['Браузер', 'Chromium 156 (вбудований браузер застосунку на основі Chrome)'],
        ['AssemblyScript', '0.27.37 (Binaryen), --runtime stub'],
        ['Компілятор C', 'clang 23.1.7, --target=wasm32 -O3'],
        ['Розмір модулів Wasm', `${m.wasm.optimized.bytes} Б (AS -O3), ${m.wasm.debug.bytes} Б (AS -O0), ${m.wasm.c_clang.bytes} Б (C)`],
      ], [32, 68], { alignLeftAll: true, size: 24 })];
  },
  main: async () => {
    const tasks = ['fib', 'mandelbrot', 'matmul', 'sieve', 'quicksort', 'sum', 'calls'];
    const rows = tasks.map((t) => {
      const s = Math.max(...main.rows.filter((r) => r.task === t).map((r) => r.size));
      const js = get(main.rows, t, s, 'js');
      return [TASK_UA[t], sizeStr(s), fx(js), fx(get(main.rows, t, s, 'wasm')), fx(get(main.rows, t, s, 'wasm_O0')), fx(get(main.rows, t, s, 'wasm_C')),
        dec((js / get(main.rows, t, s, 'wasm')).toFixed(2)), dec((js / get(main.rows, t, s, 'wasm_C')).toFixed(2))];
    });
    return [tableCaption('Медіанний час для найбільшого розміру кожної задачі, Node.js, мс'),
      table(['Задача', 'Розмір', 'JS', 'AS -O3', 'AS -O0', 'C', 'JS / AS-O3', 'JS / C'], rows, [17, 10, 11, 11, 11, 11, 11, 11], { size: 22 })];
  },
  tiers: async () => {
    const pick = { fib: 30, mandelbrot: 256, matmul: 256, sieve: 1e6, quicksort: 1e5 };
    const rows = Object.entries(pick).map(([t, s]) => [`${TASK_UA[t]} (${sizeStr(s)})`,
      fx(get(main.rows, t, s, 'js')), fx(get(mag, t, s, 'js')), fx(get(base, t, s, 'js')), fx(get(main.rows, t, s, 'wasm')), fx(get(base, t, s, 'wasm'))]);
    return [tableCaption('Медіанний час за різних рівнів компіляції V8, мс'),
      table(['Задача', 'JS: усі рівні', 'JS: до Maglev', 'JS: Sparkplug', 'Wasm: TurboFan', 'Wasm: Liftoff'], rows, [22, 15.6, 15.6, 15.6, 15.6, 15.6], { size: 22 })];
  },
  hypotheses: async () => [tableCaption('Результати перевірки гіпотез'),
    table(['Гіпотеза', 'Отриманий результат', 'Висновок', 'Пункт'], [
      ['Г1 (рекурсія, цілі числа)', 'fib: Wasm швидший у 2,8–3,5 раза', 'підтверджено', '6.2.1'],
      ['Г2 (арифметика f64)', 'Мандельброт: відношення 1,00, відхилення до 8 %', 'підтверджено', '6.2.1'],
      ['Г3 (доступ до масивів)', 'matmul: 1,9–3,7 раза; решето: 1,2–2,0 раза', 'підтверджено', '6.2.1'],
      ['Г4 (дані, виклики, малі задачі)', 'сума з копією – до 0,64; виклик Wasm 6–9 нс проти 0,64 нс у JS; вплив розміру слабкий', 'частково', '6.2.2, 6.2.3'],
      ['Г5 (оптимізації Binaryen)', '-O0 повільніший за -O3 у середньому на 4,5 %', 'підтверджено', '6.2.4'],
      ['Г6 (перший виклик Wasm)', 'перший виклик у 1,4–5,1 раза повільніший за усталений', 'підтверджено', '6.2.5'],
    ], [26, 44, 16, 14], { alignLeftAll: true, size: 22 })],
};

// ======================= Розбір вмісту =======================
async function parse(md) {
  const out = [];
  const lines = md.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i];
    if (!ln.trim()) continue;
    if (ln === '#TOC') {
      // звичайний абзац, а не Heading 1 – щоб слово «ЗМІСТ» не потрапляло в сам зміст
      out.push(para('ЗМІСТ', { align: AlignmentType.CENTER, noIndent: true, bold: true, pageBreakBefore: true, after: GAP }));
      out.push(new TableOfContents('Зміст', { hyperlink: true, headingStyleRange: '1-2' }));
      continue;
    }
    if (ln.startsWith('#! ')) { out.push(h1(ln.slice(3), { toc: false })); continue; }
    if (ln.startsWith('#* ')) { out.push(h1(ln.slice(3))); continue; }
    if (ln.startsWith('# ')) {
      const m = ln.match(/^# (\d+) /); if (m) { chapter = m[1]; figN = 0; tabN = 0; }
      out.push(h1(ln.slice(2))); continue;
    }
    if (ln.startsWith('### ')) { out.push(h2(ln.slice(4), 3)); continue; }
    if (ln.startsWith('## ')) { out.push(h2(ln.slice(3))); continue; }
    if (ln.startsWith('!fig ')) { const [p, c] = ln.slice(5).split('|'); out.push(...await figure(p, c)); continue; }
    if (ln.startsWith('!table ')) { out.push(...await TABLES[ln.slice(7).trim()]()); out.push(empty()); continue; }
    if (ln === '!abbr') {
      while (lines[++i] !== '!end') out.push(para(lines[i], { noIndent: true, align: AlignmentType.LEFT }));
      continue;
    }
    if (ln.startsWith('```')) {
      const code = [];
      while (!lines[++i].startsWith('```')) code.push(lines[i]);
      out.push(...codeBlock(code, 22));
      continue;
    }
    if (ln.startsWith('- ')) {
      out.push(new Paragraph({
        numbering: { reference: 'dash', level: 0 }, alignment: AlignmentType.JUSTIFIED,
        spacing: { line: LINE }, children: [run(cite(ln.slice(2)))],
      }));
      continue;
    }
    out.push(para(cite(ln)));
  }
  return out;
}

// ======================= Титульна сторінка (Додаток А методичних вказівок) =======================
const title = [
  center('Міністерство освіти і науки України'),
  center('Львівський національний університет імені Івана Франка'),
  center('Факультет електроніки та комп’ютерних технологій'),
  center('Кафедра системного проектування'),
  empty(), empty(), empty(), empty(), empty(),
  center('Курсова робота', { bold: true }),
  center('«Порівняльне дослідження продуктивності JavaScript та WebAssembly при виконанні обчислювальних задач»'),
  empty(), empty(), empty(),
  right('Виконала:'),
  right('студентка групи ФеІ-25'),
  right('спеціальності F3 Комп’ютерні науки'),
  right('______________ Попович М.-Д.А.'),
  right('Науковий керівник:'),
  right('__________ доц. Гера О.Б.'),
  right('«____» ___________2026 р.'),
  empty(), empty(), empty(), empty(), empty(), empty(), empty(),
  center('Львів 2026', { bold: true }),
];

// ======================= Спільні налаштування документа =======================
const styles = {
  default: { document: { run: { font: FONT, size: SZ } } },
  paragraphStyles: [
    { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: SZ, bold: true, color: '000000' }, paragraph: { spacing: { before: 0, after: GAP, line: LINE }, alignment: AlignmentType.CENTER, keepNext: true, outlineLevel: 0 } },
    { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: SZ, bold: true, color: '000000' }, paragraph: { spacing: { before: GAP, after: GAP, line: LINE }, keepNext: true, outlineLevel: 1 } },
    { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: FONT, size: SZ, bold: true, color: '000000' }, paragraph: { spacing: { before: GAP, after: GAP, line: LINE }, keepNext: true, outlineLevel: 2 } },
  ],
};
const numbering = { config: [{ reference: 'dash', levels: [{ level: 0, format: LevelFormat.BULLET, text: '–', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: INDENT + 360, hanging: 360 } } } }] }] };
const page = { size: { width: PAGE_W, height: PAGE_H }, margin: { top: MT, bottom: MB, left: ML, right: MR, header: 567 } };
const numHeader = () => new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: SZ })] })] });
const blankHeader = () => new Header({ children: [new Paragraph({ children: [] })] });

// ======================= Основний текст =======================
const files = (await readdir(P('report/content/'))).filter((x) => x.endsWith('.md')).sort();
const front = await parse(await readFile(P('report/content/' + files[0]), 'utf8')); // анотація і зміст – без номерів сторінок
const body = [];
for (const file of files.slice(1)) body.push(...await parse(await readFile(P('report/content/' + file), 'utf8')));
chapter = '9';
body.push(h1('9 СПИСОК ВИКОРИСТАНИХ ДЖЕРЕЛ'));
refOrder.forEach((k, i) => body.push(para(`${i + 1}. ${REFS[k]}`)));
const unused = Object.keys(REFS).filter((k) => !refOrder.includes(k));
if (unused.length) console.warn('УВАГА: джерела без посилань у тексті:', unused.join(', '));

const textDoc = new Document({
  creator: 'Попович М.-Д.А.',
  title: 'Порівняльне дослідження продуктивності JavaScript та WebAssembly при виконанні обчислювальних задач',
  styles, numbering, features: { updateFields: true },
  sections: [
    { properties: { page }, headers: { default: blankHeader() }, children: [...title, ...front] },
    { properties: { page }, headers: { default: numHeader() }, children: body },
  ],
});

// ======================= Додатки =======================
// Простий перетворювач README.md у абзаци Word (заголовки, списки, таблиці, код)
function mdInline(s) {
  return s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/\s+/g, ' ').trim();
}
function renderMarkdown(md, letter) {
  const out = [];
  const lines = md.replace(/\r/g, '').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i];
    if (!ln.trim() || /^-{3,}$/.test(ln.trim()) || /^!\[/.test(ln.trim())) continue;
    if (ln.startsWith('```')) {
      const code = [];
      while (!lines[++i].startsWith('```')) code.push(lines[i]);
      out.push(...codeBlock(code, 20));
      continue;
    }
    if (ln.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].startsWith('|')) {
        if (!/^\|[\s|:-]+\|$/.test(lines[i])) rows.push(lines[i].slice(1, -1).split(/(?<!\\)\|/).map((c) => mdInline(c.replace(/\\\|/g, '|'))));
        i++;
      }
      i--;
      tabN++;
      out.push(para(`Таблиця ${letter}.${tabN}`, { noIndent: true, align: AlignmentType.LEFT, keepNext: true, before: 120 }));
      out.push(table(rows[0], rows.slice(1), rows[0].map((_, k) => (k === 0 ? 35 : 65 / (rows[0].length - 1))), { alignLeftAll: true, size: 22 }), empty());
      continue;
    }
    const hm = ln.match(/^(#{1,4}) (.*)/);
    if (hm) {
      out.push(para(mdInline(hm[2]), { noIndent: hm[1].length === 1, align: hm[1].length === 1 ? AlignmentType.CENTER : AlignmentType.LEFT, bold: true, keepNext: true, before: 200, after: 120 }));
      continue;
    }
    const lm = ln.match(/^(\s*)(?:[-*]|\d+\.) (.*)/);
    if (lm) {
      out.push(new Paragraph({ numbering: { reference: 'dash', level: 0 }, alignment: AlignmentType.LEFT, indent: lm[1].length ? { left: INDENT + 720, hanging: 360 } : undefined, spacing: { line: LINE }, children: [run(mdInline(lm[2]))] }));
      continue;
    }
    out.push(para(mdInline(ln.replace(/^>\s*/, ''))));
  }
  return out;
}
function appendixTitle(letter, name) {
  chapter = letter; figN = 0; tabN = 0;
  return [h1(`Додаток ${letter}`, { toc: false, pageBreak: letter !== 'А' }), center(name, { bold: true, after: GAP })];
}
async function listing(file) {
  const src = (await readFile(P(file), 'utf8')).replace(/\r/g, '');
  return [para(`Файл ${file}`, { noIndent: true, italics: true, keepNext: true, before: 200 }),
    ...codeBlock(src.split('\n').filter((l, i, a) => !(i === a.length - 1 && !l)), 18)];
}
function resultsTable() {
  const rows = [];
  for (const t of ['fib', 'mandelbrot', 'matmul', 'sieve', 'quicksort', 'sum', 'calls']) {
    for (const s of [...new Set(main.rows.filter((r) => r.task === t).map((r) => r.size))]) {
      const js = get(main.rows, t, s, 'js');
      const cvMax = Math.max(...main.rows.filter((r) => r.task === t && r.size === s).map((r) => r.cv));
      rows.push([TASK_UA[t], sizeStr(s), fx(js), fx(get(main.rows, t, s, 'wasm')), fx(get(main.rows, t, s, 'wasm_O0')), fx(get(main.rows, t, s, 'wasm_C')),
        t === 'sum' ? fx(get(main.rows, t, s, 'wasm_nocopy')) : '–', dec((js / get(main.rows, t, s, 'wasm')).toFixed(2)), dec((cvMax * 100).toFixed(1))]);
    }
  }
  return table(['Задача', 'Розмір', 'JS', 'AS -O3', 'AS -O0', 'C', 'AS без копії', 'JS / AS-O3', 'Max CV, %'], rows, [15, 9, 10, 10, 10, 10, 12, 12, 12], { size: 20 });
}

const app = [];
// Додаток А – інструкція з запуску (README) і посилання на GitHub
app.push(...appendixTitle('А', 'Інструкція з запуску проєкту (файл README.md)'));
app.push(para(`Посилання на репозиторій GitHub: ${REPO} (гілка main, коренева папка репозиторію).`));
app.push(para('Нижче наведено повний вміст файлу README.md з кореня проєкту.', { after: 120 }));
app.push(...renderMarkdown((await readFile(P('README.md'), 'utf8')).replaceAll('https://github.com/USERNAME/wasm-benchmark', REPO), 'А'));
app.push(...await figure('screenshots/console_bench_quick.png', 'Вивід швидкого прогону в терміналі', 560));
app.push(...await figure('screenshots/browser_runner.png', 'Браузерна версія тестів після завершення прогону', 560));

// Додаток Б – структура файлів і модулів
app.push(...appendixTitle('Б', 'Опис структури файлів і модулів проєкту'));
app.push(para('Структура папки проєкту (папку node_modules не показано):', { after: 120 }));
app.push(...codeBlock(`wasm-benchmark/
├── assembly/index.ts        ядра на AssemblyScript
├── c/kernels_ptr.c          ядра на C
├── src/
│   ├── kernels.js           ядра на JavaScript (еталон)
│   ├── bench.js             задачі, методика вимірювань, статистика
│   ├── run-node.mjs         запуск у Node.js
│   ├── cold-start.mjs       експеримент «холодний старт»
│   ├── serve.mjs            локальний HTTP-сервер (GET, POST /save)
│   ├── csv2json.mjs         CSV з браузера -> JSON
│   ├── charts.mjs           графіки figures/fig_*.png
│   └── schemes.mjs          схеми figures/scheme_*.png
├── web/index.html           браузерна версія тестів
├── build/                   зібрані модулі *.wasm і текстові *.wat
├── results/                 результати вимірювань (CSV, JSON, журнали)
├── figures/                 графіки і схеми (PNG)
├── screenshots/             знімки екрана для README
├── report/
│   ├── content/*.md         тексти розділів курсової роботи
│   ├── build-report.mjs     збирання звіту (.docx)
│   ├── build-slides.cjs     збирання презентації (.pptx)
│   ├── update-word.ps1      оновлення змісту і нумерації через MS Word
│   └── make-moodle.ps1      PDF і zip-архів для Moodle
├── kernels.c, kernels.js,   пілотний експеримент
│   bench.mjs, results_1..3.csv
├── package.json             залежності і команди npm
├── README.md                опис і інструкція з запуску
└── NOTES.md                 робочий щоденник`.split('\n'), 20));
tabN++;
app.push(para(`Таблиця Б.${tabN} – Модулі проєкту та їхні функції`, { noIndent: true, align: AlignmentType.LEFT, keepNext: true, before: 200 }));
app.push(table(['Файл', 'Функція / елемент', 'Призначення'], [
  ['src/bench.js', 'lcg(seed)', 'детермінований генератор псевдовипадкових чисел'],
  ['src/bench.js', 'makeTasks(js, wasmByName)', 'список задач із розмірами, підготовкою даних і реалізаціями'],
  ['src/bench.js', 'measure(fn, now, opts)', 'холодний запуск, прогрів, калібрування, вибірки, статистика'],
  ['src/bench.js', 'runAll(tasks, now, log, opts)', 'прогін усіх задач, перевірка збігу результатів'],
  ['src/bench.js', 'stats(xs), toCSV(rows)', 'медіана, середнє, CV; перетворення в CSV'],
  ['src/run-node.mjs', 'loadWasm(file)', 'компіляція і створення екземпляра модуля з вимірюванням часу'],
  ['src/cold-start.mjs', 'режим --worker', '30 послідовних викликів у новому процесі'],
  ['src/serve.mjs', 'POST /save', 'збереження CSV з браузера в results/'],
  ['src/charts.mjs', 'lineChart, barChart', 'побудова графіків у SVG і PNG'],
  ['assembly/index.ts, c/kernels_ptr.c, src/kernels.js', 'fib, mandelbrot, matmul, sieve, quicksort, sumF64, add', 'обчислювальні ядра'],
], [30, 33, 37], { alignLeftAll: true, size: 22 }), empty());
tabN++;
app.push(para(`Таблиця Б.${tabN} – Команди npm`, { noIndent: true, align: AlignmentType.LEFT, keepNext: true, before: 120 }));
app.push(table(['Команда', 'Дія'], Object.entries(pkg.scripts).map(([k, v]) => [`npm run ${k}`, v]), [28, 72], { alignLeftAll: true, size: 20 }));

// Додаток В – фрагменти програмного коду
app.push(...appendixTitle('В', 'Фрагменти програмного коду'));
app.push(para('Наведено повні тексти основних модулів. Решта файлів (графіки, сервер, браузерна сторінка) доступні в репозиторії та архіві програми.'));
for (const file of ['assembly/index.ts', 'src/kernels.js', 'c/kernels_ptr.c', 'src/bench.js', 'src/run-node.mjs', 'src/cold-start.mjs']) app.push(...await listing(file));

// Додаток Г – повні результати
app.push(...appendixTitle('Г', 'Повні результати основного прогону в Node.js'));
tabN++;
app.push(para(`Таблиця Г.${tabN} – Медіанний час виконання, мс`, { noIndent: true, align: AlignmentType.LEFT, keepNext: true }));
app.push(resultsTable());
app.push(para('Примітка. Сирі дані всіх вимірювань (усі статистики, кількість вибірок і повторів, час холодного запуску, контрольні суми) містяться у файлах results/node-default.csv і results/node-default.json.', { before: 200 }));

const appDoc = new Document({
  creator: 'Попович М.-Д.А.',
  title: 'Додатки до курсової роботи',
  styles, numbering,
  sections: [{ properties: { page: { ...page, pageNumbers: { start: APP_START } } }, headers: { default: numHeader() }, children: app }],
});

const outText = P('Курсова_текст.docx'), outApp = P('Курсова_додатки.docx');
if (!process.argv.includes('--only-app')) await writeFile(outText, await Packer.toBuffer(textDoc));
await writeFile(outApp, await Packer.toBuffer(appDoc));
console.log('Збережено Курсова_текст.docx і Курсова_додатки.docx | джерел:', refOrder.length, '| без посилань:', unused.length, '| додатки з с.', APP_START);
