/*
  A fonte de bitmap do site. Cada letra tem 5 × 8 pontos: 7 de altura e uma linha para as pernas.
  São 8 dígitos em base 32, um por linha, de cima para baixo. O desenho ocupa uma casa de 6 × 8.
*/
const L = {
  '!': '44444040', '"': 'AAA00000', '#': 'AAVAVAA0', $: '4FKE5U40', '%': 'OP248J30', '&': 'CIK8LID0', "'": 'C4800000', '(': '24888420', ')': '84222480', '*': '04LEL400', '+': '044V4400', ',': '00000C48', '-': '000V0000', '.': '00000CC0', '/': '122488G0',
  0: 'EHJLPHE0', 1: '4C4444E0', 2: 'EH1248V0', 3: 'V2421HE0', 4: '26AIV220', 5: 'VGU11HE0', 6: '68GUHHE0', 7: 'V1248880', 8: 'EHHEHHE0', 9: 'EHHF12C0',
  ':': '0CC0CC00', ';': '0CC0C480', '<': '248G8420', '=': '00V0V000', '>': 'G84248G0', '?': 'EH124040', '@': 'EH1DLLE0',
  A: 'EHHVHHH0', B: 'UHHUHHU0', C: 'EHGGGHE0', D: 'UHHHHHU0', E: 'VGGUGGV0', F: 'VGGUGGG0', G: 'EHGNHHF0', H: 'HHHVHHH0', I: 'E44444E0', J: '72222IC0', K: 'HIKOKIH0', L: 'GGGGGGV0', M: 'HRLLHHH0', N: 'HPPLJJH0', O: 'EHHHHHE0', P: 'UHHUGGG0', Q: 'EHHHLID0', R: 'UHHUKIH0', S: 'FGGE11U0', T: 'V4444440', U: 'HHHHHHE0', V: 'HHHHHA40', W: 'HHHLLRH0', X: 'HHA4AHH0', Y: 'HHA44440', Z: 'V1248GV0',
  '[': 'E88888E0', '\\': 'G8842210', ']': 'E22222E0', '^': '4AH00000', _: '000000V0', '`': '84200000',
  a: '00E1FHF0', b: 'GGMPHHU0', c: '00EGGHE0', d: '11DJHHF0', e: '00EHVGE0', f: '698S8880', g: '00FHHF1E', h: 'GGMPHHH0', i: '40C444E0', j: '206222IC', k: 'GGIKOKI0', l: 'C44444E0', m: '00QLLHH0', n: '00MPHHH0', o: '00EHHHE0', p: '00UHHUGG', q: '00DJHF11', r: '00MPGGG0', s: '00EGE1U0', t: '88S88960', u: '00HHHJD0', v: '00HHHA40', w: '00HHLLA0', x: '00HA4AH0', y: '00HHHF1E', z: '00V248V0',
  '{': '24484420', '|': '44444440', '}': '84424480', '~': '008L2000',
  á: '24E1FHF0', à: '84E1FHF0', â: '4AE1FHF0', ã: 'DME1FHF0', é: '24EHVGE0', ê: '4AEHVGE0', í: '240C44E0', ó: '24EHHHE0', ô: '4AEHHHE0', õ: 'DMEHHHE0', ú: '24HHHJD0', ü: 'A0HHHJD0', ç: '00EGGHE4', ñ: 'DMMPHHH0',
  Á: '24EHVHH0', À: '84EHVHH0', Â: '4AEHVHH0', Ã: 'DMEHVHH0', É: '24VGUGV0', Ê: '4AVGUGV0', Í: '24E444E0', Ó: '24EHHHE0', Ô: '4AEHHHE0', Õ: 'DMEHHHE0', Ú: '24HHHHE0', Ç: 'EHGGGHE4', Ñ: 'DMHPLJH0',
  '°': 'CIIC0000', º: 'CIIC0U00', ª: 'C2EIF0V0', '·': '000C0000', '×': '00HA4AH0', '—': '000V0000', '→': '042V2400', '☞': '0OENEO00',
};
// sinais que ocupam a casa inteira, 6 × 8
const S = {
  '█': () => 1, '▀': (x, y) => y < 4, '▄': (x, y) => y > 3, '▌': x => x < 3, '▐': x => x > 2,
  '░': (x, y) => x % 2 == 0 && (y + x) % 4 == 0, '▒': (x, y) => (x + y) % 2 == 0, '▓': (x, y) => !(x % 2 == 0 && (y + x) % 4 == 0),
  '─': (x, y) => y == 3, '│': x => x == 2, '┼': (x, y) => y == 3 || x == 2, '╱': (x, y) => Math.abs(x - (7 - y) * .75) < .7, '╲': (x, y) => Math.abs(x - y * .75) < .7,
  '●': (x, y) => Math.hypot(x - 2.5, y - 3.5) < 2.7, '○': (x, y) => Math.abs(Math.hypot(x - 2.5, y - 3.5) - 2.3) < .55, '◆': (x, y) => Math.abs(x - 2.5) + Math.abs(y - 3.5) * .8 < 2.9, '▲': (x, y) => y > 0 && Math.abs(x - 2.5) < y * .42,
};
export const LC = 6, LA = 8, POR_LINHA = 16; // largura e altura da casa, casas por linha do atlas

const ordem = [' ']; for (let c = 33; c < 127; c++) ordem.push(String.fromCharCode(c));
for (const k of Object.keys(L)) if (!ordem.includes(k)) ordem.push(k);
ordem.push(...Object.keys(S));
const indice = new Map(ordem.map((c, i) => [c, i]));
export const letra = c => indice.get(c) ?? 0;
export const aceso = (i, x, y) => { const c = ordem[i]; if (S[c]) return S[c](x, y) ? 1 : 0; return x > 4 || !L[c] ? 0 : parseInt(L[c][y], 32) >> 4 - x & 1 };

// atlas de 16 × 16 casas, um byte por ponto
export function atlas() {
  const w = POR_LINHA * LC, h = POR_LINHA * LA, d = new Uint8Array(w * h);
  ordem.forEach((_, i) => { for (let y = 0; y < LA; y++) for (let x = 0; x < LC; x++) d[(Math.floor(i / 16) * LA + y) * w + i % 16 * LC + x] = aceso(i, x, y) * 255 });
  return { d, w, h };
}

/*
  Qual letra imita melhor um pedaço de imagem. A casa é cortada em 6 partes (2 × 3); cada parte tem 4 níveis de luz.
  A tabela responde às 4096 combinações com a letra de forma mais parecida, e é isso que dá contorno ao desenho em ASCII.
*/
const USADAS = ' .\'`,:;-_~^"=+*!|/\\()[]{}<>?icrstvxzLJTYVC7F1noeauOU0Q$XZ2&8%#@MWNBHKR';
export function tabela() {
  const forma = [...USADAS].map(c => { const i = letra(c), v = [0, 0, 0, 0, 0, 0]; for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) v[Math.min(2, Math.floor(y / 2.7)) * 2 + (x > 2 ? 1 : 0)] += aceso(i, x, y) / 8.6; return [i, v] });
  const d = new Uint8Array(4096);
  for (let n = 0; n < 4096; n++) {
    const p = [10, 8, 6, 4, 2, 0].map(b => (n >> b & 3) / 3 * .62); let melhor = 1e9;
    for (const [i, v] of forma) { let e = 0; for (let k = 0; k < 6; k++) e += (v[k] - p[k]) ** 2; if (e < melhor) { melhor = e; d[n] = i } }
  }
  return d; // 64 × 64
}
