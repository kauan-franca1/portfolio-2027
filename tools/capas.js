/*
  As capas de jogo. Cada projeto tem uma folha inteira, como a que vai dentro da caixa: verso, lombada e frente.
  Medidas de um estojo de DVD (129 × 183 mm, lombada de 14 mm), a 4 pixels por milímetro.
*/
import { aceso, letra } from '../src/letras.js';
import { em } from '../src/projetos.js';

export const L = 516, A = 732, LOMBO = 56, E = 2, FAIXA = 58;
const TAU = Math.PI * 2, { sin, cos, floor, abs, min, max, hypot } = Math;
export const COR_FAIXA = { WEB: ['#1212ff', '#ffffff'], ERP: ['#ff2a0a', '#0a0503'], PYTHON: ['#fff000', '#0a0a05'] };
const novo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })] };
const sorte = s => () => (s = Math.imul(s ^ s >>> 15, 1 | s), s ^= s + Math.imul(s ^ s >>> 7, 61 | s), ((s ^ s >>> 14) >>> 0) / 4294967296);
const bayer = (x, y) => ([0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5][(y & 3) * 4 + (x & 3)] + .5) / 16;
const cinza = v => { const n = Math.round(max(0, min(1, v)) * 255); return `rgb(${n},${n},${n})` };
const rampa = (cores, v) => cores[max(0, min(cores.length - 1, floor(v * cores.length)))];

/* letras de bitmap */
export function bit(x, s, X, Y, e, cor, o = {}) {
  if (/[ÁÉÍÓÚÂÊÔÃÕÇÑ]/.test(s) && !o.puro) { // nos títulos a letra fica inteira e o acento sobe
    const b = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''), w = bit(x, b, X, Y, e, cor, { ...o, puro: 1 }), X0 = X - (o.meio ? w / 2 : o.direita ? w : 0), K = { '\u0301': ['..#', '.#.'], '\u0302': ['.#.', '#.#'], '\u0303': ['.#.#', '#.#.'], '\u0327': null };
    [...s].forEach((c, i) => { const k = c.normalize('NFD')[1]; if (!k) return; x.fillStyle = cor; if (K[k]) K[k].forEach((f, j) => [...f].forEach((q, a) => q == '#' && x.fillRect(X0 + (i * 6 + 1 + a) * e, Y + (j - 2.6) * e, e + .25, e + .25))); else { x.fillRect(X0 + (i * 6 + 2) * e, Y + 7 * e, e, e); x.fillRect(X0 + (i * 6 + 1) * e, Y + 8 * e, e * 1.6, e) } }); return w;
  }
  const ey = e * (o.alto || 1), w = (s.length * 6 - 1) * e; if (o.meio) X -= w / 2; if (o.direita) X -= w;
  if (o.sombra) for (let k = o.sombra[0]; k > 0; k -= e / 2) bit(x, s, X + k, Y + k, e, o.sombra[1], { alto: o.alto });
  x.fillStyle = cor;
  [...s].forEach((c, i) => { const k = letra(c); for (let b = 0; b < 8; b++) for (let a = 0; a < 5; a++) if (aceso(k, a, b)) { if (o.bola) { x.beginPath(); x.arc(X + (i * 6 + a + .5) * e, Y + (b + .5) * ey, e * .45, 0, TAU); x.fill() } else x.fillRect(X + (i * 6 + a) * e, Y + b * ey, e + .25, ey + .25) } });
  return w;
}
/* degradê em pontilhado */
function pontilha(x, X, Y, w, h, p, f, cores) {
  const n = cores.length - 1; for (let j = 0; j * p < h; j++) for (let i = 0; i * p < w; i++) { const v = f((i + .5) * p, (j + .5) * p, i, j); if (v == null) continue; const k = max(0, min(.9999, v)) * n, b = k | 0, c = cores[k - b > bayer(i, j) ? b + 1 : b]; if (c) { x.fillStyle = c; x.fillRect(X + i * p, Y + j * p, p + .25, p + .25) } }
}
const poli = (x, ps, cor) => { if (cor) x.fillStyle = cor; x.beginPath(); ps.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.fill() };
export const arch = (x, px, peso = 900, larg = 100, extra = '') => { x.font = `${extra} ${peso} ${px}px Archivo`; x.fontStretch = larg <= 65 ? 'extra-condensed' : larg <= 80 ? 'condensed' : larg >= 120 ? 'expanded' : 'normal' };
// recolore uma imagem pelo alfa
function tinge(img, cor, w, h) { const [c, y] = novo(w * E, h * E); y.imageSmoothingQuality = 'high'; y.drawImage(img, 0, 0, w * E, h * E); if (cor) { y.globalCompositeOperation = 'source-in'; y.fillStyle = cor; y.fillRect(0, 0, w * E, h * E) } return c }
function linhas(x, s, larg) { const o = []; let a = ''; for (const p of s.split(' ')) { const t = a ? a + ' ' + p : p; if (x.measureText(t).width > larg && a) { o.push(a); a = p } else a = t } if (a) o.push(a); return o }

const ARTE = {
  /* touro de frente, em facetas, escrito com os 47 códigos */
  nicho(x, l, d) {
    x.fillStyle = '#060302'; x.fillRect(0, 0, L, A);
    const C = 58, cw = L / C, ch = cw * 1.32, R = Math.ceil((A - FAIXA) / ch), k = 4, [c, t] = novo(C * k, R * k), S = C * k * .375, sy = S * cw / ch, cx = C * k / 2, cy = 236 / ch * k, r = sorte(4);
    t.fillStyle = '#000'; t.fillRect(0, 0, c.width, c.height);
    const esp = (ps, v, luz = .13) => { for (const s of [1, -1]) { t.fillStyle = v == 'olho' ? '#ff0000' : cinza(v + (s < 0 ? luz : -luz * .5)); t.beginPath(); ps.forEach((p, i) => t[i ? 'lineTo' : 'moveTo'](cx + s * p[0] * S, cy + p[1] * sy)); t.closePath(); t.fill() } };
    esp([[0, .05], [.42, -.02], [1.0, .36], [1.5, 1.0], [1.5, 1.9], [0, 1.9]], .13, .05); esp([[.42, -.02], [1.0, .36], [.7, .7], [.32, .3]], .24, .06);
    esp([[.32, -.34], [.62, -.31], [.88, -.12], [.64, -.02], [.40, -.10]], .40); esp([[.44, -.26], [.62, -.24], [.76, -.13], [.60, -.08]], .16);
    esp([[.18, -.60], [.40, -.68], [.52, -.46], [.28, -.34]], .52); esp([[.40, -.68], [.64, -.76], [.82, -.54], [.52, -.46]], .64); esp([[.64, -.76], [.80, -.92], [1.04, -.80], [.82, -.54]], .78); esp([[.80, -.92], [.85, -1.1], [1.02, -1.06], [1.04, -.80]], .9); esp([[.85, -1.1], [.78, -1.32], [1.02, -1.06]], 1);
    esp([[0, -.66], [.20, -.60], [.30, -.34], [.17, -.20], [0, -.12]], .6); esp([[0, -.66], [.09, -.63], [.1, -.4], [0, -.3]], .78);
    esp([[.30, -.36], [.43, -.22], [.38, -.08], [.15, -.21]], .24); esp([[.15, -.21], [.38, -.08], [.34, .18], [.23, .48], [.13, .42], [.15, .05]], .44); esp([[.30, .1], [.34, .18], [.23, .48], [.18, .44]], .28);
    esp([[0, -.12], [.17, -.20], [.15, .05], [.13, .42], [0, .46]], .86);
    esp([[.15, -.165], [.345, -.085], [.29, .0], [.18, -.045]], 'olho');
    esp([[0, .44], [.13, .40], [.27, .50], [.31, .68], [.21, .88], [0, .92]], .62); esp([[0, .72], [.21, .70], [.21, .88], [0, .92]], .4);
    for (const s of [1, -1]) { t.fillStyle = '#080808'; t.beginPath(); t.ellipse(cx + s * .15 * S, cy + .61 * sy, .06 * S, .055 * sy, s * .4, 0, TAU); t.fill() }
    t.lineWidth = .05 * S; t.strokeStyle = '#fff'; t.beginPath(); t.ellipse(cx, cy + .80 * sy, .13 * S, .15 * sy, 0, .12 * TAU, .38 * TAU); t.stroke();
    const p = t.getImageData(0, 0, c.width, c.height).data, texto = d.codigos.join(' ') + ' ', cores = ['#1c0f05', '#3d1f07', '#6b340a', '#a5510c', '#de7a12', '#ffa01e', '#ffc24a', '#ffe39a', '#fff8e2'];
    x.font = `700 ${ch * 1.06}px Courier Prime`; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let j = 0; j < R; j++) for (let i = 0; i < C; i++) {
      let v = 0, olho = 0; for (let b = 0; b < k; b++) for (let a = 0; a < k; a++) { const q = ((j * k + b) * c.width + i * k + a) * 4; p[q] > p[q + 1] + 80 ? olho++ : v += p[q + 1] / 255 } v /= k * k;
      const s = texto[(j * 61 + i) % texto.length];
      x.fillStyle = olho > 3 ? '#ff2a0a' : v > .02 ? rampa(cores, .1 + v * .9 + (r() - .5) * .07) : r() < .5 ? '#170c04' : '#241206';
      if (olho > 5) { x.fillRect(i * cw, FAIXA + j * ch, cw + .3, ch + .3); continue }
      if (v > .1) { const t = x.fillStyle; x.fillStyle = rampa(['#170b04', '#2b1405', '#552708', '#8f450a', '#c9680e', '#f08c18', '#ffb43c'], v * v * .95 + (r() - .5) * .05); x.fillRect(i * cw, FAIXA + j * ch, cw + .3, ch + .3); x.fillStyle = v > .5 ? '#2b1405' : t }
      x.fillText(s, (i + .5) * cw, FAIXA + (j + .56) * ch);
    }
    x.textAlign = 'left'; x.textBaseline = 'alphabetic'; const g = x.createLinearGradient(0, 486, 0, 560); g.addColorStop(0, '#06030200'); g.addColorStop(1, '#060302'); x.fillStyle = g; x.fillRect(0, 486, L, 250);
    bit(x, 'NICHO', L / 2, 500, 15.6, '#ffb43c', { bola: 1, meio: 1 }); bit(x, 'CAPITAL', L / 2, 618, 11, '#fff3d6', { bola: 1, meio: 1 });
  },

  /* o sol contra o rio */
  rios(x, l) {
    const r = sorte(11), X0 = 214, Y0 = 262, RS = 236;
    pontilha(x, 0, 0, L, 540, 6, (a, b) => { const q = hypot(a - X0, b - Y0) / RS; return q < 1 ? 1 - q * q * .52 : max(0, .40 - (q - 1) * 1.1) * (sin(Math.atan2(b - Y0, a - X0) * 14) > -.2 ? 1 : .55) }, ['#0a0308', '#6e0a0a', '#ff2a0a', '#ff8a1e', '#fff000']);
    // a cara do sol, em blocos
    const B = (cor, l) => { x.fillStyle = cor; l.forEach(([a, b, w, h]) => x.fillRect(X0 + a * 12, Y0 + b * 12, w * 12 + .3, h * 12 + .3)) };
    B('#2a0505', [[-9, -5, 2, 1], [-8, -4, 2, 1], [-7, -3, 3, 1], [-8, -2, 4, 2], [-7, 0, 2, 1], [3, -3, 3, 1], [5, -4, 2, 1], [6, -5, 2, 1], [3, -2, 4, 2], [4, 0, 2, 1], [-7, 4, 13, 1], [-6, 5, 11, 2], [-4, 7, 7, 1]]); B('#fff8d0', [[-7, -2, 1, 1], [5, -2, 1, 1], [-5, 5, 2, 1], [-1, 5, 2, 1], [3, 5, 1, 1]]);
    // chão rachado, em perspectiva
    const HZ = 432, F = y => (y - HZ) / (A - HZ); x.fillStyle = '#3a0f05'; x.fillRect(0, HZ, L, A); const M = []; for (let j = 0; j < 11; j++) { M[j] = []; const y = HZ + 4 + 190 * (j / 10) ** 1.7, z = .32 + 1.5 * j / 10; for (let i = 0; i < 17; i++) M[j][i] = [L / 2 + (i - 8 + (r() - .5) * .55) * 62 * z, y + (r() - .5) * 9 * z] }
    for (let j = 0; j < 10; j++) for (let i = 0; i < 16; i++) { const q = [M[j][i], M[j][i + 1], M[j + 1][i + 1], M[j + 1][i]], c = [q.reduce((s, p) => s + p[0], 0) / 4, q.reduce((s, p) => s + p[1], 0) / 4]; poli(x, q.map(p => [c[0] + (p[0] - c[0]) * .88, c[1] + (p[1] - c[1]) * .84]), ['#d4581a', '#b8430f', '#e8742a', '#a33a0e'][floor(r() * 4)]) }
    // o rio: nasce no horizonte e desce em curvas, com o leito seco dos lados
    const meio = y => 250 + sin(F(y) * 9.2 + .5) * (26 + 210 * F(y)), larg = y => 5 + 150 * F(y) ** 1.15, corre = (cor, f) => { x.fillStyle = cor; for (let y = HZ; y < 640; y += 3) { const w = f(larg(y), y); x.fillRect(meio(y) - w, y, w * 2, 3.3) } };
    corre('#2a0a04', w => w * 1.55 + 3); corre('#f0a050', w => w * 1.38); corre('#04041c', w => w + 5); corre('#1212ff', w => w);
    for (let y = HZ + 10; y < 640; y += 11 + 10 * F(y)) for (let k = 0; k < 3; k++) { const w = larg(y), a = meio(y) + (r() * 1.5 - .75) * w, e = 1 + 3.4 * F(y); bit(x, '~~', a - 6 * e, y - 3 * e, e, ['#8fa2ff', '#00e1ff', '#ffffff'][k]) }
    // régua do Rio Negro
    x.fillStyle = '#fff8ea'; x.fillRect(L - 40, 330, 40, 260); x.fillStyle = '#0a0308'; for (let i = 0; i < 27; i++) x.fillRect(L - 40, 330 + i * 9.7, i % 5 ? 12 : 24, 3); for (const [y, s] of [[380, '10'], [458, '23'], [496, '24']]) { x.fillStyle = '#ff2a0a'; x.fillRect(L - 40, y, 40, 18); bit(x, s, L - 32, y + 2, 2.4, '#fff') }
    // título de jogo de luta
    x.fillStyle = '#0a0308'; poli(x, [[0, 596], [L, 566], [L, A], [0, A]]);
    const T = (s, X, Y, px, a, b, w = 100) => { x.save(); x.translate(X, Y); x.transform(1, -.058, -.2, 1, 0, 0); arch(x, px, 900, w); x.lineJoin = 'round'; x.strokeStyle = b; x.lineWidth = 9; x.strokeText(s, 0, 0); x.fillStyle = a; x.fillText(s, 0, 0); x.restore() };
    T('EL NIÑO', 26, 678, 84, '#fff000', '#ff2a0a'); T('×', 398, 672, 116, '#ffffff', '#ff2a0a'); T(['RIOS DO BRASIL', 'RIVERS OF BRAZIL'][l], 30, 718, [40, 36][l], '#ffffff', '#1212ff', 125);
  },

  /* o lobo gravado e a lua lilás */
  dce(x, l, d) {
    x.fillStyle = '#211827'; x.fillRect(0, 0, L, A); const r = sorte(9), cx = 262, cy = 322, R = 226;
    for (let i = 0; i < 90; i++) bit(x, '.+*·'[floor(r() * 4)], r() * L, FAIXA + r() * 470, 2.4, ['#6a5691', '#9c86d8', '#f6f0e5'][floor(r() * 3)]);
    pontilha(x, cx - R - 48, cy - R - 48, R * 2 + 96, R * 2 + 96, 6, (a, b) => { const q = hypot(a - R - 48, b - R - 48) / R; return q < 1 ? 1 - max(0, q - .55) * .5 - .22 * max(0, sin(a * .021 + 1) * sin(b * .027 + 2)) : q < 1.2 ? .30 - (q - 1) * 1.5 : null }, [null, '#5b4390', '#bea5fc']);
    // morro escrito em mato
    const alto = a => 590 - 46 * sin((a + 60) / 200) - 12 * sin(a / 37); x.fillStyle = '#150e1a'; x.beginPath(); x.moveTo(0, A); for (let a = 0; a <= L; a += 6) x.lineTo(a, alto(a)); x.lineTo(L, A); x.fill();
    const h = 560, w = h * d.pelo.naturalWidth / d.pelo.naturalHeight, X = cx - w * .5, Y = 92; x.drawImage(tinge(d.pelo, '#f6f0e5', w, h), X, Y, w, h); x.drawImage(tinge(d.tinta, '#211827', w, h), X, Y, w, h);
    for (let k = 0; k < 420; k++) { const a = r() * L, b = alto(a) + r() * r() * 150 - 12; bit(x, "|/\\'YvV,"[floor(r() * 8)], a, b, 2.6, b > 640 ? '#4a3866' : r() < .3 ? '#bea5fc' : '#7a62ae') }
    const g = x.createLinearGradient(0, 600, 0, 660); g.addColorStop(0, '#150e1a00'); g.addColorStop(1, '#150e1a'); x.fillStyle = g; x.fillRect(0, 600, L, 140);
    const lw = 214, lh = lw * d.logo.naturalHeight / d.logo.naturalWidth; x.fillStyle = '#150e1a'; x.beginPath(); x.ellipse(L / 2, 652, 190, 88, 0, 0, TAU); x.fill(); x.drawImage(d.logo, L / 2 - lw / 2, 700 - lh, lw, lh);
  },

  /* o lobo da campanha gritando */
  boca(x, l, d) {
    const X0 = 418, Y0 = 218; x.fillStyle = '#a30f36'; x.fillRect(0, 0, L, A);
    for (let i = 0; i < 44; i++) { const a = i * TAU / 44; if (i % 2) continue; poli(x, [[X0, Y0], [X0 + cos(a) * 900, Y0 + sin(a) * 900], [X0 + cos(a + TAU / 44) * 900, Y0 + sin(a + TAU / 44) * 900]], '#ffc21e') }
    pontilha(x, 0, 0, L, 560, 6, (a, b) => { const q = hypot(a - X0, b - Y0); return q < 250 ? 1 - q / 250 : null }, [null, '#fff6d8', '#fff6d8']);
    // a plateia de olhos
    const tw = 330, th = tw * d.olhos.naturalHeight / d.olhos.naturalWidth; x.save(); x.beginPath(); x.moveTo(0, 520); for (let a = 0; a <= L; a += 86) x.quadraticCurveTo(a + 43, 474, a + 86, 520); x.lineTo(L, A); x.lineTo(0, A); x.clip(); for (let a = -80; a < L; a += tw) x.drawImage(d.olhos, a, 470, tw, th); x.restore();
    const w = 560, h = w * d.lobo.naturalHeight / d.lobo.naturalWidth; x.drawImage(d.lobo, -74, 74, w, h);
    const lw = 424, lh = lw * d.letreiro.naturalHeight / d.letreiro.naturalWidth, s = tinge(d.letreiro, '#1a050e', lw, lh); x.save(); x.translate(L / 2 + 4, 578); x.rotate(-.05); for (let a = 0; a < TAU; a += .4) x.drawImage(s, -lw / 2 + cos(a) * 11, -lh / 2 + sin(a) * 11 + 4, lw, lh); x.drawImage(tinge(d.letreiro, '#fff6e4', lw, lh), -lw / 2, -lh / 2, lw, lh); x.restore();
  },

  /* quinze telas, uma em alerta */
  monitor(x, l) {
    x.fillStyle = '#08080a'; x.fillRect(0, 0, L, A); const r = sorte(21), w = 164, h = 112, g = 6, p = 3;
    const onda = [(a, k) => sin(a * .3 + k), (a, k) => (a + k * 7 | 0) % 14 < 7 ? .7 : -.7, (a, k) => sin(a * .9 + k) * (a % 17 < 8 ? .9 : .15), (a, k) => ((a + k * 5) % 16) / 8 - 1, a => a % 19 == 9 ? 1 : a % 19 == 11 ? -.8 : 0];
    for (let i = 0; i < 15; i++) {
      const X = 6 + i % 3 * (w + g), Y = FAIXA + 8 + floor(i / 3) * (h + g), mal = i == 7, c = mal ? '#ff2a0a' : ['#9fb4c4', '#7f98aa', '#c2d2de'][i % 3];
      x.fillStyle = '#1d1e22'; x.fillRect(X, Y, w, h); x.fillStyle = mal ? '#ff2a0a' : '#0b1116'; x.fillRect(X + 6, Y + 6, w - 12, h - 12);
      if (mal) { bit(x, '!', X + w / 2 - 14, Y + 14, 11, '#0a0503'); continue }
      x.fillStyle = '#17232b'; for (let a = 0; a < 6; a++) x.fillRect(X + 6, Y + 6 + a * 17, w - 12, 1.5); const n = floor((w - 22) / p), f = onda[floor(r() * 5)], k = r() * 9; let y0 = null;
      if (i % 4 == 3) { for (let b = 0; b < 7; b++) { x.fillStyle = b == 2 ? '#e8eef2' : c; let a = b == 6 ? 9 : 0; while (a < n - 6) { const z = 3 + floor(r() * 9); x.fillRect(X + 12 + a * p, Y + 15 + b * 12, z * p, p * 2); a += z + 2; if (r() < .2) break } } }
      else { x.fillStyle = c; for (let a = 0; a < n; a++) { const y = Math.round(f(a, k) * 9), y1 = y0 ?? y; for (let b = min(y, y1); b <= max(y, y1); b++) x.fillRect(X + 11 + a * p, Y + 46 + b * p, p, p); y0 = y } }
      bit(x, String(i + 1).padStart(2, '0'), X + 12, Y + h - 25, 2, '#5d7382');
    }
    // luz vermelha no chão e a pessoa de costas
    pontilha(x, 0, 420, L, 312, 6, (a, b) => { const q = hypot((a - L / 2) * .75, b + 90) / 330; return q > 1 ? null : (1 - q) * .9 }, [null, null, '#ff2a0a55']);
    const corpo = c => { x.fillStyle = c; x.beginPath(); x.moveTo(96, A); x.bezierCurveTo(98, 610, 152, 588, 214, 572); x.lineTo(224, 540); x.lineTo(292, 540); x.lineTo(302, 572); x.bezierCurveTo(364, 588, 418, 610, 420, A); x.fill(); x.beginPath(); x.ellipse(258, 486, 56, 70, 0, 0, TAU); x.fill(); x.beginPath(); x.roundRect(188, 462, 30, 62, 12); x.roundRect(298, 462, 30, 62, 12); x.fill(); x.lineWidth = 13; x.strokeStyle = c; x.beginPath(); x.arc(258, 480, 63, Math.PI * 1.04, Math.PI * 1.96); x.stroke() };
    x.save(); x.translate(0, -5); corpo('#ff2a0a'); x.restore(); corpo('#08080a');
    x.fillStyle = '#08080a'; x.fillRect(0, 576, L, 160); if (l) { bit(x, 'INCIDENT', L / 2, 590, 10.4, '#fff', { meio: 1 }); bit(x, 'MONITOR', L / 2, 672, 6.4, '#ff2a0a', { meio: 1 }) } else { bit(x, 'MONITOR DE', L / 2, 586, 6, '#ff2a0a', { meio: 1 }); bit(x, 'OCORRÊNCIAS', L / 2, 650, 7.5, '#fff', { meio: 1 }) }
  },

  /* quebra-cabeça de etiquetas */
  nfe(x, l) {
    const V = '#c8ff00', K = '#0a0f02'; x.fillStyle = V; x.fillRect(0, 0, L, A);
    if (l) { bit(x, 'NF-e', 26, 80, 20, K); bit(x, 'XML', L - 26, 236, 7, K, { direita: 1 }) } else { bit(x, 'XML DA', 26, 76, 7, K); bit(x, 'NF-e', 26, 134, 20, K) }
    const X = 42, Y = 304, u = 36, w = 12, h = 11; x.fillStyle = K; x.fillRect(X - 10, Y - 10, w * u + 20, h * u + 20); x.fillStyle = V; x.fillRect(X - 5, Y - 5, w * u + 10, h * u + 30); x.fillStyle = K; x.fillRect(X, Y, w * u, h * u);
    x.fillStyle = '#24330a'; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) x.fillRect(X + i * u + u / 2 - 2, Y + j * u + u / 2 - 2, 4, 4);
    // cada etiqueta termina em ponta: < >
    const tag = (i, j, n, s, cor, tinta, vazia) => { const a = X + i * u, b = Y + j * u, z = n * u, q = [[a + 2, b + u / 2], [a + 15, b + 2], [a + z - 15, b + 2], [a + z - 2, b + u / 2], [a + z - 15, b + u - 2], [a + 15, b + u - 2]]; if (vazia) { x.strokeStyle = cor; x.lineWidth = 3; x.setLineDash([7, 6]); x.beginPath(); q.forEach((p, k) => x[k ? 'lineTo' : 'moveTo'](...p)); x.closePath(); x.stroke(); x.setLineDash([]) } else { poli(x, q, cor); const e = min(3.2, (z - 34) / (s.length * 6)); bit(x, s, a + z / 2, b + u / 2 - 3.6 * e, e, tinta, { meio: 1 }) } };
    [[0, 10, 4, 'cProd'], [4, 10, 4, 'xProd'], [8, 10, 4, 'qCom'], [0, 9, 5, 'vUnCom'], [5, 9, 3, 'uCom'], [8, 9, 4, 'vProd'], [0, 8, 4, 'CFOP'], [8, 8, 4, 'cEAN'], [0, 7, 3, 'CST'], [9, 7, 3, 'det']].forEach(([i, j, n, s], k) => tag(i, j, n, s, ['#c8ff00', '#8fc400', '#5f8a00'][k % 3], K));
    tag(4, 8, 4, '', '#ffffff', K, 1); for (let k = 0; k < 4; k++) pontilha(x, X + 4 * u + 6, Y + k * u * .8, 4 * u - 12, u * .8, 6, () => .12 + k * .17, [null, '#ffffff']); tag(4, 3.4, 4, 'NCM', '#ffffff', K);
    tag(0, .4, 4, 'cEAN', '#8fc400', K); tag(8, 1.8, 4, 'pICMS', '#5f8a00', K);
  },

  /* mapa de fases: 17 ilhas e um castelo */
  grafo(x, l) {
    const Z = '#1212ff', B = '#ffffff', Y = '#ff2a0a'; x.fillStyle = Z; x.fillRect(0, 0, L, A);
    const r = sorte(6); for (let k = 0; k < 130; k++) bit(x, '~', r() * L, FAIXA + r() * 540, 2.4, '#5a5aff');
    const N = { nat: [74, 546, '1,2,3'], fra: [196, 552, '1/2'], med: [330, 556, 'média'], int: [62, 450, '-1'], dec: [308, 484, '0,5'], alg: [180, 470, '2x+3'], por: [442, 536, '50%'], eq1: [250, 366, 'ax+b=0'], pro: [452, 436, 'P(A)'], sis: [84, 326, 'x+y=5'], eq2: [410, 316, 'x^2'], afi: [70, 226, 'f(x)'], qua: [442, 226, 'ax^2+c'], geo: [66, 128, 'ang'], are: [184, 140, 'A=bh'], pit: [312, 128, 'a^2+b^2'], tri: [446, 134, 'sen'] };
    if (l) N.med[2] = 'mean', N.tri[2] = 'sin', N.dec[2] = '0.5';
    const ponte = (a, b, cor) => { const [p, q] = [N[a], N[b]], n = floor(hypot(q[0] - p[0], q[1] - p[1]) / 13); x.fillStyle = cor; for (let i = 1; i < n; i++) x.fillRect(p[0] + (q[0] - p[0]) * i / n - 4, p[1] + 6 + (q[1] - p[1]) * i / n - 3, 8, 6) };
    for (const [a, b] of ['nat fra', 'nat int', 'fra dec', 'dec por', 'geo are', 'are pit', 'pit tri', 'sis afi', 'eq2 qua'].map(s => s.split(' '))) ponte(a, b, B); for (const [a, b] of ['int eq1', 'alg eq1', 'eq1 sis', 'eq1 eq2'].map(s => s.split(' '))) ponte(a, b, '#ffb3a6');
    const ilha = (X, Y0, a, h, c, topo) => { const b = a * .5; poli(x, [[X - a, Y0], [X, Y0 + b], [X + a, Y0], [X + a, Y0 + h], [X, Y0 + b + h], [X - a, Y0 + h]], Z); for (let j = 0; j < h + b; j += 3) for (let i = -a; i < a; i += 3) { const t = Y0 + b * (1 - abs(i) / a); if (j < h && bayer(i / 3 + 99 | 0, j / 3 | 0) < (i < 0 ? .8 : .34)) { x.fillStyle = c; x.fillRect(X + i, t + j, 3, 3) } } poli(x, [[X - a, Y0], [X, Y0 - b], [X + a, Y0], [X, Y0 + b]], topo) };
    for (const k in N) { const [X, Y0, s] = N[k]; if (k == 'eq1') continue; ilha(X, Y0, 31, 17, B, B); const w = s.length * 15; x.fillStyle = Z; x.fillRect(X - w / 2 - 4, Y0 - 43, w + 6, 24); bit(x, s, X, Y0 - 40, 2.5, B, { meio: 1 }) }
    { // o castelo
      const [X, Y0, s] = N.eq1; ilha(X, Y0, 88, 30, Y, Y); x.fillStyle = '#7a0c00'; const t = (a, w, h, d = 0) => { x.fillStyle = '#ffffff'; x.fillRect(X + a, Y0 - h - 6 + d, w, h); x.fillStyle = '#ffb3a6'; x.fillRect(X + a + w * .62, Y0 - h - 6 + d, w * .38, h); for (let i = 0; i < 3; i++) { x.fillStyle = '#fff'; x.fillRect(X + a - 2 + i * (w + 4) * .37, Y0 - h - 15 + d, (w + 4) * .24, 10) } };
      t(-50, 26, 58, 8); t(24, 26, 58, 8); t(-14, 28, 92, -4); t(-30, 60, 38, 14); x.fillStyle = '#7a0c00'; x.beginPath(); x.arc(X, Y0 + 8, 11, Math.PI, 0); x.rect(X - 11, Y0 + 8, 22, 14); x.fill(); x.fillRect(X - 4, Y0 - 78, 7, 14); x.fillStyle = Y; x.fillRect(X, Y0 - 128, 3, 26); poli(x, [[X + 3, Y0 - 128], [X + 28, Y0 - 120], [X + 3, Y0 - 112]], '#fff000'); x.fillStyle = Z; x.fillRect(X - 66, Y0 + 40, 132, 28); bit(x, s, X, Y0 + 44, 3.4, '#fff000', { meio: 1 });
    }
    x.fillStyle = Z; x.fillRect(0, 590, L, 150); x.fillStyle = B; for (let i = 0; i < L; i += 12) x.fillRect(i, 592, 6, 4);
    if (l) { bit(x, 'MATH', 24, 606, 13, B); bit(x, 'GRAPH', L - 24, 632, 4.6, '#fff000', { direita: 1 }) } else { bit(x, 'GRAFO DA', 24, 606, 4.4, '#fff000'); bit(x, 'MATEMÁTICA', L / 2, 640, 8, B, { meio: 1 }) }
  },

  /* a floresta: as letras de RISCO são os troncos */
  credito(x, l, d) {
    const K = '#120c02', D = l ? 74 : 0; x.fillStyle = '#ffc800'; x.fillRect(0, 0, L, A); const r = sorte(5);
    pontilha(x, 0, FAIXA, L, 520 + D, 6, (a, b) => { const q = hypot(a - 258, b - 190 - D) / 150; return q < 1 ? 1 : max(0, .55 - (q - 1) * .5) }, ['#ffc800', '#ffe14a', '#fffbe0']); x.save(); x.translate(0, D);
    x.strokeStyle = '#e0a800'; x.lineWidth = 7; x.beginPath(); x.arc(258, 248, 122, 0, TAU); x.stroke(); bit(x, ['R$', '$'][l], 258, 122, 9, '#e0a800', { meio: 1 });
    const planta = (t, X, Y, h, cor, ini = .26) => {
      x.strokeStyle = x.fillStyle = cor; x.lineCap = 'round'; const ramo = (n, px, py, ang, comp, prof) => {
        const qx = px + sin(ang) * comp, qy = py - cos(ang) * comp; x.lineWidth = max(1.3, Math.sqrt(n[0] / t[0]) * h * .036); x.beginPath(); x.moveTo(px, py); x.lineTo(qx, qy); x.stroke(); if (n.length == 2) { const s = h * .013 + 1.2; n[1] ? x.fillRect(qx - s, qy - s, s * 2, s * 2) : (x.lineWidth = 1.4, x.strokeRect(qx - s, qy - s, s * 2, s * 2)); return }
        const p = n[2][0] / n[0], ab = .62 - prof * .035; ramo(n[2], qx, qy, ang * .82 - ab * (1.15 - p * .6), comp * (.62 + p * .2), prof + 1); ramo(n[3], qx, qy, ang * .82 + ab * (.55 + p * .6), comp * (.82 - p * .2), prof + 1)
      }; ramo(t, X, Y, (r() - .5) * .1, h * ini, 0)
    };
    let k = 5; [[30, 470, 110, '#e2ae00'], [24, 520, 150, '#c08f00'], [22, 566, 190, '#8f6800'], [19, 612, 230, '#5a4000']].forEach(([n, y, h, c]) => { for (let i = 0; i < n && k < 100; i++) planta(d.arvores[k++], (i + .5 + (r() - .5) * .6) / n * (L + 40) - 20, y + (r() - .5) * 18, h * (.85 + r() * .3), c) });
    x.fillStyle = K; x.beginPath(); x.moveTo(0, A); x.lineTo(0, 612); for (let a = 0; a <= L; a += 12) x.lineTo(a, 616 + sin(a / 60) * 7 + r() * 4); x.lineTo(L, A); x.fill();
    const s = ['RISCO', 'RISK'][l], n = s.length, w = (L - 24) / n; [...s].forEach((c, i) => { const X = 12 + w * (i + .5); planta(d.arvores[i], X, 400, 268, K, .22); x.save(); arch(x, 100, 900, 62); const m = x.measureText(c), lw = m.actualBoundingBoxRight + m.actualBoundingBoxLeft, lh = m.actualBoundingBoxAscent; x.translate(X, 628); x.scale(w * .8 / lw, 238 / lh); x.fillStyle = K; x.fillText(c, -lw / 2 + m.actualBoundingBoxLeft, 0); x.restore() });
    // quem atravessa
    const H = ['..##..', '..##..', '.####.', '#.##.#', '#.##.#', '..##..', '.#..#.', '.#..#.', '##..##']; x.fillStyle = '#fffbe0'; H.forEach((f, j) => [...f].forEach((c, i) => c == '#' && x.fillRect(w * 2 + i * 4, 588 + j * 4, 4.2, 4.2))); x.restore();
    l ? bit(x, 'CREDIT', L / 2, 76, 12, K, { meio: 1 }) : bit(x, 'DE CRÉDITO', L / 2, 648, 8, '#ffc800', { meio: 1 });
  },
};

/* faixa da plataforma e rodapé, iguais em todas */
function moldura(x, p, l) {
  const [a, b] = COR_FAIXA[p.faixa]; x.fillStyle = a; x.fillRect(0, 0, L, FAIXA); bit(x, p.faixa, 18, 11, 5, b); bit(x, 'PAL-M', L - 18, 21, 2.5, b, { direita: 1 }); // o sistema de cor das TVs brasileiras
}
function selos(x, p, l, X, Y, cor, fundo) { // encolhem se não couberem antes do código de barras
  const T = p.selo.map(s => em(s, l)), g = min(2.2, (302 - T.length * 14 - (T.length - 1) * 5) / T.reduce((a, t) => a + t.length * 6 - 1, 0));
  for (const t of T) { const w = (t.length * 6 - 1) * g + 14; x.fillStyle = fundo; x.fillRect(X, Y, w, 28); bit(x, t, X + 7, Y + 14 - g * 3.6, g, cor); X += w + 5 }
}

/* código de barras de verdade (Code 128 B) com o nome do projeto */
const C128 = '212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ');
function barras(x, s, X, Y, w, h) { const v = [104, ...[...s].map(c => c.charCodeAt(0) - 32)]; v.push(v.reduce((a, n, i) => a + n * (i || 1), 0) % 103, 106); const g = v.map(n => C128[n]).join(''), u = w / [...g].reduce((a, n) => a + +n, 0); x.fillStyle = '#fff'; x.fillRect(X - 10, Y - 8, w + 20, h + 16); x.fillStyle = '#000'; let k = X;[...g].forEach((n, i) => { if (i % 2 == 0) x.fillRect(k, Y, n * u, h); k += n * u }) }

function verso(x, p, l, d) {
  const [a, b] = COR_FAIXA[p.faixa], tela = d['tela-' + p.capa]; x.fillStyle = '#0c0b0c'; x.fillRect(0, 0, L, A);
  x.fillStyle = a; x.fillRect(0, 0, L, FAIXA); bit(x, em(p.nome, l).toUpperCase(), 18, 21, min(3, (L - 36) / (em(p.nome, l).length * 6)), b);
  x.save(); x.beginPath(); x.rect(18, 76, L - 36, 292); x.clip(); // imagem: a tela do site, ou um pedaço grande da própria arte
  if (tela) { const w = L - 36, n = tela.naturalWidth - 18, h = w * tela.naturalHeight / n, e = max(1, 292 / h); x.drawImage(tela, 0, 0, n, tela.naturalHeight, 18 - w * (e - 1) / 2, 76, w * e, h * e) } else x.drawImage(d.frente, 0, (FAIXA + (p.capa == 'monitor' ? 126 : 10)) * E, L * E, 330 * E, 18, 76, L - 36, 330 * (L - 36) / L);
  x.restore(); x.fillStyle = '#fff'; arch(x, 34, 800, 76); let y = 412; for (const s of linhas(x, em(p.resumo, l).split('. ')[0].replace(/\.$/, '') + '.', L - 36)) { x.fillText(s, 18, y); y += 37 }
  const feito = p.detalhes.find(q => em(q[0], 0) == 'Feito com')[1]; arch(x, 21, 500, 76); x.fillStyle = '#b9b8b2'; y += 4; for (const s of linhas(x, em(feito, l), L - 36)) { x.fillText(s, 18, y); y += 26 }
  selos(x, p, l, 18, 676, b, a); barras(x, p.id, L - 178, 648, 150, 50);
}
function lombada(x, p, l) {
  const [a, b] = COR_FAIXA[p.faixa]; x.fillStyle = p.capa == 'nfe' ? '#c8ff00' : p.capa == 'credito' ? '#ffc800' : p.capa == 'grafo' ? '#1212ff' : p.capa == 'dce' ? '#211827' : p.capa == 'boca' ? '#a30f36' : '#0a0809'; x.fillRect(0, 0, LOMBO, A); x.fillStyle = a; x.fillRect(0, 0, LOMBO, FAIXA);
  bit(x, 'KF', LOMBO / 2, 18, 3, b, { meio: 1 }); const t = em(p.nome, l).toUpperCase(); x.save(); x.translate(LOMBO, FAIXA + 18); x.rotate(Math.PI / 2); const e = min(4.4, (A - FAIXA - 36) / (t.length * 6)); bit(x, t, 0, LOMBO / 2 - e * 3.6, e, ['nfe', 'credito'].includes(p.capa) ? '#0a0f02' : '#fff'); x.restore();
}

export function folha(p, l, d) {
  const [c, x] = novo((L * 2 + LOMBO) * E, A * E), [f, y] = novo(L * E, A * E); y.scale(E, E); y.imageSmoothingQuality = 'high'; x.imageSmoothingQuality = 'high';
  ARTE[p.capa](y, l, d); moldura(y, p, l); d.frente = f; x.save(); x.scale(E, E); verso(x, p, l, d); x.translate(L, 0); lombada(x, p, l); x.restore(); x.drawImage(f, (L + LOMBO) * E, 0);
  return c;
}
