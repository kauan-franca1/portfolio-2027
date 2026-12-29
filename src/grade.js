/*
  A grade de letras: casas de 6 × 8 pontos que cobrem a tela. Cada casa guarda letra, tinta, fundo e modo.
    0  vazia: aparece o 3D
    1  aparece exatamente o que foi escrito aqui
    3  o pedaço do 3D que está ali vira letra
*/
import { letra, aceso, LC, LA } from './letras.js';

export const COR = { nada: 0, preto: 1, branco: 2, azul: 3, vermelho: 4, amarelo: 5, ciano: 6, claro: 7, cinza: 8, escuro: 9, limao: 10, laranja: 11, lilas: 12 };
export const PALETA = ['#000000', '#000000', '#f4f3ee', '#1212ff', '#ff2a0a', '#fff000', '#00e1ff', '#c9c8c2', '#8a8984', '#2b2b2a', '#c8ff00', '#ff8a1e', '#bea5fc', '#1d1d21', '#e4ecf7', '#07070b'];
for (let i = 0; i < 16; i++) { const v = Math.round((i / 15) ** 1.15 * 238).toString(16).padStart(2, '0'); PALETA.push('#' + v + v + v) } // 16 a 31: do preto ao branco
export const cinza = v => 16 + Math.max(0, Math.min(15, Math.round(v * 15)));
export const acaso = (a, b = 0, c = 0) => { let h = Math.imul(a * 374761393 + b * 668265263 + c * 2147483647 | 0, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 };

export function criarGrade() {
  const g = {
    C: 1, R: 1, d: new Uint8Array(4), sujo: true,
    tamanho(C, R) { g.C = C; g.R = R; g.d = new Uint8Array(C * R * 4); g.sujo = true },
    limpa() { g.d.fill(0); g.sujo = true },
    poe(x, y, c, tinta, fundo, modo = 1) { // letra null: fica a que já estava e só a cor muda
      if (x < 0 || y < 0 || x >= g.C || y >= g.R) return; const i = (y * g.C + x) * 4;
      if (c !== null) g.d[i] = typeof c == 'number' ? c : letra(c); g.d[i + 1] = tinta; g.d[i + 2] = fundo; g.d[i + 3] = modo; g.sujo = true;
    },
    escreve(x, y, s, tinta, fundo = 1, modo = 1) { let k = x; for (const c of s) g.poe(k++, y, c, tinta, fundo, modo); return k },
    // letras gigantes: cada ponto da fonte vira um bloco de casas, e as letras pequenas que estavam ali continuam dentro
    grande(x, y, s, ex, ey, tinta, fundo, junta = 0) { // junta: quantas casas uma letra chega para perto da outra
      let px = x; for (const c of s) { const k = letra(c); for (let j = 0; j < LA * ey; j++) for (let i = 0; i < LC * ex; i++) if (aceso(k, Math.floor(i / ex), Math.floor(j / ey))) g.poe(px + i, y + j, null, tinta, fundo); px += LC * ex - junta } return px;
    },
  };
  return g;
}
export { letra, aceso };
