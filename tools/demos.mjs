// junta cada peça da pasta Visual num arquivo só, com as imagens dentro: node tools/demos.mjs
import { readFile, writeFile } from 'node:fs/promises';
const D = new URL('../demos/', import.meta.url);
for (const p of ['guaranas', 'guia', 'sino', 'mercado', 'cavalo']) {
  let h = await readFile(new URL(`fonte/${p}.html`, D), 'utf8');
  for (const [m, f] of [...h.matchAll(/\{\{([\w.-]+)\}\}/g)]) { const b = await readFile(new URL('fonte/' + f, D), 'base64'); h = h.replaceAll(m, () => `data:image/webp;base64,${b}`) }
  await writeFile(new URL(p + '.html', D), h); console.log(p, Math.round(h.length / 1024) + ' KB');
}
