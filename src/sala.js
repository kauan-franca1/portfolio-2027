/*
  O quarto em volta da TV: a câmera, o que o ponteiro acerta e o que cada objeto faz.
  Quem decide para onde ir é o app.js; aqui as coisas se mexem e são desenhadas.
*/
import { Euler, GLSL3, LinearFilter, Matrix4, Mesh, NoBlending, PlaneGeometry, Scene, ShaderMaterial, Vector3, Vector4, WebGLRenderTarget } from 'three';
import { criarQuarto, escreveEm } from './quarto.js';
import { etiquetas } from './papel.js';

const { PI, sin, cos, abs, min, max, tan, exp, random, floor } = Math, TAU = PI * 2, FOV = 36;
const limita = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, k) => a + (b - a) * k, suave = (a, b, v) => { v = limita((v - a) / (b - a)); return v * v * (3 - 2 * v) }, vaiEVem = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const TEMPO = { longe: 1.8, sofa: 1.9, tv: 1.45, discos: 1.25, livre: .8 }, RPM = 100 / 3 / 60 * TAU; // 33 rotações e um terço por minuto

// o que dá para clicar: as peças de cada coisa e, quando a caixa da peça é grande demais, onde o clique vale
const ESTUDIO = { longe: .46, sofa: .36, tv: .15, discos: .50, livre: .46 }; // quanto da luz do estúdio fica acesa em cada vista
const COISAS = {
  tv: { pecas: ['tv', 'tela'] }, sino: { pecas: ['sino', 'sino-folha'] }, gato: { pecas: ['gato', 'gato-bigodes'], alvo: [[-.93, .01, .44, -.17, .17, .77]] }, radio: { pecas: ['radio', 'hora'] }, carta: { pecas: ['carta', 'caneca'] },
  vitrola: { pecas: ['vitrola', 'prato', 'braco'] }, pasta: { pecas: ['pasta', 'pasta-frente'] }, console: { pecas: ['console', 'cartao'] }, caixote: { pecas: ['caixote', 'caixote-frente', ...Array.from({ length: 9 }, (_, i) => 'disco' + i)], alvo: [[.97, .0, .13, 1.46, .34, .62]] },
  planta: { pecas: ['planta'], alvo: [[-1.78, .32, -.55, -.86, 1.32, .25]] }, luminaria: { pecas: ['luminaria'], alvo: [[1.05, 1.30, -.43, 1.43, 1.59, -.05], [1.20, 0, -.28, 1.28, 1.3, -.20]] },
};
for (let i = 0; i < 8; i++) COISAS['caixa' + i] = { pecas: ['caixa' + i] };

export function criarSala(dados, mapas, { parado = false, celular = false, anisotropia = 4, som = () => {} } = {}) {
  const Q = criarQuarto(dados, mapas, { anisotropia, camadas: celular ? 13 : 22 }), { u, id, cab, mat, cam, DISCOS: ND } = Q, T_ = cab.tela, borda = T_.z, peca = n => cab.pecas[id[n] - 1];
  let visivel = false, encostada = false, cheia = false, razao = 1, cw = 2, ch = 2, dpr = 1, lugar = [0, 0, 2, 2], T = 0, conta = 0, suja = true, chegou = null, lingua = 0;
  const alvo = new WebGLRenderTarget(4, 4, { samples: 4, minFilter: LinearFilter, magFilter: LinearFilter }), fim = new Scene, uF = { sala: { value: alvo.texture }, tela: { value: null }, lugar: { value: new Vector4 }, perto: { value: 0 }, claro: { value: 0 } };
  { const q = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ glslVersion: GLSL3, uniforms: uF, depthTest: false, depthWrite: false, blending: NoBlending, vertexShader: 'out vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `in vec2 v;out vec4 cor;uniform sampler2D sala,tela;uniform vec4 lugar;uniform float perto,claro;
    void main(){vec4 c=texture(sala,v);vec2 q=gl_FragCoord.xy-lugar.xy;if(perto>.5&&q.x>=0.&&q.y>=0.&&q.x<lugar.z&&q.y<lugar.w)c.rgb+=(1.-c.a)*texelFetch(tela,ivec2(q),0).rgb;cor=vec4(c.rgb*claro,1.);}` })); q.frustumCulled = false; fim.add(q) }

  /* ── câmera ── cada vista devolve posição, alvo e abertura */
  const P = { x: 0, y: 0, ax: 0, ay: 0, tem: false }, pan = { x: 0, ax: 0 }, solta = { a: 0, b: .22, d: 3.2, aa: 0, bb: .22, dd: 3.2 };
  const longeDe = (meia, fov) => meia / (tan(fov * PI / 360) * razao), larguraSofa = () => mix(.72, 1.52, suave(.5, 1.5, razao)); // a que distância uma meia largura cabe na tela
  const VISTAS = {
    longe(t) { const d = max(4.7, longeDe(mix(1.0, 1.9, suave(.5, 1.5, razao)), 34)), a = parado ? .12 : sin(t * .17) * .30; return [sin(a) * d + P.x * .25, 1.28 + (parado ? 0 : sin(t * .11) * .10) - P.y * .10, cos(a) * d, 0, .80, 0, 34] },
    sofa() { const w = larguraSofa(), d = max(3.05, longeDe(w, FOV) + .1), k = d / 3.05, x = pan.x * max(0, 1.42 - w); return [x + P.x * .24, mix(.64, 1.22, k) - P.y * .11, d, x + P.x * .05, .66 - P.y * .02, .1, FOV] },
    tv() { const h = cheia ? .40 : T_.h * ch / lugar[3], d = h / 2 / tan(FOV * PI / 360), x = cheia ? 0 : (cw / 2 - lugar[0] - lugar[2] / 2) * h / ch, y = T_.y + (cheia ? 0 : (ch / 2 - lugar[1] - lugar[3] / 2) * h / ch); return [x, y, borda + d, x, y, 0, FOV] },
    discos() { const e = razao < 1, k = max(1, .62 / max(.3, razao)), dx = e ? 0 : -.17; return [1.02 + P.x * .05, .30 + .66 * k - P.y * .04, .40 + 1.05 * k, 1.17 + dx, e ? .14 : .245, .36, FOV] },
    livre() { const d = solta.d; return [sin(solta.a) * cos(solta.b) * d, .62 + sin(solta.b) * d, .1 + cos(solta.a) * cos(solta.b) * d, 0, .62, .1, FOV] },
  };
  const C = { vista: 'longe', antes: '', de: null, k: 1, d: 1, agora: [0, 1.3, 5, 0, .8, 0, 34] }, fora = new Vector3;
  function ir(v, ja, f) {
    if (v == 'livre' && C.vista != 'livre') { const [x, y, z] = C.agora, d = Math.hypot(x, y - .62, z - .1); solta.d = solta.dd = limita(d, 1.5, 6); solta.a = solta.aa = Math.atan2(x, z - .1); solta.b = solta.bb = Math.asin(limita((y - .62) / d, -1, 1)) }
    chegou = f; if (v == C.vista && !ja) { if (C.k >= 1) { chegou = null; f?.() } return } C.antes = C.vista; C.vista = v; luz.ae = ESTUDIO[v]; C.de = [...C.agora]; C.d = TEMPO[v] * (C.antes == 'longe' && v == 'sofa' ? 1.25 : 1); C.k = ja || parado ? 1 : 0; suja = true; if (C.k) chega();
  }
  function chega() { const f = chegou; chegou = null; f?.() }
  function moveCamera(dt) {
    const e = 1 - exp(-dt * 3.4); P.x += (P.ax - P.x) * e; P.y += (P.ay - P.y) * e; pan.x += (pan.ax - pan.x) * (1 - exp(-dt * 9)); const s = 1 - exp(-dt * 8); solta.a += (solta.aa - solta.a) * s; solta.b += (solta.bb - solta.b) * s; solta.d += (solta.dd - solta.d) * s;
    if (C.k < 1) { C.k = min(1, C.k + dt / C.d); if (C.k >= 1) setTimeout(chega) } const k = vaiEVem(C.k), v = VISTAS[C.vista](T); for (let i = 0; i < 7; i++) C.agora[i] = C.de ? mix(C.de[i], v[i], k) : v[i];
    const [x, y, z, a, b, c, f] = C.agora; cam.position.set(x, y, z); cam.fov = f; cam.aspect = razao; cam.lookAt(a, b, c); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); u.camera.value.copy(cam.position);
    u.encaixe.value = cheia ? 0 : C.vista == 'tv' ? suave(.72, 1, C.k) : C.antes == 'tv' ? 1 - suave(0, .22, C.k) : 0; encostada = C.vista == 'tv' && C.k >= 1 && !cheia;
    fora.set(P.tem ? P.x : .1, P.tem ? -P.y : .1, .5).unproject(cam).sub(cam.position).normalize().multiplyScalar(1.5).add(cam.position); u.olhar.value.lerp(fora, 1 - exp(-dt * 9)); // para onde os olhos de guaraná olham
  }

  /* ── ponteiro ── */
  const raio = new Vector3;
  function bate([x0, y0, z0, x1, y1, z1], o, d) { let a = 0, b = 1e9; for (const [q, v, m, n] of [[o.x, d.x, x0, x1], [o.y, d.y, y0, y1], [o.z, d.z, z0, z1]]) { const i = (m - q) / v, j = (n - q) / v; a = max(a, min(i, j)); b = min(b, max(i, j)) } return a <= b ? a : 1e9 }
  const alvos = Object.entries(COISAS).map(([nome, c]) => [nome, c.alvo || c.pecas.map(n => peca(n).caixa)]);
  function acha(px, py) { // px, py: de -1 a 1, y para baixo
    raio.set(px, -py, .5).unproject(cam).sub(cam.position).normalize(); let perto = 1e8, quem = ''; for (const [nome, cs] of alvos) for (const c of cs) { const t = bate(c, cam.position, raio) + (nome == 'planta' || nome == 'luminaria' ? .25 : 0); if (t < perto) { perto = t; quem = nome } } return quem;
  }
  const V = new Vector3, naTela = (x, y, z) => { V.set(x, y, z).project(cam); return [(V.x * .5 + .5) * cw / dpr, (.5 - V.y * .5) * ch / dpr] };
  function ancora(nome) { const cs = alvos.find(a => a[0] == nome)[1], c = cs[0]; return naTela((c[0] + c[3]) / 2, c[4], (c[2] + c[5]) / 2) } // o meio do topo de cada coisa

  /* ── o que cada coisa faz ── */
  const A = new Matrix4, E = new Euler, h = Object.fromEntries(Object.keys(COISAS).map(n => [n, 0])); let sobre = '';
  // gira em volta do eixo e desloca, tudo no sistema da própria peça
  const poe = (nome, giro, rx, ry, rz, dx = 0, dy = 0, dz = 0, eixo = peca(nome).eixo) => mat[id[nome]].makeTranslation(...eixo).multiply(A.makeRotationY(giro)).multiply(A.makeTranslation(dx, dy, dz)).multiply(A.makeRotationFromEuler(E.set(rx, ry, rz))).multiply(A.makeRotationY(-giro)).multiply(A.makeTranslation(-eixo[0], -eixo[1], -eixo[2]));
  const luz = { on: 1, k: 1, e: .50, ae: .50 }, sinoA = { a: 0, v: 0, b: 0, w: 0, bateu: 0 }, olhos = u.piscadas.value.map((v, i) => ({ v, fecha: 0, em: 1 + random() * 7 })), G = { ronrona: 0, cauda: 0, mexeu: 5, foi: false };
  const D = { n: 0, sel: 0, asel: 0, aberta: 0 }, toca = { on: false, i: -1, giro: 0, vel: 0, braco: 0, troca: 0, minutos: 0 }, cartao = { k: 0 };

  function moveGato(dt) { // dorme: só respira, e de vez em quando mexe o rabo
    const g = Q.gato.u, carinho = G.ronrona > T; g.respira.value = parado ? 0 : .5 + .5 * sin(T * (carinho ? 2.6 : 1.7));
    if (T > G.mexeu || carinho && !G.foi) { G.mexeu = T + 5 + random() * 8; G.cauda = 1 } G.foi = carinho; G.cauda *= exp(-dt * 1.1); g.cauda.value = parado ? 0 : max(0, sin((1 - G.cauda) * 14)) * G.cauda; g.realce.value = h.gato;
  }
  function moveSino(dt) {
    const s = sinoA, vento = parado ? 0 : (sin(T * .7) + sin(T * 1.13 + 1)) * .10; s.v += (-15 * s.a - .55 * s.v + vento) * dt; s.a += s.v * dt; s.w += (-9 * (s.b - s.a * .4) - .5 * s.w + vento * 2.2) * dt; s.b += s.w * dt;
    if (abs(s.b - s.a) > .17 && T > s.bateu) { s.bateu = T + .32; som('sino', limita(abs(s.w - s.v) * .5, .12, 1)) } poe('sino', 0, s.v * .02, 0, s.a); poe('sino-folha', 0, s.w * .03, sin(T * .5) * .4 * (parado ? 0 : 1), s.b, 0, 0, 0);
  }
  function moveVitrola(dt) {
    const t = toca, gira = t.on && t.braco > .02; t.vel += ((t.on ? RPM : 0) - t.vel) * (1 - exp(-dt * 1.6)); t.giro = (t.giro + t.vel * dt) % TAU; poe('prato', 0, 0, -t.giro, 0); if (gira) t.minutos += dt / 60;
    if (t.troca) { t.braco += (0 - t.braco) * (1 - exp(-dt * 6)); if (t.braco < .03) { u.tocando.value = t.troca - 1; t.troca = 0; t.on = true; t.minutos = 0 } } else { const quer = t.on ? .34 + .40 * limita(t.minutos / 20) : 0, d = quer - t.braco; t.braco += limita(d, -dt * .55, dt * .42); if (t.on && abs(d) > .004 && abs(quer - t.braco) <= .004) som('agulha', 1) }
    poe('braco', 0, 0, -t.braco, 0);
  }
  function moveDiscos(dt) {
    const e = 1 - exp(-dt * 11), ini = ND - D.n; D.sel += (D.asel - D.sel) * e; D.aberta += ((C.vista == 'discos' ? 1 : 0) - D.aberta) * (1 - exp(-dt * 5)); const s = ini + D.sel;
    for (let i = 0; i < ND; i++) { const m = 'disco' + i, d = u.discos.value[i]; if (i < ini) { mat[id[m]].makeScale(0, 0, 0); continue } const frente = suave(0, 1, s - i) * D.aberta, eu = max(0, 1 - abs(s - i) * 1.5) * D.aberta, espia = D.aberta < .5 && i == ini ? h.caixote * .02 : 0; poe(m, peca(m).giro, frente * .40 - eu * .02, 0, 0, 0, eu * .165 + espia, eu * .02); d.set(i == ini ? 9 : mix(.03, .20, max(eu, suave(0, 1, s - i + 1) * (i > s ? 1 : 0) * .8) * D.aberta), eu * .165 + espia) }
  }
  function moveOlhos(dt) { olhos.forEach(o => { if (T > o.em) { o.fecha = 1; o.em = T + 2 + random() * 8 } o.fecha = max(0, o.fecha - dt * 4.2); o.v.x = 1 - sin(min(1, o.fecha) * PI) }) }
  function moveResto(dt) {
    const e = 1 - exp(-dt * 11); for (const n in h) { h[n] += ((n == sobre ? 1 : 0) - h[n]) * e; for (const p of COISAS[n].pecas) u.realce.value[id[p]] = h[n] * (n == 'tv' ? .25 : 1) }
    for (let i = 0; i < 8; i++) { const n = 'caixa' + i, k = h[n]; poe(n, peca(n).giro, -.10 * k, 0, 0, 0, .004 * k, .055 * k) } poe('pasta', 0, -.06 * h.pasta, 0, 0, 0, 0, .04 * h.pasta); poe('pasta-frente', 0, .38 * h.pasta, 0, 0, 0, 0, .045 * h.pasta);
    poe('carta', 0, -.12 * h.carta, 0, .05 * h.carta, 0, .022 * h.carta, .012 * h.carta); cartao.k += (h.console - cartao.k) * e; { const c = peca('cartao'); poe('cartao', c.giro, 0, 0, 0, 0, .004 * cartao.k, .018 * cartao.k, c.eixo) }
    luz.k += (luz.on - luz.k) * (1 - exp(-dt * 16)); luz.e += (luz.ae - luz.e) * (1 - exp(-dt * 1.6)); u.cL.value.set(1, .60, .30).multiplyScalar(.5 * luz.k); u.lampada.value = luz.k; u.cE.value.set(1, .955, .89).multiplyScalar(luz.e * mix(.62, 1, luz.k));
  }

  /* ── imagens: capas dos jogos, papéis escritos, hora e capas de disco ── */
  const folha = Object.assign(document.createElement('canvas'), { width: 1088, height: 1464 }), xF = folha.getContext('2d'), tCapas = Q.faz(folha), relogio = Object.assign(document.createElement('canvas'), { width: 34, height: 10 }), xR = relogio.getContext('2d'), tHora = Q.faz(relogio, { mip: false }); u.capas.value = tCapas; u.hora.value = tHora; let mostra = '';
  function hora() { const d = new Date, s = `${String(d.getHours()).padStart(2, '0')}${d.getSeconds() % 2 && !parado ? ' ' : ':'}${String(d.getMinutes()).padStart(2, '0')}`; if (s == mostra) return; mostra = s; xR.clearRect(0, 0, 34, 10); escreveEm(xR, s, 2, 1, 1, '#fff'); tHora.needsUpdate = true }

  let aoMover = () => {}, claroAlvo = 1;
  return {
    set aoMover(f) { aoMover = f },
    get visivel() { return visivel }, get encostada() { return encostada }, get mexendo() { return visivel && (!parado || C.k < 1 || suja) }, get vista() { return C.vista }, get andando() { return C.k < 1 }, get cheia() { return cheia }, Q, C, D, toca, solta, luz,
    mostra(v) { visivel = v; suja = true }, set cheia(v) { cheia = v },
    tamanho(w, h_, l, d) { cw = w; ch = h_; razao = w / h_; lugar = l; dpr = d; alvo.setSize(w, h_); u.lugar.value.set(...l); uF.lugar.value.set(...l); suja = true },
    ir, acha, ancora, naTela, clareia(v, ja) { claroAlvo = v; if (ja) uF.claro.value = v },
    ponteiro(x, y, tem = true) { P.ax = parado ? 0 : x; P.ay = parado ? 0 : y; P.tem = tem }, anda(dx) { pan.ax = limita(pan.ax + dx, -1, 1) }, orbita(dx, dy, z = 0) { solta.aa = limita(solta.aa + dx, -1.2, 1.2); solta.bb = limita(solta.bb + dy, .0, 1.05); solta.dd = limita(solta.dd * (1 + z), 1.3, 6.5) },
    sobre(n) { if (n == sobre) return false; sobre = n; suja = true; return true },
    capa(i, img) { xF.drawImage(img, i % 2 * 544, floor(i / 2) * 366, 544, 366); tCapas.needsUpdate = true; suja = true },
    lingua(l) { lingua = l; u.etiquetas.value.dispose?.(); u.etiquetas.value = Q.faz(etiquetas(l, cab.etiquetas)); suja = true },
    // coisas do quarto
    acorda(nome) {
      if (nome == 'sino') { sinoA.v += (P.x > .6 ? -1 : 1) * 1.7; sinoA.w += 2.6; som('sino', .9) }
      if (nome == 'luminaria') { luz.on = luz.on ? 0 : 1; som('clique', .8) }
      if (nome == 'gato') { G.ronrona = T + 4.2; som('ronrona', 1) }
      if (nome == 'planta') olhos.forEach((o, i) => { o.em = T + (i * .618 % 1) * .7 });
    },
    // discos: capas é um canvas de 3 × 3; quantos: de 1 a 9
    discos(capas, quantos) { u.vinis.value.dispose?.(); u.vinis.value = Q.faz(capas); D.n = quantos; D.asel = limita(D.asel, 0, max(0, quantos - 1)); suja = true },
    escolheDisco(j) { D.asel = limita(j, 0, D.n - 1); suja = true }, get disco() { return D.asel },
    poeParaTocar(j, ja) { const i = ND - D.n + j; toca.i = j; if (ja) { u.tocando.value = i; toca.on = true; toca.braco = .34; toca.vel = RPM } else if (toca.on || toca.braco > .03) { toca.on = false; toca.troca = i + 1 } else { u.tocando.value = i; toca.on = true; toca.minutos = 0 } }, paraDeTocar() { toca.on = false; toca.troca = 0; toca.i = -1 }, get tocando() { return toca.on || toca.troca ? toca.i : -1 },
    passo(dt, t) { T = t; if (!visivel) return; const k = 1 - exp(-dt * 2.6); uF.claro.value += (claroAlvo - uF.claro.value) * (parado ? 1 : k); hora(); moveCamera(dt); moveGato(dt); moveSino(dt); moveVitrola(dt); moveDiscos(dt); moveOlhos(dt); moveResto(dt); aoMover() },
    desenha(R, tela, halo, forca, grao) {
      u.tela.value = tela; u.media.value = halo; u.forcaTV.value = forca * 2.3; u.grao.value = grao; uF.tela.value = tela; uF.perto.value = encostada ? 1 : 0;
      if (!encostada || suja || ++conta % 5 == 0) { suja = false; R.setRenderTarget(alvo); R.clear(); R.render(Q.cena, cam) } // encostada na TV, o quarto quase não muda: basta refazê-lo de vez em quando
      R.setRenderTarget(null); R.render(fim, cam);
    },
  };
}
