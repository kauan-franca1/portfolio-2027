/*
  Formas para modelar por código. Medidas em metros, y para cima, a TV olha para +z.
  Cada superfície sai em retalhos planos, medidos em metros: é neles que a luz calculada é guardada.
*/
import { Matrix4, Matrix3, Vector3, Vector2, Quaternion, Euler, ShapeUtils, CatmullRomCurve3 } from 'three';

const PI = Math.PI, a = new Vector3, b = new Vector3, c = new Vector3;

/* contorno de retângulo de cantos redondos, anti-horário; cada ponto leva a direção para fora */
export function ret(w, h, r, n = 5, cx = 0, cy = 0) {
  const p = []; r = Math.min(r, w / 2, h / 2);
  for (let q = 0; q < 4; q++) for (let i = 0; i <= n; i++) { const t = (q + i / n) * PI / 2, x = Math.cos(t), y = Math.sin(t); p.push([cx + (q % 3 ? -1 : 1) * (w / 2 - r) + x * r, cy + (q < 2 ? 1 : -1) * (h / 2 - r) + y * r, x, y]) }
  return p;
}
export const circulo = (r, n = 24, cx = 0, cy = 0) => [...Array(n)].map((_, i) => { const t = i / n * 2 * PI; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r, Math.cos(t), Math.sin(t)] });
/* contorno qualquer: pontos [x, y] em ordem anti-horária, com a direção para fora calculada */
export function contorno(pts) {
  const n = pts.length; return pts.map(([x, y], i) => { const [x0, y0] = pts[(i + n - 1) % n], [x1, y1] = pts[(i + 1) % n], d0 = Math.hypot(x - x0, y - y0) || 1, d1 = Math.hypot(x1 - x, y1 - y) || 1; let nx = (y - y0) / d0 + (y1 - y) / d1, ny = -(x - x0) / d0 - (x1 - x) / d1; const l = Math.hypot(nx, ny) || 1; return [x, y, nx / l, ny / l] });
}
export const cresce = (cont, d) => cont.map(([x, y, nx, ny]) => [x + nx * d, y + ny * d, nx, ny]);

export class Cena {
  constructor() { this.P = []; this.N = []; this.U = []; this.L = []; this.R = []; this.M = []; this.I = []; this.retalhos = []; this.materiais = []; this.pecas = []; this.m = new Matrix4; this.nm = new Matrix3; this.peca = -1; this.reusa = -1 }
  get n() { return this.R.length }
  /* material: cor (sRGB), tipo (número que o shader entende) */
  material(nome, cor, tipo = 0, extra = {}) { this.materiais.push({ nome, cor, tipo, ...extra }); return this.materiais.length - 1 }
  mat(nome) { const i = typeof nome == 'number' ? nome : this.materiais.findIndex(m => m.nome == nome); if (i < 0) throw new Error('material ' + nome); return i }
  /* tudo o que for criado dentro de f nasce na posição, giro e escala dados */
  em({ p = [0, 0, 0], g = [0, 0, 0], q = null, s = 1 }, f) {
    const antes = this.m.clone(); this.m.multiply(new Matrix4().compose(new Vector3(...p), q || new Quaternion().setFromEuler(new Euler(...g)), typeof s == 'number' ? new Vector3(s, s, s) : new Vector3(...s))); this.nm.getNormalMatrix(this.m);
    try { return f() } finally { this.m = antes; this.nm.getNormalMatrix(antes) }
  }
  /* uma peça é o que pode ser apontado ou mexido na página */
  objeto(nome, f, extra = {}) { const antes = this.peca; this.pecas.push({ nome, i0: this.I.length, v0: this.n, ...extra }); this.peca = this.pecas.length - 1; const o = this.pecas[this.peca]; f(); o.i1 = this.I.length; o.v1 = this.n; this.peca = antes; return o }
  /* densidade 0: a luz fica guardada nos vértices, e não no mapa */
  retalho(dens = 1) { if (this.reusa >= 0) return this.reusa++; this.retalhos.push({ dens, vertice: !dens, x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 }); return this.retalhos.length - 1 }
  /* cópias iguais: a primeira cria os retalhos, as outras usam os mesmos, então a luz é calculada uma vez só */
  copias(n, f) { const r = this.retalhos.length; for (let i = 0; i < n; i++) { this.reusa = i ? r : -1; f(i) } this.reusa = -1 }
  v(x, y, z, nx, ny, nz, u, w, l, k, r, m) {
    a.set(x, y, z).applyMatrix4(this.m); b.set(nx, ny, nz).applyMatrix3(this.nm).normalize(); this.P.push(a.x, a.y, a.z); this.N.push(b.x, b.y, b.z); this.U.push(u, w); this.L.push(l, k); this.R.push(r); this.M.push(m);
    const q = this.retalhos[r]; if (l < q.x0) q.x0 = l; if (l > q.x1) q.x1 = l; if (k < q.y0) q.y0 = k; if (k > q.y1) q.y1 = k; return this.n - 1;
  }
  t(i, j, k) { this.I.push(i, j, k) }

  /* caixa de quinas redondas: seis retalhos, com a divisa no meio da quina */
  caixa([w, h, d], { r = .004, seg = 2, m = 0, dens = 1, faces = null, uv = null } = {}) {
    const H = [w / 2, h / 2, d / 2]; r = Math.min(r, ...H); m = faces ? m : this.mat(m);
    const eixo = h => { const i = h - r, o = []; if (r > 0) for (let k = seg; k; k--) { const t = k / seg * PI / 4; o.push([-i - r * Math.tan(t), -i - r * t]) } o.push([-i, -i]); if (i > 1e-7) o.push([i, i]); if (r > 0) for (let k = 1; k <= seg; k++) { const t = k / seg * PI / 4; o.push([i + r * Math.tan(t), i + r * t]) } return o };
    [['+x', 0, 1, 2, 1, -1], ['-x', 0, -1, 2, 1, 1], ['+y', 1, 1, 0, 2, -1], ['-y', 1, -1, 0, 2, 1], ['+z', 2, 1, 0, 1, 1], ['-z', 2, -1, 0, 1, -1]].forEach(([nome, n, s, u, v, su]) => {
      // n: eixo da face; u e v: eixos no plano; su: sentido de u (ou de v, nas de cima e de baixo) para a face ficar para fora
      const mf = faces ? faces[nome] : m; if (mf === null || mf === undefined) return; const M = this.mat(mf), R = this.retalho(dens * (faces?.dens?.[nome] ?? 1)), A = eixo(H[u]), B = eixo(H[v]), id = [], e = n == 1;
      for (const [pb, lb] of B) for (const [pa, la] of A) {
        const q = [0, 0, 0]; q[n] = s * H[n]; q[u] = e ? pa : pa * su; q[v] = e ? pb * su : pb; const k = q.map((x, i) => Math.max(-(H[i] - r), Math.min(H[i] - r, x))), D = q.map((x, i) => x - k[i]), l = Math.hypot(...D); let N = D.map(x => x / (l || 1)); if (!l) { N = [0, 0, 0]; N[n] = s }
        const t = uv?.[nome]; id.push(this.v(k[0] + N[0] * r, k[1] + N[1] * r, k[2] + N[2] * r, ...N, t ? t[0] + (pa / H[u] + 1) / 2 * (t[2] - t[0]) : pa + H[u], t ? t[1] + (pb / H[v] + 1) / 2 * (t[3] - t[1]) : pb + H[v], la, lb, R, M));
      }
      const c = A.length; for (let j = 0; j < B.length - 1; j++) for (let i = 0; i < c - 1; i++) { const o = j * c + i; this.t(id[o], id[o + 1], id[o + c + 1]); this.t(id[o], id[o + c + 1], id[o + c]) }
    });
  }

  /* contornos ligados em sequência. Cada passo: { c: contorno, z, modo: 'plano' | 'volta', quina, m, dens } */
  loft(passos, { m = 0, tampa = [false, false], dens = 1 } = {}) {
    const K = passos.length, n = passos[0].c.length, pt = (k, i) => { const [x, y] = passos[k].c[i % n]; return [x, y, passos[k].z + (passos[k].dz?.(x, y) || 0)] };
    const nor = (k, i) => { const p = pt(k, i), q = pt(k + 1, i), [, , nx, ny] = passos[k].c[i % n], T = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], A = [-ny, nx, 0], o = [T[1] * A[2] - T[2] * A[1], T[2] * A[0] - T[0] * A[2], T[0] * A[1] - T[1] * A[0]], l = Math.hypot(...o); return l < 1e-9 ? null : o.map(x => x / l) };
    let R = -1, s = 0, modo = '', antes = null;
    for (let k = 0; k < K - 1; k++) {
      const f = passos[k + 1], M = this.mat(f.m ?? m), mo = f.modo || 'volta', novo = R < 0 || mo != modo || passos[k].quina || f.m !== undefined && f.m !== passos[k].m && k; if (novo) { R = this.retalho((f.dens ?? 1) * dens); if (mo != modo) s = 0 } modo = mo;
      const linha = (j, borda) => { // borda: 0 começo da faixa, 1 fim
        let comp = 0; const L = []; for (let i = 0; i <= n; i++) {
          const p = pt(j, i); if (i) { const o = pt(j, i - 1); comp += Math.hypot(p[0] - o[0], p[1] - o[1]) }
          let N = nor(k, i); const viz = borda ? k + 1 < K - 1 && !passos[k + 1].quina && nor(k + 1, i) : k && !passos[k].quina && nor(k - 1, i); if (!N) N = viz || [0, 0, 1]; else if (viz) { const o = N.map((x, q) => x + viz[q]), l = Math.hypot(...o); if (l > 1e-6) N = o.map(x => x / l) }
          L.push({ p, N, comp });
        } return L;
      };
      const A = linha(k, 0), B = linha(k + 1, 1), passo = Math.hypot(B[0].p[0] - A[0].p[0], B[0].p[1] - A[0].p[1], B[0].p[2] - A[0].p[2]), total = Math.max(A[n].comp, B[n].comp) || 1, s1 = s + passo;
      const poe = (L, S) => L.map(({ p, N, comp }, i) => { const u = mo == 'plano' ? p[0] : comp / (L[n].comp || 1) * total, w = mo == 'plano' ? p[1] : S; return this.v(...p, ...N, mo == 'plano' ? p[0] : u, mo == 'plano' ? p[1] : S, u, w, R, M) });
      const ia = !novo && antes ? antes : poe(A, s), ib = poe(B, s1); for (let i = 0; i < n; i++) { this.t(ia[i], ib[i], ib[i + 1]); this.t(ia[i], ib[i + 1], ia[i + 1]) } antes = ib; s = s1;
    }
    if (tampa[0]) this.tampa(passos[0], 1, tampa[0] === true ? m : tampa[0], dens); if (tampa[1]) this.tampa(passos[K - 1], -1, tampa[1] === true ? m : tampa[1], dens);
  }
  tampa({ c: cont, z }, lado, m = 0, dens = 1) { // fecha um contorno; lado 1 olha para +z
    const R = this.retalho(dens), M = this.mat(m), id = cont.map(([x, y]) => this.v(x, y, z, 0, 0, lado, x, y, x, y, R, M));
    for (const [i, j, k] of ShapeUtils.triangulateShape(cont.map(([x, y]) => new Vector2(x, y)), [])) { const [ax, ay] = cont[i], [bx, by] = cont[j], [cx, cy] = cont[k], ori = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (ori * lado > 0) this.t(id[i], id[j], id[k]); else this.t(id[i], id[k], id[j]) }
  }
  /* chapa com contorno livre e quinas redondas */
  chapa(cont, prof, { r = .003, seg = 2, m = 0, frente = null, verso = null, dens = 1 } = {}) {
    const p = []; r = Math.min(r, prof / 2); for (let k = 0; k <= seg; k++) { const t = k / seg * PI / 2; p.push({ c: cresce(cont, -r + Math.sin(t) * r), z: prof / 2 - r + Math.cos(t) * r }) } for (let k = 0; k <= seg; k++) { const t = k / seg * PI / 2; p.push({ c: cresce(cont, -r + Math.cos(t) * r), z: -prof / 2 + r - Math.sin(t) * r }) }
    this.loft(p, { m, dens, tampa: [frente ?? true, verso ?? true] });
  }

  /* sólido de revolução em volta de y. perfil: [raio, y, quina?], de cima para baixo por fora */
  torno(perfil, { m = 0, seg = 32, dens = 1, escala = null } = {}) {
    const M = this.mat(m), K = perfil.length, dir = k => { const [r0, y0] = perfil[k], [r1, y1] = perfil[k + 1], l = Math.hypot(r1 - r0, y1 - y0) || 1; return [-(y1 - y0) / l, (r1 - r0) / l] }; // normal no plano (raio, y)
    let R = -1, s = 0, antes = null, plano = null;
    for (let k = 0; k < K - 1; k++) {
      const [r0, y0, q0] = perfil[k], [r1, y1] = perfil[k + 1], D = dir(k), pl = Math.abs(D[1]) > .93, novo = R < 0 || q0 || pl != plano; if (novo) { R = this.retalho(dens); s = 0; antes = null } plano = pl;
      const n0 = k && !perfil[k][2] ? dir(k - 1) : D, n1 = k + 2 < K && !perfil[k + 1][2] ? dir(k + 1) : D, rm = Math.max(...perfil.map(p => p[0])), l = Math.hypot(r1 - r0, y1 - y0);
      const linha = (r, y, nn, S) => [...Array(seg + 1)].map((_, i) => { const t = i / seg * 2 * PI, x = Math.cos(t), z = -Math.sin(t); let nr = D[0] + nn[0], ny = D[1] + nn[1]; const L = Math.hypot(nr, ny) || 1; nr /= L; ny /= L; const e = escala ? escala(t, y) : 1; return this.v(x * r * e, y, z * r * e, x * nr, ny, z * nr, i / seg, S, pl ? x * r : t * Math.max(r0, r1, rm * .3), pl ? z * r : S, R, M) });
      const ia = antes || linha(r0, y0, n0, s), ib = linha(r1, y1, n1, s + l); for (let i = 0; i < seg; i++) { if (r1 > 1e-7) this.t(ia[i], ib[i], ib[i + 1]); if (r0 > 1e-7) this.t(ia[i], ib[i + 1], ia[i + 1]) } antes = ib; s += l;
    }
  }
  /* cano ou cabo que passa pelos pontos */
  tubo(pontos, raio, { m = 0, seg = 8, passos = null, dens = .5, pontas = true, reto = false } = {}) {
    const M = this.mat(m), curva = new CatmullRomCurve3(pontos.map(p => new Vector3(...p)), false, 'centripetal'), n = passos || Math.max(2, Math.ceil(curva.getLength() / .02)), R = this.retalho(dens), F = curva.computeFrenetFrames(n, false), r = typeof raio == 'function' ? raio : () => raio, linhas = []; let s = 0, ant = null;
    for (let k = 0; k <= n; k++) { const p = reto && pontos.length == 2 ? new Vector3(...pontos[0]).lerp(new Vector3(...pontos[1]), k / n) : curva.getPointAt(k / n), q = r(k / n); if (ant) s += p.distanceTo(ant); ant = p.clone(); linhas.push([...Array(seg + 1)].map((_, i) => { const t = i / seg * 2 * PI; c.copy(F.normals[k]).multiplyScalar(Math.cos(t)).addScaledVector(F.binormals[k], Math.sin(t)); return this.v(p.x + c.x * q, p.y + c.y * q, p.z + c.z * q, c.x, c.y, c.z, i / seg, s, i / seg * 2 * PI * r(.5), s, R, M) })) }
    for (let k = 0; k < n; k++) for (let i = 0; i < seg; i++) { const A = linhas[k], B = linhas[k + 1]; this.t(A[i], A[i + 1], B[i + 1]); this.t(A[i], B[i + 1], B[i]) }
    if (pontas) for (const [k, lado] of [[0, -1], [n, 1]]) { const p = curva.getPointAt(k / n), T = F.tangents[k], R2 = this.retalho(dens), q = r(k / n), cen = this.v(p.x, p.y, p.z, T.x * lado, T.y * lado, T.z * lado, 0, 0, 0, 0, R2, M), id = [...Array(seg)].map((_, i) => { const t = i / seg * 2 * PI; c.copy(F.normals[k]).multiplyScalar(Math.cos(t)).addScaledVector(F.binormals[k], Math.sin(t)); return this.v(p.x + c.x * q, p.y + c.y * q, p.z + c.z * q, T.x * lado, T.y * lado, T.z * lado, 0, 0, Math.cos(t) * q, Math.sin(t) * q, R2, M) }); for (let i = 0; i < seg; i++) lado > 0 ? this.t(cen, id[i], id[(i + 1) % seg]) : this.t(cen, id[(i + 1) % seg], id[i]) }
  }
  /* superfície livre: f(u, v) devolve o ponto; w e h são o tamanho dela esticada. dupla: dá para ver dos dois lados */
  pano(nu, nv, f, { w, h, m = 0, dens = 1, dupla = false, esp = 0, uv = null } = {}) {
    const M = this.mat(m), e = 1e-3, V = (u, v) => new Vector3(...f(u, v)), lados = dupla ? [1, -1] : [1];
    for (const lado of lados) {
      const R = this.retalho(dens * (lado < 0 ? .5 : 1)), id = [];
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const u = i / nu, v = j / nv, p = V(u, v), du = V(Math.min(1, u + e), v).sub(V(Math.max(0, u - e), v)), dv = V(u, Math.min(1, v + e)).sub(V(u, Math.max(0, v - e))), N = du.cross(dv).normalize().multiplyScalar(lado), t = uv ? uv(u, v) : [u, v];
        id.push(this.v(p.x + N.x * esp, p.y + N.y * esp, p.z + N.z * esp, N.x, N.y, N.z, t[0], t[1], u * w, v * h, R, M));
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const o = j * (nu + 1) + i, q = o + nu + 1; if (lado > 0) { this.t(id[o], id[o + 1], id[q + 1]); this.t(id[o], id[q + 1], id[q]) } else { this.t(id[o], id[q + 1], id[o + 1]); this.t(id[o], id[q], id[q + 1]) } }
    }
  }
  /* malha pronta (o gato): a luz dela fica nos vértices, não no mapa */
  malha(pos, nor, uv, tri, m = 0) { const M = this.mat(m), R = this.retalho(0), o = this.n; for (let i = 0; i < pos.length / 3; i++) this.v(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2], nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2], uv[i * 2], uv[i * 2 + 1], 0, 0, R, M); for (const i of tri) this.I.push(o + i); return o }
}

/* encaixa os retalhos num quadrado de lado W, sem girar, do mais alto para o mais baixo */
export function encaixa(retalhos, W, texel, borda = 2) {
  const l = retalhos.filter(r => !r.vertice).map(r => { const e = r.dens / texel; return { r, w: Math.max(1, Math.ceil((r.x1 - r.x0) * e)) + 1 + borda * 2, h: Math.max(1, Math.ceil((r.y1 - r.y0) * e)) + 1 + borda * 2, e } }).sort((p, q) => q.h - p.h || q.w - p.w);
  let ceu = [{ x: 0, y: 0, w: W }], topo = 0, area = 0;
  for (const k of l) {
    let melhor = null; if (k.w > W) return null;
    for (let i = 0; i < ceu.length; i++) { const x = ceu[i].x; if (x + k.w > W) break; let y = 0, j = i, falta = k.w; while (falta > 0) { y = Math.max(y, ceu[j].y); falta -= ceu[j].w; j++ } if (!melhor || y + k.h < melhor.y + k.h || y == melhor.y && x < melhor.x) if (!melhor || y < melhor.y) melhor = { x, y } }
    if (!melhor || melhor.y + k.h > W) return null; const { x, y } = melhor; Object.assign(k.r, { X: x + borda, Y: y + borda, W: k.w, H: k.h, e: k.e }); topo = Math.max(topo, y + k.h); area += k.w * k.h;
    const novo = []; for (const s of ceu) { const f = s.x + s.w; if (f <= x || s.x >= x + k.w) { novo.push(s); continue } if (s.x < x) novo.push({ x: s.x, y: s.y, w: x - s.x }); if (f > x + k.w) novo.push({ x: x + k.w, y: s.y, w: f - x - k.w }) } novo.push({ x, y: y + k.h, w: k.w }); novo.sort((p, q) => p.x - q.x); ceu = novo.reduce((o, s) => { const u = o.at(-1); if (u && u.y == s.y && u.x + u.w == s.x) u.w += s.w; else o.push({ ...s }); return o }, []);
  }
  return { topo, uso: area / (W * W) };
}
/* maior nitidez que cabe */
export function empacota(retalhos, W, borda = 2) { let a = .0008, b = .05; for (let i = 0; i < 18; i++) { const m = Math.sqrt(a * b); encaixa(retalhos, W, m, borda) ? b = m : a = m } const o = encaixa(retalhos, W, b, borda); return { ...o, texel: b } }
