/* VehicleController + Garagem - carros e motos dirigíveis, sincronizados online */
(function(){
var $=function(i){return document.getElementById(i)},S=CLO.S,P=CLO.P;
var B=new THREE.BoxGeometry(1,1,1),WG=new THREE.CylinderGeometry(.4,.4,.3,10),L=function(c){return new THREE.MeshLambertMaterial({color:c})};
function box(g,m,x,y,z,sx,sy,sz){var o=new THREE.Mesh(B,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);g.add(o)}
function wheel(g,x,z){var w=new THREE.Mesh(WG,L(0x111111));w.rotation.z=Math.PI/2;w.position.set(x,.4,z);g.add(w)}
function mkCar(c){var g=new THREE.Group(),m=L(c);
  box(g,m,0,.65,0,1.9,.6,4.2);box(g,L(0x9fd3e6),0,1.2,.3,1.6,.55,2);
  box(g,L(0xfff2a8),-.6,.7,-2.12,.4,.25,.08);box(g,L(0xfff2a8),.6,.7,-2.12,.4,.25,.08);
  box(g,L(0xff2222),-.6,.7,2.12,.4,.25,.08);box(g,L(0xff2222),.6,.7,2.12,.4,.25,.08);
  [[-.95,-1.4],[.95,-1.4],[-.95,1.4],[.95,1.4]].forEach(function(p){wheel(g,p[0],p[1])});
  S.add(g);return {g:g,m:m}}
function mkMoto(c){var g=new THREE.Group(),m=L(c);
  box(g,m,0,.75,0,.45,.5,1.6);box(g,L(0x222222),0,1.05,.3,.4,.15,.7);
  box(g,L(0x333333),0,1.3,-.6,1,.09,.09);box(g,L(0xfff2a8),0,1.05,-.85,.25,.25,.1);
  wheel(g,0,-.85);wheel(g,0,.85);S.add(g);return {g:g,m:m}}
var SP=[['car',17,12,0,0xff7a1a],['moto',23,10,0,0x3b6fe0],['car',20,-40,0,0xe84a5f],['car',-20,50,0,0x2ecc71],
  ['car',60,20,Math.PI/2,0xf1c40f],['car',-60,-20,Math.PI/2,0x9b59b6],['moto',-20,-30,0,0xeeeeee],
  ['car',100,-60,0,0x3b6fe0],['moto',20,70,0,0xe84a5f],['car',-100,60,Math.PI/2,0x888888]];
var V=SP.map(function(s,i){var o=s[0]==='car'?mkCar(s[4]):mkMoto(s[4]);
  o.g.position.set(s[1],0,s[2]);o.g.rotation.y=s[3];
  return {i:i,type:s[0],x:s[1],z:s[2],h:s[3],v:0,g:o.g,m:o.m,o:0,tx:s[1],tz:s[2],th:s[3],col:s[4],
    maxv:s[0]==='car'?26:32,acc:s[0]==='car'?16:22}});
/* garagem */
var GA={col:0xff7a1a,lvl:0};
try{var sv=JSON.parse(localStorage.getItem('clo_garage')||'{}');if(sv.col!=null)GA.col=sv.col;if(sv.lvl)GA.lvl=sv.lvl}catch(e){}
function setCol(v,c){v.col=c;v.m.color.setHex(c)}
setCol(V[0],GA.col);
function gsave(){try{localStorage.setItem('clo_garage',JSON.stringify(GA))}catch(e){}}
var GC=[0xff7a1a,0xe84a5f,0x3b6fe0,0x2ecc71,0x9b59b6,0xf1c40f,0xeeeeee,0x222222];
$('gsw').innerHTML=GC.map(function(c,i){return '<i data-c="'+i+'" style="background:#'+c.toString(16).padStart(6,'0')+'"></i>'}).join('');
function gui(){$('gmoney').textContent='Dinheiro: $'+CLO.getMoney();
  $('gUp').textContent=GA.lvl>=2?'Motor no máximo':'Motor nível '+(GA.lvl+1)+' ($'+500*(GA.lvl+1)+')'}
$('gsw').addEventListener('click',function(e){var i=e.target.getAttribute('data-c');if(i===null)return;GA.col=GC[+i];setCol(V[0],GA.col);gsave()});
$('gUp').onclick=function(){if(GA.lvl>=2)return;var c=500*(GA.lvl+1);
  if(CLO.getMoney()<c){CLO.toast('Dinheiro insuficiente');alert('Precisa de $'+c+'. Roube lojas ou colete moedas!');return}
  CLO.addMoney(-c);GA.lvl++;gsave();gui()};
$('mGar').addEventListener('click',gui);
setInterval(function(){try{localStorage.setItem('clo_money',CLO.getMoney())}catch(e){}},3000);
/* entrar / sair */
var cur=null,pend=-1,sa=0;
function near(){var best=null,bd=5;V.forEach(function(v){if(v.o)return;var d=Math.hypot(v.x-P.x,v.z-P.z);if(d<bd){bd=d;best=v}});return best}
function doEnter(v){cur=v;v.o=NET.id||-1;v.v=0;CLO.lock=true;CLO.toast(v.type==='car'?'Dirigindo o carro':'Dirigindo a moto')}
function doExit(){var v=cur;if(!v)return;
  if(NET.connected){NET.send({t:'vs',i:v.i,x:v.x,z:v.z,yaw:v.h,c:v.col});NET.send({t:'vexit',i:v.i})}
  v.o=0;v.tx=v.x;v.tz=v.z;P.x=v.x+Math.cos(v.h)*2.8;P.z=v.z-Math.sin(v.h)*2.8;P.y=0;
  CLO.lock=false;cur=null;$('speed').style.display='none'}
function toggle(){
  if(cur){doExit();return true}
  var v=near();if(!v)return false;
  if(NET.connected){pend=v.i;NET.send({t:'venter',i:v.i});setTimeout(function(){pend=-1},3000)}else doEnter(v);
  return true}
$('bVeh').onclick=toggle;
addEventListener('keydown',function(e){if(e.target.tagName!=='INPUT'&&e.key.toLowerCase()==='f')toggle()});
var prevAct=CLO.onAct;CLO.onAct=function(s){if(toggle())return true;return prevAct?prevAct(s):false};
/* rede */
window.addEventListener('load',function(){NET.on(function(m){
  if(m.t==='welcome'&&m.veh)Object.keys(m.veh).forEach(function(k){var s=m.veh[k],v=V[+k];if(!v)return;
    if(s.x||s.z){v.x=v.tx=s.x;v.z=v.tz=s.z;v.h=v.th=s.yaw;v.g.position.set(v.x,0,v.z);v.g.rotation.y=v.h}
    if(s.c)setCol(v,s.c);v.o=s.o;if(s.o)NET.setVisible(s.o,false)});
  else if(m.t==='vown'){var v=V[m.i];if(!v)return;var prev=v.o;
    if(prev>0&&prev!==m.o)NET.setVisible(prev,true);
    if(m.o===NET.id){if(pend===m.i){pend=-1;doEnter(v)}}
    else{v.o=m.o;if(m.o)NET.setVisible(m.o,false);
      else{v.x=v.tx;v.z=v.tz;v.h=v.th;v.g.position.set(v.x,0,v.z);v.g.rotation.y=v.h}}}
  else if(m.t==='vs'){var w=V[m.i];if(!w||w===cur)return;w.tx=m.x;w.tz=m.z;w.th=m.yaw;if(m.c&&m.c!==w.col)setCol(w,m.c)}
  else if(m.t==='vdeny'){pend=-1;CLO.toast('Veículo em uso por outro jogador')}
  else if(m.t==='closed'){V.forEach(function(v){if(v!==cur)v.o=0})}})});
/* loop */
CLO.ticks.push(function(dt){
  V.forEach(function(v){if(v.o&&v!==cur){var k=Math.min(1,dt*8);v.x+=(v.tx-v.x)*k;v.z+=(v.tz-v.z)*k;
    var a=v.th-v.h;while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;v.h+=a*k;
    v.g.position.set(v.x,0,v.z);v.g.rotation.y=v.h}});
  var nv=near(),b=$('bVeh');
  if(cur||nv){b.style.display='block';b.textContent=cur?'SAIR':'ENTRAR'}else b.style.display='none';
  if(!cur)return;
  var v=cur,inp=CLO.getInput(),st,th;
  if(CLO.isVR()){var r=new THREE.Vector3(1,0,0).applyQuaternion(CLO.cam.quaternion);st=-r.y/.35;if(Math.abs(st)<.2)st=0;th=inp.fwd?1:0}
  else{st=inp.x;th=inp.z}
  st=Math.max(-1,Math.min(1,st));th=Math.max(-1,Math.min(1,th));
  var mv=v.maxv*(1+.2*GA.lvl);
  if(th>0)v.v+=th*v.acc*dt;else if(th<0)v.v+=th*v.acc*(v.v>0?1.6:.6)*dt;
  v.v-=v.v*Math.min(1,.5*dt);if(th===0)v.v-=Math.sign(v.v)*Math.min(Math.abs(v.v),5*dt);
  v.v=Math.max(-mv*.35,Math.min(mv,v.v));
  v.h-=st*Math.max(-1,Math.min(1,v.v/6))*(v.type==='moto'?2.3:1.9)*dt;
  var nx=v.x-Math.sin(v.h)*v.v*dt,nz=v.z-Math.cos(v.h)*v.v*dt,r2=v.type==='car'?1.7:.9;
  CLO.boxes.forEach(function(bx){
    if(nx>bx.x0-r2&&nx<bx.x1+r2&&nz>bx.z0-r2&&nz<bx.z1+r2){
      var dl=nx-(bx.x0-r2),dr=(bx.x1+r2)-nx,dn=nz-(bx.z0-r2),df=(bx.z1+r2)-nz,m=Math.min(dl,dr,dn,df);
      if(m===dl)nx=bx.x0-r2;else if(m===dr)nx=bx.x1+r2;else if(m===dn)nz=bx.z0-r2;else nz=bx.z1+r2;
      v.v*=-.3}});
  v.x=Math.max(-140,Math.min(140,nx));v.z=Math.max(-140,Math.min(140,nz));
  v.g.position.set(v.x,0,v.z);v.g.rotation.y=v.h;
  P.x=v.x;P.z=v.z;P.y=0;CLO.body.visible=false;
  var sy=Math.sin(v.h),cy=Math.cos(v.h),cam=CLO.cam;
  if(CLO.isTP()&&!CLO.isVR()){cam.position.set(v.x+sy*7,3.4,v.z+cy*7);cam.lookAt(v.x,1.2,v.z)}
  else cam.position.set(v.x+sy*.35,v.type==='car'?1.45:1.75,v.z+cy*.35);
  sa+=dt;if(sa>.1&&NET.connected){sa=0;NET.send({t:'vs',i:v.i,x:+v.x.toFixed(2),z:+v.z.toFixed(2),yaw:+v.h.toFixed(2),c:v.col})}
  $('speed').style.display='block';$('speed').textContent=Math.round(Math.abs(v.v)*3.6)+' km/h'});
})();
