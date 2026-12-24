// Agua: se ve el fondo a través de la superficie, y el cielo reflejado según el ángulo.
import * as THREE from 'three';
import { nieve } from './piezas3d.js';
import { S } from './superficies.js';

const VERT = 'varying vec2 vUv; varying vec3 vW; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }';
const COMUN = `varying vec2 vUv; varying vec3 vW; uniform float t,luz,uNieve,hondo; uniform vec3 arriba,abajo,sol; uniform sampler2D ondas,fondo;
  vec3 onda(vec2 a, vec2 b, float f){ vec2 n=texture2D(ondas,a).xy+texture2D(ondas,b).xy-1.; return normalize(vec3(n.x*f,1.,n.y*f)); }
  vec3 reflejo(vec3 c, vec3 N, vec3 V, float brillo){
    float F=.02+.98*pow(1.-max(dot(N,V),0.),5.); vec3 r=reflect(-V,N); vec3 s=mix(abajo,arriba,pow(clamp(r.y*1.7,0.,1.),.6));
    return mix(c,s,clamp(F,0.,.85))+vec3(1.,.93,.8)*pow(max(dot(r,normalize(sol)),0.),420.)*brillo*luz; }`;
const base = (sol, extra, fragmentShader, op) => new THREE.ShaderMaterial({
  uniforms: { t: { value: 0 }, luz: { value: 1 }, uNieve: nieve, sol: { value: sol }, arriba: { value: new THREE.Color() }, abajo: { value: new THREE.Color() }, ondas: { value: S.ondas().normalMap }, ...extra },
  vertexShader: VERT, fragmentShader: COMUN + fragmentShader.replace('FIN', '\n#include <colorspace_fragment>\n'), ...op,
});

export const aguaPileta = (sol, hondo) => base(sol, { hondo: { value: hondo } }, `
  float red(vec2 p){ vec2 q=p; float n=0.; for(int i=0;i<4;i++){ q+=vec2(sin(q.y*1.7+t*.8),cos(q.x*1.5-t*.7))*.55; n+=abs(sin(q.x*1.1+q.y)); } return pow(clamp(1.-n/4.,0.,1.),3.); }
  void main(){
    vec3 V=normalize(cameraPosition-vW), N=onda(vW.xz*.22+t*.013,vW.zx*.35-t*.017,.42);
    vec2 f=vW.xz-V.xz/max(V.y,.3)*hondo*.75+N.xz*hondo*.8; vec2 g=f/.3, q=abs(fract(g)-.5); float an=max(fwidth(g.x),fwidth(g.y));
    float junta=smoothstep(.46-an,.49,max(q.x,q.y))*(1.-smoothstep(.25,.8,an)); vec2 id=floor(g); float tono=fract(sin(dot(id,vec2(12.9,78.2)))*43758.5);
    vec3 piso=mix(vec3(.30,.66,.76),vec3(.38,.74,.82),tono*(1.-smoothstep(.2,.7,an))); piso=mix(piso,vec3(.62,.82,.86),junta*.6);
    piso*=.72+red(f*1.5)*2.1; vec3 c=piso*exp(-vec3(1.15,.27,.13)*hondo*(.55+.75/max(V.y,.35)));
    c*=mix(.72,1.,smoothstep(0.,.06,min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y))));
    c=mix(c,vec3(.55,.66,.72),uNieve*.72); gl_FragColor=vec4(reflejo(c*mix(.12,1.,luz)+vec3(0.,.16,.2)*(1.-luz),N,V,3.),1.); FIN
  }`);

export const aguaArroyo = (sol) => base(sol, { hondo: { value: .5 }, fondo: { value: S.grava().map } }, `
  void main(){
    vec3 V=normalize(cameraPosition-vW); float x=(vUv.x-.5)*4.4, s=vUv.y*86.; vec2 p=vec2(x,s);
    vec3 N=onda(p*vec2(.42,.16)+vec2(0.,-t*.30),p.yx*vec2(.11,.5)+vec2(-t*.42,.2),1.15);
    vec2 f=vW.xz-V.xz/max(V.y,.35)*.3+N.xz*.16; float prof=1.-smoothstep(.15,1.55,abs(x));
    vec3 c=texture2D(fondo,f*.55).rgb*mix(vec3(.62,.62,.52),vec3(.20,.34,.32),prof);
    float r1=texture2D(ondas,p*vec2(.36,.075)+vec2(0.,-t*.15)).x, r2=texture2D(ondas,p*vec2(.8,.17)+vec2(.4,-t*.27)).y;
    float tramo=texture2D(ondas,vec2(.3,s*.045)).x; float espuma=smoothstep(.63,.84,r1*.55+r2*.45+(tramo-.5)*.35);
    c=mix(c*mix(.15,1.,luz),vec3(.86,.92,.94)*mix(.2,1.,luz),espuma*.72); c=mix(c,vec3(.6,.7,.76)*luz,uNieve*.25);
    gl_FragColor=vec4(reflejo(c,N,V,1.6),1.-smoothstep(1.3,1.95,abs(x)+(r1-.5)*.5)); FIN
  }`, { transparent: true, depthWrite: false, side: THREE.DoubleSide });

export const aguaCascada = () => base(new THREE.Vector3(1, 1, 1), {}, `
  void main(){
    float a=texture2D(ondas,vec2(vUv.x*.9,vUv.y*.16+t*.34)).x, b=texture2D(ondas,vec2(vUv.x*2.1+.3,vUv.y*.3+t*.5)).y, h=a*.6+b*.4;
    float lados=smoothstep(0.,.22,vUv.x+(b-.5)*.2)*smoothstep(1.,.78,vUv.x+(a-.5)*.2);
    vec3 c=mix(vec3(.52,.70,.76),vec3(.97,.99,1.),smoothstep(.38,.66,h)); gl_FragColor=vec4(c*mix(.2,1.,luz),lados*mix(.55,.95,smoothstep(.35,.6,h))); FIN
  }`, { transparent: true, depthWrite: false, side: THREE.DoubleSide });
