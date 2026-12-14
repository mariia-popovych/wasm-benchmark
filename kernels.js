// kernels.js - ті самі алгоритми на JavaScript (ідентична логіка до kernels.c)

export function fib(n) {
  return n < 2 ? n : fib(n - 1) + fib(n - 2);
}

export function matmul(n) {
  const A = new Float64Array(n * n);
  const B = new Float64Array(n * n);
  const C = new Float64Array(n * n);
  for (let i = 0; i < n * n; i++) {
    A[i] = i % 7 + 1;
    B[i] = i % 5 + 1;
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      let s = 0.0;
      for (let k = 0; k < n; k++) s += A[i * n + k] * B[k * n + j];
      C[i * n + j] = s;
    }
  }
  let sum = 0.0;
  for (let i = 0; i < n * n; i++) sum += C[i];
  return sum;
}

export function sieve(n) {
  const S = new Uint8Array(n + 1).fill(1);
  S[0] = 0;
  if (n >= 1) S[1] = 0;
  for (let p = 2; p * p <= n; p++) {
    if (S[p]) {
      for (let m = p * p; m <= n; m += p) S[m] = 0;
    }
  }
  let count = 0;
  for (let i = 0; i <= n; i++) count += S[i];
  return count;
}
