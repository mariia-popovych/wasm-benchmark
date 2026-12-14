Робочий щоденник (без структури, дописувати в кінець)
=====================================================

14.12
- машина: i7-1165G7, 8 потоків, 15.8 ГБ, Windows 11, node v26.13.0 (V8 14.6)
- pip install matplotlib -> SSL CERTIFICATE_VERIFY_FAILED. не став розбиратись, все роблю на node,
  графіки малюю SVG вручну + @resvg/resvg-js в png
- emscripten / rust не стоять. взяв AssemblyScript (npm i -D assemblyscript@0.27) - ставиться однією
  командою, для відтворення простіше ніж emsdk
- asc ... --runtime stub : без GC, пам'ять керую з JS сам. дані кладу з офсету 65536 (перша сторінка під статику)
- ВАЖЛИВО: після memory.grow() старий ArrayBuffer від'єднується (detached), Float64Array на нього
  стає довжини 0. тому view створюю щоразу після ensure()
- memory.fill в AS працює (bulk-memory включено за замовчуванням в 0.27)
- в -O0 збірці є імпорт env.abort -> треба передати в imports, інакше LinkError
- перевірка: результати JS і Wasm збігаються до біта (той самий порядок операцій з f64)

- перший швидкий прогін (npm run bench:quick):
  fib Wasm ~3x швидше JS (!) - не очікував так багато
  mandelbrot майже однаково
  matmul Wasm ~2x
  sum з копіюванням - Wasm ПОВІЛЬНІШЕ JS, без копії приблизно однаково
  виклики add() через межу JS->Wasm ~10x повільніше ніж JS->JS (JS add просто інлайниться)
  -O0 vs -O3 майже не відрізняються!! схоже, TurboFan сам все оптимізує, binaryen мало що додає
  для таких простих циклів. перевірити розмір .wasm: 1025 vs 1213 байт

- cold start (кожен вимір у новому процесі, 7 процесів, медіана):
  Wasm перший виклик у 3-5 разів повільніший за усталений (Liftoff -> TurboFan, dynamic tiering)
  JS 1.5-2.3x
- прапорці V8: node --v8-options | grep liftoff
  --liftoff-only  -> тільки базовий компілятор wasm
  --max-opt=1 -> JS тільки Sparkplug, --max-opt=2 -> до Maglev
- ідея: порівняти з браузером (Chromium з вбудованої панелі), сторінка web/index.html через node src/serve.mjs
  file:// не підходить: fetch wasm не працює

посилання, які читав:
- https://webassembly.github.io/spec/core/  (специфікація)
- https://v8.dev/blog/liftoff  (базовий компілятор wasm)
- https://v8.dev/blog/wasm-dynamic-tiering
- https://v8.dev/blog/maglev
- https://v8.dev/blog/sparkplug
- https://www.assemblyscript.org/compiler.html (опції asc)
- Haas et al. 2017 PLDI "Bringing the web up to speed with WebAssembly"
- Jangda et al. 2019 USENIX ATC "Not So Fast" - wasm у них 45-55% повільніше нативного

14.12 (продовження)
- знайшов, що на машині є clang 23.1.7 (C:\Program Files\LLVM\bin). пілот (kernels.c, bench.mjs, results_1..3.csv)
  зібраний так: clang --target=wasm32 -O3 -nostdlib -Wl,--no-entry -Wl,--export-all -o kernels.wasm kernels.c
- у пілоті проблеми: розкид matmul 512 JS 1050..2450 мс між прогонами, JS-версія створює масиви всередині заміру,
  порядок циклів i-j-k (погано для кешу). тому в основному експерименті i-k-j і калібрування повторів
- додав C-варіант основних ядер (c/kernels_ptr.c). ПАСТКА: clang під "npm run" знаходить wasm-opt з node_modules/.bin
  і падає (0xC1) -> прапорець --no-wasm-opt
- ПАСТКА 2: у модулі з clang дані не можна писати з адреси 65536 - там стек. брати exports.__heap_base
- основний прогін: 155 вимірів, 0 розбіжностей, медіанний CV 5.4%
- аномалія: sieve 1e7 AS-O3 0.92x. повторив двічі (results/log... sieve-check) -> 1.14x і 1.22x. шум
- браузер (вбудований Chromium 156): crossOriginIsolated=false -> performance.now крок 0.1 мс. 155/155 ок.
  matmul 512 AS-O3 у браузері 254 мс проти 125 (O0) і 98 (C) - не зрозумів чому, у Node такого немає. TODO перевірити
- результати з браузера зберігаються кнопкою "Зберегти в results/" (POST /save у src/serve.mjs)
- python/LibreOffice нема, docx і pptx роблю з node (docx, pptxgenjs). зміст і к-сть сторінок оновлюю через Word COM:
  powershell -ExecutionPolicy Bypass -File report\update-word.ps1 Курсова_JS_vs_WebAssembly.docx
- Word 2007 падає на ExportAsFixedFormat (PDF) - не використовувати
