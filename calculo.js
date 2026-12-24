// Fórmulas. Sin acceso a la página, para poder probarlas con node.
const suma = a => a.reduce((x, y) => x + y, 0);
const falla = (ok, msg) => { if (!ok) throw new Error(msg); };
// Escala del ahorro del IRPF, 2026: [[desde, tipo %], ...]
const AHORRO = [[0, 19], [6000, 21], [50000, 23], [200000, 27], [300000, 30]];
const irpf = b => suma(AHORRO.map(([d, t], k) => Math.max(0, Math.min(b, AHORRO[k + 1]?.[0] ?? Infinity) - d) * t / 100));
// Busca la raíz de f en [a, b] por bisección
function raiz(f, a, b) {
  let fa = f(a); if (fa * f(b) > 0) return NaN;
  for (let k = 0; k < 100; k++) { const m = (a + b) / 2, fm = f(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } }
  return (a + b) / 2;
}
// Valor de un bono de nominal N, cupón c % anual y n años si el mercado pide un y %
const valor = (N, c, y, n) => { const i = y / 100, q = N * c / 100; return (Math.abs(i) < 1e-9 ? q * n : q * (1 - (1 + i) ** -n) / i) + N / (1 + i) ** n; };
const tir = (precio, c, n) => raiz(y => valor(100, c, y, n) - precio, -50, 200);
const tirFlujos = F => raiz(r => suma(F.map((x, t) => x / (1 + r) ** t)), -.95, 3) * 100;

// P: dinero en bonos; c: cupón %; precio: % del nominal; n: años; g: cambio anual de la divisa %;
// com: comisión de compra (y de venta) %; cus: custodia anual %; ret: retención de origen no recuperada, % del cupón
// vende: año en que se vende, si es antes del vencimiento; dy: cuánto han cambiado los tipos ese día, en puntos
function invertir({ P, c, precio = 100, n, g = 0, com = 0, cus = 0, ret = 0, vende = n, dy = 0 }) {
  const N = P / precio * 100, q = 1 + g / 100, k0 = P * com / 100, kc = P * cus / 100, F = [-P - k0], saldo = [P - k0], s = Math.min(vende, n);
  const V1 = (s < n ? valor(N, c, tir(precio, c, n) + dy, n - s) : N) * q ** s, kv = s < n ? V1 * com / 100 : 0;
  let cupones = 0, impuestos = 0, origen = 0, caja = -k0;
  for (let t = 1; t <= s; t++) {
    const cup = N * c / 100 * q ** t, w = cup * ret / 100, fin = t === s, V = fin ? V1 - kv : 0;
    // La diferencia al terminar y las comisiones de compra y venta cuentan en el IRPF del último año
    const x = irpf(Math.max(0, cup - kc + (fin ? V - P - k0 : 0))), f = cup - w - kc - x;
    cupones += cup; impuestos += x; origen += w; caja += f; F.push(f + V);
    saldo.push(caja + (fin ? V : (P + (N - P) * t / n) * q ** t));
  }
  return { N, F, saldo, cupones, impuestos, origen, comisiones: k0 + kv + kc * s, alVencer: V1 - P, ganancia: suma(F), neta: tirFlujos(F) };
}
// Años que tarda de media en volver el dinero (Macaulay) y sensibilidad a los tipos (modificada)
const duracion = (c, y, n) => { let a = 0, b = 0; for (let t = 1; t <= n; t++) { const x = (c + (t === n ? 100 : 0)) / (1 + y / 100) ** t; a += x * t; b += x; } return a / b / (1 + y / 100); };
// Varios bonos a la par. El IRPF se calcula cada año sobre la suma de todos. l: [{P, r, n}]
function cartera(l, com = 0, cus = 0) {
  const T = suma(l.map(b => b.P)), fin = Math.max(...l.map(b => b.n)), F = [-T * (1 + com / 100)], cupon = [0], capital = [0]; let impuestos = 0;
  for (let t = 1; t <= fin; t++) {
    const v = l.filter(b => b.n >= t), bruto = suma(v.map(b => b.P * b.r / 100)), kc = suma(v.map(b => b.P)) * cus / 100, vence = suma(v.filter(b => b.n === t).map(b => b.P));
    const x = irpf(Math.max(0, bruto - kc - vence * com / 100)); impuestos += x; cupon.push(bruto - kc - x); capital.push(vence); F.push(bruto - kc - x + vence);
  }
  return { total: T, F, cupon, capital, impuestos, ganancia: suma(F), neta: tirFlujos(F), bruta: suma(l.map(b => b.P * b.r)) / T, plazo: suma(l.map(b => b.P * b.n)) / T, sube: suma(l.map(b => valor(b.P, b.r, b.r + 1, b.n) - b.P)) };
}
