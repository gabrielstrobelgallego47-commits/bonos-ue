// Nombre y moneda de cada emisor (sin m: paga en euros)
const PAISES = {
  ES: { n: 'España' }, DE: { n: 'Alemania' }, AT: { n: 'Austria' }, BE: { n: 'Bélgica' }, BG: { n: 'Bulgaria' }, CZ: { n: 'Chequia', m: 'corona checa' }, CY: { n: 'Chipre' }, HR: { n: 'Croacia' },
  DK: { n: 'Dinamarca', m: 'corona danesa' }, SK: { n: 'Eslovaquia' }, SI: { n: 'Eslovenia' }, EE: { n: 'Estonia' }, FI: { n: 'Finlandia' }, FR: { n: 'Francia' }, GR: { n: 'Grecia' }, HU: { n: 'Hungría', m: 'forinto' },
  IE: { n: 'Irlanda' }, IT: { n: 'Italia' }, LV: { n: 'Letonia' }, LT: { n: 'Lituania' }, LU: { n: 'Luxemburgo' }, MT: { n: 'Malta' }, NL: { n: 'Países Bajos' }, PL: { n: 'Polonia', m: 'esloti' }, PT: { n: 'Portugal' },
  RO: { n: 'Rumanía', m: 'leu' }, SE: { n: 'Suecia', m: 'corona sueca' }, UE: { n: 'Unión Europea' }
};
// Bonos comunes de la UE: última cifra comprobada a mano, curva a 10 años de bondScovery
const BONOS_UE = ['2026-12-23', 3.76];
