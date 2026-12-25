// Formulario, mapa y gráficas
{
const $ = i => document.getElementById(i), QUIETO = matchMedia('(prefers-reduced-motion: reduce)');
const nf = (x, d = 0, m = d) => new Intl.NumberFormat('es-ES', { maximumFractionDigits: d, minimumFractionDigits: m, useGrouping: 'always' }).format(Math.abs(x) < 10 ** -d / 2 ? 0 : x).replace('-', '−');
const eur = x => nf(x) + ' €', pct = (x, d = 2) => nf(x, d) + ' %', sig = x => (x >= .5 ? '+' : '') + eur(x);
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const mesDe = s => MES[+s.slice(5) - 1] + ' de ' + s.slice(0, 4);
const diaDe = f => f.length === 7 ? mesDe(f) : +f.slice(8) + ' de ' + MES[+f.slice(5, 7) - 1], corto = f => +f.slice(8) + ' ' + MES[+f.slice(5, 7) - 1].slice(0, 3);
calculaHoy(DATOS);
const deEl = { NL: 'los Países Bajos', UE: 'la Unión Europea' }, nom = k => deEl[k] || PAISES[k].n;

const alfa = IDS.filter(k => k !== 'UE').sort((a, b) => PAISES[a].n.localeCompare(PAISES[b].n, 'es'));
// ---- Estado ----
const NUM = ['p', 'y', 'c', 'pr', 'g', 'k', 'u', 'i', 'o'], SEL = ['pais', 'modo', 'ca', 'cb', 'de', 'ver'];
const CORTOS = { p: 'dinero', y: 'anos', pais: 'pais' };
const BASE = { moneda: 'eur', pais: 'ES', p: '10.000', y: '10', modo: 'medio', c: '3', pr: '95', g: '0', k: '0,2', u: '0,1', i: '2', o: '0', ca: 'DE', cb: 'IT', de: '2010', ver: 'r', vista: 'r', car: [['ES', 5000, 3], ['IT', 5000, 7], ['DE', 5000, 10]] };
let est = { ...BASE };
const lee = () => { try { return JSON.parse(localStorage.getItem('bonos-ue')) || {}; } catch { return {}; } };
const guarda = () => { try { localStorage.setItem('bonos-ue', JSON.stringify(est)); } catch {} };
// Acepta 1.500,50 y 1500.50
function num(s, miles) {
  s = s.trim().replace(/[\s€%]/g, '').replace('−', '-'); if (s === '') return 0;
  if (s.includes(',')) s = s.replaceAll('.', '').replace(',', '.'); else if (miles && /^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replaceAll('.', '');
  return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN;
}

const clase = p => p.t === 'dia' ? 'Dato del ' + diaDe(p.f) : p.t === 'est' ? 'Estimado, ' + diaDe(p.f) : 'Media de ' + diaDe(p.f);
// ---- Mapa ----
const VISTAS = {
  r: { v: k => PAISES[k].r, f: x => pct(x), t: [[181, 218, 201], [95, 168, 139], [11, 61, 44]] },
  prima: { v: k => PAISES[k].r - PAISES.DE.r, f: x => (x > 0 ? '+' : '') + nf(x, 2) + ' puntos', t: [[181, 218, 201], [95, 168, 139], [11, 61, 44]] },
  // Baja en azul, sube en naranja; el gris es sin cambios
  ano: { v: k => PAISES[k].ano, f: x => (x > 0 ? '+' : '') + nf(x, 2) + ' puntos', t: [[59, 111, 182], [226, 229, 227], [176, 98, 5]], cero: true }
};
const mezcla = (T, t) => { const k = t >= 1 ? 1 : 0, u = t - k; return `rgb(${T[k].map((a, j) => Math.round(a + (T[k + 1][j] - a) * Math.min(1, u))).join()})`; };
function escala(id) {
  const V = VISTAS[id], l = IDS.map(V.v).filter(x => x !== null), M = Math.max(...l.map(Math.abs)), lo = V.cero ? -M : Math.min(...l), hi = V.cero ? M : Math.max(...l);
  return { lo, hi, c: k => { const x = V.v(k); return x === null ? '#dfe3e1' : mezcla(V.t, (x - lo) / (hi - lo || 1) * 2); } };
}
$('mapa').innerHTML = `<path class="otros" d="${MAPA.ot}"/>` + Object.entries(MAPA.eu).map(([k, d]) => `<g data-k="${k}" tabindex="0" role="button"><path d="${d}"/></g>`).join('');
function pintaMapa() {
  const V = VISTAS[est.vista], E = escala(est.vista);
  document.querySelectorAll('#mapa g').forEach(g => { const k = g.dataset.k, x = V.v(k); g.firstChild.style.fill = E.c(k); g.setAttribute('aria-label', PAISES[k].n + ', ' + (x === null ? 'sin dato' : V.f(x))); });
  $('esc0').textContent = V.f(E.lo); $('esc1').textContent = V.f(E.hi); document.querySelector('figcaption i').style.background = `linear-gradient(90deg,${V.t.map(c => `rgb(${c})`)})`;
  document.querySelectorAll('#vista button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === est.vista)); $('ue').textContent = `Bonos comunes de la UE: ${pct(PAISES.UE.r)}`;
}
$('vista').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) { est.vista = b.dataset.v; guarda(); pintaMapa(); } });
// Los países diminutos llevan una zona más grande donde tocar
for (const k of ['MT', 'LU', 'CY']) { const g = $('mapa').querySelector(`[data-k=${k}]`), b = g.getBBox(), c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('cx', b.x + b.width / 2); c.setAttribute('cy', b.y + b.height / 2); c.setAttribute('r', k === 'LU' ? 7 : 16); g.append(c); }
$('ue').dataset.k = 'UE';
$('mapa').addEventListener('pointermove', e => {
  const g = e.target.closest('[data-k]'), t = $('tmapa'); t.hidden = !g || e.pointerType === 'touch'; if (t.hidden) return;
  const p = PAISES[g.dataset.k], b = $('mapa').parentNode.getBoundingClientRect(), x = e.clientX - b.left; t.innerHTML = `<b>${p.n}</b><br>${pct(p.r)}${p.m ? ', en ' + p.m : ''}<br>Frente a Alemania: ${VISTAS.prima.f(p.r - PAISES.DE.r)}<br>En un año: ${p.ano === null ? 'sin dato' : VISTAS.ano.f(p.ano)}<br>${clase(p)}`;
  t.style.left = Math.max(0, x > b.width / 2 ? x - t.offsetWidth - 14 : x + 14) + 'px'; t.style.top = e.clientY - b.top + 14 + 'px';
});
$('mapa').addEventListener('pointerleave', () => { $('tmapa').hidden = true; });
$('mapa').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { const g = e.target.closest('[data-k]'); if (g) { e.preventDefault(); elige(g.dataset.k); } } });
document.addEventListener('click', e => { const g = e.target.closest('[data-k]'); if (g) elige(g.dataset.k); });
function elige(k) {
  const e = document.activeElement, r = e?.id?.startsWith('r-') ? e.id : '', m = !!e?.closest?.('.mapa g');
  est.pais = $('pais').value = k; pinta();
  if (r) $(r).focus({ preventScroll: true }); else if (m) $('mapa').querySelector('.sel')?.focus({ preventScroll: true });
}

// ---- Gráficas de líneas ----
const marcas = (a, b, n) => { const s0 = (b - a) / n || 1, p = 10 ** Math.floor(Math.log10(s0)), s = [1, 2, 2.5, 5, 10].map(k => k * p).find(k => k >= s0 * .999), r = []; for (let x = Math.ceil(a / s - 1e-9) * s; x <= b + s * 1e-6; x += s) r.push(+x.toPrecision(12)); return { r, s }; };
const graficas = {};
// series: [{n, c, v}]; v puede tener huecos (null). ejeX(x) y ejeY(y) dan el texto de cada marca
function lineas(id, X, series, { ejeX, ejeY, tit, cabe, desde0, marcasX, raya, limpio }) {
  const caja = $(id); let G = graficas[id];
  if (!G) {
    caja.innerHTML = '<svg role="img"></svg><div class="tip" hidden></div>'; G = graficas[id] = {};
    const svg = caja.firstChild, mueve = e => G.mueve?.(e.clientX);
    svg.addEventListener('pointermove', mueve); svg.addEventListener('pointerdown', mueve);
    svg.addEventListener('pointerleave', () => { caja.lastChild.hidden = true; const c = svg.querySelector('.cur'); if (c) c.innerHTML = ''; });
    G.ro = new ResizeObserver(() => G.dibuja?.()); G.ro.observe(svg);
  }
  const svg = caja.firstChild, tip = caja.lastChild, todo = series.flatMap(s => s.v).filter(v => v !== null);
  svg.setAttribute('aria-label', tit); tip.hidden = true;
  const mn = Math.min(...todo), mx = Math.max(...todo), y0 = desde0 ? Math.min(0, mn) : mn - (mx - mn) * .12, T = marcas(y0, mx, 5), a = Math.floor(y0 / T.s + 1e-9) * T.s, b = Math.ceil(mx / T.s - 1e-9) * T.s || a + T.s;
  G.dibuja = () => {
    const W = svg.clientWidth, H = svg.clientHeight; if (!W) return;
    const Y = marcas(a, b, Math.round((b - a) / T.s)).r, L = Math.max(...Y.map(y => ejeY(y).length)) * 7.4 + 12, D = 18, x0 = X[0], x1 = X.at(-1), px = x => L + (x - x0) / (x1 - x0 || 1) * (W - L - D), py = y => H - 30 - (y - a) / (b - a) * (H - 44);
    const tr = s => { let d = '', on = false; s.v.forEach((v, k) => { if (v === null) { if (!limpio) on = false; return; } d += (on ? 'L' : 'M') + px(X[k]).toFixed(1) + ' ' + py(v).toFixed(1); on = true; }); return d; };
    svg.innerHTML = Y.map(y => `<line x1="${L}" x2="${W - D}" y1="${py(y)}" y2="${py(y)}" stroke="${Math.abs(y) < 1e-9 ? 'var(--eje)' : '#dbe3de'}"/><text x="${L - 8}" y="${py(y) + 5}" text-anchor="end">${ejeY(y)}</text>`).join('')
      + (marcasX || marcas(x0, x1, W < 480 ? 4 : 8).r).filter((_, k, l) => W >= 480 || l.length < 7 || k % 2 === 0).map(x => `<text x="${px(x)}" y="${H - 8}" text-anchor="middle">${ejeX(x)}</text>`).join('')
      + (raya ? `<line x1="${px(raya)}" x2="${px(raya)}" y1="10" y2="${H - 30}" stroke="var(--ink)" stroke-dasharray="4 4"/>` : '')
      + [...series].reverse().map(s => `<path d="${tr(s)}" fill="none" stroke="${s.c}" stroke-width="${s === series[0] ? 3.5 : 2}" stroke-linejoin="round" stroke-linecap="round"${s.g ? ' stroke-dasharray="2 6"' : ''}/>`).join('')
      + series.filter(s => !s.g).map(s => { const k = s.v.findLastIndex(v => v !== null); return k < 0 ? '' : `<circle cx="${px(X[k])}" cy="${py(s.v[k])}" r="5" fill="${s.c}" stroke="#fff" stroke-width="2"/>`; }).join('') + '<g class="cur"></g>';
    G.mueve = cx => {
      const p = cx - svg.getBoundingClientRect().left, k = X.reduce((m, x, j) => Math.abs(px(x) - p) < Math.abs(px(X[m]) - p) ? j : m, 0), x = px(X[k]);
      svg.querySelector('.cur').innerHTML = `<line x1="${x}" x2="${x}" y1="10" y2="${H - 30}" stroke="var(--ink)" stroke-opacity=".5"/>` + series.map(s => s.v[k] === null ? '' : `<circle cx="${x}" cy="${py(s.v[k])}" r="5" fill="${s.c}" stroke="#fff" stroke-width="2"/>`).join('');
      tip.innerHTML = `<b>${cabe(k)}</b>` + series.map(s => `<br>${s.n}: ${s.v[k] === null ? 'sin dato' : s.f(s.v[k])}`).join(''); tip.hidden = false;
      tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, x > W / 2 ? x - tip.offsetWidth - 12 : x + 12)) + 'px';
    };
  };
  G.dibuja();
}
const leyenda = (id, s) => { $(id).innerHTML = s.map(x => `<span style="--k:${x.c}">${x.n}</span>`).join(''); };
// Barras a los dos lados del cero cuando hay negativos
function barras(id, filas) {
  const m = Math.min(0, ...filas.map(f => f[1])), M = Math.max(0, ...filas.map(f => f[1])), t = M - m || 1, z = -m / t * 100, h = $(id);
  h.classList.toggle('div', m < 0); h.style.setProperty('--z', z + '%');
  if (h.children.length !== filas.length) h.innerHTML = filas.map(() => '<div><span></span><u><i></i></u><b></b></div>').join('');
  filas.forEach(([n, v, txt, c], k) => { const d = h.children[k], i = d.querySelector('i'); d.firstChild.textContent = n; d.lastChild.textContent = txt; i.className = v < 0 ? 'neg' : ''; i.style.cssText = `${c ? `--k:${c};` : ''}left:${v < 0 ? z + v / t * 100 : z}%;width:${Math.abs(v) / t * 100}%`; });
}
// Cuenta de un número a otro
let marco = 0, previo = 0;
function cuenta(a) {
  cancelAnimationFrame(marco); const de = previo, el = $('big'), t0 = performance.now(); previo = a; el.className = 'big' + (a < -.5 ? ' neg' : '');
  if (QUIETO.matches) { el.textContent = eur(a); return; }
  const paso = t => { const k = Math.max(0, Math.min(1, (t - t0) / 400)), e = 1 - (1 - k) ** 3; el.textContent = eur(de + (a - de) * e); if (k < 1) marco = requestAnimationFrame(paso); }; paso(t0);
}

// ---- Cálculo y pintado ----
const LIM = { p: [1, 1e8, 'el dinero que inviertes'], y: [1, 30, 'los años'], c: [0, 30, 'el cupón'], pr: [1, 300, 'el precio'], g: [-30, 30, 'el cambio de la divisa'], k: [0, 10, 'la comisión de compra'], u: [0, 10, 'la custodia'], i: [-5, 50, 'la inflación'], o: [0, 100, 'la retención en origen'] };
function pinta() {
  document.querySelectorAll('.rapido [data-p]').forEach(b => b.setAttribute('aria-pressed', num(est.p, true) === +b.dataset.p));
  document.querySelectorAll('.rapido [data-a]').forEach(b => b.setAttribute('aria-pressed', num(est.y) === +b.dataset.a));
  guarda(); pintaMapa(); const k = est.pais, P = PAISES[k], mio = est.modo === 'mio';
  $('mio').hidden = !mio; $('divisa').hidden = !P.m; $('gl').textContent = P.m ? `Cambio anual de la moneda (${P.m}) frente al euro` : '';
  document.querySelectorAll('.mapa g').forEach(g => { g.classList.toggle('sel', g.dataset.k === k); g.setAttribute('aria-pressed', g.dataset.k === k); });
  $('mapa').append($('mapa').querySelector('.sel') || ''); document.querySelectorAll('#tira button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); $('ue').setAttribute('aria-pressed', k === 'UE');
  if (P.m) { const d = divisa(k); $('g-media').textContent = `Media de 10 años: ${pct(d.media, 1)}`; $('g-media').dataset.g = d.media.toFixed(1); $('g-peor').hidden = d.peor > -.05; $('g-peor').textContent = `Peor racha: ${pct(d.peor, 1)}`; $('g-peor').title = 'Doce meses hasta ' + mesDe(d.cuando || '2026-01'); $('g-peor').dataset.g = d.peor.toFixed(1); }
  historico(); pintaCartera();
  const v = {}; let mal = '';
  for (const id of NUM) {
    const [a, b, n] = LIM[id], usa = !(id === 'g' && !P.m || (id === 'c' || id === 'pr') && !mio); v[id] = num(est[id], id === 'p'); if (id === 'y') v.y = Math.round(v.y);
    const err = usa && !(v[id] >= a && v[id] <= b); $(id).closest('.in').classList.toggle('mal', err); $(id).setAttribute('aria-invalid', err); if (err && !mal) mal = `Revisa ${n}: usa un número entre ${nf(a)} y ${nf(b)}.`;
    const s = $('s-' + id); if (s && !isNaN(v[id])) { s.value = v[id]; s.style.setProperty('--p', (s.value - s.min) / (s.max - s.min) * 100 + '%'); }
  }
  if (mal) { cancelAnimationFrame(marco); $('lab').textContent = ''; $('mejor').textContent = ''; $('big').className = 'big txt'; $('big').textContent = mal; $('det').textContent = ''; $('voz').textContent = mal; return; }
  const base = rent(k, v.y), c = mio ? v.c : base, precio = mio ? v.pr : 100, comun = { P: v.p, n: v.y, com: v.k, cus: v.u }, datos = { ...comun, c, precio, ret: v.o };
  const R = invertir({ ...datos, g: P.m ? v.g : 0 }), y = mio ? tir(precio, c, v.y) : base, real = ((1 + R.neta / 100) / (1 + v.i / 100) - 1) * 100;
  const años = v.y === 1 ? '1 año' : v.y + ' años';
  $('lab').textContent = `${R.ganancia < 0 ? 'Pérdida' : 'Ganancia'} neta en ${años} con ${eur(v.p)} en bonos de ${nom(k)}`; cuenta(R.ganancia); $('voz').textContent = $('lab').textContent + ': ' + eur(R.ganancia);
  $('det').innerHTML = `Es un <b>${pct(R.neta)}</b> al año después de impuestos y comisiones. Descontando la inflación, un <b>${pct(real)}</b>.`;
  resumen = `${$('lab').textContent}: ${eur(R.ganancia)}\nRentabilidad del bono: ${pct(y)} (${mio ? 'cupón ' + pct(c) + ', precio ' + pct(precio) : clase(P).toLowerCase()})\nRentabilidad neta al año: ${pct(R.neta)}\nDescontando la inflación: ${pct(real)}\nIRPF: ${eur(R.impuestos)}. Comisiones: ${eur(R.comisiones)}`;
  const fin = R.saldo.at(-1), S = [{ n: 'Tu dinero', c: 'var(--s1)', v: R.saldo, f: eur }, { n: 'Lo que vale en euros de hoy', c: 'var(--s2)', v: R.saldo.map((x, t) => x / (1 + v.i / 100) ** t), f: eur }, { n: 'Lo que pusiste', c: 'var(--eje)', v: R.saldo.map(() => v.p), f: eur, g: 1 }];
  $('t-evo').textContent = `De ${eur(v.p)} a ${eur(fin)} en ${años}`; leyenda('l-evo', S);
  lineas('g-evo', R.saldo.map((_, t) => t), S, { ejeX: x => x === 0 ? 'Hoy' : 'Año ' + x, ejeY: nf0, tit: `Evolución de tu dinero durante ${años}`, cabe: t => t ? 'Año ' + t : 'Hoy', marcasX: marcas(0, v.y, Math.min(v.y, 5)).r.filter(Number.isInteger) });
  $('dl').innerHTML = [['Rentabilidad del bono', pct(y)], ['Si los tipos suben un punto, tu bono cae', pct(duracion(c, y, v.y), 1)], ['Cupón al año, bruto', eur(R.N * c / 100)], ['IRPF en España', eur(R.impuestos)], ['Comisiones', eur(R.comisiones)], ...(v.o ? [['Retención en origen perdida', eur(R.origen)]] : []), ...(Math.abs(R.alVencer) >= .5 ? [['Ganas o pierdes al vencer', sig(R.alVencer)]] : [])].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  const av = [];
  if (P.m) {
    const cero = raiz(g => invertir({ ...datos, g }).ganancia, -30, 0), ale = invertir({ ...comun, c: rent('DE', v.y) }).ganancia, igual = raiz(g => invertir({ ...datos, g }).ganancia - ale, -30, 30);
    av.push(`Este bono no paga en euros, sino en la moneda de ${nom(k)} (${P.m}).` + (isNaN(cero) ? '' : ` Si esa moneda cae más de un ${pct(-cero, 1)} al año frente al euro, pierdes dinero.`) + (isNaN(igual) ? '' : igual < 0 ? ` Con una caída de más del ${pct(-igual, 1)} al año, ganas menos que con el bono alemán.` : ` Para ganar lo mismo que con el bono alemán, tendría que subir un ${pct(igual, 1)} al año.`));
  }
  if (!mio && P.m && (v.y < 8 || v.y > 12)) av.push('Para este país solo tenemos la rentabilidad a 10 años. A otro plazo será distinta: elige «Uno concreto» y pon la de tu bono.');
  if (k === 'IT' && !v.o) av.push('Italia grava su deuda pública al 12,5 %. Pregunta a tu banco si te aplica la exención de no residentes.');
  $('aviso').hidden = !av.length; $('aviso').textContent = av.join(' ');
  const entra = R.cupones + Math.max(0, R.alVencer); $('d-rep').textContent = `Tu bono te daría ${eur(entra)} brutos en ${años}.`;
  barras('g-rep', [['Brutos', entra, eur(entra), '#9fb0a7'], ['Impuestos', R.impuestos + R.origen, eur(R.impuestos + R.origen), 'var(--s2)'], ['Comisiones', R.comisiones, eur(R.comisiones), 'var(--s3)'], ...(R.alVencer < -.5 ? [['Pérdida al vencer', -R.alVencer, eur(-R.alVencer), 'var(--bad)']] : []), [R.ganancia < 0 ? 'Pierdes' : 'Te quedas', R.ganancia, eur(R.ganancia)]]);
  calor(datos, P.m ? v.g : 0, v); curva(k, v.y);
  // Países: todos con el mismo dinero, plazo y comisiones
  const E = escala('r'), filas = IDS.filter(id => est.moneda === 'todos' || !PAISES[id].m || id === k).map(id => ({ id, p: PAISES[id], r: rent(id, v.y) })).sort((a, b) => b.r - a.r), tope = filas[0].r;
  document.querySelectorAll('#moneda button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === est.moneda));
  const top = IDS.filter(id => id !== 'UE' && !PAISES[id].m).map(id => [id, rent(id, v.y)]).sort((a, b) => b[1] - a[1])[0];
  $('mejor').innerHTML = `En euros, el país que más paga a ${años} es <button type="button" data-k="${top[0]}">${PAISES[top[0]].n}</button>: ${pct(top[1])} bruto, ${eur(invertir({ ...comun, c: top[1] }).ganancia)} netos. Pagar más suele indicar más riesgo.`;
  $('d-pai').textContent = `Rentabilidad anual a ${años} y lo que ganarías, neto, con ${eur(v.p)}. Todos con tus comisiones, el bono medio, sin retención en origen y sin cambios de divisa. El signo ≈ marca las estimaciones.`;
  $('g-pai').innerHTML = filas.map(({ id, p, r }) => `<button type="button" data-k="${id}" id="r-${id}" aria-pressed="${id === k}"><span>${p.n}<small class="${p.t}">${p.t === 'mes' ? MES[+p.f.slice(5) - 1] : corto(p.f)}, ${p.m || 'euro'}</small></span><span><i style="width:${r / tope * 100}%;background:${E.c(id)}"></i></span><b>${pct(r)}</b><em>${eur(invertir({ ...comun, c: r }).ganancia)}</em></button>`).join('');
}
let resumen = '';
// Mapa de calor: ganancia neta según cuándo vendes y cuánto han cambiado los tipos
function calor(d, g, v) {
  const n = v.y, paso = Math.max(1, Math.ceil(n / 8)), A = []; for (let s = paso; s < n; s += paso) A.push(s); A.push(n);
  const D = [2, 1, 0, -1, -2], G = D.map(dy => A.map(s => invertir({ ...d, g, vende: s, dy }).ganancia)), M = Math.max(...G.flat().map(Math.abs)) || 1;
  $('d-cal').textContent = n === 1 ? 'Con un solo año no hay venta anticipada: pon más años para ver los escenarios.' : `Ganancia neta con ${eur(v.p)} si vendes cada año, según lo que hayan cambiado los tipos ese día. Si esperas al vencimiento, da igual lo que hagan los tipos.`;
  const tono = x => { const t = Math.sqrt(Math.abs(x) / M), a = x < 0 ? [169, 47, 34] : [15, 122, 87]; return { f: `rgb(${a.map(z => Math.round(238 + (z - 238) * t))})`, c: t > .62 ? '#fff' : 'var(--ink)' }; };
  $('calor').innerHTML = `<thead><tr><th>Tipos de interés</th>${A.map(s => `<th>${s === n ? 'Al vencer' : 'Año ' + s}</th>`).join('')}</tr></thead><tbody>${D.map((dy, j) => `<tr><th scope="row">${dy === 0 ? 'Sin cambios' : `${dy > 0 ? 'Suben' : 'Bajan'} ${Math.abs(dy)} ${Math.abs(dy) === 1 ? 'punto' : 'puntos'}`}</th>${G[j].map(x => { const c = tono(x); return `<td style="background:${c.f};color:${c.c}">${sig(x)}</td>`; }).join('')}</tr>`).join('')}</tbody>`;
}
function curva(k, n) {
  const X = Array.from({ length: 30 }, (_, j) => j + 1), C = DATOS.curva, propia = !['ES', 'DE'].includes(k) && !PAISES[k].m;
  const S = [...(propia ? [{ n: PAISES[k].n + ' (estimada)', c: 'var(--s1)', v: X.map(x => rent(k, x)) }] : []), ...[['ES', 'España', propia ? 'var(--s2)' : 'var(--s1)'], ['DE', 'Alemania', propia ? 'var(--s3)' : 'var(--s2)'], ...(propia ? [] : [['EU', 'Zona euro', 'var(--s3)']])].map(([c, nn, col]) => ({ n: nn, c: col, v: X.map(x => x < C[c].p[0][0] ? null : interpola(C[c].p, x)) }))].map(s => ({ ...s, f: v => pct(v) }));
  leyenda('l-cur', S); lineas('g-cur', X, S, { ejeX: x => x + (x === 1 ? ' año' : ''), ejeY: y => nf(y, 2, 0) + ' %', tit: 'Rentabilidad según los años hasta el vencimiento', cabe: j => X[j] === 1 ? '1 año' : X[j] + ' años', marcasX: [1, 5, 10, 15, 20, 25, 30], raya: n });
  $('d-cur').textContent = `La línea de puntos marca tus ${n === 1 ? '12 meses' : n + ' años'}. Curvas del ${diaDe(C.ES.f)} (España), ${diaDe(C.DE.f)} (Alemania) y ${diaDe(C.EU.f)} (zona euro).`;
}
// ---- Datos del día ----
function pintaTira() {
  $('tira').innerHTML = REAL.map(k => {
    const l = DATOS.dia[k].slice(-65), v = l.map(p => p[1]), a = Math.min(...v), b = Math.max(...v), P = PAISES[k], d = P.dif, x = v.map((y, j) => `${j ? 'L' : 'M'}${(j / (v.length - 1) * 116 + 2).toFixed(1)} ${(30 - (y - a) / (b - a || 1) * 26).toFixed(1)}`).join('');
    return `<button type="button" data-k="${k}"><span>${P.n}</span><b>${pct(P.r)}</b><span class="sube">${Math.abs(d) < .005 ? 'Sin cambios' : `${d > 0 ? '▲ +' : '▼ −'}${nf(Math.abs(d), 2)} puntos`}</span><svg viewBox="0 0 120 34" preserveAspectRatio="none" aria-hidden="true"><path d="${x}" fill="none" stroke="var(--s1)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg><small>${diaDe(P.f)}</small></button>`;
  }).join('');
}
// ---- Cartera ----
const PLANT = { escalera: [1, 2, 3, 4, 5].map(n => ['ES', 3000, n]), reparto: [['ES', 3000, 10], ['IT', 3000, 10], ['FR', 3000, 10], ['PT', 3000, 10], ['DE', 3000, 10]], equilibrio: [['DE', 5000, 2], ['ES', 5000, 3], ['IT', 2500, 20], ['FR', 2500, 20]] };
const opciones = s => ['UE', ...alfa].map(k => `<option value="${k}"${k === s ? ' selected' : ''}>${PAISES[k].n}</option>`).join('');
function dibujaLineas() {
  $('lineas').innerHTML = est.car.map(([k, p, y], j) => `<div class="lin" data-j="${j}"><select aria-label="País del bono ${j + 1}" data-c="0">${opciones(k)}</select><span class="in"><input aria-label="Euros en el bono ${j + 1}" data-c="1" inputmode="decimal" value="${nf(p, 2, 0)}"><span>€</span></span><span class="in"><input aria-label="Años del bono ${j + 1}" data-c="2" inputmode="numeric" value="${y}"><span>años</span></span><b></b><button type="button" data-quita="${j}" aria-label="Quitar el bono ${j + 1}">✕</button></div>`).join('');
  $('anade').disabled = $('trae').disabled = est.car.length >= 12; pintaCartera();
}
function pintaCartera() {
  const n0 = id => { const x = num(est[id]), [a, b] = LIM[id]; return x >= a && x <= b ? x : 0; }, l = [];
  document.querySelectorAll('.lin').forEach((f, j) => { const [k, p, y] = est.car[j], ok = p > 0 && p <= 1e8 && y >= 1 && y <= 30, r = ok ? rent(k, y) : 0; f.querySelector('b').textContent = ok ? pct(r) : 'Revisa'; f.querySelectorAll('.in').forEach((e, i) => e.classList.toggle('mal', i ? !(y >= 1 && y <= 30) : !(p > 0 && p <= 1e8))); if (ok) l.push({ k, P: p, n: y, r }); });
  if (!l.length) { $('c-lab').textContent = 'Añade un bono para empezar.'; $('c-big').textContent = ''; $('c-dl').innerHTML = $('l-caj').innerHTML = ''; $('g-caj').hidden = true; return; }
  const C = cartera(l, n0('k'), n0('u')), fuera = suma(l.filter(b => PAISES[b.k].m).map(b => b.P)) / C.total * 100, por = {}; l.forEach(b => { por[b.k] = (por[b.k] || 0) + b.P; });
  const [mk, mp] = Object.entries(por).sort((a, b) => b[1] - a[1])[0];
  $('g-caj').hidden = false; $('c-lab').textContent = `Ganancia neta con ${eur(C.total)} en ${l.length === 1 ? '1 bono' : l.length + ' bonos'}`; $('c-big').textContent = eur(C.ganancia);
  $('c-dl').innerHTML = [['Rentabilidad neta anual', pct(C.neta)], ['Rentabilidad bruta media', pct(C.bruta)], ['Plazo medio', nf(C.plazo, 1, 0) + (C.plazo === 1 ? ' año' : ' años')], ['Si los tipos suben un punto hoy', sig(C.sube)], ['País con más peso', `${PAISES[mk].n}, ${pct(mp / C.total * 100, 0)}`], ['En otras monedas', pct(fuera, 0)]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('l-caj').innerHTML = '<span style="--k:var(--s1)">Cupones netos</span><span style="--k:var(--s2)">Bonos que vencen</span>'; caja(C);
}
function caja(C) {
  const h = $('g-caj'); if (!h.firstChild) { h.innerHTML = '<svg role="img" aria-label="Dinero que recibes cada año"></svg><div class="tip" hidden></div>'; graficas.caja = { ro: new ResizeObserver(() => graficas.caja.d()) }; graficas.caja.ro.observe(h.firstChild); }
  const svg = h.firstChild, tip = h.lastChild, n = C.cupon.length - 1;
  graficas.caja.d = () => {
    const W = svg.clientWidth, H = svg.clientHeight; if (!W) return; const M = Math.max(...C.cupon.map((x, j) => x + C.capital[j])), T = marcas(0, M, 4), hi = Math.ceil(M / T.s - 1e-9) * T.s || 1, Y = marcas(0, hi, Math.round(hi / T.s)).r, L = Math.max(...Y.map(y => nf0(y).length)) * 7.4 + 12, a = (W - L - 6) / n, w = Math.min(44, a * .7), py = y => H - 28 - y / hi * (H - 40), salto = Math.ceil(n / (W < 480 ? 6 : 12));
    svg.innerHTML = Y.map(y => `<line x1="${L}" x2="${W}" y1="${py(y)}" y2="${py(y)}" stroke="${y ? '#d3dcd7' : 'var(--eje)'}"/><text x="${L - 8}" y="${py(y) + 5}" text-anchor="end">${nf0(y)}</text>`).join('') + C.cupon.slice(1).map((c, j) => { const x = L + a * (j + .5), k = C.capital[j + 1], p = Math.max(0, c); return `<rect x="${x - w / 2}" y="${py(p)}" width="${w}" height="${py(0) - py(p)}" fill="var(--s1)"/>${k ? `<rect x="${x - w / 2}" y="${py(p + k)}" width="${w}" height="${Math.max(1, py(p) - py(p + k) - 2)}" fill="var(--s2)"/>` : ''}${j % salto === 0 ? `<text x="${x}" y="${H - 8}" text-anchor="middle">${n <= 6 && W > 400 ? 'Año ' : ''}${j + 1}</text>` : ''}<rect data-j="${j + 1}" x="${x - a / 2}" y="0" width="${a}" height="${H - 24}" fill="transparent"/>`; }).join('');
    svg.onpointermove = svg.onpointerdown = e => { const j = +e.target.dataset.j; tip.hidden = !j; if (!j) return; tip.innerHTML = `<b>Año ${j}</b><br>Cupones netos: ${eur(C.cupon[j])}<br>Bonos que vencen: ${eur(C.capital[j])}`; const x = L + a * (j - .5); tip.style.left = Math.max(0, Math.min(W - tip.offsetWidth, x > W / 2 ? x - tip.offsetWidth - w / 2 - 6 : x + w / 2 + 6)) + 'px'; };
    svg.onpointerleave = () => { tip.hidden = true; };
  }; graficas.caja.d();
}
const nf0 = x => Math.abs(x) >= 1e6 ? nf(x / 1e6, 2, 0) + ' M€' : nf(x, 0) + ' €';
const decimal = s => +s.slice(0, 4) + (+s.slice(5, 7) - 1) / 12;
function historico() {
  const k = est.pais, diario = est.de === 'dia' || est.de === 'tri', prima = est.ver === 'prima', serie = id => diario ? Object.fromEntries(DATOS.dia[id] || []) : DATOS.mes[id] || {};
  const ale = serie('DE'), pide = [k, est.ca, est.cb].filter((x, j, a) => x && a.indexOf(x) === j), hay = id => id !== 'UE' && (!diario || REAL.includes(id)) && !(prima && id === 'DE');
  const l = pide.filter(hay), falta = pide.filter(id => !hay(id) && !(prima && id === 'DE'));
  let M = diario ? [...new Set(l.flatMap(id => Object.keys(serie(id))))].sort() : claves(DATOS.mes.DE).filter(m => m >= est.de);
  if (diario) { const f = new Date(M.at(-1) || 0); f.setUTCMonth(f.getUTCMonth() - (est.de === 'dia' ? 12 : 3)); const a = f.toISOString().slice(0, 10); M = M.filter(m => m >= a); }
  const S = l.map(id => { const h = serie(id); return { n: PAISES[id].n, c: `var(--s${pide.indexOf(id) + 1})`, v: M.map(m => h[m] === undefined || prima && ale[m] === undefined ? null : h[m] - (prima ? ale[m] : 0)), f: v => prima ? nf(v, 2) + ' puntos' : pct(v) }; }).filter(s => s.v.some(v => v !== null));
  $('t-his').textContent = (prima ? 'Prima de riesgo frente a Alemania' : 'Rentabilidad a 10 años') + (diario ? est.de === 'dia' ? ', último año' : ', últimos tres meses' : ` desde ${est.de}`);
  const s = S.find(s => s.n === PAISES[k].n), dos = [];
  if (s) { const ok = s.v.map((v, j) => [v, M[j]]).filter(p => p[0] !== null), hi = ok.reduce((a, b) => b[0] > a[0] ? b : a), lo = ok.reduce((a, b) => b[0] < a[0] ? b : a), z = m => diario ? diaDe(m) + ' de ' + m.slice(0, 4) : mesDe(m); dos.push(`${s.n} está en ${s.f(ok.at(-1)[0])} (${z(ok.at(-1)[1])}). En este periodo, el máximo fue ${s.f(hi[0])} en ${z(hi[1])} y el mínimo, ${s.f(lo[0])} en ${z(lo[1])}.`); }
  if (falta.length) dos.push(`Sin histórico ${diario ? 'diario ' : ''}de ${falta.map(nom).join(' y ').replace(/ y (?=I)/, ' e ')}.`);
  $('d-his').textContent = dos.join(' '); leyenda('l-his', S); $('g-his').hidden = !S.length;
  if (!S.length) { $('tabla').innerHTML = ''; return; }
  const X = M.map(m => diario ? Date.parse(m) / 864e5 : decimal(m)), an = +est.de, paso = an === 2010 ? 2 : 1, tx = diario ? M.map((m, j) => j && m.slice(0, 7) !== M[j - 1].slice(0, 7) ? X[j] : null).filter(x => x !== null) : Array.from({ length: 40 }, (_, j) => an + j * paso).filter(x => x >= X[0] && x <= X.at(-1));
  lineas('g-his', X, S, { ejeX: x => diario ? MES[new Date(x * 864e5).getUTCMonth()].slice(0, 3) : String(x), ejeY: y => nf(y, 2, 0) + (prima ? '' : ' %'), tit: $('t-his').textContent + ': ' + S.map(s => s.n).join(', '), cabe: j => diario ? diaDe(M[j]) + ' de ' + M[j].slice(0, 4) : mesDe(M[j])[0].toUpperCase() + mesDe(M[j]).slice(1), desde0: !diario, marcasX: tx, limpio: diario });
  const tab = () => { if (!$('tabla').closest('details').open) return; $('tabla').innerHTML = `<thead><tr><th>${diario ? 'Día' : 'Mes'}</th>${S.map(s => `<th>${s.n}</th>`).join('')}</tr></thead><tbody>${M.map((m, j) => `<tr><td>${diario ? diaDe(m) + ' de ' + m.slice(0, 4) : mesDe(m)}</td>${S.map(s => `<td>${s.v[j] === null ? 'sin dato' : s.f(s.v[j])}</td>`).join('')}</tr>`).reverse().join('')}</tbody>`; };
  $('tabla').closest('details').ontoggle = tab; tab();
}

// ---- Eventos ----
const op = l => l.map(k => `<option value="${k}">${PAISES[k].n}${k === 'UE' ? ' (bonos comunes)' : ''}</option>`).join('');
$('pais').innerHTML = op(['UE', ...alfa]); $('ca').innerHTML = $('cb').innerHTML = '<option value="">Ninguno</option>' + op(alfa);
const pon = () => { for (const id of [...NUM, ...SEL]) $(id).value = est[id]; dibujaLineas(); pinta(); };
for (const id of NUM) $(id).addEventListener('input', () => { est[id] = $(id).value; pinta(); });
for (const id of SEL) $(id).addEventListener('change', () => { est[id] = $(id).value; pinta(); });
for (const id of ['p', 'y', 'g']) $('s-' + id).addEventListener('input', e => { est[id] = $(id).value = nf(+e.target.value, 1, 0).replace('−', '-'); pinta(); });
$('form').addEventListener('submit', e => e.preventDefault());
$('reset').addEventListener('click', () => { est = { ...BASE, car: est.car, vista: est.vista }; pon(); });
for (const id of ['g-media', 'g-peor']) $(id).addEventListener('click', e => { est.g = $('g').value = e.currentTarget.dataset.g.replace('.', ','); pinta(); });
$('copia').addEventListener('click', async () => { const b = $('copia'); try { await navigator.clipboard.writeText(resumen); b.textContent = 'Copiado'; } catch { b.textContent = 'No se pudo copiar'; } setTimeout(() => { b.textContent = 'Copiar resumen'; }, 1800); });
$('lineas').addEventListener('input', e => { const c = +e.target.dataset.c, j = +e.target.closest('.lin').dataset.j; est.car[j][c] = c === 0 ? e.target.value : c === 1 ? num(e.target.value, true) : Math.round(num(e.target.value)); guarda(); pintaCartera(); });
$('lineas').addEventListener('click', e => { const b = e.target.closest('[data-quita]'); if (b) { est.car.splice(+b.dataset.quita, 1); guarda(); dibujaLineas(); $('anade').focus(); } });
$('anade').addEventListener('click', () => { est.car.push(['ES', 5000, 5]); guarda(); dibujaLineas(); });
$('trae').addEventListener('click', () => { const p = num(est.p, true), y = Math.round(num(est.y)); est.car.push([est.pais, p > 0 ? p : 5000, y >= 1 && y <= 30 ? y : 10]); guarda(); dibujaLineas(); });
$('plantillas').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) { est.car = PLANT[b.dataset.t].map(x => [...x]); guarda(); dibujaLineas(); } });
document.querySelector('.rapido').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const id = b.dataset.p ? 'p' : 'y'; est[id] = $(id).value = nf(+(b.dataset.p || b.dataset.a)); pinta(); });
$('moneda').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { est.moneda = b.dataset.m; pinta(); } });
// El enlace lleva el país, el dinero y los años, para abrir el mismo cálculo
$('comparte').hidden = !/^https?:$/.test(location.protocol) || !!window.claude;
$('comparte').addEventListener('click', async () => {
  const b = $('comparte'), u = new URL(location.href); u.hash = ''; u.search = new URLSearchParams({ pais: est.pais, dinero: Math.round(num(est.p, true)) || 10000, anos: Math.round(num(est.y)) || 10 });
  const avisa = t => { b.textContent = t; setTimeout(() => { b.textContent = 'Compartir este cálculo'; }, 1800); };
  try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: 'Bonos de la UE', text: $('lab').textContent + ': ' + $('voz').textContent.split(': ').pop(), url: u.href }); else { await navigator.clipboard.writeText(u.href); avisa('Enlace copiado'); } } catch (e) { if (e.name !== 'AbortError') avisa('No se pudo compartir'); }
});
// Al publicar una versión nueva se conserva lo que había escrito
const arranca = d => {
  const g = { ...lee(), ...(d?.est || {}) }; for (const id of [...NUM, ...SEL]) if (typeof g[id] === 'string') est[id] = g[id];
  const q = new URLSearchParams(location.search);
  for (const [id, n] of Object.entries(CORTOS)) { const x = q.get(n); if (x && (id === 'pais' ? PAISES[x] : /^\d{1,9}$/.test(x))) est[id] = x; }
  if (g.moneda === 'todos') est.moneda = 'todos';
  if (!PAISES[est.pais]) est.pais = 'ES'; for (const c of ['ca', 'cb']) if (est[c] && !alfa.includes(est[c])) est[c] = BASE[c]; if (!['medio', 'mio'].includes(est.modo)) est.modo = 'medio'; if (!['2010', '2016', '2020', 'dia', 'tri'].includes(est.de)) est.de = '2010'; if (!['r', 'prima'].includes(est.ver)) est.ver = 'r'; if (VISTAS[g.vista]) est.vista = g.vista;
  if (Array.isArray(g.car)) est.car = g.car.filter(x => Array.isArray(x) && PAISES[x[0]]).slice(0, 12).map(([k, p, y]) => [k, Number(p) || 0, Number(y) || 0]); else est.car = BASE.car.map(x => [...x]);
  pintaTira();
  pon();
};
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ est }));
if (hot?.ready) hot.ready(arranca); else arranca(hot?.data);
// En la web publicada se piden los datos más recientes al abrir, cada 10 minutos y al volver a la pestaña; si falla, quedan los de datos.js
let pedido = 0;
const refresca = () => { pedido = Date.now(); return fetch('/api/datos').then(r => r.ok ? r.json() : null).then(x => { if (!x) return; fusiona(DATOS, x); calculaHoy(DATOS); pintaTira(); pinta();
  $('consulta').hidden = false; $('consulta').textContent = `Última consulta a los bancos centrales: ${new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}. Se repite cada 10 minutos; las cifras cambian cuando publican un día nuevo.`; }).catch(() => {}); };
if (/^https?:$/.test(location.protocol) && !window.claude) {
  const siToca = () => { if (!document.hidden && Date.now() - pedido >= 6e5) refresca(); };
  refresca(); setInterval(siToca, 6e4); document.addEventListener('visibilitychange', siToca);
}
}
