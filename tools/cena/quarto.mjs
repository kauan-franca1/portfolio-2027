/*
  O quarto. Tudo é modelado aqui, menos o gato, que vem de gato.mjs.
  O papel de formulário desce da parede e vira chão; em cima dele, um rack de pé palito, a TV, as caixas de jogo e o resto.
*/
import { readFileSync } from 'node:fs';
import { Quaternion, Vector3 } from 'three';
import { Cena, ret, contorno } from './forma.mjs';
import { daArte } from './gato.mjs';

const PI = Math.PI, sin = Math.sin, cos = Math.cos;
let semente = 7; const sorte = (a = 0, b = 1) => { semente = (semente * 16807) % 2147483647; return a + (b - a) * semente / 2147483647 }; // sempre o mesmo quarto

// o que cada tipo de material desenha está no shader de src/quarto.js
export const TIPO = { liso: 0, madeira: 1, papel: 2, tapete: 3, capa: 4, etiqueta: 5, tela: 6, olho: 7, folha: 8, cupula: 9, pelo: 10, hora: 11, palha: 12, aceso: 13, frente: 14, chao: 15, emPe: 16, vinil: 17, disco: 18, estencil: 19, furos: 20, olhoGato: 21 };
export const PAPEL = { w: 3.4, topo: 3.5, z: -.82, r: .6, fim: 4.3 }; PAPEL.comp = PAPEL.topo - PAPEL.r + PI / 2 * PAPEL.r + PAPEL.fim - (PAPEL.z + PAPEL.r);
export const TELA = { w: .6, h: .45, y: .798, z: .045, funda: .02, bojo: .016 }; // o vidro da TV, com o centro em x = 0
export const LUZES = {
  estudio: { p: [-1.1, 3.3, 2.7], alvo: [.05, .35, 0], w: 2.4, h: 1.7 },
  cupula: { p: [1.24, 0, -.24], y0: 1.31, y1: 1.58, r0: .185, r1: .135, bulbo: 1.43 },
};
// nome, largura, altura (em pontos da folha de etiquetas); o desenho é feito em src/quarto.js
export const ETIQUETAS = { marca: [0, 0, 160, 32], cartao: [0, 40, 96, 128], carta: [176, 0, 300, 211], estencil: [0, 184, 160, 24], pasta: [176, 220, 400, 256], folha: [584, 0, 300, 200], verso: [584, 220, 300, 200] };

export const DISCOS = 9; // quantos vinis cabem na caixa
const CORES = ['#17171a', '#1d1d9e', '#3a2752', '#7d0b28', '#141416', '#9dbf10', '#1414c8', '#d9a400'], MEDIA = ['#2b1c10', '#a83c16', '#5a4a80', '#a8683a', '#262a2c', '#6d8a0c', '#2a2ee0', '#b48a10'];

export function quarto() {
  const c = new Cena, T = TIPO, m = (n, cor, tipo = 0, e) => c.material(n, cor, tipo, e);
  m('papel', '#dcdccb', T.papel); m('chao', '#24211e', T.chao); m('madeira', '#8a5a36', T.madeira); m('madeira-pe', '#8a5a36', T.emPe); m('fundo-rack', '#3a2618'); m('escuro', '#1c1b1a'); m('preto', '#0b0b0b');
  m('tv', '#8d8a82'); m('tv-frente', '#8d8a82', T.frente); m('tv-tras', '#4a4844'); m('tela', '#050505', T.tela); m('metal', '#a9a7a0'); m('palha', '#8f8f8c', T.palha);
  m('amarelo', '#e8b400'); m('branco', '#e9e6dc'); m('vermelho', '#d8281a'); m('osso', '#d6cfbd'); m('cinza', '#6b6863'); m('laranja', '#ff4a14'); m('cabo', '#242321');
  m('tapete', '#9c2a16', T.tapete); m('tapete-lado', '#6e1d10'); m('franja', '#d9ccb0'); m('pelo', '#4a4440', T.pelo); m('fio', '#f1eee6'); m('barro', '#a8532f'); m('terra', '#2b1c12'); m('caule', '#5b6b2e'); m('folha', '#3d6a2c', T.folha); m('fruta', '#a01024', T.olho);
  m('latao', '#a8823a'); m('bronze', '#4b5a45'); m('folha-sino', '#d33a2f'); m('cupula', '#efe6cf', T.cupula); m('bulbo', '#fff1d0', T.aceso, { luz: 2 }); m('led', '#ff2a10', T.aceso, { luz: 1 }); m('radio', '#5d1a1a'); m('hora', '#0b0606', T.hora);
  m('caneca', '#2036c8'); m('cafe', '#1e0f07'); m('carta', '#e4dcc6', T.etiqueta); m('pasta', '#d9cfb0'); m('etiqueta', '#d9cfb0', T.etiqueta); m('sulfite', '#e9e6dc', T.etiqueta); m('chinelo', '#2b52c9'); m('sola', '#e9e6dc');
  m('vitrola', '#1f35c4'); m('furos', '#1f35c4', T.furos); m('vinil', '#0c0c0d', T.vinil); m('caixote', '#c29a63', T.madeira, { n: 3 }); m('caixote-pe', '#b88f59', T.emPe); m('estencil', '#c29a63', T.estencil, { n: 3 }); for (let i = 0; i < DISCOS; i++) m('disco' + i, '#cfc8b8', T.disco, { media: '#6b6259', n: i });
  CORES.forEach((k, i) => m('caixa' + i, k, T.capa, { media: MEDIA[i], n: i }));
  const E = (k, [x, y, w, h] = ETIQUETAS[k]) => [x / 1024, y / 512, (x + w) / 1024, (y + h) / 512], vira = ([a, b, d, e]) => [a, e, d, b]; // a folha começa em cima

  const naSala = (p, { p: o, g }) => { const v = new Vector3(...p).applyQuaternion(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), g[1])); return [v.x + o[0], v.y + o[1], v.z + o[2]] }; // de dentro de um objeto para o quarto

  /* papel de formulário e o chão escuro em volta */
  const P = PAPEL, s1 = P.topo - P.r, s2 = s1 + PI / 2 * P.r;
  c.objeto('papel', () => c.pano(4, 110, (u, v) => { const s = (1 - v) * P.comp, x = (u - .5) * P.w; if (s < s1) return [x, P.topo - s, P.z]; if (s < s2) { const a = (s - s1) / P.r; return [x, P.r - P.r * sin(a), P.z + P.r - P.r * cos(a)] } return [x, 0, P.z + P.r + s - s2] }, { w: P.w, h: P.comp, m: 'papel', dens: .34, uv: (u, v) => [u, (1 - v) * P.comp] }));
  c.objeto('chao', () => c.pano(16, 16, (u, v) => [(u - .5) * 14, -.004, 6.5 - v * 11], { w: 14, h: 11, m: 'chao', dens: .035, uv: (u, v) => [(u - .5) * 14, 6.5 - v * 11] }));

  /* rack de pé palito */
  const R = { w: 1.76, d: .42, z: -.15, pe: .135, h: .295, e: .021 }, topo = R.pe + R.h;
  c.em({ p: [0, 0, R.z] }, () => {
    c.em({ p: [0, topo - R.e / 2, 0] }, () => c.caixa([R.w, R.e, R.d], { r: .004, m: 'madeira' })); c.em({ p: [0, R.pe + R.e / 2, 0] }, () => c.caixa([R.w, R.e, R.d], { r: .004, m: 'madeira' }));
    for (const s of [-1, 1]) c.em({ p: [s * (R.w - R.e) / 2, R.pe + R.h / 2, 0] }, () => c.caixa([R.e, R.h - 2 * R.e + .002, R.d], { r: .002, m: 'madeira-pe' }));
    c.em({ p: [0, R.pe + R.h / 2, -R.d / 2 + .008] }, () => c.caixa([R.w - 2 * R.e, R.h - 2 * R.e, .006], { r: 0, m: 'fundo-rack', dens: .6 }));
    for (const a of [-1, 1]) for (const b of [-1, 1]) c.em({ p: [a * (R.w / 2 - .11), R.pe + .004, b * (R.d / 2 - .07)], g: [-b * .16, 0, a * .16] }, () => { c.torno([[0, 0], [.019, 0, 1], [.0115, -R.pe + .012, 1], [.0118, -R.pe + .002, 1], [0, -R.pe + .002]], { m: 'madeira-pe', seg: 14, dens: .6 }); c.em({ p: [0, -R.pe + .0075, 0] }, () => c.torno([[0, .012], [.0124, .012, 1], [.0118, -.0045, 1], [0, -.0045]], { m: 'latao', seg: 14, dens: .4 })) });
  });

  /* TV de tubo, com as entradas de vídeo na frente */
  const L = { w: .78, h: .655, y: topo + .012 + .655 / 2, z: .07 }, dy = TELA.y - L.y;
  c.objeto('tv', () => c.em({ p: [0, L.y, L.z] }, () => {
    const q = (w, h, r, y = 0) => ret(w, h, r, 6, 0, y), F = [];
    F.push({ c: q(TELA.w, TELA.h, .017, dy), z: -.024 }, { c: q(.622, .472, .025, dy), z: -.005, m: 'preto', dens: .7 }, { c: q(.626, .476, .027, dy), z: -.0012, m: 'escuro', quina: false, dens: .7 }, { c: q(.632, .482, .03, dy), z: 0, m: 'escuro', quina: true, dens: .7 });
    F.push({ c: q(L.w - .024, L.h - .024, .03), z: 0, modo: 'plano', m: 'tv-frente', dens: 1 }); for (let i = 1; i <= 4; i++) { const t = i / 4 * PI / 2; F.push({ c: q(L.w - .024 + .024 * sin(t), L.h - .024 + .024 * sin(t), .03 + .012 * sin(t)), z: -.012 + .012 * cos(t), m: 'tv' }) }
    F.push({ c: q(L.w, L.h, .042), z: -.105, m: 'tv', quina: true }, { c: q(L.w - .03, L.h - .03, .034), z: -.105, modo: 'plano', m: 'tv', quina: true, dens: .4 }, { c: q(L.w - .03, L.h - .03, .034), z: -.15, m: 'tv-tras', dens: .5 }, { c: q(.56, .47, .06, -.02), z: -.36, m: 'tv-tras', dens: .4 }, { c: q(.50, .41, .06, -.03), z: -.47, m: 'tv-tras', dens: .4 });
    c.loft(F, { m: 'tv', tampa: [false, 'tv-tras'] });
    for (const x of [-.3, .3]) for (const z of [-.04, -.3]) c.em({ p: [x, -L.h / 2 - .006, z] }, () => c.caixa([.05, .014, .03], { r: .003, m: 'preto', dens: .4 }));
    // na faixa de baixo: marca, liga e desliga, botões e as três entradas
    c.em({ p: [0, dy - .272, .0012] }, () => c.caixa([.084, .0168, .0024], { r: .0008, faces: { '+z': 'etiqueta', '+x': 'cinza', '-x': 'cinza', '+y': 'cinza', '-y': 'cinza', dens: { '+z': 1.6 } }, uv: { '+z': vira(E('marca')) } }));
    c.em({ p: [-.318, -.268, 0], g: [PI / 2, 0, 0] }, () => c.torno([[0, .009], [.0105, .009], [.0125, .007, 1], [.0125, -.002]], { m: 'cinza', seg: 20, dens: 0 })); c.em({ p: [-.289, -.268, .001] }, () => c.caixa([.007, .0035, .003], { r: .001, m: 'led', dens: 0 }));
    for (let i = 0; i < 4; i++) c.em({ p: [-.235 + i * .03, -.268, .001] }, () => c.caixa([.021, .0085, .007], { r: .003, m: 'cinza', dens: 0 }));
    ['amarelo', 'branco', 'vermelho'].forEach((k, i) => c.em({ p: [.215 + i * .037, -.268, 0], g: [PI / 2, 0, 0] }, () => { c.torno([[.0, .034], [.0058, .034], [.0066, .032], [.0072, .006, 1], [.0072, .001]], { m: k, seg: 14, dens: 0 }); c.torno([[.0078, .0022], [.0112, .0022, 1], [.0116, .0002]], { m: k, seg: 18, dens: 0 }) }));
  }));
  c.objeto('tela', () => c.pano(28, 21, (u, v) => { const x = u * 2 - 1, y = v * 2 - 1; return [x * TELA.w / 2 * 1.012, TELA.y + y * TELA.h / 2 * 1.012, TELA.z + .0015 + TELA.bojo * (1 - x * x) * (1 - y * y) * .9 - .001] }, { w: TELA.w, h: TELA.h, m: 'tela', dens: 0 }));

  /* antena com palha de aço, em cima da TV */
  const tvTopo = L.y + L.h / 2;
  c.objeto('antena', () => c.em({ p: [.02, tvTopo, -.13] }, () => {
    c.torno([[0, .034], [.018, .033], [.034, .024], [.05, .006, 1], [.05, 0, 1], [0, 0]], { m: 'escuro', seg: 26, dens: .6 });
    for (const [s, x, y] of [[-1, -.27, .43], [1, .235, .47]]) { const a = [s * .012, .028, 0], p = k => [a[0] + (x - a[0]) * k, a[1] + (y - a[1]) * k, -.05 * k]; c.tubo([p(0), p(.55)], .0034, { m: 'metal', seg: 7, passos: 1, reto: true, dens: 0 }); c.tubo([p(.55), p(1)], .0023, { m: 'metal', seg: 7, passos: 1, reto: true, dens: 0 }); c.em({ p: p(1) }, () => c.torno([[0, .006], [.0045, .004], [.006, 0], [.0045, -.004], [0, -.006]], { m: 'metal', seg: 8, dens: 0 })) }
    c.em({ p: [.224, .452, -.048], g: [.2, 0, -.42], s: [1, 1.25, 1] }, () => { const n = 14, f = []; for (let i = 0; i <= n; i++) { const t = i / n * PI; f.push([Math.max(1e-9, sin(t) * .031), cos(t) * .031]) } c.torno(f, { m: 'palha', seg: 22, dens: 0, escala: (t, y) => 1 + .13 * sin(t * 3 + y * 130) + .09 * sin(t * 7 - y * 210) }) });
  }));

  /* em cima do rack, à esquerda: rádio-relógio, caneca e a carta */
  c.objeto('radio', () => c.em({ p: [-.748, topo + .043, -.13], g: [0, .26, 0] }, () => {
    c.caixa([.225, .08, .115], { r: .012, seg: 3, m: 'radio' }); c.em({ p: [-.022, .004, .0578] }, () => c.caixa([.150, .050, .003], { r: .001, m: 'preto', dens: .8 })); c.objeto('hora', () => c.em({ p: [-.022, .004, .0596] }, () => c.caixa([.142, .043, .0006], { r: 0, faces: { '+z': 'hora' }, uv: { '+z': [0, 0, 1, 1] }, dens: .6 })));
    for (let i = 0; i < 6; i++) c.em({ p: [.082, .024 - i * .0085, .0575] }, () => c.caixa([.036, .0032, .003], { r: .001, m: 'preto', dens: 0 })); for (let i = 0; i < 3; i++) c.em({ p: [-.06 + i * .034, .041, -.012] }, () => c.caixa([.024, .006, .014], { r: .002, m: 'osso', dens: 0 })); for (const x of [-.09, .09]) c.em({ p: [x, -.0415, 0] }, () => c.caixa([.02, .004, .08], { r: .001, m: 'preto', dens: .2 }));
  }));
  c.objeto('caneca', () => c.em({ p: [-.462, topo, -.135], g: [0, -2.2, 0] }, () => { c.torno([[.0375, .082], [.0375, .012, 1], [0, .012]].reverse().map(([r, y, q]) => [r, y, q]), { m: 'cafe', seg: 28, dens: .3 }); c.torno([[0, .064], [.0374, .064]].reverse(), { m: 'cafe', seg: 28, dens: .4 }); c.torno([[.0372, .064], [.0372, .096], [.0385, .0985], [.0405, .098], [.0412, .096], [.0412, .008], [.038, .001, 1], [0, .001]], { m: 'caneca', seg: 32, dens: .8 }); c.tubo([[.039, .078, 0], [.062, .08, 0], [.072, .055, 0], [.062, .028, 0], [.039, .025, 0]], .0055, { m: 'caneca', seg: 8, passos: 12, dens: 0 }) }));
  c.objeto('carta', () => c.em({ p: [-.527, topo + .001, -.052], g: [0, .10, 0] }, () => c.em({ p: [0, .0556, -.018], g: [-.30, 0, 0] }, () => c.caixa([.162, .114, .0032], { r: .0008, faces: { '+z': 'carta', '-z': 'branco', '+x': 'branco', '-x': 'branco', '+y': 'branco', '-y': 'branco', dens: { '-z': .3, '+z': 1.1 } }, uv: { '+z': vira(E('carta')) } }))), { eixo: [-.527, topo, -.052] });

  /* vitrola, à direita. O prato e o braço são peças soltas, para girar */
  const vi = { x: .645, z: -.15, w: .41, h: .080, d: .325, pe: .010 }, vt = topo + vi.pe + vi.h, prato = [vi.x - .045, vt, vi.z], pino = [vi.x + .153, vt, vi.z - .108];
  c.objeto('vitrola', () => c.em({ p: [vi.x, topo + vi.pe + vi.h / 2, vi.z] }, () => {
    c.caixa([vi.w, vi.h, vi.d], { r: .012, seg: 3, m: 'vitrola' }); c.em({ p: [0, vi.h / 2 + .0008, 0] }, () => c.caixa([vi.w - .024, .0026, vi.d - .024], { r: .0012, m: 'osso', dens: 1.1 }));
    for (const a of [-.165, .165]) for (const b of [-.125, .125]) c.em({ p: [a, -vi.h / 2 - vi.pe + .001, b] }, () => c.torno([[0, .0105], [.013, .0105], [.013, .001, 1], [0, 0]], { m: 'preto', seg: 14, dens: 0 }));
    c.em({ p: [-.058, -.001, vi.d / 2 + .0006] }, () => c.caixa([.252, .046, .0018], { r: .0008, m: 'furos', dens: .8 }));
    for (const [X, k, r] of [[.108, 'osso', .0125], [.156, 'laranja', .0125]]) c.em({ p: [X, -.001, vi.d / 2], g: [PI / 2, 0, 0] }, () => { c.torno([[0, .014], [r - .0015, .014], [r, .0125, 1], [r + .0008, .0004]], { m: k, seg: 22, dens: 0 }) });
    c.em({ p: [.153, vi.h / 2 + .002, -.108] }, () => c.torno([[0, .036], [.009, .036, 1], [.0095, .012, 1], [.021, .012], [.023, .010, 1], [.023, 0]], { m: 'metal', seg: 26, dens: 0 })); c.em({ p: [.1545, vi.h / 2 + .002, .040] }, () => c.torno([[0, .029], [.0032, .028], [.0032, 0]], { m: 'metal', seg: 10, dens: 0 }));
    c.em({ p: [.172, vi.h / 2 + .0022, .112] }, () => c.caixa([.022, .003, .044], { r: .001, m: 'cinza', dens: 0 })); c.em({ p: [.172, vi.h / 2 + .005, .103] }, () => c.caixa([.016, .006, .008], { r: .0015, m: 'laranja', dens: 0 }));
  }));
  c.objeto('prato', () => c.em({ p: prato }, () => {
    c.torno([[.1475, .0125], [.1500, .0110, 1], [.1500, .0035, 1], [.146, .002]], { m: 'metal', seg: 64, dens: 0 }); c.torno([[0, .0152], [.0500, .0152], [.1000, .0152], [.1475, .0152], [.1500, .0142, 1], [.1500, .0126]], { m: 'vinil', seg: 64, dens: 0 }); c.torno([[0, .0215], [.0024, .0205], [.0030, .0190], [.0030, .0145]], { m: 'metal', seg: 10, dens: 0 });
  }), { eixo: prato, gira: true });
  c.objeto('braco', () => c.em({ p: pino }, () => {
    c.tubo([[0, .0395, -.062], [0, .0395, 0], [.003, .0385, .070], [-.001, .0345, .130], [-.011, .0300, .186]], .0030, { m: 'metal', seg: 8, passos: 22, dens: 0 }); c.em({ p: [0, .0395, -.052], g: [PI / 2, 0, 0] }, () => c.torno([[0, .0125], [.0135, .0125], [.0148, .011, 1], [.0148, -.011, 1], [.0135, -.0125], [0, -.0125]], { m: 'escuro', seg: 22, dens: 0 }));
    c.em({ p: [0, .0395, 0] }, () => c.caixa([.018, .013, .022], { r: .003, m: 'cinza', dens: 0 })); c.em({ p: [-.0125, .0285, .200], g: [.10, -.28, 0] }, () => { c.caixa([.0145, .0045, .034], { r: .0015, m: 'escuro', dens: 0 }); c.em({ p: [0, -.0062, .006] }, () => c.caixa([.0115, .0080, .017], { r: .0012, m: 'laranja', dens: 0 })); c.tubo([[.006, .001, .012], [.0125, .003, .017], [.016, .006, .018]], .0009, { m: 'metal', seg: 5, passos: 5, dens: 0 }) });
  }), { eixo: pino, leve: true });

  /* caixote de feira com os discos em pé, no chão, embaixo da luminária */
  const cq = { p: [1.215, 0, .375], g: [0, -.40, 0], w: .368, d: .372, e: .009, lado: .315 }, naCaixa = p => naSala(p, cq);
  c.objeto('caixote', () => c.em(cq, () => {
    const tabua = (p, [w, h, d], m = 'caixote', dens = .8) => c.em({ p }, () => c.caixa([w, h, d], { r: .0012, seg: 1, m, dens })), X = cq.w / 2, Z = cq.d / 2, P = .020;
    for (const a of [-1, 1]) for (const b of [-1, 1]) tabua([a * (X - cq.e - P / 2), .110, b * (Z - cq.e - P / 2)], [P, .212, P], 'caixote-pe', .6);
    for (let i = 0; i < 4; i++) tabua([0, .0095, -Z + .050 + i * .0905], [cq.w - .004, .008, .078]);
    for (const a of [-1, 1]) for (let i = 0; i < 3; i++) tabua([a * (X - cq.e / 2), .042 + i * .073, 0], [cq.e, .058, cq.d - 2 * cq.e]);
    for (let i = 0; i < 3; i++) tabua([0, .042 + i * .073, -Z + cq.e / 2], [cq.w, .058, cq.e]);
  }), { eixo: cq.p, giro: cq.g[1], meia: [cq.w / 2, .17, cq.d / 2] });
  c.objeto('caixote-frente', () => c.em(cq, () => { for (let i = 0; i < 2; i++) c.em({ p: [0, .042 + i * .073, cq.d / 2 - cq.e / 2] }, () => { c.caixa([cq.w, .058, cq.e], i ? { r: .0012, seg: 1, faces: { '+z': 'estencil', '-z': 'caixote', '+x': 'caixote', '-x': 'caixote', '+y': 'caixote', '-y': 'caixote' } } : { r: .0012, seg: 1, m: 'caixote' }); for (const a of [-1, 1]) for (const y of [-.014, .014]) c.em({ p: [a * (cq.w / 2 - .018), y, cq.e / 2 - .0004], g: [PI / 2, 0, 0] }, () => c.torno([[0, .0012], [.0022, .0009], [.0026, 0]], { m: 'cinza', seg: 7, dens: 0 })) }) }), { leve: true });
  c.copias(DISCOS, i => { const b = [sorte(-.004, .004), .0140 + sorte(0, .005), .118 - i * .0295], tomba = -.155 + sorte(-.018, .018), M = 'disco' + i; c.objeto(M, () => c.em(cq, () => c.em({ p: b, g: [tomba, 0, sorte(-.010, .010)] }, () => c.em({ p: [0, cq.lado / 2, 0] }, () => c.caixa([cq.lado, cq.lado, .0040], { r: .0006, seg: 1, faces: { '+x': M, '-x': M, '+y': M, '-y': M, '+z': M, '-z': M, dens: { '-z': .35, '+x': .5, '-x': .5, '+y': .6, '-y': .2 } }, uv: { '+z': [0, 0, 1, 1], '-z': [2, 0, 3, 1], '+x': [4, 0, 5, 1], '-x': [4, 0, 5, 1], '+y': [4, 0, 5, 1], '-y': [4, 0, 5, 1] } })))), { eixo: naCaixa(b), giro: cq.g[1], tomba, meia: [cq.lado / 2, cq.lado / 2, .004] }) });

  /* as oito caixas de jogo e a pasta, na prateleira */
  const cx = { w: .150, h: .150 * 732 / 516, d: .0163 }, base = R.pe + R.e; let x = -.778;
  for (let i = 0; i < 8; i++) { const p = [x + cx.w / 2, base + cx.h / 2 + .0005, .028 + sorte(-.004, .004)], g = [0, sorte(-.07, .07), 0]; c.objeto('caixa' + i, () => c.em({ p, g }, () => c.caixa([cx.w, cx.h, cx.d], { r: .0022, m: 'caixa' + i, faces: Object.fromEntries(['+x', '-x', '+y', '-y', '+z', '-z'].map(f => [f, 'caixa' + i]).concat([['dens', { '-z': .4, '-x': .7, '+x': .7 }]])), uv: { '+z': [572 / 1088, 0, 1, 1], '-z': [0, 0, 516 / 1088, 1], '-x': [516 / 1088, 0, 572 / 1088, 1], '+x': [2, 0, 3, 1], '+y': [2, 0, 3, 1], '-y': [2, 0, 3, 1] } })), { eixo: p, giro: g[1], meia: [cx.w / 2, cx.h / 2, cx.d / 2] }); x += .1575 }
  const pw = .292, ph = .196, pp = [x + .004 + pw / 2, base, .012]; const aba = contorno([[-pw / 2, 0], [pw / 2, 0], [pw / 2, ph], [-pw / 2 + .125, ph], [-pw / 2 + .108, ph + .018], [-pw / 2 + .012, ph + .018], [-pw / 2, ph + .008]]);
  c.objeto('pasta', () => c.em({ p: pp, g: [0, -.05, 0] }, () => {
    c.em({ p: [0, 0, -.006] }, () => c.chapa(aba, .0032, { r: .0008, m: 'pasta', dens: .8 })); [[-.008, .012, -.0028, 'folha'], [.010, -.008, -.0006, 'verso'], [0, .004, .0016, 'folha']].forEach(([X, r, z, e]) => c.em({ p: [X, ph / 2 + .008, z], g: [0, 0, r] }, () => c.caixa([.262, .175, .0012], { r: 0, faces: { '+z': 'sulfite', '-z': 'sulfite', '+x': 'sulfite', '-x': 'sulfite', '+y': 'sulfite', '-y': 'sulfite', dens: { '+z': .5, '-z': .15, '+x': .3, '-x': .3, '+y': .3, '-y': .3 } }, uv: { '+z': vira(E(e)), '-z': [0, 0, 0, 0], '+x': [0, 0, 0, 0], '-x': [0, 0, 0, 0], '+y': [0, 0, 0, 0], '-y': [0, 0, 0, 0] } })));
  }), { eixo: pp, meia: [pw / 2, ph / 2 + .01, .01] });
  c.objeto('pasta-frente', () => c.em({ p: pp, g: [0, -.05, 0] }, () => c.em({ p: [0, ph * .46, .0052] }, () => c.caixa([pw, ph * .92, .0032], { r: .0008, faces: { '+z': 'etiqueta', '-z': 'pasta', '+x': 'pasta', '-x': 'pasta', '+y': 'pasta', '-y': 'pasta', dens: { '-z': .3 } }, uv: { '+z': vira(E('pasta')) } }))), { eixo: pp });

  /* tapete */
  const tp = { x: -.02, z: .74, w: 1.98, d: .98, h: .010 };
  c.em({ p: [tp.x, tp.h / 2, tp.z] }, () => { c.caixa([tp.w, tp.h, tp.d], { r: .004, faces: { '+y': 'tapete', '+x': 'tapete-lado', '-x': 'tapete-lado', '+z': 'tapete-lado', '-z': 'tapete-lado', dens: { '+y': .8, '+x': .4, '-x': .4, '+z': .4, '-z': .4 } }, uv: { '+y': [0, 0, 1, 1] } });
    for (const s of [-1, 1]) { const Rf = c.retalho(.5), M = c.mat('franja'); for (let i = 0; i < 76; i++) { const z0 = -tp.d / 2 + .008 + i / 75 * (tp.d - .016), w = .0042, a = sorte(-.35, .35), n = 3, id = []; for (let k = 0; k <= n; k++) { const t = k / n, X = s * (tp.w / 2 - .003 + t * .052), Z = z0 + a * t * t * .03, y = -.001 - .0025 * t; for (const l of [-1, 1]) id.push(c.v(X, y, Z + l * w * (1 - .35 * t), 0, 1, 0, 0, 0, X, Z + l * w, Rf, M)) } for (let k = 0; k < n; k++) { const o = k * 2; if (s > 0) { c.t(id[o], id[o + 1], id[o + 3]); c.t(id[o], id[o + 3], id[o + 2]) } else { c.t(id[o], id[o + 3], id[o + 1]); c.t(id[o], id[o + 2], id[o + 3]) } } } } });

  /* console sem marca, cartão de memória e controle */
  const cs = { p: [.545, tp.h, .60], g: [0, -.30, 0] }, deita = [-PI / 2, 0, 0];
  c.objeto('console', () => c.em(cs, () => {
    for (const a of [-.11, .11]) for (const b of [-.07, .07]) c.em({ p: [a, .003, b] }, () => c.torno([[0, .003], [.009, .003, 1], [.009, -.003, 1], [0, -.003]], { m: 'preto', seg: 10, dens: 0 }));
    c.em({ p: [0, .036, 0], g: deita }, () => c.chapa(ret(.31, .225, .036, 8), .060, { r: .009, seg: 4, m: 'osso', dens: 1.25 }));
    c.em({ p: [-.032, .066, -.004] }, () => c.torno([[0, .0036], [.0215, .0036, 1], [.0225, .0018, 1], [.0245, .0018, 1], [.0255, .0036, 1], [.050, .0036], [.0785, .0036], [.0800, .0030], [.0806, .0018, 1], [.0806, .0002]], { m: 'osso', seg: 56, dens: 0 }));
    for (const [z, k] of [[-.05, 'cinza'], [-.018, 'laranja']]) c.em({ p: [.108, .066, z] }, () => c.torno([[0, .004], [.0095, .004], [.0110, .0028], [.0115, .0012, 1], [.0115, .0002]], { m: k, seg: 24, dens: 0 })); c.em({ p: [.108, .0665, .022] }, () => c.caixa([.004, .002, .012], { r: .0008, m: 'led', dens: 0 }));
    c.em({ p: [0, .036, .1115] }, () => c.caixa([.232, .031, .005], { r: .0015, m: 'escuro', dens: .8 })); for (const X of [-.084, .032]) c.em({ p: [X, .0415, .1135] }, () => c.caixa([.052, .0105, .003], { r: .0008, m: 'preto', dens: 0 })); for (const X of [-.028, .088]) c.em({ p: [X, .0365, .1135], g: [PI / 2, 0, 0] }, () => c.torno([[0, .0022], [.0068, .0022], [.0082, .0015, 1], [.0082, .0002]], { m: 'preto', seg: 16, dens: 0 }));
    c.em({ p: [.088, .0365, .115], g: [PI / 2, 0, 0] }, () => c.torno([[.0, .022], [.0045, .022], [.0072, .018], [.0076, 0]], { m: 'cabo', seg: 14, dens: 0 }));
  }));
  c.objeto('cartao', () => c.em(cs, () => c.em({ p: [-.084, .0415, .139] }, () => c.caixa([.047, .0086, .056], { r: .0016, faces: { '+y': 'etiqueta', '+x': 'laranja', '-x': 'laranja', '+z': 'laranja', '-z': 'laranja', '-y': 'laranja', dens: { '+y': 1.8 } }, uv: { '+y': vira(E('cartao')) } }))), { eixo: cs.p, giro: cs.g[1] });
  const ct = { p: [.155, tp.h, .93], g: [0, .42, 0] }, forma = contorno([...Array(56)].map((_, i) => { const t = i / 56 * 2 * PI, e = (v, k) => Math.sign(v) * Math.abs(v) ** k; return [e(cos(t), .82) * .084, e(sin(t), .74) * .0465 * (1 + .17 * cos(2 * t))] }));
  c.objeto('controle', () => c.em(ct, () => {
    c.em({ p: [0, .015, 0], g: deita }, () => c.chapa(forma, .026, { r: .010, seg: 4, m: 'osso', dens: 1.25 })); for (const [a, b] of [[.031, .0105], [.0105, .031]]) c.em({ p: [-.046, .0295, -.002] }, () => c.caixa([a, .0065, b], { r: .0018, m: 'cinza', dens: 0 }));
    for (const [a, b] of [[0, -.0135], [.0135, 0], [0, .0135], [-.0135, 0]]) c.em({ p: [.046 + a, .028, -.002 + b] }, () => c.torno([[0, .0044], [.0045, .0042], [.0062, .0026, 1], [.0062, .0002]], { m: 'laranja', seg: 18, dens: 0 })); for (const a of [-.009, .009]) c.em({ p: [a, .028, .008], g: [0, .5, 0] }, () => c.caixa([.010, .003, .0042], { r: .0012, m: 'cinza', dens: 0 }));
  }));
  const chao = tp.h + .0026, port = naSala([.088, .0365, .137], cs), sai = naSala([0, .016, -.042], ct);
  c.tubo([sai, naSala([.004, .012, -.075], ct), [.245, chao, .78], [.36, chao, .735], [.40, chao, .82], [.33, chao, .90], [.30, chao + .005, .84], [.38, chao, .775], [.50, chao, .80], [port[0] + .035, chao + .004, port[2] + .05], [port[0] + .004, port[1] - .005, port[2] + .022], port], .0026, { m: 'cabo', seg: 7, passos: 96, dens: 0 });
  // os três fios do vídeo, do console até a frente da TV
  const tras = naSala([.04, .035, -.113], cs); ['amarelo', 'branco', 'vermelho'].forEach((k, i) => { const X = .215 + i * .037, y = L.y - .268, f = (i - 1) * .007; c.tubo([[X, y, L.z + .034], [X, y - .004, L.z + .052], [X + .006, y - .05, L.z + .066], [.268 + f, y - .19, L.z + .050], [.275 + f, .115, L.z + .058], [.29 + f, .020, L.z + .075], [.36 + f, .0045, .24 + f], [.45 + f, chao, .36 + f * .5], [.56 + f, chao, .415], [tras[0] + .01 + f, chao + .006, tras[2] - .05], [tras[0] + f * .9, tras[1], tras[2]]], .0022, { m: i == 1 ? 'branco' : k, seg: 6, passos: 84, dens: 0 }) });

  /* guaraná no vaso: o fruto maduro abre e parece um olho */
  const olhos = [];
  c.objeto('planta', () => c.em({ p: [-1.27, 0, -.20] }, () => {
    c.torno([[.112, .222], [.120, .252], [.128, .256], [.150, .256, 1], [.152, .216, 1], [.139, .210], [.108, .004, 1], [0, .004]], { m: 'barro', seg: 36 }); c.torno([[0, .230], [.117, .226]].reverse(), { m: 'terra', seg: 30, dens: .5 });
    const eixo = new Vector3, folha = (p, dir, comp, larg, cai) => { // um folíolo: nervura que cai e abas em V
      eixo.set(...dir).normalize(); const lado = new Vector3(0, 1, 0).cross(eixo).normalize(), cima = eixo.clone().cross(lado).normalize(), giro = sorte(-.35, .35); lado.applyAxisAngle(eixo, giro); cima.applyAxisAngle(eixo, giro);
      const f = (u, v) => { const s = u * 2 - 1, w = larg * sin(PI * Math.min(1, v * .96 + .02) ** .72) ** .9 * (1 - .12 * v), d = v * comp, y = -cai * v * v * comp + Math.abs(s) * w * .28 + .012 * sin(v * 9 + s) * Math.abs(s); return [p[0] + eixo.x * d + lado.x * s * w + cima.x * y, p[1] + eixo.y * d + lado.y * s * w + cima.y * y - cai * .4 * v * v * comp, p[2] + eixo.z * d + lado.z * s * w + cima.z * y] };
      c.pano(4, 7, f, { w: larg * 2, h: comp, m: 'folha', dens: 0, dupla: true, esp: .0004, uv: (u, v) => [u, v] });
    };
    const composta = (p, a, sobe, t) => { const d = [cos(a) * cos(sobe), sin(sobe), sin(a) * cos(sobe)], n = [p[0] + d[0] * t * .75, p[1] + d[1] * t * .75 + .01, p[2] + d[2] * t * .75], q = [p[0] + d[0] * t * 1.35, p[1] + d[1] * t * 1.25, p[2] + d[2] * t * 1.35]; c.tubo([p, n, q], .0026, { m: 'caule', seg: 5, passos: 5, dens: 0, pontas: false }); const g = b => [cos(a + b), .12, sin(a + b)], C = t * 1.15; folha(q, [d[0], d[1] * .3 + .05, d[2]], C * 1.12, C * .24, .34); for (const s of [-1, 1]) { folha(q, g(s * .78), C * .96, C * .21, .38); folha(n, g(s * 1.12), C * .86, C * .20, .42) } };
    const cacho = (p, n, tam) => { c.tubo([p, [p[0] + .02, p[1] - .05, p[2] + .025], [p[0] + .03, p[1] - tam, p[2] + .035]], .003, { m: 'caule', seg: 5, passos: 6, dens: 0 }); for (let i = 0; i < n; i++) { const k = i / n, a = i * 2.4 + sorte(0, .5), r = .030 + .012 * sin(k * PI), F = sorte(.0195, .0265), o = [p[0] + .012 + .018 * k + cos(a) * r, p[1] - .035 - k * tam, p[2] + .014 + .020 * k + sin(a) * r + .006]; olhos.push({ p: o, r: F, a }); } };
    const caules = [[[0, .22, 0], [.02, .50, .02], [-.03, .82, .04], [.03, 1.16, .03]], [[.03, .22, .01], [.13, .44, .05], [.19, .70, .08], [.17, .93, .09]], [[-.03, .22, -.01], [-.12, .42, .02], [-.20, .66, .05], [-.19, .90, .08]]];
    caules.forEach((q, i) => c.tubo(q, t => .0085 - .005 * t, { m: 'caule', seg: 7, passos: 14, dens: 0 }));
    for (const [p, a, s, t] of [[[.03, 1.16, .03], .9, .75, .15], [[.03, 1.16, .03], 2.7, .5, .16], [[.03, 1.16, .03], 4.6, .55, .15], [[.0, 1.03, .035], .1, .35, .16], [[-.015, .93, .04], 3.3, .3, .15], [[-.03, .80, .04], 1.7, .25, .15], [[.17, .93, .09], .35, .6, .15], [[.17, .93, .09], 1.75, .45, .14], [[.18, .80, .085], -.6, .3, .15], [[.185, .66, .075], .9, .15, .14], [[-.19, .90, .08], 2.4, .6, .15], [[-.19, .90, .08], 1.1, .5, .14], [[-.20, .77, .065], 3.6, .3, .15], [[-.195, .62, .05], 2.0, .15, .14], [[.0, .62, .035], 5.0, .3, .14], [[.10, .40, .04], .2, .1, .12], [[-.09, .37, .01], 2.9, .1, .12]]) composta(p, a, s, t);
    cacho([.015, .98, .075], 9, .15); cacho([.185, .74, .115], 8, .13); cacho([-.195, .70, .105], 8, .14); cacho([.015, .58, .075], 7, .11);
    olhos.forEach(({ p, r, a }, k) => { // o olho aponta para fora do cacho e um pouco para quem olha
      const d = new Vector3(cos(a) * .55 + .16, .10, sin(a) * .45 + .95).normalize(), X = new Vector3(0, 1, 0).cross(d).normalize(), Y = d.clone().cross(X), M = c.mat('fruta'), Rf = c.retalho(0), S = 16, H = 11, id = []; for (let j = 0; j <= H; j++) for (let i = 0; i <= S; i++) { const t = j / H * PI, f = i / S * 2 * PI, n = d.clone().multiplyScalar(cos(t)).addScaledVector(X, sin(t) * cos(f)).addScaledVector(Y, sin(t) * sin(f)); id.push(c.v(p[0] + n.x * r, p[1] + n.y * r, p[2] + n.z * r, n.x, n.y, n.z, k * 8 + cos(f) * j / H * 2, sin(f) * j / H * 2, 0, 0, Rf, M)) }
      for (let j = 0; j < H; j++) for (let i = 0; i < S; i++) { const o = j * (S + 1) + i, q = o + S + 1; if (j) c.t(id[o], id[q], id[o + 1]); if (j < H - 1) c.t(id[o + 1], id[q], id[q + 1]) }
    });
  }));

  /* luminária com a cúpula de papel e o sino de vento */
  const Lu = LUZES.cupula;
  c.objeto('luminaria', () => c.em({ p: Lu.p }, () => {
    c.torno([[0, .024], [.016, .024], [.10, .017], [.128, .010], [.13, .002, 1], [0, .002]], { m: 'escuro', seg: 40, dens: .7 }); c.tubo([[0, .02, 0], [0, 1.45, 0]], .0075, { m: 'latao', seg: 10, passos: 8, reto: true, dens: 0 });
    c.pano(40, 5, (u, v) => { const t = u * 2 * PI, r = Lu.r0 + (Lu.r1 - Lu.r0) * v; return [sin(t) * r, Lu.y0 + (Lu.y1 - Lu.y0) * v, cos(t) * r] }, { w: 1, h: .27, m: 'cupula', dens: 0, dupla: true, esp: .0008, uv: (u, v) => [u, v] });
    for (const [r, y] of [[Lu.r0, Lu.y0], [Lu.r1, Lu.y1]]) c.tubo([...Array(25)].map((_, i) => { const t = i / 24 * 2 * PI; return [sin(t) * r, y, cos(t) * r] }), .0022, { m: 'latao', seg: 5, passos: 40, dens: 0, pontas: false }); for (let i = 0; i < 3; i++) { const t = i / 3 * 2 * PI + .5; c.tubo([[0, Lu.y1 - .015, 0], [sin(t) * Lu.r1, Lu.y1, cos(t) * Lu.r1]], .0016, { m: 'latao', seg: 4, passos: 1, reto: true, dens: 0 }) }
    c.em({ p: [0, Lu.bulbo, 0] }, () => c.torno([[0, .036], [.018, .031], [.031, .018], [.036, 0], [.031, -.018], [.018, -.034], [.013, -.05, 1], [0, -.05]], { m: 'bulbo', seg: 18, dens: 0 })); c.tubo([[0, 1.17, 0], [-.10, 1.205, .035], [-.20, 1.205, .07], [-.232, 1.185, .081]], .004, { m: 'latao', seg: 7, passos: 12, dens: 0 });
    c.tubo([[0, .020, -.02], [.02, .006, -.16], [.16, .0035, -.30], [.42, .0035, -.34]], .0028, { m: 'cabo', seg: 6, passos: 20, dens: 0 });
  }));
  const S0 = [Lu.p[0] - .232, 1.185, Lu.p[2] + .081];
  c.objeto('sino', () => c.em({ p: S0 }, () => { c.tubo([[0, 0, 0], [0, -.062, 0]], .0011, { m: 'escuro', seg: 4, passos: 1, reto: true, dens: 0 }); c.tubo([...Array(13)].map((_, i) => { const t = i / 12 * 2 * PI; return [sin(t) * .0085, -.070 + cos(t) * .0085, 0] }), .0016, { m: 'latao', seg: 5, passos: 14, dens: 0, pontas: false }); c.torno([[0, -.078], [.013, -.079], [.018, -.084], [.021, -.098], [.026, -.128], [.036, -.156], [.050, -.180], [.0535, -.186], [.0535, -.190, 1], [.049, -.188], [.034, -.160], [.022, -.125], [.015, -.090], [0, -.088]], { m: 'bronze', seg: 32, dens: 0 }) }), { eixo: S0 });
  c.objeto('sino-folha', () => c.em({ p: S0 }, () => { c.tubo([[0, -.10, 0], [0, -.225, 0]], .0009, { m: 'escuro', seg: 4, passos: 1, reto: true, dens: 0 }); c.em({ p: [0, -.225, 0], g: [0, .35, 0] }, () => c.pano(6, 10, (u, v) => { const y = -v * .15, w = .030 * sin(PI * (.10 + .84 * v)) ** .8 * (1 + .25 * v), s = u * 2 - 1; return [s * w + .006 * sin(v * 5), y, .010 * sin(v * 4 + 1) * v + .004 * s * s] }, { w: .06, h: .15, m: 'folha-sino', dens: 0, dupla: true, esp: .0003 })) }), { eixo: S0 });

  /* chinelos largados na beira do tapete */
  const sola = contorno([...Array(40)].map((_, i) => { const t = i / 40 * 2 * PI, y = sin(t) * .128, k = (y / .128 + 1) / 2, w = .036 + .014 * k ** 1.4 - .010 * sin(k * PI) ** 2; return [cos(t) * w + .006 * (k - .4), y] }));
  for (const [p, a, l] of [[[.86, tp.h, .93], -.35, 1], [[.735, tp.h, 1.015], -.78, -1]]) c.em({ p, g: [0, a, 0] }, () => { const E1 = l > 0 ? sola : contorno(sola.map(([X, Y]) => [-X, Y]).reverse()); c.em({ p: [0, .006, 0], g: deita }, () => c.chapa(E1, .012, { r: .003, m: 'chinelo', frente: 'sola', dens: .8 })); const d = [l * -.010, .012, -.078]; for (const s of [-1, 1]) c.tubo([d, [d[0] + s * .012, .030, -.055], [s * .036, .036, -.012], [s * .041 + l * .002, .013, .026]], t => .0042 + .0028 * sin(PI * t), { m: 'chinelo', seg: 6, passos: 10, dens: 0 }) });

  /* o frajola, esticado no tapete. Do lado de cima do focinho saem os bigodes */
  const fr = { p: [-.55, tp.h, .60], g: [0, .09, 0] };
  c.objeto('gato-bigodes', () => c.em(fr, () => {
    for (const [x, y, a, b, k] of [[14, 488, .5, .8, .060], [11, 484, .9, .5, .066], [7, 480, 1.3, .2, .062], [18, 492, .1, 1., .050]]) { const p = daArte(x, y, 62), d = [Math.sin(a) * .5, b, Math.cos(a) * .8]; c.tubo([p, [p[0] + d[0] * k * .5, p[1] + d[1] * k * .55, p[2] + d[2] * k * .5], [p[0] + d[0] * k, p[1] + d[1] * k * .8, p[2] + d[2] * k]], t => .00040 * (1 - .72 * t), { m: 'fio', seg: 4, passos: 9, dens: 0, pontas: false }) }
  }), { eixo: fr.p, giro: fr.g[1], leve: true });
  {
    const b = readFileSync(new URL('gato.bin', import.meta.url)), n = b.readUInt32LE(0), k = b.readUInt32LE(4), A = b.buffer.slice(b.byteOffset + 8, b.byteOffset + b.length); let o = 0; const pega = (V, q) => { const r = new V(A.slice(o, o + q * V.BYTES_PER_ELEMENT)); o += q * V.BYTES_PER_ELEMENT; return r };
    const pos = pega(Float32Array, n * 3), nor = pega(Int8Array, n * 3), pente = pega(Int8Array, n * 3), mexe = pega(Uint8Array, n * 3), idx = pega(Uint16Array, k); c.frajola = { pos, nor, pente, mexe, idx, n, p: fr.p, giro: fr.g[1] };
    c.objeto('gato', () => c.em(fr, () => c.malha(pos, Float32Array.from(nor, v => v / 127), new Float32Array(n * 2), idx, 'pelo')), { eixo: fr.p, giro: fr.g[1], aparte: true });
  }

  c.olhos = olhos.length; return c;
}
