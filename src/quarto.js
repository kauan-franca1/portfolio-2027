/*
  O quarto onde fica a TV. A geometria e a luz vêm prontas de assets/quarto (tools/cena/luz.mjs);
  o desenho de cada superfície é feito aqui, no shader.
*/
import { BufferAttribute, BufferGeometry, ClampToEdgeWrapping, DataTexture, GLSL3, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, PerspectiveCamera, Scene, ShaderMaterial, Texture, UnsignedByteType, Vector2, Vector3, Vector4 } from 'three';
import { LA, LC, aceso, letra } from './letras.js';
import { criarFrajola } from './frajola.js';

const VISTA = { Int16Array, Int8Array, Uint16Array, Uint8Array };

/* abre o arquivo do quarto: um cabeçalho em JSON e colunas de números guardadas em diferenças */
export async function abreQuarto(bytes) {
  const b = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(b).getUint32(0, true), cab = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), g = new BufferGeometry, gato = {};
  for (const [nome, tipo, tam, o, q] of cab.partes) {
    const V = VISTA[tipo], d = new V(b, 4 + n + o, q * tam); let a = d;
    if (/idx$/.test(nome)) for (let i = 3; i < q; i++) d[i] += d[i - 3]; else { a = new V(q * tam); for (let k = 0; k < tam; k++) for (let i = 0, s = 0; i < q; i++) { a[i * tam + k] = s + d[k * q + i]; s = a[i * tam + k] } }
    if (/^g(pos|nor|pente|mexe|luz|idx)$/.test(nome)) gato[nome.slice(1)] = nome == 'gpos' ? Float32Array.from(a, v => v * cab.gato.esc) : a; else if (nome == 'idx') g.setIndex(new BufferAttribute(a, 1)); else g.setAttribute(nome == 'pos' ? 'position' : nome, new BufferAttribute(a, tam, nome == 'lm' || nome == 'luz'));
  }
  // cada vértice leva a cor, o tipo de desenho e o número da peça
  const q = g.getAttribute('qual').array, cor = new Uint8Array(cab.n * 3), tipo = new Uint8Array(cab.n * 4), M = cab.materiais.map(([h, t, e]) => [[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), t, e]);
  for (let i = 0; i < cab.n; i++) { const m = M[q[i * 2]]; cor.set(m[0], i * 3); tipo.set([m[1], m[2], q[i * 2 + 1], 0], i * 4) }
  // os triângulos ficam juntos por família, para cada programa desenhar um trecho só
  const ix = g.index.array, familia = new Uint8Array(32); FAMILIAS.forEach((l, i) => l.forEach(t => { familia[t] = i })); const de = i => familia[tipo[ix[i] * 4]], conta = new Uint32Array(FAMILIAS.length), novo = new ix.constructor(ix.length); for (let i = 0; i < ix.length; i += 3) conta[de(i)] += 3;
  const pos = conta.map((_, i) => conta.slice(0, i).reduce((a, v) => a + v, 0)); conta.forEach((n, i) => g.addGroup(pos[i], n, i)); for (let i = 0; i < ix.length; i += 3) { const p = de(i); novo[pos[p]++] = ix[i]; novo[pos[p]++] = ix[i + 1]; novo[pos[p]++] = ix[i + 2] } g.setIndex(new BufferAttribute(novo, 1));
  g.deleteAttribute('qual'); g.setAttribute('cor', new BufferAttribute(cor, 3, true)); g.setAttribute('tipo', new BufferAttribute(tipo, 4));
  return { cab, g, gato };
}

/* tapete: moldura de dentes e uma fila de losangos, nó por nó */
function tece() {
  const w = 396, h = 196, d = new Uint8Array(w * h * 4), COR = { v: [158, 34, 20], e: [96, 18, 14], c: [226, 212, 184], p: [24, 17, 18], l: [224, 92, 28], a: [28, 44, 150] };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const bx = Math.min(x, w - 1 - x), by = Math.min(y, h - 1 - y), b = Math.min(bx, by), ao = bx < by ? y - h / 2 : x - w / 2; let k = 'v';
    if (b < 5) k = 'e'; else if (b < 8) k = 'c'; else if (b < 22) { const q = Math.abs(((ao % 28) + 28) % 28 - 14); k = Math.floor(q / 2) * 2 < b - 8 ? 'p' : 'c' } else if (b < 25) k = 'p'; else if (b < 28) k = 'l';
    else { const X = Math.abs((((x - w / 2) % 116) + 174) % 116 - 58), Y = Math.abs(y - h / 2 + .5), s = Math.floor(X / 4) * 4 + Math.floor(Y / 4) * 4; k = s < 8 ? 'l' : s < 20 ? 'p' : s < 28 ? 'c' : s < 40 ? 'a' : s < 44 ? 'c' : s < 56 ? 'p' : s < 60 ? 'l' : 'v' }
    d.set([...COR[k], 255], (y * w + x) * 4);
  }
  return { d, w, h };
}
export const escreveEm = (x, s, X, Y, e, cor) => { x.fillStyle = cor; [...s].forEach((c, n) => { const k = letra(c); for (let j = 0; j < LA; j++) for (let i = 0; i < LC; i++) if (aceso(k, i, j)) x.fillRect(X + (n * LC + i) * e, Y + j * e, e, e) }) };

const VERT = `in vec3 nor,cor;in vec2 lm;in vec4 luz,tipo;uniform float esc,forcaTV;uniform mat4 pecas[NP];uniform float realce[NP];uniform sampler2D media;
flat out vec3 cT;out vec2 vU,vL;out vec4 vLuz;out vec3 vN,vP;out float vR;flat out ivec3 vM;flat out vec3 vC;
void main(){vec3 p=position*esc,n=nor/127.;ivec4 t=ivec4(tipo+.5);vU=uv/3000.;vL=lm;vLuz=luz;vM=ivec3(t.xy,int(lm.x*65535.+.5));vC=cor*(cor*(cor*.305306+.682171)+.012523);
  mat4 T=pecas[t.z];p=(T*vec4(p,1.)).xyz;vN=mat3(T)*n;vP=p;vR=realce[t.z];vec3 md=textureLod(media,vec2(.5),16.).rgb;cT=md*(md*(md*.305306+.682171)+.012523)*forcaTV;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;

/* O desenho de cada superfície, pelo número do tipo. Cada família vira um programa: um só com tudo levava meio minuto para compilar no Windows. */
const SUPERFICIES = {
  2: `{ // papel de formulário em branco: tarja, furos e picote
    float x=(u.x-.5)*3.4,m=abs(x),L=.03173,l=u.y/L,z=smoothstep(-.5,.5,(abs(fract(l/6.)-.5)-.25)*6./max(fwidth(l),1e-4)),d=corta(m-1.53);
    c=mix(vec3(.790,.768,.655),mix(vec3(.800,.780,.670),vec3(.500,.640,.470),z),d);
    vec2 f=vec2(m-1.625,(fract(u.y/.0846)-.5)*.0846);c=mix(c,vec3(.012),corta(length(f)-.0165));
    float pic=corta(abs(m-1.568)-.0016)*step(.45,fract(u.y/.0127)),dob=corta(abs(fract(l/66.+.5)-.5)*66.*L-.0016)*step(.45,fract(x/.0127));c*=1.-.35*max(pic,dob);
    c*=.97+.05*onda(vec2(x*40.,u.y*40.));if(!gl_FrontFacing)c=vec3(.6);
  }`,
  15: `{float r=length(vP.xz*vec2(.8,1.)-vec2(0.,.4));some=1.-smoothstep(2.0,5.6,r);c*=.8+.4*onda(vP.xz*5.);
  }`,
  1: `c=madeira(u,c,float(k)+floor(dot(abs(n),vec3(3.,5.,7.)))+(k==3?floor(vP.y*14.)*3.:0.));`,
  16: `c=madeira(u.yx,c,2.);`,
  19: `{float a=nitida(etiquetas,ESTENCIL).r;c=madeira(u,c,29.)*mix(.16,1.,smoothstep(.2,.8,a+.35*onda(u*vec2(260.,190.))*a));}`,
  20: `{vec2 h=(fract(u/.0063)-.5)*.0063;c=mix(c,vec3(.008),corta(length(h)-.0019)*.94);}`,
  3: `{vec4 a=nitida(tapete,vec2(u.x,1.-u.y));vec2 q=vec2(textureSize(tapete,0))*u;c=lin(a.rgb)*(.86+.28*sorte(floor(q)))*mix(1.,.80+.20*abs(sin(q.y*3.1416)),clamp(1.2-fwidth(q.y)*1.6,0.,1.));}`,
  4: `{ // caixa de jogo: plástico com o encarte por dentro
    vec3 plastico=mix(c,vec3(.55),.06);vec2 o=vec2(k%2,k/2)*vec2(.5,.25);
    if(u.x>1.5){float f=abs(abs(n.x)>.5?fract(u.x)-.5:u.y-.5);c=plastico*(f<.07?.35:1.);}
    else{float a=u.x<.4742?0.:u.x<.5257?516.:572.,w=u.x<.4742?516.:u.x<.5257?56.:516.;vec2 e=vec2((u.x*1088.-a)/w,u.y),m=vec2(w<60.?.07:.02,.0142),g=(e-m)/(1.-2.*m);vec2 b=abs(g-.5);float d=step(b.x,.5)*step(b.y,.5);
      vec2 s=vec2((a+clamp(g.x,.003,.997)*w)/1088.,1.-clamp(g.y,.003,.997));c=mix(plastico,lin(texture(capas,o+s*vec2(.5,.25)).rgb),d);}
  }`,
  5: `c=lin(texture(etiquetas,u).rgb);`,
  18: `{ // capa de disco: a da frente faz sombra na de trás
    vec2 d=discos[k];float s=max(0.,(1.-u.y)*.315-d.y),a=d.x/sqrt(d.x*d.x+s*s);
    if(u.x<1.5){vec2 g=clamp(u,.0025,.9975);c=lin(texture(vinis,(vec2(k%3,k/3)+vec2(g.x,1.-g.y))/3.).rgb);vec2 b=.5-abs(u-.5);c=mix(c,vec3(.62,.58,.50),(1.-smoothstep(.0,.006,min(b.x,b.y)+.004*onda(u*90.)))*.55);}
    else if(u.x<3.5){c=vec3(.50,.47,.40)*(.94+.1*onda(u*vec2(30.,40.)));a=1.;}else{c=vec3(.56,.53,.46);if(abs(n.y)>.6)a=1.;}
    E*=mix(.05,1.,a);
  }`,
  17: `{ // vinil: sulcos, faixas e o rótulo com a capa que está tocando
    vec2 q=vP.xz-prato.xz;float r=length(q),g=u.x*6.2832;if(r<.0498){vec2 b=vec2(cos(g),sin(g))*r/.0996+.5;c=lin(texture(vinis,(vec2(mod(tocando,3.),floor(tocando/3.))+clamp(b,.01,.99))/3.).rgb)*.9;c=mix(c,vec3(.75,.72,.65),corta(abs(r-.0488)-.0006));}
    else{float f=clamp(1.3-fwidth(r)*1500.,0.,1.),s=0.;for(int i=0;i<5;i++)s=max(s,corta(abs(r-(.0585+float(i)*.0187))-.0007));c=vec3(.0065)*(1.+.9*f*(onda(vec2(r*2600.,2.))-.5))+vec3(.010)*s;
      vec3 T=vec3(-q.y,0.,q.x)/r,V=normalize(camera-vP),H=normalize(normalize(lustre-vP)+V),J=normalize(normalize(vec3(-.1,1.0,.6)-vP)+V);float h=dot(T,H),j=dot(T,J);brilha=lampada*vec3(1.,.64,.34)*.050*pow(1.-h*h,90.)*(.7+.6*onda(vec2(r*900.,5.)))+cT*.012*pow(1.-j*j,60.);}
  }`,
  14: `{ // frente da TV: alto-falantes dos dois lados e um vinco embaixo da tela
    float m=abs(u.x);vec2 g=vec2(m-.353,u.y-.035),q=abs(g)-vec2(.0165,.205);if(max(q.x,q.y)<0.){vec2 h=(fract(g/.0055+.5)-.5)*.0055;c=mix(c,vec3(.01),corta(length(h)-.00165)*.92);}c*=1.-.55*corta(abs(u.y+.232)-.0009)*step(m,.372);
  }`,
  8: `{float m=abs(u.x-.5)*2.,v=abs(fract(u.y*7.-m*1.5)-.5)*2.;c=mix(c,c*vec3(1.5,1.35,1.1),smoothstep(.12,.0,m)*.8+smoothstep(.22,.0,v)*.35);c*=mix(.8,1.12,onda(u*vec2(3.,9.)+vP.xy*30.));if(!gl_FrontFacing)c*=1.2;
  }`,
  7: `{ // fruto do guaraná: a casca vermelha abre como pálpebra
    vec2 a=piscadas[vM.z];float r=length(u),ab=.60*a.x,y=ab*(1.-pow(abs(u.x)/.86,2.)),d=abs(u.y)-y;float dentro=corta(max(d,abs(u.x)-.86));vec3 alvo=normalize(olhar-vP);vec2 g=clamp(alvo.xy*vec2(.62,.50),vec2(-.34,-.20),vec2(.34,.20));
    vec3 olho=mix(vec3(.83,.80,.70),vec3(.008),corta(length(u-g)-.36));c=mix(c*mix(1.15,.55,smoothstep(.2,1.9,r)),olho,dentro);c=mix(c,vec3(.02,.0,.0),corta(abs(d)-.035)*step(abs(u.x),.9)*.7);
  }`,
  12: `{vec2 q=vP.xy*900.;float f=onda(vec2(q.x+q.y*.7,q.y*.18))+onda(vec2(q.x*.2,q.y-q.x*.6));c=mix(vec3(.05),vec3(.62,.62,.60),smoothstep(.65,1.35,f));}`,
  9: `{float l=(1.-u.y)*.27/.0159,z=smoothstep(-.5,.5,(abs(fract(l/6.)-.5)-.25)*6./max(fwidth(l),1e-4)),h=u.y-.44;c=mix(vec3(.80,.76,.62),vec3(.55,.66,.46),z*.8);brilha=c*vec3(1.,.62,.30)*lampada*(.75+1.5*exp(-h*h*9.));}`,
  13: `brilha=k==2?vec3(1.,.78,.48)*lampada*7.:c*1.6;`,
  11: `{float a=nitida(hora,vec2(u.x,1.-u.y)).r;brilha=vec3(1.,.09,.03)*a*1.5+vec3(.03,.003,.001);}`,
  6: `{ // o vidro mostra o portfólio. Perto da TV a imagem vai se alinhando aos pontos da tela
    if(encaixe>.999){saida=vec4(0.);return;} // encostada, quem desenha é a última passada, ponto por ponto
    vec2 w=mix(u,(gl_FragCoord.xy-lugar.xy)/lugar.zw,encaixe),b=abs(w-.5);cru=texture(tela,w).rgb*step(max(b.x,b.y),.5);c=vec3(.018,.020,.019);brilha=lin(cru)*1.35;direto=encaixe;}`,
}, FAMILIAS = [[0, 5, 9, 11, 13, 15], [1], [16, 19], [2], [6, 12, 14], [4], [17], [18], [3, 7, 8, 20]];
const FRAG = tipos => FRAG_ANTES + tipos.filter(t => SUPERFICIES[t]).map(t => `if(t==${t})${SUPERFICIES[t]}`).join('else ') + FRAG_DEPOIS;

const FRAG_ANTES = `in vec2 vU,vL;in vec4 vLuz;in vec3 vN,vP;in float vR;flat in ivec3 vM;flat in vec3 vC,cT;out vec4 saida;
uniform sampler2D mE,mL,mT,tapete,capas,vinis,etiquetas,tela,hora;uniform vec3 teto,cE,cL,olhar,camera,prato,lustre;
uniform float encaixe,grao,lampada,tocando;uniform vec4 lugar;uniform vec2 piscadas[NO],discos[ND];
float sorte(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float onda(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(sorte(i),sorte(i+vec2(1,0)),f.x),mix(sorte(i+vec2(0,1)),sorte(i+vec2(1,1)),f.x),f.y);}
float corta(float d){return clamp(.5-d/max(fwidth(d),1e-6),0.,1.);} // borda de um pixel
vec3 lin(vec3 c){return c*(c*(c*.305306+.682171)+.012523);}
vec4 nitida(sampler2D t,vec2 u){vec2 s=vec2(textureSize(t,0)),p=u*s,i=floor(p-.5)+.5,f=(p-i-.5)/max(fwidth(p),vec2(1e-4))+.5,m=clamp(f,0.,1.);vec2 g=fwidth(p);return g.x>1.||g.y>1.?texture(t,u):textureLod(t,(i+m)/s,0.);} // pontos quadrados, sem serrilha
vec3 madeira(vec2 p,vec3 c,float k){float a=onda(vec2(p.x*2.2,p.y*26.)+k*9.),b=onda(vec2(p.x*7.,p.y*150.)+k*3.),v=onda(vec2(p.x*.8+k,p.y*7.));float anel=abs(fract(a*2.4+v*1.6)-.5)*2.;return c*mix(.72,1.16,smoothstep(.0,1.,anel*.55+b*.45))*mix(vec3(1.),vec3(1.06,.96,.86),v);}
void main(){
  vec3 c=vC,n=normalize(vN),brilha=vec3(0.);if(!gl_FrontFacing)n=-n;int t=vM.x,k=vM.y;vec2 u=vU;float some=1.,direto=0.;vec3 cru=vec3(0.);
  vec3 eE,eL,eT;if(vLuz.a>.5){eE=vLuz.rrr;eL=vLuz.ggg;eT=vLuz.bbb;}else{eE=texture(mE,vL).rgb;eL=texture(mL,vL).rgb;eT=texture(mT,vL).rgb;}
  vec3 E=eE*eE*teto.x*cE+eL*eL*teto.y*cL+eT*eT*teto.z*cT;
`, FRAG_DEPOIS = `
  vec3 o=c*E*(1.+.35*vR)+brilha;o*=some;
  o=o*(1.+o*.10)/(1.+o*.52);o=mix(o*12.92,1.055*pow(max(o,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,o));
  o+=(sorte(gl_FragCoord.xy+grao)-.5)*.016;saida=vec4(mix(o,cru,direto),1.);
}`;

export function criarQuarto(dados, mapas, { anisotropia = 4, camadas = 22 } = {}) {
  const { cab, g } = dados, NP = cab.pecas.length + 1, NO = cab.olhos, ND = cab.pecas.filter(p => /^disco\d/.test(p.nome)).length, cena = new Scene, cam = new PerspectiveCamera(34, 1, .03, 40), id = Object.fromEntries(cab.pecas.map((p, i) => [p.nome, i + 1])); // a peça 0 é o que nunca se mexe
  const mat = [...Array(NP)].map(() => new Matrix4), vazia = new DataTexture(new Uint8Array([20, 20, 20, 255]), 1, 1); vazia.needsUpdate = true;
  const faz = (o, { formato, volta = false, mip = true } = {}) => { const t = o.d ? new DataTexture(o.d, o.w, o.h, formato, UnsignedByteType) : new Texture(o); t.unpackAlignment = 1; t.flipY = false; t.generateMipmaps = mip; t.minFilter = mip ? LinearMipmapLinearFilter : LinearFilter; t.magFilter = LinearFilter; t.anisotropy = mip ? anisotropia : 1; t.wrapS = t.wrapT = ClampToEdgeWrapping; t.needsUpdate = true; return t };
  const V = (...v) => ({ value: v.length == 2 ? new Vector2(...v) : v.length == 3 ? new Vector3(...v) : v.length == 4 ? new Vector4(...v) : v[0] }), luz = i => V(faz(mapas[i], { mip: false })), cu = cab.cupula;
  const u = { esc: V(cab.esc), pecas: V(mat), realce: V(new Float32Array(NP)), mE: luz(0), mL: luz(1), mT: luz(2), tapete: V(faz(tece())), capas: V(vazia), vinis: V(vazia), etiquetas: V(vazia), tela: V(vazia), hora: V(vazia), teto: V(...cab.teto), cE: V(1, 1, 1), cL: V(0, 0, 0), media: V(vazia), forcaTV: V(0), olhar: V(0, 1, 3), camera: V(0, 1, 3), prato: V(...cab.pecas.find(p => p.nome == 'prato').eixo), lustre: V(cu.p[0], cu.bulbo, cu.p[2]),
    encaixe: V(0), grao: V(0), lampada: V(1), tocando: V(0), lugar: V(0, 0, 1, 1), piscadas: V([...Array(NO)].map(() => new Vector2(1, 0))), discos: V([...Array(ND)].map((_, i) => new Vector2(i ? .03 : 9, 0))) };
  const [ex, ey, ew, eh] = cab.etiquetas.estencil, n = v => v.toFixed(6), poe = s => s.replace(/\bNP\b/g, NP).replace(/\bNO\b/g, NO).replace(/\bND\b/g, ND).replace('ESTENCIL', `vec2(${n(ex / 1024)}+u.x/.368*${n(ew / 1024)},${n((ey + eh) / 512)}-u.y/.058*${n(eh / 512)})`);
  const m = new Mesh(g, FAMILIAS.map(f => new ShaderMaterial({ glslVersion: GLSL3, vertexShader: poe(VERT), fragmentShader: poe(FRAG(f)), uniforms: u }))); m.frustumCulled = false; m.matrixAutoUpdate = false; cena.add(m);
  const { p, giro } = cab.gato, gato = criarFrajola(dados.gato, u, { camadas, lugar: new Matrix4().makeRotationY(giro).setPosition(...p) }); cena.add(gato.malha);
  return { cena, cam, u, id, cab, mat, faz, malha: m, gato, DISCOS: ND };
}
