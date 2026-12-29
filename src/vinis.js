/*
  A caixa de discos: os álbuns mais ouvidos do mês. De onde a lista vem, nesta ordem:
    1. do Last.fm, se houver uma chave de API em DISCOS.chave (projetos.js);
    2. do ListenBrainz, que não pede chave: basta o usuário de mesmo nome estar ligado ao Last.fm por lá;
    3. se nenhum dos dois responder, a última semana anotada em projetos.js, com a data escrita. Nunca os de sempre.
  As capas vêm na hora do Cover Art Archive. Enquanto uma não chega, ou se não existir, o disco usa uma capa desenhada aqui.
*/
import { DISCOS } from './projetos.js';

const LADO = 400, noLastfm = (artista, disco) => 'https://www.last.fm/music/' + [artista, disco].map(s => encodeURIComponent(s).replace(/%20/g, '+')).join('/');

async function busca(u) { const r = await fetch(u, { signal: AbortSignal.timeout(3500) }); return r.status == 200 ? r.json() : { falta: r.status } }
async function lista() {
  const { usuario: u, quantos: n, chave, anotado } = DISCOS;
  if (chave) try {
    const a = [(await busca(`https://ws.audioscrobbler.com/2.0/?method=user.gettopalbums&user=${u}&period=1month&limit=${n}&api_key=${chave}&format=json`)).topalbums.album].flat();
    if (a.length) return { periodo: 'mes', itens: a.map(d => ({ nome: d.name, artista: d.artist.name, vezes: +d.playcount, link: d.url, capa: d.mbid && `release/${d.mbid}/front-500` })) };
  } catch {}
  try {
    for (const [faixa, periodo, minimo] of [['this_month', 'mes', 5], ['this_week', 'semana', 5], ['month', 'mesPassado', 1]]) { // no começo do mês ainda há poucos discos: vale o mês anterior
      const d = await busca(`https://api.listenbrainz.org/1/stats/user/${u}/release-groups?range=${faixa}&count=${n}`); if (d.falta == 404) break; const a = d.payload?.release_groups || [];
      if (a.length >= minimo) return { periodo, itens: a.map(d => ({ nome: d.release_group_name, artista: d.artist_name, vezes: d.listen_count, link: noLastfm(d.artist_name, d.release_group_name), capa: d.caa_id ? `release/${d.caa_release_mbid}/${d.caa_id}-500.jpg` : d.release_group_mbid && `release-group/${d.release_group_mbid}/front-500` })) };
    }
  } catch {}
  return { periodo: '', itens: anotado.lista.map(([nome, artista, vezes, link, id]) => ({ nome, artista, vezes, link: 'https://www.last.fm/music/' + link, capa: id && `release-group/${id}/front-500` })) };
}

const CORES = [['#c8281c', '#f4efe0'], ['#1f35c4', '#f4efe0'], ['#e8b400', '#141414'], ['#2f5a34', '#f0dfa8'], ['#141414', '#ff4a14'], ['#e9e2cf', '#a01024'], ['#5b3a9c', '#e4d8ff'], ['#ff4a14', '#141414'], ['#0f4a5c', '#f2d49a']];
function desenha(x, d, i) { // a capa provisória: nome grande, artista embaixo
  const [fundo, tinta] = CORES[i % 9]; x.fillStyle = fundo; x.fillRect(0, 0, LADO, LADO); x.fillStyle = tinta; x.textBaseline = 'alphabetic'; let c = 74, linhas;
  do { c -= 6; x.font = `500 ${c}px Console,Arial,sans-serif`; linhas = d.nome.split(/\s+/).reduce((l, p) => { const j = l.at(-1) ? l.at(-1) + ' ' + p : p; if (l.length && x.measureText(j).width > LADO - 60) l.push(p); else l[Math.max(0, l.length - 1)] = j; return l }, []) } while (c > 26 && (linhas.length * c > 230 || linhas.some(s => x.measureText(s).width > LADO - 60)));
  linhas.forEach((s, k) => x.fillText(s, 30, 34 + c * (k + .8), LADO - 60)); x.fillRect(30, LADO - 84, LADO - 60, 3); x.font = '500 27px Console,Arial,sans-serif'; x.fillText(d.artista, 30, LADO - 40, LADO - 60);
}

export async function criarVinis(aoChegar) { // aoChegar(): chamado cada vez que uma capa de verdade entra
  const { periodo, itens } = await lista(), n = itens.length = Math.min(itens.length, DISCOS.quantos), folha = Object.assign(document.createElement('canvas'), { width: LADO * 3, height: LADO * 3 }), x = folha.getContext('2d');
  const casa = (j, f) => { const i = 9 - n + j; x.save(); x.beginPath(); x.rect(i % 3 * LADO, Math.floor(i / 3) * LADO, LADO, LADO); x.clip(); x.translate(i % 3 * LADO, Math.floor(i / 3) * LADO); f(); x.restore() }; // com menos de 9 discos, sobram as casas da frente
  itens.forEach((d, j) => casa(j, () => desenha(x, d, j)));
  itens.forEach(async (d, j) => {
    if (!d.capa) return; const im = new Image; im.crossOrigin = 'anonymous'; im.src = 'https://coverartarchive.org/' + d.capa;
    try { await im.decode(); const m = Math.min(im.width, im.height); casa(j, () => x.drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, LADO, LADO)); aoChegar() } catch {} // sem capa no arquivo, fica a desenhada
  });
  return { periodo, itens, folha };
}
