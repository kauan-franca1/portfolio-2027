/*
  Escreve discos.json: os discos mais ouvidos da semana e do mês. Quem roda é o GitHub, toda segunda (.github/workflows/discos.yml).
    node tools/discos.mjs                    lê o ListenBrainz, que recebe o que toca no Last.fm; não faz nada se a lista tem menos de 5 dias
    node tools/discos.mjs --ja               lê agora
    node tools/discos.mjs --de lista.json    usa uma lista anotada: { semana: { de, ate, itens: [[disco, artista, vezes, endereço]] }, mes: { … } }
  O ListenBrainz pede que cada programa diga nome, versão e contato, e faça no máximo um pedido por segundo.
  As capas são procuradas no MusicBrainz e no Cover Art Archive. Se algo falhar no ListenBrainz, a lista antiga fica como está.
*/
import { readFile, writeFile } from 'node:fs/promises';
import { DISCOS } from '../src/projetos.js';

const ARQ = new URL('../discos.json', import.meta.url), espera = ms => new Promise(r => setTimeout(r, ms)), op = process.argv.slice(2);
const antes = JSON.parse(await readFile(ARQ, 'utf8').catch(() => '{}')), dia = d => new Date(d).toLocaleDateString('sv', { timeZone: 'America/Sao_Paulo' }), hoje = dia(Date.now()), menos = n => dia(Date.now() - n * 864e5);
const meiaNoite = Date.parse(hoje + 'T00:00:00-03:00') / 1000, cabeca = { 'user-agent': 'discos-da-semana/1.0' }, pede = (u, o = {}) => fetch(u, { headers: cabeca, signal: AbortSignal.timeout(20000), ...o });

const CONTATO = 'portfolio-2027/1.0 ( https://github.com/kauan-franca1/portfolio-2027 )', noLastfm = (...n) => n.map(s => encodeURIComponent(s).replace(/%20/g, '+')).join('/');
async function ouvidas(desde, antesDe) { // as músicas ouvidas no período, de mil em mil
  const todas = [];
  for (let ate = antesDe, i = 0; i < 10; i++) {
    if (i) await espera(1500); const r = await pede(`https://api.listenbrainz.org/1/user/${DISCOS.usuario}/listens?count=1000&max_ts=${ate}`, { headers: { 'user-agent': CONTATO } });
    if (!r.ok || !/json/.test(r.headers.get('content-type'))) throw Error(`O ListenBrainz não entregou a lista: ${r.status} ${r.headers.get('content-type')}`);
    const l = (await r.json()).payload.listens; todas.push(...l.filter(m => m.listened_at >= desde)); if (!l.length || l.at(-1).listened_at < desde) break; ate = l.at(-1).listened_at;
  }
  return todas;
}
function maisOuvidos(musicas, dias) { // conta por disco; no empate, vale a ordem do nome, para a lista não mudar à toa
  const desde = meiaNoite - dias * 86400, m = new Map;
  for (const { listened_at, track_metadata: t } of musicas) if (listened_at >= desde && t.release_name) { const k = igual(t.release_name) + '|' + igual(t.artist_name), d = m.get(k) || [t.release_name, t.artist_name, 0]; d[2]++; m.set(k, d) }
  return { de: menos(dias), ate: menos(1), itens: [...m.values()].sort((a, b) => b[2] - a[2] || a[0].localeCompare(b[0])).slice(0, DISCOS.quantos).map(d => [...d, noLastfm(d[1], d[0])]) };
}

const igual = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '') || s;
async function capa(nome, artista) { // o id do disco no MusicBrainz, só se o nome bate e existe capa
  const q = `releasegroup:"${nome.replace(/["\\]/g, ' ')}" AND artist:"${artista.replace(/["\\]/g, ' ')}"`;
  for (let i = 0; i < 6; i++) {
    await espera(1100 + i * 2000); const r = await pede(`https://musicbrainz.org/ws/2/release-group?fmt=json&limit=8&query=${encodeURIComponent(q)}`).catch(() => null); if (r?.status != 200) continue;
    for (const g of (await r.json())['release-groups']) if (igual(g.title) == igual(nome) || g.title == nome) { const c = await pede(`https://coverartarchive.org/release-group/${g.id}/front-500`, { method: 'HEAD' }).catch(() => null); if (!c || c.ok) return g.id }
    return '';
  }
  return '';
}

if (!op.length && antes.atualizado > menos(5)) { console.log('A lista já é desta semana:', antes.atualizado); process.exit() }
let novo; if (op[0] == '--de') novo = JSON.parse(await readFile(op[1], 'utf8')); else { const l = await ouvidas(meiaNoite - 30 * 86400, meiaNoite); console.log(l.length, 'músicas em 30 dias'); novo = { semana: maisOuvidos(l, 7), mes: maisOuvidos(l, 30) } }
if (!novo.mes.itens.length) throw Error('O mês veio vazio: a lista ficou como estava.');
const ids = new Map([antes.semana, antes.mes].flatMap(p => p?.itens || []).filter(d => d[4]).map(d => [d[3], d[4]]));
for (const p of [novo.semana, novo.mes]) { p.itens = p.itens.slice(0, DISCOS.quantos); for (const d of p.itens) { if (!ids.get(d[3])) ids.set(d[3], await capa(d[0], d[1])); d[4] = ids.get(d[3]); console.log(d[2], d[0], '|', d[1], '|', d[4] || 'sem capa: fica a desenhada') } }
const lista = p => `{ "de": "${p.de}", "ate": "${p.ate}", "itens": [\n${p.itens.map(d => '    ' + JSON.stringify(d)).join(',\n')}\n  ] }`;
await writeFile(ARQ, `{\n  "atualizado": "${hoje}",\n  "semana": ${lista(novo.semana)},\n  "mes": ${lista(novo.mes)}\n}\n`);
