/*
  O frajola, esticado de lado para dormir. O corpo é o do gato do projeto gato-tapetes; a pelagem é outra: preta, com peito,
  barriga, patas e focinho brancos. Os fios são desenhados em src/frajola.js.
  Uso: node tools/cena/gato.mjs <malha.bin do gato-tapetes> [triângulos]        grava tools/cena/gato.bin
*/
import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptSimplifier as S } from 'meshoptimizer';

const { max, min, abs, hypot } = Math, passa = (a, b, x) => { const t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) };
export const ESC = .74 / 1167, ALTO = 1.35, FUNDO = -59.01; // do desenho original para metros; deitado, ele engorda um pouco
export const daArte = (x, y, z) => [-y * ESC, (z - FUNDO) * ESC * ALTO, -x * ESC]; // cabeça para -x, barriga para +z

if (process.argv[1]?.endsWith('gato.mjs')) {
  await S.ready;
  const bruto = readFileSync(process.argv[2]), n = bruto.readUInt32LE(0), cab = JSON.parse(bruto.subarray(4, 4 + n)), TIPO = { '<f4': Float32Array, '<i2': Int16Array, '<u2': Uint16Array, '|u1': Uint8Array, '|i1': Int8Array, '<u4': Uint32Array }, A = {};
  for (const k in cab.arr) { const [t, o, c] = cab.arr[k], V = TIPO[t]; A[k] = new V(bruto.buffer.slice(bruto.byteOffset + 4 + n + o, bruto.byteOffset + 4 + n + o + c * V.BYTES_PER_ELEMENT)) }
  const N = A.pos.length / 3, alvo = +(process.argv[3] || 9000), pos = new Float32Array(N * 3), nor = new Float32Array(N * 3), pen = new Float32Array(N * 3), com = new Float32Array(N), alvura = new Float32Array(N), rabo = new Float32Array(N);
  const osso = (i, re) => { let s = 0; for (let k = 0; k < 4; k++) if (re.test(cab.bones[A.bi[i * 4 + k]].n)) s += A.bw[i * 4 + k] / 255; return s };
  for (let i = 0; i < N; i++) {
    const [x, y, z] = A.pos.subarray(i * 3, i * 3 + 3), g = [...A.nor.subarray(i * 3, i * 3 + 3)].map(v => v / 32767), d = [...A.dir.subarray(i * 3, i * 3 + 3)].map(v => v / 127); pos.set(daArte(x, y, z), i * 3);
    const v = [-g[1], g[2] / ALTO, -g[0]], l = hypot(...v) || 1; nor.set(v.map(q => q / l), i * 3); let p = [-d[1], d[2], -d[0]]; const m = p.reduce((s, q, k) => s + q * nor[i * 3 + k], 0); p = p.map((q, k) => q - m * nor[i * 3 + k]); const h = hypot(...p) || 1; pen.set(p.map(q => q / h), i * 3);
    const pata = osso(i, /^pata|^dedos/), pe = osso(i, /^pe/), perna = osso(i, /^ante|^canela/), braco = osso(i, /^braco/), cabeca = osso(i, /^cabeca|^orelha/), cauda = osso(i, /^cauda/), barriga = passa(.25, .95, -g[0]) * (1 - cauda) * (1 - cabeca);
    // branco: peito largo, uma faixa que desce pela barriga e as quatro patas
    const peito = (1 - passa(.75, 1.25, hypot((x + 6) / 92, (y - 405) / 66))) * (1 - passa(.35, .7, braco + perna + pata)), lo = .30 + .66 * max(0, min(1, (330 - y) / 400)) + .07 * Math.sin(y * .043) + .05 * Math.sin(y * .101 + z * .05), faixa = passa(lo, lo + .30, -g[0]) * passa(-110, -40, y) * (1 - passa(330, 370, y)) * (1 - perna - pata) * (1 - passa(.5, .9, braco));
    alvura[i] = max(peito, faixa, passa(.35, .75, pata), y < 0 ? passa(.55, .95, pata + pe * .75) : 0) * (1 - passa(.2, .6, cabeca));
    let c = .017 + .006 * barriga; c = c * (1 - perna) + .010 * perna; const pp = min(1, pata + pe); c = c * (1 - pp) + .0045 * pp; c = c * (1 - cabeca) + .0075 * cabeca; if (cabeca > .5) c *= .35 + .65 * passa(18, 50, hypot(x - 2, y - 487)); if (osso(i, /^orelha/) > .4) c = .003; com[i] = c * (1 - cauda) + .019 * cauda; 
    rabo[i] = cauda ? min(1, [1, 2, 3, 4, 5, 6, 7, 8].reduce((s, k) => s + osso(i, new RegExp('^cauda' + k)) * (k - 1) / 7, 0)) : 0;
  }
  const at = new Float32Array(N * 5); for (let i = 0; i < N; i++) at.set([nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2], alvura[i], com[i] * 20], i * 5);
  const [tri, erro] = S.simplifyWithAttributes(new Uint32Array(A.tri), pos, 3, at, 5, [.2, .2, .2, .5, .2], null, alvo * 3, .02, ['Prune']), novo = new Map, ordem = [], idx = Uint16Array.from(tri, i => { if (!novo.has(i)) { novo.set(i, ordem.length); ordem.push(i) } return novo.get(i) }), M = ordem.length;
  const P = new Float32Array(M * 3), Q = new Int8Array(M * 3), C = new Int8Array(M * 3), X = new Uint8Array(M * 3); ordem.forEach((i, k) => { P.set(pos.subarray(i * 3, i * 3 + 3), k * 3); for (let c = 0; c < 3; c++) { Q[k * 3 + c] = Math.round(nor[i * 3 + c] * 127); C[k * 3 + c] = Math.round(pen[i * 3 + c] * 127) } X.set([com[i] / .040 * 255, alvura[i] * 255, rabo[i] * 255], k * 3) });
  const h = Buffer.alloc(8); h.writeUInt32LE(M, 0); h.writeUInt32LE(idx.length, 4); writeFileSync(new URL('gato.bin', import.meta.url), Buffer.concat([h, ...[P, Q, C, X, idx].map(a => Buffer.from(a.buffer))]));
  let s = [0, 0, 0]; for (let i = 0; i < N; i++) if (osso(i, /^tronco|^peito/) > .9) s = s.map((v, k) => v + pen[i * 3 + k]); const lim = [0, 1, 2].map(c => { let a = 1e9, b = -1e9; for (let i = 0; i < M; i++) { a = min(a, P[i * 3 + c]); b = max(b, P[i * 3 + c]) } return [a, b].map(v => +v.toFixed(3)) });
  console.log(`gato: ${N} vértices viraram ${M}, ${idx.length / 3} triângulos; erro ${erro.toFixed(5)}; limites ${JSON.stringify(lim)}; pelo do corpo ${s.map(v => Math.round(v))}`);
}
