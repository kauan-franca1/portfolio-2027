// Transforma as letras de src/letras.js numa fonte de verdade: node tools/fonte.mjs grava assets/fontes/pontos.woff
// O contorno de cada letra é a borda dos pontos acesos. Com letra de 8, 16, 24 px... cada ponto cai num número inteiro de pixels.
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import opentype from 'opentype.js';
import { LA, LC, aceso, letra } from '../src/letras.js';

const U = 128, TODAS = [...Array(95)].map((_, i) => String.fromCharCode(32 + i)).concat([...'áàâãéêíóôõúüçñÁÀÂÃÉÊÍÓÔÕÚÇÑ°ºª·×—→█▀▄▌▐░▒▓─│┼●○◆▲']);
function contorno(c) { // anda pela borda com o cheio à direita; pontos no meio de uma reta saem
  const n = letra(c), on = (x, y) => x >= 0 && y >= 0 && x < LC && y < LA && aceso(n, x, y), sai = new Map, poe = (a, b) => { const k = a.join(); sai.has(k) ? sai.get(k).push(b) : sai.set(k, [b]) };
  for (let y = 0; y < LA; y++) for (let x = 0; x < LC; x++) if (on(x, y)) { if (!on(x, y - 1)) poe([x, y], [x + 1, y]); if (!on(x + 1, y)) poe([x + 1, y], [x + 1, y + 1]); if (!on(x, y + 1)) poe([x + 1, y + 1], [x, y + 1]); if (!on(x - 1, y)) poe([x, y + 1], [x, y]) }
  const p = new opentype.Path; while (sai.size) {
    const [k0] = sai.keys(), ini = k0.split(',').map(Number); let a = ini, volta = [], dir = null; do { const l = sai.get(a.join()), i = l.length > 1 && dir ? Math.max(0, l.findIndex(b => (b[0] - a[0]) * dir[1] * -1 + (b[1] - a[1]) * dir[0] > 0)) : 0, b = l.splice(i, 1)[0]; if (!l.length) sai.delete(a.join()); dir = [b[0] - a[0], b[1] - a[1]]; volta.push(a); a = b } while (a.join() != ini.join());
    const q = volta.filter((v, i) => { const u = volta.at(i - 1), w = volta[(i + 1) % volta.length]; return (v[0] - u[0]) * (w[1] - v[1]) != (v[1] - u[1]) * (w[0] - v[0]) }); q.forEach(([x, y], i) => p[i ? 'lineTo' : 'moveTo'](x * U, (7 - y) * U)); p.close();
  } return p;
}
const G = (name, unicode, path) => new opentype.Glyph({ name, unicode, advanceWidth: LC * U, path }), nada = new opentype.Glyph({ name: '.notdef', advanceWidth: LC * U, path: contorno('?') });
const f = new opentype.Font({ familyName: 'Pontos', styleName: 'Regular', unitsPerEm: LA * U, ascender: 7 * U, descender: -U, glyphs: [nada, ...TODAS.map(c => G('u' + c.codePointAt(0).toString(16), c.codePointAt(0), contorno(c)))] }), otf = Buffer.from(f.toArrayBuffer());

// WOFF: as mesmas tabelas, comprimidas uma a uma
const n = otf.readUInt16BE(4), tab = [...Array(n)].map((_, i) => { const o = 12 + i * 16, ini = otf.readUInt32BE(o + 8), tam = otf.readUInt32BE(o + 12), d = otf.subarray(ini, ini + tam), z = deflateSync(d, { level: 9 }); return { tag: otf.subarray(o, o + 4), soma: otf.readUInt32BE(o + 4), tam, d: z.length < tam ? z : d } });
const cab = Buffer.alloc(44 + n * 20), pedacos = [cab]; let pos = cab.length; tab.forEach((t, i) => { const o = 44 + i * 20; t.tag.copy(cab, o); cab.writeUInt32BE(pos, o + 4); cab.writeUInt32BE(t.d.length, o + 8); cab.writeUInt32BE(t.tam, o + 12); cab.writeUInt32BE(t.soma, o + 16); const resto = (4 - t.d.length % 4) % 4; pedacos.push(t.d, Buffer.alloc(resto)); pos += t.d.length + resto });
cab.write('wOFF', 0, 'latin1'); otf.copy(cab, 4, 0, 4); cab.writeUInt32BE(pos, 8); cab.writeUInt16BE(n, 12); cab.writeUInt32BE(12 + n * 16 + tab.reduce((a, t) => a + (t.tam + 3 & ~3), 0), 16); cab.writeUInt16BE(1, 20);
writeFileSync(new URL('../assets/fontes/pontos.woff', import.meta.url), Buffer.concat(pedacos)); console.log(`pontos.woff: ${TODAS.length} letras, ${(pos / 1024).toFixed(1)} KB (solta, ${(otf.length / 1024).toFixed(1)} KB)`);
