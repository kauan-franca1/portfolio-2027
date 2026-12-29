/*
  Escreve discos.json: os discos mais ouvidos da semana e do mês. Quem roda é o GitHub, toda segunda (.github/workflows/discos.yml).
    LASTFM_KEY=... node tools/discos.mjs          lê a API do Last.fm; não faz nada se a lista tem menos de 5 dias
    LASTFM_KEY=... node tools/discos.mjs --ja     lê agora
    node tools/discos.mjs --de lista.json         usa uma lista anotada: { semana: { de, ate, itens: [[disco, artista, vezes, endereço]] }, mes: { … } }
  As capas são procuradas no MusicBrainz e no Cover Art Archive. Se algo falhar no Last.fm, a lista antiga fica como está.
*/
import { readFile, writeFile } from 'node:fs/promises';
import { DISCOS } from '../src/projetos.js';

const ARQ = new URL('../discos.json', import.meta.url), CASA = 'https://www.last.fm/music/', espera = ms => new Promise(r => setTimeout(r, ms)), op = process.argv.slice(2);
const antes = JSON.parse(await readFile(ARQ, 'utf8').catch(() => '{}')), dia = d => new Date(d).toLocaleDateString('sv', { timeZone: 'America/Sao_Paulo' }), hoje = dia(Date.now()), menos = n => dia(Date.now() - n * 864e5);
const cabeca = { 'user-agent': 'discos-da-semana/1.0' }, pede = (u, o = {}) => fetch(u, { headers: cabeca, signal: AbortSignal.timeout(20000), ...o });

async function doLastfm(period, dias) {
  const r = await pede('https://ws.audioscrobbler.com/2.0/?' + new URLSearchParams({ method: 'user.gettopalbums', user: DISCOS.usuario, period, limit: DISCOS.quantos, api_key: process.env.LASTFM_KEY, format: 'json' })), j = await r.json().catch(() => ({}));
  if (!j.topalbums) throw Error(`O Last.fm respondeu ${r.status}: ${j.message || 'sem explicação'}`);
  return { de: menos(dias), ate: menos(1), itens: [j.topalbums.album].flat().filter(Boolean).map(d => [d.name, d.artist.name, +d.playcount, d.url.replace(CASA, '')]) };
}

const igual = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
async function capa(nome, artista) { // o id do disco no MusicBrainz, só se o nome bate e existe capa
  const q = `releasegroup:"${nome.replace(/["\\]/g, ' ')}" AND artist:"${artista.replace(/["\\]/g, ' ')}"`;
  for (let i = 0; i < 6; i++) {
    await espera(1100 + i * 2000); const r = await pede(`https://musicbrainz.org/ws/2/release-group?fmt=json&limit=8&query=${encodeURIComponent(q)}`).catch(() => null); if (r?.status != 200) continue;
    for (const g of (await r.json())['release-groups']) if (igual(g.title) == igual(nome) || g.title == nome) { const c = await pede(`https://coverartarchive.org/release-group/${g.id}/front-500`, { method: 'HEAD' }).catch(() => null); if (!c || c.ok) return g.id }
    return '';
  }
  return '';
}

if (op[0] != '--de' && !process.env.LASTFM_KEY) { console.log('::warning::Falta a chave do Last.fm (LASTFM_KEY). A lista ficou como estava.'); process.exit() }
if (!op.length && antes.atualizado > menos(5)) { console.log('A lista já é desta semana:', antes.atualizado); process.exit() }
const novo = op[0] == '--de' ? JSON.parse(await readFile(op[1], 'utf8')) : { semana: await doLastfm('7day', 7), mes: await doLastfm('1month', 30) };
if (!novo.mes.itens.length) throw Error('O mês veio vazio: a lista ficou como estava.');
const ids = new Map([antes.semana, antes.mes].flatMap(p => p?.itens || []).filter(d => d[4]).map(d => [d[3], d[4]]));
for (const p of [novo.semana, novo.mes]) { p.itens = p.itens.slice(0, DISCOS.quantos); for (const d of p.itens) { if (!ids.get(d[3])) ids.set(d[3], await capa(d[0], d[1])); d[4] = ids.get(d[3]); console.log(d[2], d[0], '|', d[1], '|', d[4] || 'sem capa: fica a desenhada') } }
const lista = p => `{ "de": "${p.de}", "ate": "${p.ate}", "itens": [\n${p.itens.map(d => '    ' + JSON.stringify(d)).join(',\n')}\n  ] }`;
await writeFile(ARQ, `{\n  "atualizado": "${hoje}",\n  "semana": ${lista(novo.semana)},\n  "mes": ${lista(novo.mes)}\n}\n`);
