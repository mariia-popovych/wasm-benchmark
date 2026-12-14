/* kernels.c - обчислювальні ядра для WebAssembly.
   Максимальні розміри: matmul n<=512, sieve n<=10 000 000. */
typedef unsigned char u8;

static double A[512 * 512], B[512 * 512], C[512 * 512];
static u8 S[10000001];

int fib(int n) {
    return n < 2 ? n : fib(n - 1) + fib(n - 2);
}

double matmul(int n) {
    for (int i = 0; i < n * n; i++) {
        A[i] = (double)(i % 7 + 1);
        B[i] = (double)(i % 5 + 1);
    }
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < n; j++) {
            double s = 0.0;
            for (int k = 0; k < n; k++) s += A[i * n + k] * B[k * n + j];
            C[i * n + j] = s;
        }
    }
    double sum = 0.0;
    for (int i = 0; i < n * n; i++) sum += C[i];
    return sum;
}

int sieve(int n) {
    for (int i = 0; i <= n; i++) S[i] = 1;
    S[0] = 0;
    if (n >= 1) S[1] = 0;
    for (long long p = 2; p * p <= n; p++) {
        if (S[p]) {
            for (long long m = p * p; m <= n; m += p) S[m] = 0;
        }
    }
    int count = 0;
    for (int i = 0; i <= n; i++) count += S[i];
    return count;
}
