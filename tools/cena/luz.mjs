/*
  Calcula a luz do quarto e grava assets/quarto/. Três luzes separadas (estúdio, luminária e TV), para a página misturar ao vivo.
  Uso: node tools/cena/luz.mjs [--mapa 1024] [--raios 128] [--fios 8]
*/
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { cpus, setPriority } from 'node:os';

const PI = Math.PI, sqrt = Math.sqrt, abs = Math.abs, CANAIS = 9;

/* ── o que cada fio de trabalho faz ── */
function trabalha({ nos, tri, dono, idx, lm, porVert, albedo, pontos, alvo, E, D, Q, mapa, LUZES, TELA, fila, n, raios, sombra, passo, bloco }) {
  const F = new Float32Array(nos), I = new Int32Array(nos), pilha = new Int32Array(96); let hT = 0, hK = -1, hU = 0, hV = 0, costas = false;
  function raio(ox, oy, oz, dx, dy, dz, tm, qualquer) { // hK: posição do triângulo na árvore, ou -1
    const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz; let sp = 0, no = 0; hK = -1; hT = tm;
    for (;;) {
      const b = no * 8, c = I[b + 7];
      if (c > 0) {
        for (let k = I[b + 3], f = k + c; k < f; k++) {
          const p = k * 9, ax = tri[p + 3], ay = tri[p + 4], az = tri[p + 5], bx = tri[p + 6], by = tri[p + 7], bz = tri[p + 8], px = dy * bz - dz * by, py = dz * bx - dx * bz, pz = dx * by - dy * bx, det = ax * px + ay * py + az * pz; if (det > -1e-14 && det < 1e-14) continue;
          const inv = 1 / det, tx = ox - tri[p], ty = oy - tri[p + 1], tz = oz - tri[p + 2], u = (tx * px + ty * py + tz * pz) * inv; if (u < 0 || u > 1) continue; const qx = ty * az - tz * ay, qy = tz * ax - tx * az, qz = tx * ay - ty * ax, v = (dx * qx + dy * qy + dz * qz) * inv; if (v < 0 || u + v > 1) continue;
          const t = (bx * qx + by * qy + bz * qz) * inv; if (t > 2e-5 && t < hT) { hT = t; hK = k; hU = u; hV = v; costas = det < 0; if (qualquer) return true }
        }
        if (!sp) break; no = pilha[--sp]; continue;
      }
      const l = I[b + 3], L = l * 8, R = L + 8;
      let a0 = (F[L] - ox) * ix, a1 = (F[L + 4] - ox) * ix, m = a0 < a1 ? a0 : a1, M = a0 < a1 ? a1 : a0; a0 = (F[L + 1] - oy) * iy; a1 = (F[L + 5] - oy) * iy; if (a0 > a1) { const s = a0; a0 = a1; a1 = s } if (a0 > m) m = a0; if (a1 < M) M = a1; a0 = (F[L + 2] - oz) * iz; a1 = (F[L + 6] - oz) * iz; if (a0 > a1) { const s = a0; a0 = a1; a1 = s } if (a0 > m) m = a0; if (a1 < M) M = a1; const dl = M >= m && M > 0 && m < hT ? m : 1e30;
      a0 = (F[R] - ox) * ix; a1 = (F[R + 4] - ox) * ix; m = a0 < a1 ? a0 : a1; M = a0 < a1 ? a1 : a0; a0 = (F[R + 1] - oy) * iy; a1 = (F[R + 5] - oy) * iy; if (a0 > a1) { const s = a0; a0 = a1; a1 = s } if (a0 > m) m = a0; if (a1 < M) M = a1; a0 = (F[R + 2] - oz) * iz; a1 = (F[R + 6] - oz) * iz; if (a0 > a1) { const s = a0; a0 = a1; a1 = s } if (a0 > m) m = a0; if (a1 < M) M = a1; const dr = M >= m && M > 0 && m < hT ? m : 1e30;
      if (dl < 1e30) { if (dr < 1e30) { if (dl < dr) { pilha[sp++] = l + 1; no = l } else { pilha[sp++] = l; no = l + 1 } } else no = l } else if (dr < 1e30) no = l + 1; else { if (!sp) break; no = pilha[--sp] }
    }
    return hK >= 0;
  }
  let sm = 1; const acaso = () => { sm = Math.imul(sm ^ sm >>> 15, 1 | sm); sm ^= sm + Math.imul(sm ^ sm >>> 7, 61 | sm); return ((sm ^ sm >>> 14) >>> 0) / 4294967296 };
  // luz de estúdio: um painel grande virado para o cenário
  const S = LUZES.estudio, f = [0, 1, 2].map(i => S.alvo[i] - S.p[i]), fl = Math.hypot(...f), fn = f.map(v => v / fl), sx = [fn[2], 0, -fn[0]], sl = Math.hypot(...sx); for (let i = 0; i < 3; i++) sx[i] /= sl; const sy = [fn[1] * sx[2] - fn[2] * sx[1], fn[2] * sx[0] - fn[0] * sx[2], fn[0] * sx[1] - fn[1] * sx[0]], sA = S.w * S.h;
  const C = LUZES.cupula, cA = PI * (C.r0 + C.r1) * Math.hypot(C.y1 - C.y0, C.r0 - C.r1), tA = TELA.w * TELA.h, lado = Math.ceil(sqrt(sombra)), ns = lado * lado;
  const ve = (px, py, pz, x, y, z) => { const dx = x - px, dy = y - py, dz = z - pz, d = sqrt(dx * dx + dy * dy + dz * dz); return !raio(px, py, pz, dx / d, dy / d, dz / d, d - 1e-4, true) };
  function direta(px, py, pz, nx, ny, nz, o) {
    let e0 = 0, e1 = 0, e2 = 0;
    for (let j = 0; j < lado; j++) for (let i = 0; i < lado; i++) {
      { const a = ((i + acaso()) / lado - .5) * S.w, b = ((j + acaso()) / lado - .5) * S.h, x = S.p[0] + sx[0] * a + sy[0] * b, y = S.p[1] + sx[1] * a + sy[1] * b, z = S.p[2] + sx[2] * a + sy[2] * b, dx = x - px, dy = y - py, dz = z - pz, q = dx * dx + dy * dy + dz * dz, d = sqrt(q), c1 = (dx * nx + dy * ny + dz * nz) / d, c2 = -(dx * fn[0] + dy * fn[1] + dz * fn[2]) / d; if (c1 > 0 && c2 > 0 && ve(px, py, pz, x, y, z)) e0 += c1 * c2 / q * sA }
      { const a = (i + acaso()) / lado * 2 * PI, h = (j + acaso()) / lado, r = C.r0 + (C.r1 - C.r0) * h + .004, ux = Math.sin(a), uz = Math.cos(a), x = C.p[0] + ux * r, y = C.y0 + (C.y1 - C.y0) * h, z = C.p[2] + uz * r, dx = x - px, dy = y - py, dz = z - pz, q = dx * dx + dy * dy + dz * dz, d = sqrt(q), c1 = (dx * nx + dy * ny + dz * nz) / d, c2 = -(dx * ux + dz * uz) / d; if (c1 > 0 && c2 > 0 && ve(px, py, pz, x, y, z)) e1 += c1 * c2 / Math.max(q, 1e-3) * cA }
      { const a = acaso() * 2 * PI, r = .030 * sqrt((j + acaso()) / lado), h = (i + acaso()) / lado - .5, x = C.p[0] + Math.sin(a) * .042, y = C.bulbo + h * .07, z = C.p[2] + Math.cos(a) * .042, dx = x - px, dy = y - py, dz = z - pz, q = dx * dx + dy * dy + dz * dz, d = sqrt(q), c1 = (dx * nx + dy * ny + dz * nz) / d; if (c1 > 0 && ve(px, py, pz, x, y, z)) e1 += c1 / Math.max(q, .004) * .085 }
      { const x = ((i + acaso()) / lado - .5) * TELA.w, y = TELA.y + ((j + acaso()) / lado - .5) * TELA.h, z = TELA.z + .0175, dx = x - px, dy = y - py, dz = z - pz, q = dx * dx + dy * dy + dz * dz, d = sqrt(q), c1 = (dx * nx + dy * ny + dz * nz) / d, c2 = -dz / d; if (c1 > 0 && c2 > 0 && ve(px, py, pz, x, y, z)) e2 += c1 * c2 / Math.max(q, 1e-3) * tA }
    }
    D[o] = D[o + 1] = D[o + 2] = e0 / ns; D[o + 3] = D[o + 4] = D[o + 5] = e1 / ns; D[o + 6] = D[o + 7] = D[o + 8] = e2 / ns;
  }
  const s = new Float64Array(CANAIS);
  function colhe(px, py, pz, nx, ny, nz, o, k) {
    const a = abs(nx) > .9 ? 0 : 1, b = 1 - a; let tx = b * 0 - nz * 0 + (a ? nz * 0 : 0), ux, uy, uz; // base em volta da normal
    if (a) { const l = sqrt(ny * ny + nz * nz); ux = 0; uy = nz / l; uz = -ny / l } else { const l = sqrt(nx * nx + nz * nz); ux = -nz / l; uy = 0; uz = nx / l } const vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux, r1 = acaso(), r2 = acaso(); s.fill(0); let dentro = 0;
    for (let i = 0; i < raios; i++) {
      const q = (i + r1) / raios, g = (i * .6180339887 + r2) % 1 * 2 * PI, r = sqrt(q), z = sqrt(1 - q), x = r * Math.cos(g), y = r * Math.sin(g), dx = ux * x + vx * y + nx * z, dy = uy * x + vy * y + ny * z, dz = uz * x + vz * y + nz * z;
      if (!raio(px, py, pz, dx, dy, dz, 60, false)) { const c = .10 + .16 * Math.max(0, dy); s[0] += c; s[1] += c; s[2] += c * 1.04; continue } // o ar do estúdio também clareia um pouco
      if (costas) { if (hT < .25) dentro++; continue }
      const t = dono[hK], m = t * 3, i0 = idx[m], i1 = idx[m + 1], i2 = idx[m + 2], w = 1 - hU - hV, al = porVert[t * 2 + 1] * 3, A = albedo[al] , B = albedo[al + 1], G = albedo[al + 2];
      if (porVert[t * 2]) for (let c = 0; c < CANAIS; c += 3) { const a0 = (mapa * mapa + i0) * CANAIS + c, a1 = (mapa * mapa + i1) * CANAIS + c, a2 = (mapa * mapa + i2) * CANAIS + c; s[c] += A * (E[a0] * w + E[a1] * hU + E[a2] * hV); s[c + 1] += B * (E[a0 + 1] * w + E[a1 + 1] * hU + E[a2 + 1] * hV); s[c + 2] += G * (E[a0 + 2] * w + E[a1 + 2] * hU + E[a2 + 2] * hV) }
      else { const X = Math.round(lm[i0 * 2] * w + lm[i1 * 2] * hU + lm[i2 * 2] * hV), Y = Math.round(lm[i0 * 2 + 1] * w + lm[i1 * 2 + 1] * hU + lm[i2 * 2 + 1] * hV), e = (Y * mapa + X) * CANAIS; for (let c = 0; c < CANAIS; c += 3) { s[c] += A * E[e + c]; s[c + 1] += B * E[e + c + 1]; s[c + 2] += G * E[e + c + 2] } }
    }
    for (let c = 0; c < CANAIS; c++) Q[o + c] = s[c] / raios * (c < 3 ? 1 : 1); Q[o + CANAIS] = dentro / raios;
  }
  for (;;) {
    const i0 = Atomics.add(fila, 0, bloco); if (i0 >= n) return;
    for (let i = i0; i < Math.min(n, i0 + bloco); i++) { sm = Math.imul(i + 1, 2654435761) + passo * 7919 | 0; const p = i * 6; passo ? colhe(pontos[p], pontos[p + 1], pontos[p + 2], pontos[p + 3], pontos[p + 4], pontos[p + 5], i * 10, i) : direta(pontos[p], pontos[p + 1], pontos[p + 2], pontos[p + 3], pontos[p + 4], pontos[p + 5], i * CANAIS) }
  }
}

if (!isMainThread) { try { setPriority(10) } catch {} parentPort.on('message', d => { trabalha({ ...workerData, ...d }); parentPort.postMessage(1) }) }
else {
  const { quarto, LUZES, TELA, PAPEL, TIPO, ETIQUETAS } = await import('./quarto.mjs'), { empacota } = await import('./forma.mjs'), { writeFileSync, mkdirSync, statSync } = await import('node:fs'), { spawnSync } = await import('node:child_process'), { gzipSync } = await import('node:zlib');
  const op = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : isNaN(process.argv[i + 1]) ? process.argv[i + 1] : +process.argv[i + 1] }, MAPA = op('mapa', 1024), RAIOS = op('raios', 128), SOMBRA = op('sombra', 36), FIOS = op('fios', Math.min(8, cpus().length - 2)), SAIDA = new URL(op('saida', '../../assets/quarto/'), import.meta.url);
  const t0 = performance.now(), diz = s => console.log(`${((performance.now() - t0) / 1000).toFixed(1).padStart(6)} s  ${s}`), comp = (V, n) => new V(new SharedArrayBuffer(n * V.BYTES_PER_ELEMENT));
  const c = quarto(), nv = c.n, nt = c.I.length / 3, emp = empacota(c.retalhos, MAPA); if (!emp) throw new Error('os retalhos não couberam no mapa'); diz(`${nv} vértices, ${nt} triângulos; mapa ${MAPA}, cada ponto vale ${(emp.texel * 1000).toFixed(2)} mm, uso ${(emp.uso * 100).toFixed(0)}%`);

  /* posição de cada vértice no mapa de luz */
  const lm = comp(Float32Array, nv * 2), idx = comp(Int32Array, nt * 3), porVert = comp(Int32Array, nt * 2), albedo = comp(Float32Array, c.materiais.length * 3); idx.set(c.I);
  for (let i = 0; i < nv; i++) { const r = c.retalhos[c.R[i]]; if (r.vertice) continue; lm[i * 2] = r.X + (c.L[i * 2] - r.x0) * r.e; lm[i * 2 + 1] = r.Y + (c.L[i * 2 + 1] - r.y0) * r.e }
  const linear = h => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); c.materiais.forEach((m, i) => albedo.set(linear(m.media || m.cor), i * 3)); for (let t = 0; t < nt; t++) { const v = c.I[t * 3]; porVert[t * 2] = c.retalhos[c.R[v]].vertice ? 1 : 0; porVert[t * 2 + 1] = c.M[v] }

  /* árvore de caixas para os raios */
  const tela = c.mat('tela'), fora = new Set([tela]), lista = []; const leves = c.pecas.filter(p => p.leve).map(p => [p.i0 / 3, p.i1 / 3]); for (let t = 0; t < nt; t++) if (!fora.has(c.M[c.I[t * 3]]) && !leves.some(([a, b]) => t >= a && t < b)) lista.push(t);
  const cen = new Float32Array(nt * 3), lim = new Float32Array(nt * 6); for (const t of lista) for (let k = 0; k < 3; k++) { const a = c.P[c.I[t * 3] * 3 + k], b = c.P[c.I[t * 3 + 1] * 3 + k], d = c.P[c.I[t * 3 + 2] * 3 + k]; lim[t * 6 + k] = Math.min(a, b, d); lim[t * 6 + 3 + k] = Math.max(a, b, d); cen[t * 3 + k] = (a + b + d) / 3 }
  const ord = Int32Array.from(lista), nosB = new SharedArrayBuffer(lista.length * 2 * 32), F = new Float32Array(nosB), I = new Int32Array(nosB); let usados = 1;
  (function divide(no, i0, i1) {
    const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], m = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = i0; i < i1; i++) for (let k = 0, t = ord[i]; k < 3; k++) { b[k] = Math.min(b[k], lim[t * 6 + k]); b[k + 3] = Math.max(b[k + 3], lim[t * 6 + 3 + k]); m[k] = Math.min(m[k], cen[t * 3 + k]); m[k + 3] = Math.max(m[k + 3], cen[t * 3 + k]) }
    for (let k = 0; k < 3; k++) { F[no * 8 + k] = b[k] - 1e-6; F[no * 8 + 4 + k] = b[k + 3] + 1e-6 } const n = i1 - i0, area = q => { const x = q[3] - q[0], y = q[4] - q[1], z = q[5] - q[2]; return x < 0 ? 0 : x * y + y * z + z * x }; let melhor = 1e30, eixo = -1, corte = 0;
    if (n > 3) for (let k = 0; k < 3; k++) { const w = m[k + 3] - m[k]; if (w < 1e-9) continue; const N = 16, B = [...Array(N)].map(() => ({ n: 0, b: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9] })); for (let i = i0; i < i1; i++) { const t = ord[i], q = B[Math.min(N - 1, Math.floor((cen[t * 3 + k] - m[k]) / w * N))]; q.n++; for (let j = 0; j < 3; j++) { q.b[j] = Math.min(q.b[j], lim[t * 6 + j]); q.b[j + 3] = Math.max(q.b[j + 3], lim[t * 6 + 3 + j]) } }
      const E = [], junta = (a, d) => a.map((v, j) => j < 3 ? Math.min(v, d[j]) : Math.max(v, d[j])); let q = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], s = 0; for (let i = 0; i < N - 1; i++) { q = junta(q, B[i].b); s += B[i].n; E[i] = area(q) * s } q = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; s = 0; for (let i = N - 1; i > 0; i--) { q = junta(q, B[i].b); s += B[i].n; const custo = E[i - 1] + area(q) * s; if (s && s < n && custo < melhor) { melhor = custo; eixo = k; corte = i } } }
    if (eixo < 0 || n <= 12 && melhor >= area(b) * n) { if (n > 60) { /* centros iguais: corta ao meio */ const h = i0 + (n >> 1), l = usados; usados += 2; I[no * 8 + 3] = l; I[no * 8 + 7] = 0; divide(l, i0, h); divide(l + 1, h, i1); return } I[no * 8 + 3] = i0; I[no * 8 + 7] = n; return }
    const w = m[eixo + 3] - m[eixo]; let a = i0, d = i1 - 1; while (a <= d) { if (Math.min(15, Math.floor((cen[ord[a] * 3 + eixo] - m[eixo]) / w * 16)) < corte) a++; else { const s = ord[a]; ord[a] = ord[d]; ord[d] = s; d-- } } const l = usados; usados += 2; I[no * 8 + 3] = l; I[no * 8 + 7] = 0; divide(l, i0, a); divide(l + 1, a, i1);
  })(0, 0, ord.length);
  const tri = comp(Float32Array, ord.length * 9), dono = comp(Int32Array, ord.length); ord.forEach((t, i) => { dono[i] = t; const [a, b, d] = [0, 1, 2].map(k => c.I[t * 3 + k] * 3); for (let k = 0; k < 3; k++) { tri[i * 9 + k] = c.P[a + k]; tri[i * 9 + 3 + k] = c.P[b + k] - c.P[a + k]; tri[i * 9 + 6 + k] = c.P[d + k] - c.P[a + k] } }); diz(`árvore com ${usados} nós`);

  /* um ponto do quarto para cada ponto do mapa */
  const NM = MAPA * MAPA, dist = new Float32Array(NM).fill(9), qual = new Int32Array(NM).fill(-1), bar = new Float32Array(NM * 2), ret = new Int32Array(NM).fill(-1);
  for (let t = 0; t < nt; t++) {
    if (porVert[t * 2]) continue; const [a, b, d] = [0, 1, 2].map(k => c.I[t * 3 + k]), ax = lm[a * 2], ay = lm[a * 2 + 1], bx = lm[b * 2] - ax, by = lm[b * 2 + 1] - ay, dx = lm[d * 2] - ax, dy = lm[d * 2 + 1] - ay, det = bx * dy - by * dx; if (abs(det) < 1e-9) continue; const x0 = Math.floor(Math.min(ax, ax + bx, ax + dx)) - 2, x1 = Math.ceil(Math.max(ax, ax + bx, ax + dx)) + 2, y0 = Math.floor(Math.min(ay, ay + by, ay + dy)) - 2, y1 = Math.ceil(Math.max(ay, ay + by, ay + dy)) + 2;
    for (let y = Math.max(0, y0); y <= Math.min(MAPA - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(MAPA - 1, x1); x++) {
      const px = x - ax, py = y - ay; let u = (px * dy - py * dx) / det, v = (bx * py - by * px) / det, q = 0;
      if (u < 0 || v < 0 || u + v > 1) { let m = 1e9, U = 0, V = 0; for (const [ox, oy, ex, ey, u0, v0, u1, v1] of [[0, 0, bx, by, 0, 0, 1, 0], [0, 0, dx, dy, 0, 0, 0, 1], [bx, by, dx - bx, dy - by, 1, 0, 0, 1]]) { const s = Math.max(0, Math.min(1, ((px - ox) * ex + (py - oy) * ey) / (ex * ex + ey * ey || 1))), D = Math.hypot(px - ox - ex * s, py - oy - ey * s); if (D < m) { m = D; U = u0 + (u1 - u0) * s; V = v0 + (v1 - v0) * s } } q = m; u = U; v = V }
      const k = y * MAPA + x; if (q < dist[k] && q < 2.6) { dist[k] = q; qual[k] = t; bar[k * 2] = u; bar[k * 2 + 1] = v; ret[k] = c.R[a] }
    }
  }
  const alvos = []; for (let k = 0; k < NM; k++) if (qual[k] >= 0) alvos.push(k); const nm = alvos.length, soltos = []; for (let i = 0; i < nv; i++) if (c.retalhos[c.R[i]].vertice) soltos.push(i); const n = nm + soltos.length;
  const pontos = comp(Float32Array, n * 6), dizP = (i, p, q) => { const l = Math.hypot(...q) || 1; for (let k = 0; k < 3; k++) { pontos[i * 6 + k] = p[k] + q[k] / l * 6e-4; pontos[i * 6 + 3 + k] = q[k] / l } };
  alvos.forEach((k, i) => { const t = qual[k], u = bar[k * 2], v = bar[k * 2 + 1], w = 1 - u - v, [a, b, d] = [0, 1, 2].map(j => c.I[t * 3 + j] * 3), mix = A => [0, 1, 2].map(j => A[a + j] * w + A[b + j] * u + A[d + j] * v); dizP(i, mix(c.P), mix(c.N)) }); soltos.forEach((v, i) => dizP(nm + i, [0, 1, 2].map(j => c.P[v * 3 + j]), [0, 1, 2].map(j => c.N[v * 3 + j]))); diz(`${nm} pontos no mapa e ${soltos.length} vértices para iluminar`);

  const E = comp(Float32Array, (NM + nv) * CANAIS), D = comp(Float32Array, n * CANAIS), Q = comp(Float32Array, n * 10), fila = comp(Int32Array, 1);
  const base = { nos: nosB, tri, dono, idx, lm, porVert, albedo, pontos, E, D, Q, mapa: MAPA, LUZES, TELA, fila, n, sombra: SOMBRA, bloco: 256 }, fios = [...Array(FIOS)].map(() => new Worker(new URL(import.meta.url), { workerData: base }));
  const roda = d => { fila[0] = 0; return Promise.all(fios.map(f => new Promise((ok, nao) => { f.once('message', ok); f.once('error', nao); f.postMessage(d) }))) };
  await roda({ passo: 0, raios: 0 }); diz('luz direta');

  /* limpa o ruído sem borrar as quinas, e tapa os pontos que ficaram dentro de outro objeto */
  const lugar = i => i < nm ? alvos[i] : NM + soltos[i - nm], ruim = new Uint8Array(n), pos = new Int32Array(NM).fill(-1); alvos.forEach((k, i) => { pos[k] = i });
  const viz = new Map; if (soltos.length) { const de = new Map(soltos.map((v, i) => [v, nm + i])); for (let t = 0; t < nt; t++) if (porVert[t * 2]) for (let k = 0; k < 3; k++) { const a = de.get(c.I[t * 3 + k]), b = de.get(c.I[t * 3 + (k + 1) % 3]); if (!viz.has(a)) viz.set(a, new Set); if (!viz.has(b)) viz.set(b, new Set); viz.get(a).add(b); viz.get(b).add(a) } }
  function filtra(A, raio, passadas, dura) {
    let de = A; for (let p = 0; p < passadas; p++) { const o = new Float32Array(A.length), salto = 1 << p;
      for (let i = 0; i < nm; i++) { const k = alvos[i], x = k % MAPA, y = (k - x) / MAPA, r = ret[k], P = i * 6, s = new Float64Array(CANAIS); let w = 0;
        for (let j = -raio; j <= raio; j++) for (let h = -raio; h <= raio; h++) { const X = x + h * salto, Y = y + j * salto; if (X < 0 || Y < 0 || X >= MAPA || Y >= MAPA) continue; const q = pos[Y * MAPA + X]; if (q < 0 || ret[Y * MAPA + X] != r || ruim[q] && q != i) continue; const N = pontos[P + 3] * pontos[q * 6 + 3] + pontos[P + 4] * pontos[q * 6 + 4] + pontos[P + 5] * pontos[q * 6 + 5]; if (N < .7) continue; let g = Math.exp(-(h * h + j * j) / (raio * raio * .9)) * N ** 8; if (dura) { let e = 0; for (let c = 0; c < CANAIS; c += 3) { const a = de[i * CANAIS + c], b = de[q * CANAIS + c]; e += (a - b) ** 2 / ((a + b) ** 2 * dura * dura + 1e-9) } g *= Math.exp(-e) } w += g; for (let c = 0; c < CANAIS; c++) s[c] += g * de[q * CANAIS + c] }
        for (let c = 0; c < CANAIS; c++) o[i * CANAIS + c] = s[c] / w }
      for (let i = nm; i < n; i++) { const s = new Float64Array(CANAIS); let w = 0; const soma = (q, g) => { w += g; for (let c = 0; c < CANAIS; c++) s[c] += g * de[q * CANAIS + c] }; if (!ruim[i]) soma(i, 1.6); for (const q of viz.get(i) || []) if (!ruim[q]) soma(q, dura ? .22 : .5); if (!w) soma(i, 1); for (let c = 0; c < CANAIS; c++) o[i * CANAIS + c] = s[c] / w }
      de = o } return de;
  }
  const espalha = (d, q) => { for (let i = 0; i < n; i++) { const e = lugar(i) * CANAIS; for (let c = 0; c < CANAIS; c++) E[e + c] = d[i * CANAIS + c] + (q ? q[i * CANAIS + c] : 0) } tapa() };
  const buracos = []; function tapa() { // o que ficou escondido copia o vizinho mais claro de verdade; depois o mapa inteiro é preenchido
    const ok = new Uint8Array(NM); for (let i = 0; i < nm; i++) if (!ruim[i]) ok[alvos[i]] = 1; let borda = []; for (let k = 0; k < NM; k++) if (!ok[k]) borda.push(k);
    for (let v = 0; v < 40 && borda.length; v++) { const resta = [], novo = []; for (const k of borda) { const x = k % MAPA, y = (k - x) / MAPA; let w = 0; const s = new Float64Array(CANAIS); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= MAPA || Y >= MAPA) continue; const q = Y * MAPA + X; if (!ok[q] || ret[k] >= 0 && ret[q] != ret[k]) continue; w++; for (let c = 0; c < CANAIS; c++) s[c] += E[q * CANAIS + c] } if (w) novo.push([k, s.map(z => z / w)]); else resta.push(k) } if (!novo.length) break; for (const [k, s] of novo) { E.set(s, k * CANAIS); ok[k] = 1 } borda = resta }
  }
  espalha(D); const P1 = Math.max(24, RAIOS >> 2); await roda({ passo: 1, raios: P1 }); for (let i = 0; i < n; i++) ruim[i] = Q[i * 10 + 9] > .30 ? 1 : 0; diz(`primeira volta da luz; ${ruim.reduce((a, b) => a + b, 0)} pontos escondidos`);
  const tira = () => { const o = new Float32Array(n * CANAIS); for (let i = 0; i < n; i++) for (let c = 0; c < CANAIS; c++) o[i * CANAIS + c] = Q[i * 10 + c]; return o };
  const Dl = filtra(D, 1, 1, .35); espalha(Dl, filtra(tira(), 2, 1)); await roda({ passo: 2, raios: P1 }); espalha(Dl, filtra(tira(), 2, 1)); diz('segunda volta'); await roda({ passo: 3, raios: RAIOS }); espalha(Dl, filtra(tira(), 2, 2)); diz('volta final'); fios.forEach(f => f.terminate());
  for (const p of c.pecas) if (p.gira) { const aros = new Map; for (let i = p.v0; i < p.v1; i++) { const k = [Math.hypot(c.P[i * 3] - p.eixo[0], c.P[i * 3 + 2] - p.eixo[2]), c.P[i * 3 + 1], c.N[i * 3 + 1]].map(v => v.toFixed(3)).join(); aros.has(k) ? aros.get(k).push(i) : aros.set(k, [i]) } for (const v of aros.values()) for (let q = 0; q < CANAIS; q++) { const s = v.reduce((a, i) => a + E[(NM + i) * CANAIS + q], 0) / v.length; for (const i of v) E[(NM + i) * CANAIS + q] = s } }

  /* medida: 1 é a luz que chega no meio do tapete */
  const perto = [0, .011, .60]; let mi = 0, md = 1e9; for (let i = 0; i < nm; i++) { const P = i * 6; if (pontos[P + 4] < .95) continue; const d = Math.hypot(pontos[P] - perto[0], pontos[P + 1] - perto[1], pontos[P + 2] - perto[2]); if (d < md) { md = d; mi = i } } const meio = [0, 3, 6].map(q => (E[alvos[mi] * CANAIS + q] + E[alvos[mi] * CANAIS + q + 1] + E[alvos[mi] * CANAIS + q + 2]) / 3), teto = [];
  for (let l = 0; l < 3; l++) { const v = []; for (let i = 0; i < n; i += 5) if (!ruim[i]) v.push(Math.max(...[0, 1, 2].map(q => E[lugar(i) * CANAIS + l * 3 + q])) / meio[l]); v.sort((a, b) => a - b); teto[l] = +Math.min(v[Math.floor(v.length * .9985)], 14).toFixed(3) } diz(`luz no meio do tapete ${meio.map(v => v.toFixed(4))}; tetos ${teto}`);

  /* grava os mapas e a geometria */
  mkdirSync(SAIDA, { recursive: true }); const caminho = f => decodeURIComponent(new URL(f, SAIDA).pathname.replace(/^\/(\w:)/, '$1')), codif = (v, l) => Math.max(0, Math.min(255, Math.round(sqrt(v / meio[l] / teto[l]) * 255)));
  ['estudio', 'luminaria', 'tv'].forEach((nome, l) => { const b = Buffer.alloc(NM * 3); for (let k = 0; k < NM; k++) for (let q = 0; q < 3; q++) b[k * 3 + q] = codif(E[k * CANAIS + l * 3 + q], l); const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${MAPA}x${MAPA}`, '-i', '-', '-c:v', 'libwebp', '-quality', String(op('q', 88)), '-compression_level', '6', caminho(`luz-${nome}.webp`)], { input: b, maxBuffer: 1e9 }); if (r.status) throw new Error(r.stderr + '') });
  // cada coluna de números vai separada e em diferenças, que o gzip aperta melhor
  const G = c.pecas.find(p => p.aparte), np = G ? G.v0 : nv, ni = G ? G.i0 : c.I.length; if (G && (G.v1 != nv || G.i1 != c.I.length)) throw new Error('a peça à parte tem de ser a última');
  const partes = [], poe = (nome, V, tam, f, nv = np) => { const a = new V(nv * tam); for (let i = 0; i < nv; i++) { const v = f(i); for (let k = 0; k < tam; k++) a[i * tam + k] = v[k] } const d = new V(nv * tam); for (let k = 0; k < tam; k++) { let ant = 0; for (let i = 0; i < nv; i++) { d[k * nv + i] = a[i * tam + k] - ant; ant = a[i * tam + k] } } partes.push({ nome, tipo: V.name, tam, n: nv, b: Buffer.from(d.buffer) }) }, poeI = (nome, I) => { const d = new Uint16Array(I.length); for (let i = 0; i < I.length; i++) d[i] = I[i] - (i > 2 ? I[i - 3] : 0); partes.push({ nome, tipo: 'Uint16Array', tam: 1, n: I.length, b: Buffer.from(d.buffer) }) };
  const ESC = 7.2 / 32767, peca = new Int16Array(nv).fill(-1); c.pecas.forEach((p, k) => { for (let i = p.v0; i < p.v1; i++) peca[i] = k }); // as de dentro vêm depois e valem mais
  poe('pos', Int16Array, 3, i => [0, 1, 2].map(k => Math.round(c.P[i * 3 + k] / ESC))); poe('nor', Int8Array, 3, i => [0, 1, 2].map(k => Math.round(c.N[i * 3 + k] * 127))); poe('uv', Int16Array, 2, i => c.materiais[c.M[i]].nome == 'fruta' ? [Math.round((c.U[i * 2] - Math.round(c.U[i * 2] / 8) * 8) * 3000), Math.round(c.U[i * 2 + 1] * 3000)] : [Math.round(c.U[i * 2] * 3000), Math.round(c.U[i * 2 + 1] * 3000)]);
  poe('lm', Uint16Array, 2, i => c.retalhos[c.R[i]].vertice ? [c.materiais[c.M[i]].nome == 'fruta' ? Math.round(c.U[i * 2] / 8) : 0, 0] : [Math.round((lm[i * 2] + .5) / MAPA * 65535), Math.round((lm[i * 2 + 1] + .5) / MAPA * 65535)]);
  poe('luz', Uint8Array, 4, i => { if (!c.retalhos[c.R[i]].vertice) return [0, 0, 0, 0]; const e = (NM + i) * CANAIS; return [...[0, 1, 2].map(l => codif((E[e + l * 3] * .3 + E[e + l * 3 + 1] * .59 + E[e + l * 3 + 2] * .11), l)), 255] }); poe('qual', Uint8Array, 2, i => [c.M[i], peca[i] + 1]);
  poeI('idx', c.I.slice(0, ni));
  const g = c.frajola, EG = .5 / 32767, tres = A => i => [0, 1, 2].map(k => A[i * 3 + k]); if (g) { poe('gpos', Int16Array, 3, i => [0, 1, 2].map(k => Math.round(g.pos[i * 3 + k] / EG)), g.n); poe('gnor', Int8Array, 3, tres(g.nor), g.n); poe('gpente', Int8Array, 3, tres(g.pente), g.n); poe('gmexe', Uint8Array, 3, tres(g.mexe), g.n); poe('gluz', Uint8Array, 3, i => { const e = (NM + np + i) * CANAIS; return [0, 1, 2].map(l => codif(E[e + l * 3] * .3 + E[e + l * 3 + 1] * .59 + E[e + l * 3 + 2] * .11, l)) }, g.n); poeI('gidx', g.idx) }
  let o = 0; const cab = { n: np, esc: ESC, gato: g && { esc: EG, p: g.p, giro: g.giro }, teto, tela: TELA, papel: PAPEL, cupula: LUZES.cupula, etiquetas: ETIQUETAS, olhos: c.olhos, materiais: c.materiais.map(m => [m.cor, m.tipo, m.n ?? m.luz ?? 0]), pecas: c.pecas.map(({ nome, eixo, giro, tomba, meia, i0, i1, v0, v1 }) => { const m = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = v0; i < v1; i++) for (let k = 0; k < 3; k++) { m[k] = Math.min(m[k], c.P[i * 3 + k]); m[k + 3] = Math.max(m[k + 3], c.P[i * 3 + k]) } return { nome, eixo: eixo?.map(v => +v.toFixed(5)), giro, tomba, meia, caixa: m.map(v => +v.toFixed(4)) } }), partes: partes.map(p => { const r = [p.nome, p.tipo, p.tam, o, p.n]; o += p.b.length + (4 - p.b.length % 4) % 4; return r }) };
  let j = Buffer.from(JSON.stringify(cab)); if (j.length % 4) j = Buffer.concat([j, Buffer.alloc(4 - j.length % 4, 32)]); const h = Buffer.alloc(4); h.writeUInt32LE(j.length); const tudo = Buffer.concat([h, j, ...partes.flatMap(p => [p.b, Buffer.alloc((4 - p.b.length % 4) % 4)])]); writeFileSync(caminho('quarto.bin'), gzipSync(tudo, { level: 9 }));
  diz(`gravado: quarto.bin ${(statSync(caminho('quarto.bin')).size / 1024).toFixed(0)} KB (aberto ${(tudo.length / 1024).toFixed(0)} KB), ` + ['estudio', 'luminaria', 'tv'].map(k => `${k} ${(statSync(caminho(`luz-${k}.webp`)).size / 1024).toFixed(0)} KB`).join(', '));
}
