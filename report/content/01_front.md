#! АНОТАЦІЯ

Курсова робота присвячена експериментальному порівнянню продуктивності JavaScript і WebAssembly під час виконання обчислювальних задач у рушії V8. Мета роботи полягала у з'ясуванні, як співвідношення швидкодії двох технологій залежить від розміру і типу задачі, а не лише в отриманні загальної оцінки «що швидше».

Для дослідження розроблено відкритий набір тестів із семи задач різного характеру: рекурсивні виклики, обчислення з плаваючою комою, множення матриць, робота з байтовим масивом, сортування, передача масиву даних і багаторазові виклики через межу JS/Wasm. Кожен алгоритм реалізовано мовами JavaScript, AssemblyScript і C; модулі WebAssembly отримано з оптимізаціями і без них. Вимірювання проводилися в Node.js 26 (V8 14.6) і в браузері на основі Chromium із прогрівом, калібруванням кількості повторів і контролем збігу результатів.

Встановлено, що WebAssembly має найбільшу перевагу на задачах із глибокою рекурсією і цілочисельною арифметикою (2,8–3,5 раза), помітну – на роботі з масивами і сортуванні (1,3–2,6 раза), а на «чистій» арифметиці з плаваючою комою обидві технології майже рівні. Натомість на задачах з копіюванням даних і на частих викликах через межу JS/Wasm JavaScript виявився швидшим. Оптимізації компілятора Binaryen майже не впливають на швидкість «гарячого» коду, тоді як холодний старт WebAssembly суттєво залежить від багаторівневої компіляції V8. Сформульовано практичні рекомендації щодо доцільності перенесення обчислень у WebAssembly.

Ключові слова: WebAssembly, JavaScript, V8, JIT-компіляція, AssemblyScript, продуктивність, бенчмаркінг.

#! ABSTRACT

This term paper presents an experimental comparison of JavaScript and WebAssembly performance for computational workloads in the V8 engine. The goal was to find out how the relative speed of the two technologies depends on the size and the kind of the task rather than to produce a single "which is faster" verdict.

An open benchmark suite of seven workloads was developed: deep recursion, floating-point arithmetic, matrix multiplication, byte-array processing, sorting, bulk data transfer, and frequent calls across the JS/Wasm boundary. Every algorithm was implemented in JavaScript, AssemblyScript and C; WebAssembly modules were built with and without optimisations. Measurements were taken in Node.js 26 (V8 14.6) and in a Chromium-based browser using warm-up, repetition calibration and result cross-checking.

WebAssembly shows the largest advantage on recursive and integer-heavy code (2.8–3.5x), a noticeable one on array-intensive code and sorting (1.3–2.6x), while pure floating-point arithmetic runs at nearly the same speed. JavaScript was faster for tasks dominated by data copying and frequent boundary crossings. Binaryen optimisations had almost no effect on steady-state speed, whereas WebAssembly cold-start time depends heavily on V8 tiered compilation. Practical recommendations on when moving computations to WebAssembly pays off are given.

Keywords: WebAssembly, JavaScript, V8, JIT compilation, AssemblyScript, performance, benchmarking.

#TOC
