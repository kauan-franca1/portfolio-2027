/*
  A entrada, escrita na grade de letras: um corte seco por projeto, as letras despencam e sobra o nome,
  que encolhe e vira os orbes do menu. É o único lugar do site em que o nome aparece grande.
  Anda a 15 quadros por segundo e troca de cor sem suavizar, como nos vídeos de tipografia que inspiraram a entrada.
*/
import { COR, acaso, aceso, letra } from './grade.js';
import { em } from './projetos.js';

const QPS = 15, CORTE = .28, F = { queda: 2.24, nome: 2.99, some: 3.9, fim: 4.25 }, NOME = ['KAUAN', 'FRANÇA']; // quando começa cada parte, em segundos
const { floor, round, min, max } = Math, limita = (v, a = 0, b = 1) => min(b, max(a, v)), so = s => s.replace(/[’‘]/g, "'").replace(/[“”]/g, '"');

export function criarAbertura(g, itens) {
  let ativa = false, t = 0, q = -1, l = 0, foto = null, fim = null;
  const linhas = (y, de, ate, f) => { for (let x = de; x < ate; x++) f(x, y) };
  const corrido = (s, passo, tinta, fundo) => { const c = [...so(s) + '  '], n = c.length; for (let y = 0; y < g.R; y++) for (let x = 0; x < g.C; x++) g.poe(x, y, c[(x + y * 37 + passo) % n], tinta, fundo) };

  function corte(i, k) { // a palavra e as cores da capa de cada projeto
    const p = itens[i], T = COR[p.abertura[1]], B = COR[p.abertura[2]], s = em(p.abertura[0], l), n = s.length;
    corrido(em(p.papel, l), k * 11, T, B);
    if (i % 3 == 1) { // a palavra repetida em faixas que andam para lados contrários, uma sim e uma não invertida
      const ey = max(1, round(g.R / 45)), h = 8 * ey, w = 6 * (n + 1), F_ = Math.ceil(g.R / h); for (let a = 0; a < F_; a++) { const v = (a + i) % 2, d = (a % 2 ? 1 : -1) * k * 4 + a * 11; if (v) for (let y = a * h; y < (a + 1) * h; y++) linhas(y, 0, g.C, (x, j) => g.poe(x, j, null, B, T)); for (let x = (d % w + w) % w - w; x < g.C; x += w) g.grande(x, a * h, s, 1, ey, v ? T : B, v ? B : T) } return;
    }
    const ex = max(1, floor((g.C + 1) / (6 * n - 1))), topo = floor(g.R / 8);
    if (i % 3 == 2) for (let a = 0; a < n; a++) { const ey = max(1, floor(topo * .62)), y = round((a + k) % 3 / 2 * (g.R - 8 * ey)); g.grande(round(a * g.C / n) + 1, y, s[a], max(1, floor(g.C / n / 6)), ey, B, T) } // letras soltas, cada uma numa altura
    else { const ey = [max(1, floor(topo / 4)), max(1, floor(topo / 2)), topo][min(2, k)]; g.grande(floor((g.C - (6 * n - 1) * ex) / 2), floor((g.R - 8 * ey) / 2), s, ex, ey, B, T) } // a palavra estica até bater nas bordas
  }
  const nome = () => { // onde cabe o nome: numa linha, ou em duas com a tela em pé
    const junto = g.C > 90, L = junto ? [NOME.join(' ')] : NOME, m = max(...L.map(s => s.length)), ex = max(1, floor(g.C * .94 / (6 * m - 1))), ey = max(1, round(ex * (junto ? 1.5 : 2))), y0 = floor((g.R - 8 * ey * L.length) / 2); return L.map((s, i) => ({ s, ex, ey, x: floor((g.C - (6 * s.length - 1) * ex) / 2), y: y0 + i * 8 * ey }));
  };
  function cai(k) {
    foto ||= g.d.slice(); g.limpa(); for (let x = 0; x < g.C; x++) { const d = max(0, k * 1.5 - acaso(x, 5) * .5), c = floor(d * d * g.R * 1.05); for (let y = c; y < g.R; y++) { const i = ((y - c) * g.C + x) * 4; g.poe(x, y, foto[i], foto[i + 1], foto[i + 2], foto[i + 3]) } }
    escreve(0);
  }
  function escreve(some) { // no fim cada letra encolhe para o próprio centro, de onde nasce um orbe
    const r = [...'KAUANFRANÇA']; for (const p of nome()) [...p.s].forEach((c, n) => { const k = letra(c), w = 6 * p.ex, h = 8 * p.ey; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (aceso(k, floor(i / p.ex), floor(j / p.ey)) && Math.hypot((i - w * .42) / w, (j - h / 2) / h) < .72 * (1 - some)) { const x = p.x + n * w + i, y = p.y + j; g.poe(x, y, r[(x + y * 3) % 11], COR.preto, COR.branco) } });
  }
  function acaba() { if (!ativa) return; ativa = false; foto = null; g.limpa(); const f = fim; fim = null; f?.() }

  return {
    get ativa() { return ativa },
    tamanho() { foto = null; q = -1 }, lingua(v) { l = v },
    abre(f) { ativa = true; t = 0; q = -1; fim = f }, pula: acaba,
    letras(n) { const r = []; for (const p of nome()) [...p.s].forEach((c, i) => { if (c != ' ') r.push([p.x + (i * 6 + 2.5) * p.ex, p.y + 4 * p.ey]) }); return [...Array(n)].map((_, i) => r[floor(i * r.length / n)]) }, // o centro de cada letra
    passo(dt) {
      if (!ativa) return; t += dt; const n = floor(t * QPS); if (n == q) return; q = n;
      if (t < F.queda) { const i = floor(t / CORTE); corte(min(7, i), floor((t - i * CORTE) * QPS + .01)) } else if (t < F.nome) cai((t - F.queda) / (F.nome - F.queda)); else if (t < F.fim) { g.limpa(); escreve(Math.ceil(limita((t - F.some) / (F.fim - F.some)) * 5) / 5) } else acaba();
    },
  };
}
