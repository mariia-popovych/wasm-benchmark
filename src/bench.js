// Спільне ядро вимірювань. Працює однаково в Node.js і в браузері:
// середовище передає сюди функцію часу now(), JS-ядра і екземпляри Wasm.

// ---------- Детермінований генератор псевдовипадкових чисел ----------
export function lcg(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s;
  };
}

// ---------- Робота з лінійною пам'яттю Wasm ----------
// AssemblyScript (--runtime stub): перші 64 КіБ залишаємо під статичні дані.
// clang: модуль сам повідомляє початок вільної пам'яті через __heap_base
// (нижче лежать його статичні дані і стек).
function memory(ex) {
  const BASE = ex.__heap_base ? Math.ceil(ex.__heap_base.value / 64) * 64 : 65536;
  return {
    ensure(bytes) {
      const need = BASE + bytes;
      const cur = ex.memory.buffer.byteLength;
      if (need > cur) ex.memory.grow(Math.ceil((need - cur) / 65536));
    },
    ptr(off) { return BASE + off; },
    // Представлення (view) треба створювати заново після grow():
    // старий ArrayBuffer при зростанні пам'яті від'єднується.
    f64(off, n) { return new Float64Array(ex.memory.buffer, BASE + off, n); },
    i32(off, n) { return new Int32Array(ex.memory.buffer, BASE + off, n); },
  };
}

// ---------- Опис задач ----------
// Кожна задача: набір розмірів, prepare(size) -> вхідні дані,
// і реалізації impl[name](size, data) -> контрольна сума результату.
export function makeTasks(js, wasmByName) {
  const tasks = [];
  const wasmImpls = (factory) => {
    const out = {};
    for (const [name, ex] of Object.entries(wasmByName)) out[name] = factory(ex, memory(ex));
    return out;
  };

  tasks.push({
    id: 'fib', title: 'Рекурсивне число Фібоначчі', param: 'n',
    sizes: [15, 20, 25, 30, 32],
    prepare: (n) => ({ n }),
    impl: {
      js: (n) => js.fib(n),
      ...wasmImpls((ex) => (n) => ex.fib(n)),
    },
  });

  tasks.push({
    id: 'mandelbrot', title: 'Множина Мандельброта (f64)', param: 'W=H',
    sizes: [64, 128, 256, 512, 1024],
    prepare: (n) => ({ n }),
    impl: {
      js: (n) => js.mandelbrot(n, n, 256),
      ...wasmImpls((ex) => (n) => ex.mandelbrot(n, n, 256)),
    },
  });

  tasks.push({
    id: 'matmul', title: 'Множення матриць f64', param: 'N',
    sizes: [32, 64, 128, 256, 512],
    prepare: (n) => {
      const r = lcg(42);
      const a = new Float64Array(n * n), b = new Float64Array(n * n);
      for (let i = 0; i < n * n; i++) { a[i] = r() / 4294967296; b[i] = r() / 4294967296; }
      return { a, b, c: new Float64Array(n * n), prepared: new Map() };
    },
    impl: {
      js: (n, d) => { js.matmul(d.a, d.b, d.c, n); return checksum(d.c); },
      ...wasmImpls((ex, m) => (n, d) => {
        const bytes = n * n * 8;
        if (!d.prepared.has(ex)) { // вхідні дані копіюються один раз (як у реальному застосуванні)
          m.ensure(bytes * 3);
          m.f64(0, n * n).set(d.a);
          m.f64(bytes, n * n).set(d.b);
          d.prepared.set(ex, true);
        }
        ex.matmul(m.ptr(0), m.ptr(bytes), m.ptr(bytes * 2), n);
        return checksum(m.f64(bytes * 2, n * n));
      }),
    },
  });

  tasks.push({
    id: 'sieve', title: 'Решето Ератосфена', param: 'n',
    sizes: [1e3, 1e4, 1e5, 1e6, 1e7],
    prepare: (n) => ({ flags: new Uint8Array(n + 1) }),
    impl: {
      js: (n, d) => js.sieve(d.flags, n),
      ...wasmImpls((ex, m) => (n) => { m.ensure(n + 8); return ex.sieve(m.ptr(0), n); }),
    },
  });

  tasks.push({
    id: 'quicksort', title: 'Швидке сортування Int32', param: 'n',
    sizes: [1e2, 1e3, 1e4, 1e5, 1e6],
    prepare: (n) => {
      const r = lcg(7);
      const src = new Int32Array(n);
      for (let i = 0; i < n; i++) src[i] = r() | 0;
      return { src, work: new Int32Array(n) };
    },
    impl: {
      // у кожному запуску масив відновлюється з копії: однаково для JS і Wasm
      js: (n, d) => { d.work.set(d.src); js.quicksort(d.work, 0, n - 1); return sortedChecksum(d.work); },
      ...wasmImpls((ex, m) => (n, d) => {
        m.ensure(n * 4);
        const v = m.i32(0, n);
        v.set(d.src);
        ex.quicksort(m.ptr(0), 0, n - 1);
        return sortedChecksum(m.i32(0, n));
      }),
    },
  });

  tasks.push({
    id: 'sum', title: 'Сума масиву f64 (з передачею даних)', param: 'n',
    sizes: [1e3, 1e4, 1e5, 1e6, 1e7],
    prepare: (n) => {
      const r = lcg(1);
      const a = new Float64Array(n);
      for (let i = 0; i < n; i++) a[i] = r() / 4294967296;
      return { a, copied: new Map() };
    },
    impl: {
      js: (n, d) => js.sumF64(d.a, n),
      // Wasm: щоразу копіюємо масив у лінійну пам'ять, потім рахуємо
      ...wasmImpls((ex, m) => (n, d) => { m.ensure(n * 8); m.f64(0, n).set(d.a); return ex.sumF64(m.ptr(0), n); }),
      // Окремо: лише обчислення, дані вже лежать у пам'яті Wasm
      ...Object.fromEntries(Object.entries(wasmByName).map(([name, ex]) => {
        const m = memory(ex);
        return [name + '_nocopy', (n, d) => {
          if (d.copied.get(ex) !== n) { m.ensure(n * 8); m.f64(0, n).set(d.a); d.copied.set(ex, n); }
          return ex.sumF64(m.ptr(0), n);
        }];
      })),
    },
  });

  tasks.push({
    id: 'calls', title: 'Виклики JS→функція (межа JS/Wasm)', param: 'кількість викликів',
    sizes: [1e3, 1e4, 1e5, 1e6, 1e7],
    prepare: (n) => ({ n }),
    impl: {
      js: (n) => { const f = js.add; let s = 0; for (let i = 0; i < n; i++) s = f(s, i); return s; },
      ...wasmImpls((ex) => (n) => { const f = ex.add; let s = 0; for (let i = 0; i < n; i++) s = f(s, i); return s; }),
    },
  });

  return tasks;
}

function checksum(arr) {
  let s = 0;
  for (let i = 0; i < arr.length; i += 7) s += arr[i];
  return Math.round(s * 1e6) / 1e6;
}

function sortedChecksum(arr) {
  for (let i = 1; i < arr.length; i++) if (arr[i - 1] > arr[i]) return 'NOT SORTED';
  return arr[0] + arr[arr.length >> 1] + arr[arr.length - 1];
}

// ---------- Статистика ----------
export function stats(xs) {
  const s = [...xs].sort((a, b) => a - b);
  const n = s.length;
  const mean = s.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(s.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, n - 1));
  const median = n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2;
  return { n, min: s[0], max: s[n - 1], mean, median, sd, cv: sd / mean };
}

// ---------- Вимірювання одного варіанта ----------
// 1) холодний запуск; 2) прогрів; 3) калібрування кількості повторів,
// щоб одна вибірка тривала >= minSampleMs; 4) серія вибірок.
export function measure(fn, now, opts = {}) {
  const { warmup = 5, minSampleMs = 10, samples = 15, budgetMs = 2500 } = opts;
  let t0 = now();
  const result = fn();
  const coldMs = now() - t0;

  for (let i = 0; i < warmup; i++) fn();

  let reps = 1;
  for (;;) {
    t0 = now();
    for (let i = 0; i < reps; i++) fn();
    const dt = now() - t0;
    if (dt >= minSampleMs || reps >= 1 << 20) break;
    reps *= dt < minSampleMs / 8 ? 8 : 2;
  }

  const times = [];
  const start = now();
  for (let k = 0; k < samples; k++) {
    t0 = now();
    for (let i = 0; i < reps; i++) fn();
    times.push((now() - t0) / reps);
    if (k >= 4 && now() - start > budgetMs) break; // великі розміри: щонайменше 5 вибірок
  }
  return { result, coldMs, reps, ...stats(times) };
}

// ---------- Прогін усього набору ----------
export function runAll(tasks, now, log, opts = {}) {
  const rows = [];
  const only = opts.only ? new Set(opts.only) : null;
  for (const task of tasks) {
    if (only && !only.has(task.id)) continue;
    for (const size of task.sizes) {
      const data = task.prepare(size);
      let reference;
      for (const [implName, impl] of Object.entries(task.impl)) {
        const r = measure(() => impl(size, data), now, opts);
        if (reference === undefined) reference = r.result;
        const ok = String(r.result) === String(reference);
        rows.push({
          task: task.id, size, impl: implName,
          median_ms: r.median, mean_ms: r.mean, min_ms: r.min, sd_ms: r.sd, cv: r.cv,
          samples: r.n, reps: r.reps, cold_ms: r.coldMs, check: r.result, ok,
        });
        log(`${task.id.padEnd(10)} ${String(size).padStart(9)} ${implName.padEnd(16)} ` +
            `median=${r.median.toFixed(4).padStart(10)} ms  cv=${(r.cv * 100).toFixed(1).padStart(5)}%  ` +
            `reps=${String(r.reps).padStart(6)}  ${ok ? 'OK' : 'MISMATCH ' + r.result + ' vs ' + reference}`);
      }
    }
  }
  return rows;
}

export function toCSV(rows) {
  const cols = Object.keys(rows[0]);
  return [cols.join(','), ...rows.map((r) => cols.map((c) => r[c]).join(','))].join('\n');
}
