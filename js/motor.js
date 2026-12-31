// Motor: cielo, luz, cámara para caminar, briznas de pasto y sonido.
import * as T from "three";
import * as X from "./texturas.js";
import{EffectComposer}from"./post/EffectComposer.js";import{RenderPass}from"./post/RenderPass.js";import{GTAOPass}from"./post/GTAOPass.js";import{UnrealBloomPass}from"./post/UnrealBloomPass.js";import{OutputPass}from"./post/OutputPass.js";
// La calidad se elige sola: pantalla, memoria y tipo de equipo. Después se ajusta según cómo venga andando.
export const nivel=()=>{const q=new URLSearchParams(location.search).get("calidad");if(q)return+q;if(!chico())return(navigator.deviceMemory||8)>=6&&(navigator.hardwareConcurrency||8)>=6?2:1;return(navigator.deviceMemory||6)>=6?1:0};
export const chico=()=>matchMedia("(pointer:coarse)").matches||innerWidth<760;
const HORAS={
 dia:{sol:[-.62,.86,.5],col:"#fff3dc",int:3.5,hemi:["#bcd8f7","#7b7d6c",.62],alto:"#2e74c4",bajo:"#c6dff0",brillo:1.75,exp:.86,env:1.35},
 tarde:{sol:[-.86,.3,.4],col:"#ffc48a",int:3.6,hemi:["#c3c6dc","#8d7c62",.85],alto:"#4672b4",bajo:"#ffc18a",brillo:1.5,exp:1,env:1.5},
 noche:{sol:[.3,.8,-.5],col:"#a9c2ff",int:.22,hemi:["#53658f","#2c3526",.55],alto:"#050a18",bajo:"#1a2540",brillo:.55,exp:1.02,env:1.6}};
export const RUIDO=`float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;
// dibujo reglamentario de la cancha, resuelto por matemática: la cal se ve nítida a cualquier distancia
export const CAMPO=`${RUIDO}
float lin(float d,float w){float a=max(fwidth(d),.0008);return 1.-smoothstep(w-a,w+a,abs(d));}
float caja(vec2 p,vec2 c,vec2 h){vec2 q=abs(p-c)-h;return length(max(q,0.))+min(max(q.x,q.y),0.);}
float cal(vec2 p,vec2 H){float s=0.;vec2 a=abs(p);
 s=max(s,lin(caja(p,vec2(0),H),.06));if(a.y<H.y)s=max(s,lin(p.x,.06));
 s=max(s,lin(length(p)-9.15,.06));s=max(s,1.-smoothstep(.12,.15,length(p)));
 vec2 q=vec2(a.x,p.y);
 if(a.x<H.x){s=max(s,lin(caja(q,vec2(H.x,0),vec2(16.5,20.16)),.06));s=max(s,lin(caja(q,vec2(H.x,0),vec2(5.5,9.16)),.06));
 s=max(s,1.-smoothstep(.12,.15,length(q-vec2(H.x-11.,0))));if(a.x<H.x-16.5)s=max(s,lin(length(q-vec2(H.x-11.,0))-9.15,.06));
 if(a.y<H.y)s=max(s,lin(length(a-H)-1.,.06));}
 return s;}
vec3 pasto(vec2 p,vec2 H,float tipo){float f=tipo<.5?step(.5,fract(p.x/(H.x*2.)*10.)):tipo<1.5?abs(step(.5,fract(p.x/10.5))-step(.5,fract((p.y+H.y)/11.33))):step(.5,fract(p.x/(H.x*2.)*7.));
 vec3 c=mix(vec3(.056,.118,.022),vec3(.078,.152,.03),f);float n=fbm(p*.16),m=fbm(p*1.7+3.);c*=.78+.34*n+.24*m;
 float gas=smoothstep(.62,.8,fbm(p*.5+11.))*(1.-smoothstep(2.,12.,length(vec2(abs(p.x)-H.x+3.,p.y*.6)))+.08);return mix(c,vec3(.2,.19,.085),gas*.55);}
`;
export class Motor{
 constructor(cv,op={}){this.cv=cv;this.op=op;this.cielos={};this.movil=chico();
  const r=this.r=new T.WebGLRenderer({canvas:cv,antialias:nivel()<2,powerPreference:"high-performance",preserveDrawingBuffer:!!op.grabar});
  r.toneMapping=T.ACESFilmicToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.autoUpdate=false;
  this.nivel=nivel();{const c=Math.min(innerWidth,innerHeight);this.dpr=op.dpr||(this.movil?Math.min(devicePixelRatio,(this.nivel?1080:720)/c):Math.min(devicePixelRatio,1.5))}
  this.esc=new T.Scene();this.cam=new T.PerspectiveCamera(68,1,.05,2500);this.cam.rotation.order="YXZ";
  this.sol=new T.DirectionalLight();this.sol.castShadow=true;this.sol.shadow.mapSize.setScalar([1536,2048,4096][this.nivel]);this.sol.shadow.bias=-.0004;this.sol.shadow.normalBias=.12;
  this.hemi=new T.HemisphereLight();this.esc.add(this.sol,this.sol.target,this.hemi);
  this.uCielo={alto:{value:new T.Color()},bajo:{value:new T.Color()},sol:{value:new T.Vector3()},solc:{value:new T.Color()},foto:{value:null},giro:{value:0},brillo:{value:1},rango:{value:2.2},noche:{value:0},t:{value:0}};
  const cm=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:this.uCielo,vertexShader:`varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(modelViewMatrix)*position,1.);gl_Position=p.xyww;}`,
   fragmentShader:`uniform vec3 alto,bajo,sol,solc;uniform float noche,t,giro,brillo,rango;uniform sampler2D foto;varying vec3 d;
   void main(){vec3 n=normalize(d);float a=atan(n.z,n.x)+giro,v=asin(clamp(n.y,-1.,1.))/3.14159265+.5;vec3 c=pow(texture2D(foto,vec2(a/6.2831853+.5,max((v-.48)/.52,.045))).rgb,vec3(2.2))*rango*brillo;c=mix(c,c*vec3(.75,.9,1.35)*.75,noche);gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`});
  this.cielo=new T.Mesh(new T.SphereGeometry(1,32,20),cm);this.cielo.frustumCulled=false;this.cielo.renderOrder=-9;this.esc.add(this.cielo);
  this.pm=new T.PMREMGenerator(r);this.focos=[];this.yaw=0;this.pit=0;this.pos=new T.Vector3(0,1.7,0);this.ojo=1.7;this.tec={};this.joy=[0,0];this.uT={value:0};this.uSalta={value:1};this.uGolpe={value:0};this.t=0;this.vel=0;this.paso=0;this.adentro=0;
  const an=this.anillo=new T.Mesh(new T.RingGeometry(.34,.46,40).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:"#fff",transparent:true,opacity:.85,depthTest:false}));an.renderOrder=9;an.visible=false;this.esc.add(an);
  this.controles();this.medir();addEventListener("resize",()=>this.medir());
 }
 medir(){const w=this.op.ancho||innerWidth,h=this.op.alto||innerHeight;this.r.setPixelRatio(this.dpr);this.r.setSize(w,h,false);if(this.co){this.co.setPixelRatio(this.dpr);this.co.setSize(w,h)}this.cam.aspect=w/h;this.cam.fov=this.fov??(w<h?78:66);this.cam.updateProjectionMatrix()}
 hora(k){this.h=k;const H=HORAS[k],u=this.uCielo,s=new T.Vector3(...(this.lugar.sol?.[k]||H.sol)).normalize();u.alto.value.set(H.alto);u.bajo.value.set(H.bajo);u.sol.value.copy(s);u.solc.value.set(H.col);u.noche.value=k==="noche"?1:0;
  const R=this.lugar.radio||150,S=this.sol;S.color.set(H.col);S.intensity=H.int;S.position.copy(s).multiplyScalar(R*2.4);const c=S.shadow.camera;c.left=c.bottom=-R;c.right=c.top=R;c.near=R*.6;c.far=R*4.4;c.updateProjectionMatrix();
  this.hemi.color.set(H.hemi[0]);this.hemi.groundColor.set(H.hemi[1]);this.H=H;this.r.toneMappingExposure=H.exp;this.esc.fog=new T.Fog({dia:"#a9bccb",tarde:"#b79a86",noche:"#0a0e16"}[k],260,k==="noche"?900:1350);
  this.post=this.nivel===2;if(this.nivel===2&&!this.co)this.armarPost();if(this.bl){this.bl.strength=k==="noche"?.32:.1;this.bl.threshold=k==="noche"?1:1.25}
  const[ft,lz]=this.cielos[k];u.foto.value=ft;u.rango.value=k==="noche"?.8:2.2;u.brillo.value=H.brillo;const az={dia:.5952,tarde:.5999,noche:.5991}[k];u.giro.value=(az-.5)*Math.PI*2-Math.atan2(s.z,s.x);
  const e=new T.Scene(),me=new T.Mesh(new T.SphereGeometry(5,32,20),new T.ShaderMaterial({side:T.BackSide,uniforms:{luz:{value:lz},giro:u.giro,piso:{value:new T.Color(H.hemi[1]).multiplyScalar(k==="noche"?.03:.32)}},vertexShader:"varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:"uniform sampler2D luz;uniform float giro;uniform vec3 piso;varying vec3 d;void main(){vec3 n=normalize(d);vec3 c=texture2D(luz,vec2(fract((atan(n.z,n.x)+giro)/6.2831853+.5),.5-asin(n.y)/3.14159265)).rgb;gl_FragColor=vec4(mix(piso,c,smoothstep(-.04,.02,n.y)),1.);}"}));e.add(me);const tm=this.r.toneMapping;this.r.toneMapping=T.NoToneMapping;this.env?.dispose();this.env=this.pm.fromScene(e,0,.1,20);this.r.toneMapping=tm;this.esc.environment=this.env.texture;
  for(const f of this.focos)f.visible=k==="noche"||(f.userData.siempre??false);this.lugar.alCambiarHora?.(k);this.luz();this.r.shadowMap.needsUpdate=true}
 armarPost(){const w=this.op.ancho||innerWidth,h=this.op.alto||innerHeight,rt=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,samples:4}),c=this.co=new EffectComposer(this.r,rt);c.setPixelRatio(this.dpr);c.setSize(w,h);c.addPass(new RenderPass(this.esc,this.cam));
  const g=this.ao=new GTAOPass(this.esc,this.cam,w,h);g.updateGtaoMaterial({radius:1.5,distanceExponent:1.4,thickness:1.2,scale:1.15,samples:12,distanceFallOff:1,screenSpaceRadius:false});g.blendIntensity=.9;const ov=g.overrideVisibility.bind(g),re=g.restoreVisibility.bind(g);let oc=[];g.overrideVisibility=()=>{ov();oc=[];this.esc.traverseVisible(o=>{if(o===this.oB||o===this.cielo||o===this.anillo||o.isSprite||o.isReflector||o.userData.sinAO||(o.material&&!Array.isArray(o.material)&&o.material.transparent))oc.push(o)});oc.forEach(o=>o.visible=false)};g.restoreVisibility=()=>{re();oc.forEach(o=>o.visible=true)};c.addPass(g);
  this.bl=new UnrealBloomPass(new T.Vector2(w/2,h/2),.1,.5,1.2);c.addPass(this.bl);c.addPass(new OutputPass())}
 async bajarCielo(k){this.cielos[k]??=await X.cieloImg(k,this.nivel)}
 luz(){const a=1-this.adentro,h=this.lugar.hemi||{};this.hemi.color.set(this.h==='noche'?this.H.hemi[0]:h.alto||this.H.hemi[0]).lerp(new T.Color('#ffe3bd'),this.adentro);this.hemi.groundColor.set(this.h==='noche'?this.H.hemi[1]:h.bajo||this.H.hemi[1]).lerp(new T.Color('#b59a78'),this.adentro);this.hemi.intensity=(this.lugar.dentro??1.1)*(1-a)+this.H.hemi[2]*a;this.esc.environmentIntensity=this.H.env*(.22+.78*a)}
 poner(l){this.lugar=l;this.esc.add(l.grupo);l.focos?.forEach(f=>{this.focos.push(f);this.esc.add(f);f.target&&this.esc.add(f.target)});if(l.cancha)this.briznas(l.cancha)}
 // ---- pasto: miles de briznas que acompañan al que camina
 briznas({H,tipo,borde}){const N=this.op.grabar?170000:[16000,34000,170000][this.nivel],L=this.movil?7:11,g=new T.InstancedBufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute([-.5,0,0,.5,0,0,-.32,.55,0,.32,.55,0,0,1,0],3));g.setIndex([0,1,2,2,1,3,2,3,4]);const r=X.azar(77),a=new Float32Array(N*4);for(let i=0;i<N;i++){a[i*4]=r()*L;a[i*4+1]=r()*L;a[i*4+2]=r()*6.283;a[i*4+3]=r()}g.setAttribute("a",new T.InstancedBufferAttribute(a,4));g.instanceCount=N;
  const u=this.uB={L:{value:L},c:{value:new T.Vector3()},t:this.uT,H:{value:new T.Vector2(...H)},B:{value:new T.Vector2(...borde)},luz:{value:new T.Color()},amb:{value:new T.Color()},sol:{value:new T.Vector3()}};
  const m=this.mB=new T.ShaderMaterial({side:T.DoubleSide,uniforms:u,defines:{TIPO:tipo.toFixed(1)},vertexShader:`attribute vec4 a;uniform vec3 c;uniform vec2 B;uniform float t,L;varying vec2 w;varying float y,k,br;
   void main(){vec2 q=mod(a.xy-c.xz,L)-L*.5;float d=length(q)/(L*.5);w=q+c.xz;k=a.w;float f=(1.-smoothstep(.55,1.,d))*step(abs(w.x),B.x)*step(abs(w.y),B.y);float h=(.022+.02*a.w)*f;y=position.y;
   float an=(L<4.?.0062:.004+.0035*d)*f;vec2 dir=vec2(cos(a.z),sin(a.z));vec2 v=vec2(sin(a.z*3.),cos(a.z*5.))*.018*a.w+vec2(sin(t*1.6+w.x*1.3+w.y)*.005);
   vec3 p=vec3(w.x,0.,w.y)+vec3(dir.x*position.x*an,position.y*h,dir.y*position.x*an);p.xz+=v*position.y*position.y;br=max(0.,sin(a.z*2.));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
   fragmentShader:`uniform vec2 H;uniform vec3 luz,amb;varying vec2 w;varying float y,k,br;${CAMPO}
   void main(){vec3 c=pasto(w,H,TIPO);c*=mix(vec3(.9),vec3(1.35,1.2,.9),k);float l=cal(w,H);c=mix(c,vec3(.78),l*.92);gl_FragColor=vec4(c*(amb+luz*(.65+.5*br))*mix(.5,1.3,y),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`});
  const o=this.oB=new T.Mesh(g,m);o.frustumCulled=false;this.esc.add(o)}
 // ---- movimiento
 controles(){const c=this.cv;let d=null,mov=0;
  addEventListener("keydown",e=>{if(e.target.closest?.("input,button,a,dialog")&&/^(Enter| )/.test(e.key))return;const k=e.key.toLowerCase();this.tec[k]=1;if(k.startsWith("arrow"))e.preventDefault();if(k.length===1||k.startsWith("arrow"))this.alMover?.()});addEventListener("keyup",e=>this.tec[e.key.toLowerCase()]=0);addEventListener("blur",()=>this.tec={});
  c.addEventListener("pointerdown",e=>{if(d)return;d=[e.pointerId,e.clientX,e.clientY];mov=0;try{c.setPointerCapture(e.pointerId)}catch{}this.anillo.visible=false;c.classList.add("agarra")});
  c.addEventListener("pointermove",e=>{if(!d){if(e.pointerType==="mouse")this.apunta=[e.clientX,e.clientY];return}if(d[0]!==e.pointerId)return;const x=e.clientX-d[1],y=e.clientY-d[2];mov+=Math.abs(x)+Math.abs(y);d[1]=e.clientX;d[2]=e.clientY;const k=this.cam.fov/innerHeight*Math.PI/180*(e.pointerType==="mouse"?1.25:1.5);this.yaw+=x*k;this.pit=Math.max(-1.5,Math.min(1.5,this.pit+y*k));if(mov>8)this.alMover?.()});
  const fin=e=>{if(!d||d[0]!==e.pointerId)return;d=null;c.classList.remove("agarra");if(e.type==="pointerup"&&mov<7){const p=this.rayo(e.clientX,e.clientY);if(p){this.alMover?.();this.viajar({p:[p.x,p.y+this.ojo,p.z]},Math.min(1.8,.35+p.distanceTo(this.pos)*.05))}}};c.addEventListener("pointerup",fin);c.addEventListener("pointercancel",fin);c.addEventListener("pointerleave",()=>{this.apunta=null;this.anillo.visible=false});
  c.addEventListener("wheel",e=>{e.preventDefault();this.fov=Math.max(28,Math.min(80,(this.fov??this.cam.fov)+e.deltaY*.03));this.medirFov()},{passive:false})}
 medirFov(){this.cam.fov=this.fov;this.cam.updateProjectionMatrix()}
 rayo(x,y){const v=new T.Vector3(x/innerWidth*2-1,1-y/innerHeight*2,.5).unproject(this.cam).sub(this.cam.position).normalize(),p=this.cam.position.clone();let paso=.12,tot=0;while(tot<(this.vuela?400:85)){p.addScaledVector(v,paso);tot+=paso;paso=Math.min(.5,.12+tot*.012);const s=this.lugar.suelo(p.x,p.z,p.y+paso+.25);if(s!=null&&p.y<=s+.02&&s-p.y<1.2)return new T.Vector3(p.x,s,p.z);if(p.y<-12)return null}return null}
 viajar({p,mira,yaw,pit,vuela=false,ojo=1.7},seg=2){this.ojo=ojo;this.vuela=vuela;const P=new T.Vector3(...p);let y1=yaw??this.yaw,p1=pit??(mira?0:this.pit);if(mira){const d=new T.Vector3(...mira).sub(P);y1=Math.atan2(-d.x,-d.z);p1=Math.atan2(d.y,Math.hypot(d.x,d.z))}let dy=(y1-this.yaw)%(2*Math.PI);if(dy>Math.PI)dy-=2*Math.PI;if(dy<-Math.PI)dy+=2*Math.PI;
  if(seg<=0||matchMedia("(prefers-reduced-motion:reduce)").matches&&!this.op.grabar){this.pos.copy(P);this.yaw+=dy;this.pit=p1;this.viaje=null;return}
  const a=this.pos.clone(),l=a.distanceTo(P);this.viaje={a,b:P,y0:this.yaw,dy,p0:this.pit,dp:p1-this.pit,arco:l>60?Math.min(26,l*.14):0,t:0,d:seg}}
 mover(dt){const V=this.viaje;if(V){V.t+=dt/V.d;const u=Math.min(1,V.t),e=u*u*u*(u*(u*6-15)+10);this.pos.lerpVectors(V.a,V.b,e);this.pos.y+=Math.sin(e*Math.PI)*V.arco;this.yaw=V.y0+V.dy*e;this.pit=V.p0+V.dp*e;if(u>=1)this.viaje=null;return}
  const k=this.tec,ad=(k.w||k.arrowup?1:0)-(k.s||k.arrowdown?1:0)-this.joy[1],la=(k.d?1:0)-(k.a?1:0)+this.joy[0];if(k.arrowleft)this.yaw+=dt*1.7;if(k.arrowright)this.yaw-=dt*1.7;const m=Math.hypot(ad,la);this.vel+=((m>.08?1:0)-this.vel)*Math.min(1,dt*9);
  if(m>.08){const v=(this.vuela?26:k.shift?7.5:3.6)*this.vel*dt/Math.max(1,m),s=Math.sin(this.yaw),c=Math.cos(this.yaw),dx=(-s*ad+c*la)*v,dz=(-c*ad-s*la)*v;if(this.vuela){this.pos.x+=dx;this.pos.z+=dz;const R=(this.lugar.radio||150)*1.5,l=Math.hypot(this.pos.x,this.pos.z);if(l>R){this.pos.x*=R/l;this.pos.z*=R/l}}else{const y=this.pos.y-this.ojo;for(const[a,b]of[[dx,0],[0,dz]]){const n=this.lugar.suelo(this.pos.x+a,this.pos.z+b,y+.95);if(n!=null&&y-n<1.6){this.pos.x+=a;this.pos.z+=b}}this.paso+=Math.hypot(dx,dz);if(this.paso>(k.shift?1.5:.85)){this.paso=0;this.alPisar?.()}}}
  if(!this.vuela){const s=this.lugar.suelo(this.pos.x,this.pos.z,this.pos.y-this.ojo+.95);if(s!=null)this.pos.y+=(s+this.ojo-this.pos.y)*Math.min(1,dt*10)}}
 cuadro(dt){this.t+=dt;this.uT.value=this.t;this.uGolpe.value+=dt*1.8;this.uCielo.t.value=this.t;this.mover(dt);const c=this.cam;c.position.copy(this.pos);if(this.vel>.1&&!this.vuela&&!this.viaje&&!this.op.grabar)c.position.y+=Math.sin(this.paso*7)*.018*this.vel;c.rotation.set(this.pit,this.yaw,0);
  const ad=this.lugar.adentro?.(this.pos)??0;if(Math.abs(ad-this.adentro)>.002){this.adentro+=(ad-this.adentro)*Math.min(1,dt*2.5);this.luz()}
  if(this.apunta&&!this.viaje){c.updateMatrixWorld();const p=this.rayo(...this.apunta);this.anillo.visible=!!p&&p.distanceTo(this.pos)>2;if(p){this.anillo.position.copy(p).y+=.03;this.anillo.scale.setScalar(Math.max(1,p.distanceTo(this.pos)*.07))}}else this.anillo.visible=false;
  if(this.oB){const v=Math.abs(this.pos.y)<7;this.oB.visible=v;if(v){const u=this.uB,f=new T.Vector3();c.getWorldDirection(f);f.y=0;f.normalize();const L=this.ojo<.6?(this.movil?1.5:2.6):this.movil?7:11;u.L.value=L;u.c.value.copy(this.pos).addScaledVector(f,L*.36);const n=this.h==="noche";u.luz.value.copy(this.sol.color).multiplyScalar(n?1.7:this.sol.intensity*.3*(this.lugar.solEn?.(this.pos,this.sol.position)??1));u.amb.value.copy(this.hemi.color).multiplyScalar(n?.9:this.hemi.intensity*.36)}}
  this.lugar.animar?.(this.t,dt,this);if(this.co&&this.post)this.co.render(dt);else this.r.render(this.esc,c)}
 arrancar(){let a=0,s=0,n=0;const f=t=>{requestAnimationFrame(f);if(document.hidden)return;const dt=Math.min(.06,(t-a)/1000||.016);a=t;this.cuadro(dt);s+=dt;if(++n===50){const m=s/n;if(m>.027&&this.post){if(this.ao.enabled)this.ao.enabled=false;else this.post=false}else if(m>.031&&this.dpr>.7){this.dpr=Math.max(.7,this.dpr*.84);this.medir()}s=n=0}};requestAnimationFrame(f)}
}
// ---- sonido, también hecho por código
export class Sonido{constructor(tipo,cancha){this.tipo=tipo;this.cancha=cancha;this.on=false}
 // grabaciones reales de tribuna: se bajan recién al prender el sonido
 async traer(){if(!this.cancha||this.pide)return;this.pide=1;try{const c=this.c,b=await c.decodeAudioData(await(await fetch(this.cancha.url)).arrayBuffer()),s=c.createBufferSource(),lp=this.lp=c.createBiquadFilter(),pa=this.pa=c.createStereoPanner?.(),g=this.gc=c.createGain();s.buffer=b;s.loop=true;s.loopStart=.5;s.loopEnd=.5+this.cancha.largo;lp.type="lowpass";lp.frequency.value=this.fq||16000;g.gain.value=0;s.connect(lp);if(pa){lp.connect(pa);pa.connect(g)}else lp.connect(g);g.connect(this.m);this.t0=c.currentTime+.05;s.start(this.t0,.5);this.nivel()}catch(e){console.error(e);this.pide=0}}
 // apagado en el túnel, abierto al salir, y del lado de la popular
 ubicar(p,yaw,ad,vuela,pop){if(!this.gc||!this.on)return;const c=this.c,t=c.currentTime;if(t-(this.tu||0)<.08)return;this.tu=t;const dx=pop[0]-p.x,dz=pop[1]-p.z,d=Math.hypot(dx,dz)||1;this.fq=vuela?2600:16000*Math.pow(.035,Math.min(1,ad/.75));this.cer=vuela?.5:(1.2-.45*Math.min(1,d/200))*(1-.35*ad);this.mf.frequency.setTargetAtTime(this.fq,t,.15);this.pa?.pan.setTargetAtTime((Math.cos(yaw)*dx-Math.sin(yaw)*dz)/d*.45*Math.min(1,d/25),t,.12);this.gc.gain.setTargetAtTime(this.v>.5?1.3*this.cer:0,t,.25)}
 async alternar(){if(!this.c){const c=this.c=new(window.AudioContext||webkitAudioContext)(),n=c.sampleRate*6,b=c.createBuffer(2,n,c.sampleRate);for(let k=0;k<2;k++){const d=b.getChannelData(k);let z=0;for(let i=0;i<n;i++){z+=(Math.random()*2-1-z)*.18;d[i]=z}for(let i=0;i<4000;i++){const u=i/4000;d[i]=d[i]*u+d[n-4000+i]*(1-u)}}
  this.b=b;this.m=c.createGain();this.m.gain.value=0;this.mf=c.createBiquadFilter();this.mf.type="lowpass";this.mf.frequency.value=20000;this.m.connect(this.mf).connect(c.destination);const g=this.tipo==="templo"?[[220,.5,.22]]:[[420,.8,.75],[900,1.4,.42],[1900,2,.12]];for(const[f,q,v]of g){const s=c.createBufferSource();s.buffer=b;s.loop=true;s.playbackRate.value=.8+Math.random()*.4;const i=c.createBiquadFilter();i.type="bandpass";i.frequency.value=f;i.Q.value=q;const a=c.createGain();a.gain.value=v;const l=c.createOscillator(),lg=c.createGain();l.frequency.value=.05+Math.random()*.12;lg.gain.value=v*.4;l.connect(lg).connect(a.gain);l.start();s.connect(i).connect(a).connect(this.m);s.start()}}
  this.on=!this.on;const on=this.on;await this.c.resume();this.nivel();if(on)await this.traer();return this.on}
 nivel(v=this.v??1){this.v=v;if(!this.c)return;const t=this.c.currentTime;const lleno=this.gc&&v>.5;this.m.gain.setTargetAtTime(this.on?(lleno?.5:v*.55)*(this.bajo?.3:1):0,t,.3);this.gc?.gain.setTargetAtTime(v>.5?1.3*(this.cer??1):0,t,.4)}
 pisar(eco){if(!this.on)return;const c=this.c,s=c.createBufferSource();s.buffer=this.b;const f=c.createBiquadFilter();f.type="lowpass";f.frequency.value=eco?900:480;const g=c.createGain(),t=c.currentTime;g.gain.setValueAtTime(.5,t);g.gain.exponentialRampToValueAtTime(.001,t+(eco?.5:.13));s.connect(f).connect(g).connect(c.destination);s.start(t,Math.random()*4);s.stop(t+.6)}}
