/*
  A caixa de discos: os álbuns mais ouvidos da semana ou do mês. A lista está em discos.json, que o GitHub refaz toda semana com
  tools/discos.mjs. Se ele não puder ser lido na hora, vale a cópia que entrou na página no último build.
  As capas vêm na hora do Cover Art Archive. Enquanto uma não chega, ou se não existir, o disco usa uma capa desenhada aqui.
*/
import { DISCOS, SITE } from './projetos.js';
import copia from '../discos.json';

const LADO = 400;
async function lista() {
  try { const r = await fetch((location.protocol == 'file:' ? SITE : '') + 'discos.json', { cache: 'no-cache', signal: AbortSignal.timeout(3500) }), d = await r.json(); if (d.mes.itens.length && d.semana.itens) return d } catch {}
  return copia;
}

const MESES = [['janeiro', 'January'], ['fevereiro', 'February'], ['março', 'March'], ['abril', 'April'], ['maio', 'May'], ['junho', 'June'], ['julho', 'July'], ['agosto', 'August'], ['setembro', 'September'], ['outubro', 'October'], ['novembro', 'November'], ['dezembro', 'December']];
function datas(de, ate) { // "22 a 28 de dezembro", nos dois idiomas
  const [, m, d] = de.split('-').map(Number), [, n, e] = ate.split('-').map(Number); return [`${d}${m == n ? '' : ' de ' + MESES[m - 1][0]} a ${e} de ${MESES[n - 1][0]}`, `${d}${m == n ? '' : ' ' + MESES[m - 1][1]} to ${e} ${MESES[n - 1][1]}`];
}

const CORES = [['#c8281c', '#f4efe0'], ['#1f35c4', '#f4efe0'], ['#e8b400', '#141414'], ['#2f5a34', '#f0dfa8'], ['#141414', '#ff4a14'], ['#e9e2cf', '#a01024'], ['#5b3a9c', '#e4d8ff'], ['#ff4a14', '#141414'], ['#0f4a5c', '#f2d49a']];
function desenha(x, d, i) { // a capa provisória: nome grande, artista embaixo
  const [fundo, tinta] = CORES[i % 9]; x.fillStyle = fundo; x.fillRect(0, 0, LADO, LADO); x.fillStyle = tinta; x.textBaseline = 'alphabetic'; let c = 74, linhas;
  do { c -= 6; x.font = `500 ${c}px Console,Arial,sans-serif`; linhas = d.nome.split(/\s+/).reduce((l, p) => { const j = l.at(-1) ? l.at(-1) + ' ' + p : p; if (l.length && x.measureText(j).width > LADO - 60) l.push(p); else l[Math.max(0, l.length - 1)] = j; return l }, []) } while (c > 26 && (linhas.length * c > 230 || linhas.some(s => x.measureText(s).width > LADO - 60)));
  linhas.forEach((s, k) => x.fillText(s, 30, 34 + c * (k + .8), LADO - 60)); x.fillRect(30, LADO - 84, LADO - 60, 3); x.font = '500 27px Console,Arial,sans-serif'; x.fillText(d.artista, 30, LADO - 40, LADO - 60);
}

export async function criarVinis(aoChegar) { // aoChegar(): chamado cada vez que uma capa de verdade entra na caixa à mostra
  const tudo = await lista(), prontas = {}; let atual = tudo.semana.itens.length ? 'semana' : 'mes'; // semana sem nenhum disco: vale o mês
  function monta(p) { // cada período só busca as capas quando é aberto
    const itens = tudo[p].itens.slice(0, DISCOS.quantos).map(([nome, artista, vezes, link, id]) => ({ nome, artista, vezes, link: 'https://www.last.fm/music/' + link, capa: id })), n = itens.length;
    const folha = Object.assign(document.createElement('canvas'), { width: LADO * 3, height: LADO * 3 }), x = folha.getContext('2d');
    const casa = (j, f) => { const i = 9 - n + j; x.save(); x.beginPath(); x.rect(i % 3 * LADO, Math.floor(i / 3) * LADO, LADO, LADO); x.clip(); x.translate(i % 3 * LADO, Math.floor(i / 3) * LADO); f(); x.restore() }; // com menos de 9 discos, sobram as casas da frente
    itens.forEach((d, j) => casa(j, () => desenha(x, d, j)));
    itens.forEach(async (d, j) => {
      if (!d.capa) return; const im = new Image; im.crossOrigin = 'anonymous'; im.src = `https://coverartarchive.org/release-group/${d.capa}/front-500`;
      try { await im.decode(); const m = Math.min(im.width, im.height); casa(j, () => x.drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, LADO, LADO)); if (p == atual) aoChegar() } catch {} // sem capa no arquivo, fica a desenhada
    });
    return { itens, folha, quando: datas(tudo[p].de, tudo[p].ate) };
  }
  const caixa = () => prontas[atual] ||= monta(atual); caixa();
  return { get periodo() { return atual }, get itens() { return caixa().itens }, get folha() { return caixa().folha }, get quando() { return caixa().quando }, tem: p => tudo[p].itens.length > 0, troca(p) { atual = p } };
}
