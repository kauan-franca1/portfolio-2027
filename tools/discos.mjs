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
  const desde = meiaNoite - dias * 86400, porNome = new Map, soma = (o, k, n = 1) => { o[k] = (o[k] || 0) + n };
  for (const { listened_at, track_metadata: t } of musicas) if (listened_at >= desde && t.release_name) { // o artista vem da faixa: um disco com convidados chega repartido entre vários nomes
    const nome = igual(t.release_name), quem = igual(t.artist_name), ids = [t.additional_info?.lastfm_release_mbid, t.mbid_mapping?.release_group_mbid].filter(Boolean), l = porNome.get(nome) || porNome.set(nome, []).get(nome);
    const iguais = l.filter(d => d.quem.has(quem) || ids.some(i => d.ids.has(i))), d = iguais[0] || { nome: t.release_name, quem: new Set, ids: new Set, artistas: {}, vezes: 0 }; if (!iguais[0]) l.push(d);
    d.vezes++; d.quem.add(quem); ids.forEach(i => d.ids.add(i)); soma(d.artistas, t.artist_name);
    for (const o of iguais.slice(1)) { l.splice(l.indexOf(o), 1); d.vezes += o.vezes; o.quem.forEach(x => d.quem.add(x)); o.ids.forEach(x => d.ids.add(x)); for (const a in o.artistas) soma(d.artistas, a, o.artistas[a]) } // dois pedaços do mesmo disco
  }
  const fila = [...porNome.values()].flat().sort((a, b) => b.vezes - a.vezes || a.nome.localeCompare(b.nome)).map(d => { const a = Object.entries(d.artistas).sort((x, y) => y[1] - x[1])[0][0]; return [d.nome, a, d.vezes, noLastfm(a, d.nome)] });
  console.log(`${dias} dias, os que ficaram de fora por pouco:`, fila.slice(DISCOS.quantos, DISCOS.quantos + 5).map(d => `${d[2]} ${d[0]} (${d[1]})`).join('; '));
  return { de: menos(dias), ate: menos(1), itens: fila.slice(0, DISCOS.quantos) };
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
