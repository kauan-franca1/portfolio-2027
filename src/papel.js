/* O que está escrito nas coisas do quarto: marca da TV, cartão de memória, carta, pasta e caixote. */
import { escreveEm } from './quarto.js';

export function etiquetas(l, lugar) {
  const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 512 }), x = c.getContext('2d'), ret = (a, b, w, h, k) => { x.fillStyle = k; x.fillRect(a, b, w, h) };
  const poe = (k, fundo, f) => { const [X, Y, w, h] = lugar[k]; x.save(); x.beginPath(); x.rect(X - 4, Y - 4, w + 8, h + 8); x.clip(); x.translate(X, Y); ret(-4, -4, w + 8, h + 8, fundo); f?.(w, h); x.restore() };
  ret(0, 0, 1024, 512, '#f4f3ee');
  poe('marca', '#2a2926', () => escreveEm(x, 'CHUVISCO', 9, 5, 3, '#d8d3c4')); // chuvisco é o chiado da TV fora do ar
  poe('cartao', '#ff4a14', w => { ret(8, 20, w - 16, 76, '#f4f3ee'); ret(8, 20, w - 16, 10, '#141414'); escreveEm(x, '8 MB', 16, 48, 3, '#141414') });
  poe('estencil', '#ffffff', w => { const s = l ? 'MOST PLAYED' : 'MAIS OUVIDOS'; escreveEm(x, s, Math.round((w - s.length * 12 + 2) / 2), 4, 2, '#000') });
  poe('carta', '#efe9d8', (w, h) => {
    for (let i = -2; i < 40; i++) { x.fillStyle = i % 2 ? '#c8281c' : '#2540b8'; for (const b of [0, h - 12]) { x.beginPath(); x.moveTo(i * 22, b); x.lineTo(i * 22 + 11, b); x.lineTo(i * 22 + 3, b + 12); x.lineTo(i * 22 - 8, b + 12); x.fill() } }
    escreveEm(x, l ? 'WRITE' : 'ESCREVA', 30, 98, 4, '#141414'); ret(30, 142, 200, 2, '#8c8676'); escreveEm(x, 'Mauá, SP, Brasil', 30, 154, 2, '#3a3630');
    ret(222, 28, 60, 72, '#fbf8ee'); ret(227, 33, 50, 62, '#a01024'); x.fillStyle = '#f4efe0'; x.beginPath(); x.moveTo(231, 64); x.quadraticCurveTo(252, 40, 273, 64); x.quadraticCurveTo(252, 88, 231, 64); x.fill(); x.fillStyle = '#141414'; x.beginPath(); x.arc(252, 64, 10, 0, 7); x.fill();
  });
  poe('pasta', '#d9cfb0', w => { escreveEm(x, 'VISUAL', 26, 34, 6, '#141414'); (l ? ['The cat', 'Guaraná eyes', 'DCE guide', 'Temple bell', 'Market panel', 'The horse'] : ['O gato', 'Olhos de guaraná', 'Guia do DCE', 'O sino', 'Painel de mercado', 'O cavalo']).forEach((s, i) => escreveEm(x, s, 28, 108 + i * 21, 2, '#3a3630')); ret(w - 50, 30, 26, 50, '#ff2a0a') });
  poe('folha', '#f4f3ee'); poe('verso', '#a01024');
  return c;
}
