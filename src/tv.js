/*
  A TV. Por quadro:
    1. o 3D (orbes, caixas de jogo, pasta, cristais) é desenhado em baixa resolução, como o console fazia;
    2. a grade de letras vira pontos: é ela que faz a entrada e a onda que passa entre uma tela e outra;
    3. o texto da página entra por cima, vindo do espelho em texto.js;
    4. tudo passa por um sinal de vídeo composto e um tubo: a cor escorre de lado, a luz vaza, as linhas aparecem;
    5. a imagem pronta vai para o vidro da TV do quarto (sala.js) ou, sem o quarto, para a tela inteira.

  Cores são escritas como aparecem na tela (sem conversão para espaço linear).
*/
import {
  WebGLRenderer, WebGLRenderTarget, Scene, PerspectiveCamera, Mesh, Group, Points, PlaneGeometry, BoxGeometry,
  ExtrudeGeometry, Shape, BufferGeometry, BufferAttribute, ShaderMaterial, Texture, DataTexture, Vector2, Vector3, Vector4, Euler,
  CustomBlending, AddEquation, OneFactor, OneMinusSrcAlphaFactor, NoBlending, FrontSide, BackSide, GLSL3, HalfFloatType, UnsignedByteType,
  LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, NearestFilter, RedFormat, RGBAFormat,
} from 'three';
import { criarTexto } from './texto.js';
import { criarGrade, PALETA } from './grade.js';
import { criarAbertura } from './abertura.js';
import { LC, LA, aceso, atlas, letra, tabela } from './letras.js';
import { em } from './projetos.js';

const PI = Math.PI, TAU = PI * 2, VH = 10, FOV = 30; // a tela tem sempre 10 unidades de altura no plano z = 0
const limita = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const suaviza = (a, b, v) => { v = limita((v - a) / (b - a)); return v * v * (3 - 2 * v) };
const rgb = h => { const n = parseInt(h.slice(1), 16); return new Vector3(n >> 16 & 255, n >> 8 & 255, n & 255).divideScalar(255) };
const CURVA = { io: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, o: t => 1 - Math.pow(1 - t, 3), i: t => t * t * t, l: t => t };

const PRETO = ['#000000', '#000000', '#000000', '#000000'];
const CINZA = ['#7f7e7a', '#4e4c46', '#5c5a54', '#1a1913']; // o degradê do memory card

const RUIDO = `float sorte(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float onda(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sorte(i),sorte(i+vec2(1,0)),f.x),mix(sorte(i+vec2(0,1)),sorte(i+vec2(1,1)),f.x),f.y);}`;
const COMUM = `precision highp float;precision highp int;precision highp sampler2D;\n${RUIDO}\n`;
const TELA = `out vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const SOLIDO = `out vec2 vUv;out vec3 vN,vL,vP,vV;void main(){vUv=uv;vL=normal;vP=position;vec4 w=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`;
const mat = (vertexShader, fs, uniforms = {}, extra = {}) => new ShaderMaterial({ glslVersion: GLSL3, vertexShader, fragmentShader: COMUM + fs, uniforms, ...extra });
const SOMA = { blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor, transparent: true, depthWrite: false };
const SOBREPOE = { blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, transparent: true, depthWrite: false };

export function criarTV(canvas, itens, ancora, { parado = false, medida }) { // medida(): onde a imagem fica na página, em px
  const N = itens.length, celular = matchMedia('(pointer:coarse)').matches; // o último item é a pasta
  let R; try { R = new WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true }) ; R.outputColorSpace = LinearSRGBColorSpace } catch { return null } // sem placa de vídeo, a página tem uma versão só em CSS
  R.autoClear = false; R.setClearColor(0, 1);
  const flutua = R.extensions.has('EXT_color_buffer_float') || R.extensions.has('EXT_color_buffer_half_float');
  const TIPO = flutua ? HalfFloatType : UnsignedByteType;
  const cam = new PerspectiveCamera(FOV, 1, .1, 90); cam.position.z = VH / 2 / Math.tan(FOV / 2 * PI / 180);
  const mundo = new Scene, px = { value: 1 };
  let W = 1, H = 1, S = 1, T = 0, sala = null; // tamanho em px, px por unidade, relógio, quarto em volta
  const vazia = new Texture; vazia.image = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }); vazia.needsUpdate = true;

  /* ── tempo ── */
  const passos = new Set, avisos = new Set;
  function vai(o, p, para, d = .5, { e = 'io', atraso = 0 } = {}) {
    for (const t of passos) if (t.o === o && t.p === p) passos.delete(t);
    if (parado) { d = .001; atraso = 0 }
    passos.add({ o, p, para, d, e: CURVA[e], t: -atraso, de: null });
  }
  const cancela = nome => { for (const a of avisos) if (a.nome === nome) avisos.delete(a) };
  const depois = (s, f, nome) => { cancela(nome); avisos.add({ t: parado ? 0 : s, f, nome }) };
  let acorda = 0; const mexe = () => { acorda = T + 1.2 };
  function corre(dt) {
    for (const t of [...passos]) { t.t += dt; if (t.t < 0) continue; if (t.de === null) t.de = t.o[t.p]; const k = Math.min(1, t.t / t.d); t.o[t.p] = t.de + (t.para - t.de) * t.e(k); if (k >= 1) passos.delete(t) }
    for (const a of [...avisos]) { a.t -= dt; if (a.t <= 0) { avisos.delete(a); a.f() } }
  }

  /* ── fundo ── */
  const F = { de: PRETO.map(rgb), para: PRETO.map(rgb), k: 1 }, cantos = PRETO.map(rgb);
  const fundo = new Mesh(new PlaneGeometry(2, 2), mat(TELA, `in vec2 v;out vec4 cor;uniform vec3 c[4];void main(){vec2 u=v;cor=vec4(mix(mix(c[2],c[3],u.x),mix(c[0],c[1],u.x),smoothstep(0.,1.,u.y)),0.);}`, { c: { value: cantos } }, { depthTest: false, depthWrite: false, blending: NoBlending }));
  fundo.frustumCulled = false; fundo.renderOrder = -10; mundo.add(fundo);
  function pinta(cores, d, atraso = 0) { F.de = cantos.map(c => c.clone()); F.para = cores.map(rgb); F.k = 0; vai(F, 'k', 1, d, { e: 'l', atraso }) }
  /* ── orbes: um por item ── */
  const NT = celular ? 26 : 44, luz = itens.map(p => rgb(p.luz)), gelo = rgb('#86c8e8'), fundoAzul = rgb('#0e46b8');
  const O = { x: 0, y: 0, r: 1, vis: 0, abre: 1, tinta: 0, laco: 0 }, P = { x: 0, y: 0, ax: 0, ay: 0 };
  const voo = { t: -9, de: 0, para: 0, d: .8 }, nasce = { t: -9, de: 1, para: 1, d: 1.5 };
  const pontos = n => {
    const g = new BufferGeometry; g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('tom', new BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('tam', new BufferAttribute(new Float32Array(n), 1));
    const m = new Points(g, mat(`in vec3 tom;in float tam;out vec3 vT;uniform float px;void main(){vT=tom;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=tam*px;}`,
      `in vec3 vT;out vec4 cor;void main(){float d=length(gl_PointCoord-.5)*2.;float a=max(exp(-d*d*5.5)-.0041,0.),n=smoothstep(.30,.10,d);cor=vec4(vT*a+n*max(vT.r,max(vT.g,vT.b))*vec3(.78,.94,1.)*.9,0.);}`, { px }, { ...SOMA, depthTest: false }));
    m.frustumCulled = false; m.renderOrder = 20; mundo.add(m); return m;
  };
  const rastro = pontos(N * NT), nucleo = pontos(N);
  // de onde cada orbe nasce: espalhados no fundo ou, depois da entrada, no centro de uma letra do nome
  const longe = itens.map((_, i) => { const a = i * 2.4 + 1, r = i * .618 % 1; return new Vector3(Math.cos(a) * (2 + r * 3.4), Math.sin(a) * (1.4 + r * 2.2), (i * .37 % 1) * 3 - 1) });
  const valor = (a, t, i = 0, esc = 0) => a.de + (a.para - a.de) * CURVA.io(limita((t - a.t - i * esc) / a.d));
  const manda = (a, para, d) => { a.de = valor(a, T); a.t = T; a.para = para; a.d = parado ? .001 : d };
  const e = new Euler, p = new Vector3;
  function moveOrbes() {
    const A = nucleo.geometry.attributes, B = rastro.geometry.attributes, sai = valor(nasce, T), t0 = parado ? 41.2 : T + 40, ajuste = T - t0;
    for (let i = 0; i < N; i++) for (let k = 0; k < NT; k++) {
      const t = T - k * .015, b = onde(i, t, t - ajuste), n = i * NT + k, f = 1 - k / NT, some = (1 - suaviza(.8, 1, b)) * O.vis;
      const tinta = Math.max(O.tinta, b), c = luz[i];
      B.position.setXYZ(n, p.x, p.y, p.z); B.tam.setX(n, .24 * O.r * mix(.45, 1, f)); const g = f * f * some * (1 - sai) * (parado ? 0 : .055);
      B.tom.setXYZ(n, mix(fundoAzul.x, c.x * .8, tinta) * g + .04 * g, mix(fundoAzul.y * 2.6, c.y * .8, tinta) * g + .06 * g, mix(fundoAzul.z * 1.4, c.z * .8, tinta) * g);
      if (!k) { const cauda = mix(.3 + .7 * i / (N - 1), 1, O.abre), w = some * (1 - sai * .35) * mix(.6, .8, O.abre), q = Math.max(tinta, sai * .8); A.position.setXYZ(i, p.x, p.y, p.z); A.tam.setX(i, .60 * O.r * cauda * (1 + p.z * .1) * (1 - sai * .4)); A.tom.setXYZ(i, mix(gelo.x, c.x, q) * w, mix(gelo.y, c.y, q) * w, mix(gelo.z, c.z, q) * w) }
    }
    for (const g of [A, B]) for (const k in g) g[k].needsUpdate = true;
  }
  // posição do orbe i no instante t; "tr" é o relógio do anel, que pode ficar parado
  function onde(i, t, tr) {
    const a = tr * 1.3 + i * TAU / N * O.abre;
    p.set(Math.cos(a), Math.sin(a), Math.sin(a * 2 + tr * .4) * .4); if (O.laco > .001) { p.x = mix(p.x, Math.cos(a) * 1.25, O.laco); p.y = mix(p.y, Math.sin(a * 2) * .62, O.laco) }
    e.set(Math.sin(tr * .37) * .5 + P.y * .3, Math.sin(tr * .53) * 1.05 + P.x * .4, Math.sin(tr * .21) * .6);
    p.applyEuler(e).multiplyScalar(O.r); p.x += O.x; p.y += O.y;
    const s = valor(nasce, t); if (s > 0) p.lerp(longe[i], s);
    const b = valor(voo, t, i, .05); if (b > 0) { const c = pouso[i]; p.x += (c.x - p.x) * b; p.y += (c.y - p.y) * b + Math.sin(b * PI) * .7; p.z = mix(p.z, .3, b) }
    return b;
  }

  /* ── caixas de jogo ── a folha tem verso, lombada e frente lado a lado, com 1088 × 732 pontos */
  const PROP = 732 / 516, caixaG = new BoxGeometry(1, PROP, 56 / 516), celas = itens.map(() => ({ x: 0, y: 0, s: 1 })), pouso = itens.map(() => ({ x: 0, y: 0 }));
  const LUZ = 'float luz=.72+.34*max(dot(normalize(vN),normalize(vec3(-.25,.35,.9))),0.);';
  const FACE = `in vec2 vUv;in vec3 vN,vL,vP,vV;out vec4 cor;uniform sampler2D folha;uniform vec3 base;uniform float aceso,tem;
  void main(){${LUZ}vec2 m=vec2(.02,.0142),d=vL.z>.5?vec2(572.,516.):vL.z<-.5?vec2(0.,516.):vec2(516.,56.);if(abs(vL.x)>.5)m.x=.07;
    vec2 e=(vUv-m)/(1.-2.*m),f=clamp(e,.002,.998);vec3 papel=mix(base,texture(folha,vec2((d.x+f.x*d.y)/1088.,f.y)).rgb,tem);
    bool dentro=e.x>0.&&e.x<1.&&e.y>0.&&e.y<1.&&vL.x<.5&&abs(vL.y)<.5;vec3 c=dentro?papel:mix(base,vec3(1.),.16)*.9;
    if(vL.x>.5||abs(vL.y)>.5)c*=abs((vL.x>.5?vUv.x:vUv.y)-.5)<.07?.35:1.; // a fresta por onde a caixa abre
    cor=vec4(c*luz*(1.+.14*aceso),1.);}`;
  function criaCaixa(q) {
    const u = { folha: { value: vazia }, tem: { value: 0 }, base: { value: rgb(q.cor) }, aceso: { value: 0 } }, m = new Mesh(caixaG, mat(SOLIDO, FACE, u)); return { m, u, abre() {} };
  }
  function criaPasta(q) { // capa de papel com aba, três peças dentro e a frente que abre quando ela é escolhida
    const m = new Group, aceso_ = { value: 0 }, base = { value: rgb(q.cor) }, w = 1.3, h = .92;
    const papelada = (dim, extra = {}) => mat(SOLIDO, `in vec2 vUv;in vec3 vN,vL,vP,vV;out vec4 cor;uniform sampler2D arte;uniform vec3 base;uniform vec2 dim;uniform float tem,aceso,tom;
      void main(){${LUZ}vec2 q=vP.xy/dim+.5;vec4 a=texture(arte,vL.z<0.?vec2(1.-q.x,q.y):q)*tem*step(.5,abs(vL.z));cor=vec4((base*tom*(1.-a.a)+a.rgb)*luz*(1.+.1*aceso),1.);}`, { arte: { value: vazia }, tem: { value: 0 }, base, aceso: aceso_, tom: { value: 1 }, dim: { value: new Vector2(...dim) }, ...extra });
    const s = new Shape; [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2 + .56, h], [-w / 2 + .48, h + .11], [-w / 2 + .05, h + .11], [-w / 2, h + .06]].forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, y));
    const eixo = new Group; eixo.position.y = -.5; m.add(eixo);
    const fundoP = new Mesh(new ExtrudeGeometry(s, { depth: .014, bevelEnabled: false, steps: 1 }), papelada([w, h], { tom: { value: .8 } })); fundoP.position.z = -.05; eixo.add(fundoP);
    const folhas = [[-.05, .035, -.028], [.06, -.03, -.018], [0, .012, -.008]].map(([x, r, z]) => { const f = new Mesh(new BoxGeometry(1.1, .825, .004), papelada([1.1, .825], { base: { value: rgb('#f4f3ee') } })); f.position.set(x, .47, z); f.rotation.z = r; eixo.add(f); return f });
    const dobra = new Group; dobra.position.z = .012; eixo.add(dobra); const frente = new Mesh(new BoxGeometry(w, .84, .014), papelada([w, .84])); frente.position.y = .42; dobra.add(frente);
    const folhaF = Object.assign(document.createElement('canvas'), { width: 390, height: 252 }), tF = new Texture(folhaF); Object.assign(tF, { generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, premultiplyAlpha: true });
    return {
      m, u: { aceso: aceso_ }, abre(k) { dobra.rotation.x = .07 + .5 * k; folhas.forEach((f, i) => { f.position.y = .47 + .035 * (2 - i) + k * (.17 - i * .045) }) },
      escreve(l) { // o nome e o que tem dentro, com a fonte da grade
        const x = folhaF.getContext('2d'); x.clearRect(0, 0, 390, 252); x.fillStyle = '#141414'; const poe = (s, X, Y, e) => [...s].forEach((c, n) => { const k = letra(c); for (let j = 0; j < LA; j++) for (let i = 0; i < LC; i++) if (aceso(k, i, j)) x.fillRect(X + (n * LC + i) * e, Y + j * e, e, e) });
        poe(q.nome, 26, 24, 7); q.itens.forEach((p, i) => poe(em(p.nome, l), 26, 108 + i * 21, 2)); x.fillStyle = '#ff2a0a'; x.fillRect(340, 24, 26, 49); tF.needsUpdate = true; frente.material.uniforms.arte.value = tF; frente.material.uniforms.tem.value = 1;
      },
      imagens(urls) { urls.forEach((url, i) => imagem(url).then(t => { folhas[i].material.uniforms.arte.value = t; folhas[i].material.uniforms.tem.value = 1; mexe() })) },
    };
  }
  const caixas = itens.map((q, i) => {
    const o = q.itens ? criaPasta(q) : criaCaixa(q); o.m.visible = false; o.m.traverse(f => { f.frustumCulled = false }); mundo.add(o.m);
    return Object.assign(o, { pasta: !!q.itens, x: 0, y: 0, s: 0, vx: 0, vy: 0, vs: 0, ax: 0, ay: 0, as: 0, hora: 0, fase: 0, vel: 0, a: 0 });
  });
  const brilho = new Mesh(new PlaneGeometry(1, 1), mat(SOLIDO, `in vec2 vUv;out vec4 cor;uniform float f;void main(){float d=length(vUv-.5)*2.;float a=pow(max(1.-d,0.),1.7);cor=vec4(vec3(1.,.99,.96)*a*f,0.);}`, { f: { value: 0 } }, SOMA));
  brilho.renderOrder = -2; mundo.add(brilho); const G = { x: 0, y: 0, s: 1, f: 0 };

  function moveCaixas(dt) {
    caixas.forEach((l, i) => {
      const alvo = T >= l.hora ? l.as : l.as > 0 ? 0 : l.s, w = parado ? 90 : 8.5;
      for (const [k, v, a] of [['x', 'vx', l.ax], ['y', 'vy', l.ay], ['s', 'vs', alvo]]) { const f = l[v] + w * (l[k] - a), x = Math.exp(-w * dt); l[v] = (l[v] - w * f * dt) * x; l[k] = a + (l[k] - a + f * dt) * x }
      const ativa = i == escolhida && (tela == 'projetos' || tela == 'projeto' || tela == 'detalhes');
      l.a += ((ativa && tela == 'projetos' ? 1 : 0) - l.a) * (1 - Math.exp(-dt * 10));
      const verso = ativa && tela == 'detalhes';
      if (l.pasta) { l.fase = 0; l.abre(l.a) }
      else if (parado) l.fase = l.vel ? l.fase : verso ? PI : 0;
      else if (verso && i != segura) { const alvoF = PI + Math.round((l.fase - PI) / TAU) * TAU + Math.sin(T * .7) * .16; l.vel = 0; l.fase += (alvoF - l.fase) * (1 - Math.exp(-dt * 5)) } // em detalhes, a caixa vira de costas
      else if (i == segura) l.vel *= Math.exp(-dt * 4);
      else if (ativa) { l.vel += ((tela == 'projetos' ? 1.5 : .95) - l.vel) * (1 - Math.exp(-dt * 1.6)); l.fase += l.vel * dt }
      else { const alvoF = Math.round(l.fase / TAU) * TAU; l.vel = 0; l.fase += (alvoF - l.fase) * (1 - Math.exp(-dt * 7)) }
      const vaivem = parado ? 0 : Math.sin(T * .8 + i * 1.7) * (l.pasta ? .3 : .2) * (1 - (ativa && !l.pasta ? 1 : 0));
      l.m.visible = l.s > .012; l.m.position.set(l.x, l.y, 0); l.m.scale.setScalar(Math.max(l.s, .001) * (1 + .07 * l.a));
      // passa devagar pela frente e depressa pelo lado
      l.m.rotation.set(l.pasta ? -.12 : 0, l.fase - .5 * Math.sin(l.fase * 2) * .62 + vaivem, 0); l.u.aceso.value = l.a;
    });
    const l = caixas[escolhida], k = parado ? 1 : 1 - Math.exp(-dt * 15);
    G.x += (l.ax - G.x) * k; G.y += (l.ay - G.y) * k; G.s += (l.as - G.s) * k;
    const z = -1.6, j = (cam.position.z - z) / cam.position.z; // atrás de tudo, sem mudar de tamanho na tela
    brilho.position.set(G.x * j, (G.y - G.s * .12) * j, z); brilho.scale.setScalar(G.s * 3.3 * j); brilho.material.uniforms.f.value = G.f * (parado ? 1 : 1 + .05 * Math.sin(T * 3)); brilho.visible = G.f > .004;
  }

  /* ── sistema: relógio de cristal e cubos (tela "Sobre mim") ── */
  const Y = { k: 0, gira: 1, cubos: 0, t: 0, x: 0, y: 0, s: 1, sel: 0 }, sis = new Group; sis.visible = false; mundo.add(sis);
  const ceu = new Mesh(new PlaneGeometry(2, 2), mat(TELA, `in vec2 v;out vec4 cor;uniform float k,razao;uniform vec2 meio;void main(){vec2 q=(v-meio)*vec2(razao,1.);float d=length(q);
    float t=onda(v*vec2(razao,1.)*3.)*.6+onda(v*vec2(razao,1.)*7.+4.)*.4;vec3 c=mix(vec3(.25,.22,.40),vec3(.33,.30,.48),t)*mix(1.05,.62,v.x);c=mix(vec3(.035,.035,.075),c,smoothstep(.06,.62,d));cor=vec4(c*k,k);}`,
    { k: { value: 0 }, razao: { value: 1 }, meio: { value: new Vector2 } }, { ...SOBREPOE, transparent: false, depthTest: false })); // fora da fila dos transparentes: tem que vir antes dos cristais
  ceu.frustumCulled = false; ceu.renderOrder = -9; sis.add(ceu);
  const roda = new Group; sis.add(roda);
  const prismaG = (() => { const s = new Shape; for (let i = 0; i < 6; i++) { const a = i * PI / 3; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * .25, Math.sin(a) * .25) } const g = new ExtrudeGeometry(s, { depth: 2.6, bevelSize: .05, bevelThickness: .09, bevelSegments: 1, steps: 1 }); g.translate(0, 0, -1.3); g.rotateX(-PI / 2); return g })();
  const prismas = [...Array(12)].map((_, i) => {
    const m = new Mesh(prismaG, mat(SOLIDO, `in vec3 vN,vL,vP,vV;out vec4 cor;uniform vec3 tom;uniform float acende,some;
      float quina(vec2 p,float w){float a=atan(p.y,p.x)/1.0471976;return smoothstep(1.-w,1.,abs(fract(a)-.5)*2.);}
      void main(){vec3 n=normalize(vL);float face=fract(floor(atan(vP.z,vP.x)/1.0471976)*.37+.2),eixo=vP.y/1.39,q=quina(vP.xz,.12);if(abs(n.y)>.7){q=0.;face=.8;}
        float f=.30+.42*face+.20*eixo+.25*max(normalize(vN).z,0.);vec3 c=tom*f+mix(tom,vec3(1.),.5)*q*.42+mix(tom,vec3(1.),.4)*smoothstep(.93,1.,abs(eixo))*.3;
        vec3 l=mix(vec3(.30,.68,.95),vec3(.88,.99,1.),smoothstep(1.,-.9,eixo)*.85+.15*face)+q*.2;c=mix(c,l,acende);cor=vec4(c*some,1.);}`,
      { tom: { value: rgb('#4a40e0') }, acende: { value: 0 }, some: { value: 1 } }));
    m.frustumCulled = false; const g = new Group; g.rotation.z = -i * PI / 6; g.add(m); roda.add(g); return m;
  });
  const cuboG = new BoxGeometry(1.12, 1.12, 1.12), miolo = new BoxGeometry(.68, .68, .68);
  const VIDRO = `in vec2 vUv;in vec3 vN,vV;out vec4 cor;uniform float a,k;void main(){vec2 q=abs(vUv-.5)*2.;float b=smoothstep(.70,.74,max(q.x,q.y)),f=smoothstep(.955,.985,max(q.x,q.y));float l=.55+.45*max(dot(normalize(vN),normalize(vec3(-.3,.6,.7))),0.);
    vec3 c=mix(vec3(.84,.81,.95),vec3(.62,.94,1.),a);float o=(.12+.22*b+.44*f+.14*a)*k;cor=vec4(c*l*o,o*.8);}`;
  const cubos = [...Array(5)].map((_, i) => {
    const u = { a: { value: i ? 0 : 1 }, k: { value: 1 } }, g = new Group;
    const dentro = new Mesh(miolo, mat(SOLIDO, `in vec3 vN;out vec4 cor;uniform float a,k;void main(){float l=.45+.65*max(dot(normalize(vN),normalize(vec3(-.3,.6,.7))),0.);cor=vec4(mix(vec3(.42,.39,.52),vec3(.50,1.,1.25),a)*l*k,1.);}`, u)); dentro.renderOrder = 1;
    const tras = new Mesh(cuboG, mat(SOLIDO, VIDRO, u, { ...SOBREPOE, side: BackSide })), frente = new Mesh(cuboG, mat(SOLIDO, VIDRO, u, { ...SOBREPOE, side: FrontSide })); tras.renderOrder = 2; frente.renderOrder = 3;
    g.add(dentro, tras, frente); g.rotation.set(i * 1.1, i * .8, i * .5); sis.add(g); return { g, u, x: 0, y: 0, s: 1 };
  });
  const matizes = ['#5a4cf5', '#2a5fd2', '#1f8bb0', '#2a74d0'].map(rgb);
  function moveSistema(dt) {
    sis.visible = Y.k > .003; if (!sis.visible) return; Y.t += dt;
    const a = parado ? 3 : Y.t, h = (a / 8) % 4, i0 = Math.floor(h), hora = new Date().getHours() % 12;
    roda.position.set(Y.x, Y.y, 0); roda.scale.setScalar(Y.s);
    roda.rotation.set(Math.sin(a * .21) * .12 * (1 - Y.gira) + P.y * .12, Y.gira * PI / 2 + Math.sin(a * .27) * .42 * (1 - Y.gira) + P.x * .16, 0);
    prismas.forEach((m, i) => { const u = m.material.uniforms, k = CURVA.o(limita(Y.k * 1.6 - (i % 4) * .12)); u.tom.value.copy(matizes[i0]).lerp(matizes[(i0 + 1) % 4], suaviza(0, 1, h - i0)); u.acende.value += ((i == hora ? 1 : 0) - u.acende.value) * Math.min(1, dt * 3); m.position.y = mix(.7, 3.35, k); m.scale.set(mix(.4, 1, k), Math.max(.05, k), mix(.4, 1, k)); u.some.value = limita(Y.k * 1.4) });
    cubos.forEach((c, i) => { const s = i == Y.sel, k = CURVA.o(limita(Y.cubos * 1.4 - i * .08)); c.u.a.value += ((s ? 1 : 0) - c.u.a.value) * Math.min(1, dt * 8); c.g.visible = k > .01; c.g.scale.setScalar(Math.max(k, .001) * c.s * (1 + .08 * c.u.a.value)); c.u.k.value = k; if (!parado) { c.g.rotation.x += dt * (.32 + i * .03); c.g.rotation.y += dt * (.42 - i * .04) } c.g.position.set(c.x, c.y + (parado ? 0 : Math.sin(T * .8 + i * 1.7) * .06), .6) });
    ceu.material.uniforms.k.value = suaviza(.1, 1, Y.k); ceu.material.uniforms.razao.value = W / H; ceu.material.uniforms.meio.value.set(.5 + Y.x * S / W, .5 + Y.y * S / H);
  }

  /* ── grade de letras ── */
  const g = criarGrade(), abertura = criarAbertura(g, itens); let ponto = 2, tGrade = null;
  const dados = (d, w, h, formato) => { const t = new DataTexture(d, w, h, formato, UnsignedByteType); t.unpackAlignment = 1; t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true; return t };
  const at = atlas(), J = { onda: 1 }; // a onda de letras entre telas
  const letras = new WebGLRenderTarget(4, 4, { depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, magFilter: NearestFilter });
  let rt = new WebGLRenderTarget(4, 4, { type: TIPO, samples: 4, depthBuffer: true }), halo = new WebGLRenderTarget(4, 4, { type: TIPO, depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter });
  const k = { cena: { value: rt.texture }, grade: { value: null }, atlas: { value: dados(at.d, at.w, at.h, RedFormat) }, tabela: { value: dados(tabela(), 64, 64, RedFormat) }, esc: { value: new Vector2 }, pal: { value: PALETA.map(rgb) }, vira: { value: 1 }, tempo: { value: 0 } };
  const mLetras = mat(TELA, `out vec4 cor;uniform sampler2D cena,grade,atlas,tabela;uniform vec2 esc;uniform vec3 pal[32];uniform float vira,tempo;
    bool ponto(int k,ivec2 d){return texelFetch(atlas,ivec2(k%16*6+d.x,k/16*8+d.y),0).r>.5;}
    void main(){
      ivec2 P=ivec2(gl_FragCoord.xy),c=P/ivec2(6,8),d=P-c*ivec2(6,8);ivec4 g=ivec4(texelFetch(grade,c,0)*255.+.5);
      vec2 u=(vec2(c)+.5)*esc;u.y=1.-u.y;cor=vec4(0.); // u: centro da casa na tela
      if(vira<1.){float f=vira*1.55-u.x-.14*sorte(vec2(c))-.05*sin(u.y*9.);if(f>0.&&f<.3){g.w=3;if(f<.045)g=ivec4(33+int(sorte(vec2(c)+floor(tempo*20.)*7.)*60.),2,0,1);}}
      if(g.w==1){int q=ponto(g.r,d)?g.g:g.b;if(q>0)cor=vec4(pal[q],1.);}
      else if(g.w==3){int n=0;vec3 s=vec3(0.);for(int i=0;i<6;i++){vec3 a=textureLod(cena,u+vec2(float(i%2)*.5-.25,1./3.-float(i/2)/3.)*esc,0.).rgb;s+=a;n|=int(min(dot(a,vec3(.299,.587,.114))*5.6,3.))<<(10-2*i);}
        s/=6.;int k=int(texelFetch(tabela,ivec2(n&63,n>>6),0).r*255.+.5);cor=ponto(k,d)?vec4(mix(s/max(max(s.r,max(s.g,s.b)),.12),s,.25),1.):vec4(s*.28,1.);}
    }`, k, { depthTest: false, depthWrite: false, blending: NoBlending });

  /* ── texto, palco e tubo ── */
  const texto = criarTexto(); let tTex = null, raizes = [], sujo = true, trocando = false; const X = { o: 0 };
  const Tv = { liga: 1, osd: 0, palco: 0 }, foto = { para: '' }; // a foto da peça que está no palco da pasta
  const osd = (() => { // "AV 1" verde no canto, como a TV fazia ao ligar
    const c = Object.assign(document.createElement('canvas'), { width: 25, height: 9 }), x = c.getContext('2d'); x.fillStyle = '#fff';
    [['01110', '10001', '10001', '11111', '10001', '10001', '10001'], ['10001', '10001', '10001', '10001', '10001', '01010', '00100'], null, ['00100', '01100', '00100', '00100', '00100', '00100', '01110']].forEach((g, i) => g?.forEach((l, y) => [...l].forEach((b, a) => b == '1' && x.fillRect(1 + i * 6 + a, 1 + y, 1, 1))));
    const t = new Texture(c); t.needsUpdate = true; return t;
  })();
  const q = { cena: { value: rt.texture }, letras: { value: letras.texture }, palco: { value: vazia }, texto: { value: vazia }, halo: { value: halo.texture }, osd: { value: osd }, ret: { value: new Vector4(0, 0, 1, 1) }, malha: { value: new Vector2(1, 1) }, res: { value: new Vector2(1, 1) }, zoom: { value: 0 }, linhas: { value: 480 }, txt: { value: 0 }, liga: { value: 1 }, vPalco: { value: 0 }, vOsd: { value: 0 }, grao: { value: 0 }, forca: { value: .34 } };
  const quadroTela = new Mesh(new PlaneGeometry(2, 2)); quadroTela.frustumCulled = false; const passe = new Scene; passe.add(quadroTela);
  const SINAL = nivel => `uniform sampler2D cena,letras,palco,texto,halo,osd;uniform vec4 ret;uniform vec2 res,malha;uniform float linhas,txt,liga,vPalco,vOsd,grao,forca,zoom;
    vec3 sinal(vec2 u){vec4 k=textureLod(letras,vec2(u.x,1.-u.y)*malha,${nivel}),t=texture(texto,u)*txt;vec3 c=texture(cena,u).rgb*(1.-k.a)+k.rgb;
      if(vPalco>0.){vec2 p=(u-ret.xy)/ret.zw,b=res.y*.0042/(ret.zw*res);if(p.x>-b.x&&p.y>-b.y&&p.x<1.+b.x&&p.y<1.+b.y&&sorte(floor(clamp(p,0.,.999)*vec2(16.,12.))+3.)<vPalco){
        c=p.x>0.&&p.y>0.&&p.x<1.&&p.y<1.?textureLod(palco,p,zoom).rgb:vec3(.93,.92,.88);}} // o palco abre em blocos, com borda clara
      return c*(1.-t.a)+t.rgb;}`;
  const mHalo = mat(TELA, `in vec2 v;out vec4 cor;${SINAL('2.')}void main(){cor=vec4(min(sinal(v),vec3(1.4)),1.);}`, q, { depthTest: false, depthWrite: false, blending: NoBlending });
  const mTubo = mat(TELA, `in vec2 v;out vec4 cor;${SINAL('0.')}
    const vec3 L=vec3(.299,.587,.114);
    void main(){vec2 u=v;float aceso=1.;
      // ligar: um risco que abre para os lados e depois para cima
      if(liga<=0.){cor=vec4(0.,0.,0.,1.);return;}
      if(liga<1.){float a=smoothstep(0.,.42,liga),b=pow(smoothstep(.38,1.,liga),2.2);vec2 e=vec2(mix(.02,1.,a),mix(.004,1.,b));vec2 z=(v-.5)/e;if(abs(z.x)>.5||abs(z.y)>.5){cor=vec4(0.,0.,0.,1.);return;}u=z+.5;aceso=1.+3.*(1.-b);}
      float px=1./res.x,b=max(res.y/860.,1.)*px;
      vec3 m=sinal(u),e1=sinal(u-vec2(b*.9,0.)),d1=sinal(u+vec2(b*.9,0.)),e2=sinal(u-vec2(b*3.2,0.)),d2=sinal(u+vec2(b*1.8,0.)),e3=sinal(u-vec2(b*5.4,0.));
      // vídeo composto: brilho quase nítido, cor larga e atrasada para a direita
      float y=dot(m*.64+(e1+d1)*.18,L);vec3 c=(m+e1+d1+e2+d2+e3)/6.;c=vec3(y)+(c-dot(c,L))*1.12;
      vec3 vaza=textureLod(halo,u,0.).rgb*.35+textureLod(halo,u,1.6).rgb*.35+textureLod(halo,u,3.2).rgb*.30;c+=vaza*vec3(.17,.16,.18);
      if(liga<1.)c=mix(vec3(.75,.85,1.)*aceso*.6,c*aceso,smoothstep(.5,1.,liga));
      if(vOsd>0.){float s=floor(min(res.y*.0075,res.x*.0068)+.5);vec2 o=vec2((gl_FragCoord.x-(res.x-s*34.))/s,(gl_FragCoord.y-(res.y-s*16.))/s);if(o.x>0.&&o.x<25.&&o.y>0.&&o.y<9.)c=mix(c,vec3(.25,1.,.36),texelFetch(osd,ivec2(o),0).a*vOsd);}
      // linhas do tubo: a luz forte engorda a linha
      float f=.5+.5*cos(TAU*floor(gl_FragCoord.y)/res.y*linhas),lum=dot(c,L);c*=1.+forca*.30-forca*(1.-f)*(1.-.55*min(lum,1.));
      int k=int(gl_FragCoord.x)%3;c*=mix(vec3(1.),vec3(k==0,k==1,k==2)*.9+.7,.16);
      // tubo: cantos arredondados e bordas mais escuras
      vec2 w=(v*2.-1.),t=abs(w);float raz=res.x/res.y,r=.055;vec2 g=vec2((1.-t.x)*raz,1.-t.y);float canto=length(max(r-g,0.));
      c*=1.-.30*pow(dot(w,w)*.5,1.6);c*=1.-smoothstep(r-.012,r+.004,canto);
      c+=(sorte(gl_FragCoord.xy+grao)-.5)*.018;cor=vec4(c,1.);}`.replaceAll('TAU', TAU.toFixed(6)), q, { depthTest: false, depthWrite: false, blending: NoBlending });

  /* ── tamanho ── */
  let teto = 2, dpr = 1, exato = null, caixa = { x: 0, y: 0, w: 2, h: 2 }; // exato: os pixels de verdade do canvas, quando o navegador informa. caixa: onde a imagem fica na página
  const vidro = new WebGLRenderTarget(4, 4, { depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter }); let vidroNovo = true; // a imagem pronta, quando ela vai para a TV do quarto
  function tamanho() {
    const nativo = devicePixelRatio || 1; caixa = medida(); H = caixa.h; dpr = Math.min(nativo, teto);
    const passo = Math.max(2, Math.round(H * dpr / 470)); // pixels por linha da TV
    if (dpr < nativo) dpr = nativo * passo / (Math.ceil(passo * nativo / dpr * 2) / 2); // com menos pixels que a tela, cada linha ainda cai num número exato deles e não faz ondas
    let cw = Math.round(innerWidth * dpr), ch = Math.round(innerHeight * dpr); if (dpr == nativo && exato && Math.abs(exato[0] - cw) < 3 && Math.abs(exato[1] - ch) < 3) [cw, ch] = exato;
    R.setPixelRatio(1); R.setSize(cw, ch, false);
    const cheia = caixa.w >= innerWidth && caixa.h >= innerHeight, w = cheia ? cw : Math.round(caixa.w * dpr), h = cheia ? ch : Math.round(caixa.h * dpr); W = cheia ? caixa.w : w / dpr; H = cheia ? caixa.h : h / dpr; S = H / VH;
    const X0 = Math.round(caixa.x * dpr), Y0 = Math.round(caixa.y * dpr); caixa = medida({ x: X0 / dpr, y: Y0 / dpr, w: W, h: H }); vidro.setSize(w, h); vidroNovo = true; sala?.tamanho(cw, ch, [X0, ch - Y0 - h, w, h], dpr);
    const linhas = h / passo, pe = h > w, al = Math.round(Math.min(h, pe ? Math.max(480, 420 * h / w) : limita(h * .74, 480, 800))), la = Math.round(w / h * al); // o 3D tem ao menos 480 linhas, como num console, e no celular em pé 420 colunas
    ponto = pe ? Math.max(1, Math.round(w / 380)) : passo; g.tamanho(Math.ceil(w / (LC * ponto)), Math.ceil(h / (LA * ponto))); abertura.tamanho(); letras.setSize(g.C * LC, g.R * LA);
    tGrade?.dispose(); tGrade = dados(g.d, g.C, g.R, RGBAFormat); k.grade.value = tGrade; k.esc.value.set(LC * ponto / w, LA * ponto / h); q.malha.value.set(w / (g.C * LC * ponto), h / (g.R * LA * ponto));
    rt.setSize(la, al); halo.setSize(Math.max(8, la >> 2), Math.max(8, al >> 2));
    q.res.value.set(w, h); q.linhas.value = linhas; cam.aspect = W / H; cam.updateProjectionMatrix(); px.value = al / VH;
    texto.tamanho(w, h, dpr, caixa); if (tTex) tTex.dispose();
    tTex = new Texture(texto.tela); tTex.premultiplyAlpha = true; tTex.generateMipmaps = false; tTex.minFilter = tTex.magFilter = LinearFilter; q.texto.value = tTex; sujo = true;
    mede(true);
  }
  const noMundo = el => { const r = el.getBoundingClientRect(); return { x: (r.left - caixa.x + r.width / 2 - W / 2) / S, y: (H / 2 - r.top + caixa.y - r.height / 2) / S, w: r.width / S, h: r.height / S } };

  /* ── telas ── */
  let tela = 'nada', escolhida = 0, segura = -1;
  function mede(ja) { // lê do HTML onde cada coisa fica
    const d = ja ? .001 : .9;
    for (let i = 0; i < N; i++) { const c = noMundo(ancora('peca', i)); Object.assign(celas[i], { x: c.x, y: c.y, s: c.h / PROP }) }
    const a = noMundo(ancora(tela == 'sobre' ? 'relogio' : 'anel')), r = Math.min(a.w, a.h) / 2 * (tela == 'sobre' ? 1.05 / 4.65 : 1);
    if (tela == 'sobre' || tela == 'inicio' || tela == 'contato' || ja) { vai(O, 'x', a.x, d); vai(O, 'y', a.y, d); vai(O, 'r', r, d) }
    const y = noMundo(ancora('relogio')); Y.x = y.x; Y.y = y.y; Y.s = Math.min(y.w, y.h) / 2 / 4.65;
    cubos.forEach((c, i) => { const b = noMundo(ancora('cubo', i)); c.x = b.x; c.y = b.y; c.s = b.h / 1.75 });
    const b = ancora('palco').getBoundingClientRect(), v = noMundo(ancora('palco')); q.ret.value.set((b.left - caixa.x) / W, 1 - (b.bottom - caixa.y) / H, b.width / W, b.height / H); q.zoom.value = Math.max(0, Math.log2(960 / Math.max(1, b.width * dpr)));
    pouso.forEach((c, i) => { if (tela == 'visual') { const n = i / N * 4, l = Math.floor(n), f = n - l - .5, [m, n2] = [[f, .5], [.5, -f], [-f, -.5], [-.5, f]][l]; c.x = v.x + m * v.w; c.y = v.y + n2 * v.h } else if (vitrine(tela)) Object.assign(c, { x: celas[i].x, y: celas[i].y }) });
    const l = caixas[escolhida], um = tela == 'projeto' || tela == 'detalhes' ? noMundo(ancora(tela == 'projeto' ? 'lugar' : 'lugarDetalhes', escolhida)) : null;
    caixas.forEach((p, i) => { p.ax = um && p === l ? um.x : celas[i].x; p.ay = um && p === l ? um.y : celas[i].y; p.as = tela == 'projetos' ? celas[i].s : um && p === l ? um.h / PROP : 0 });
    if (ja) { corre(.002); caixas.forEach(p => { p.x = p.ax; p.y = p.ay; p.vx = p.vy = 0; if (T >= p.hora) { p.s = p.as; p.vs = 0 } }); G.x = l.ax; G.y = l.ay; G.s = l.as }
    sujo = true;
  }

  // muda de tela; devolve em quantos segundos o texto novo aparece
  const vitrine = t => t == 'projetos' || t == 'projeto' || t == 'detalhes' || t == 'visual';
  function ir(nova, i, novasRaizes, ja) {
    mexe(); if (parado) caixas.forEach(l => { l.vel = 0 });
    const antes = tela, outra = i >= 0 && i != escolhida, primeira = antes == 'nada'; tela = nova; let atraso = .16;
    if (i >= 0) { if (outra && vitrine(nova) && antes != 'projetos' && nova != 'projetos') { const n = caixas[i], v = caixas[escolhida]; n.x = v.x + (i > escolhida ? 1 : -1) * 2; n.y = v.y; n.s = 0; n.vx = n.vy = n.vs = 0; n.fase = v.fase % TAU } escolhida = i }
    if (vitrine(nova) && !vitrine(antes)) {
      if (nova == 'projetos') { caixas.forEach((l, k) => { l.x = celas[k].x; l.y = celas[k].y; l.s = l.vs = l.vx = l.vy = 0; l.fase = -2.4; l.hora = T + (parado || ja ? 0 : .52 + k * .05) }); atraso = .95 } else atraso = .55;
      manda(voo, 1, .72); vai(O, 'vis', primeira ? 0 : 1, .2);
      pinta(tintas(nova), .8, .1);
    } else if (vitrine(antes) && !vitrine(nova)) { caixas.forEach(l => { l.hora = 0 }); manda(voo, 0, .8); O.vis = 1; pinta(PRETO, .7); atraso = .62 }
    else if (vitrine(nova)) { pinta(tintas(nova), .55); atraso = nova == 'projetos' ? .34 : .3; caixas.forEach(l => { l.hora = 0 }) }
    if (nova == 'sobre') { Y.t = 0; Y.gira = 1; vai(Y, 'k', 1, 1.35, { e: 'l' }); vai(Y, 'cubos', 1, .8, { e: 'l', atraso: .55 }); vai(Y, 'gira', 0, 4.6, { atraso: .2 }); atraso = Math.max(atraso, 1) }
    else if (antes == 'sobre') { vai(Y, 'cubos', 0, .4, { e: 'l' }); vai(Y, 'k', 0, .75, { e: 'l', atraso: .12 }); atraso = Math.max(atraso, .6) }
    vai(G, 'f', nova == 'projetos' ? .95 : 0, nova == 'projetos' ? .5 : .2, { atraso: nova == 'projetos' && !vitrine(antes) ? .7 : 0 });
    vai(Tv, 'palco', nova == 'visual' ? 1 : 0, nova == 'visual' ? .4 : .2, { e: 'l', atraso: nova == 'visual' ? .5 : 0 });
    if (primeira) { if (vitrine(nova)) nasce.de = nasce.para = 0; else { acende(ja); atraso = Math.max(atraso, 1.1) } }
    mede(ja); if (ja) { corre(9); atraso = 0; voo.t = nasce.t = -9; caixas.forEach(l => { l.hora = 0; l.s = l.as }) }
    if (!ja && !parado && !primeira) { J.onda = 0; vai(J, 'onda', 1, .75, { e: 'l' }) }
    vai(X, 'o', 0, ja ? .001 : .13, { e: 'l' }); trocando = true;
    depois(ja ? 0 : Math.max(.14, atraso), () => { trocando = false; raizes = novasRaizes; sujo = true; vai(X, 'o', 1, .24, { e: 'l' }) }, 'texto');
    return atraso;
  }
  function acende(ja) { O.vis = 0; nasce.de = nasce.para = 1; vai(O, 'vis', 1, ja ? .001 : .3, { e: 'o' }); manda(nasce, 0, ja ? .001 : 1.25) }
  const tintas = t => t == 'projetos' ? CINZA : itens[escolhida].fundo.map((c, k) => t == 'detalhes' ? escurece(c, k % 2 ? .6 : .45) : c); // em "detalhes" o fundo escurece para o texto
  const escurece = (h, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');

  /* ── laço ── */
  function passo(dt) {
    T += dt; corre(dt); P.x += (P.ax - P.x) * Math.min(1, dt * 4); P.y += (P.ay - P.y) * Math.min(1, dt * 4);
    F.para.forEach((c, i) => cantos[i].copy(F.de[i]).lerp(c, F.k));
    moveCaixas(dt); moveSistema(dt); moveOrbes(); abertura.passo(dt);
    if (g.sujo) { g.sujo = false; tGrade.image.data = g.d; tGrade.needsUpdate = true }
    if (sujo && !trocando) { sujo = false; texto.desenha(raizes); tTex.needsUpdate = true }
    q.txt.value = X.o; q.liga.value = Tv.liga; q.vPalco.value = Tv.palco; q.vOsd.value = Tv.osd; q.grao.value = parado ? 0 : Math.floor(T * 24) % 97 * 13.7; k.vira.value = J.onda; k.tempo.value = T % 60;
    const quarto = sala?.visivel, pinta = !quarto || sala.encostada || sala.andando || manual || (par = !par); // vista do sofá, a TV se redesenha um quadro sim, outro não
    if (pinta) { R.setRenderTarget(rt); R.clear(); R.render(mundo, cam) } if (quarto) { vidro.texture.generateMipmaps = !sala.encostada || vidroNovo; if (pinta) vidroNovo = false } // de perto cada ponto da imagem cai num ponto da tela e as versões menores não servem, mas sem elas uma imagem recém-criada fica preta
    if (pinta) for (const [m, alvo] of [[mLetras, letras], [mHalo, halo], [mTubo, quarto ? vidro : null]]) { quadroTela.material = m; R.setRenderTarget(alvo); R.render(passe, cam) }
    if (sala) { sala.passo(dt, T); if (quarto) sala.desenha(R, vidro.texture, halo.texture, limita(Tv.liga * 1.6 - .3), q.grao.value) }
  }
  let ultimo = 0, manual = false, par = false, soma = 0, conta = 0, antes = 0;
  function quadro(ms) {
    requestAnimationFrame(quadro); if (manual) return; const cru = ms - ultimo; if (cru < 9.5) return; ultimo = ms;
    if (parado && !sujo && !passos.size && !avisos.size && T > acorda && !sala?.mexendo) return;
    passo(limita(cru / 1000, .001, .1));
    // lento demais: desenha com menos pixels. Se não ajudar, quem segura é a tela (economia de bateria), e a nitidez volta
    if (T < 5 || cru > 150 || antes < 0) return; soma += cru; if (++conta < 90) return; const m = soma / conta; soma = conta = 0;
    if (antes && m > antes * .9) { antes = -1; teto = 2; tamanho() } else if (m > 25 && dpr > 1) { antes = m; teto = Math.max(1, dpr * .75); tamanho() } else antes = 0;
  }

  /* ── imagens ── */
  const guardadas = new Map;
  function imagem(url) {
    if (!guardadas.has(url)) guardadas.set(url, (async () => { const im = new Image; im.src = url; await im.decode(); const t = new Texture(im); t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); t.needsUpdate = true; R.initTexture(t); return t })());
    return guardadas.get(url);
  }

  addEventListener('resize', tamanho);
  return {
    N, R, ir, mede, tamanho, mexe, imagem, get tela() { return tela }, get dpr() { return dpr },
    comeca() { // a TV começa desligada
      Tv.liga = 0; tamanho(); requestAnimationFrame(quadro);
      try { new ResizeObserver(([r]) => { const b = r.devicePixelContentBoxSize[0], n = [b.inlineSize, b.blockSize]; if (exato?.join() != n.join()) { exato = n; tamanho() } }).observe(canvas, { box: 'device-pixel-content-box' }) } catch {} // o Safari não tem; lá a conta já dá certo
    },
    liga(ja, deNovo) { if (deNovo) Tv.liga = 0; vai(Tv, 'liga', 1, ja ? .001 : .62, { e: 'l' }); Tv.osd = 1; vai(Tv, 'osd', 0, .12, { e: 'l', atraso: 2.4 }) }, desliga() { vai(Tv, 'liga', 0, .22, { e: 'l' }); Tv.osd = 0 },
    get ligada() { return Tv.liga > 0 },
    poeSala(s) { sala = s; tamanho() },
    para() { manual = true },
    suja() { sujo = true },
    // conteúdo
    capa: (i, url) => imagem(url).then(t => { caixas[i].u.folha.value = t; caixas[i].u.tem.value = 1; mexe(); return t.image }),
    papeis(urls) { caixas.at(-1).imagens(urls) },
    lingua(l) { abertura.lingua(l); caixas.at(-1).escreve(l); sujo = true; if (tela != 'nada') mede(true); mexe() },
    // escolhas dentro de uma tela
    escolhe(i) { escolhida = i; sujo = true; mexe() },
    opcao(o) { vai(O, 'abre', o == 'contato' ? .24 : 1, .9); vai(O, 'tinta', o == 'projetos' || o == 'visual' ? .85 : 0, .5); vai(O, 'laco', o == 'visual' ? 1 : 0, .9); sujo = true; mexe() },
    assunto(i) { Y.sel = i },
    palco(url) { foto.para = url; imagem(url).then(t => { if (foto.para == url) { q.palco.value = t; mexe() } }) },
    ponteiro(x, y) { if (!parado) { P.ax = limita((x - caixa.x) / W) * 2 - 1; P.ay = limita((y - caixa.y) / H) * 2 - 1 } mexe() },
    pega() { segura = escolhida; caixas[escolhida].vel = 0 },
    gira(d, dt) { const l = caixas[escolhida]; l.fase += d; l.vel = mix(l.vel, d / Math.max(dt, .008), .4); mexe() },
    solta() { segura = -1 },
    // entrada
    abre(fim) { const e = abertura.letras(N); abertura.abre(() => { e.forEach(([x, y], i) => longe[i].set((x * k.esc.value.x - .5) * W / S, (.5 - y * k.esc.value.y) * VH, 0)); fim() }); vai(X, 'o', 0, .1, { e: 'l' }); mexe() },
    pula() { abertura.pula() },
    teste: DEV && { passo(s, n = Math.ceil(s * 30)) { manual = true; for (let k = 0; k < n; k++) passo(s / n) }, solta() { manual = false }, O, Y, X, G, J, Tv, caixas, celas, q, R, g, abertura, vidro, halo, info: () => ({ W, H, dpr, teto, tela, escolhida, ponto, grade: [g.C, g.R], rt: [rt.width, rt.height], linhas: q.linhas.value }) },
  };
}
