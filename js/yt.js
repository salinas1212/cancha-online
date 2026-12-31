// La canción de la hinchada, con el reproductor oficial de YouTube. Se carga recién al tocar "Canción en YouTube".
// lista: [[id,nombre],...]; si un video ya no está, pasa al siguiente. El reproductor tiene que quedar a la vista y sin nada encima.
let api;const bajar=()=>api??=new Promise((ok,no)=>{window.onYouTubeIframeAPIReady=ok;const s=document.createElement("script");s.src="https://www.youtube.com/iframe_api";s.onerror=()=>{api=null;s.remove();no()};document.head.append(s);setTimeout(()=>{if(!window.YT?.Player){api=null;no()}},12000)});
export class Cancion{
 constructor(caja,lista){this.caja=caja;this.lista=lista;this.n=0;this.vol=60;this.quiere=false;this.tx=caja.querySelector("p")}
 decir(t){this.tx.textContent=t}
 async poner(){this.quiere=true;this.caja.hidden=false;if(this.listo){this.y.playVideo();return}if(this.y||this.arma)return;this.arma=true;this.decir("Abriendo la canción");
  try{await bajar();const d=document.createElement("div");this.caja.querySelector("div").replaceChildren(d);
   this.y=new YT.Player(d,{width:"100%",height:"100%",host:"https://www.youtube-nocookie.com",videoId:this.lista[0][0],playerVars:{playsinline:1,rel:0,autoplay:1,hl:"es-419",origin:location.origin},events:{
    onReady:()=>{this.listo=true;this.y.setVolume(this.vol);if(this.quiere){this.y.playVideo();this.decir(this.lista[this.n][1]);setTimeout(()=>{if(this.quiere&&![1,3].includes(this.y.getPlayerState()))this.decir("Tocá el video para que suene")},3500)}},
    onStateChange:e=>{if(e.data===1){if(!this.quiere)return this.y.pauseVideo();this.y.setVolume(this.vol);this.decir(this.lista[this.n][1])}if(e.data===0){this.y.seekTo(0);this.y.playVideo()}},
    onError:()=>{if(++this.n<this.lista.length)this.y.loadVideoById(this.lista[this.n][0]);else this.decir("La canción no está disponible en este momento")}}})
  }catch{this.decir("No se pudo abrir YouTube. Revisá la conexión y tocá el botón de nuevo.");this.y=null}this.arma=false}
 sacar(){this.quiere=false;this.caja.hidden=true;if(this.listo)this.y.pauseVideo()}
 // más bajo en el túnel y desde el aire, más fuerte cerca de la popular
 ubicar(p,ad,vuela,pop){const t=performance.now();if(t-(this.tu||0)<150)return;this.tu=t;const d=Math.hypot(pop[0]-p.x,pop[1]-p.z),v=Math.round(100*(vuela?.4:(1-.35*Math.min(1,d/200))*(1-.72*Math.min(1,ad/.75))));if(Math.abs(v-this.vol)<2)return;this.vol=v;if(this.listo)this.y.setVolume(v)}
}
