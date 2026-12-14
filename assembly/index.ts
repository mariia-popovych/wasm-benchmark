// Обчислювальні ядра для WebAssembly (AssemblyScript).
// Пам'яттю керує JS: він записує вхідні дані в лінійну пам'ять модуля
// і передає сюди лише зміщення (вказівники) та розміри.

// ---------- 1. Рекурсія та виклики функцій ----------
export function fib(n: i32): i32 {
  return n < 2 ? n : fib(n - 1) + fib(n - 2);
}

// ---------- 2. Обчислення з плаваючою комою (множина Мандельброта) ----------
export function mandelbrot(w: i32, h: i32, maxIter: i32): i32 {
  let total: i32 = 0;
  const fw = <f64>w;
  const fh = <f64>h;
  for (let y = 0; y < h; y++) {
    const ci = (<f64>y / fh) * 2.0 - 1.0;
    for (let x = 0; x < w; x++) {
      const cr = (<f64>x / fw) * 3.5 - 2.5;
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

// ---------- 3. Множення матриць f64 (порядок i-k-j) ----------
export function matmul(a: usize, b: usize, c: usize, n: i32): void {
  const rowBytes = <usize>n << 3;
  for (let i = 0; i < n; i++) {
    const ci = c + <usize>i * rowBytes;
    for (let j = 0; j < n; j++) store<f64>(ci + (<usize>j << 3), 0.0);
    const ai = a + <usize>i * rowBytes;
    for (let k = 0; k < n; k++) {
      const aik = load<f64>(ai + (<usize>k << 3));
      const bk = b + <usize>k * rowBytes;
      for (let j = 0; j < n; j++) {
        const off = <usize>j << 3;
        store<f64>(ci + off, load<f64>(ci + off) + aik * load<f64>(bk + off));
      }
    }
  }
}

// ---------- 4. Решето Ератосфена (цілі числа, робота з байтами) ----------
export function sieve(p: usize, n: i32): i32 {
  memory.fill(p, 1, <usize>(n + 1));
  store<u8>(p, 0);
  if (n >= 1) store<u8>(p + 1, 0);
  for (let i = 2; i * i <= n; i++) {
    if (load<u8>(p + <usize>i)) {
      for (let j = i * i; j <= n; j += i) store<u8>(p + <usize>j, 0);
    }
  }
  let count = 0;
  for (let i = 0; i <= n; i++) count += <i32>load<u8>(p + <usize>i);
  return count;
}

// ---------- 5. Швидке сортування Int32 (розгалуження, довільний доступ) ----------
@inline function ld(p: usize, i: i32): i32 { return load<i32>(p + (<usize>i << 2)); }
@inline function st(p: usize, i: i32, v: i32): void { store<i32>(p + (<usize>i << 2), v); }

export function quicksort(p: usize, lo: i32, hi: i32): void {
  while (lo < hi) {
    const pivot = ld(p, lo + ((hi - lo) >> 1));
    let i = lo, j = hi;
    while (i <= j) {
      while (ld(p, i) < pivot) i++;
      while (ld(p, j) > pivot) j--;
      if (i <= j) {
        const t = ld(p, i); st(p, i, ld(p, j)); st(p, j, t);
        i++; j--;
      }
    }
    // рекурсія в меншу частину, цикл - у більшу (глибина стеку O(log n))
    if (j - lo < hi - i) { quicksort(p, lo, j); lo = i; }
    else { quicksort(p, i, hi); hi = j; }
  }
}

// ---------- 6. Сума масиву (для оцінки вартості передачі даних) ----------
export function sumF64(p: usize, n: i32): f64 {
  let s = 0.0;
  for (let i = 0; i < n; i++) s += load<f64>(p + (<usize>i << 3));
  return s;
}

// ---------- 7. Тривіальна функція (вартість переходу JS <-> Wasm) ----------
export function add(a: i32, b: i32): i32 {
  return a + b;
}
