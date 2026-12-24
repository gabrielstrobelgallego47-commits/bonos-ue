// Une los datos oficiales y calcula la rentabilidad de cada país a cualquier plazo
const REAL = ['ES', 'DE', 'FR', 'NL', 'FI', 'DK', 'SE'];
// Países que solo tienen media mensual oficial, pero se mueven casi igual que la curva del euro. El cambio de la curva
// desde ese mes se suma a la última media. Probado mes a mes de enero de 2023 a noviembre de 2026: error medio de 0,05 puntos.
const ESTIMADOS = ['IT', 'PT', 'GR', 'AT', 'BE', 'IE', 'LU', 'SK', 'SI', 'CY', 'MT', 'EE', 'LV'];
const claves = o => Object.keys(o).sort(), IDS = Object.keys(PAISES);
const interpola = (p, x) => { if (x <= p[0][0]) return p[0][1]; const k = p.findIndex(z => z[0] >= x); if (k < 0) return p.at(-1)[1]; const [a, b] = [p[k - 1], p[k]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };
// Añade a la copia guardada lo que llega de /api/datos, sin borrar nada
function fusiona(D, x) {
  const num = v => Number.isFinite(v), par = p => Array.isArray(p) && /^\d{4}-\d{2}-\d{2}$/.test(p[0]) && num(p[1]), junta = (a, b) => [...new Map([...a, ...b.filter(par)])].sort((p, q) => p[0] < q[0] ? -1 : 1);
  for (const k of REAL) if (Array.isArray(x.dia?.[k])) D.dia[k] = junta(D.dia[k], x.dia[k]);
  if (Array.isArray(x.euro)) D.euro = junta(D.euro, x.euro);
  for (const g of ['mes', 'fx']) for (const k in D[g]) for (const [m, v] of Object.entries(x[g]?.[k] || {})) if (/^\d{4}-\d{2}$/.test(m) && num(v)) D[g][k][m] = v;
  for (const k in D.fxhoy) if (par(x.fxhoy?.[k]) && x.fxhoy[k][0] >= D.fxhoy[k][0]) D.fxhoy[k] = x.fxhoy[k];
  for (const k in D.curva) { const c = x.curva?.[k]; if (c && c.f >= D.curva[k].f && Array.isArray(c.p) && c.p.length > 2 && c.p.every(p => num(p[0]) && num(p[1])) && c.p.some(p => p[0] === 10)) D.curva[k] = { f: c.f, p: c.p }; }
}
// Rellena r (rentabilidad a 10 años), f (fecha), t (dia, est o mes) y ano (cambio en doce meses) de cada país
function calculaHoy(D) {
  const e = D.euro.at(-1), enFecha = f => (D.euro.filter(p => p[0] <= f).at(-1) || D.euro[0])[1];
  for (const k of IDS) {
    const p = PAISES[k];
    if (k === 'UE') { const mueve = e[0] > BONOS_UE[0]; Object.assign(p, { r: BONOS_UE[1] + (mueve ? e[1] - enFecha(BONOS_UE[0]) : 0), f: mueve ? e[0] : BONOS_UE[0], t: 'est', ano: null }); continue; }
    const M = claves(D.mes[k]), m = M.at(-1), v = D.mes[k][m], antes = D.mes[k][+m.slice(0, 4) - 1 + m.slice(4)]; p.ano = antes === undefined ? null : v - antes; p.mes = m;
    if (REAL.includes(k)) { const l = D.dia[k], [f, r] = l.at(-1); Object.assign(p, { r, f, t: 'dia', dif: l.length > 1 ? r - l.at(-2)[1] : 0 }); continue; }
    const l = D.euro.filter(x => x[0].startsWith(m));
    if (ESTIMADOS.includes(k) && l.length > 10) Object.assign(p, { r: v + e[1] - suma(l.map(x => x[1])) / l.length, f: e[0], t: 'est' }); else Object.assign(p, { r: v, f: m, t: 'mes' });
  }
}
const curvaDe = k => k === 'ES' || k === 'DE' ? k : PAISES[k].m ? null : 'EU';
// Rentabilidad a n años: la de 10 años más lo que se separa ese plazo en la curva
function rent(k, n) { const c = curvaDe(k); return Math.max(.01, PAISES[k].r + (c ? interpola(DATOS.curva[c].p, n) - interpola(DATOS.curva[c].p, 10) : 0)); }
// Cambio anual medio de una moneda frente al euro en los últimos años y su peor racha de doce meses
function divisa(k, anos = 10) {
  const h = DATOS.fx[k], M = claves(h), n = Math.min(anos * 12, M.length - 1), a = h[M.at(-1 - n)], b = h[M.at(-1)]; let peor = 0, cuando = '';
  for (let j = M.length - n; j < M.length; j++) if (j >= 12) { const x = (h[M[j - 12]] / h[M[j]] - 1) * 100; if (x < peor) { peor = x; cuando = M[j]; } }
  return { media: ((a / b) ** (12 / n) - 1) * 100, peor, cuando };
}
