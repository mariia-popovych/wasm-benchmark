# 📘 JS vs WebAssembly: порівняння продуктивності

> Набір тестів, що вимірює, як співвідношення швидкодії JavaScript і WebAssembly залежить від типу і розміру обчислювальної задачі (Node.js і браузер, рушій V8).

---

## 👤 Автор

- **ПІБ**: Попович М.-Д.А.
- **Група**: ФеІ-25
- **Спеціальність**: F3 Комп'ютерні науки
- **Керівник**: Гера О.Б., доцент
- **Дата виконання**: [дд.мм.2026]

---

## 📌 Загальна інформація

- **Тип проєкту**: дослідницький набір тестів продуктивності (бенчмарк) з консольним і вебінтерфейсом
- **Мови програмування**: JavaScript (Node.js, ES-модулі), AssemblyScript, C
- **Інструменти / бібліотеки**: Node.js 26 (V8 14.6), AssemblyScript 0.27 (Binaryen), LLVM/clang 23 (ціль wasm32), @resvg/resvg-js (графіки), docx і pptxgenjs (звіт і презентація)
- **Репозиторій**: https://github.com/mariia-popovych/wasm-benchmark (гілка `main`)

---

## 🧠 Опис функціоналу

- 🧮 Сім обчислювальних задач (fib, множина Мандельброта, множення матриць, решето Ератосфена, швидке сортування, сума масиву, виклики через межу JS/Wasm), кожна у п'яти розмірах
- 🔁 Еквівалентні реалізації кожної задачі на JavaScript, AssemblyScript (-O3 і -O0) і C (clang -O3)
- ⏱️ Методика вимірювань: холодний запуск, прогрів, калібрування кількості повторів, до 15 вибірок, медіана і коефіцієнт варіації
- ✅ Автоматична перевірка, що всі реалізації дають однаковий результат (стовпець `ok`, код завершення 1 при розбіжності)
- 🧊 Експеримент «холодний старт» у нових процесах Node.js і запуски з обмеженням рівнів компіляції V8
- 🌐 Браузерна версія тестів із збереженням результатів у папку проєкту
- 📊 Автоматична побудова графіків, звіту (Word) і презентації (PowerPoint) з результатів

---

## 🧱 Опис основних файлів

| Файл | Призначення |
|---|---|
| `assembly/index.ts` | Обчислювальні ядра на AssemblyScript (компілюються у WebAssembly) |
| `c/kernels_ptr.c` | Ті самі ядра на C (clang, ціль wasm32) |
| `src/kernels.js` | Ті самі ядра на JavaScript (еталонна реалізація) |
| `src/bench.js` | Опис задач, методика вимірювання, статистика; спільний для Node.js і браузера |
| `src/run-node.mjs` | Запуск вимірювань у Node.js, збереження `results/<мітка>.csv/.json` |
| `src/cold-start.mjs` | Експеримент «холодний старт» (кожен вимір у новому процесі) |
| `src/serve.mjs` | Локальний HTTP-сервер для браузерної версії, `POST /save` |
| `web/index.html` | Браузерна версія тестів |
| `src/charts.mjs` | Побудова графіків `figures/*.png` з результатів |
| `src/schemes.mjs` | Побудова схем архітектури для звіту |
| `src/csv2json.mjs` | Перетворення CSV з браузера в JSON |
| `report/` | Тексти розділів і сценарії збирання звіту та презентації |
| `results/` | Сирі результати вимірювань (CSV, JSON) |
| `NOTES.md` | Робочий щоденник розробки |
| `kernels.c`, `kernels.js`, `bench.mjs`, `results_1..3.csv` | Пілотний експеримент |

---

## ▶️ Як запустити проєкт "з нуля"

### 1. Встановлення інструментів

- Node.js 22 або новіший (перевірено на v26.13.0) + npm: https://nodejs.org. Перевірка: `node -v`, `npm -v`
- (Необов'язково) LLVM/clang 23 для збирання C-варіанта: https://github.com/llvm/llvm-project/releases. Без нього використовується готовий `build/c_kernels.wasm`

### 2. Клонування репозиторію

```bash
git clone https://github.com/mariia-popovych/wasm-benchmark.git
cd wasm-benchmark
```

Або розпакувати архів з кодом і відкрити термінал у папці проєкту.

### 3. Встановлення залежностей

```bash
npm install
```

### 4. Збирання модулів WebAssembly

```bash
npm run build
```

Створює в `build/`: `optimized.wasm` (AssemblyScript -O3), `debug.wasm` (-O0), `c_kernels.wasm` (C) і текстові `.wat`. Якщо clang не встановлено, замість `npm run build` виконати `npm run build:release` і `npm run build:debug`.

### 5. Запуск

```bash
npm run bench:quick     # швидка перевірка, ~1–2 хв
npm run bench           # основний прогін, ~8 хв -> results/node-default.*
npm run cold            # холодний старт -> results/cold-start.json
npm run charts          # графіки -> figures/*.png
```

Запуски з обмеженням рівнів компіляції V8:

```bash
node --max-opt=1 --liftoff-only src/run-node.mjs --label node-baseline-tiers --no-o0 --no-c --only fib,mandelbrot,matmul,sieve,quicksort
node --max-opt=2 src/run-node.mjs --label node-maglev-max --no-o0 --no-c --only fib,mandelbrot,matmul,sieve,quicksort
```

Перед вимірюваннями: підключити ноутбук до живлення, увімкнути режим максимальної продуктивності, закрити інші програми.

---

## 🔌 Інтерфейс командного рядка і модулів

### Параметри `src/run-node.mjs`

| Параметр | Значення |
|---|---|
| `--label <ім'я>` | мітка прогону, ім'я файлів у `results/` (типово `node-default`) |
| `--only fib,matmul` | виконати лише вказані задачі |
| `--quick` | швидкий режим: 5 вибірок, бюджет 0,5 с на вимірювання |
| `--no-o0`, `--no-c` | не вимірювати модуль -O0 / модуль на C |

### Програмний інтерфейс `src/bench.js`

```js
import * as js from './kernels.js';
import { makeTasks, runAll, toCSV } from './bench.js';
const tasks = makeTasks(js, { wasm: exportsO3, wasm_C: exportsC });
const rows = runAll(tasks, () => performance.now(), console.log, { only: ['fib'], samples: 15 });
```

`measure(fn, now, { warmup, minSampleMs, samples, budgetMs })` повертає `{ result, coldMs, reps, median, mean, sd, cv, min, max, n }`.

### HTTP-інтерфейс `src/serve.mjs`

**GET /web/** – браузерна версія тестів.

**POST /save?name=browser-chromium.csv** – тіло запиту (CSV) зберігається у `results/browser-chromium.csv`. Ім'я файлу має відповідати шаблону `[\w.-]+\.csv`.

### Формат результатів

Рядок CSV: `task,size,impl,median_ms,mean_ms,min_ms,sd_ms,cv,samples,reps,cold_ms,check,ok`

---

## 🖱️ Інструкція для користувача

1. **Консоль**: виконати `npm run bench:quick`. Для кожної комбінації «задача – розмір – реалізація» виводиться медіана, CV, кількість повторів і `OK` / `MISMATCH`. Останній рядок: `Готово: N вимірювань, розбіжностей результатів: 0`.
2. **Браузер**:
   - запустити сервер `npm run serve` і відкрити http://localhost:8080/web/
   - `Швидкий режим` – менше вибірок (для перевірки)
   - `Запустити` – виконати всі тести; не перемикати вкладку до завершення
   - `Завантажити CSV` – зберегти результати файлом через браузер
   - `Зберегти в results/` – записати `results/browser-<назва>.csv` у папку проєкту, далі `node src/csv2json.mjs results/browser-chromium.csv`
3. **Графіки і документи**: `npm run charts`, `npm run report`, `npm run slides`.

---

## 📷 Приклади / скриншоти

- `screenshots/console_bench_quick.png` – вивід швидкого прогону в терміналі
- `screenshots/browser_runner.png` – браузерна версія після завершення прогону
- `figures/*.png` – графіки результатів (час виконання, прискорення, холодний старт, рівні компіляції)

![Консоль](screenshots/console_bench_quick.png)
![Браузер](screenshots/browser_runner.png)

---

## 🧪 Проблеми і рішення

| Проблема | Рішення |
|---|---|
| `LinkError` під час завантаження `debug.wasm` | Модуль -O0 імпортує `env.abort` – передати `{ env: { abort() {} } }` |
| Після `memory.grow()` масиви над пам'яттю Wasm мають довжину 0 | Старий `ArrayBuffer` від'єднується – створювати `Float64Array` заново після `ensure()` |
| `npm run build:c` падає з помилкою 0xC1 | clang підхоплює `wasm-opt` з `node_modules/.bin` – прапорець `--no-wasm-opt` (вже в `package.json`) |
| Хибні результати C-модуля | Дані писались поверх стеку модуля – починати з `exports.__heap_base` |
| Сторінка в браузері не завантажує `.wasm` | Відкривати через `npm run serve`, а не як файл (`file://`) |
| Великий розкид вимірювань | Живлення від мережі, закрити інші програми, повторити прогін; дивитись стовпець `cv` |
| `pip install` – SSL CERTIFICATE_VERIFY_FAILED | Python не потрібен: графіки будуються на Node.js (`npm run charts`) |

---

## 🧾 Використані джерела / література

- WebAssembly Core Specification – https://webassembly.github.io/spec/core/
- Haas A. et al. Bringing the web up to speed with WebAssembly. PLDI 2017
- Jangda A. et al. Not so fast: analyzing the performance of WebAssembly vs. native code. USENIX ATC 2019
- Блог V8: Liftoff, Sparkplug, Maglev, WebAssembly Dynamic Tiering – https://v8.dev/blog
- Документація AssemblyScript – https://www.assemblyscript.org
- Документація Node.js (perf_hooks) – https://nodejs.org/api/perf_hooks.html
- MDN Web Docs: WebAssembly – https://developer.mozilla.org/en-US/docs/WebAssembly
- Повний список джерел – у розділі 9 курсової роботи
