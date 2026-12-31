import{Motor,Sonido,chico}from"./motor.js";import{Cancion}from"./yt.js";
import*as X from"./texturas.js";import{nivel}from"./motor.js";import{LUGARES}from"./lugares.js";
const $=s=>document.querySelector(s),id=document.body.dataset.lugar,D=LUGARES[id],q=new URLSearchParams(location.search),g=q.has("grabar");
const decir=t=>$("#vivo").textContent=t;
const pausa=()=>new Promise(r=>setTimeout(r,30));
async function abrir(){
 try{
 const mod=D.modulo==="canchas"?await import("./canchas.js"):await import("./coliseo.js");
 await Promise.all([X.cargar(D.mat,nivel()),document.fonts.load("700 40px 'Barlow Semi Condensed'")]);await pausa();
 const mo=new Motor($("#lienzo"),g?{grabar:true,ancho:+q.get("w"),alto:+q.get("h"),dpr:1}:{});
 const L=mod[D.arma](mo);mo.poner(L);await pausa();const h0=q.get("hora")||D.hora||"dia";await mo.bajarCielo(h0);if(g)for(const k of["dia","tarde","noche"])await mo.bajarCielo(k);mo.hora(h0);
 let e=!!D.extra?.inicial,en=null;const donde=o=>{const s=o.alt&&!e?{...o,...o.alt}:o,p=[...s.p];if(p[1]==null)p[1]=(L.suelo(p[0],p[2],999)??0)+(s.ojo||1.7);return{...s,p}};
 const ir=(k,seg)=>{const s=D.puntos[k];if(!s)return;en=k;mo.viajar(donde(s),seg??(mo.pos.distanceTo({x:s.p[0],y:s.p[1]??5,z:s.p[2]})>60?3.4:2.2));marcar(k);decir("Estás en: "+s.n)};
 const marcar=k=>document.querySelectorAll("#puntos button").forEach(b=>b.setAttribute("aria-current",b.dataset.k===k));
 mo.alMover=()=>{marcar(null);$("#ayuda").classList.add("fuera")};
 document.querySelectorAll("#puntos button").forEach(b=>b.onclick=()=>ir(b.dataset.k));
 document.querySelectorAll("#horas button").forEach(b=>b.onclick=async()=>{b.disabled=true;await mo.bajarCielo(b.dataset.h);b.disabled=false;mo.hora(b.dataset.h);hs()});const hs=()=>document.querySelectorAll("#horas button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.h===mo.h));hs();
 const s=new Sonido(D.sonido,D.tribuna&&{largo:D.tribuna,url:new URL(`../son/${id}.mp3`,import.meta.url).href}),bs=$("#sonido"),ca=D.canto&&new Cancion($("#cancion"),D.canto),bh=$("#hinchada");let yt=false;const suena=()=>{if(!ca)return;bh.hidden=!e;bh.setAttribute("aria-pressed",yt&&e);s.bajo=yt&&e;s.nivel();yt&&e?ca.poner():ca.sacar()};if(ca)bh.onclick=()=>{$("#ayuda").classList.add("fuera");yt=!yt;suena()};
 bs.onclick=async()=>{$("#ayuda").classList.add("fuera");bs.setAttribute("aria-pressed",!s.on);bs.setAttribute("aria-pressed",await s.alternar())};
 if(ca){const an=L.animar,q=D.puntos.popular.p;L.animar=(t,dt,m)=>{an?.(t,dt,m);ca.ubicar(m.pos,m.adentro,m.vuela,[q[0],q[2]]);s.ubicar(m.pos,m.yaw,m.adentro,m.vuela,[q[0],q[2]])}}
 mo.alPisar=()=>s.pisar(D.sonido==="templo");s.nivel(D.sonido==="templo"?1:.22);
 const be=$("#extra");const pe=v=>{e=v;if(D.extra.tipo==="epoca"){L.epoca(v);if(en&&(D.puntos[en].alt||!mo.vuela&&L.suelo(mo.pos.x,mo.pos.z,mo.pos.y)==null))ir(en,.01)}else L.gente(v);s.nivel(D.sonido==="templo"||v?1:.22);suena();mo.r.shadowMap.needsUpdate=true;mo.extra=v;be?.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",(b.dataset.v==="1")===v))};if(D.extra){pe(e);be.querySelectorAll("button").forEach(b=>b.onclick=()=>pe(b.dataset.v==="1"))}
 const dl=$("#datos");$("#verdatos").onclick=()=>dl.showModal();dl.onclick=e=>{if(e.target===dl)dl.close()};
 // palanca para el dedo
 const pa=$("#palanca"),bo=pa.firstElementChild;let pid=null;const mv=e=>{const r=pa.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/(r.width*.36),y=(e.clientY-r.top-r.height/2)/(r.height*.36);const l=Math.max(1,Math.hypot(x,y));mo.joy=[x/l,y/l];bo.style.transform=`translate(${x/l*30}px,${y/l*30}px)`;mo.alMover()};
 pa.addEventListener("pointerdown",e=>{pid=e.pointerId;pa.setPointerCapture(pid);mv(e)});pa.addEventListener("pointermove",e=>e.pointerId===pid&&mv(e));for(const k of["pointerup","pointercancel"])pa.addEventListener(k,()=>{pid=null;mo.joy=[0,0];bo.style.transform=""});
 $("#pantalla").onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.();if(!document.documentElement.requestFullscreen)$("#pantalla").hidden=true;
 const p0=D.puntos[location.hash.slice(1)]?location.hash.slice(1):D.inicio;ir(p0,0);
 mo.cuadro(.016);document.body.classList.add("listo");window.PD={ca,s,mo,L,D,ir,pe,donde};
 if(!g)mo.arrancar();
 }catch(e){console.error(e);$("#carga p").textContent="Este navegador no pudo abrir el 3D. Probá con Chrome o Edge actualizados, o desde otro dispositivo."}}
abrir();
