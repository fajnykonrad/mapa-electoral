/* Cómo funciona: el viaje de tu voto.
   Animación que recorre un pliego de 48 viñetas (como las antiguas aleluyas).
   window.Sistema = { mount(el), unmount() }. Sin dependencias.
   Cada viñeta es una función pura del tiempo: dibuja(t). Por eso se puede ir
   hacia atrás, saltar de capítulo y sacar la versión fija con el mismo código. */
(function(){
'use strict';

/* ---------- utilidades ---------- */
const NS='http://www.w3.org/2000/svg';
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
const lerp=(a,b,u)=>a+(b-a)*u;
const ease=u=>u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;
const k=(t,a,b)=>ease(clamp((t-a)/(b-a)));      // avance suave de a a b
const kl=(t,a,b)=>clamp((t-a)/(b-a));           // avance lineal
const golpe=u=>u<=0?0:u>=1?1:1+2.4*Math.pow(u-1,3)+1.4*Math.pow(u-1,2); // llega y rebota un poco
const rad=g=>g*Math.PI/180;
let uid=0;

const E=(n,a,p,txt)=>{const e=document.createElementNS(NS,n);for(const q in a)e.setAttribute(q,a[q]);if(txt!=null)e.textContent=txt;if(p)p.appendChild(e);return e};
const G=(p,x=0,y=0,s=1,r=0)=>E('g',x||y||s!==1||r?{transform:`translate(${x} ${y})rotate(${r})scale(${s})`}:{},p);
const op=(e,o)=>{o=o<.01?0:o>.99?1:Math.round(o*100)/100;if(e._o===o)return;e._o=o;e.style.display=o?'':'none';e.style.opacity=o===1?'':o};
const tf=(e,x,y,s=1,r=0)=>{const v=`translate(${x.toFixed(2)} ${y.toFixed(2)})`+(r?`rotate(${r.toFixed(2)})`:'')+(s!==1?`scale(${s.toFixed(4)})`:'');if(e._t!==v){e._t=v;e.setAttribute('transform',v)}};
const at=(e,n,v)=>{const q='$'+n;if(e[q]!==v){e[q]=v;e.setAttribute(n,v)}};
const txt=(e,s)=>{if(e._x!==s){e._x=s;e.textContent=s}};

/* tramas de grabado: sustituyen al color para distinguir partidos */
const F={ink:'var(--ink)',bg:'var(--bg)',soft:'var(--soft)',line:'var(--line)',no:'none',voto:'var(--sis-voto)',
  h1:'url(#sis-h1)',h2:'url(#sis-h2)',dots:'url(#sis-dots)',hz:'url(#sis-hz)'};
const DEFS=`<pattern id="sis-h1" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="var(--bg)"/><path d="M0 0V7" stroke="var(--ink)" stroke-width="1.7"/></pattern>
<pattern id="sis-h2" width="4.6" height="4.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="4.6" height="4.6" fill="var(--bg)"/><path d="M0 0V4.6" stroke="var(--ink)" stroke-width="4.2"/></pattern>
<pattern id="sis-dots" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="var(--bg)"/><circle cx="1.5" cy="1.5" r="1.25" fill="var(--ink)"/><circle cx="4.5" cy="4.5" r="1.25" fill="var(--ink)"/></pattern>
<pattern id="sis-hz" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="var(--bg)"/><path d="M0 1H5" stroke="var(--ink)" stroke-width="1"/></pattern>`;

const R=(p,x,y,w,h,f='bg',a)=>E('rect',{x,y,width:w,height:h,fill:F[f],class:'sis-s',...a},p);
const C=(p,x,y,r,f='bg',a)=>E('circle',{cx:x,cy:y,r,fill:F[f],class:'sis-s',...a},p);
const D=(p,d,f='no',a)=>E('path',{d,fill:F[f],class:'sis-s',...a},p);
/* línea que se traza sola */
const LT=(p,d,a)=>E('path',{d,fill:'none',class:'sis-s',pathLength:1,'stroke-dasharray':1,...a},p);
const traza=(e,u)=>{at(e,'stroke-dashoffset',(1-clamp(u)).toFixed(3));op(e,u>.005?1:0)};
/* texto: size en unidades de viñeta (600 de ancho); nunca menos de 22 */
const X=(p,x,y,s,z=24,o={})=>E('text',{x,y,'font-size':z,'text-anchor':o.a||'middle',class:'sis-t '+(o.c||''),...(o.r?{transform:`rotate(${o.r} ${x} ${y})`}:{})},p,s);

/* ---------- partidos inventados ---------- */
const PA={
  lunes:{n:'Lunes',v:42000,s:130,f:'ink'},
  martes:{n:'Martes',v:30000,s:96,f:'h2'},
  jueves:{n:'Jueves',v:18000,s:58,f:'dots'},
  viernes:{n:'Viernes',v:8000,s:38,f:'bg'},
  domingo:{n:'Domingo',v:2000,s:0,f:'hz'},
  otros:{n:'Otros',v:0,s:28,f:'hz'}};
const mil=n=>n>=1000?Math.floor(n/1000)+'.'+String(n%1000).padStart(3,'0'):String(n);

/* ---------- piezas dibujadas ---------- */
function persona(p,x,y,s=1,f='ink',o={}){
  const g=G(p,x,y,s);
  const brazo=(sx,ang)=>{const h=E('g',{transform:`translate(${sx} -105)rotate(${ang})`},g);D(h,'M-6.5 -2L-5 48Q0 56 5 48L6.5 -2Z',f);return h};
  const L=brazo(-20,o.aL??12),Q=brazo(20,o.aR??-12);
  if(o.falda)D(g,'M-13 -52V0H-4V-52ZM4 -52V0H13V-52Z','ink'),D(g,'M-20 -62L-27 -26H27L20 -62Z',f);
  else D(g,'M-17 -56V0H-3V-46H3V0H17V-56Z','ink');
  D(g,'M-25 -97Q-25 -117 -9 -117H9Q25 -117 25 -97L19 -50H-19Z',f);
  C(g,0,-136,14.5,'ink');if(o.pelo)D(g,'M-16 -137A16 16 0 0 1 16 -137Q16 -124 21 -119H-21Q-16 -124 -16 -137Z','ink');
  if(o.toga)D(g,'M-27 -97Q-27 -119 -9 -119H9Q27 -119 27 -97L34 -4H-34Z','ink'),D(g,'M-7 -118L0 -92L7 -118Z','bg');
  return{g,L,R:Q,brazo:(e,sx,a)=>at(e,'transform',`translate(${sx} -105)rotate(${a.toFixed(1)})`)};
}
function busto(p,x,y,s=1,f='ink',o={}){
  const g=G(p,x,y,s);
  D(g,'M-31 0V-18Q-31 -40 -10 -40H10Q31 -40 31 -18V0Z',f);
  C(g,0,-60,14.5,'ink');if(o.pelo)D(g,'M-16 -61A16 16 0 0 1 16 -61Q16 -48 21 -43H-21Q-16 -48 -16 -61Z','ink');
  return g;
}
function bandera(p,x,y,s=1){ // detalle pequeño: solo en edificios del Estado
  const g=G(p,x,y,s);D(g,'M0 0V-54');
  E('rect',{x:1,y:-54,width:36,height:24,fill:'var(--gualda)'},g);
  E('rect',{x:1,y:-54,width:36,height:6,fill:'var(--rojo)'},g);E('rect',{x:1,y:-36,width:36,height:6,fill:'var(--rojo)'},g);
  return g;
}
function templo(p,x,y,w,h,n=5){ // (x,y) = centro de la base
  const g=G(p,x,y),m=w/2,pe=h*.27,en=h*.09,st=h*.1,top=-h+pe+en,ch=h-pe-en-st;
  R(g,-m+3,top,w-6,ch,'h2');
  for(let i=0;i<n;i++){const cw=w/n*.5,cx=-m+w/n*(i+.5);R(g,cx-cw/2,top,cw,ch);R(g,cx+cw*.08,top,cw*.42,ch,'h1',{class:''})}
  R(g,-m,-h+pe,w,en);
  D(g,`M${-m-7} ${-h+pe}L0 ${-h}L${m+7} ${-h+pe}Z`,'bg');
  D(g,`M${-m*.62} ${-h+pe*.88}L0 ${-h+pe*.3}L${m*.62} ${-h+pe*.88}Z`,'h1');
  R(g,-m-4,-st,w+8,st/2);R(g,-m-11,-st/2,w+22,st/2);
  return g;
}
function palacio(p,x,y,w,h,cols=5,filas=2){
  const g=G(p,x,y),m=w/2;
  bandera(g,0,-h-8,w/190);
  R(g,-m,-h,w,h);R(g,-m-6,-h-8,w+12,10);
  const cw=w/cols,fh=h/(filas+.2);
  for(let f=0;f<filas;f++)for(let i=0;i<cols;i++){
    if(f===filas-1&&i===(cols-1)/2){R(g,-cw*.32,-fh*.86,cw*.64,fh*.86,'ink');continue}
    R(g,-m+cw*i+cw*.27,-h+fh*f+fh*.24,cw*.46,fh*.56,'h2')}
  return g;
}
function urna(p,x,y,w,h){ // transparente, con la pila de sobres dentro
  const g=G(p,x,y),m=w/2;
  R(g,-m,-h,w,h);
  D(g,`M${-m+16} ${-h}V-16H${m-16}V${-h}M${-m} 0L${-m+16} -16M${m} 0L${m-16} -16`,'no',{opacity:.35});
  const pila=G(g);
  R(g,-m-9,-h-18,w+18,18);R(g,-w*.27,-h-13,w*.54,7,'ink');
  return{g,pila};
}
function sobre(p,x,y,w=80,h=52,r=0,f='bg'){
  const g=G(p,x,y,1,r);R(g,-w/2,-h/2,w,h,f,f==='voto'?{class:'sis-v'}:{});
  D(g,`M${-w/2} ${-h/2}L0 ${h*.1}L${w/2} ${-h/2}`,'no',f==='voto'?{class:'sis-v'}:{});return g;
}
function hoja(p,x,y,w,h,n=6,o={}){ // papel con renglones; (x,y) = centro
  const g=G(p,x,y,1,o.r||0);
  D(g,`M${-w/2} ${-h/2}H${w/2-w*.2}L${w/2} ${-h/2+w*.2}V${h/2}H${-w/2}Z`,'bg');D(g,`M${w/2-w*.2} ${-h/2}V${-h/2+w*.2}H${w/2}`);
  const y0=-h/2+h*.3,dy=h*.62/n;let d='';
  for(let i=0;i<n;i++)d+=`M${-w*.36} ${(y0+dy*i).toFixed(1)}H${(i===n-1?w*.05:w*.36).toFixed(1)}`;
  D(g,d,'no',{class:'sis-s sis-fina'});
  if(o.t)X(g,-w*.36,-h/2+h*.17,o.t,o.z||22,{a:'start'});
  return g;
}
const punto=(x,y,r)=>`M${(x-r).toFixed(1)} ${y.toFixed(1)}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`;
/* escaños en semicírculo, ordenados de izquierda a derecha */
function escanos(n,filas,r0,r1){
  const rs=[...Array(filas)].map((_,i)=>filas<2?r1:r0+(r1-r0)*i/(filas-1)),sum=rs.reduce((a,b)=>a+b,0);
  const q=rs.map(r=>Math.floor(n*r/sum));let falta=n-q.reduce((a,b)=>a+b,0);
  for(let i=filas-1;falta>0;i=(i+filas-1)%filas){q[i]++;falta--}
  const s=[];rs.forEach((r,f)=>{for(let i=0;i<q[f];i++){const a=Math.PI*(1-(q[f]<2?.5:i/(q[f]-1)));s.push({x:r*Math.cos(a),y:-r*Math.sin(a),a,f})}});
  return s.sort((a,b)=>b.a-a.a||a.f-b.f);
}
function mini(p,x,y,Rr=80,filas=4,n=46,r){ // hemiciclo pequeño
  const g=G(p,x,y),s=escanos(n,filas,Rr*.42,Rr);r=r||Rr*.075;
  D(g,s.map(q=>punto(q.x,q.y,r)).join(''),'ink',{class:''});D(g,`M${-Rr*1.12} ${Rr*.12}H${Rr*1.12}`);
  return{g,s,x,y};
}
function silla(p,x,y,s=1,f='bg'){ // escaño visto de frente
  const g=G(p,x,y,s);D(g,'M-30 0V-52Q-30 -76 0 -76Q30 -76 30 -52V0Z',f);
  R(g,-38,-10,76,22);R(g,-46,-34,12,46);R(g,34,-34,12,46);D(g,'M-28 12V34M28 12V34');return g;
}
function sello(p,x,y,s,z=34,r=-7){ // golpe de tampón
  const g=G(p),b=G(g),w=s.length*z*.68+z;
  E('rect',{x:-w/2,y:-z*.85,width:w,height:z*1.7,fill:'var(--bg)',class:'sis-sello'},b);
  E('text',{x:0,y:z*.35,'font-size':z,'text-anchor':'middle',class:'sis-t sis-sellot'},b,s);
  return u=>{op(g,clamp(u*3));tf(g,x,y,2.1-1.1*golpe(clamp(u)),r)};
}
function corona(p,x,y,s=1){
  const g=G(p,x,y,s);D(g,'M-30 0L-36 -34L-18 -16L0 -42L18 -16L36 -34L30 0Z','bg');
  [[-36,-38],[0,-46],[36,-38]].forEach(q=>C(g,q[0],q[1],4,'ink'));R(g,-30,0,60,9,'h1');return g;
}
function balanza(p,x,y,w=320,h=330){ // columna fija y brazo que oscila
  const g=G(p,x,y);
  D(g,`M-52 0H52L40 -14H-40Z`,'ink');D(g,`M-7 -14L-4 ${-h}H4L7 -14Z`,'h1');C(g,0,-h-6,9,'ink');
  const br=G(g),m=w/2;D(br,`M${-m} 0Q0 -22 ${m} 0Q0 -8 ${-m} 0Z`,'ink');
  const pl=sx=>{const q=G(g);D(q,'M0 0L-52 104M0 0L52 104');D(q,'M-62 104H62Q50 130 0 130Q-50 130 -62 104Z','h2');const c=G(q,0,104);return{q,c,sx}};
  const I=pl(-1),Dd=pl(1);
  const pon=a=>{tf(br,0,-h,1,a);[I,Dd].forEach(z=>tf(z.q,z.sx*m*Math.cos(rad(a)),-h+z.sx*m*Math.sin(rad(a))))};
  pon(0);return{g,pon,I:I.c,D:Dd.c};
}
const tic=(p,x,y,s=1)=>LT(p,`M${x-9*s} ${y}L${x-2*s} ${y+8*s}L${x+12*s} ${y-12*s}`,{class:'sis-s sis-gorda'});
const aspa=(p,x,y,s=1)=>LT(p,`M${x-9*s} ${y-9*s}L${x+9*s} ${y+9*s}M${x+9*s} ${y-9*s}L${x-9*s} ${y+9*s}`,{class:'sis-s sis-gorda'});
const flecha=(p,x1,y1,x2,y2,c=0)=>{ // flecha curva que se traza
  const mx=(x1+x2)/2-(y2-y1)*c,my=(y1+y2)/2+(x2-x1)*c,a=Math.atan2(y2-my,x2-mx),z=13;
  const g=G(p),l=LT(g,`M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}`),
    q=D(g,`M${x2} ${y2}L${x2-z*Math.cos(a-.42)} ${y2-z*Math.sin(a-.42)}L${x2-z*Math.cos(a+.42)} ${y2-z*Math.sin(a+.42)}Z`,'ink');
  return u=>{traza(l,u);op(q,kl(u,.85,1))}};
/* mapa: provincias o comunidades, en un cuadro de 560 x 520 */
function mapa(p,x,y,s,cual,f='bg'){
  const g=G(p,x,y,s),h={};
  for(const id in MAPA[cual]){if(cual==='p'&&id==='54')continue;h[id]=D(g,MAPA[cual][id][0],f,{class:'sis-s sis-fina'})}
  D(g,'M0 428H176L210 462V516','no',{class:'sis-s sis-fina',opacity:.5});
  return{g,h,en:id=>[x+MAPA[cual][id][1]*s,y+MAPA[cual][id][2]*s]};
}

/* trazados simplificados de provincias y comunidades: [camino, x, y] (raw/sistema/mapa.mjs) */
const MAPA={"p":{"10":["M86 243l-3-3l1-6l-9-8l-1-4l8 2l13-2l1-7l4-3l1-7l-3-6l-4-4l4-4l3-1l5 2l7-2l2-4l6-3l2-2l5-2l6 5l-2 2l7 4l6-4l2 3l9 5l7-3l0 8l-2 12l3-1l1 7l5-2l2 5l-3 6l10 11l-6 0l-2 4l-8-1l-1 9l-4 0l-2-2l-4 1l1 5l-4 0l-3-2l-10 4l0-4l-5 5l-10-7l-11-2l-5 1l-1-3l2-4l-2-4l-3 1l-7-3l1 2l-2 4l-2-3l-5 5z",130,220],"11":["M122 375l0-3l1-2l2-1l7 3l9 0l2-3l5-1l2-3l3 4l5-4l1 3l6-5l3 4l3-3l3 5l-4 5l-4-4l-3 4l2 2l-1 6l-5 2l-4 5l5 0l7 12l-3 4l-1 4l-3-1l0 6l-8 3l-1-2l-6-2l-5-5l-5 0l-7-12l-1-9l-5-2l-4-6l4-4z",146,388],"12":["M348 211l-2-4l4-4l6-2l3-10l2 2l8-9l-2-3l3-2l-1-7l-4-2l6-2l2-5l10 5l5-2l5 2l1 4l3 0l5 5l-5 9l-5 8l-3 1l-3 6l-3 2l-2 6l-8 10l-5-4l-3 0l-3 5l-3-5l-5 3l0-5l-3 1l-3-3z",375,192],"13":["M207 293l-8-3l-10-9l-6-3l-1-3l-7-3l3-1l3-7l3-2l-4-3l-1-4l4 1l-1-3l3-6l6 2l-4-8l3-7l3 0l3-6l9 4l5-1l1-4l5 0l-1 6l-2 1l-1 5l7 0l0 3l5 2l3-2l9 0l6-6l4 1l1-4l6-1l3 2l5-1l4 6l2-2l2 4l1 3l-5 7l2 3l-3 8l4 2l1 4l4 4l-1 4l-3 2l-1 5l-10 6l-2-3l-3 2l-10-2l-4 4l-4-3l-2 3l-7-1l-2 2l-6 1l-10-2l-1 3zM187 236l-5 2l-2-1l3-9l4 3l0 5z",225,262],"14":["M153 304l3-7l-2-3l0-6l6-5l2-3l8-5l0-2l5-1l7 3l1 3l6 3l10 9l8 3l4 10l-3 4l-2 15l3 1l-1 3l3 2l-2 2l4 5l5 8l-4 0l-6 4l0 5l-4 2l-2-4l-2-1l-4 4l-5-2l-2-6l-3 2l-6-10l0-6l-3-4l-7 1l-7 5l-3-3l5-4l-2-6l-2-2l-1-4l-7-10z",185,311],"15":["M67 6l1 4l-3 7l-5 10l-3 8l2 11l-4 7l-8 0l-8 3l-2 3l-6 0l-6 3l-5 4l-7 3l-2-2l2-6l5-5l-10 0l1-6l-7-1l1-6l4-8l5 0l5-2l-2-2l6-3l5 2l7-2l4-3l4 2l2-3l3 4l1-6l-5-2l0-5l2 1l15-12l1 4l9-4l-2 2z",36,38],"16":["M269 241l-2-4l-2 2l-4-6l1-9l-3-5l-3-6l-3-2l2-6l-3-4l3 0l1-5l3-2l3 2l4-2l0-8l2-5l7 0l3 1l1-4l7-3l2-5l5 0l5 3l4 0l3 9l2 2l11 11l4-1l0 3l3 7l8 0l1 2l-2 1l-1 8l-4 7l-2-1l-5 7l0 8l-10 5l-1 2l-9-1l-5-3l2 5l-4-1l-5 3l-2-3l-2 2l-5-5l-10 1z",291,210],"17":["M456 82l0-4l-5-3l0-3l9 2l3 6l4-4l6-1l8 4l9 1l-1-2l9-5l7 0l5 3l0 3l6 2l-2 4l-4-1l-2 3l0 4l3 4l0 9l-6 6l-11 7l0-5l-10 1l-4-4l-3 0l-1-5l4 0l0-4l2-5l-9-4l-11-1l3-1l0-6l-7-2l-2 1z",490,92],"18":["M227 378l-2-6l-7-2l-11-7l-3-9l4-2l0-5l6-4l4 0l6 1l2-5l7-3l5-5l4 3l10-4l3 2l4 0l4-3l-1-5l5-9l8-4l2-4l5 2l3 1l3 3l3 2l-3 2l0 6l-2 8l-3 0l2 5l-4 1l-8 7l-1 9l-7-4l-4 10l-4-1l3 8l-4 3l1 3l-4 5l-8 1l-3 2l-8-2l-7 0z",248,348],"19":["M237 143l5-3l0-2l6 0l2-3l6 2l8-3l0 3l9 2l9 9l4 0l8-3l3 3l0-4l4-2l6 5l8 7l0 4l3 3l0 7l-2 7l-3-2l-1 6l-5 5l-2-2l-3-9l-4 0l-5-3l-5 0l-2 5l-7 3l-1 4l-3-1l-7 0l-2 5l0 8l-4 2l-3-2l-3 2l-2-6l-2 2l1-9l-2-2l-1-4l-3-1l-2-5l-5-3l-2-5l4-10l-1-6l-4-4z",274,161],"20":["M289 51l-6-4l-6 1l-2-2l2-5l2-1l0-7l4-5l9 2l11-3l5-3l2 6l-7 4l0 4l-4 3l-1 5l-9 5z",291,38],"21":["M99 300l5 2l-1 3l8 1l2 4l4 0l3-2l4 4l5 2l2 7l-3 4l-4-1l-7 2l-2 5l5 1l4 9l-3 5l2 2l0 7l-2 4l2 11l-1 2l0 3l-6-9l-9-6l-12-6l-10-1l-6 1l-2-16l-3-3l4-11l5-3l2-9l11-2l3-10z",103,334],"22":["M344 59l2-6l5-4l0 2l8 5l6 0l3-3l13 9l7-3l5 4l2-3l3 2l10 0l4 4l-3 6l3 8l-3 9l-1 9l-4 4l2 3l-12 10l1 5l3 0l1 3l-4 3l-1 4l-3-1l-6 4l-7-1l-4-12l-3 1l-5-3l0-3l-6-3l0-5l-6-6l-5 0l-4-3l5-8l1-11l-3 5l-5 1l5-8l-4-2l-1-12l1-4z",378,88],"23":["M207 293l1-3l10 2l6-1l2-2l7 1l2-3l4 3l4-4l10 2l3-2l2 3l10-6l8 2l0 4l4 1l1 6l0 5l-4 6l-2 4l-8 4l-5 9l1 5l-4 3l-4 0l-3-2l-10 4l-4-3l-5 5l-7 3l-2 5l-6-1l-5-8l-4-5l2-2l-3-2l1-3l-3-1l2-15l3-4l-4-10z",241,310],"24":["M93 71l2-8l-1-2l4-2l4-4l1-5l11 0l8-8l5 3l6-4l5 1l5 5l3 0l2-4l9 1l5-3l6 0l11-8l5 3l0 4l4 4l-2 2l-6 13l2 2l-1 8l0 9l-3 0l-1 5l-4-1l-7 5l-5 0l1 9l-2 1l-2-1l-2-3l-2 2l-3-4l-13 1l-3-2l-7 1l-5-3l-6 1l-9-2l-4-2l3-6l-5-2l2-4l-5-2l-6 0z",143,65],"25":["M396 137l0-4l-2-3l1-4l4-3l-1-3l-3 0l-1-5l12-10l-2-3l4-4l1-9l3-9l-3-8l3-6l-4-4l0-8l2-1l9 3l7 1l2 4l8-1l5 11l-1 4l11-3l0 3l5 3l0 4l-7 1l3 5l-3 8l2 3l-6 6l2 2l-3 4l-5-2l-2 5l3 4l-2 3l-8 0l-1 5l-4 1l-5 6l-15 3l-5-2l-4 3z",423,96],"26":["M262 97l-1-3l-4 0l-4-6l2-3l-1-7l3-3l-4-5l2-6l9 0l2 5l2-4l4 2l-1 4l2 2l9-1l10 5l3-1l1 4l3-1l4 2l1 4l7 2l1 3l-5 0l-4 5l3 3l0 1l-1 1l-5 3l-5-3l-2-5l-5-1l-2-3l-4 0l-6 8l-7-1l2-4l-4-1l0 3l-5 1z",278,84],"27":["M58 68l3-7l-5-5l-1-3l4-7l-2-11l3-8l5-10l3-7l-1-4l3-1l1 4l2-3l8 4l3 4l10 2l0 4l-5 5l4 4l0 3l4 2l0 4l4-3l2 4l-6 5l6 6l-1 5l-4 4l-4 2l1 2l-2 8l-6 10l0-3l-7-3l-6 3l-16-8l0-2z",78,45],"28":["M211 168l4-6l4 1l1-6l3-4l4-2l7-8l3 0l4 4l1 6l-4 10l2 5l5 3l2 5l3 1l1 4l2 2l-1 9l2-2l2 6l-1 5l-3 0l-9 0l-5 1l-12 9l-3-3l4-1l6-5l1-3l-8-4l-6 0l-9-6l-5 4l-3-5l-3 4l-6 1l2-6l3 1l2-5l3 0l1-8l6-4l0-3z",229,178],"29":["M167 401l-7-12l-5 0l4-5l5-2l1-6l-2-2l3-4l4 4l4-5l-3-5l10-6l2-4l3 2l5-5l5 2l4-4l2 1l2 4l3 9l11 7l7 2l2 6l-7 1l-5-1l-7 2l-6-1l-5 7l-5 4l-4 2l-5-2l-13 5l-3 6z",188,374],"30":["M314 344l-4-3l-4-1l-7-12l1-10l-8-1l-1-2l-3-2l-3-3l6-10l6-5l3 1l11-5l2 4l3 0l5-4l-1-8l2-7l11-5l6 5l1 9l-3 3l0 5l4 1l0 3l-2 7l4 10l7 5l-4 7l2 3l4 1l-9 5l-2-3l-8 3l-6-1l-13 10z",320,311],"31":["M282 72l1-5l-4 0l2-3l7 0l-2-4l4-6l-1-3l9-5l1-5l4-3l0-4l7-4l5-1l8 2l2 2l-4 7l5 4l0-4l16 8l8-1l1 2l-5 4l-2 6l-5 2l-1 3l-4 0l-8 12l1 3l-3 4l0 9l4 4l-5 7l-7-1l-10-4l-3-3l4-5l5 0l-1-3l-7-2l-1-4l-4-2l-3 1l-1-4l-3 1l-10-5z",314,63],"32":["M47 90l1-5l-4 0l-3-13l7-4l1 1l9-1l0 2l16 8l6-3l7 3l0 3l6-10l6 0l5 2l-2 4l5 2l-3 6l-6 4l-4 5l3 3l-1 3l-8 0l0 5l-10 4l-1-3l-6 1l1-2l-5-2l-13 4l-6 1l-2-5l6-6l-2-3l-2 1l-1-5z",72,88],"33":["M94 16l4-1l5 1l21-1l3-1l5 2l6-2l5-4l8 6l9 0l5 1l3 3l12 1l11 3l6 0l0 6l-4-1l-5 3l0 3l-4 1l-5-3l-11 8l-6 0l-5 3l-9-1l-2 4l-3 0l-5-5l-5-1l-6 4l-5-3l-8 8l-11 0l-6-6l6-5l-2-4l-4 3l0-4l-4-2l0-3l-4-4l5-5l0-4z",137,30],"34":["M177 83l1-5l3 0l0-9l1-8l-2-2l6-13l2-2l7 0l4-2l5 5l4 1l2 7l5 3l-8 5l-2 5l3 6l-3 0l5 17l6 2l-1 3l4 0l-2 5l5-3l-3 6l-5 1l2 6l-3-2l-6 0l-2 2l-8 0l2-4l-4 1l-4-4l-5 4l-3-6l-6 0l4-8l-1-4l-4 0l1-7z",196,79],"35":["M125 501l-2 7l-7 4l-5-3l-5-7l1-5l5-4l0-3l7 0l2 1l3-3l-1 7l2 6zM166 495l-5-2l7-3l4-4l1-6l4-8l4-10l-1-2l6-3l1 2l1 7l-1 6l0 5l-3 8l-12 4l-6 6zM193 449l-3 3l-4 0l3-9l8-6l4 0l2-5l2 2l-3 11l-9 4z",180,476],"36":["M25 62l6-3l6 0l2-3l8-3l8 0l1 3l5 5l-3 7l-9 1l-1-1l-7 4l3 13l4 0l-1 5l-6 4l-7 0l-15 11l-1-13l3 0l1-4l7-5l-6 2l0-4l5-5l-7 2l1-10l3-6z",36,75],"37":["M117 136l4 0l10 5l5 0l2 3l3-5l5 1l4-1l7 3l4 0l3 3l1-3l3-1l4 4l-1 4l3 3l-3 9l-3 3l-6 5l0 3l-6 10l-2-3l-5 3l1 4l-3 3l-2-3l-6 4l-7-4l2-2l-6-5l-5 2l-2 2l-6 3l-2 4l-7 2l-5-2l4-5l-3-4l2-3l-2-3l2-5l-1-5l0-7l-4-8l4 0l2-6l5-6l4 0l3-2z",134,162],"38":["M20 514l-1 2l-7-3l10-7l1 2l-3 6zM22 466l-4-10l3-4l6 1l2 5l-1 7l-3 8l-3-7zM46 493l-1-3l3-4l6 4l1 3l-6 4l-3-4zM74 497l-3-2l-5-8l-4-8l17-4l7-8l7-1l2 2l-5 4l-5 7l-3 11l-5 6l-3 1z",77,482],"39":["M188 44l-4-4l0-4l4-1l0-3l5-3l4 1l0-6l10 1l19-6l3 2l5-3l7 3l0 2l9 1l2 2l-2 4l-5 0l-5 3l2 5l-10-2l-4 5l-4 0l-5 5l2 4l4-1l0 7l-7 1l0-3l-2 4l-1 0l-5-3l-2-7l-4-1l-5-5l-4 2l-7 0z",217,35],"40":["M188 144l7-7l-1-3l5 2l-2-5l4-3l7-1l10-3l1-4l8 7l4-5l6-1l0 1l8 5l0 3l5 5l-2 3l-6 0l0 2l-5 3l-3 0l-7 8l-4 2l-3 4l-1 6l-4-1l-4 6l-3 0l-1 1l-2 0l0 1l-4 1l-1-6l-2-5l-2 1l-1-7l-6-5l-1-5z",216,142],"41":["M123 370l-2-11l2-4l0-7l-2-2l3-5l-4-9l-5-1l2-5l7-2l4 1l3-4l-2-7l3-2l6-1l2-7l3-2l6-1l-2 3l2 3l4-3l7 10l1 4l2 2l2 6l-5 4l3 3l7-5l7-1l3 4l0 6l6 10l3-2l2 6l-5 5l-3-2l-2 4l-10 6l-3 3l-3-4l-6 5l-1-3l-5 4l-3-4l-2 3l-5 1l-2 3l-9 0l-7-3l-2 1z",149,341],"42":["M250 135l-5-5l0-3l-8-5l0-1l3-1l4-8l3-1l2-5l3 3l3-4l3-1l4-7l5-1l0-3l4 1l-2 4l7 1l6-8l4 0l2 3l5 1l2 5l5 3l5-3l2 8l-2 2l3 3l-5 7l-3 0l2 10l-4 1l-3-3l-3 7l1 7l4 2l0 4l-3-3l-8 3l-4 0l-9-9l-9-2l0-3l-8 3l-6-2z",275,119],"43":["M402 177l-5-5l-3 0l-1-4l-5-2l4-5l-1-3l1-7l-2-3l0-4l3-1l3-6l4-3l5 2l15-3l5-6l4-1l1-5l8 0l0 4l3 1l0 4l3 2l4 9l-15 4l-4 4l-8 0l-12 13l7 4l-5 5l-6 1l-3 5z",414,147],"44":["M307 184l5-5l1-6l3 2l2-7l0-7l-3-3l0-4l7-1l-1-2l8-2l3-5l4-1l5 1l1 4l3-3l4 1l1-3l3 3l3-5l0-7l4-1l4 4l4 1l15 10l7 0l2 3l-1 7l1 3l-4 5l-5 2l-10-5l-2 5l-6 2l4 2l1 7l-3 2l2 3l-8 9l-2-2l-3 10l-6 2l-4 4l2 4l-4 1l-3-6l-7 0l-1-2l4-3l-5-2l-5-5l-1 4l-4-1l0-3l-4 1l-11-11z",348,170],"45":["M180 237l-1 0l-10-11l3-6l-2-5l-5 2l-1-7l-3 1l2-12l8 1l5-4l1 3l12-9l1 3l4 0l6-1l3-4l3 5l5-4l9 6l6 0l8 4l-1 3l-6 5l-4 1l3 3l12-9l5-1l9 0l3 4l-2 6l3 2l3 6l3 5l-1 9l-5 1l-3-2l-6 1l-1 4l-4-1l-6 6l-9 0l-3 2l-5-2l0-3l-7 0l1-5l2-1l1-6l-5 0l-1 4l-5 1l-9-4l-3 6l-3 0l-3 2l0-5l-4-3l-3 9z",212,216],"46":["M343 269l-1-8l-8 1l-5-7l4-13l-7-2l-6-4l0-8l5-7l2 1l4-7l1-8l2-1l7 0l3 6l4-1l3 3l3-1l0 5l5-3l3 5l3-5l3 0l5 4l-5 12l-1 5l5 12l0 6l7 10l-8 2l-3-2l-7 4l-4 1l3 2l-4 3l-6-3l-3 1l-4-3zM322 197l4 1l1-4l5 5l5 2l-4 3l-8 0l-3-7z",349,240],"47":["M172 145l-4-4l-3 1l-1-16l4-3l-4-4l-3-8l3-4l2-7l-4-4l-1-9l5 0l7-5l4 1l-1 7l4 0l1 4l-4 8l6 0l3 6l5-4l4 4l4-1l-2 4l8 0l2-2l6 0l3 2l1 8l2 1l-1 4l-10 3l-7 1l-4 3l2 5l-5-2l1 3l-7 7l-5 3l-6-4l-5 2z",184,118],"48":["M253 37l-5-2l-6 3l-2-5l5-3l5 0l2-4l5-1l4-3l8-1l2 3l8 1l4 3l-4 5l0 7l-2 1l-5 0l2 3l-11-1l-3-3l-1-6l-1 3l-5 0z",265,32],"49":["M117 136l12-15l-5-5l-10-1l1-10l-1-4l-6 1l-5-3l0 2l-7-1l1-3l-3-3l4-5l6-4l4 2l9 2l6-1l5 3l7-1l3 2l13-1l3 4l2-2l3 7l1-3l2-1l4 4l-2 7l-3 4l3 8l4 4l-4 3l1 16l-1 3l-3-3l-4 0l-7-3l-4 1l-5-1l-3 5l-2-3l-5 0l-10-5l-4 0z",137,113],"50":["M297 144l-4-2l-1-7l3-7l3 3l4-1l-2-10l3 0l5-7l-3-3l2-2l-2-8l1-1l0-1l10 4l7 1l5-7l-4-4l0-9l3-4l-1-3l8-12l4 0l1-3l5-2l-1 4l1 12l4 2l-5 8l5-1l3-5l-1 11l-5 8l4 3l5 0l6 6l0 5l6 3l0 3l5 3l3-1l4 12l7 1l6-4l3 1l2 3l0 4l-3 6l-3 1l0 4l-7 0l-15-10l-4-1l-4-4l-4 1l0 7l-3 5l-3-3l-1 3l-4-1l-3 3l-1-4l-5-1l-4 1l-3 5l-8 2l1 2l-7 1l-8-7l-6-5l-4 2z",337,118],"51":["M161 421h4v4h-4z",163,423],"52":["M259 453h4v4h-4z",261,455],"54":["M161 408h4v4h-4z",163,410],"02":["M268 283l1-5l3-2l1-4l-4-4l-1-4l-4-2l3-8l-2-3l5-7l-1-3l10-1l5 5l2-2l2 3l5-3l4 1l-2-5l5 3l9 1l1-2l10-5l6 4l7 2l-4 13l5 7l8-1l1 8l1 5l-5 2l-6-5l-11 5l-2 7l1 8l-5 4l-3 0l-2-4l-11 5l-3-1l-6 5l-6 10l-3-1l-5-2l4-6l0-5l-1-6l-4-1l0-4l-8-2z",300,267],"03":["M350 319l-7-5l-4-10l2-7l0-3l-4-1l0-5l3-3l-1-9l5-2l-1-5l4 3l3-1l6 3l4-3l-3-2l4-1l7-4l3 2l8-2l10 4l0 4l-5 5l-3 1l-4 5l-2 0l-9 4l-2 5l-4 2l0 6l-4 2l-2 10l-4 7z",358,286],"04":["M253 377l4-5l-1-3l4-3l-3-8l4 1l4-10l7 4l1-9l8-7l4-1l-2-5l3 0l2-8l0-6l3-2l1 2l8 1l-1 10l7 12l4 1l4 3l-6 8l-4 15l-5 3l0 3l-5 5l-2 1l-6-6l-10 1l-3 6l-9 0l-3-3l-8 0z",285,354],"05":["M147 189l3-3l-1-4l5-3l2 3l6-10l0-3l6-5l3-3l3-9l-3-3l1-4l5-2l6 4l5-3l1 5l6 5l1 7l2-1l2 5l1 6l4-1l2 0l0-1l1-1l3 0l0 3l-6 4l-1 8l-3 0l-2 5l-3-1l-2 6l-4 0l-1-3l-12 9l-1-3l-5 4l-8-1l0-8l-7 3l-9-5z",179,174],"06":["M99 300l-7 2l-4-8l-5-6l0-6l3-4l-1-5l9-9l0-1l4-6l-2-4l-6-1l0-3l-4-2l0-4l5-5l2 3l2-4l-1-2l7 3l3-1l2 4l-2 4l1 3l5-1l11 2l10 7l5-5l0 4l10-4l3 2l4 0l-1-5l4-1l2 2l4 0l1-9l8 1l2-4l6 0l1 0l2 1l5-2l3-2l-3 7l4 8l-6-2l-3 6l1 3l-4-1l1 4l4 3l-3 2l-3 7l-3 1l-5 1l0 2l-8 5l-2 3l-6 5l0 6l2 3l-3 7l-4 3l-2-3l2-3l-6 1l-3 2l-2 7l-6 1l-3 2l-5-2l-4-4l-3 2l-4 0l-2-4l-8-1l1-3l-5-2z",131,273],"07":["M438 264l0 3l-8-4l1-3l5-6l7-2l4 4l-4 5l-5 3zM437 277l0-4l2-2l3 3l-5 3zM487 229l-3 5l-3-5l-3 1l-1-4l9-6l6-6l9-5l7-1l1 9l4 2l4-3l5 2l0 5l-7 8l-3 8l-7 5l-3-5l-8 0l-2-6l1-2l-5-3l-1 1zM550 212l-8-4l-6 1l0-7l14 0l4 3l2 6l-1 4l-5-3z",501,225],"08":["M448 141l-4-9l-3-2l0-4l-3-1l0-4l2-3l-3-4l2-5l5 2l3-4l-2-2l6-6l-2-3l3-8l-3-5l7-1l2-1l7 2l0 6l-3 1l11 1l9 4l-2 5l0 4l-4 0l1 5l3 0l4 4l10-1l0 5l-13 5l-8 5l-5 9l-20 5z",462,113],"09":["M219 120l-2-1l-1-8l-2-6l5-1l3-6l-5 3l2-5l-4 0l1-3l-6-2l-5-17l3 0l-3-6l2-5l8-5l1 0l2 0l0-1l7-1l0-7l-4 1l-2-4l5-5l4 0l4-5l10 2l6-3l5 2l0 7l2 1l1 0l1 1l2 2l-4 3l-6-3l-2 4l2 2l5-1l-1 5l4 0l7 6l-9 0l-2 6l4 5l-3 3l1 7l-2 3l4 6l4 0l1 3l-4 7l-3 1l-3 4l-3-3l-2 5l-3 1l-4 8l-3 1l-6 1l-4 5l-8-7zM264 59l1-3l10 2l0 3l3 3l-10-1l-4-4z",234,79],"01":["M264 64l-7-6l-4 0l1-5l-5 1l-2-2l2-4l6 3l4-3l-2-2l0-3l-2 2l-2-1l0-7l5 0l1-3l1 6l3 3l11 1l-2-3l5 0l-2 5l2 2l6-1l6 4l1 3l-4 6l2 4l-7 0l-2 3l4 0l-1 5l-9 1l-2-2l1-4l-4-2l-2 4l-2-5z",270,54]},"c":{"10":["M373 219l-5 12l-1 5l5 12l0 6l7 10l10 4l0 4l-5 5l-3 1l-4 5l-2 0l-9 4l-2 5l-4 2l0 6l-4 2l-2 10l-4 7l-7-5l-4-10l2-7l0-3l-4-1l0-5l3-3l-1-9l5-2l-1-5l-1-8l-8 1l-5-7l4-13l-7-2l-6-4l0-8l5-7l2 1l4-7l1-8l2-1l7 0l3 6l4-1l-2-4l4-4l6-2l3-10l2 2l8-9l-2-3l3-2l-1-7l-4-2l6-2l2-5l10 5l5-2l5 2l1 4l3 0l5 5l-5 9l-5 8l-3 1l-3 6l-3 2l-2 6l-8 10zM322 197l4 1l1-4l5 5l5 2l-4 3l-8 0l-3-7z",359,237],"11":["M179 237l1 0l2 1l5-2l3-2l-3 7l4 8l-6-2l-3 6l1 3l-4-1l1 4l4 3l-3 2l-3 7l-3 1l-5 1l0 2l-8 5l-2 3l-6 5l0 6l2 3l-3 7l-4 3l-2-3l2-3l-6 1l-3 2l-2 7l-6 1l-3 2l-5-2l-4-4l-3 2l-4 0l-2-4l-8-1l1-3l-5-2l-7 2l-4-8l-5-6l0-6l3-4l-1-5l9-9l0-1l4-6l-2-4l-6-1l0-3l-4-2l0-4l-3-3l1-6l-9-8l-1-4l8 2l13-2l1-7l4-3l1-7l-3-6l-4-4l4-4l3-1l5 2l7-2l2-4l6-3l2-2l5-2l6 5l-2 2l7 4l6-4l2 3l9 5l7-3l0 8l-2 12l3-1l1 7l5-2l2 5l-3 6l10 11z",130,248],"12":["M93 71l6 0l5 2l-2 4l5 2l-3 6l-6 4l-4 5l3 3l-1 3l-8 0l0 5l-10 4l-1-3l-6 1l1-2l-5-2l-13 4l-6 1l-2-5l6-6l-2-3l-2 1l-1-5l-6 4l-7 0l-15 11l-1-13l3 0l1-4l7-5l-6 2l0-4l5-5l-7 2l1-10l3-6l-5 4l-7 3l-2-2l2-6l5-5l-10 0l1-6l-7-1l1-6l4-8l5 0l5-2l-2-2l6-3l5 2l7-2l4-3l4 2l2-3l3 4l1-6l-5-2l0-5l2 1l15-12l1 4l9-4l-2 2l3-1l1 4l2-3l8 4l3 4l10 2l0 4l-5 5l4 4l0 3l4 2l0 4l4-3l2 4l-6 5l6 6l-1 5l-4 4l-4 2l1 2l-2 8z",59,58],"13":["M237 143l4 4l1 6l-4 10l2 5l5 3l2 5l3 1l1 4l2 2l-1 9l2-2l2 6l-1 5l-3 0l-9 0l-5 1l-12 9l-3-3l4-1l6-5l1-3l-8-4l-6 0l-9-6l-5 4l-3-5l-3 4l-6 1l2-6l3 1l2-5l3 0l1-8l6-4l0-3l4-6l4 1l1-6l3-4l4-2l7-8l3 0z",229,178],"14":["M314 344l-4-3l-4-1l-7-12l1-10l-8-1l-1-2l-3-2l-3-3l6-10l6-5l3 1l11-5l2 4l3 0l5-4l-1-8l2-7l11-5l6 5l1 9l-3 3l0 5l4 1l0 3l-2 7l4 10l7 5l-4 7l2 3l4 1l-9 5l-2-3l-8 3l-6-1l-13 10z",320,311],"15":["M282 72l1-5l-4 0l2-3l7 0l-2-4l4-6l-1-3l9-5l1-5l4-3l0-4l7-4l5-1l8 2l2 2l-4 7l5 4l0-4l16 8l8-1l1 2l-5 4l-2 6l-5 2l-1 3l-4 0l-8 12l1 3l-3 4l0 9l4 4l-5 7l-7-1l-10-4l-3-3l4-5l5 0l-1-3l-7-2l-1-4l-4-2l-3 1l-1-4l-3 1l-10-5z",314,63],"16":["M255 45l-2-1l0-7l-5-2l-6 3l-2-5l5-3l5 0l2-4l5-1l4-3l8-1l2 3l8 1l4 3l9 2l11-3l5-3l2 6l-7 4l0 4l-4 3l-1 5l-9 5l1 3l-4 6l2 4l-7 0l-2 3l4 0l-1 5l-9 1l-2-2l1-4l-4-2l-2 4l-2-5l-7-6l-4 0l1-5l-5 1l-2-2l2-4l6 3l4-3l-2-2l-1-1l-1 0z",274,43],"17":["M264 64l2 5l2-4l4 2l-1 4l2 2l9-1l10 5l3-1l1 4l3-1l4 2l1 4l7 2l1 3l-5 0l-4 5l3 3l0 1l-1 1l-5 3l-5-3l-2-5l-5-1l-2-3l-4 0l-6 8l-7-1l2-4l-4-1l0 3l-5 1l-1-3l-4 0l-4-6l2-3l-1-7l3-3l-4-5l2-6l9 0z",278,84],"18":["M161 421h4v4h-4z",163,423],"19":["M259 453h4v4h-4z",261,455],"08":["M207 293l-8-3l-10-9l-6-3l-1-3l-7-3l3-1l3-7l3-2l-4-3l-1-4l4 1l-1-3l3-6l6 2l-4-8l3-7l-3 2l-5 2l-2-1l-1 0l-10-11l3-6l-2-5l-5 2l-1-7l-3 1l2-12l8 1l5-4l1 3l12-9l1 3l4 0l6-1l3-4l3 5l5-4l9 6l6 0l8 4l-1 3l-6 5l-4 1l3 3l12-9l5-1l9 0l3 0l1-5l-2-6l-2 2l1-9l-2-2l-1-4l-3-1l-2-5l-5-3l-2-5l4-10l-1-6l-4-4l5-3l0-2l6 0l2-3l6 2l8-3l0 3l9 2l9 9l4 0l8-3l3 3l0-4l4-2l6 5l8 7l0 4l3 3l0 7l-2 7l-3-2l-1 6l-5 5l11 11l4-1l0 3l3 7l8 0l1 2l-2 1l-1 8l-4 7l-2-1l-5 7l0 8l6 4l7 2l-4 13l5 7l8-1l1 8l1 5l-5 2l-6-5l-11 5l-2 7l1 8l-5 4l-3 0l-2-4l-11 5l-3-1l-6 5l-6 10l-3-1l-5-2l4-6l0-5l-1-6l-4-1l0-4l-8-2l-10 6l-2-3l-3 2l-10-2l-4 4l-4-3l-2 3l-7-1l-2 2l-6 1l-10-2l-1 3z",258,227],"01":["M167 401l-3 4l-1 4l-3-1l0 6l-8 3l-1-2l-6-2l-5-5l-5 0l-7-12l-1-9l-5-2l-4-6l4-4l-6-9l-9-6l-12-6l-10-1l-6 1l-2-16l-3-3l4-11l5-3l2-9l11-2l3-10l5 2l-1 3l8 1l2 4l4 0l3-2l4 4l5 2l3-2l6-1l2-7l3-2l6-1l-2 3l2 3l4-3l3-7l-2-3l0-6l6-5l2-3l8-5l0-2l5-1l7 3l1 3l6 3l10 9l8 3l1-3l10 2l6-1l2-2l7 1l2-3l4 3l4-4l10 2l3-2l2 3l10-6l8 2l0 4l4 1l1 6l0 5l-4 6l5 2l3 1l3 3l3 2l1 2l8 1l-1 10l7 12l4 1l4 3l-6 8l-4 15l-5 3l0 3l-5 5l-2 1l-6-6l-10 1l-3 6l-9 0l-3-3l-8 0l-8 1l-3 2l-8-2l-7 0l-7 1l-5-1l-7 2l-6-1l-5 7l-5 4l-4 2l-5-2l-13 5l-3 6z",194,340],"07":["M117 136l12-15l-5-5l-10-1l1-10l-1-4l-6 1l-5-3l0 2l-7-1l1-3l-3-3l4-5l6-4l3-6l-5-2l2-4l-5-2l-6 0l2-8l-1-2l4-2l4-4l1-5l11 0l8-8l5 3l6-4l5 1l5 5l3 0l2-4l9 1l5-3l6 0l11-8l5 3l0 4l4 4l7 0l4-2l5 5l4 1l2 7l5 3l1 0l2-4l0 3l7-1l0-7l-4 1l-2-4l5-5l4 0l4-5l10 2l6-3l5 2l0 7l2 1l1 0l1 1l2 2l-4 3l-6-3l-2 4l2 2l5-1l-1 5l4 0l7 6l-9 0l-2 6l4 5l-3 3l1 7l-2 3l4 6l4 0l1 3l5-1l0-3l4 1l-2 4l7 1l6-8l4 0l2 3l5 1l2 5l5 3l5-3l2 8l-2 2l3 3l-5 7l-3 0l2 10l-4 1l-3-3l-3 7l1 7l4 2l0 4l-3-3l-8 3l-4 0l-9-9l-9-2l0-3l-8 3l-6-2l-2 3l-6 0l0 2l-5 3l-3 0l-7 8l-4 2l-3 4l-1 6l-4-1l-4 6l0 3l-6 4l-1 8l-3 0l-2 5l-3-1l-2 6l-4 0l-1-3l-12 9l-1-3l-5 4l-8-1l0-8l-7 3l-9-5l-2-3l-6 4l-7-4l2-2l-6-5l-5 2l-2 2l-6 3l-2 4l-7 2l-5-2l4-5l-3-4l2-3l-2-3l2-5l-1-5l0-7l-4-8l4 0l2-6l5-6l4 0l3-2zM264 59l1-3l10 2l0 3l3 3l-10-1l-4-4z",186,112],"04":["M438 264l0 3l-8-4l1-3l5-6l7-2l4 4l-4 5l-5 3zM437 277l0-4l2-2l3 3l-5 3zM487 229l-3 5l-3-5l-3 1l-1-4l9-6l6-6l9-5l7-1l1 9l4 2l4-3l5 2l0 5l-7 8l-3 8l-7 5l-3-5l-8 0l-2-6l1-2l-5-3l-1 1zM550 212l-8-4l-6 1l0-7l14 0l4 3l2 6l-1 4l-5-3z",501,225],"09":["M402 177l-5-5l-3 0l-1-4l-5-2l4-5l-1-3l1-7l-2-3l0-4l3-1l3-6l0-4l-2-3l1-4l4-3l-1-3l-3 0l-1-5l12-10l-2-3l4-4l1-9l3-9l-3-8l3-6l-4-4l0-8l2-1l9 3l7 1l2 4l8-1l5 11l-1 4l11-3l9 2l3 6l4-4l6-1l8 4l9 1l-1-2l9-5l7 0l5 3l0 3l6 2l-2 4l-4-1l-2 3l0 4l3 4l0 9l-6 6l-11 7l-13 5l-8 5l-5 9l-20 5l-15 4l-4 4l-8 0l-12 13l7 4l-5 5l-6 1l-3 5z",443,109],"02":["M307 184l5-5l1-6l3 2l2-7l0-7l-3-3l0-4l-8-7l-6-5l-4 2l-4-2l-1-7l3-7l3 3l4-1l-2-10l3 0l5-7l-3-3l2-2l-2-8l1-1l0-1l10 4l7 1l5-7l-4-4l0-9l3-4l-1-3l8-12l4 0l1-3l5-2l2-6l5-4l0 2l8 5l6 0l3-3l13 9l7-3l5 4l2-3l3 2l10 0l4 4l-3 6l3 8l-3 9l-1 9l-4 4l2 3l-12 10l1 5l3 0l1 3l-4 3l-1 4l2 3l0 4l-3 6l-3 1l0 4l2 3l-1 7l1 3l-4 5l-5 2l-10-5l-2 5l-6 2l4 2l1 7l-3 2l2 3l-8 9l-2-2l-3 10l-6 2l-4 4l2 4l-4 1l-3-6l-7 0l-1-2l4-3l-5-2l-5-5l-1 4l-4-1l0-3l-4 1l-11-11z",354,124],"03":["M94 16l4-1l5 1l21-1l3-1l5 2l6-2l5-4l8 6l9 0l5 1l3 3l12 1l11 3l6 0l0 6l-4-1l-5 3l0 3l-4 1l-5-3l-11 8l-6 0l-5 3l-9-1l-2 4l-3 0l-5-5l-5-1l-6 4l-5-3l-8 8l-11 0l-6-6l6-5l-2-4l-4 3l0-4l-4-2l0-3l-4-4l5-5l0-4z",137,30],"06":["M184 36l4-1l0-3l5-3l4 1l0-6l10 1l19-6l3 2l5-3l7 3l0 2l9 1l2 2l-2 4l-5 0l-5 3l2 5l-10-2l-4 5l-4 0l-5 5l2 4l4-1l0 7l-7 1l0-3l-2 4l-1 0l-5-3l-2-7l-4-1l-5-5l-4 2l-7 0l-4-4l0-4z",217,35],"05":["M125 501l-2 7l-7 4l-5-3l-5-7l1-5l5-4l0-3l7 0l2 1l3-3l-1 7l2 6zM166 495l-5-2l7-3l4-4l1-6l4-8l4-10l-1-2l6-3l1 2l1 7l-1 6l0 5l-3 8l-12 4l-6 6zM193 449l-3 3l-4 0l3-9l8-6l4 0l2-5l2 2l-3 11l-9 4zM20 514l-1 2l-7-3l10-7l1 2l-3 6zM22 466l-4-10l3-4l6 1l2 5l-1 7l-3 8l-3-7zM46 493l-1-3l3-4l6 4l1 3l-6 4l-3-4zM74 497l-3-2l-5-8l-4-8l17-4l7-8l7-1l2 2l-5 4l-5 7l-3 11l-5 6l-3 1z",77,482]}};

/* ---------- viñetas ----------
   Cada función monta su dibujo en g (cuadro de 600 x 600) y devuelve dibuja(t).
   t = 0 es el primer paso del capítulo ya asentado, 1 el segundo... y -1..0 la entrada.
   c.p = partido elegido por quien mira. */

function vPortada(g,c){
  const atras=[G(g),G(g)],n=atras.map((h,i)=>{
    R(h,-135,-180,270,360);X(h,0,-140,'CONGRESO',22);D(h,'M-110 -124H110');
    const e=X(h,0,-78,'',46,{c:'sis-tm'});
    D(h,[0,1,2,3,4].map(j=>`M-110 ${-30+j*40}H${[90,60,100,40,80][j]}`).join(''),'no',{class:'sis-s sis-fina'});return e});
  return t=>{
    const o=Object.keys(PA).slice(0,3).filter(q=>q!==c.p),u=k(t,.05,.6);
    n.forEach((e,i)=>txt(e,PA[o[i]].n));
    tf(atras[0],lerp(205,60,u),lerp(318,520,u),1,lerp(-13,-40,u));tf(atras[1],lerp(398,560,u),lerp(322,540,u),1,lerp(11,38,u));
    atras.forEach(h=>op(h,1-kl(t,.3,.6)));
  };
}

function vUrna(g){
  R(g,24,520,552,20);D(g,'M44 540V600H556V540Z','h1');
  const U=G(g),a=urna(U,165,520,220,210),b=urna(U,435,520,220,210);
  [[-50,-34,12],[38,-30,-9],[-8,-72,4],[62,-78,24],[-66,-84,-18]].forEach(q=>{sobre(a.pila,q[0],q[1],78,50,q[2]);sobre(b.pila,-q[0],q[1],78,50,-q[2]*1.4)});
  const pl=(x,s)=>{R(U,x-86,550,172,38);X(U,x,577,s,24)};pl(165,'CONGRESO');pl(435,'SENADO');
  const v2=G(g);sobre(v2,0,0,130,86,0,'voto');
  return t=>{
    op(U,1-.8*k(t,.1,.5)+.8*k(t,1.05,1.35));
    const e=k(t,-.6,-.05),cae=k(t,1.55,1.9),mete=k(t,1.4,1.62);
    tf(v2,435,lerp(-80,170,e)+lerp(0,80,mete)+lerp(0,205,cae),1-.16*cae,lerp(5,-8,cae));
    op(v2,e*(1-.8*k(t,.1,.5)+.8*k(t,1.05,1.35)));
  };
}

const COLX={lunes:200,martes:310,jueves:420,viernes:528};
function vRecuento(g,c){
  /* a) la mesa */
  const A=G(g);R(A,60,44,480,250);X(A,86,82,'ACTA DE LA MESA',22,{a:'start'});D(A,'M86 94H514');
  const pal={lunes:14,martes:11,jueves:7,viernes:4},ps=Object.keys(pal),rx=(i)=>232+Math.floor(i/5)*66+(i%5)*11;
  const mar=[];ps.forEach((q,f)=>{const y=134+f*44;X(A,86,y+8,PA[q].n,24,{a:'start',c:'sis-ts'});
    for(let i=0;i<pal[q];i++)mar.push([q,i,D(A,`M${rx(i)} ${y-15}V${y+15}`,'no',{class:'sis-s sis-gorda'}),(f*3+i*4)/64])});
  busto(A,150,470,1.75,'h2',{pelo:1});busto(A,300,470,1.75,'ink');busto(A,450,470,1.75,'dots');
  R(A,30,470,540,22);D(A,'M50 492V600H550V492Z','h1');
  [[110,466,8],[205,464,-6],[395,466,4],[500,463,-9]].forEach(q=>hoja(A,q[0],q[1]+16,54,14,1));
  R(A,238,520,124,40);X(A,300,548,'MESA',24);
  /* b) el mapa */
  const id='sis-c'+(++uid);E('rect',{x:1,y:1,width:598,height:598},E('clipPath',{id},g));const BB=G(g);BB.setAttribute('clip-path',`url(#${id})`);
  const B=G(BB),M=mapa(B,20,46,1,'p');const ej=D(B,MAPA.p['13'][0],'h1',{transform:'translate(20 46)'});
  /* c) barras y filtro del 3 % */
  const S=G(g),bs=['lunes','martes','jueves','viernes','domingo'],esc=7.4,x0=186;
  X(S,40,64,'100.000 votos',26,{a:'start',c:'sis-ts'});X(S,40,94,'Provincia de ejemplo',22,{a:'start',c:'sis-tl'});
  const fil=bs.map((q,i)=>{const h=G(S),y=134+i*84;X(h,x0-14,y+30,PA[q].n,24,{a:'end'});
    const r=R(h,x0,y,PA[q].v/1000*esc,44,PA[q].f),n=X(h,x0+PA[q].v/1000*esc+(q==='domingo'?24:12),y+31,PA[q].v/1000+' %',24,{a:'start',c:'sis-ts'});return{h,r,n,q,y}});
  const x3=x0+3*esc,lin=LT(S,`M${x3} 116V566`,{class:'sis-s sis-marca'}),l3=X(S,x3+8,590,'mínimo: 3 %',24,{a:'start',c:'sis-tv'});
  const tach=aspa(S,x0+7,134+4*84+22,1.7);
  /* d) la tabla de D'Hondt */
  const H=G(g),div=[1,2,3],cel=[];
  X(H,40,74,'5 escaños para repartir',26,{a:'start',c:'sis-ts'});
  ['lunes','martes','jueves','viernes'].forEach(q=>{X(H,COLX[q],140,PA[q].n,24)});D(H,'M36 158H580');D(H,'M36 163H580','no',{class:'sis-s sis-fina'});
  div.forEach((d,f)=>{const y=226+f*104,h=G(H);X(h,46,y,'÷ '+d,26,{a:'start',c:'sis-tl'});if(f<2)D(h,`M36 ${y+44}H580`,'no',{class:'sis-s sis-fina',opacity:.4});
    ['lunes','martes','jueves','viernes'].forEach(q=>X(h,COLX[q],y,mil(Math.floor(PA[q].v/d)),26,{c:'sis-ts'}));cel.push(h)});
  const gana=[['lunes',0],['martes',0],['lunes',1],['jueves',0],['martes',1]].map(([q,f],i)=>{const y=226+f*104,h=G(H);
    E('rect',{x:COLX[q]-50,y:y-34,width:100,height:58,fill:'none',class:'sis-s sis-gorda'},h);C(h,COLX[q]-50,y-34,15,'ink');X(h,COLX[q]-50,y-26,i+1,22,{c:'sis-tb'});return h});
  X(H,40,560,'Los cinco números más altos ganan.',24,{a:'start',c:'sis-tl'});
  /* e) cinco sillas */
  const Z=G(g),sil=['lunes','martes','lunes','jueves','martes'].map((q,i)=>{const h=G(Z),x=78+i*111;silla(h,x,290,1.05,PA[q].f);X(h,x,360,PA[q].n,24);X(h,x,184,(i+1)+'.º',24,{c:'sis-tl'});return h});
  X(Z,300,100,'Los 5 escaños de la provincia',26,{c:'sis-ts'});
  const fu=G(Z);D(fu,'M60 430H540','no',{class:'sis-s sis-fina'});X(fu,300,478,'Viernes: 8.000 votos, 0 escaños',24,{c:'sis-tl'});X(fu,300,518,'Domingo: no llegó al 3 %',24,{c:'sis-tl'});
  return t=>{
    op(A,1-kl(t,.06,.26));mar.forEach(([q,i,e,d])=>{const mio=q===c.p&&i===pal[q]-1;op(e,mio?0:kl(t,-.5+d*.45,-.45+d*.45))});
    op(BB,k(t,.24,.5)*(1-kl(t,1.25,1.5)));op(ej,k(t,.7,.95));
    const z=k(t,1.05,1.5),q=M.en('13');tf(B,q[0]*(1-lerp(1,2.6,z)),q[1]*(1-lerp(1,2.6,z)),lerp(1,2.6,z));
    op(S,k(t,1.35,1.6)*(1-kl(t,2.1,2.4)));
    fil.forEach((f,i)=>{const u=k(t,1.4+i*.05,1.72+i*.05);at(f.r,'width',Math.max(.1,PA[f.q].v/1000*esc*u).toFixed(1));op(f.n,kl(u,.8,1))});
    traza(lin,k(t,1.72,1.88));op(l3,k(t,1.8,1.9));traza(tach,k(t,1.9,2));op(fil[4].h,1-.65*k(t,1.88,1.98));
    op(H,k(t,2.3,2.5)*(1-kl(t,3.15,3.4)));cel.forEach((h,i)=>op(h,k(t,2.4+i*.1,2.5+i*.1)));
    gana.forEach((h,i)=>{const u=kl(t,2.66+i*.065,2.74+i*.065);op(h,u)});
    op(Z,kl(t,3.3,3.5));sil.forEach((h,i)=>{const u=k(t,3.4+i*.06,3.62+i*.06);op(h,u);tf(h,0,lerp(40,0,u))});op(fu,k(t,3.8,3.95));
  };
}

/* los 350 escaños, por bloques */
const CX=300,CY=432,HEMI=escanos(350,9,116,264);
let corte=0;const BLO=['lunes','martes','jueves','viernes','otros'].map(q=>{const s=HEMI.slice(corte,corte+=PA[q].s);return{q,s}});
const asiento=p=>{const b=BLO.find(z=>z.q===p).s,m=b[Math.floor(b.length/2)].a;return b.filter(s=>s.f===6).reduce((x,s)=>Math.abs(s.a-m)<Math.abs(x.a-m)?s:x)};
function vCongreso(g,c){
  const id='sis-c'+(++uid),cp=E('clipPath',{id},g),cr=E('rect',{x:-900,y:-9,width:1800,height:900},cp);
  const H=G(g),hh=G(H,CX,CY);hh.setAttribute('clip-path',`url(#${id})`);
  BLO.forEach(b=>D(hh,b.s.map(s=>punto(s.x,s.y,5.9)).join(''),PA[b.q].f,{class:'sis-s sis-fina'}));
  D(g,`M0 ${CY+16}H600`);
  const n=X(H,CX,CY-22,'350',84,{c:'sis-tm'}),nb=X(H,CX,CY+4,'escaños',22,{c:'sis-tl'});
  const ley=G(g);BLO.forEach((b,i)=>{const x=[34,228,412,130,330][i],y=i<3?500:552;C(ley,x+9,y-8,9,PA[b.q].f);X(ley,x+28,y,`${PA[b.q].n} ${PA[b.q].s}`,24,{a:'start'})});
  const T3=[['Aprueba','las leyes'],['Elige a quien','preside'],['Vigila al','Gobierno']].map((s,i)=>{const h=G(g),x=104+i*196;
    X(h,x,502,i+1,34,{c:'sis-ts sis-tv'});X(h,x,540,s[0],24);X(h,x,570,s[1],24);if(i)D(h,`M${x-98} 476V580`,'no',{class:'sis-s sis-fina'});return h});
  const arco=(a,b,r)=>{const p=q=>`${(CX+r*Math.cos(rad(q))).toFixed(1)} ${(CY-r*Math.sin(rad(q))).toFixed(1)}`;return`M${p(a)}A${r} ${r} 0 0 1 ${p(b)}`},g176=180-180*176/350,g130=180-180*130/350;
  const a1=LT(g,arco(180,g130,280),{class:'sis-s sis-gorda'}),a2=LT(g,arco(180,g176,294),{class:'sis-s sis-marca'}),tk=D(g,`M${CX+103*Math.cos(rad(g176))} ${CY-103*Math.sin(rad(g176))}L${CX+306*Math.cos(rad(g176))} ${CY-306*Math.sin(rad(g176))}`,'no',{class:'sis-s sis-marca'});
  const e176=X(g,CX+14,118,'176: la mitad más uno',24,{a:'start',c:'sis-tv'}),e130=X(g,28,150,'Lunes: 130',24,{a:'start'});
  return t=>{
    at(cr,'transform',`rotate(${(180*k(t,-.55,-.05)).toFixed(1)})`);
    op(H,t>-.56?1:0);const m=k(t,1.2,1.7);txt(n,m>.5?'176':'350');txt(nb,m>.5?'para la mayoría':'escaños');op(n,Math.abs(m-.5)*2*k(t,-.4,-.1));op(nb,Math.abs(m-.5)*2*k(t,-.4,-.1));
    op(ley,k(t,-.25,0)*(1-k(t,.15,.4))+k(t,1.3,1.55));
    T3.forEach((h,i)=>op(h,k(t,.4+i*.17,.6+i*.17)*(1-kl(t,1.08,1.25))));
    traza(a1,k(t,1.4,1.62));op(e130,k(t,1.55,1.68));traza(a2,k(t,1.62,1.88));op(tk,k(t,1.82,1.92));op(e176,k(t,1.85,1.97));
  };
}

const ISLAS={'35':5,'38':6,'07':6,'51':2,'52':2};
const PTS4=(()=>{const o={};for(const id in MAPA_P()){if(id==='54')continue;const[,x,y]=MAPA.p[id],n=ISLAS[id]||4;o[id]=[...Array(n)].map((_,i)=>n>4?[x-9+(i%3)*9,y-5+Math.floor(i/3)*10]:n<4?[x+i*9-2,y+9]:[x-5+(i%2)*10,y-5+Math.floor(i/2)*10])}return o})();
function MAPA_P(){return MAPA.p}
function vSenado(g){
  const lap=G(g);D(lap,'M0 0L14 -30L150 -166L166 -150L30 -14Z','bg');D(lap,'M0 0L14 -30L30 -14Z','ink');D(lap,'M134 -150L150 -134');
  const B=G(g);mapa(B,20,16,1,'p');
  const mio=PTS4['13'][0];let d='';for(const id in PTS4)PTS4[id].forEach(q=>{if(q!==mio)d+=punto(q[0]+20,q[1]+16,4)});
  const pts=D(B,d,'ink',{class:''});
  let e='';for(const id in MAPA.c){if(+id>17)continue;const[,x,y]=MAPA.c[id];e+=punto(x+34,y+16+(id==='05'?-14:16),6)}
  const des=D(B,e,'bg');
  const l1=G(B),l2=G(B);D(l1,punto(240,540,5),'ink',{class:''});X(l1,254,548,'los eligen los votantes',22,{a:'start'});D(l2,punto(240,572,6),'bg');X(l2,254,580,'los designa cada comunidad',22,{a:'start'});
  const Q=G(g);X(Q,300,66,'EL SENADO',30);D(Q,'M40 88H560');D(Q,'M40 93H560','no',{class:'sis-s sis-fina'});
  const lh=hoja(Q,146,330,204,320,9,{t:'LEY',z:32}),lupa=G(Q);C(lupa,0,0,50,'no',{class:'sis-s sis-gorda'});D(lupa,'M36 36L84 84','no',{class:'sis-s sis-mango'});
  const col=[['PUEDE',['revisar las leyes','proponer cambios','frenarlas un tiempo'],1],['NO PUEDE',['elegir a quien preside','echar al Gobierno'],0]];
  const it=[];let y=172;col.forEach(([h,l,s])=>{X(Q,290,y,h,26,{a:'start'});y+=50;l.forEach(x=>{const w=G(Q);X(w,322,y,x,27,{a:'start',c:'sis-ts'});it.push([w,(s?tic:aspa)(Q,300,y-9,.9)]);y+=48});y+=36});
  return t=>{
    const m=k(t,-.35,0);op(lap,k(t,-.4,-.3)*(1-kl(t,.05,.2)));
    const paso=[[232,214],[232,322],[412,268]],i=Math.min(2,Math.floor(m*3)),q=paso[i];tf(lap,lerp(480,q[0],k(t,-.45,-.32))+Math.sin(m*40)*5,q[1]+Math.cos(m*40)*4);
    op(B,k(t,.35,.6)*(1-kl(t,1.1,1.35)));op(pts,k(t,.5,.75));op(des,k(t,.8,.95));op(l1,k(t,.6,.75));op(l2,k(t,.82,.97));
    op(Q,k(t,1.3,1.55));const v=kl(t,1.45,2);tf(lupa,152+32*Math.sin(v*6.3),lerp(250,430,v));
    it.forEach(([w,l],i)=>{op(w,k(t,1.5+i*.08,1.62+i*.08));traza(l,k(t,1.58+i*.08,1.7+i*.08))});
  };
}

const VOT=[['SÍ',['lunes','viernes']],['NO',['martes','jueves']],['ABSTENCIÓN',['otros']]],VX=[130,300,470],VK=1.95,VB=496;
const enTablero=p=>{let y=VB;const i=VOT.findIndex(v=>v[1].includes(p));for(const q of VOT[i][1]){if(q===p)return{x:VX[i],y:y-PA[q].s*VK/2};y-=PA[q].s*VK}};
function vInvestidura(g,c){
  /* a) consultas */
  const A=G(g);D(A,'M0 500H600');corona(A,128,196,1);X(A,128,250,'Jefe del Estado',24);
  const rey=persona(A,128,500,1.45,'bg');D(rey.g,'M-17 -110L15 -56','no',{class:'sis-s sis-banda'});
  const cola=['lunes','martes','jueves','viernes'].map((q,i)=>{const h=G(A),x=290+i*82;persona(h,x,500,1.12,PA[q].f,{pelo:i%2});X(h,x,540,PA[q].n,22,{});return h});
  X(A,413,574,'Representantes de los partidos',22,{c:'sis-tl'});
  const prop=G(A);hoja(prop,0,0,200,124,2,{t:'Propuesta',z:24});
  /* b y c) tablero de votación */
  const B=G(g);D(B,`M40 ${VB}H560`);
  const cols=VOT.map(([s,l],i)=>{const h=G(B),bl=G(h);let y=0;l.forEach(q=>{R(bl,VX[i]-55,-y-PA[q].s*VK,110,PA[q].s*VK,PA[q].f);y+=PA[q].s*VK});
    X(h,VX[i],VB+34,s,24);X(h,VX[i],VB+76,l.reduce((a,q)=>a+PA[q].s,0),40,{c:'sis-tm'});return bl});
  const y176=VB-176*VK,l176=LT(B,`M40 ${y176}H560`,{class:'sis-s sis-marca'}),e176=X(B,560,y176-12,'hacen falta 176',24,{a:'end',c:'sis-tv'});
  const s1=sello(g,466,290,'NO LLEGA',31),s2=sello(g,470,344,'ELEGIDA',33);
  const cmp=LT(B,`M185 ${VB-168*VK}H380M355 ${VB-154*VK}H380M380 ${VB-168*VK-8}V${VB-154*VK+8}`,{class:'sis-s sis-marca'}),cmpt=G(B);X(cmpt,396,VB-161*VK+2,'más síes',26,{a:'start',c:'sis-tv'});X(cmpt,396,VB-161*VK+32,'que noes',26,{a:'start',c:'sis-tv'});
  const rel=G(g,92,70);C(rel,0,0,40);const ag=D(rel,'M0 0V-28','no',{class:'sis-s sis-gorda'}),ah=D(rel,'M0 0H18','no',{class:'sis-s sis-gorda'});X(rel,56,9,'48 horas después',26,{a:'start'});
  /* d) dos meses */
  const Q=G(g),mes=[0,1].map(m=>{const h=G(Q,60+m*260,40);R(h,0,0,220,216);R(h,0,0,220,40,'ink');X(h,110,29,'MES '+(m+1),24,{c:'sis-tb'});const cs=[];
    for(let i=0;i<30;i++){const x=20+(i%6)*30.5,y=54+Math.floor(i/6)*31;D(h,`M${x} ${y}h26v26h-26z`,'no',{class:'sis-s sis-fina'});cs.push(D(h,`M${x+4} ${y+4}l18 18m0 -18l-18 18`,'no',{class:'sis-s sis-fina'}))}return cs});
  const fl=flecha(Q,300,276,300,322),u2=urna(Q,300,560,190,150);[[-34,-30,10],[30,-26,-12],[4,-56,3]].forEach(q=>sobre(u2.pila,q[0],q[1],66,42,q[2]));
  const fl2=flecha(Q,120,300,190,430,.25);X(Q,24,470,'otra vez',24,{a:'start',c:'sis-tl'});X(Q,24,500,'a votar',24,{a:'start',c:'sis-tl'});
  return t=>{
    op(A,1-kl(t,.1,.35));cola.forEach((h,i)=>{const u=k(t,-.55+i*.06,-.25+i*.06);op(h,u);tf(h,lerp(60,0,u),0)});
    const pu=k(t,-.2,0);op(prop,pu);tf(prop,lerp(200,452,pu),lerp(360,190,pu),lerp(.3,1.1,pu),lerp(-20,4,pu));
    op(B,k(t,.3,.5)*(1-kl(t,2.1,2.35)));cols.forEach((e,i)=>tf(e,0,VB,1)||at(e,'transform',`translate(0 ${VB})scale(1 ${Math.max(.001,k(t,.4+i*.05,.8+i*.05)).toFixed(3)})`));
    traza(l176,k(t,.62,.82));op(e176,k(t,.74,.86)*(1-k(t,1.2,1.4)));at(l176,'opacity',1-k(t,1.2,1.4));
    s1(kl(t,.86,.97)*(1-kl(t,1.08,1.2)));traza(cmp,k(t,1.5,1.72));op(cmpt,k(t,1.62,1.75));s2(kl(t,1.84,1.96)*(1-kl(t,2.08,2.3)));
    op(rel,k(t,1.1,1.25)*(1-kl(t,2.1,2.35)));const h=k(t,1.2,1.7);at(ag,'transform',`rotate(${(1440*h).toFixed(0)})`);at(ah,'transform',`rotate(${(1440*h/12+60).toFixed(0)})`);
    op(Q,k(t,2.3,2.5));mes.forEach((cs,m)=>cs.forEach((e,i)=>op(e,t>2.45+(m*30+i)*.0058?1:0)));fl(k(t,2.8,2.92));fl2(k(t,2.86,3));
  };
}

const HG=[300,150,88]; // hemiciclo pequeño que preside el capítulo del Gobierno
function vGobierno(g){
  const H=G(g),hm=mini(H,0,0,HG[2],5,60);const hl=X(H,0,38,'CONGRESO',22);
  /* a) el consejo de ministros */
  const A=G(g);const lin=LT(A,'M300 200V262',{class:'sis-s sis-marca'}),cf=X(A,314,240,'confianza',24,{a:'start',c:'sis-tv'});
  const fs=['h2','dots','bg','h1'],mi=[];[-1,1].forEach(s=>{for(let i=0;i<4;i++){const h=G(A);busto(h,300+s*(90+i*53),462,.98,fs[(i+(s>0?2:0))%4],{pelo:(i+(s>0))%2});mi.push([h,i])}});
  const pr=persona(A,300,512,1.42,'ink',{pelo:1});
  R(A,14,462,572,24);D(A,'M34 486V600H566V486Z','h1');R(A,148,516,304,42);X(A,300,545,'CONSEJO DE MINISTROS',22);
  /* b) puertas de ministerio */
  const B=G(g),ps=[['Hacienda','impuestos'],['Interior','policía, DNI'],['Defensa','ejército'],['Exteriores','embajadas'],['Trabajo','empleo'],['Educación','becas, títulos']];
  D(B,'M8 214L300 172L592 214Z','bg');D(B,'M130 208L300 184L470 208Z','h1');R(B,20,214,560,16);R(B,30,230,540,356);R(B,14,586,572,14);
  const pu=ps.map((q,i)=>{const x=122+(i%3)*178,y=250+Math.floor(i/3)*170,h=G(B);
    R(h,x-40,y,80,86,'ink');const hoj=G(h);R(hoj,0,0,40,86);R(hoj,8,10,24,26,'h1');R(hoj,8,46,24,30,'h1');const ho2=G(h);R(ho2,-40,0,40,86);R(ho2,-32,10,24,26,'h1');R(ho2,-32,46,24,30,'h1');
    D(h,`M${x-46} ${y}V${y-8}H${x+46}V${y}Z`,'bg');X(h,x,y+114,q[0],24);X(h,x,y+140,q[1],22,{c:'sis-tl'});return{hoj,ho2,x,y}});
  /* c) de la ley a tu vida */
  const Q=G(g);D(Q,'M0 520H600');const pal=palacio(Q,300,520,190,160,5,2),tu=persona(Q,520,520,1.25,'bg');const h3=mini(Q,96,520,74,4,44);
  [['El Congreso','decide',96],['El Gobierno','aplica',300],['Tú','lo notas',520]].forEach(q=>{X(Q,q[2],556,q[0],24);X(Q,q[2],584,q[1],24,{c:'sis-ts sis-it'})});
  const f1=flecha(Q,130,400,212,330,-.3),f2=flecha(Q,388,330,470,350,-.3);const lj=G(Q);hoja(lj,0,0,86,112,5,{t:'LEY',z:22});
  const cos=['beca','pensión','DNI','permiso'].map((s,i)=>{const h=G(Q),w=s.length*13+30;R(h,-w/2,-20,w,38);X(h,0,7,s,24);return h});
  return t=>{
    const z=k(t,.1,.5);op(H,1-kl(t,1.1,1.3));tf(H,HG[0],lerp(HG[1],118,z),lerp(1,.86,z));
    op(A,1-kl(t,.08,.3));traza(lin,k(t,-.35,-.15));op(cf,k(t,-.2,-.05));mi.forEach(([h,i])=>{const u=k(t,-.42+i*.07,-.22+i*.07);op(h,u);tf(h,0,lerp(70,0,u))});
    op(B,k(t,.25,.5)*(1-kl(t,1.1,1.35)));pu.forEach((q,i)=>{const u=k(t,.5+i*.07,.7+i*.07),s=lerp(1,.24,u);at(q.hoj,'transform',`translate(${q.x-40} ${q.y})scale(${s} 1)`);at(q.ho2,'transform',`translate(${q.x+40} ${q.y})scale(${s} 1)`)});
    op(Q,k(t,1.3,1.5));f1(k(t,1.5,1.65));f2(k(t,1.68,1.82));const m=k(t,1.42,1.62);tf(lj,lerp(96,300,m),lerp(330,240,m)-60*Math.sin(m*3.14),1,lerp(-6,3,m));
    cos.forEach((h,i)=>{const u=k(t,1.7+i*.06,1.86+i*.06);op(h,u);tf(h,lerp(330,[428,520,440,540][i],u),lerp(300,[262,196,130,72][i],u),lerp(.5,1,u),[-5,4,3,-4][i])});
  };
}

const PL=[[110,124],[300,124],[490,124],[490,304],[300,304],[110,304],[300,504]]; // casillas del recorrido
function vLey(g,c){
  const via='M110 124H490Q590 124 590 214T490 304H110Q14 304 14 404T110 504H300';
  D(g,via,'no',{class:'sis-s sis-via'});D(g,via,'no',{class:'sis-s sis-via2'});
  const cas=['Propuesta','Debate','Votación','Senado','Decisión','Firma','BOE'].map((s,i)=>{const[x,y]=PL[i],h=G(g,x,y),w=i===6?300:152,al=i===6?160:140;
    R(h,-w/2,-al/2,w,al);if(i<6)X(h,0,al/2-12,s,22);const n=G(h,-w/2,-al/2);C(n,0,0,17,'ink');X(n,0,8,i+1,22,{c:'sis-tb'});return h});
  const h1=hoja(cas[0],0,-16,62,78,4);
  const m2=mini(cas[1],-4,4,52,4,30,4.4),enm=LT(cas[1],'M30 -60q6 -8 12 0t12 0t12 0M44 -48q6 -8 12 0t12 0',{class:'sis-s sis-marca'});
  const b=[R(cas[2],-46,-52,36,82,'ink'),R(cas[2],10,-16,36,46,'bg')];const bt=G(cas[2]);X(bt,-28,-30,'Sí',22,{c:'sis-tb'});X(bt,28,18,'No',22);
  const h4=hoja(cas[3],-12,-16,62,78,4),l4=G(cas[3]);C(l4,0,0,20,'no',{class:'sis-s sis-gorda'});D(l4,'M14 14L34 34','no',{class:'sis-s sis-gorda'});
  const m5=mini(cas[4],0,4,52,4,30,4.4),t5=tic(cas[4],52,-46,1.1);
  corona(cas[5],0,-24,.6);const fir=LT(cas[5],'M-50 18q10 -34 18 -10t14 -4t10 2q12 -24 14 0t16 -6t20 0q8 4 14 -4',{class:'sis-s sis-gorda'});
  const bo=cas[6];X(bo,0,-44,'BOLETÍN OFICIAL DEL ESTADO',17,{c:'sis-tm2'});D(bo,'M-134 -30H134');D(bo,'M-134 -26H134','no',{class:'sis-s sis-fina'});
  D(bo,[0,1,2,3,4].map(i=>`M-134 ${-8+i*17}H-50M50 ${-8+i*17}H134`+(i===2?'':`M-42 ${-8+i*17}H42`)).join(''),'no',{class:'sis-s sis-fina'});
  return t=>{
    cas.forEach((h,i)=>op(h,k(t,-.5+i*.06,-.3+i*.06)));
    op(h1,1);traza(enm,k(t,.55,.9));op(bt,k(t,1.75,1.9));
    at(b[0],'y',(30-82*k(t,1.5,1.85)).toFixed(1));at(b[0],'height',(82*k(t,1.5,1.85)+.1).toFixed(1));at(b[1],'y',(30-46*k(t,1.5,1.85)).toFixed(1));at(b[1],'height',(46*k(t,1.5,1.85)+.1).toFixed(1));
    const u=kl(t,2.4,3);tf(l4,-12+14*Math.sin(u*6.3),lerp(-44,-12,u));traza(t5,k(t,3.65,3.9));traza(fir,k(t,4.25,4.65));
  };
}

function vDecreto(g){
  const A=G(g),pic={G:h=>palacio(h,0,38,92,62,5,2),C:h=>mini(h,0,34,50,4,30,4.2),S:h=>templo(h,0,40,96,76,5),B:h=>{R(h,-38,-44,76,88);X(h,0,-22,'BOE',22,{c:'sis-tm2'});D(h,'M-28 -10H28M-28 4H28M-28 18H28M-28 32H10','no',{class:'sis-s sis-fina'})}};
  const fila=(y,t,l)=>{X(A,30,y-92,t,30,{a:'start',c:'sis-ts'});const n=l.length,ps=l.map(([q,s],i)=>{const x=300+(i-(n-1)/2)*(n>3?146:200),h=G(A,x,y);R(h,-64,-60,128,120);pic[q](h);X(h,0,88,s,22);return{h,x}});
    const fl=ps.slice(1).map((q,i)=>flecha(A,ps[i].x+68,y,q.x-68,y));return{ps,fl}};
  const f1=fila(170,'Una ley',[['C','Congreso'],['S','Senado'],['B','Se publica']]),f2=fila(442,'Un decreto-ley',[['G','Gobierno'],['B','Se publica'],['C','Congreso']]);
  D(A,'M30 296H570','no',{class:'sis-s sis-fina'});const ur=X(A,570,350,'URGENTE',26,{a:'end',c:'sis-tv'});
  const B=G(g),cs=[];X(B,300,60,'30 días para votarlo',30,{c:'sis-ts'});
  for(let i=0;i<30;i++){const x=66+(i%10)*47,y=88+Math.floor(i/10)*47;D(B,`M${x} ${y}h42v42h-42z`);cs.push(D(B,`M${x+8} ${y+8}l26 26m0 -26l-26 26`,'no',{class:'sis-s sis-marca'}))}
  mini(B,300,392,110,5,70);
  const sal=[['Más síes','sigue en vigor',110],['No gana el sí','deja de valer',490]].map(([a,b,x],i)=>{const h=G(B);X(h,x,520,a,28);X(h,x,552,b,24,{c:'sis-ts sis-it'});return[h,flecha(B,300+(i?84:-84),424,x,486,i?-.1:.1)]});
  return t=>{
    op(A,1-kl(t,.1,.35));[f1,f2].forEach((f,j)=>{f.ps.forEach((q,i)=>{const u=k(t,-.55+j*.22+i*.07,-.35+j*.22+i*.07);op(q.h,u)});f.fl.forEach((e,i)=>e(k(t,-.42+j*.22+i*.07,-.3+j*.22+i*.07)))});op(ur,k(t,-.2,-.05));
    op(B,k(t,.3,.5));cs.forEach((e,i)=>op(e,t>.45+i*.013?1:0));sal.forEach(([h,f],i)=>{f(k(t,.82,.94));op(h,k(t,.88,1))});
  };
}

function vComunidades(g,c){
  const A=G(g),us=[['Generales','Congreso y Senado'],['Autonómicas','tu comunidad'],['Municipales','tu ayuntamiento'],['Europeas','la Unión Europea']].map((q,i)=>{const h=G(A),x=160+(i%2)*280,y=216+Math.floor(i/2)*290;
    const u=urna(h,x,y,140,112);[[-24,-22,8],[24,-20,-10],[0,-44,4]].forEach(z=>sobre(u.pila,z[0],z[1],52,34,z[2]));X(h,x,y+34,q[0],26);X(h,x,y+62,q[1],22,{c:'sis-tl'});let s=null;if(i){s=G(h);sobre(s,0,0,72,48,0,'voto')}return{h,s,x,y}});
  const B=G(g),M=mapa(B,20,30,1,'c');const pk=[];for(const id in MAPA.c){if(+id>17||id==='08')continue;const[,x,y]=MAPA.c[id],h=G(B,x+20,y+(id==='05'?20:36));mini(h,0,0,19,3,14,2.4);pk.push(h)}
  X(B,380,560,'17 comunidades,',24,{a:'middle'});X(B,380,588,'17 parlamentos',24,{a:'middle'});
  const Q=G(g);D(Q,'M0 530H600');const ay=G(Q,300,530);bandera(ay,0,-392,.9);D(ay,'M-58 -300V-352L0 -392L58 -352V-300Z','bg');C(ay,0,-334,25);D(ay,'M0 -334V-350M0 -334L11 -328','no',{class:'sis-s sis-gorda'});
  R(ay,-190,-300,380,300);R(ay,-202,-308,404,14);for(let i=0;i<5;i++){const x=-152+i*76;D(ay,`M${x-24} 0V-78Q${x-24} -106 ${x} -106Q${x+24} -106 ${x+24} -78V0Z`,'h2');R(ay,x-23,-262,46,112,'bg');R(ay,x-29,-272,58,10)}
  const cj=[-2,-1,0,1,2].map(i=>{const h=G(ay);busto(h,i*76,-150,i?1:1.28,['dots','h2','ink','bg','h1'][i+2],{pelo:i%2});return h});R(ay,-196,-156,392,30);D(ay,[...Array(18)].map((_,i)=>`M${-184+i*21.6} -156V-126`).join(''));
  const vara=LT(Q,'M338 404V292',{class:'sis-s sis-marca'});X(Q,300,574,'AYUNTAMIENTO',24);
  const T=G(g),cl=[['Estado',['pensiones','DNI','ejército','aeropuertos']],['Comunidad',['hospitales','colegios','servicios','sociales']],['Municipio',['basura','agua','alumbrado','policía local']]];
  const its=[];cl.forEach(([h,l],i)=>{const x=104+i*196;X(T,x,70,h,28,{c:'sis-ts'});D(T,`M${x-86} 88H${x+86}`,'no',{class:'sis-s sis-gorda'});if(i)D(T,`M${x-98} 44V430`,'no',{class:'sis-s sis-fina'});
    l.forEach((s,j)=>{const w=G(T);if(s==='sociales')return;const dos=s==='servicios';R(w,-82,-26,164,dos?80:52);X(w,0,8,dos?'servicios':s,24);if(dos)X(w,0,36,'sociales',24);its.push([w,x,132+j*72,i+j*3])})});
  const cm=G(T);R(cm,20,452,560,92,'h1');R(cm,40,466,520,64);X(cm,300,492,'Entre varios',22,{c:'sis-tl'});X(cm,300,520,'vivienda · transporte · cultura',24);
  return t=>{
    op(A,1-kl(t,.1,.35));us.forEach((q,i)=>{op(q.h,k(t,-.6+i*.08,-.42+i*.08));if(q.s){const u=k(t,-.44+i*.08,-.26+i*.08);tf(q.s,q.x,lerp(q.y-210,q.y-166,u))}});
    op(B,k(t,.3,.5)*(1-kl(t,1.1,1.35)));pk.forEach((h,i)=>op(h,k(t,.5+i*.022,.6+i*.022)));
    op(Q,k(t,1.3,1.5)*(1-kl(t,2.1,2.35)));cj.forEach((h,i)=>{const u=k(t,1.45+Math.abs(i-2)*-.05+.1,1.75);op(h,u);tf(h,0,lerp(50,0,u))});traza(vara,k(t,1.8,1.95));
    op(T,k(t,2.3,2.5));its.forEach(([w,x,y,i])=>{const u=k(t,2.4+i*.035,2.62+i*.035);op(w,u);tf(w,lerp(300,x,u),lerp(-40,y,u),1,lerp(14,0,u))});op(cm,k(t,2.85,3));
  };
}

function vJueces(g){
  const M=G(g);R(M,120,30,470,530);E('rect',{x:130,y:40,width:450,height:510,fill:'none',class:'sis-s sis-fina'},M);X(M,355,86,'JUZGADO',28);D(M,'M0 560H600');
  const bz=balanza(M,355,552,290,336),J=G(M),jz=persona(J,206,552,1.12,'ink',{toga:1,pelo:1});const lib=G(J,484,552);R(lib,-46,-30,92,30);R(lib,-40,-58,84,28,'h1');R(lib,-46,-84,88,26);X(lib,0,-7,'LEYES',22);
  const pt=G(bz.I);persona(pt,0,0,.68,'bg');const pg=G(bz.D);palacio(pg,0,0,78,62,5,2);
  const et=G(M);X(et,210,192,'tú',28,{c:'sis-ts sis-it'});X(et,494,192,'el Gobierno',28,{c:'sis-ts sis-it'});
  /* CGPJ */
  const Q=G(g);const a=mini(Q,150,150,96,5,60),b=mini(Q,450,150,96,5,60);X(Q,150,192,'Congreso',24);X(Q,450,192,'Senado',24);
  const f1=flecha(Q,150,212,150,286),f2=flecha(Q,450,212,450,286);X(Q,300,240,'eligen 10',24,{});X(Q,300,268,'y 10',24,{});
  const voc=[];[0,1].forEach(s=>{for(let i=0;i<10;i++){const h=G(Q);busto(h,56+s*300+(i%5)*47,366+Math.floor(i/5)*76,.72,i<6?'ink':'bg');voc.push(h)}});
  const pre=G(Q);X(pre,300,520,'Consejo General del Poder Judicial',26,{c:'sis-ts'});const ld=G(Q);busto(ld,120,578,.5,'ink');X(ld,142,576,'12 jueces',22,{a:'start'});busto(ld,330,578,.5,'bg');X(ld,352,576,'8 juristas',22,{a:'start'});
  /* TC */
  const Z=G(g),con=G(Z,196,186);D(con,'M0 -84Q-60 -112 -134 -92V72Q-60 52 0 80Q60 52 134 72V-92Q60 -112 0 -84Z','bg');D(con,'M0 -84V80');X(con,-68,-34,'Consti-',26,{c:'sis-ts'});X(con,-68,-4,'tución',26,{c:'sis-ts'});D(con,[0,1,2,3,4].map(i=>`M20 ${-62+i*24}Q64 ${-76+i*24} 114 ${-66+i*24}`).join(''),'no',{class:'sis-s sis-fina'});
  const lj=G(Z);hoja(lj,0,0,130,170,6,{t:'LEY',z:26});const vs=X(Z,366,198,'?',72,{c:'sis-tm'}),sn=sello(Z,478,190,'ANULADA',26,-12);
  const org=[['Congreso',4,'ink'],['Senado',4,'h2'],['Gobierno',2,'dots'],['CGPJ',2,'bg']],mg=[];let x=44;org.forEach(([n,q,f],i)=>{const x0=x;for(let j=0;j<q;j++){const h=G(Z);busto(h,x,462,.6,f);mg.push(h);x+=40}const cx=(x0+x-40)/2;D(Z,`M${x0-18} 480V490H${x-22}V480`);X(Z,cx,522,n,22);X(Z,cx,552,q,24,{c:'sis-ts'});x+=24});
  X(Z,300,378,'12 magistrados, propuestos por…',26,{c:'sis-ts sis-it'});
  return t=>{
    op(M,1-kl(t,1.1,1.35));const w=kl(t,-.6,0),os=t<0?16*Math.exp(-3*w)*Math.cos(w*15):12*Math.exp(-4*kl(t,.35,1))*Math.sin(kl(t,.35,1)*14);bz.pon(os);
    const e=k(t,.35,.6);op(pt,e);op(pg,e);op(et,k(t,.7,.9));op(jz.g,1);
    op(Q,k(t,1.3,1.5)*(1-kl(t,2.1,2.35)));f1(k(t,1.5,1.65));f2(k(t,1.5,1.65));voc.forEach((h,i)=>op(h,k(t,1.6+(i%10)*.02,1.7+(i%10)*.02)));op(pre,k(t,1.8,1.95));op(ld,k(t,1.86,2));
    op(Z,k(t,2.3,2.5));const u=k(t,2.4,2.65);tf(lj,lerp(660,478,u),186,1,lerp(20,3,u));op(vs,k(t,2.6,2.7));mg.forEach((h,i)=>op(h,k(t,2.5+i*.02,2.6+i*.02)));sn(kl(t,2.86,2.98));
  };
}

const TRI=[[300,214],[120,496],[480,496]];
function vControl(g,c){
  const A=G(g);const T=[templo(A,300,206,190,140,6),palacio(A,120,480,170,118,5,2),templo(A,480,480,160,118,4)];
  [['LAS CORTES','hacen las leyes',300,236],['EL GOBIERNO','las aplica',120,512],['LOS JUECES','juzgan',480,512]].forEach(q=>{X(A,q[2],q[3],q[0],22);X(A,q[2],q[3]+28,q[1],24,{c:'sis-ts sis-it'})});
  const fs=[flecha(A,206,170,110,336,.22),flecha(A,176,340,232,282,.1),flecha(A,394,170,490,336,-.22),flecha(A,424,340,368,282,-.1),flecha(A,392,410,214,410,.12)];
  const B=G(g);D(B,'M0 520H600');const dp=persona(B,120,520,1.7,'h2');const po=G(B,196,520);D(po,'M-34 0V-112L-44 -122H44L34 -112V0Z','bg');R(po,-24,-96,48,84,'h1');
  const in1=X(B,250,270,'¿',150,{c:'sis-tm sis-tv'}),in2=X(B,322,270,'?',150,{c:'sis-tm sis-tv'});
  R(B,372,430,214,90);R(B,384,444,190,64,'h2');const bg=[0,1,2].map(i=>{const h=G(B);busto(h,420+i*60,430,1.15,['bg','ink','h1'][i],{pelo:i===1});return h});X(B,479,556,'Gobierno',24);X(B,150,556,'Congreso',24);X(B,300,586,'preguntas de control',24,{c:'sis-ts sis-it'});
  const Q=G(g);const s35=G(Q),s176=G(Q);X(s35,110,150,'35',92,{c:'sis-tm'});X(s35,110,184,'la piden',24);X(s176,470,150,'176',92,{c:'sis-tm sis-tv'});X(s176,470,184,'la aprueban',24);const fm=flecha(Q,190,120,360,120);
  D(Q,'M0 540H600');R(Q,190,500,220,40,'h1');const sl=G(Q);D(sl,'M236 500V396Q236 356 300 356Q364 356 364 396V500Z','bg');R(sl,214,436,28,64);R(sl,358,436,28,64);
  const sale=G(Q),entra=G(Q);persona(sale,0,0,1.25,'bg');persona(entra,0,0,1.25,'ink',{pelo:1});X(Q,300,578,'quien entra ya va incluido',24,{c:'sis-ts sis-it'});
  const W=G(g);D(W,'M0 540H600');mini(W,390,520,176,6,110,8.6);const pp=persona(W,92,540,1.5,'ink',{pelo:1});const bo=G(W);D(bo,'M40 60H410V170H150L104 226L112 170H40Z','bg');X(bo,225,108,'¿Seguís confiando',28,{c:'sis-ts'});X(bo,225,142,'en mí?',28,{c:'sis-ts'});
  X(W,390,574,'Congreso',24);
  return t=>{
    op(A,1-kl(t,.1,.35));T.forEach((h,i)=>op(h,k(t,-.6+i*.1,-.4+i*.1)));fs.forEach((f,i)=>f(k(t,-.34+i*.04,-.2+i*.04)));
    op(B,k(t,.3,.5)*(1-kl(t,1.1,1.35)));dp.brazo(dp.R,20,lerp(-12,-128,k(t,.5,.75)));const q=k(t,.68,.86);[in1,in2].forEach(e=>op(e,q));bg.forEach((h,i)=>tf(h,0,-5*Math.sin(clamp(kl(t,.7,1)*3-i*.5)*3.14)));
    op(Q,k(t,1.3,1.5)*(1-kl(t,2.1,2.35)));op(s35,k(t,1.42,1.55));fm(k(t,1.52,1.66));op(s176,k(t,1.62,1.75));
    const a=k(t,1.6,1.86),b=k(t,1.72,1.97);tf(sale,lerp(300,-60,a),lerp(500,540,Math.min(1,a*4)));op(sale,1-kl(a,.7,1));tf(entra,lerp(660,300,b),lerp(540,500,clamp(b*4-3)));op(entra,kl(b,0,.1));
    op(W,k(t,2.3,2.5));op(bo,k(t,2.55,2.75));pp.brazo(pp.R,20,lerp(-12,-70,k(t,2.45,2.65)));
  };
}

const DIA=[16,18];const diaXY=i=>[44+(i%42)*12.5,64+Math.floor(i/42)*12.5];
function vEntre(g){
  const A=G(g);let d='';for(let i=0;i<1461;i++){if(i===0)continue;const[x,y]=diaXY(i);d+=`M${(x-4.2).toFixed(1)} ${(y-4.2).toFixed(1)}h8.4v8.4h-8.4z`}
  const id='sis-c'+(++uid),cp=E('clipPath',{id},g),cr=E('rect',{x:0,y:0,width:600,height:600},cp);
  const dd=D(A,d,'line',{class:'','clip-path':`url(#${id})`});const l1=X(A,66,40,'el día que votas',24,{a:'start',c:'sis-tv'});const l2=X(A,300,560,'cada cuadrito es un día: cuatro años',24,{c:'sis-ts sis-it'});
  const B=G(g);R(B,56,60,488,480);R(B,48,52,504,496,'no',{class:'sis-s sis-fina'});X(B,300,118,'Lo que puedes hacer',32,{c:'sis-ts'});D(B,'M90 138H510');
  const it=['Escribir a un diputado','Ir a un pleno municipal','Pedir información pública','Reunirte o manifestarte','Firmar para proponer una ley','Acudir al Defensor del Pueblo'].map((s,i)=>{const y=190+i*58,h=G(B);R(h,92,y-24,30,30);X(h,140,y,s,25,{a:'start'});return[h,tic(B,107,y-8,.95)]});
  return t=>{
    at(cr,'height',(620*k(t,-.6,-.05)).toFixed(0));op(l1,k(t,-.2,0)*(1-kl(t,.1,.25)));op(l2,k(t,-.15,.0)*(1-kl(t,.1,.25)));op(dd,1-.4*k(t,.1,.4));
    op(B,k(t,.25,.5));it.forEach(([h,l],i)=>{op(h,k(t,.4+i*.06,.52+i*.06));traza(l,k(t,.52+i*.075,.62+i*.075))});
  };
}

/* página completa en miniatura: solo para la versión fija */
function vPagina(g,c){
  X(g,300,54,'El viaje de tu voto',44,{c:'sis-tm'});D(g,'M90 70H510');D(g,'M90 75H510','no',{class:'sis-s sis-fina'});
  const o=[1,2,3,6,5,4,7,8,9,12,11,10],pos={};o.forEach((n,i)=>{const x=150+(i%3)*150,y=150+Math.floor(i/3)*122;pos[n]=[x,y];R(g,x-62,y-50,124,100);X(g,x,y+12,n,36,{c:'sis-tm'})});
  const fy=i=>184+i*122; // el camino baja por los márgenes, sin tachar los números
  D(g,`M150 ${fy(0)}H526V${fy(1)}H74V${fy(2)}H526V${fy(3)}H56V${fy(0)}H88`,'no',{class:'sis-s sis-marca'});
  return()=>{};
}

const HERR=['Leyes explicadas','Qué votó cada uno','Qué dijo cada partido','Datos y estadísticas','Qué hace cada ministerio','El mapa: quién decide'];
function vDistancia(g){
  D(g,'M0 520H600');const cara=[...Array(6)].map((_,i)=>{const h=G(g),p=D(h,'','bg'),q=D(h,'',i%2?'h1':'no',{class:'',opacity:i%2?.55:1}),r=D(h,'','no',{class:'sis-s sis-fina'});return{p,q,r}});
  const tu=G(g),pt=persona(tu,0,0,1.15,'bg'),po=G(g),pp=persona(po,0,0,1.15,'h2',{pelo:1});
  const lt=X(tu,0,40,'tú',26,{c:'sis-ts sis-it'}),lp=X(po,0,40,'tu representante',26,{c:'sis-ts sis-it'});
  const L=HERR.map((s,i)=>{const h=G(g),y=56+i*40;X(h,330,y,s,25,{a:'middle'});D(h,`M330 ${y+12}m-150 0h300`,'no',{class:'sis-s sis-fina',opacity:.35});return h});
  return t=>{
    /* cada herramienta es un doblez: la hoja se pliega y las dos figuras se acercan */
    const pl=[.42,.6,.78,1.42,1.6,1.78].map(a=>k(t,a,a+.2)),fin=k(t,2.3,2.8),n=pl.reduce((a,b)=>a+b,0)/6;
    const w=pl.map(u=>lerp(76,24,u)),tot=w.reduce((a,b)=>a+b,0)*lerp(1,.62,fin),alt=lerp(400,150,n)*lerp(1,.42,fin),x0=300-tot/2;
    let x=x0;w.forEach((v,i)=>{v*=lerp(1,.62,fin);const s=lerp(3,17,pl[i]),a=i%2?-s:0,b=i%2?0:-s,y=520,f=n=>n.toFixed(1);
      at(cara[i].p,'d',`M${f(x)} ${f(y+a*.5)}L${f(x+v)} ${f(y+b*.5)}V${f(y+b*.5-alt)}L${f(x)} ${f(y+a*.5-alt)}Z`);at(cara[i].q,'d',i%2?`M${f(x)} ${f(y+a*.5)}L${f(x+v)} ${f(y+b*.5)}V${f(y+b*.5-alt)}L${f(x)} ${f(y+a*.5-alt)}Z`:'');
      let d='';const m=Math.min(9,v*.18),ln=Math.floor(alt/19);for(let j=1;j<ln;j++){const h=j*19;d+=`M${f(x+m)} ${f(y+lerp(a,b,m/v)*.5-alt+h)}L${f(x+v-m)} ${f(y+lerp(b,a,m/v)*.5-alt+h)}`}at(cara[i].r,'d',d);x+=v});
    const e=k(t,-.5,-.1);tf(tu,lerp(-60,x0-34,e),520);tf(po,lerp(660,x0+tot+36,e),520);
    pt.brazo(pt.R,20,lerp(-12,-96,fin));pp.brazo(pp.L,-20,lerp(12,70,fin));
    op(lp,1);at(lp,'text-anchor',n>.2?'middle':'end');at(lp,'x',n>.2?22:26);
    L.forEach((h,i)=>{op(h,pl[i]*(1-kl(t,2.1,2.35)));tf(h,-30,lerp(-14,0,pl[i]))});
  };
}

/* ---------- guion ----------
   h: titular, p: explicación, v: dónde está tu voto, y: qué significa para ti,
   voto: estado del papel que se sigue (o lista de estados intermedios con su momento u),
   cam: encuadre dentro de la viñeta, dur: segundos de la transición. */
const si=(l,m,j)=>`<span class="sis-si-lunes">${l}</span><span class="sis-si-martes">${m}</span><span class="sis-si-jueves">${j}</span>`;
const gob=(a,b)=>si(a,b,b); // partido que gobierna / partidos que no
const FR={lunes:.2,martes:.52,jueves:.77};
const enMini=(c,x,y,r,filas,n,w,s=1)=>{const q=escanos(n,filas,r*.42,r).filter(z=>z.f===filas-2),z=q[Math.round((q.length-1)*FR[c.p])];return{x:x+z.x*s,y:y+z.y*s,w,h:w,r:w/2}};
const enCol=(c,o)=>o[c.p];
const mano=(t,w=36,h=48)=>{const n=[0,.5,1][t],tot=6*lerp(76,24,n)*1;return{x:300-tot/2-34+27,y:450,w,h,a:7}};

const CAP=[
{t:'Portada',f:vPortada,pasos:[
  {h:'Has votado. ¿Y ahora qué?',p:'El viaje de un voto por la política española: de la urna a tu día a día. El voto es el tuyo.',v:'En tu mano, todavía.',extra:'elige',
   voto:{x:300,y:300,w:300,h:400,a:-3,b:1}}]},

{t:'La urna',f:vUrna,pasos:[
  {h:'Hoy votas dos veces',p:'En unas elecciones generales metes dos sobres en dos urnas. Uno es para el Congreso y otro para el Senado: las dos cámaras donde se reúnen quienes te representan.',v:'En tu mano, dentro de un sobre.',
   voto:{x:165,y:170,w:130,h:86,a:-5,e:1}},
  {h:'Para el Congreso eliges una lista',p:'Cada partido presenta una lista de personas en tu provincia. Es una lista cerrada: no puedes tachar nombres ni cambiar el orden.',v:'En tu mano: es la lista que has elegido.',
   voto:{x:300,y:296,w:345,h:460,b:1,a:1}},
  {h:'Tu voto es secreto',p:'Nadie puede saber qué has votado. En la vida real, desde aquí es un sobre más entre miles. Nosotros lo pintamos de color para que puedas seguirlo.',v:'En la urna del Congreso.',y:'Nadie puede obligarte a decir qué has votado.',
   voto:[{u:.42,x:165,y:176,w:130,h:86,a:-3,e:1},{u:.58,x:165,y:262,w:112,h:52,e:1},{u:.68,x:165,y:316,w:104,h:12},{u:.78,x:165,y:380,w:104,h:60,e:1,a:4},{x:170,y:452,w:104,h:68,a:10,e:1}],dur:2.4}]},

{t:'El recuento',f:vRecuento,pasos:[
  {h:'Lo cuentan tus vecinos',p:'En cada mesa hay tres personas elegidas por sorteo. Cuando se cierra la votación, abren la urna y cuentan los votos uno a uno, a la vista de quien quiera mirar.',v:'Es una rayita más en el acta de tu mesa.',y:'Algún día te puede tocar contar a ti.',
   voto:c=>({x:{lunes:397,martes:364,jueves:309}[c.p],y:{lunes:134,martes:178,jueves:222}[c.p],w:8,h:34})},
  {h:'Tu voto se suma en tu provincia',p:'No hay un único reparto para toda España. Cada provincia reparte sus propios escaños, que son los asientos del Congreso. Las que tienen más habitantes reparten más.',v:'En tu provincia, sumado a los demás.',
   voto:{x:20+MAPA.p['13'][1],y:46+MAPA.p['13'][2],w:22,h:22}},
  {h:'Primer filtro: el 3 %',p:'Mira este ejemplo, con cinco partidos inventados. El que no llega al 3 % de los votos en una provincia se queda fuera del reparto allí.',v:si('Entre los 42.000 votos de Lunes.','Entre los 30.000 votos de Martes.','Entre los 18.000 votos de Jueves.'),
   voto:c=>{const i=['lunes','martes','jueves'].indexOf(c.p);return{x:186+PA[c.p].v/1000*7.4-8,y:134+i*84+22,w:16,h:52}},dur:2.2},
  {h:'Los votos se convierten en escaños',p:'Se usa una fórmula llamada D’Hondt. Los votos de cada partido se dividen entre 1, 2, 3… Como esta provincia reparte cinco escaños, los ganan los cinco números más altos.',v:'Empujando a tu partido en el reparto.',
   voto:c=>({x:COLX[c.p],y:239,w:80,h:8}),dur:3},
  {h:'Tu voto ya ayuda a sentar a alguien',p:'Lunes gana dos escaños; Martes, otros dos; Jueves, uno. Viernes, con 8.000 votos, no gana ninguno: sus votos constan en el resultado, pero aquí no dan escaño.',v:si('En un escaño del Partido Lunes.','En un escaño del Partido Martes.','En un escaño del Partido Jueves.'),y:'En provincias que reparten pocos escaños es más fácil que un voto se quede sin asiento.',
   voto:c=>({x:78+{lunes:0,martes:1,jueves:3}[c.p]*111,y:246,w:62,h:70,r:22})}]},

{t:'El Congreso',f:vCongreso,pasos:[
  {h:'No eliges al presidente. Eliges a quienes lo eligen',p:'El Congreso de los Diputados tiene 350 escaños. En cada uno se sienta un diputado o una diputada: una persona que habla y vota en nombre de la gente.',v:'En uno de los 350 escaños del Congreso.',
   voto:c=>{const s=asiento(c.p);return{x:CX+s.x,y:CY+s.y,w:26,h:26,r:13}},dur:2.2},
  {h:'¿Y qué hace el Congreso?',p:'Tres trabajos grandes. Aprueba las leyes y los presupuestos, que son el plan de ingresos y gastos del Estado. Elige a quien preside el Gobierno. Y vigila lo que ese Gobierno hace.',v:'En tu escaño, que vota en todo eso.',y:'Quien ocupa el escaño decide su voto sin tener que preguntarte. Por eso importa mirar qué hace.',
   voto:c=>{const s=asiento(c.p);return{x:CX+s.x,y:CY+s.y,w:26,h:26,r:13}}},
  {h:'Nadie llega solo a 176',p:'Para lo más importante hacen falta 176 votos: más de la mitad de los 350. Se llama mayoría absoluta. Si ningún partido llega por su cuenta, toca hablar y pactar.',v:si('Con otros 129 escaños de Lunes.','Con otros 95 escaños de Martes.','Con otros 57 escaños de Jueves.'),y:'Tu partido puede necesitar a otros, y otros pueden necesitar al tuyo.',
   voto:c=>{const s=asiento(c.p);return{x:CX+s.x,y:CY+s.y,w:26,h:26,r:13}},dur:2}]},

{t:'El Senado',f:vSenado,pasos:[
  {h:'¿Y tu segunda papeleta?',p:'Para el Senado sí eliges a personas. En casi todas las provincias puedes marcar hasta tres nombres, y entran las cuatro personas con más votos.',v:'El segundo, en la urna del Senado.',
   voto:{x:300,y:300,w:366,h:488,n:1,x3:1},dur:2.4},
  {h:'La cámara de los territorios',p:'Cada provincia de la península elige cuatro senadores, viva en ella mucha o poca gente. Además, los parlamentos de las comunidades designan a otros.',v:'En uno de los cuatro puestos de tu provincia.',
   voto:{x:PTS4['13'][0][0]+20,y:PTS4['13'][0][1]+16,w:17,h:17,r:8.5}},
  {h:'Revisa, pero casi nunca decide',p:'El Senado puede proponer cambios en una ley o rechazarla, que se llama veto. Pero la última palabra suele tenerla el Congreso.',v:'Revisando las leyes por segunda vez.',y:'Es una segunda lectura de las normas que te van a afectar.',
   voto:{x:226,y:190,w:46,h:46,a:8}}]},

{t:'La investidura',f:vInvestidura,pasos:[
  {h:'El Rey propone un nombre',p:'El Rey es el jefe del Estado, pero no gobierna. Escucha a los partidos con escaños y propone a una persona para presidir el Gobierno. Elegirla le toca al Congreso.',v:'Hablando por boca de tu partido.',
   voto:c=>({x:290+{lunes:0,martes:1,jueves:2}[c.p]*82,y:407,w:22,h:29})},
  {h:'Primera votación: hacen falta 176',p:'La candidata explica su programa y el Congreso vota. En este ejemplo hay 168 síes, 154 noes y 28 abstenciones, que es no decir ni sí ni no. No llega.',v:gob('Tu escaño vota sí.','Tu escaño vota no.'),
   voto:c=>({...enTablero(c.p),w:46,h:24}),dur:2.4},
  {h:'Segunda votación: más síes que noes',p:'A las 48 horas se vota otra vez, y ahora basta la mayoría simple: más síes que noes. Con los mismos votos de antes, la candidata sale elegida.',v:gob('Tu escaño ha votado sí, y ha ganado.','Tu escaño ha votado no, y ha perdido.'),y:gob('Tu partido va a gobernar. Ahora toca comprobar si cumple.','Tu voto no se pierde: tu escaño sigue ahí para proponer y vigilar.'),
   voto:c=>({...enTablero(c.p),w:46,h:24}),dur:2.4},
  {h:'¿Y si nadie lo consigue?',p:'Si pasan dos meses desde la primera votación sin que nadie salga elegido, el Congreso y el Senado se disuelven y se repiten las elecciones.',v:'De vuelta a la urna, si eso pasa.',y:'Tendrías que votar otra vez.',
   voto:{x:300,y:356,w:86,h:54,e:1,a:-4},dur:2.2}]},

{t:'El Gobierno',f:vGobierno,pasos:[
  {h:'La presidenta forma su equipo',p:'Elige a sus ministros y ministras, y el Rey firma los nombramientos. Se reúnen en el Consejo de Ministros. Gobiernan mientras el Congreso no les retire su confianza.',v:'En el Congreso. Al Gobierno no lo votas directamente.',
   voto:c=>enMini(c,HG[0],HG[1],HG[2],5,60,17)},
  {h:'¿Qué es un ministerio?',p:'Un gran departamento del Gobierno que se ocupa de un tema. Cuántos hay y cómo se llaman lo decide quien preside, así que cambian de un Gobierno a otro.',v:'En el Congreso, mirando esas puertas.',
   voto:c=>enMini(c,HG[0],118,HG[2],5,60,16,.86)},
  {h:'El Congreso decide, el Gobierno aplica',p:'Una ley dice qué hay que hacer. Los ministerios lo ponen en marcha: pagan, organizan y comprueban que se cumple. Ahí la política entra en tu casa.',v:'En algo que notas: una beca, una pensión, un permiso.',y:'Si algo no funciona, puede fallar la ley o puede fallar quien la aplica.',
   voto:c=>[{u:.3,...enMini(c,96,520,74,4,44,16)},{u:.62,x:300,y:150,w:26,h:34},{x:520,y:416,w:32,h:42,a:-4}],dur:2.4}]},

{t:'Así nace una ley',f:vLey,pasos:[
  {h:'Todo empieza con una propuesta',p:'Puede venir del Gobierno, del Congreso, del Senado o del parlamento de una comunidad. También de la gente: hacen falta 500.000 firmas.',v:'En la casilla de salida.',
   voto:{x:205,y:124,w:30,h:30,r:15}},
  {h:'El Congreso la discute y la cambia',p:'Los diputados se organizan en grupos, casi siempre por partidos. Cada grupo propone cambios concretos, que se llaman enmiendas.',v:'En el debate, con tu escaño.',cam:{x:300,y:190,z:1.7},
   voto:c=>enMini(c,296,128,52,4,30,12)},
  {h:'El Congreso la vota',p:'Para una ley ordinaria bastan más síes que noes. Si desarrolla derechos fundamentales, como la libertad de expresión, es una ley orgánica y necesita 176 síes.',v:'Tu escaño vota sí, no o se abstiene.',cam:{x:415,y:190,z:1.7},
   voto:{x:500,y:80,w:19,h:25,a:6}},
  {h:'El Senado la revisa',p:'Tiene dos meses, o veinte días si es urgente. Puede dejarla como está, proponer cambios o vetarla, que es rechazarla entera.',v:'En la revisión, con tus senadores.',cam:{x:415,y:300,z:1.7},
   voto:{x:528,y:272,w:22,h:22,a:8}},
  {h:'Y vuelve al Congreso, que decide',p:'Acepta o rechaza los cambios del Senado. Un veto se levanta con 176 síes. Si la ley es ordinaria, también vale esperar dos meses y ganar por más síes que noes.',v:'En tu escaño, que vota de nuevo.',cam:{x:300,y:300,z:1.7},
   voto:c=>enMini(c,300,308,52,4,30,12)},
  {h:'El Rey la firma y el BOE la publica',p:'La firma del Rey es obligatoria: no puede negarse aunque no le guste. El BOE es el diario oficial del Estado. Ahí se publica la ley y se indica desde qué día hay que cumplirla.',v:'Dentro de una ley que ya se aplica.',y:'La ley te afecta igual, haya votado lo que haya votado tu escaño.',cam:{x:260,y:405,z:1.35},
   voto:[{u:.45,x:110,y:366,w:20,h:20,r:10},{x:300,y:530,w:84,h:10}],dur:2.4}]},

{t:'El decreto-ley',f:vDecreto,pasos:[
  {h:'El atajo: primero vale, después se vota',p:'Si pasa algo extraordinario y urgente, el Gobierno puede aprobar un decreto-ley. Suele valer desde que se publica, sin pasar antes por el Congreso.',v:'Esperando: esta vez vota al final.',
   voto:c=>enMini(c,500,476,50,4,30,14),dur:2.2},
  {h:'El Congreso tiene 30 días',p:'En ese plazo vota si lo mantiene o lo tumba, entero y sin cambios. Y hay temas que un decreto-ley no puede tocar, como las normas de las elecciones.',v:'Tu escaño dice sí o no.',y:'Una norma puede afectarte antes de que el Congreso la vote, pero el plazo para votarla es corto.',
   voto:c=>enMini(c,300,392,110,5,70,20),dur:2}]},

{t:'Tu comunidad y tu ayuntamiento',c:'Comunidades y ayuntamientos',f:vComunidades,pasos:[
  {h:'Este no es tu único voto',p:'Otros días hay otras elecciones: autonómicas, municipales y europeas. Cada una llena una institución distinta, que decide cosas distintas.',v:'En cuatro urnas diferentes.',
   voto:{x:160,y:50,w:72,h:48,e:1},dur:2},
  {h:'Tu comunidad tiene su parlamento',p:'España tiene 17 comunidades autónomas. En cada una votas un parlamento, que hace leyes para ese territorio y elige a quien la preside. Ceuta y Melilla son ciudades autónomas.',v:'En el parlamento de tu comunidad.',
   voto:{x:20+MAPA.c['08'][1],y:36+MAPA.c['08'][2],w:27,h:36,a:-4},dur:2},
  {h:'Y tu ayuntamiento, el más cercano',p:'En las municipales votas a los concejales, y ellos eligen al alcalde o la alcaldesa. Se celebran cada cuatro años, el cuarto domingo de mayo.',v:'En el pleno de tu ayuntamiento.',y:'Es la institución que tienes más a mano: sus plenos son públicos y puedes entrar.',
   voto:{x:300,y:480,w:32,h:42}},
  {h:'¿A quién le toca cada cosa?',p:'El Estado, tu comunidad y tu municipio se reparten el trabajo. Este es un resumen: muchos temas, como la vivienda, los llevan entre varios.',v:'Repartido entre los tres.',y:'Antes de protestar, o de votar, mira de quién depende.',
   voto:{x:548,y:458,w:28,h:37,a:9},dur:2}]},

{t:'Los jueces',f:vJueces,pasos:[
  {h:'Aquí tu voto no entra, y es a propósito',p:'A los jueces no los eligen ni los votantes ni el Gobierno. La mayoría aprueba una oposición, que es un examen público. Deben decidir solo según la ley.',v:'Fuera del juzgado.',
   voto:{x:60,y:513,w:66,h:88,a:-5},dur:2.2},
  {h:'La ley obliga a todos por igual',p:'También al Gobierno. Si una administración no respeta la ley, un tribunal puede corregirla. Y tú puedes reclamar ante un juez, votes a quien votes.',v:'Fuera: ante un juez da igual a quién votes.',y:'Tus derechos no dependen de quién haya ganado las elecciones.',
   voto:{x:60,y:513,w:66,h:88,a:-5}},
  {h:'¿Quién organiza a los jueces?',p:'El Consejo General del Poder Judicial: decide ascensos y sanciones, pero no sentencias. Sus 20 vocales los eligen el Congreso y el Senado, con tres de cada cinco votos.',v:'Asoma de lejos, a través de tu escaño.',
   voto:c=>enMini(c,150,150,96,5,60,19),dur:2},
  {h:'El guardián de la Constitución',p:'La Constitución es la norma más importante: ninguna ley puede contradecirla. El Tribunal Constitucional tiene 12 magistrados y puede anular la ley que lo haga.',v:'Muy lejos: tu escaño ayuda a proponer a cuatro de los doce.',y:'Ni siquiera una mayoría enorme puede quitarte por ley un derecho de la Constitución.',
   voto:{x:104,y:490,w:140,h:10},dur:2.2}]},

{t:'Vigilarse unos a otros',f:vControl,pasos:[
  {h:'Tres poderes que se vigilan',p:'Las Cortes son el Congreso y el Senado: hacen las leyes. El Gobierno las aplica. Los jueces resuelven los conflictos. El poder se reparte para que nadie lo tenga todo.',v:'En las Cortes, el poder que sale de las urnas.',
   voto:{x:300,y:98,w:23,h:30},dur:2.2},
  {h:'El Gobierno tiene que dar explicaciones',p:'Las semanas de pleno, el Congreso le dedica normalmente al menos dos horas de preguntas. También puede crear comisiones para investigar un asunto.',v:gob('Tu escaño apoya al Gobierno, pero también puede preguntarle.','Tu escaño está en la oposición: los partidos que no gobiernan.'),
   voto:{x:120,y:380,w:30,h:40}},
  {h:'El Congreso puede cambiar a la presidenta',p:'Se llama moción de censura. La piden al menos 35 diputados y tiene que llevar ya el nombre de otra persona. Si reúne 176 síes, esa persona pasa a presidir.',v:'Tu escaño cuenta para llegar a 176.',
   voto:{x:470,y:203,w:148,h:10},dur:2.4},
  {h:'Y quien preside puede preguntar',p:'Es la cuestión de confianza: la presidenta pregunta al Congreso si la sigue apoyando. Si no hay más síes que noes, tiene que dimitir.',v:'Tu escaño responde.',y:'No hace falta esperar a las elecciones para que el Gobierno rinda cuentas.',
   voto:c=>enMini(c,390,520,176,6,110,24)}]},

{t:'Entre elección y elección',f:vEntre,pasos:[
  {h:'Votas un día. ¿Y los otros 1.460?',p:'Entre unas elecciones generales y las siguientes pasan unos cuatro años como mucho. Tu papel no se acaba en la urna.',v:'En un solo día de cuatro años.',
   voto:{x:44,y:64,w:21,h:21}},
  {h:'Cosas que puedes hacer mañana',p:'Preguntar, reclamar, reunirte o apoyar una propuesta. Son derechos tuyos y no hace falta pertenecer a ningún partido.',v:'Trabajando sin ti. Conviene echarle un ojo.',y:'Quien te representa también te representa los días que no votas.',
   voto:{x:492,y:98,w:40,h:53,a:8}}]},

{t:'Vuelta a empezar',f:vPagina,pagina:1,pasos:[
  {h:'Y el círculo se cierra',p:'Cada cuatro años, o antes si quien preside adelanta las elecciones, los escaños vuelven a quedar libres. Y todo este recorrido necesita, otra vez, tu papeleta.',v:'Otra vez en tu mano.',y:'La Constitución lo dice así: los poderes del Estado salen del pueblo. Es decir, también de ti.',
   voto:{x:300,y:985,w:330,h:218,a:-5,e:1},fijo:{x:150,y:122,w:58,h:38,a:-5,e:1},dur:3.4}]},

{t:'La distancia',f:vDistancia,pasos:[
  {h:'Entre tú y la política hay mucho papel',p:'Leyes difíciles de leer, votaciones que casi nadie te cuenta y datos repartidos por mil sitios. Con tanto papel en medio, cuesta ver a quien te representa.',v:'En tu mano, a este lado del papel.',
   voto:()=>mano(0),dur:2.6},
  {h:'Esta web dobla un poco ese papel',p:'Leyes explicadas con palabras sencillas, qué votó cada diputado y qué dijo cada partido sobre lo mismo.',v:'En tu mano, un poco más cerca.',
   voto:()=>mano(1),dur:2.6},
  {h:'Y lo pone a tu altura',p:'Datos para comprobar lo que oyes, qué hace cada ministerio y un mapa para saber quién decide donde vives.',v:'En tu mano, cada vez más cerca.',
   voto:()=>mano(2),dur:2.6},
  {h:'Ahora os veis mejor',p:'La distancia no desaparece, y esta web no te dice qué votar. Solo te ayuda a mirar de cerca lo que se hace con tu voto.',v:'Entre quien te representa y tú.',extra:'enlaces',cam:{x:300,y:408,z:1.45},
   voto:{x:303,y:372,w:48,h:64,a:4},dur:2.4}]}
];

/* fuentes comprobadas en los textos consolidados del BOE */
const B_='https://www.boe.es/buscar/act.php?id=';
const FUENTES=[
 ['Constitución española','BOE-A-1978-31229',[
  'Art. 1.2: los poderes del Estado emanan del pueblo','Arts. 56, 62 y 64: el Rey, jefe del Estado; sus actos necesitan la firma de otra autoridad','Art. 66: las Cortes y sus funciones','Art. 67.2: los diputados no reciben órdenes de voto obligatorias','Arts. 68 y 69: Congreso y Senado','Arts. 81 y 86 a 91: leyes orgánicas, decretos-leyes, quién propone una ley, veto del Senado, sanción y publicación','Arts. 97 a 101: Gobierno e investidura','Arts. 106 y 117: los tribunales controlan a la Administración; jueces independientes','Arts. 108 y 111 a 115: control, cuestión de confianza, moción de censura y disolución','Art. 122: Consejo General del Poder Judicial','Arts. 137, 140, 143, 147 a 149 y 152: municipios, comunidades y reparto de competencias','Arts. 159 a 164: Tribunal Constitucional','Arts. 20, 21, 23, 29, 54 y 134: derechos citados, Defensor del Pueblo y Presupuestos']],
 ['Ley Orgánica 5/1985, del Régimen Electoral General','BOE-A-1985-11672',['Arts. 25 y 26: mesas y sorteo','Arts. 5, 86, 95 y 96: voto secreto, recuento público y papeletas nulas','Arts. 161 a 166: provincias, 350 diputados, 3 %, D’Hondt y Senado','Arts. 42, 180 y 196: fecha de las municipales, concejales y alcalde']],
 ['Reglamento del Congreso','BOE-A-1982-5196',['Arts. 79, 110, 121 a 132, 151, 170 a 178 y 185 a 191: mayorías, enmiendas, ley orgánica, decreto-ley, investidura, censura y preguntas']],
 ['Ley 50/1997, del Gobierno','BOE-A-1997-25336',['Art. 2: quien preside crea, cambia y suprime ministerios']],
 ['Ley 40/2015, de Régimen Jurídico del Sector Público','BOE-A-2015-10566',['Art. 57: qué son los ministerios y quién fija su número']],
 ['Ley Orgánica 6/1985, del Poder Judicial','BOE-A-1985-12666',['Arts. 301, 560, 566 y 567: acceso por oposición y funciones y elección del CGPJ']],
 ['Ley Orgánica 2/1979, del Tribunal Constitucional','BOE-A-1979-23709',['Arts. 16, 38 y 39: nombramiento y efectos de las sentencias']],
 ['Ley 7/1985, de Bases del Régimen Local','BOE-A-1985-5392',['Arts. 25, 26 y 70: servicios municipales y plenos públicos']],
 ['Ley Orgánica 3/1984, de iniciativa legislativa popular','BOE-A-1984-7249',['500.000 firmas; hay temas excluidos']],
 ['Ley 19/2013, de transparencia','BOE-A-2013-12887',['Art. 12: derecho a pedir información pública']],
 ['Ley Orgánica 3/1981, del Defensor del Pueblo','BOE-A-1981-10325',['Art. 10: cualquiera puede acudir']]
];
const OTRAS=[['Congreso, comentario al art. 91: la firma del Rey es un acto debido','https://constitucion.congreso.es/detalle-articulo?numero=91'],['Congreso, comentario al art. 99: la propuesta de candidato','https://constitucion.congreso.es/detalle-articulo?numero=99'],['Consejo General del Poder Judicial: qué es','https://www.poderjudicial.es/cgpj/es/Poder-Judicial/Consejo-General-del-Poder-Judicial/Informacion-Institucional/Que-es-el-CGPJ/'],['La Moncloa: qué es el Tribunal Constitucional','https://www.lamoncloa.gob.es/serviciosdeprensa/notasprensa/presidencia-justicia-relaciones-cortes/paginas/2024/tribunal-constitucional-que-es-y-como-se-organiza.aspx']];

/* ---------- pliego: dónde está cada viñeta en la página ---------- */
const PASO=710; // 600 de viñeta + 110 de calle
const LUGAR=[[0,0],[0,1],[1,1],[2,1],[2,2],[1,2],[0,2],[0,3],[1,3],[2,3],[2,4],[1,4],[0,4],[0,0],[1,5.2]];
const orig=c=>[LUGAR[c][0]*PASO,LUGAR[c][1]*PASO];
const PASOS=[];CAP.forEach((c,ci)=>{c.ini=PASOS.length;c.pasos.forEach((p,pi)=>PASOS.push({...p,ci,pi,i:PASOS.length}))});
const N=PASOS.length,PAGINA=PASOS.findIndex(p=>CAP[p.ci].pagina);
const mod=x=>x-Math.round(x/PASO)*PASO;
const quita=s=>s.replace(/<span class="sis-si-(\w+)">(.*?)<\/span>/g,(m,q,x)=>`${x} `);

/* ---------- el papel que se sigue ---------- */
const CLAVES=['x','y','w','h','a','r','b','e','n','x3'];
const lleno=s=>{const o={};CLAVES.forEach(q=>o[q]=s[q]||0);return o};
function papel(p,c){
  const g=G(p),rc=E('rect',{class:'sis-v'},g);
  const b=G(g);X(b,0,-162,'CONGRESO DE LOS DIPUTADOS',16.5,{c:'sis-en'});D(b,'M-126 -148H126','no',{class:'sis-v'});X(b,0,-114,'Partido',24,{c:'sis-ts sis-it sis-en'});const nom=X(b,0,-66,'',54,{c:'sis-tm sis-en'});
  D(b,'M-126 -42H126M-126 -37H126','no',{class:'sis-v'});
  for(let i=0;i<5;i++){X(b,-122,2+i*42,(i+1)+'.',24,{a:'start',c:'sis-ts sis-en'});D(b,`M-92 ${2+i*42}H${[96,70,118,60,88][i]}`,'no',{class:'sis-v sis-vf'})}
  const e=G(g),so=D(e,'','no',{class:'sis-v'});
  const n=G(g);X(n,0,-160,'SENADO',26,{c:'sis-tm sis-en'});D(n,'M-134 -146H134M-134 -141H134','no',{class:'sis-v'});
  const cr=[];[0,1,2,3].forEach(f=>{const y=-112+f*78,x=-134;D(n,`M${x} ${y+42}H134`,'no',{class:'sis-v sis-vf',opacity:.6});[0,1].forEach(q=>{const xx=x+q*140;D(n,`M${xx} ${y-14}h26v26h-26z`,'no',{class:'sis-v'});D(n,`M${xx+36} ${y-4}h${[74,60,82,66][f]}M${xx+36} ${y+10}h${[50,70,44,58][(f+q)%4]}`,'no',{class:'sis-v sis-vf'});
    if((f===0&&q===0)||(f===1&&q===1)||(f===3&&q===0))cr.push(LT(n,`M${xx+3} ${y-11}l20 20m0 -20l-20 20`,{class:'sis-v sis-vx'}))})});
  return s=>{
    tf(g,s.x,s.y,1,s.a);const w=Math.max(1,s.w),h=Math.max(1,s.h);
    at(rc,'x',(-w/2).toFixed(1));at(rc,'y',(-h/2).toFixed(1));at(rc,'width',w.toFixed(1));at(rc,'height',h.toFixed(1));at(rc,'rx',Math.min(s.r,w/2,h/2).toFixed(1));
    const ch=w>110?1:0;op(b,ch*kl(s.b,.6,1));tf(b,0,0,Math.min(w/300,h/400));txt(nom,PA[c.p].n);
    op(n,ch*kl(s.n,.6,1));tf(n,0,0,Math.min(w/300,h/400));cr.forEach((x,i)=>traza(x,k(s.x3,.72+i*.09,.8+i*.09)));
    op(e,kl(s.e,.5,1));at(so,'d',`M${(-w/2).toFixed(1)} ${(-h/2).toFixed(1)}L0 ${(h*.1).toFixed(1)}L${(w/2).toFixed(1)} ${(-h/2).toFixed(1)}`);
  };
}
const estados=(p,c)=>{const v=typeof p.voto==='function'?p.voto(c):p.voto;return(Array.isArray(v)?v:[v]).map(s=>({...lleno(s),u:s.u}))};
function votoEn(T,c){ // estado del papel en coordenadas de página
  const i=clamp(Math.floor(T),0,N-1),u=T-i,m=(q,o)=>({...q,x:q.x+o[0],y:q.y+o[1]});
  const A=estados(PASOS[i],c).pop(),a=m(A,orig(PASOS[i].ci));if(u<=0||i>=N-1)return a;
  const sig=estados(PASOS[i+1],c),o=orig(PASOS[i+1].ci),l=[{...a,u:.08},...sig.map((q,j)=>({...m(q,o),u:q.u??(j===sig.length-1?.92:.5)}))];
  if(u<=l[0].u)return a;for(let j=1;j<l.length;j++)if(u<=l[j].u){const z=ease((u-l[j-1].u)/(l[j].u-l[j-1].u)),r={};CLAVES.forEach(q=>r[q]=lerp(l[j-1][q],l[j][q],z));return r}
  return l[l.length-1];
}
const AP=[1010,1950]; // centro del pliego
function camaraEn(T,vw,sube){ // sube[i]: parte de abajo del dibujo que tapa un texto más alto (móvil)
  const cam=i=>{const c=cam0(i),s=sube&&sube[i];if(!s)return c;const z=c.z*(1-s);return{x:c.x,z,y:c.y+320*s/z}};
  const cam0=i=>{const p=PASOS[i];if(i===PAGINA)return{x:AP[0],y:AP[1],z:Math.min(640/3130,vw/2130)};const q=p.cam||{x:300,y:300,z:1},o=orig(p.ci);return{x:o[0]+q.x,y:o[1]+q.y,z:q.z}};
  const i=clamp(Math.floor(T),0,N-1),u=T-i,a=cam(i);if(u<=0||i>=N-1)return a;
  const b=cam(i+1),pg=i===PAGINA||i+1===PAGINA,z=ease(clamp((u-.04)/(pg?.86:.7)));
  const zz=Math.exp(lerp(Math.log(a.z),Math.log(b.z),z)),lejos=PASOS[i].ci!==PASOS[i+1].ci&&!pg?1-.2*Math.sin(Math.PI*z):1;
  // al alejar o acercar mucho, el centro sigue al tamaño para que el gesto sea recto
  const w=pg&&a.z!==b.z?(1/zz-1/a.z)/(1/b.z-1/a.z):z;
  return{x:lerp(a.x,b.x,w),y:lerp(a.y,b.y,w),z:zz*lejos};
}

/* ---------- plantilla ---------- */
const fle=(d)=>`<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
const EXTRA={
  elige:`<fieldset class="sis-elige"><legend>Elige una papeleta. Los partidos son inventados y se llaman como días de la semana.</legend><div class="sis-papeletas">${['lunes','martes','jueves'].map(q=>`<label><input type="radio" name="NOMBRE" value="${q}"><span><small>Partido</small>${PA[q].n}</span></label>`).join('')}</div></fieldset><p class="sis-accion"><button type="button" class="sis-boton" data-a="empezar">Seguir a mi voto</button><button type="button" class="sis-texto-boton" data-a="play">o míralo solo</button></p>`,
  enlaces:`<ul class="sis-enlaces"><li><a href="#congreso">Leyes y votaciones del Congreso</a></li><li><a href="#es">El mapa: quién decide donde vives</a></li><li><a href="#datos">Datos y estadísticas</a></li><li><a href="#ministerios">Qué hace cada ministerio</a></li></ul>`};
const htmlPaso=(p,fijo)=>{const c=CAP[p.ci];return`${p.pi===0&&!fijo?`<h3 class="sis-oculto">${p.ci?p.ci+'. ':''}${c.t}</h3>`:''}<h4 class="sis-h">${p.h}</h4><p class="sis-p">${p.p}</p>`};
const lineas=p=>`<p><b>Tu voto, ahora:</b> ${p.v}</p>${p.y?`<p><b>Para ti:</b> ${p.y}</p>`:''}`;
const htmlFuentes=()=>`<div class="sis-fuentes"><h3>Fuentes</h3><p>Todo lo que se cuenta aquí está comprobado en la ley, en los textos vigentes que publica el BOE (consulta del 23 de diciembre de 2026). Los partidos, los votos y los escaños de los ejemplos son inventados.</p><ul>${FUENTES.map(([t,id,a])=>`<li><a href="${B_+id}" target="_blank" rel="noopener">${t}</a><span>${a.join('. ')}.</span></li>`).join('')}${OTRAS.map(([t,u])=>`<li><a href="${u}" target="_blank" rel="noopener">${t}</a></li>`).join('')}</ul><p>El dibujo sigue la forma de las aleluyas, los antiguos pliegos de 48 viñetas que contaban una historia. Límites del mapa: Instituto Geográfico Nacional.</p></div>`;

/* ---------- montaje ---------- */
let I=null;
function mount(el){
  if(I)unmount();
  const c={p:'martes'},fuera=[],on=(t,e,f,o)=>{t.addEventListener(e,f,o);fuera.push(()=>t.removeEventListener(e,f,o))};
  const raiz=document.createElement('div');raiz.className='sis';raiz.dataset.partido=c.p;
  raiz.innerHTML=`<svg class="sis-defs" width="0" height="0" aria-hidden="true"><defs>${DEFS}</defs></svg><div class="sis-cuerpo"></div>${htmlFuentes()}`;
  el.appendChild(raiz);
  const cuerpo=raiz.querySelector('.sis-cuerpo'),menos=matchMedia('(prefers-reduced-motion:reduce)');
  I={raiz,fuera,modo:null,forzado:null,limpia:()=>{}};
  const eligePartido=q=>{c.p=q;raiz.dataset.partido=q;raiz.querySelectorAll('.sis-elige input').forEach(r=>r.checked=r.value===q);I.repinta&&I.repinta()};
  on(raiz,'change',e=>{if(e.target.closest('.sis-elige'))eligePartido(e.target.value)});
  const pon=(modo,ini)=>{if(I.modo===modo)return;I.limpia();I.modo=modo;cuerpo.textContent='';raiz.dataset.modo=modo;
    I.limpia=(modo==='fijo'?montaFijo:montaPelicula)(cuerpo,c,{pon:(m,i)=>{I.forzado=m;pon(m,i)},ini:ini||0,movil:!menos.matches});eligePartido(c.p)};
  I.pon=pon;
  /* con movimiento reducido, o si la ventana es demasiado pequeña para leer el dibujo, versión fija */
  let chico=null; // tamaño de ventana en el que el dibujo no se leería
  const revisa=()=>{if(I&&!I.forzado&&I.modo==='pelicula'&&I.lado&&I.lado()<215){chico=[innerWidth,innerHeight];pon('fijo')}};I.revisa=revisa;
  const decide=()=>{if(I.forzado)return pon(I.forzado);
    if(menos.matches||innerWidth<300||innerHeight<520||(chico&&chico[0]===innerWidth&&innerHeight<chico[1]+90))return pon('fijo');
    chico=null;pon('pelicula');revisa()};
  on(menos,'change',()=>{I.forzado=null;decide()});let tm=0;on(window,'resize',()=>{cancelAnimationFrame(tm);tm=requestAnimationFrame(decide)});fuera.push(()=>cancelAnimationFrame(tm));
  decide();
}
function unmount(){if(!I)return;const j=I;I=null;j.limpia();j.fuera.forEach(f=>f());j.raiz.remove()}

/* ---------- versión fija: el pliego de 48 viñetas ---------- */
function montaFijo(caja,c,o){
  const h=document.createElement('div');h.className='sis-fijo';
  h.innerHTML=`<div class="sis-fijo-cab"><h2>El viaje de tu voto</h2><p>${PASOS[0].p}</p>${EXTRA.elige.replace(/NOMBRE/g,'sis-partido-f').replace(/<p class="sis-accion">.*<\/p>/,'')}<p class="sis-accion"><button type="button" class="sis-texto-boton" data-a="animar">${o.movil?'Ver la animación':'Ver la animación (con movimiento)'}</button></p></div>`+
    CAP.slice(1).map((q,j)=>`<div class="sis-cap-f" data-n="${q.pasos.length}"><h3><span>${j+1}</span> ${q.t}</h3><ol start="${q.ini}">${q.pasos.map((p,i)=>`<li data-i="${q.ini+i}"><figure><svg viewBox="-12 -12 624 624" aria-hidden="true" focusable="false"></svg></figure>${htmlPaso(PASOS[q.ini+i],1)}<div class="sis-lin">${lineas(p)}</div>${p.extra==='enlaces'?EXTRA.enlaces:''}</li>`).join('')}</ol></div>`).join('');
  caja.appendChild(h);
  const dib=[];h.querySelectorAll('li[data-i]').forEach(li=>{const p=PASOS[+li.dataset.i],s=li.querySelector('svg'),q=CAP[p.ci],z=p.cam||{x:300,y:300,z:1};
    const id='sis-c'+(++uid),cp=E('clipPath',{id},s);E('rect',{x:0,y:0,width:600,height:600},cp);const cl=E('g',{'clip-path':`url(#${id})`},s),g=E('g',{transform:`translate(300 300)scale(${z.z})translate(${-z.x} ${-z.y})`},cl);
    const f=q.f(G(g),c),v=papel(G(g),c);E('rect',{x:0,y:0,width:600,height:600,fill:'none',class:'sis-s'},s);
    dib.push(()=>{f(p.pi);v(p.fijo?lleno(p.fijo):estados(p,c).pop())})});
  I.repinta=()=>dib.forEach(f=>f());
  const cl=e=>{if(e.target.closest('[data-a=animar]')){o.pon('pelicula');scrollTo(0,0)}};h.addEventListener('click',cl);
  if(o.ini){const li=h.querySelector(`li[data-i="${o.ini}"]`);li&&li.scrollIntoView({block:'center'})}
  return()=>{h.removeEventListener('click',cl);I&&(I.repinta=null)};
}

/* ---------- versión animada ---------- */
function montaPelicula(caja,c,o){
  const f=document.createElement('div');f.className='sis-film';
  f.innerHTML=`<div class="sis-esc" tabindex="-1"><div class="sis-in">
    <p class="sis-kick" aria-hidden="true"><b></b><span></span></p>
    <div class="sis-textos">${PASOS.map(p=>`<div class="sis-paso${p.i?'':' sis-paso-0'}" data-i="${p.i}">${p.i?htmlPaso(p):htmlPaso(p).replace('h4','h2').replace('/h4','/h2')}<div class="sis-oculto">${lineas(p)}</div>${p.extra?EXTRA[p.extra].replace(/NOMBRE/g,'sis-partido'):''}</div>`).join('')}</div>
    <div class="sis-sigue" aria-hidden="true"><p class="sis-v1"><b>Tu voto, ahora</b><span></span></p><p class="sis-v2"><b>Para ti</b><span></span></p></div>
    <div class="sis-arte" aria-hidden="true"><svg focusable="false"></svg></div></div>
    <div class="sis-hud" role="group" aria-label="Controles de la animación">
      <button type="button" data-a="ant" aria-label="Paso anterior">${fle('M15 4L7 12L15 20')}</button><button type="button" data-a="play" class="sis-play" aria-pressed="false">Reproducir</button><button type="button" data-a="sig" aria-label="Paso siguiente">${fle('M9 4L17 12L9 20')}</button>
      <div class="sis-tira" aria-hidden="true">${CAP.map((q,i)=>`<i data-c="${i}" style="flex-grow:${q.pasos.length}" title="${q.c||q.t}"><u></u></i>`).join('')}</div>
      <span class="sis-num" aria-hidden="true"></span><button type="button" data-a="indice" aria-expanded="false">Índice</button></div>
    <div class="sis-indice" role="dialog" aria-label="Índice de capítulos" hidden><div><p class="sis-ind-t">Sumario</p><ol>${CAP.slice(1).map((q,i)=>`<li><button type="button" data-c="${i+1}"><b>${i+1}</b><span>${q.c||q.t}</span></button></li>`).join('')}</ol><p class="sis-accion"><button type="button" class="sis-texto-boton" data-a="fijo">Leerlo sin animación, en 48 viñetas</button><button type="button" class="sis-texto-boton" data-a="cerrar">Cerrar</button><a class="sis-texto-boton" href="#es">Salir al mapa</a></p></div></div>
    <p class="sis-oculto" aria-live="polite" data-vivo></p></div>`;
  caja.appendChild(f);
  const $=s=>f.querySelector(s),esc=$('.sis-esc'),inn=$('.sis-in'),svg=$('.sis-arte svg'),pasos=[...f.querySelectorAll('.sis-paso')],hud=$('.sis-hud'),tira=[...f.querySelectorAll('.sis-tira i')];
  const bPlay=$('.sis-play'),ind=$('.sis-indice'),bInd=$('[data-a=indice]'),kick=$('.sis-kick'),textos=$('.sis-textos'),sigue=$('.sis-sigue'),v1=$('.sis-v1 span'),v2=$('.sis-v2'),vivo=$('[data-vivo]'),num=$('.sis-num');
  const fuera=[],on=(t,e,g,q)=>{t.addEventListener(e,g,q);fuera.push(()=>t.removeEventListener(e,g,q))};

  /* el pliego */
  const mundo=G(svg),rastro=E('path',{class:'sis-rastro',fill:'none'},mundo);
  const cab=G(mundo);X(cab,AP[0],590,'El viaje de tu voto',190,{c:'sis-tm'});D(cab,'M0 650H2020M0 664H2020','no',{class:'sis-s sis-gorda'});
  const pan=CAP.map((q,i)=>{if(q.pagina)return null;const a=orig(i),g=G(mundo,a[0],a[1]),n=q.pasos.length;
    if(i&&i<13){R(g,0,0,600,600,'bg');X(g,300,660,`${i}. ${q.c||q.t}`,46,{c:'sis-ts sis-pie'})}
    g.style.display='none';return{g,d:q.f(G(g),c),a,n,ini:q.ini,t:null,v:false}});
  const papelito=papel(G(mundo),c);

  /* rastro: el camino real del papel, calculado una vez */
  let camino=[],largo=0;
  const calcula=()=>{camino=[[0,0]];largo=0;let p=null,d='';for(let T=1;T<=PAGINA+1e-6;T+=.04){const v=votoEn(T,c);if(p)largo+=Math.hypot(v.x-p.x,v.y-p.y);d+=(p?'L':'M')+v.x.toFixed(0)+' '+v.y.toFixed(0);camino.push([T,largo]);p=v}
    rastro.setAttribute('d',d);rastro.setAttribute('stroke-dasharray',largo.toFixed(0)+' '+(largo+50).toFixed(0))};
  const largoEn=T=>{if(T<=1)return 0;const i=Math.min(camino.length-1,Math.floor((T-1)/.04)+1),a=camino[i],b=camino[Math.min(camino.length-1,i+1)];return lerp(a[1],b[1],clamp((T-a[0])/.04))};

  let T=o.ini||0,vel=0,meta=T,VW=700,alto=0,paso=600,arriba=0,navH=0,ultimo=0,pend=0,quieto=true,hielo=false,tScroll=-1e9,play=false,espera=0,actual=-1,capA=-1,corte=-1,altos=[],sube=[],unaCol=false,altoT=0,altoS=0,ancho=0,cabe=true;
  const top0=()=>f.getBoundingClientRect().top+scrollY;
  function mide(){
    /* móvil bajo: la navegación del sitio deja de ir pegada (ver el CSS). Se mide con svh, que no cambia al esconderse la barra del navegador */
    const rz=raiz_(),tope=parseFloat(rz.style.getPropertyValue('--sis-top'));if(isNaN(tope))rz.style.setProperty('--sis-top','0px');
    rz.dataset.bajo=innerWidth<=860&&esc.offsetHeight+(tope||0)<780?'1':'';
    const nav=document.querySelector('body>nav');navH=nav&&getComputedStyle(nav).position==='sticky'?nav.offsetHeight:0;
    raiz_().style.setProperty('--sis-top',navH+'px');
    alto=esc.offsetHeight;ancho=innerWidth;paso=Math.max(420,alto*.8);
    /* en una columna se reserva el alto del texto más largo; portada y cierre, más altos, toman sitio del dibujo */
    unaCol=getComputedStyle(inn).gridTemplateColumns.trim().split(' ').length===1;textos.style.height='';sigue.style.height='';
    if(unaCol){altos=pasos.map(e=>e.offsetHeight);altoT=Math.max(...altos.filter((_,i)=>!PASOS[i].extra))+10;textos.style.height=altoT+'px';
      const g1=v1.innerHTML,g2=v2.lastChild.innerHTML,gv=v2.style.display;let m=0;v2.style.display='';PASOS.forEach(p=>{v1.innerHTML=p.v;v2.lastChild.innerHTML=p.y||'';v2.style.display=p.y?'':'none';m=Math.max(m,sigue.offsetHeight)});v1.innerHTML=g1;v2.lastChild.innerHTML=g2;v2.style.display=gv;sigue.style.height=m+'px';altoS=m-14}
    pasos.forEach((e,i)=>{if(PASOS[i].extra)e.style.marginBottom=unaCol?-altoS+'px':''});
   f.style.height=(alto+paso*(N-1))+'px';arriba=top0()-navH;recorta(true);
  }
  const raiz_=()=>caja.parentNode;
  function recorta(fz){ // al abrir la página, la cabecera del sitio empuja el escenario: se usa solo lo visible
    const r=esc.getBoundingClientRect(),q=clamp(Math.round(r.top-navH),0,Math.round(alto*.45));if(q===corte&&!fz)return;corte=q;inn.style.height=(alto-hud.offsetHeight-q)+'px';hud.style.transform=q?`translateY(${-q}px)`:'';ind.style.bottom=(hud.offsetHeight+q)+'px';
    const a=svg.parentNode,w=a.clientWidth,h=a.clientHeight,rel=clamp(w/Math.max(1,h),1,1.25);const W=Math.min(w,h*rel),H=W/rel;VW=640*rel;at(svg,'viewBox',`0 0 ${VW.toFixed(1)} 640`);svg.style.width=W.toFixed(1)+'px';svg.style.height=H.toFixed(1)+'px';
    sube=unaCol?PASOS.map((p,i)=>p.extra?clamp((altos[i]+14-altoT-altoS)/Math.max(1,H),0,.7):0):[];
    cabe=!(unaCol&&H*(1-(sube[0]||0))<96); // portada con la cabecera del sitio a la vista en un móvil bajo: mejor sin dibujo que con uno diminuto
  }
  const lugar=()=>clamp((scrollY-arriba)/paso,0,N-1);
  const pideCuadro=()=>{if(!pend)pend=requestAnimationFrame(cuadro)};
  function cuadro(ts){
    pend=0;const dt=Math.min(.05,(ts-ultimo)/1000||.016);ultimo=ts;recorta();if(hielo)return;
    const l=lugar(),i=Math.floor(l),u=l-i,par=ts-tScroll>170;
    meta=par?Math.round(l):i+ease(clamp((u-.18)/.64));           // parado: se asienta en un paso completo
    let d=meta-T;
    if(Math.abs(d)>5){T=clamp(meta-Math.sign(d)*.9,0,N-1);d=meta-T;vel=0;esc.classList.remove('sis-salto');void esc.offsetWidth;esc.classList.add('sis-salto')}
    if(Math.abs(d)<.0015){T=meta;vel=0}else{
      const tr=PASOS[clamp(Math.floor(d>0?T:T-.0001)+1,0,N-1)].dur||1.7,lim=(1/tr)*(1+Math.max(0,Math.abs(d)-1)*2.2),q=Math.sign(d)*Math.min(lim,Math.abs(d)*5+.03);
      vel+=(q-vel)*Math.min(1,dt*9);const s=vel*dt;T=Math.abs(s)>=Math.abs(d)&&Math.sign(s)===Math.sign(d)?meta:T+s}
    pinta();
    quieto=T===meta&&par;
    if(play&&quieto){espera-=dt;if(espera<=0){if(actual>=N-1)para();else va(actual+1)}}
    if(!quieto||play)pideCuadro();
  }
  function pinta(){
    const cam=camaraEn(T,VW,sube),z=cam.z;tf(mundo,VW/2-cam.x*z,320-cam.y*z,z);
    const lejos=z<.55&&T>PAGINA-1;if(mundo._l!==lejos){mundo._l=lejos;mundo.classList.toggle('sis-lejos',lejos)}
    svg.classList.toggle('sis-lupa',z>1.12&&T<PAGINA);
    const mw=VW/2/z,mh=320/z;
    pan.forEach((p,i)=>{if(!p)return;const ve=Math.abs(p.a[0]+300-cam.x)<mw+305&&Math.abs(p.a[1]+300-cam.y)<mh+(lejos?380:305)&&!(i===0&&T>1.4)&&!(i===14&&T<PAGINA+.02)&&!(i===1&&T<.12)&&!(i>1&&T<1.02);
      if(ve!==p.v){p.v=ve;p.g.style.display=ve?'':'none';if(i===1)p.g._o=-1}
      if(i===1)op(p.g,kl(T,.12,.34));
      if(ve){const t=clamp(T-p.ini,-1,p.n-1);if(t!==p.t){p.t=t;p.d(t)}}});
    op(cab,kl(T,PAGINA-.6,PAGINA-.3)*(1-kl(T,PAGINA+.3,PAGINA+.6)));
    const lj=Math.max(Math.abs(mod(cam.x-300)),Math.abs(mod(cam.y-300)));op(rastro,T>1&&T<PAGINA+.9?(1-kl(T,PAGINA+.3,PAGINA+.9))*(lejos?1:kl(lj,130,260)):0);rastro.setAttribute('stroke-dashoffset',(largo-largoEn(Math.min(T,PAGINA))).toFixed(1));
    papelito(votoEn(T,c));
    pasos.forEach((e,i)=>{const q=Math.abs(T-i),v=q>=.5?0:1-kl(q,.16,.44);if(e._v!==v){e._v=v;e.style.opacity=v.toFixed(3);e.style.transform=v?`translateY(${((i-T)*(i<T?12:40)).toFixed(1)}px)`:'';e.classList.toggle('sis-on',v>.5)}});
    const so=Math.min(kl(T,.35,.7),1-kl(T,N-1.7,N-1.35));if(sigue._o!==so){sigue._o=so;sigue.style.opacity=so.toFixed(2)} // portada y cierre: sin seguimiento, para dejar sitio
    const ov=cabe||T>.5?'':'0';if(svg._ov!==ov){svg._ov=ov;svg.style.opacity=ov}
    const a=Math.round(T);if(a!==actual)cambia(a);
    tira.forEach((e,i)=>{const q=CAP[i],v=clamp((T-q.ini+1)/q.pasos.length);if(e._v!==v){e._v=v;e.firstChild.style.transform=`scaleX(${v.toFixed(3)})`}});
  }
  function cambia(a){
    actual=a;const p=PASOS[a],q=CAP[p.ci];
    if(p.ci!==capA){capA=p.ci;kick.firstChild.textContent=p.ci||'';kick.lastChild.textContent=p.ci?q.t:'Cómo funciona';num.textContent=p.ci?`${p.ci} de ${CAP.length-1}`:'';tira.forEach((e,i)=>e.classList.toggle('sis-on',i===capA));
      ind.querySelectorAll('li button').forEach(b=>b.setAttribute('aria-current',+b.dataset.c===capA?'step':'false'))}
    v1.innerHTML=p.v;v2.style.visibility=p.y?'':'hidden';if(p.y)v2.lastChild.innerHTML=p.y;
    pasos.forEach((e,i)=>e.querySelectorAll('a,button,input').forEach(b=>{i===a?b.removeAttribute('tabindex'):b.tabIndex=-1}));
    $('[data-a=ant]').disabled=a===0;$('[data-a=sig]').disabled=a===N-1;
    espera=clamp((p.p.length+p.h.length+(p.y||'').replace(/<[^>]+>/g,'').length*.6)/21+1.2,4.5,14);
  }
  /* ir a un paso: solo se mueve el desplazamiento; la película lo sigue a su ritmo */
  function va(i,di){i=clamp(i,0,N-1);tScroll=-1e9;scrollTo({top:Math.round(arriba+i*paso)+(i?1:0),behavior:'instant'});if(di)vivo.textContent=PASOS[i].h+'. '+quita(PASOS[i].p);pideCuadro()}
  const destino=()=>Math.round(lugar());
  function arranca(){if(destino()>=N-1)va(0);play=true;bPlay.textContent='Pausa';bPlay.setAttribute('aria-pressed','true');if(actual===0)espera=0;else espera=Math.min(espera,2.5);pideCuadro()}
  function para(){if(!play)return;play=false;bPlay.textContent='Reproducir';bPlay.setAttribute('aria-pressed','false')}
  function indice(v){ind.hidden=!v;bInd.setAttribute('aria-expanded',v);if(v){para();(ind.querySelector('[aria-current=step]')||ind.querySelector('button')).focus({preventScroll:true})}else bInd.focus({preventScroll:true})}
  const enEscena=()=>{const r=f.getBoundingClientRect();return r.top<innerHeight*.5&&r.bottom>innerHeight*.75};

  on(window,'scroll',()=>{tScroll=performance.now();pideCuadro()},{passive:true});
  on(window,'resize',()=>{const i=actual;if(esc.offsetHeight===alto&&innerWidth===ancho)return; // barra del navegador que se esconde: el escenario no cambia
    mide();if(scrollY>arriba+4&&scrollY<arriba+paso*(N-1)+4)va(i);pideCuadro()});
  ['wheel','touchmove'].forEach(e=>on(window,e,ev=>{if(!hud.contains(ev.target))para()},{passive:true}));
  on(f,'click',e=>{const b=e.target.closest('button,[data-c]');if(!b)return;const a=b.dataset.a;
    if(b.dataset.c){indice(false);para();va(CAP[+b.dataset.c].ini,1)}
    else if(a==='ant'){para();va(destino()-1,1)}else if(a==='sig'){para();va(destino()+1,1)}else if(a==='empezar'){va(1,1);esc.focus({preventScroll:true})}
    else if(a==='play')play?para():arranca();else if(a==='indice')indice(ind.hidden);else if(a==='cerrar')indice(false);else if(a==='fijo')o.pon('fijo',actual)});
  on(document,'keydown',e=>{
    if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||!enEscena())return;
    if(e.key==='Escape'&&!ind.hidden){indice(false);return}
    if(!ind.hidden)return;
    const t=e.target,radio=t.matches&&t.matches('input,select,textarea'),bot=t.closest&&t.closest('button,a'),n=destino();let j=null;
    if(radio)return;
    if(e.key==='ArrowRight'||e.key==='ArrowDown'||e.key==='PageDown'||(e.key===' '&&!bot&&!e.shiftKey))j=n+1;
    else if(e.key==='ArrowLeft'||e.key==='ArrowUp'||e.key==='PageUp'||(e.key===' '&&!bot&&e.shiftKey))j=n-1;
    else if(e.key==='Home')j=0;else if(e.key==='End'){if(n<N-1)j=N-1}
    else if(e.key==='p'||e.key==='P'){play?para():arranca();return}
    if(j===null||j<0||j>N-1)return;e.preventDefault();para();va(j,1)});
  on(f,'focusin',e=>{const p=e.target.closest('.sis-paso');if(p&&+p.dataset.i!==destino())va(+p.dataset.i)});
  const ro=new ResizeObserver(()=>{const a=arriba;arriba=top0()-navH;if(a!==arriba)pideCuadro()});ro.observe(document.body);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(I&&f.isConnected){mide();pideCuadro();I.revisa()}});

  I.repinta=()=>{calcula();pan.forEach(p=>{if(p)p.t=null});v1.innerHTML=PASOS[Math.max(0,actual)].v;pinta()};
  I.lado=()=>Math.min(svg.parentNode.clientWidth,svg.parentNode.clientHeight+Math.max(0,corte));
  mide();if(o.ini)va(o.ini);pideCuadro();
  I.depura={ir:x=>{T=meta=x;hielo=true;pinta()},suelta:()=>{hielo=false;pideCuadro()},va,N,get T(){return T}};
  return()=>{cancelAnimationFrame(pend);pend=1;play=false;ro.disconnect();fuera.forEach(g=>g());if(I){I.repinta=null;I.depura=null;I.lado=null}};
}

window.Sistema={mount,unmount};
})();
