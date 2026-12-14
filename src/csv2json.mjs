// Перетворює CSV, завантажений з браузерної сторінки, у JSON того ж формату,
// що й результати Node (для src/charts.mjs).
// Запуск: node src/csv2json.mjs results/browser-chromium.csv
import { readFile, writeFile } from 'node:fs/promises';

const file = process.argv[2];
const [head, ...lines] = (await readFile(file, 'utf8')).trim().split(/\r?\n/);
const cols = head.split(',');
const rows = lines.map((l) => {
  const v = l.split(',');
  const o = Object.fromEntries(cols.map((c, i) => [c, v[i]]));
  for (const k of ['size', 'median_ms', 'mean_ms', 'min_ms', 'sd_ms', 'cv', 'samples', 'reps', 'cold_ms']) o[k] = Number(o[k]);
  o.ok = o.ok === 'true';
  return o;
});
const out = file.replace(/\.csv$/, '.json');
await writeFile(out, JSON.stringify({ meta: { source: file }, rows }, null, 1));
console.log(out, rows.length, 'рядків');
