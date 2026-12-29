/*
  Navegação, quarto e idioma. O endereço manda:
    (nada)     o quarto, visto do sofá
    #vinis     a caixa de discos
    #inicio    a TV de perto, no menu. Também #projetos, #<projeto>, #<projeto>/detalhes, #visual/<peça>, #sobre e #contato
  Mouse, teclado e toque só mudam o endereço ou a opção escolhida; quem desenha é a TV (tv.js) e o quarto (sala.js).
*/
import { PROJETOS, PASTA, TEXTOS, FRASES, em } from './projetos.js';
import { criarTV } from './tv.js';
import { abreQuarto } from './quarto.js';
import { criarSala } from './sala.js';
import { criarSons } from './sons.js';
import { criarVinis } from './vinis.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ITENS = [...PROJETOS, PASTA], N = ITENS.length, PECAS = PASTA.itens; // a pasta é o nono item da prateleira
const raiz = document.documentElement, corpo = document.body, midia = JSON.parse($('#midia').textContent);
const parado = matchMedia('(prefers-reduced-motion:reduce)').matches, dedo = matchMedia('(pointer:coarse)').matches;
const pecas = $$('.grade a'), rodape = $('#rodape'), dica = $('.dica'), cubos = $$('.relogio i'), palco = $('.palco'), vidro = $('#vidro');
const partida = $('#partida'), linguas = $$('.linguas button'), quarto = $('#sala'), coisas = $$('.coisas>*'), legenda = $('.legenda'), chaveSom = $('.som'), chaveCamera = $('.camera');
const som = criarSons();
let L = 0, tv = null, sala = null, vinis = null; // L: 0 português, 1 inglês
let fase = 'partida', dentro = false, entrando = false; // fase: partida, longe (esperando o primeiro clique) ou solto. dentro: a câmera já encostou na TV e a página responde. entrando: a entrada está passando na TV
const t = k => em(TEXTOS[k], L), foca = (e, visivel) => e?.focus({ preventScroll: true, focusVisible: visivel });

/* ── endereço ── */
function rota() {
  let h = location.hash.slice(1); try { h = decodeURIComponent(h) } catch {} // endereço digitado errado cai no quarto
  const [id, resto] = h.split('/'), i = PROJETOS.findIndex(p => p.id == id);
  if (i >= 0) return resto == 'detalhes' ? { id: h, tela: 'detalhes', i } : { id, tela: 'projeto', i };
  if (id == PASTA.id) return { id, tela: 'visual', i: N - 1, k: Math.max(0, PECAS.findIndex(p => p.id == resto)) };
  if (['inicio', 'projetos', 'sobre', 'contato'].includes(id)) return { id, tela: id, i: -1 };
  return !sala ? { id: 'inicio', tela: 'inicio', i: -1 } : id == 'vinis' ? { id, tela: 'quarto', vista: 'discos', i: -1 } : { id: '', tela: 'quarto', vista: 'sofa', i: -1 };
}
const de = () => history.state?.de;
const pai = r => r.tela == 'detalhes' ? ITENS[r.i].id : sala && (r.tela == 'quarto' || r.tela == 'inicio' || de() === '') ? '' : r.tela == 'projeto' || r.tela == 'visual' && de() == 'projetos' ? 'projetos' : 'inicio'; // quem veio do quarto volta para o quarto
let agora = { id: null, tela: '', i: -1 }, projeto = 0, foco = null, noAr = null; // noAr: a tela que está passando na TV

function vai(id) { if (id == agora.id) return; history.pushState({ de: agora.id }, '', id ? '#' + id : location.pathname + location.search); mostra() }
function volta() { if (quarto.classList.contains('gira')) return livre(false); const p = pai(agora); if (p == agora.id) return; som.toca('volta'); if (de() === p) history.back(); else vai(p) }

/* ── idioma ── */
function fala(l, guarda) {
  L = l; raiz.lang = l ? 'en' : 'pt-BR'; if (guarda) try { localStorage.idioma = l } catch {}
  $$('[data-t]').forEach(e => { e.textContent = FRASES[e.dataset.t][l] }); $$('[data-a]').forEach(e => e.setAttribute('aria-label', FRASES[e.dataset.a][l]));
  $$('.digita').forEach(e => e.style.setProperty('--n', e.textContent.length));
  if (agora.tela) escreve(); tv?.lingua(l); sala?.lingua(l); legenda.dataset.s = ''; if (vinis) escreveVinis(); etiquetas(); avisa(); veste();
}
function veste() { // as capas também têm dois idiomas
  return Promise.all(PROJETOS.map((p, i) => { const url = midia.capas[p.id][L]; if (tv) return tv.capa(i, url).then(im => { if (url == midia.capas[p.id][L]) sala?.capa(i, im) }); for (const n of ['peca', 'lugar', 'lugarDetalhes']) { const e = ancora[n](i).style; e.setProperty('--cor', p.cor); e.setProperty('--folha', `url(${url})`) } }));
}

/* ── telas da TV ── */
const DICAS = { inicio: 'dMenu', projetos: 'dMenu', projeto: 'dGira', sobre: 'dSobre' };
const ops = () => { const a = $('.tela.ativa'); return a ? $$('.op', a).filter(e => !e.closest('[hidden]')) : [] };
function escreve() { // o que muda conforme a tela: nome da aba, aviso do rodapé, projeto escolhido
  const T = agora.tela, peca = PECAS[agora.k];
  document.title = T == 'visual' ? em(peca.nome, L) : agora.i >= 0 ? em(ITENS[agora.i].nome, L) : ['projetos', 'sobre', 'contato'].includes(T) ? t(T) : 'Kauan França';
  const r = T == 'detalhes' && $('.rola', document.getElementById(agora.id));
  dica.textContent = entrando ? t(dedo ? 'dPulaToque' : 'dPula') : T == 'visual' ? em(dedo ? peca.toque : peca.dica, L) : r ? r.scrollHeight > r.clientHeight + 4 ? t('dRola') : '' : T == 'projeto' && !tv ? '' : dedo ? T == 'projeto' ? t('dGiraToque') : '' : DICAS[T] ? t(DICAS[T]) : '';
  $('.volta .para').textContent = t(T == 'inicio' ? 'sair' : 'voltar'); $('.atual .titulo').textContent = em(ITENS[projeto].nome, L); $('.atual .tipo').textContent = em(ITENS[projeto].tipo, L); relogio();
}

function mostra(ja) {
  const antes = agora; agora = rota(); const T = agora.tela, naTV = T != 'quarto'; if (agora.i >= 0) projeto = agora.i;
  corpo.dataset.tela = T; corpo.dataset.modo = naTV ? 'tv' : 'quarto'; corpo.dataset.vista = agora.vista || ''; quarto.classList.remove('gira'); chaveCamera.setAttribute('aria-pressed', false);
  if (entrando && naTV && T != 'inicio') { entrando = false; tv.pula() } // foi direto a um projeto: a entrada não segura ninguém
  if (!entrando) poeTela(antes, ja); escreve(); poeQuadro();
  if (!sala) { dentro = true; vidro.inert = false; if (!ja) foca(foco) }
  else if (naTV) { paira(''); if (dentro) foca(foco); else sala.ir('tv', ja, entra) }
  else { paira(''); if (dentro) sai(antes); sala.ir(agora.vista, ja); if (agora.vista == 'discos') escolheDisco(sala.disco, !ja); avisa() }
}
function poeTela(antes, ja) { // com a câmera no quarto, a TV fica no menu
  const T = agora.tela == 'quarto' ? 'inicio' : agora.tela, tela = document.getElementById(agora.tela == 'quarto' ? T : agora.id);
  $$('.tela').forEach(e => { e.classList.toggle('ativa', e == tela); e.inert = e != tela });
  if (T == 'projetos') { marca(projeto); foco = pecas[projeto] }
  else if (T == 'detalhes') { foco = $('.rola', tela); foco.scrollTop = 0 }
  else { const l = ops(); foco = T == 'visual' ? l[agora.k] : l.find(a => a.hash == '#' + antes.id) || l.find(a => tela.id == noAr && a.classList.contains('on')) || l[0]; realca(foco) }
  if (tela.id != noAr) { noAr = tela.id; escreve(); tv?.ir(T, agora.i, [tela, rodape], ja) } tv?.suja();
}
function entra() { // a câmera encostou na TV: a página passa a responder. Em tela pequena ela toma a janela toda
  if (dentro || agora.tela == 'quarto') return; dentro = true; if (cheio()) { tv.tamanho(); tv.liga(false, true) } vidro.inert = false; tv.suja(); foca(foco); poeQuadro(); som.ambiente(true);
}
function sai(antes) { const c = cheio(); dentro = false; jaFoi = true; vidro.inert = true; som.ambiente(false); poeQuadro(); if (c) tv.tamanho(); foca(coisas.find(e => e.hash == '#' + antes.id) || coisas[0]) }

function realca(el) { // opção escolhida dentro de um menu
  if (!el) return; ops().forEach(a => a.classList.toggle('on', a == el)); const lista = el.closest('[role=tablist]');
  if (lista) {
    const abas = $$('.op', lista), k = abas.indexOf(el); abas.forEach((b, j) => { b.setAttribute('aria-selected', j == k); b.tabIndex = j == k ? 0 : -1; document.getElementById(b.getAttribute('aria-controls')).hidden = j != k });
    if (agora.tela == 'visual') poePeca(k); else tv?.assunto(k);
  }
  tv?.opcao(agora.tela == 'inicio' || agora.tela == 'quarto' ? el.hash.slice(1) : agora.tela);
}
function poePeca(k) { // peça da pasta que vai para o palco; o endereço acompanha, sem empilhar histórico
  const p = PECAS[k]; agora.k = k; tv?.palco(midia.pecas[p.id].foto);
  if (location.hash != `#visual/${p.id}`) history.replaceState(history.state, '', `#visual/${p.id}`); escreve(); poeQuadro();
}
let quadro = null, espera_ = 0;
function poeQuadro() { // a peça de verdade é uma página à parte, que roda por cima do palco enquanto ele está à vista
  const p = agora.tela == 'visual' && dentro ? PECAS[agora.k] : null; if (quadro?.dataset.id == p?.id) return; clearTimeout(espera_); quadro?.remove(); quadro = null; if (!p) return;
  const f = quadro = document.createElement('iframe'); f.dataset.id = p.id; f.title = em(p.nome, L); f.allow = 'autoplay'; const u = midia.pecas[p.id]; if (u.html) f.srcdoc = u.html.replace('<body>', () => `<body><script>window.IDIOMA='${L ? 'en' : 'pt'}'</script>`); else f.src = u.pagina + (u.pagina.startsWith('http') ? '' : '#' + (L ? 'en' : 'pt'));
  f.addEventListener('load', () => { setTimeout(() => f.classList.add('pronto'), p.pagina ? 2600 : 0); try { f.contentWindow.addEventListener('keydown', e => { if (e.key == 'Escape') { e.preventDefault(); foca(foco); volta() } }) } catch {} }); // de dentro da peça, Esc também volta
  espera_ = setTimeout(() => palco.append(f), tv && !parado ? 620 : 0);
}
function marca(i) { // caixa escolhida na prateleira
  projeto = i; pecas.forEach((a, j) => a.classList.toggle('on', i == j)); escreve(); tv?.escolhe(i);
}
// opção, assunto ou caixa debaixo do ponteiro (um cubo vale pelo assunto dele)
const acha = el => $$('#sobre .lista .op')[cubos.indexOf(el)] || el.closest?.('.tela.ativa .op,.tela.ativa .grade a');
function escolhe(el) {
  if (!el || !dentro) return; const i = pecas.indexOf(el);
  if (i < 0) { if (!el.classList.contains('on')) { realca(el); som.toca('tecla') } } else if (i != projeto) { marca(i); som.toca('tecla') }
}
function aponta(el) { // escolhe e leva o foco junto: o Safari não põe foco no que é clicado
  if (!el || !dentro || entrando) return; escolhe(el); if (el != document.activeElement) foca(el, false);
}
function relogio() {
  const d = new Date, l = L ? 'en-GB' : 'pt-BR', h = d.toLocaleTimeString(l); if (agora.tela == 'quarto') $('.hora-sala').textContent = h;
  if (agora.tela != 'sobre') return; $('.data').textContent = d.toLocaleDateString(l, { day: '2-digit', month: '2-digit', year: 'numeric' }); $('.hora').textContent = h; tv?.suja();
}
setInterval(relogio, 1000);

/* ── onde a imagem da TV fica na página ── */
const cheio = () => !sala || innerWidth / innerHeight < .95 || innerHeight < 480; // em pé, ou baixa demais: a TV toma a janela
function medida(certo) { // sem argumento, escolhe o lugar; com ele, só obedece (a TV acerta a conta para pixels inteiros)
  if (!certo) {
    const w = innerWidth, h = innerHeight, c = cheio(); corpo.dataset.cheio = c ? 1 : ''; if (sala) { sala.cheia = c; sala.mostra(!(c && dentro)) }
    if (c) certo = dentro || !sala ? { x: 0, y: 0, w, h } : { x: (w - 660) / 2, y: (h - 495) / 2, w: 660, h: 495 }; else { const a = Math.min(h * .86, w * .675); certo = { x: (w - a * 4 / 3) / 2, y: (h - a) / 2, w: a * 4 / 3, h: a } }
  }
  Object.assign(vidro.style, { inset: 'auto', left: certo.x + 'px', top: certo.y + 'px', width: certo.w + 'px', height: certo.h + 'px' }); return certo;
}
function pontos() { const d = devicePixelRatio || 1, p = Math.max(1, Math.round((innerWidth < 600 ? 1.6 : innerHeight > 1250 ? 3 : 2) * d)) / d; for (const e of [partida, quarto, $('#cantos')]) e.style.setProperty('--p', p + 'px') } // cada ponto da letra cai em pixels inteiros

/* ── quarto ── */
const etiqueta = n => coisas.find(e => e.dataset.coisa == n); let sobre = '', larga = 0;
function etiquetas() { // as que mudam com o estado da coisa
  if (!sala) return; const d = vinis?.itens[sala.tocando]; $('span', etiqueta('vitrola')).textContent = d ? `${t('noPrato')}: ${d.nome}` : t('poeDisco'); $('span', etiqueta('luminaria')).textContent = t(sala.luz.on ? 'apaga' : 'acende'); larga = 0;
}
function paira(n) { // o ponteiro (ou o foco do teclado) está em cima de alguma coisa
  if (!sala || !sala.sobre(n)) return; sobre = n; larga = 0; coisas.forEach(e => e.classList.toggle('on', e.dataset.coisa == n)); quarto.classList.toggle('aponta', !!n || fase == 'longe'); if (n) som.toca('tecla', .7);
}
function segue() { // a etiqueta acompanha a coisa enquanto a câmera se mexe
  if (!sobre) return; const e = etiqueta(sobre), [x, y] = sala.ancora(sobre); larga ||= e.offsetWidth; const m = larga / 2 + 8; e.style.transform = `translate(${Math.round(Math.max(m, Math.min(innerWidth - m, x)) - larga / 2)}px,${Math.round(Math.max(70, y) - 12)}px) translateY(-100%)`;
}
function usa(n) { // clicar numa coisa
  if (!n) { if (agora.id) volta(); return } const e = etiqueta(n), id = e.hash?.slice(1);
  if (id == 'vinis' && agora.id == 'vinis') return poeDisco(sala.disco); if (id) { som.toca('abre'); return vai(id) }
  if (n == 'vitrola') { if (sala.tocando >= 0) { sala.paraDeTocar(); som.toca('clique', .6); som.vitrola(false); escreveVinis() } else poeDisco(sala.disco) } else sala.acorda(n); etiquetas();
}
function avisa() { // a frase no pé da tela
  if (!sala) return; const s = fase == 'longe' ? t(dedo ? 'lEntraToque' : 'lEntra') : quarto.classList.contains('gira') ? t(dedo ? 'lCameraToque' : 'lCamera') : agora.id === '' && !jaFoi ? t(dedo ? 'lTVToque' : 'lTV') : '';
  if (legenda.dataset.s == s) return; legenda.dataset.s = legenda.textContent = s; legenda.hidden = !s; legenda.style.setProperty('--n', s.length); legenda.classList.remove('digita'); void legenda.offsetWidth; legenda.classList.add('digita');
}
let jaFoi = false; // depois da primeira visita à TV a frase não precisa mais aparecer
function livre(v) { if (!sala || agora.tela != 'quarto') return; quarto.classList.toggle('gira', v); chaveCamera.setAttribute('aria-pressed', v); sala.ir(v ? 'livre' : agora.vista); avisa() }

/* ── discos ── */
function escreveVinis() {
  $('.discos h2').textContent = `${t('maisOuvidos')}, ${em(vinis.quando, L)}`; $$('.periodos button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.periodo == vinis.periodo); b.hidden = !vinis.tem(b.dataset.periodo) }); $('.discos .ouvir').textContent = t('ouvir');
  $('.discos ol').replaceChildren(...vinis.itens.map((d, i) => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.append(...[i + 1, d.nome, d.artista, sala?.tocando == i ? t('noPrato') : d.vezes ? `${d.vezes} ${t('vezes')}` : ''].map(s => Object.assign(document.createElement('span'), { textContent: s }))); li.append(b); return li }));
  if (sala) escolheDisco(sala.disco);
}
function escolheDisco(i, comFoco) {
  const l = $$('.discos li button'); i = Math.max(0, Math.min(l.length - 1, i)); if (i != Math.round(sala.disco)) som.toca('disco'); sala.escolheDisco(i); l.forEach((b, j) => b.classList.toggle('on', i == j)); $('.discos .ouvir').href = vinis.itens[i].link; if (comFoco) foca(l[i], false); else l[i]?.scrollIntoView?.({ block: 'nearest' });
}
function trocaPeriodo(p) { // semana ou mês: se o disco do prato também está na outra lista, continua tocando; senão entra o primeiro
  if (p == vinis.periodo) return; const j = sala.tocando, link = vinis.itens[j]?.link; som.toca('clique', .5); vinis.troca(p); sala.discos(vinis.folha, vinis.itens.length); sala.escolheDisco(0);
  const k = vinis.itens.findIndex(d => d.link == link); sala.paraDeTocar(); sala.poeParaTocar(Math.max(0, k), true); if (j < 0) sala.paraDeTocar(); if (k < 0) som.vitrola(false); escreveVinis(); etiquetas();
}
function poeDisco(i) { if (sala.tocando == i) return; som.vitrola(false); sala.poeParaTocar(i); som.toca('clique', .5); escreveVinis(); etiquetas(); if (agora.id == 'vinis') foca($$('.discos li button')[i], false) }

/* ── cliques, foco e ponteiro ── */
addEventListener('popstate', () => { if (fase == 'partida') return; if (fase == 'longe') fase = corpo.dataset.fase = 'solto'; ligaTV(true); mostra(); setTimeout(() => { if (dentro && document.activeElement == corpo) foca(foco) }) }); // ao voltar, o navegador tira o foco depois do evento
document.addEventListener('click', e => {
  const l = linguas.indexOf(e.target.closest('.linguas button')); som.acorda(); if (l >= 0) return comeca(l);
  const a = e.target.closest('a[href^="#"]'), b = e.target.closest('button');
  if (a && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); if (a.matches('.pula')) return direto(a.hash.slice(1)); if (a.dataset.coisa) return usa(a.dataset.coisa); aponta(acha(a)); som.toca('abre'); return vai(a.hash.slice(1)) }
  if (b == chaveSom) { chaveSom.setAttribute('aria-pressed', som.alterna()); return som.toca('clique', .6) }
  if (b == chaveCamera) { som.toca('clique', .5); return livre(!quarto.classList.contains('gira')) }
  if (b?.dataset.coisa) return usa(b.dataset.coisa);
  if (b?.dataset.periodo) return trocaPeriodo(b.dataset.periodo);
  const d = $$('.discos li button').indexOf(b); if (d >= 0) { escolheDisco(d); return poeDisco(d) }
  if (b == legenda) return fase == 'longe' ? chega() : quarto.classList.contains('gira') ? livre(false) : usa('tv');
  aponta(acha(e.target)); if (e.target.closest('.volta')) volta(); if (e.target.closest('.outra')) fala(1 - L, true);
});
document.addEventListener('focusin', e => { const c = e.target.dataset?.coisa; if (c) { if (e.target.matches(':focus-visible')) paira(c) } else { escolhe(acha(e.target)); const d = $$('.discos li button').indexOf(e.target); if (d >= 0) escolheDisco(d) } });
const mouse = { x: -1, y: -1 };
addEventListener('pointermove', e => { // com o mouse, passar por cima já escolhe; parado, não rouba a escolha do teclado
  if (e.clientX == mouse.x && e.clientY == mouse.y) return; mouse.x = e.clientX; mouse.y = e.clientY; tv?.ponteiro(mouse.x, mouse.y);
  sala?.ponteiro(mouse.x / innerWidth * 2 - 1, mouse.y / innerHeight * 2 - 1); if (e.pointerType != 'mouse' || pega || puxa) return;
  aponta(acha(e.target)); if (sala && fase == 'solto') { const d = $$('.discos li button').indexOf(e.target.closest?.('.discos li button')); if (d >= 0) escolheDisco(d); if (!dentro && agora.tela == 'quarto') paira(e.target == quarto ? debaixo(e) : '') }
});
for (const b of [$('.volta'), $('.outra')]) for (const ev of ['pointerenter', 'pointerleave']) b.addEventListener(ev, () => tv?.suja());

/* no quarto: clicar, arrastar para o lado (dedo) ou girar (câmera livre) */
let puxa = null;
const debaixo = e => { const n = sala.acha(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); return agora.id == 'vinis' && n == 'caixote' ? '' : n };
quarto.addEventListener('pointerdown', e => { if (e.button || e.target != quarto) return; puxa = { id: e.pointerId, x: e.clientX, y: e.clientY, foi: 0, passo: 0 }; quarto.setPointerCapture(e.pointerId) });
quarto.addEventListener('pointermove', e => {
  if (e.pointerId != puxa?.id || !sala) return; const dx = e.clientX - puxa.x, dy = e.clientY - puxa.y; puxa.x = e.clientX; puxa.y = e.clientY; puxa.foi += Math.abs(dx) + Math.abs(dy);
  if (quarto.classList.contains('gira')) sala.orbita(-dx * .006, dy * .005); else if (agora.id == 'vinis') { puxa.passo += dx + dy; if (Math.abs(puxa.passo) > 40) { escolheDisco(sala.disco + Math.sign(puxa.passo)); puxa.passo = 0 } } else if (e.pointerType != 'mouse' && fase == 'solto') sala.anda(-dx / innerWidth * 2.4);
});
quarto.addEventListener('pointerup', e => {
  const p = puxa; puxa = null; if (!p || p.id != e.pointerId || p.foi > 12 || !sala) return; som.acorda();
  if (fase == 'longe') return chega(); if (agora.tela != 'quarto') return dentro && volta0(); sala.ponteiro(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); const n = sala.acha(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); if (!n && quarto.classList.contains('gira')) return; usa(n); if (e.pointerType != 'mouse') { paira(n); setTimeout(() => sobre == n && paira(''), 1600) }
});
quarto.addEventListener('pointercancel', () => { puxa = null });
const volta0 = () => { som.toca('volta'); if (de() === '') history.back(); else vai('') }; // clicar fora do vidro sai da TV

/* girar a caixa com o mouse ou o dedo */
let pega = null;
document.addEventListener('pointerdown', e => {
  if (entrando && dentro) return tv.pula(); if (e.button) return; const l = e.target.closest?.('.lugar');
  if (l) { pega = { id: e.pointerId, x: e.clientX, t: e.timeStamp }; l.setPointerCapture(e.pointerId); tv?.pega() }
});
document.addEventListener('pointermove', e => { if (e.pointerId != pega?.id) return; tv?.gira((e.clientX - pega.x) * .011, (e.timeStamp - pega.t) / 1000); pega.x = e.clientX; pega.t = e.timeStamp });
const solta = e => { if (e.pointerId == pega?.id) { pega = null; tv?.solta() } };
document.addEventListener('pointerup', solta); document.addEventListener('pointercancel', solta);

$$('.rola').forEach(r => r.addEventListener('scroll', () => tv?.suja(), { passive: true }));
let roda = 0;
addEventListener('wheel', e => {
  if (e.ctrlKey) return; const r = $('.tela.ativa .rola'); if (dentro && r && !r.contains(e.target)) r.scrollTop += e.deltaY; if (dentro || !sala || e.target.closest?.('.discos ol') && $('.discos ol').scrollHeight > $('.discos ol').clientHeight + 2) return;
  if (quarto.classList.contains('gira')) sala.orbita(0, 0, Math.max(-.2, Math.min(.2, e.deltaY * .0011))); else if (agora.id == 'vinis') { roda += e.deltaY; if (Math.abs(roda) > 60) { escolheDisco(sala.disco + Math.sign(roda)); roda = 0 } } else if (fase == 'longe' && Math.abs(e.deltaY) > 3) chega();
}, { passive: true });

/* ── teclado ── */
addEventListener('keydown', e => {
  if (!agora.tela && fase != 'longe' || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key, dx = { ArrowRight: 1, ArrowLeft: -1 }[k] || 0, dy = { ArrowDown: 1, ArrowUp: -1 }[k] || 0, T = agora.tela, el = document.activeElement;
  if (fase == 'longe') { if (dx || dy || k == ' ' && el == corpo || k == 'Enter' && el == corpo) { e.preventDefault(); chega() } return }
  if (entrando && dentro) { if (k == 'Tab') return; e.preventDefault(); return tv.pula() }
  if (k == 'Escape' || k == 'Backspace') { e.preventDefault(); return volta() }
  if (T == 'quarto') {
    if (quarto.classList.contains('gira')) { if (dx || dy) { e.preventDefault(); sala.orbita(dx * .14, -dy * .10) } return }
    if (agora.id == 'vinis') { const d = dx + dy, j = k == 'Home' ? 0 : k == 'End' ? 99 : d ? sala.disco + d : -1; if (d || j >= 0) { e.preventDefault(); escolheDisco(j, true) } return }
    const i = coisas.indexOf(el), d = dx + dy; if (d) { e.preventDefault(); foca(coisas[i < 0 ? 0 : (i + d + coisas.length) % coisas.length], true); paira(document.activeElement.dataset.coisa) } else if (k == 'Enter' && el == corpo) usa('tv'); return;
  }
  if (!dentro) return;
  if (T == 'projetos') {
    const topo = pecas[0].getBoundingClientRect().top, col = pecas.filter(p => Math.abs(p.getBoundingClientRect().top - topo) < 4).length;
    const j = k == 'Home' ? 0 : k == 'End' ? N - 1 : dx ? projeto + dx : dy ? projeto + dy * col : -1;
    if (dx || dy || k == 'Home' || k == 'End') { e.preventDefault(); aponta(pecas[dy > 0 && j >= N && projeto < col ? N - 1 : j]) }
    else if (k == 'Enter' && el == corpo) pecas[projeto].click();
  } else if (T == 'detalhes') {
    if (dy) { e.preventDefault(); $('.tela.ativa .rola').scrollBy({ top: dy * 110, behavior: parado ? 'auto' : 'smooth' }) }
  } else {
    if (T == 'projeto' && dx) { // de um projeto para o outro sem empilhar histórico: "voltar" sempre leva às caixas
      e.preventDefault(); som.toca('abre'); history.replaceState(history.state, '', '#' + PROJETOS[(agora.i + dx + PROJETOS.length) % PROJETOS.length].id); return mostra();
    }
    const l = ops(), i = l.findIndex(a => a.classList.contains('on')), j = k == 'Home' ? 0 : k == 'End' ? l.length - 1 : dy ? (i + dy + l.length) % l.length : -1;
    if (l[j]) { e.preventDefault(); aponta(l[j]) }
    else if (k == 'Enter' && el == corpo) l[i]?.click();
  }
});

/* ── ligar ── */
const tela = s => document.getElementById(s);
const ancora = {
  anel: () => $('#inicio .orbes'), relogio: () => $('.relogio'), peca: i => $('.peca', pecas[i]), cubo: i => cubos[i], palco: () => palco,
  lugar: i => $('.lugar', tela(ITENS[i].id)), lugarDetalhes: i => $('.lugar', tela(ITENS[i].id + '/detalhes')),
};
const espera = ms => new Promise(r => setTimeout(r, ms)), carrega = u => new Promise((ok, ko) => { const i = new Image; i.onload = () => ok(i); i.onerror = () => ko(new Error('não abriu ' + u)); i.src = u });

async function montaSala(avisos) { // cada pedaço que chega completa uma linha da partida
  const bin = fetch(midia.quarto).then(r => { if (!r.ok) throw new Error('quarto: ' + r.status); return r.arrayBuffer() }).then(abreQuarto), luzes = Promise.all([midia.estudio, midia.luminaria, midia.luzTV].map(carrega)); avisos[0](bin); avisos[1](luzes);
  const [dados, mapas] = await Promise.all([bin, luzes]), s = criarSala(dados, mapas, { parado, celular: dedo, anisotropia: Math.min(8, tv.R.capabilities.getMaxAnisotropy()), som: (n, f) => { som.toca(n, f); if (n == 'agulha') som.vitrola(true) } });
  s.aoMover = segue; await tv.R.compileAsync(s.Q.cena, s.Q.cam); return s;
}
async function liga() {
  let l = -1; try { l = +(localStorage.idioma ?? -1) } catch {} if (l != 0 && l != 1) l = /^pt/i.test(navigator.language) ? 0 : 1;
  corpo.dataset.fase = fase; corpo.dataset.modo = 'quarto'; pontos(); addEventListener('resize', pontos); chaveSom.setAttribute('aria-pressed', !som.mudo); fala(l);
  // a lista da partida anda em ordem, mas só depois que o pedaço de cada linha chega
  const linhas = $$('#partida li'), avisos = [], prontos = linhas.map((_, i) => new Promise(r => { avisos[i] = r }).then(() => true, () => false)), andou = (async () => { for (const [i, e] of linhas.entries()) { e.classList.add('vez'); const deu = await prontos[i]; if (!parado) await espera(170); if (!deu) $('b', e).textContent = t('falhou'); e.classList.add('feito') } })();
  await Promise.race([Promise.all([document.fonts.load('500 20px Console'), document.fonts.load('16px Pontos')]), espera(2500)]);
  if (!matchMedia('(forced-colors:active)').matches) try { tv = criarTV($('#tv'), ITENS, (n, i) => ancora[n](i), { parado, medida }) } catch (e) { console.warn('Sem 3D neste navegador:', e) }
  if (!tv) { semTV(true); pronto = true; return pressa ? direto(pressa) : rota().id == 'inicio' && !location.hash ? pergunta() : direto(null) }
  raiz.classList.add('tv'); if (DEV) { window.tv = tv; window.som = som } tv.comeca(); $('#tv').addEventListener('webglcontextlost', e => { e.preventDefault(); semTV() }); tv.papeis([midia.templo, midia.guia, midia.olhos]); tv.lingua(L);
  const capas = veste(), discos = criarVinis(() => { sala?.discos(vinis.folha, vinis.itens.length) }); avisos[2](capas); avisos[3](discos);
  try {
    const s = await montaSala(avisos); vinis = await discos; sala = s; s.lingua(L); s.discos(vinis.folha, vinis.itens.length); s.poeParaTocar(0, true); await veste(); escreveVinis(); etiquetas(); avisos[4](); if (DEV) window.sala = s;
    vidro.inert = true; s.clareia(0, true); tv.poeSala(s); await andou;
  } catch (e) { console.warn('Sem o quarto:', e); sala = null; raiz.classList.add('sem-sala'); avisos[4](Promise.reject()); await andou; tv.tamanho() }
  pronto = true; if (pressa) return direto(pressa);
  const r = rota(), voltou = performance.getEntriesByType('navigation')[0]?.type == 'back_forward';
  if (r.tela == 'quarto' || r.tela == 'inicio' && !location.hash) { if (!voltou) return pergunta() } direto(null);
}
function pergunta() { $('.linguas').classList.add('pode'); if (partida.contains(document.activeElement) || document.activeElement == corpo) foca(linguas[L], false) }
function comeca(l) { // idioma escolhido
  if (fase != 'partida' || !$('.linguas.pode')) return; fala(l, true); partida.classList.add('foi'); partida.inert = true;
  if (!sala) { fase = corpo.dataset.fase = 'solto'; entrando = !!tv && !parado; mostra(); return ligaTV() }
  fase = corpo.dataset.fase = 'longe'; quarto.classList.add('aponta'); sala.ir('longe', true); sala.clareia(1); avisa(); foca(legenda, false);
}
function chega() { // o primeiro clique no quarto: a câmera senta no sofá e a TV liga
  if (fase != 'longe') return; fase = corpo.dataset.fase = 'solto'; quarto.classList.remove('aponta'); som.toca('abre', .7); entrando = !parado; mostra(); setTimeout(() => ligaTV(), parado ? 0 : 900);
}
let ligou = false, pronto = false, pressa = null; // pressa: pediu para pular o quarto antes de tudo chegar
function ligaTV(ja) { // na primeira vez, passa a entrada
  if (ligou || !tv) return; ligou = true; som.toca('liga'); tv.liga(ja || parado); if (ja) { entrando = false; return } if (entrando) tv.abre(() => { if (!entrando) return; entrando = false; poeTela(agora); escreve(); if (dentro && (document.activeElement == corpo || rodape.contains(document.activeElement))) foca(foco) });
}
function direto(id) { // sem passar pelo quarto: endereço de um projeto, botão "ir direto" ou volta de outro site
  if (id && location.hash != '#' + id) history.replaceState(null, '', '#' + id); if (!pronto) { pressa = id; return } fase = corpo.dataset.fase = 'solto'; partida.classList.add('foi'); partida.inert = true; ligou = true; tv?.liga(true); sala?.clareia(1); mostra(true); if (dentro) foca(foco, false);
}
function semTV(inicio) { // a mesma página, sem o 3D: capas em CSS e as peças direto no palco
  tv?.para(); tv = sala = null; entrando = false; raiz.classList.remove('tv'); raiz.classList.add('sem-tv', 'sem-sala'); vidro.removeAttribute('style'); vidro.inert = false; ancora.peca(N - 1).style.setProperty('--cor', PASTA.cor); veste(); $$('#partida li').forEach(e => e.classList.add('feito')); if (!inicio) { noAr = null; mostra(true) }
}
liga();
