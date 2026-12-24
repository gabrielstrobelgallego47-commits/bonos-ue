// node actualizar.js: vuelve a escribir datos.js, la copia que usa la web cuando no puede consultar las fuentes.
const fs = require('fs'), path = require('path'), { reune } = require('./api/datos.js');
(async () => {
  const { d, fallos } = await reune('2024-12-01', '2010-01'); if (fallos) { console.error(fallos + ' fuentes han fallado: no se cambia nada.'); process.exit(1); }
  if (Object.keys(d.mes).length !== 27 || Object.keys(d.dia).length !== 7) throw new Error('Faltan países');
  const L = o => '{\n' + Object.entries(o).map(([k, v]) => `    ${k}: ${JSON.stringify(v)}`).join(',\n') + '\n  }';
  fs.writeFileSync(path.join(__dirname, 'datos.js'), `// Copia de los datos oficiales, generada con «node actualizar.js». En la web publicada, /api/datos trae los más recientes.
// dia: rentabilidad diaria a 10 años. mes: media mensual del BCE. curva: rentabilidad por plazo. euro: curva del euro a 10 años.
// fx: unidades de cada moneda por euro, media mensual. fxhoy: último cambio.
const DATOS = {
  dia: ${L(d.dia)},
  mes: ${L(d.mes)},
  curva: ${L(d.curva)},
  euro: ${JSON.stringify(d.euro)},
  fx: ${L(d.fx)},
  fxhoy: ${L(d.fxhoy)}
};
`);
  console.log('datos.js actualizado');
})();
