// Función de Vercel: reúne los últimos datos oficiales. La copia se renueva cada 10 minutos y, si una fuente falla, la web usa lo que tenía.
//   Banco de España: España, cada día hábil. Bundesbank: Alemania, cada día hábil.
//   Riksbank (banco central de Suecia): Francia, Países Bajos, Finlandia, Dinamarca y Suecia, cada día hábil.
//   BCE: media mensual de los 27 países, curva de tipos del euro y divisas, cada día hábil.
const BCE = 'https://data-api.ecb.europa.eu/service/data/', BDE = 'https://app.bde.es/bierest/resources/srdatosapp/listaSeries?idioma=es&series=';
const BBK = 'https://api.statistiken.bundesbank.de/rest/data/BBSSY/D.REN.EUR..', RIKS = 'https://api.riksbank.se/swea/v1/Observations/';
const PLAZOS = [1, 2, 3, 5, 7, 10, 15, 20, 30], FX = { PL: 'PLN', CZ: 'CZK', HU: 'HUF', RO: 'RON', SE: 'SEK', DK: 'DKK' };
const ESP = { DPUDTES00U7: 1, DPUG0B1F0ZN: 3, DPUG0B1F0ZO: 5, DPUG0B1F0ZP: 10, DPUG0B1F0ZQ: 15, DPUG0B1F0ZR: 30 };
const ALE = { '000000WT0202': 2, '000000WT0505': 5, '000000WT7070': 7, '000000WT1010': 10, '000000WT1515': 15, '000000WT2020': 20, '000000WT3030': 30 };
const SUE = { FR: 'FRGVB10Y', NL: 'NLGVB10Y', FI: 'FIGVB10Y', DK: 'DKGVB10Y', SE: 'SEGVB10YC' };

const pide = async (url, tipo = 'text', headers = {}) => { const r = await fetch(url, { headers, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(url + ': ' + r.status); return r[tipo](); };
function tabla(csv, sep) {
  const [c, ...f] = csv.replace(/^\uFEFF/, '').trim().split(/\r?\n/), h = c.split(sep);
  return f.map(l => { const v = l.split(sep); return Object.fromEntries(h.map((k, i) => [k, v[i]])); }).filter(o => o.OBS_VALUE !== '' && Number.isFinite(+o.OBS_VALUE)).map(o => ({ ...o, v: +o.OBS_VALUE, f: o.TIME_PERIOD }));
}
const bce = async (serie, q) => tabla(await pide(`${BCE}${serie}?${q}&format=csvdata&detail=dataonly`), ',');
const porFecha = l => l.sort((a, b) => a[0] < b[0] ? -1 : 1);
const ultimos = s => { const p = Object.entries(s).filter(([, l]) => l.length).map(([y, l]) => [+y, l.at(-1)]), f = p.map(x => x[1][0]).sort().at(-1); return { f, p: p.filter(x => dias(x[1][0], f) <= 10).map(([y, x]) => [y, x[1]]).sort((a, b) => a[0] - b[0]) }; };
const dias = (a, b) => (Date.parse(b) - Date.parse(a)) / 864e5;

// desde: primer día (AAAA-MM-DD) de las series diarias; mes: primer mes de las mensuales
function fuentes(desde, mes) {
  const riks = Object.entries(SUE).map(([k, s]) => async () => ({ dia: { [k]: (await pide(RIKS + s + '/' + desde, 'json')).map(x => [x.date, x.value]) } }));
  return [
    async () => {
      const s = {}; for (const x of await pide(BDE + Object.keys(ESP) + '&rango=' + (dias(desde, new Date()) > 360 ? '36M' : '12M'), 'json')) s[ESP[x.serie]] = porFecha(x.fechas.map((f, i) => [f.slice(0, 10), x.valores[i]]).filter(p => Number.isFinite(p[1]) && p[0] >= desde));
      return { dia: { ES: s[10] }, curva: { ES: ultimos(s) } };
    },
    async () => {
      const s = {}; for (const o of tabla(await pide(`${BBK}${Object.keys(ALE).join('+')}.A?startPeriod=${desde}&detail=dataonly`, 'text', { accept: 'application/vnd.sdmx.data+csv;version=1.0.0' }), ';')) (s[ALE[o.BBK_SEIS_ISIN]] ??= []).push([o.f, o.v]);
      Object.values(s).forEach(porFecha); return { dia: { DE: s[10] }, curva: { DE: ultimos(s) } };
    },
    ...riks,
    async () => {
      const m = {}; for (const o of await bce('IRS/M..L.L40.CI.0000..N.Z', 'startPeriod=' + mes)) if (/^[A-Z]{2}$/.test(o.REF_AREA) && !['U2', 'GB'].includes(o.REF_AREA) && o.CURRENCY_TRANS !== 'BGN') (m[o.REF_AREA] ??= {})[o.f] = o.v;
      return { mes: m };
    },
    async () => {
      const s = {}; for (const o of await bce('YC/B.U2.EUR.4F.G_N_C.SV_C_YM.' + PLAZOS.map(p => `PY_${p}Y`).join('+'), 'lastNObservations=1')) s[+o.DATA_TYPE_FM.slice(3, -1)] = [[o.f, o.v]];
      return { curva: { EU: ultimos(s) } };
    },
    // Curva del euro a 10 años, para estimar los países que solo publican media mensual
    async () => ({ euro: porFecha((await bce('YC/B.U2.EUR.4F.G_N_C.SV_C_YM.SR_10Y', 'startPeriod=' + desde)).map(o => [o.f, +o.v.toFixed(4)])) }),
    async () => { const r = {}; for (const o of await bce(`EXR/M.${Object.values(FX).join('+')}.EUR.SP00.A`, 'startPeriod=' + mes)) (r[Object.keys(FX).find(k => FX[k] === o.CURRENCY)] ??= {})[o.f] = o.v; return { fx: r }; },
    async () => { const r = {}; for (const o of await bce(`EXR/D.${Object.values(FX).join('+')}.EUR.SP00.A`, 'lastNObservations=1')) r[Object.keys(FX).find(k => FX[k] === o.CURRENCY)] = [o.f, o.v]; return { fxhoy: r }; }
  ];
}
async function reune(desde, mes) {
  const r = await Promise.allSettled(fuentes(desde, mes).map(f => f())), d = { dia: {}, curva: {}, mes: {}, fx: {}, fxhoy: {}, euro: [] }; let fallos = 0;
  for (const x of r) { if (x.status === 'rejected') { fallos++; console.error(x.reason?.message || x.reason); continue; } for (const k in x.value) if (k === 'euro') d.euro = x.value.euro; else Object.assign(d[k], x.value[k]); }
  return { d, fallos, total: r.length };
}
module.exports = async (req, res) => {
  const hace = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10), { d, fallos, total } = await reune(hace(200), hace(200).slice(0, 7));
  res.setHeader('Cache-Control', fallos === total ? 'no-store' : fallos ? 's-maxage=120, stale-while-revalidate=600' : 's-maxage=600, stale-while-revalidate=600');
  res.status(fallos === total ? 502 : 200).json(d);
};
module.exports.reune = reune;
