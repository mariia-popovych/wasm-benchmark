// Запуск набору тестів у Node.js.
// Приклад: node src/run-node.mjs --label node-default
//          node --no-opt --no-maglev src/run-node.mjs --label node-no-opt --only fib,matmul
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import os from 'node:os';
import * as js from './kernels.js';
import { makeTasks, runAll, toCSV } from './bench.js';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, arr) => {
    if (a.startsWith('--')) acc.push([a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]);
    return acc;
  }, []),
);
const label = args.label || 'node-default';
const root = new URL('..', import.meta.url);

async function loadWasm(file) {
  const bytes = await readFile(new URL(`build/${file}`, root));
  const t0 = performance.now();
  const module = await WebAssembly.compile(bytes);
  const t1 = performance.now();
  const instance = await WebAssembly.instantiate(module, { env: { abort() { throw new Error('abort'); } } });
  const t2 = performance.now();
  return { ex: instance.exports, size: bytes.length, compileMs: t1 - t0, instantiateMs: t2 - t1 };
}

const o3 = await loadWasm('optimized.wasm');
const o0 = await loadWasm('debug.wasm');
const cc = await loadWasm('c_kernels.wasm');
const wasm = { wasm: o3.ex };
if (!args['no-o0']) wasm.wasm_O0 = o0.ex;
if (!args['no-c']) wasm.wasm_C = cc.ex;

const meta = {
  label,
  date: new Date().toISOString(),
  node: process.version,
  v8: process.versions.v8,
  platform: `${os.type()} ${os.release()} ${os.arch()}`,
  cpu: os.cpus()[0].model,
  cores: os.cpus().length,
  ramGB: +(os.totalmem() / 2 ** 30).toFixed(1),
  execArgv: process.execArgv,
  wasm: {
    optimized: { bytes: o3.size, compileMs: o3.compileMs, instantiateMs: o3.instantiateMs },
    debug: { bytes: o0.size, compileMs: o0.compileMs, instantiateMs: o0.instantiateMs },
    c_clang: { bytes: cc.size, compileMs: cc.compileMs, instantiateMs: cc.instantiateMs },
  },
};
console.log(JSON.stringify(meta, null, 2));

const tasks = makeTasks(js, wasm);
const rows = runAll(tasks, () => performance.now(), console.log, {
  only: typeof args.only === 'string' ? args.only.split(',') : null,
  samples: args.quick ? 5 : 15,
  budgetMs: args.quick ? 500 : 2500,
});

await mkdir(new URL('results/', root), { recursive: true });
await writeFile(new URL(`results/${label}.csv`, root), toCSV(rows));
await writeFile(new URL(`results/${label}.json`, root), JSON.stringify({ meta, rows }, null, 1));
const bad = rows.filter((r) => !r.ok);
console.log(`\nГотово: ${rows.length} вимірювань, розбіжностей результатів: ${bad.length}`);
if (bad.length) process.exitCode = 1;
