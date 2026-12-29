/*
  O frajola da casa, dormindo no tapete. O pelo são camadas da mesma malha, cada uma um pouco mais para fora, em que só sobram os fios.
  Onde o corpo é branco vem de tools/cena/gato.mjs; a cara é desenhada aqui.
*/
import { BufferAttribute, FrontSide, GLSL3, InstancedBufferGeometry, Matrix4, Mesh, ShaderMaterial } from 'three';

export const MANCHAS = `
float sorte3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float onda3(vec3 p){vec3 i=floor(p),f=fract(p);f*=f*(3.-2.*f);vec2 o=vec2(0.,1.);return mix(mix(mix(sorte3(i),sorte3(i+o.yxx),f.x),mix(sorte3(i+o.xyx),sorte3(i+o.yyx),f.x),f.y),mix(mix(sorte3(i+o.xxy),sorte3(i+o.yxy),f.x),mix(sorte3(i+o.xyy),sorte3(i+o.yyy),f.x),f.y),f.z);}
float ovo(vec3 p,vec3 c,vec3 r){vec3 q=(p-c)/r;return (length(q)-1.)*min(r.x,min(r.y,r.z));}
float faixa(vec2 p,vec2 a,vec2 b,float ra,float rb){vec2 u=b-a,v=p-a;float h=clamp(dot(u,v)/dot(u,u),0.,1.);return length(v-u*h)-mix(ra,rb,h);}
// distância até o branco: negativo é branco. No corpo ela vem pronta em cada vértice; na cara é desenhada, nas medidas do desenho original
vec3 arte(vec3 p){return vec3(-p.z,-p.x,p.y/1.35)/.000634105-vec3(0.,0.,59.);}
float branco(vec3 p,float alvura){
  float d=(.5-alvura)*.030+(onda3(p*vec3(26.,40.,40.))-.5)*.014*step(alvura,.97);vec3 a=arte(p);if(a.y<452.||a.x>75.)return d;
  float m=(length((a.xy-vec2(5.,482.))/vec2(33.,25.))-1.)*25.;                                             // focinho e queixo
  m=min(m,max(faixa(a.xy,vec2(-8.,500.),vec2(22.,541.),9.,2.),abs(a.z-15.)-13.));                         // a faixa que sobe pela testa
  float b=min(ovo(vec3(a.xy,0.),vec3(12.,498.,0.),vec3(12.,7.5,9.)),ovo(a,vec3(-9.,503.,15.),vec3(9.,7.,11.))); // o bigode torto e o nariz
  return min(d,max(m,-b)*.000634);
}`;

const VERT = `in vec3 nor,pente,mexe,luz;uniform mat4 lugar;uniform float camadas,respira,cauda,arrepio,forcaTV;uniform sampler2D media;
flat out vec3 cT;out vec3 vP,vW,vT,vLuz,vI;out float vR;
${MANCHAS}
void main(){
  float h=float(gl_InstanceID)/(camadas-1.),comp=mexe.x*.040*arrepio;vec3 p=position,n=normalize(nor),g=normalize(pente+1e-4);vP=p;
  float mecha=onda3(p*70.)-.5,torce=onda3(p.zxy*95.+7.)-.5;vec3 lado=cross(n,g);g=normalize(g+lado*mecha*1.5*smoothstep(.006,.022,comp)+n*torce*.5);
  vec3 q=p+comp*(n*h*(1.-.42*h)+g*h*h*.95),t=n*(1.-.84*h)+g*1.9*h;
  q+=n*respira*.0045*smoothstep(.03,.10,p.y)*smoothstep(-.26,-.12,p.x)*(1.-smoothstep(.0,.16,p.x));
  float a=mexe.z*mexe.z*cauda;q.yz+=vec2(.8,.5)*a*.05;
  vec4 m=lugar*vec4(q,1.);vW=m.xyz;vT=mat3(lugar)*normalize(t);vLuz=luz;vI=vec3(h,comp,mexe.y);vR=mexe.y;vec3 md=textureLod(media,vec2(.5),16.).rgb;cT=md*(md*(md*.305306+.682171)+.012523)*forcaTV;gl_Position=projectionMatrix*viewMatrix*m;}`;

const FRAG = `in vec3 vP,vW,vT,vLuz,vI;in float vR;flat in vec3 cT;out vec4 saida;uniform vec3 teto,cE,cL,camera,lustre;uniform float fio,lampada,grao,realce;
${MANCHAS}
float sorte(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
  float h=vI.x,comp=vI.y;vec3 g=vP*fio,i=floor(g);float r=sorte3(i+3.),r2=sorte3(i.zxy+11.),L=mix(.50,1.,r);
  float cobre=1.;if(h>0.){float k=1.-h/L;if(k<=0.)discard;vec3 w=fwidth(g);cobre=clamp((.30+.62*k-length(fract(g)-.5))/max(.08,.8*max(w.x,max(w.y,w.z)))+.5,0.,1.);
    float R=.30+.62*k,longe=smoothstep(.45,1.3,max(w.x,max(w.y,w.z)));cobre=mix(cobre,min(1.,3.1416*R*R),longe);if(cobre<.04)discard;}  // de longe o fio é menor que um pixel: vale a densidade média
  float d=branco(vP+(vec3(r,r2,.5)-.5)*(.0030+.010*smoothstep(.006,.024,comp)),vR),b=smoothstep(.0011,-.0011,d);
  float largo=onda3(vP*22.),castanho=smoothstep(.10,.02,vP.y)*.45+.55*largo;vec3 a=arte(vP);
  vec3 preto=mix(vec3(.0050,.0045,.0048),mix(vec3(.0125,.0105,.0110),vec3(.040,.024,.018),castanho*castanho),h*h),claro=mix(vec3(.50,.46,.42),vec3(.86,.83,.79),smoothstep(.0,.8,h+.25));
  vec3 c=mix(preto,claro,b);
  if(a.y>452.&&a.x<75.){float olho=abs(length((a.xy-vec2(40.,515.))*vec2(1.,1.25))-14.);c=mix(c,vec3(.075,.060,.055),smoothstep(2.2,.6,olho)*step(a.y,508.)*.8);   // olho fechado
    c=mix(c,vec3(.10,.04,.04),smoothstep(2.4,.8,abs(a.y-481.-sin(a.x*.16)*2.))*step(-6.,a.x)*step(a.x,17.)*.8);}                                                       // boca
  c*=.72+.56*r2;
  vec3 e=vLuz*vLuz*teto;float funda=mix(1.,mix(.22,1.12,pow(h,.75)),smoothstep(.002,.012,comp));vec3 E=(e.x*cE+e.y*cL+e.z*cT)*funda;
  vec3 V=normalize(camera-vW),T=normalize(vT);vec3 brilho=vec3(0.);
  {vec3 H=normalize(normalize(vec3(-1.1,3.3,2.7)-vW)+V);float t=dot(T,H);brilho+=cE*e.x*pow(max(0.,1.-t*t),14.);}
  {vec3 H=normalize(normalize(lustre-vW)+V);float t=dot(T,H);brilho+=cL*e.y*pow(max(0.,1.-t*t),14.);}
  vec3 o=c*E+brilho*mix(vec3(.026,.021,.020),vec3(.05),b)*h*(.5+r);o*=1.+.25*realce;
  o=o*(1.+o*.10)/(1.+o*.52);o=mix(o*12.92,1.055*pow(max(o,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,o));o+=(sorte(gl_FragCoord.xy+grao)-.5)*.016;saida=vec4(o,cobre);
}`;

/* partes: { pos, nor, pente, mexe, luz, idx } só do gato; u: as luzes do quarto */
export function criarFrajola(partes, u, { camadas = 22, lugar = new Matrix4 } = {}) {
  const g = new InstancedBufferGeometry; g.instanceCount = camadas; g.setAttribute('position', new BufferAttribute(partes.pos, 3)); for (const [k, norm] of [['nor', false], ['pente', false], ['mexe', true], ['luz', true]]) g.setAttribute(k, new BufferAttribute(partes[k], 3, norm)); g.setIndex(new BufferAttribute(partes.idx, 1));
  const meus = { lugar: { value: lugar }, camadas: { value: camadas }, respira: { value: 0 }, cauda: { value: 0 }, arrepio: { value: 1 }, fio: { value: 620 }, realce: { value: 0 } };
  const m = new Mesh(g, new ShaderMaterial({ glslVersion: GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...Object.fromEntries(['teto', 'cE', 'cL', 'media', 'forcaTV', 'camera', 'lustre', 'lampada', 'grao'].map(k => [k, u[k]])), ...meus }, side: FrontSide, alphaToCoverage: true })); m.frustumCulled = false; m.matrixAutoUpdate = false;
  return { malha: m, u: meus };
}
