// Ті самі обчислювальні ядра на JavaScript.
// Алгоритми навмисно повторюють версію AssemblyScript рядок у рядок,
// щоб порівнювались середовища виконання, а не різні алгоритми.

export function fib(n) {
  return n < 2 ? n : fib(n - 1) + fib(n - 2);
}

export function mandelbrot(w, h, maxIter) {
  let total = 0;
  for (let y = 0; y < h; y++) {
    const ci = (y / h) * 2.0 - 1.0;
    for (let x = 0; x < w; x++) {
      const cr = (x / w) * 3.5 - 2.5;
      let zr = 0.0, zi = 0.0;
      let it = 0;
      while (it < maxIter && zr * zr + zi * zi <= 4.0) {
        const t = zr * zr - zi * zi + cr;
        zi = 2.0 * zr * zi + ci;
        zr = t;
        it++;
      }
      total += it;
    }
  }
  return total;
}

// a, b, c - Float64Array довжиною n*n
export function matmul(a, b, c, n) {
  for (let i = 0; i < n; i++) {
    const ci = i * n;
    for (let j = 0; j < n; j++) c[ci + j] = 0.0;
    for (let k = 0; k < n; k++) {
      const aik = a[ci + k];
      const bk = k * n;
      for (let j = 0; j < n; j++) c[ci + j] += aik * b[bk + j];
    }
  }
}

// flags - Uint8Array довжиною не менше n + 1
export function sieve(flags, n) {
  flags.fill(1, 0, n + 1);
  flags[0] = 0;
  if (n >= 1) flags[1] = 0;
  for (let i = 2; i * i <= n; i++) {
    if (flags[i]) {
      for (let j = i * i; j <= n; j += i) flags[j] = 0;
    }
  }
  let count = 0;
  for (let i = 0; i <= n; i++) count += flags[i];
  return count;
}

// arr - Int32Array
export function quicksort(arr, lo, hi) {
  while (lo < hi) {
    const pivot = arr[lo + ((hi - lo) >> 1)];
    let i = lo, j = hi;
    while (i <= j) {
      while (arr[i] < pivot) i++;
      while (arr[j] > pivot) j--;
      if (i <= j) {
        const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
        i++; j--;
      }
    }
    if (j - lo < hi - i) { quicksort(arr, lo, j); lo = i; }
    else { quicksort(arr, i, hi); hi = j; }
  }
}

export function sumF64(arr, n) {
  let s = 0.0;
  for (let i = 0; i < n; i++) s += arr[i];
  return s;
}

export function add(a, b) {
  return (a + b) | 0;
}
