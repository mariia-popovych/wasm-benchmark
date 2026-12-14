/* kernels_ptr.c - ті самі ядра, що й в assembly/index.ts, але мовою C.
   Компіляція (clang з LLVM, без стандартної бібліотеки):
   clang --target=wasm32 -O3 -nostdlib -mbulk-memory -Wl,--no-entry -Wl,--export-dynamic -o build/c_kernels.wasm c/kernels_ptr.c
   Дані передаються вказівниками на лінійну пам'ять, яку заповнює JS
   (починаючи з адреси __heap_base, щоб не зачепити стек модуля). */

#define EXPORT __attribute__((visibility("default")))

EXPORT int fib(int n) {
    return n < 2 ? n : fib(n - 1) + fib(n - 2);
}

EXPORT int mandelbrot(int w, int h, int maxIter) {
    int total = 0;
    for (int y = 0; y < h; y++) {
        double ci = ((double)y / h) * 2.0 - 1.0;
        for (int x = 0; x < w; x++) {
            double cr = ((double)x / w) * 3.5 - 2.5;
            double zr = 0.0, zi = 0.0;
            int it = 0;
            while (it < maxIter && zr * zr + zi * zi <= 4.0) {
                double t = zr * zr - zi * zi + cr;
                zi = 2.0 * zr * zi + ci;
                zr = t;
                it++;
            }
            total += it;
        }
    }
    return total;
}

EXPORT void matmul(const double *a, const double *b, double *c, int n) {
    for (int i = 0; i < n; i++) {
        double *ci = c + i * n;
        for (int j = 0; j < n; j++) ci[j] = 0.0;
        for (int k = 0; k < n; k++) {
            double aik = a[i * n + k];
            const double *bk = b + k * n;
            for (int j = 0; j < n; j++) ci[j] += aik * bk[j];
        }
    }
}

EXPORT int sieve(unsigned char *p, int n) {
    __builtin_memset(p, 1, (unsigned)(n + 1)); /* -mbulk-memory -> інструкція memory.fill */
    p[0] = 0;
    if (n >= 1) p[1] = 0;
    for (int i = 2; i * i <= n; i++)
        if (p[i])
            for (int j = i * i; j <= n; j += i) p[j] = 0;
    int count = 0;
    for (int i = 0; i <= n; i++) count += p[i];
    return count;
}

EXPORT void quicksort(int *p, int lo, int hi) {
    while (lo < hi) {
        int pivot = p[lo + ((hi - lo) >> 1)];
        int i = lo, j = hi;
        while (i <= j) {
            while (p[i] < pivot) i++;
            while (p[j] > pivot) j--;
            if (i <= j) { int t = p[i]; p[i] = p[j]; p[j] = t; i++; j--; }
        }
        if (j - lo < hi - i) { quicksort(p, lo, j); lo = i; }
        else { quicksort(p, i, hi); hi = j; }
    }
}

EXPORT double sumF64(const double *p, int n) {
    double s = 0.0;
    for (int i = 0; i < n; i++) s += p[i];
    return s;
}

EXPORT int add(int a, int b) {
    return a + b;
}
