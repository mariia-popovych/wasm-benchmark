// Презентація для захисту (вимоги кафедри: 8–12 слайдів, Times New Roman,
// заголовки >= 28 pt, текст >= 20 pt, нумерація слайдів, схеми і графіки з підписами).
// Запуск з кореня проєкту: node report/build-slides.cjs
const pptxgen = require('pptxgenjs');
const fs = require('fs');
const path = require('path');
const { applyTheme } = require('./apply_theme.cjs'); // записує кольори теми в .pptx

const ROOT = path.join(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const REPO = (pkg.repository && pkg.repository.url) || 'https://github.com/USERNAME/wasm-benchmark';
const main = JSON.parse(fs.readFileSync(path.join(ROOT, 'results/node-default.json'), 'utf8')).rows;
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'results/node-baseline-tiers.json'), 'utf8')).rows;
const mag = JSON.parse(fs.readFileSync(path.join(ROOT, 'results/node-maglev-max.json'), 'utf8')).rows;
const cold = JSON.parse(fs.readFileSync(path.join(ROOT, 'results/cold-start.json'), 'utf8'));
const get = (rows, t, s, i) => rows.find((r) => r.task === t && r.size === s && r.impl === i).median_ms;
const sizes = (t) => [...new Set(main.filter((r) => r.task === t).map((r) => r.size))];
const gmean = (a) => Math.exp(a.reduce((x, y) => x + Math.log(y), 0) / a.length);
const speed = (t, impl = 'wasm') => gmean(sizes(t).map((s) => get(main, t, s, 'js') / get(main, t, s, impl)));
const r2 = (v) => Math.round(v * 100) / 100;
const ua = (v, d = 2) => v.toFixed(d).replace('.', ',');

const THEME = {
  name: 'Academic Wasm',
  headFontFace: 'Times New Roman',
  bodyFontFace: 'Times New Roman',
  colors: {
    dk1: '1B1F3B', lt1: 'FFFFFF', dk2: '3D4466', lt2: 'F2F1FA',
    accent1: '654FF0', accent2: '257DE0', accent3: '1E8C6E', accent4: 'C0392B', accent5: '8E86C9', accent6: '5F6B7A',
    hlink: '654FF0', folHlink: '8E86C9',
  },
};

const pres = new pptxgen();
pres.layout = 'LAYOUT_WIDE'; // 13.33 x 7.5
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = 'Порівняльне дослідження продуктивності JavaScript та WebAssembly';
pres.author = 'Попович М.-Д.А.';
const C = pres.SchemeColor;
const slideNumber = { x: 12.35, y: 6.95, w: 0.7, h: 0.4, fontSize: 16, color: C.accent6, align: 'right' };

pres.defineSlideMaster({ title: 'TITLE_SLIDE', background: { color: C.background1 }, objects: [], slideNumber });
pres.defineSlideMaster({
  title: 'CONTENT',
  background: { color: C.background1 },
  objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: 0.6, y: 0.3, w: 12.1, h: 0.95, fontSize: 30, bold: true, color: C.text1, valign: 'middle', align: 'left' }, text: '' } },
  ],
  slideNumber,
});

const tb = (slide, text, o) => slide.addText(text, { isTextBox: true, fontSize: 20, color: C.text1, valign: 'top', ...o });
const card = (slide, x, y, w, h, fill, name) => slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.1, fill: { color: fill }, line: { color: fill }, objectName: name });
const chartBase = () => ({
  catAxisLabelColor: '3D4466', valAxisLabelColor: '3D4466', catAxisLabelFontFace: '+mn-lt', valAxisLabelFontFace: '+mn-lt',
  catAxisLabelFontSize: 16, valAxisLabelFontSize: 14, dataLabelFontFace: '+mn-lt', dataLabelFontSize: 15, dataLabelColor: '1B1F3B',
  valGridLine: { color: 'E3E3E3', size: 0.75 }, catGridLine: { style: 'none' }, legendFontFace: '+mn-lt', legendFontSize: 16,
  titleFontFace: '+mn-lt', titleFontSize: 18, titleColor: '1B1F3B', showTitle: true, catAxisLabelRotate: 0,
});
const caption = (slide, text, x, y, w) => tb(slide, text, { x, y, w, h: 0.45, fontSize: 16, italic: true, color: C.accent6, align: 'center', margin: 0 });

// ---------- 1. Титульний ----------
let s = pres.addSlide({ masterName: 'TITLE_SLIDE' });
for (const [x, label] of [[0.6, 'логотип\nЛНУ'], [11.43, 'логотип\nфакультету']]) {
  s.addShape(pres.shapes.RECTANGLE, { x, y: 0.4, w: 1.3, h: 1.3, fill: { color: C.background1 }, line: { color: 'C8C8D8', width: 1, dashType: 'dash' }, objectName: 'logo-placeholder' });
  tb(s, label, { x, y: 0.4, w: 1.3, h: 1.3, fontSize: 12, color: 'A0A0B8', align: 'center', valign: 'middle', margin: 0 });
}
tb(s, [
  { text: 'Львівський національний університет імені Івана Франка', options: { breakLine: true } },
  { text: 'Факультет електроніки та комп’ютерних технологій', options: { breakLine: true } },
  { text: 'Кафедра системного проектування' },
], { x: 2.1, y: 0.4, w: 9.13, h: 1.3, fontSize: 20, align: 'center', valign: 'middle', color: C.text2 });
tb(s, 'Порівняльне дослідження продуктивності JavaScript та WebAssembly при виконанні обчислювальних задач', { x: 1.0, y: 2.2, w: 11.33, h: 2.0, fontSize: 36, bold: true, align: 'center', valign: 'middle' });
tb(s, 'Курсова робота', { x: 1.0, y: 4.2, w: 11.33, h: 0.5, fontSize: 22, align: 'center', color: C.accent1 });
tb(s, [
  { text: 'Виконала: студентка групи ФЕІ—25', options: { breakLine: true } },
  { text: 'спеціальності F3 Комп’ютерні науки', options: { breakLine: true } },
  { text: 'Попович М.-Д.А.', options: { breakLine: true, bold: true } },
  { text: 'Науковий керівник: доц. Гера О.Б.' },
], { x: 7.0, y: 5.0, w: 5.7, h: 1.8, fontSize: 20, align: 'right', valign: 'bottom' });
tb(s, 'Львів 2026', { x: 0.6, y: 6.4, w: 3, h: 0.45, fontSize: 20, color: C.text2 });
s.addNotes('Доброго дня. Тема моєї курсової роботи – порівняльне дослідження продуктивності JavaScript та WebAssembly при виконанні обчислювальних задач. Я перевіряла, на яких задачах WebAssembly справді швидший і від чого це залежить.');

// ---------- 2. Зміст ----------
s = pres.addSlide({ masterName: 'CONTENT' });
s.addText('Зміст', { placeholder: 'title' });
const toc = ['Проблематика та актуальність', 'Аналіз існуючих досліджень', 'Методи і технології', 'Архітектура проєкту', 'Демонстрація роботи', 'Результати експериментів', 'Висновки та репозиторій'];
toc.forEach((t, i) => {
  const col = i < 4 ? 0 : 1, row = i < 4 ? i : i - 4;
  const x = 0.8 + col * 6.2, y = 1.6 + row * 1.25;
  s.addShape(pres.shapes.OVAL, { x, y, w: 0.8, h: 0.8, fill: { color: C.accent1 }, line: { color: C.accent1 }, objectName: 'toc-dot-' + i });
  tb(s, String(i + 1), { x, y, w: 0.8, h: 0.8, fontSize: 24, bold: true, color: C.background1, align: 'center', valign: 'middle', margin: 0 });
  tb(s, t, { x: x + 1.05, y, w: 4.9, h: 0.8, fontSize: 24, valign: 'middle', margin: 0 });
});
s.addNotes('Доповідь складається з семи частин: актуальність і мета, огляд досліджень, методи, архітектура, демонстрація, результати і висновки.');

// ---------- 3. Актуальність і мета ----------
s = pres.addSlide({ masterName: 'CONTENT' });
s.addText('Актуальність, проблематика та мета', { placeholder: 'title' });
tb(s, [
  { text: 'У браузері працюють редактори, САПР, ігри — потрібні швидкі обчислення', options: { bullet: true, breakLine: true } },
  { text: 'Оцінки переваги WebAssembly — від «у рази» до програшу', options: { bullet: true, breakLine: true } },
  { text: 'Рушій V8 після 2021 р. отримав Maglev і динамічну компіляцію Wasm', options: { bullet: true } },
], { x: 0.6, y: 1.45, w: 7.4, h: 2.7, fontSize: 22, paraSpaceAfter: 10 });
card(s, 8.4, 1.45, 4.3, 2.7, C.background2, 'goal-card');
tb(s, [
  { text: 'Мета роботи', options: { bold: true, color: C.accent1, breakLine: true } },
  { text: 'дослідити залежність продуктивності JS і Wasm від типу та розміру обчислювальної задачі' },
], { x: 8.65, y: 1.6, w: 3.8, h: 2.4, fontSize: 22 });
const tl = [['1995', 'JavaScript'], ['2008', 'JIT у V8'], ['2013', 'asm.js'], ['2017', 'WebAssembly'], ['2023', 'Maglev']];
s.addShape(pres.shapes.LINE, { x: 1.0, y: 5.2, w: 11.3, h: 0, line: { color: C.accent5, width: 2 }, objectName: 'timeline-axis' });
tl.forEach(([y, t], i) => {
  const x = 0.6 + i * 2.45;
  const hi = y === '2017';
  s.addShape(pres.shapes.OVAL, { x: x + 1.0, y: 5.0, w: 0.4, h: 0.4, fill: { color: hi ? C.accent1 : C.background1 }, line: { color: C.accent1, width: 2 }, objectName: 'tl-dot-' + i });
  tb(s, y, { x, y: 4.4, w: 2.4, h: 0.5, fontSize: 22, bold: true, align: 'center', color: hi ? C.accent1 : C.text1, margin: 0 });
  tb(s, t, { x, y: 5.55, w: 2.4, h: 0.5, fontSize: 20, align: 'center', color: C.text2, margin: 0 });
});
s.addNotes('Браузер давно став платформою для важких застосунків. Публікації оцінюють перевагу WebAssembly дуже по-різному, а більшість з них зроблені на старих версіях V8, до появи Maglev і динамічної компіляції Wasm. Тому мета роботи – власним експериментом з’ясувати, як перевага WebAssembly залежить від типу і розміру задачі. Унизу – коротка історія: від JavaScript 1995 року через JIT і asm.js до WebAssembly.');

// ---------- 4. Аналіз досліджень ----------
s = pres.addSlide({ masterName: 'CONTENT' });
s.addText('Аналіз існуючих досліджень', { placeholder: 'title' });
const hdr = (t) => ({ text: t, options: { bold: true, color: 'FFFFFF', fill: { color: '3D4466' } } });
s.addTable([
  [hdr('Робота'), hdr('Що порівнюється'), hdr('Висновок')],
  ['Haas та ін., 2017', 'Wasm і нативний код', 'повільніше не більше ніж на 10 %'],
  ['Jangda та ін., 2019', 'Wasm і нативний код', 'повільніше на 45–55 % (SPEC CPU)'],
  ['Herrera та ін., 2018', 'Wasm і JavaScript', 'Wasm швидший на більшості задач'],
  ['Yan та ін., 2021; Wang, 2021', 'Wasm і JavaScript', 'перевага зменшується з розміром даних'],
], { x: 0.6, y: 1.45, w: 12.1, colW: [3.6, 3.5, 5.0], fontSize: 20, fontFace: 'Times New Roman', color: '1B1F3B', border: { type: 'solid', pt: 0.75, color: 'C8C8D8' }, rowH: 0.62, valign: 'middle' });
card(s, 0.6, 5.0, 12.1, 1.5, C.background2, 'diff-card');
tb(s, [
  { text: 'Відмінність проєкту: ', options: { bold: true, color: C.accent1 } },
  { text: 'актуальний V8 14.6, окремий вимір вартості межі JS/Wasm, три способи отримати Wasm, відкритий відтворюваний код' },
], { x: 0.85, y: 5.15, w: 11.6, h: 1.2, fontSize: 20, valign: 'middle' });
s.addNotes('У літературі оцінки дуже різні. Haas і співавтори показали, що Wasm майже як нативний код, Jangda – що на реальних програмах він на 45–55 відсотків повільніший. Порівняння саме з JavaScript показують, що перевага зменшується на великих даних. Моя робота відрізняється тим, що зроблена на актуальному V8, окремо вимірює вартість передачі даних і викликів і порівнює три способи отримати модуль WebAssembly.');

// ---------- 5. Методи і технології ----------
s = pres.addSlide({ masterName: 'CONTENT' });
s.addText('Методи і технології', { placeholder: 'title' });
const tech = [['Node.js 26 / V8 14.6', 'середовище вимірювань'], ['AssemblyScript 0.27', 'Wasm -O3 і -O0'], ['clang 23 (wasm32)', 'ті самі ядра на C'], ['Chromium 156', 'перевірка в браузері']];
tech.forEach(([h, d], i) => {
  const y = 1.45 + i * 1.12;
  card(s, 0.6, y, 5.6, 0.95, C.background2, 'tech-' + i);
  tb(s, h, { x: 0.85, y: y + 0.05, w: 5.2, h: 0.45, fontSize: 22, bold: true, margin: 0 });
  tb(s, d, { x: 0.85, y: y + 0.5, w: 5.2, h: 0.4, fontSize: 20, color: C.text2, margin: 0 });
});
tb(s, '7 задач × 5 розмірів', { x: 6.7, y: 1.45, w: 6.0, h: 0.5, fontSize: 24, bold: true, color: C.accent1 });
const tasks = ['fib — рекурсія', 'Мандельброт — f64', 'matmul — масиви', 'решето — пам’ять', 'quicksort', 'сума — копіювання', 'add() — межа JS/Wasm'];
tasks.forEach((t, i) => {
  const col = i % 2, row = Math.floor(i / 2);
  tb(s, t, { x: 6.7 + col * 3.0, y: 2.05 + row * 0.62, w: 2.95, h: 0.55, fontSize: 20, margin: 0 });
});
tb(s, 'Методика: прогрів · калібрування повторів ≥ 10 мс · медіана і CV · перевірка збігу результатів', { x: 6.7, y: 4.75, w: 6.0, h: 1.4, fontSize: 20, color: C.text2 });
s.addNotes('Вимірювання проводились у Node.js 26 і перевірялись у браузері. Кожен алгоритм реалізовано на JavaScript, на AssemblyScript з оптимізаціями і без них, і на C. Сім задач навантажують різні механізми: рекурсію, арифметику з плаваючою комою, масиви, пам’ять, передачу даних і виклики через межу. Методика включає прогрів, калібрування повторів, медіану і перевірку, що всі реалізації дають однаковий результат.');

// ---------- 6. Архітектура ----------
s = pres.addSlide({ masterName: 'CONTENT' });
s.addText('Архітектура програмної реалізації', { placeholder: 'title' });
s.addImage({ path: path.join(ROOT, 'figures/scheme_project.png'), x: 0.6, y: 1.4, w: 12.1, h: 3.78, altText: 'Архітектура проєкту і потік даних' });
caption(s, 'Рис. 1. Архітектура проєкту і потік даних: ядра → збірка Wasm → модуль вимірювань → запуск → результати → графіки', 0.6, 5.3, 12.1);
tb(s, 'Один модуль вимірювань bench.js для Node.js і браузера', { x: 0.6, y: 5.9, w: 12.1, h: 0.9, fontSize: 20, color: C.text2, align: 'center' });
s.addNotes('Архітектура побудована так, що логіка вимірювань одна для всіх середовищ. Ядра на трьох мовах компілюються в модулі WebAssembly, модуль bench.js описує задачі і методику, а запускачі для Node.js, браузера і холодного старту лише завантажують модулі і зберігають результати. З результатів автоматично будуються графіки, звіт і ця презентація.');

// ---------- 7. Демонстрація ----------
s = pres.addSlide({ masterName: 'CONTENT' });
s.addText('Демонстрація роботи', { placeholder: 'title' });
s.addImage({ path: path.join(ROOT, 'screenshots/console_bench_quick.png'), x: 0.6, y: 1.4, w: 6.0, h: 4.02, altText: 'Вивід npm run bench:quick' });
s.addImage({ path: path.join(ROOT, 'screenshots/browser_runner.png'), x: 6.9, y: 1.4, w: 5.8, h: 3.66, altText: 'Браузерна версія тестів' });
caption(s, 'Рис. 2. Консоль: npm run bench:quick', 0.6, 5.5, 6.0);
caption(s, 'Рис. 3. Браузерна версія тестів', 6.9, 5.5, 5.8);
tb(s, [
  { text: 'Відео (до 2 хв): ', options: { bold: true } },
  { text: '[посилання на відео]', options: { color: C.accent1 } },
], { x: 0.6, y: 6.1, w: 11.6, h: 0.6, fontSize: 20 });
s.addNotes('Тут коротке відео: запуск швидкого прогону в терміналі, де для кожної задачі виводиться медіана, коефіцієнт варіації і перевірка OK, і браузерна версія, яка виконує ті самі тести і зберігає результати в папку проєкту. Після прогону одна команда будує всі графіки.');

// ---------- 8. Головний результат ----------
s = pres.addSlide({ masterName: 'CONTENT' });
s.addText('Перевагу визначає тип задачі', { placeholder: 'title' });
const order = ['fib', 'matmul', 'quicksort', 'sieve', 'mandelbrot', 'sum', 'calls'];
const labels = ['fib', 'matmul', 'quicksort', 'решето', 'Мандельброт', 'сума + копіювання', 'виклики через межу'];
s.addChart(pres.charts.BAR, [{ name: 'Прискорення Wasm (AS -O3)', labels, values: order.map((t) => r2(speed(t))) }], {
  x: 0.6, y: 1.35, w: 8.3, h: 5.4, barDir: 'bar', catAxisOrientation: 'maxMin', chartColors: ['654FF0'], showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0.00"×"',
  showLegend: false, valAxisMinVal: 0, valAxisMaxVal: 3.5, valAxisMajorUnit: 0.5, title: 'Рис. 4. Прискорення Wasm відносно JS, Node.js',
  ...chartBase(),
});
card(s, 9.2, 1.35, 3.5, 2.55, C.background2, 'stat-win');
tb(s, '×' + ua(gmean(['fib', 'mandelbrot', 'matmul', 'sieve', 'quicksort'].map((t) => speed(t)))), { x: 9.45, y: 1.45, w: 3.0, h: 0.95, fontSize: 44, bold: true, color: C.accent1, margin: 0 });
tb(s, 'у середньому на 5 обчислювальних задачах', { x: 9.45, y: 2.45, w: 3.0, h: 1.3, fontSize: 20, color: C.text2, margin: 0 });
card(s, 9.2, 4.2, 3.5, 2.55, C.background2, 'stat-all');
tb(s, '×' + ua(gmean(order.map((t) => speed(t)))), { x: 9.45, y: 4.3, w: 3.0, h: 0.95, fontSize: 44, bold: true, color: C.accent6, margin: 0 });
tb(s, 'з передачею даних і викликами через межу', { x: 9.45, y: 5.3, w: 3.0, h: 1.3, fontSize: 20, color: C.text2, margin: 0 });
s.addNotes('Головний результат: усе залежить від типу задачі. На рекурсії WebAssembly швидший утричі, на матрицях – більш ніж удвічі, на сортуванні – в 1,6 раза. На множині Мандельброта технології рівні: TurboFan генерує для JavaScript той самий машинний код. А на передачі даних і частих викликах WebAssembly програє. Тому середнє по п’яти обчислювальних задачах – 1,71, а по всіх семи – лише 1,05.');

// ---------- 9. Де Wasm програє ----------
s = pres.addSlide({ masterName: 'CONTENT' });
s.addText('Де WebAssembly програє: копіювання і межа JS/Wasm', { placeholder: 'title' });
const sumS = sizes('sum');
const pow = (x) => '10' + '⁰¹²³⁴⁵⁶⁷⁸⁹'[Math.log10(x)];
s.addChart(pres.charts.BAR, [
  { name: 'з копіюванням', labels: sumS.map(pow), values: sumS.map((x) => r2(get(main, 'sum', x, 'js') / get(main, 'sum', x, 'wasm'))) },
  { name: 'дані вже в пам’яті Wasm', labels: sumS.map(pow), values: sumS.map((x) => r2(get(main, 'sum', x, 'js') / get(main, 'sum', x, 'wasm_nocopy'))) },
], {
  x: 0.6, y: 1.35, w: 7.8, h: 5.4, barDir: 'col', barGrouping: 'clustered', chartColors: ['C0392B', '1E8C6E'], showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0.00',
  showLegend: true, legendPos: 'b', valAxisMinVal: 0, valAxisMaxVal: 1.4, valAxisMajorUnit: 0.2, title: 'Рис. 5. Сума масиву: прискорення Wasm (< 1 — повільніше)',
  ...chartBase(),
});
card(s, 8.7, 1.35, 4.0, 2.55, C.background2, 'stat-copy');
tb(s, '×0,64', { x: 8.95, y: 1.45, w: 3.5, h: 0.95, fontSize: 44, bold: true, color: C.accent4, margin: 0 });
tb(s, 'сума 10⁷ елементів з копіюванням у пам’ять модуля', { x: 8.95, y: 2.45, w: 3.5, h: 1.3, fontSize: 20, color: C.text2, margin: 0 });
card(s, 8.7, 4.2, 4.0, 2.55, C.background2, 'stat-calls');
tb(s, '7 нс / 0,6 нс', { x: 8.95, y: 4.3, w: 3.5, h: 0.95, fontSize: 36, bold: true, color: C.accent4, margin: 0, valign: 'middle' });
tb(s, 'виклик функції Wasm проти вбудованої функції JS', { x: 8.95, y: 5.3, w: 3.5, h: 1.3, fontSize: 20, color: C.text2, margin: 0 });
s.addNotes('Протилежний випадок. Якщо дані копіюються в пам’ять модуля перед кожною операцією, WebAssembly стає повільнішим – до 0,64 від швидкості JavaScript. Якщо дані вже в пам’яті модуля – технології рівні. Виклик функції WebAssembly з JavaScript коштує близько 7 наносекунд, тоді як звичайну функцію JavaScript компілятор просто вбудовує. Тому дрібні функції виносити у Wasm не можна.');

// ---------- 10. Рівні компіляції, холодний старт, компілятори ----------
s = pres.addSlide({ masterName: 'CONTENT' });
s.addText('Рівні компіляції V8 і холодний старт', { placeholder: 'title' });
const pick = { fib: 30, mandelbrot: 256, matmul: 256, sieve: 1e6, quicksort: 1e5 };
const tl2 = ['fib', 'Мандельброт', 'matmul', 'решето', 'quicksort'];
s.addChart(pres.charts.BAR, [
  { name: 'JS лише Sparkplug', labels: tl2, values: Object.entries(pick).map(([t, z]) => r2(get(base, t, z, 'js') / get(main, t, z, 'js'))) },
  { name: 'JS до Maglev', labels: tl2, values: Object.entries(pick).map(([t, z]) => r2(get(mag, t, z, 'js') / get(main, t, z, 'js'))) },
  { name: 'Wasm лише Liftoff', labels: tl2, values: Object.entries(pick).map(([t, z]) => r2(get(base, t, z, 'wasm') / get(main, t, z, 'wasm'))) },
], {
  x: 0.6, y: 1.35, w: 7.8, h: 5.4, barDir: 'col', barGrouping: 'clustered', chartColors: ['3D4466', '8E86C9', '654FF0'], showValue: true, dataLabelPosition: 'outEnd', dataLabelFormatCode: '0.0',
  showLegend: true, legendPos: 'b', valAxisMinVal: 0, valAxisMaxVal: 25, valAxisMajorUnit: 5, title: 'Рис. 6. Сповільнення без оптимізуючих компіляторів, разів',
  ...chartBase(),
});
const cr = (t, i) => { const c = cold.find((x) => x.task === t && x.impl === i).curve; return c[0] / c[c.length - 1]; };
tb(s, [
  { text: 'Базовий Wasm (Liftoff) ≈ оптимізований JS на matmul', options: { bullet: true, breakLine: true } },
  { text: `Перший виклик Wasm — до ×${ua(cr('sieve', 'wasm'), 1)} повільніший за усталений`, options: { bullet: true, breakLine: true } },
  { text: '-O3 проти -O0 — лише 4,5 %: модуль оптимізує TurboFan', options: { bullet: true, breakLine: true } },
  { text: 'Браузер підтвердив Node.js (5 задач із 7 — до 4 %)', options: { bullet: true } },
], { x: 8.7, y: 1.35, w: 4.0, h: 5.4, fontSize: 20, paraSpaceAfter: 12 });
s.addNotes('Обмеживши рівні компіляції V8, я побачила, що без оптимізуючих компіляторів JavaScript сповільнюється в 4–23 рази, а WebAssembly – лише в 2–7 разів, тобто WebAssembly передбачуваніший. Зворотний бік – холодний старт: перший виклик Wasm виконується базовим кодом. Оптимізації компілятора майже не впливають на швидкість, а результати в браузері збіглися з Node.js.');

// ---------- 11. Висновки і репозиторій ----------
s = pres.addSlide({ masterName: 'CONTENT' });
s.addText('Висновки та репозиторій', { placeholder: 'title' });
tb(s, [
  { text: 'Wasm виграє на рекурсії, цілих числах і масивах: ×1,3–3,5', options: { bullet: true, breakLine: true } },
  { text: 'На f64-арифметиці технології рівні', options: { bullet: true, breakLine: true } },
  { text: 'Копіювання даних і часті виклики через межу — програш Wasm', options: { bullet: true, breakLine: true } },
  { text: 'Мова і -O3 важать менше, ніж організація взаємодії з JS', options: { bullet: true, breakLine: true } },
  { text: 'Перспективи: Firefox і Safari, SIMD і потоки, Rust', options: { bullet: true } },
], { x: 0.6, y: 1.4, w: 7.4, h: 4.6, fontSize: 22, paraSpaceAfter: 12 });
card(s, 8.2, 1.4, 4.5, 4.6, C.background2, 'repo-card');
tb(s, [
  { text: 'Код і дані', options: { bold: true, color: C.accent1, breakLine: true } },
  { text: 'GitHub:', options: { breakLine: true } },
  { text: REPO.replace('https://github.com/', 'github.com/​'), options: { fontSize: 18, color: C.accent1, breakLine: true, hyperlink: { url: REPO } } },
  { text: 'Гілка: main', options: { breakLine: true } },
  { text: 'Запуск: npm install, npm run build, npm run bench' },
], { x: 8.45, y: 1.55, w: 4.0, h: 4.3, fontSize: 20, paraSpaceAfter: 8 });
tb(s, 'Дякую за увагу!', { x: 0.6, y: 6.2, w: 7.6, h: 0.6, fontSize: 24, bold: true, color: C.accent1 });
s.addNotes('Підсумую. WebAssembly варто використовувати для цілісних обчислювальних фрагментів – там виграш від 1,3 до 3,5 раза. Просту арифметику і дрібні функції переносити не варто, а дані треба тримати в пам’яті модуля. Мова і рівень оптимізації важать менше, ніж правильна організація взаємодії. Подальші кроки – інші рушії, SIMD і потоки. Весь код і дані відкриті в репозиторії. Дякую за увагу, готова відповісти на запитання.');

(async () => {
  const out = path.join(ROOT, 'Презентація_JS_vs_WebAssembly.pptx');
  await pres.writeFile({ fileName: out });
  await applyTheme(out, THEME);
  console.log('Збережено', out);
})();
