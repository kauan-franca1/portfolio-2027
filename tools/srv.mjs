// Servidor local. Só atende este computador (127.0.0.1).
// GET serve a pasta do projeto; POST /salvar/capas/<nome>.webp grava o que os geradores produzem em assets/.
import http from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { montar } from '../build.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORTA = 8770;
const TIPO = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2', '.woff': 'font/woff', '.bin': 'application/octet-stream', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4' };

http.createServer(async (req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (req.method === 'POST') {
    const m = url.match(/^\/salvar\/((capas|visual)\/[a-z0-9-]+\.(webp|png))$/);
    if (!m) { res.writeHead(400).end(); return; }
    const partes = []; for await (const p of req) partes.push(p);
    const buf = Buffer.concat(partes);
    await mkdir(join(RAIZ, 'assets', m[2]), { recursive: true }); await writeFile(join(RAIZ, 'assets', m[1]), buf);
    res.writeHead(200, { 'content-type': 'text/plain' }).end(String(buf.length));
    return;
  }
  if (url == '/') { // a página é montada a cada visita, com as imagens soltas
    try { res.writeHead(200, { 'content-type': TIPO['.html'], 'cache-control': 'no-store' }).end(await montar('dev')) } catch (e) { res.end('<pre>' + (e.message || e)) }
    return;
  }
  const alvo = normalize(join(RAIZ, url.endsWith('/') ? url + 'index.html' : url));
  if (!alvo.startsWith(normalize(RAIZ))) { res.writeHead(403).end(); return; }
  try {
    const f = await readFile(alvo);
    res.writeHead(200, { 'content-type': TIPO[extname(alvo)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(f);
  } catch { res.writeHead(404).end('não encontrado'); }
}).listen(PORTA, '127.0.0.1', () => console.log(`http://localhost:${PORTA}/`));
