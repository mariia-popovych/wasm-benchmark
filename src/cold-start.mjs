// Експеримент "холодний старт": як змінюється час перших викликів функції,
// поки рушій V8 прогріває (компілює і переоптимізовує) код.
// Кожен вимір робиться в НОВОМУ процесі Node, щоб JIT-кеш був порожній.
//
// Запуск: node src/cold-start.mjs            (координатор)
// Внутрішньо викликає себе: node src/cold-start.mjs --worker <task> <impl>
import { spawnSync } from 'node:child_process';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import * as js from './kernels.js';
import { makeTasks } from './bench.js';

const CALLS = 30;      // скільки викликів поспіль міряємо в одному процесі
const PROCESSES = 7;   // скільки незалежних процесів на кожен варіант
const SIZE = { fib: 25, mandelbrot: 128, matmul: 128, sieve: 1e6, quicksort: 1e5 };
const root = new URL('..', import.meta.url);

if (process.argv[2] === '--worker') {
  const [task, impl] = process.argv.slice(3);
  const tStart = performance.now();
  const bytes = await readFile(new URL('build/optimized.wasm', root));
  const tc0 = performance.now();
  const { instance } = await WebAssembly.instantiate(bytes, { env: { abort() {} } });
  const tc1 = performance.now();
  const t = makeTasks(js, { wasm: instance.exports }).find((x) => x.id === task);
  const data = t.prepare(SIZE[task]);
  const fn = t.impl[impl];
  const times = [];
  for (let i = 0; i < CALLS; i++) {
    const t0 = performance.now();
    fn(SIZE[task], data);
    times.push(performance.now() - t0);
  }
  process.stdout.write(JSON.stringify({ times, wasmInstantiateMs: tc1 - tc0, setupMs: tc0 - tStart }));
} else {
  const self = fileURLToPath(import.meta.url);
  const out = [];
  for (const task of Object.keys(SIZE)) {
    for (const impl of ['js', 'wasm']) {
      const runs = [];
      for (let p = 0; p < PROCESSES; p++) {
        const r = spawnSync(process.execPath, [self, '--worker', task, impl], { encoding: 'utf8' });
        if (r.status !== 0) throw new Error(r.stderr);
        runs.push(JSON.parse(r.stdout));
      }
      // медіана по процесах для кожного номера виклику
      const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return s[s.length >> 1]; };
      const curve = Array.from({ length: CALLS }, (_, i) => median(runs.map((r) => r.times[i])));
      const inst = median(runs.map((r) => r.wasmInstantiateMs));
      out.push({ task, size: SIZE[task], impl, curve, wasmInstantiateMs: inst });
      console.log(`${task.padEnd(10)} ${impl.padEnd(5)} 1-й: ${curve[0].toFixed(3)} мс, 2-й: ${curve[1].toFixed(3)} мс, ` +
                  `30-й: ${curve[CALLS - 1].toFixed(3)} мс, 1-й/30-й = ${(curve[0] / curve[CALLS - 1]).toFixed(2)}`);
    }
  }
  await mkdir(new URL('results/', root), { recursive: true });
  await writeFile(new URL('results/cold-start.json', root), JSON.stringify(out, null, 1));
}
