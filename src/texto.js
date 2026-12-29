/*
  Espelho do texto. A página é HTML comum: dá para selecionar, ampliar, clicar e ouvir num leitor de tela.
  Aqui cada palavra visível é redesenhada num canvas, no mesmo lugar e com a mesma cor, para passar pelo
  mesmo sinal de TV que o 3D. O texto original fica por cima, transparente.
*/
export function criarTexto() {
  const tela = document.createElement('canvas'), x = tela.getContext('2d');
  const faixa = document.createRange(), sobe = new Map();
  let escala = 1, altura = 1, X0 = 0, Y0 = 0, letras = []; // X0, Y0: onde a imagem da TV começa na página

  const ascendente = f => {
    if (!sobe.has(f)) { x.font = f; sobe.set(f, x.measureText('H').fontBoundingBoxAscent) }
    return sobe.get(f);
  };

  function solta() { // primeiro todos os contornos, depois todas as letras: um não come o outro
    x.lineJoin = 'round'; x.strokeStyle = '#000';
    for (const l of letras) { x.font = l.f; x.globalAlpha = l.a * .82; x.lineWidth = l.c * .15; x.strokeText(l.t, l.x, l.y) }
    for (const l of letras) { x.font = l.f; x.globalAlpha = l.a; x.fillStyle = l.cor; x.fillText(l.t, l.x, l.y) }
    letras = [];
  }

  function palavra(n, i, j, corte, l) {
    faixa.setStart(n, i); faixa.setEnd(n, j); const rs = faixa.getClientRects(), r = rs[0]; if (!r) return;
    if (rs[rs.length - 1].top - r.top > 2) { // quebrada no hífen: cada pedaço vai para a sua linha
      let k = i + 1; for (; k < j - 1; k++) { faixa.setStart(n, k); faixa.setEnd(n, k + 1); if (faixa.getBoundingClientRect().top - r.top > 2) break }
      palavra(n, i, k, corte, l); return palavra(n, k, j, corte, l);
    }
    if (!r.width || r.bottom < Y0 || r.top > Y0 + altura || corte && (r.bottom < corte.top || r.top > corte.bottom)) return;
    letras.push({ ...l, t: n.data.slice(i, j), x: r.left - X0, y: r.top - Y0 + l.alto });
  }

  function anda(el, alfa, corte) {
    if (el.classList.contains('so-leitor')) return;
    const st = getComputedStyle(el); if (st.display == 'none' || st.visibility == 'hidden') return;
    alfa *= +st.opacity; if (alfa < .01) return;
    let caixa = null;
    if (el.classList.contains('rola')) {
      solta(); corte = el.getBoundingClientRect(); caixa = { left: corte.left - X0, top: corte.top - Y0, bottom: corte.bottom - Y0, width: corte.width, height: corte.height };
      x.save(); x.beginPath(); x.rect(caixa.left, caixa.top, caixa.width, caixa.height); x.clip();
    }
    const c = parseFloat(st.fontSize), f = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
    for (const n of el.childNodes) {
      if (n.nodeType == 1) { anda(n, alfa, corte); continue }
      if (n.nodeType != 3 || !n.data.trim()) continue;
      const l = { f, c, cor: st.color, a: alfa, alto: ascendente(f) };
      for (const m of n.data.matchAll(/\S+/g)) palavra(n, m.index, m.index + m[0].length, corte, l);
    }
    if (caixa) { // some aos poucos no topo e no pé da área que rola
      solta(); x.restore(); x.save(); x.globalCompositeOperation = 'destination-out'; x.globalAlpha = 1;
      const t = Math.min(caixa.height * .12, 70), apaga = (y, h, a, b) => { const g = x.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, `rgba(0,0,0,${b})`); x.fillStyle = g; x.fillRect(caixa.left - 9, y, caixa.width + 18, h) };
      if (el.scrollTop > 2) apaga(caixa.top, t, 1, 0);
      if (el.scrollTop < el.scrollHeight - el.clientHeight - 2) apaga(caixa.bottom - t, t, 0, 1);
      x.restore();
    }
  }

  return {
    tela,
    tamanho(w, h, e, c) { escala = e; altura = c.h; X0 = c.x; Y0 = c.y; tela.width = Math.max(2, w); tela.height = Math.max(2, h); sobe.clear() },
    desenha(raizes) {
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, tela.width, tela.height);
      x.setTransform(escala, 0, 0, escala, 0, 0); x.textBaseline = 'alphabetic';
      for (const r of raizes) if (r) anda(r, 1, null);
      solta();
    },
  };
}
