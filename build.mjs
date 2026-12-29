/*
  Junta src/ e assets/. Rode `npm run build` depois de editar. Saem dois arquivos com o mesmo conteúdo:
    index.html          para publicar: as imagens ficam em assets/ e só são baixadas quando fazem falta
    kauan-franca.html   tudo num arquivo só: abre com dois cliques, sem internet
*/
import { build, transform } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = dirname(fileURLToPath(import.meta.url)), aqui = (...p) => join(RAIZ, ...p);
const TIPOS = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', woff: 'font/woff', woff2: 'font/woff2', bin: 'application/octet-stream' };
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// para: 'dev' (servidor local), 'web' (arquivos separados) ou 'unico' (tudo embutido)
export async function montar(para = 'web') {
  const dev = para == 'dev', { PROJETOS, PASTA, SOBRE, CONTATO, TEXTOS, FRASES, SITE, BOOT, COISAS } = await import(pathToFileURL(aqui('src/projetos.js')) + (dev ? '?' + Date.now() : ''));
  const arquivo = async c => para == 'unico' ? `data:${TIPOS[c.split('.').pop()]};base64,${(await readFile(aqui(c))).toString('base64')}` : (dev ? '/' : '') + c;
  // frase que muda de idioma: sai em português, com o número dela para o app trocar
  const pt = v => Array.isArray(v) ? v[0] : v, n = v => Array.isArray(v) ? FRASES.indexOf(v) : -1;
  const el = (tag, v, attr = '') => `<${tag}${attr && ' ' + attr}${n(v) < 0 ? '' : ` data-t="${n(v)}"`}>${esc(pt(v))}</${tag}>`;
  const rotulo = v => `aria-label="${esc(pt(v))}"${n(v) < 0 ? '' : ` data-a="${n(v)}"`}`;
  const link = (u, miolo) => u.startsWith('http') // links para fora abrem em outra aba, e o leitor de tela avisa
    ? `<a class="op" href="${esc(u)}" target="_blank" rel="noopener">${miolo} ${el('span', TEXTOS.novaAba, 'class="so-leitor"')}</a>`
    : `<a class="op" href="${esc(u)}">${miolo}</a>`;

  const partes = {
    og: SITE ? `<meta property="og:url" content="${SITE}">\n<meta property="og:image" content="${SITE}assets/visual/cartao.jpg">\n<meta name="twitter:card" content="summary_large_image">\n<link rel="canonical" href="${SITE}">` : '',
    boot: BOOT.map(([a, b]) => `<li>${el('span', a)}<i aria-hidden="true">${'.'.repeat(60)}</i>${el('b', b)}</li>`).join(''),
    coisas: COISAS.map(([c, id, t]) => `<${id ? `a href="#${id}"` : 'button type="button"'} class="tira" data-coisa="${c}">${el('span', t)}</${id ? 'a' : 'button'}>`).join(''),
    grade: [...PROJETOS, PASTA].map(p => `<li><a href="#${p.id}"><div class="peca"></div>${el('span', p.nome)} ${el('span', p.tipo, 'class="so-leitor"')}</a></li>`).join(''),
    projetos: PROJETOS.map(p => `<article id="${p.id}" class="tela projeto" ${rotulo(p.nome)}>
    <div class="lugar"></div>
    <div class="ficha">
      ${el('h2', p.nome, 'class="titulo"')}
      ${el('p', p.tipo, 'class="tipo"')}
      ${el('p', p.resumo, 'class="resumo"')}
      <ul class="ops">${[...p.links, [TEXTOS.detalhes, `#${p.id}/detalhes`]].map(([t, u]) => `<li>${link(u, el('span', t))}</li>`).join('')}</ul>
    </div>
  </article>
  <article id="${p.id}/detalhes" class="tela detalhes" ${rotulo(p.nome)}>
    <div class="lugar"></div>
    ${el('h2', p.nome, 'class="titulo"')}
    <div class="rola" tabindex="-1"><dl>${p.detalhes.map(([a, b]) => el('dt', a) + el('dd', b)).join('')}</dl></div>
  </article>`).join('\n  '),
    pecas: PASTA.itens.map((p, i) => el('button', p.nome, `type="button" class="op" role="tab" id="peca-${i}" aria-controls="ficha-${i}"`)).join(''),
    fichas: PASTA.itens.map((p, i) => `<div class="assunto" role="tabpanel" id="ficha-${i}" aria-labelledby="peca-${i}">${el('p', p.texto)}${p.links.map(([t, u]) => link(u, el('span', t))).join('')}</div>`).join('\n      '),
    cubos: SOBRE.map(() => '<i></i>').join(''),
    lista: SOBRE.map(([t], i) => el('button', t, `type="button" class="op" role="tab" id="aba-${i}" aria-controls="assunto-${i}"`)).join(''),
    assuntos: SOBRE.map(([, x], i) => el('p', x, `class="assunto" role="tabpanel" id="assunto-${i}" aria-labelledby="aba-${i}"`)).join('\n      '),
    contato: CONTATO.map(([a, b, u]) => link(u, `${el('span', a)} ${el('span', b)}`)).join(''),
  };

  const midia = { capas: {}, quarto: 'quarto/quarto.bin', estudio: 'quarto/luz-estudio.webp', luminaria: 'quarto/luz-luminaria.webp', luzTV: 'quarto/luz-tv.webp', olhos: 'visual/olhos.webp', templo: 'visual/templo.png', guia: 'visual/guia-3.webp' };
  for (const k in midia) if (k != 'capas') midia[k] = await arquivo('assets/' + midia[k]);
  midia.pecas = Object.fromEntries(await Promise.all(PASTA.itens.map(async p => [p.id, { foto: await arquivo(`assets/visual/${p.id}.webp`), ...(p.pagina ? { pagina: p.pagina } : para == 'unico' ? { html: await readFile(aqui(`demos/${p.id}.html`), 'utf8') } : { pagina: (dev ? '/' : '') + `demos/${p.id}.html` }) }])));
  for (const p of PROJETOS) midia.capas[p.id] = [await arquivo(`assets/capas/${p.capa}-pt.webp`), await arquivo(`assets/capas/${p.capa}-en.webp`)];
  partes.midia = JSON.stringify(midia).replaceAll('<', '\\u003c');
  const js = await build({ entryPoints: [aqui('src/app.js')], bundle: true, write: false, format: 'iife', target: 'es2022', define: { DEV: String(dev) }, minify: !dev, legalComments: 'eof', logLevel: 'silent' });
  partes.script = js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  partes.estilo = (await transform((await readFile(aqui('src/estilo.css'), 'utf8')).replace('{{fonte}}', await arquivo('assets/fontes/console.woff2')).replace('{{pontos}}', `data:font/woff;base64,${(await readFile(aqui('assets/fontes/pontos.woff'))).toString('base64')}`), { loader: 'css', minify: !dev })).code;
  return (await readFile(aqui('src/modelo.html'), 'utf8'))
    .replace(/<(\w+)([^>]*?) data-t="(\w+)"([^>]*)><\/\1>/g, (_, tag, a, k, b) => el(tag, TEXTOS[k], (a + b).trim())).replace(/data-a="([a-z]\w*)"/g, (_, k) => rotulo(TEXTOS[k]))
    .replace(/\{\{(\w+)\}\}/g, (_, k) => partes[k]);
}

if (process.argv[1] && import.meta.url == pathToFileURL(process.argv[1]).href) for (const [para, nome] of [['web', 'index.html'], ['unico', 'kauan-franca.html']]) {
  const html = await montar(para); await writeFile(aqui(nome), html); console.log(`${nome} pronto, ${(Buffer.byteLength(html) / 1e6).toFixed(2)} MB`);
}
