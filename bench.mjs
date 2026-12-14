// bench.mjs - запуск: node bench.mjs
import fs from 'node:fs';
import { fib, matmul, sieve } from './kernels.js';

const bytes = fs.readFileSync(new URL('./kernels.wasm', import.meta.url));
const { instance } = await WebAssembly.instantiate(bytes, {});
const wasm = instance.exports;

const WARMUP = 2;   // прогрівальні запуски (JIT-оптимізація V8)
const RUNS = 7;     // кількість вимірювань

const tasks = [
  { name: 'fib',    sizes: [30, 35, 40],            js: fib,    wasm: wasm.fib },
  { name: 'matmul', sizes: [64, 128, 256, 512],    js: matmul, wasm: wasm.matmul },
  { name: 'sieve',  sizes: [1e5, 1e6, 1e7],        js: sieve,  wasm: wasm.sieve },
];

function measure(fn, arg) {
  for (let i = 0; i < WARMUP; i++) fn(arg);
  const times = [];
  let result;
  for (let i = 0; i < RUNS; i++) {
    const t0 = performance.now();
    result = fn(arg);
    times.push(performance.now() - t0);
  }
  times.sort((a, b) => a - b);
  const median = times[Math.floor(times.length / 2)];
  const mean = times.reduce((a, b) => a + b, 0) / times.length;
  const sd = Math.sqrt(times.reduce((a, b) => a + (b - mean) ** 2, 0) / times.length);
  return { median, mean, sd, result };
}

const rows = ['task,size,js_median_ms,js_sd_ms,wasm_median_ms,wasm_sd_ms,speedup_js_over_wasm,results_match'];
for (const t of tasks) {
  for (const n of t.sizes) {
    const j = measure(t.js, n);
    const w = measure(t.wasm, n);
    const match = j.result === w.result;
    const row = [t.name, n, j.median.toFixed(3), j.sd.toFixed(3),
                 w.median.toFixed(3), w.sd.toFixed(3),
                 (j.median / w.median).toFixed(3), match].join(',');
    rows.push(row);
    console.log(row);
  }
}
fs.writeFileSync('results.csv', rows.join('\n') + '\n');
console.log('\nЗбережено у results.csv, Node', process.version);
