// node pruebas/run.js
const vm = require('vm'), fs = require('fs'), d = __dirname + '/../', x = {}; let mal = 0;
vm.runInNewContext(['paises', 'datos', 'calculo', 'modelo'].map(f => fs.readFileSync(d + f + '.js', 'utf8')).join('\n') + ';Object.assign(this,{PAISES,DATOS,REAL,ESTIMADOS,BONOS_UE,invertir,valor,tir,irpf,cartera,duracion,calculaHoy,rent,fusiona,divisa,interpola})', x);
const T = (n, a, b, e = .01) => { const ok = Math.abs(a - b) <= e; if (!ok) mal++; console.log(ok ? 'ok ' : 'MAL', n, a, ok ? '' : 'esperado ' + b); };
const B = o => x.invertir({ P: 10000, c: 4, n: 10, ...o });
T('4 % a la par: neto', B().ganancia, 3240); T('rentabilidad neta', B().neta, 3.24, 1e-6); T('IRPF', B().impuestos, 760);
T('tramos: 200.000 al 5 %', B({ P: 200000, c: 5, n: 1 }).ganancia, 10000 - (6000 * .19 + 4000 * .21));
T('comisiones deducibles, 1 año', B({ n: 1, com: 1, cus: 1 }).ganancia, 162); T('retención 12,5 %', B({ ret: 12.5 }).ganancia, 2740);
T('divisa -5 %, 1 año', B({ n: 1, g: -5 }).ganancia, -120);
T('comprado al 80 %, cupón 0, 1 año', B({ c: 0, precio: 80, n: 1 }).ganancia, 2500 * .81);
T('comprado al 110 %, cupón 0: pierde', B({ c: 0, precio: 110, n: 2 }).ganancia, 10000 / 1.1 - 10000);
T('valor con tipos +1', x.valor(10000, 4, 5, 10) - 10000, -772.17); T('valor con tipo 0', x.valor(100, 4, 0, 10), 140); T('TIR 92,64 al 5 %', x.tir(92.6399, 5, 10), 6, 1e-4);
for (const o of [{}, { precio: 90 }, { precio: 115, g: 3, com: 1, cus: .5, ret: 10 }]) T('saldo final = dinero + ganancia', B(o).saldo.at(-1), 10000 + B(o).ganancia, 1e-6);
T('28 emisores', Object.keys(x.PAISES).length, 28);
// Venta anticipada
T('vender al vencer = no vender', B({ vende: 10, dy: 2 }).ganancia, 3240); T('vender en el año 1 sin cambio de tipos', B({ vende: 1 }).ganancia, 324);
{ const V = x.valor(10000, 4, 5, 9); T('vender en el año 1 con tipos +1: la pérdida resta del cupón', B({ vende: 1, dy: 1 }).ganancia, 400 + V - 10000 - x.irpf(Math.max(0, 400 + V - 10000))); }
// Cartera
{ const u = x.cartera([{ P: 10000, r: 4, n: 10 }]); T('cartera de un bono = bono', u.ganancia, 3240); T('cartera: rentabilidad neta', u.neta, 3.24, 1e-6);
  const d = x.cartera([{ P: 100000, r: 5, n: 1 }, { P: 100000, r: 5, n: 2 }]); T('cartera: el IRPF se calcula sobre la suma', d.ganancia, 10000 - (1140 + 840) + 5000 - 950); T('cartera: capital por año', d.capital[2], 100000); T('cartera con comisiones = bono con comisiones', x.cartera([{ P: 10000, r: 4, n: 10 }], .2, .1).ganancia, B({ com: .2, cus: .1 }).ganancia, 1e-6); }
T('duración modificada, 4 % a 10 años', x.duracion(4, 4, 10), 8.1109, 1e-3);
// Datos
const D = x.DATOS; x.calculaHoy(D);
for (const [k, p] of Object.entries(x.PAISES)) if (!(p.r > .5 && p.r < 12) || !/^\d{4}-\d{2}/.test(p.f) || (k !== 'UE' && Object.keys(D.mes[k]).length < 70)) { mal++; console.log('MAL datos', k, p); }
for (const k of x.REAL) { const m = Object.keys(D.mes[k]).sort().at(-1), l = D.dia[k].filter(z => z[0].startsWith(m)); T('media diaria frente a mensual del BCE: ' + k, l.reduce((a, b) => a + b[1], 0) / l.length, D.mes[k][m], .12); }
T('España a 5 años sigue su curva', x.rent('ES', 5), x.PAISES.ES.r + x.interpola(D.curva.ES.p, 5) - x.interpola(D.curva.ES.p, 10), 1e-9); T('a 10 años no cambia', x.rent('IT', 10), x.PAISES.IT.r, 1e-9); T('Polonia: mismo tipo a cualquier plazo', x.rent('PL', 2), x.PAISES.PL.r, 1e-9);
{ const antes = x.PAISES.IT.r, n = D.euro.length, ult = D.euro.at(-1)[1]; x.fusiona(D, { euro: [['2099-01-02', ult + .1], ['mal', 9], ['2099-01-03', 'x']], dia: { DE: [['2099-01-02', 4]] }, curva: { ES: { f: '2099-01-02', p: 'x' } } }); x.calculaHoy(D);
  T('dato nuevo: mueve las estimaciones', x.PAISES.IT.r, antes + .1, 1e-9); T('dato nuevo: ignora los inválidos', D.euro.length, n + 1); T('dato nuevo: Alemania', x.PAISES.DE.r, 4); T('curva inválida: se conserva la anterior', D.curva.ES.p.length > 2 ? 1 : 0, 1); x.fusiona(D, {}); }
T('corona danesa: casi fija', x.divisa('DK').media, 0, .1);
console.log(mal ? mal + ' fallos' : 'Todo bien'); process.exit(mal ? 1 : 0);
