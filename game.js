/* CITY LIFE ONLINE - Etapa 1 (+ hooks de hand tracking em window.CLO) */
(function(){
var $=function(i){return document.getElementById(i)};
var W=innerWidth,H=innerHeight;
var R=new THREE.WebGLRenderer({canvas:$('g'),antialias:false});
R.setPixelRatio(Math.min(devicePixelRatio||1,1.5));R.setSize(W,H);
var S=new THREE.Scene();S.fog=new THREE.Fog(0x87ceeb,40,150);
var cam=new THREE.PerspectiveCamera(70,W/H,.1,300);cam.rotation.order='YXZ';
var amb=new THREE.AmbientLight(0xffffff,.6),sun=new THREE.DirectionalLight(0xffffff,.8);
S.add(amb,sun);

/* ---------- Cidade ---------- */
var seed=7;function rnd(){seed=(seed*16807)%2147483647;return (seed-1)/2147483646}
var boxes=[],specials=[];
var G=new THREE.BoxGeometry(1,1,1);
function mat(c){return new THREE.MeshLambertMaterial({color:c})}
function add(g,m,x,y,z,sx,sy,sz){var o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);S.add(o);return o}
add(G,mat(0x2b2f36),0,-.05,0,400,.1,400);
var names={'1,0':['Loja',0xe84a5f],'-1,0':['Supermercado',0x2ecc71],'0,1':['Hospital',0xffffff],'0,-1':['Delegacia',0x3b6fe0],'1,1':['Posto',0xf1c40f]};
var pal=[0xc9b79c,0x9aa5b1,0xb08968,0x7d8fa3,0xd4a5a5,0x8e9aaf];
for(var i=-3;i<=3;i++)for(var j=-3;j<=3;j++){
  var cx=i*40,cz=j*40,k=i+','+j;
  add(G,mat(i==0&&j==0?0x3f9142:0x8a8d91),cx,.05,cz,30,.2,30);
  if(i==0&&j==0){
    for(var t=0;t<14;t++){var tx=cx+(rnd()-.5)*24,tz=cz+(rnd()-.5)*24;
      add(G,mat(0x6b4423),tx,1,tz,.6,2,.6);
      var c=new THREE.Mesh(new THREE.ConeGeometry(2,4.5,6),mat(0x1f7a35));c.position.set(tx,4,tz);S.add(c)}
    continue}
  if(names[k]){var h=14;add(G,mat(0xd9d9d9),cx,h/2,cz,20,h,20);var sg=add(G,mat(names[k][1]),cx,h+.8,cz,20.4,1.6,20.4);
    boxes.push({x0:cx-10,x1:cx+10,z0:cz-10,z1:cz+10,h:h});specials.push({n:names[k][0],x:cx,z:cz,sign:sg,c:names[k][1]});continue}
  for(var a=-1;a<=1;a+=2)for(var b=-1;b<=1;b+=2){
    if(rnd()<.3)continue;
    var bx=cx+a*8,bz=cz+b*8,bh=8+rnd()*24;
    add(G,mat(pal[Math.floor(rnd()*pal.length)]),bx,bh/2,bz,12,bh,12);
    add(G,mat(0x444a52),bx,bh+.3,bz,12.4,.6,12.4);
    boxes.push({x0:bx-6,x1:bx+6,z0:bz-6,z1:bz+6,h:bh})}
}
var coins=[];
var cg=new THREE.CylinderGeometry(.5,.5,.12,10),cm=new THREE.MeshLambertMaterial({color:0xffd400,emissive:0x665500});
for(var n=0;n<40;n++){var cc=new THREE.Mesh(cg,cm);cc.rotation.x=Math.PI/2;
  var onX=rnd()<.5,line=Math.floor(rnd()*6-3)*40+20,pos=(rnd()-.5)*240;
  cc.position.set(onX?pos:line,1.2,onX?line:pos);S.add(cc);coins.push(cc)}

/* ---------- Jogador ---------- */
var P={x:20,y:0,z:20,vy:0},yaw=0,pitch=0,money=(function(){try{return +localStorage.getItem('clo_money')||0}catch(e){return 0}})(),run=false,tp=false,vr=false;
var shirt=0xff7a1a;
var body=new THREE.Group(),torso=new THREE.Mesh(G,new THREE.MeshLambertMaterial({color:shirt}));
torso.scale.set(.7,1,.4);torso.position.y=1.1;
var head=new THREE.Mesh(new THREE.SphereGeometry(.28,10,8),mat(0xe0ac84));head.position.y=1.85;
var legs=new THREE.Mesh(G,mat(0x24324a));legs.scale.set(.6,.7,.35);legs.position.y=.35;
body.add(torso,head,legs);body.visible=false;S.add(body);
var COLORS=[0xff7a1a,0xe84a5f,0x3b6fe0,0x2ecc71,0x9b59b6,0xf1c40f];
function setShirt(c){shirt=c;torso.material.color.setHex(c);$('prev').style.background='#'+c.toString(16).padStart(6,'0');try{localStorage.setItem('clo_shirt',c)}catch(e){}}
$('sw').innerHTML=COLORS.map(function(c,i){return '<i data-c="'+i+'" style="background:#'+c.toString(16).padStart(6,'0')+'"></i>'}).join('');
$('sw').addEventListener('click',function(e){var i=e.target.getAttribute('data-c');if(i!==null)setShirt(COLORS[+i])});
try{var sv=localStorage.getItem('clo_shirt');if(sv)setShirt(+sv);else setShirt(shirt)}catch(e){setShirt(shirt)}

/* ---------- Entrada ---------- */
var playing=false,fwd=false,keys={w:0,a:0,s:0,d:0},joy={id:null,x0:0,y0:0,dx:0,dy:0},look={id:null,x:0,y:0},jump=false;
var sens=.005,gyro=false,gq=new THREE.Quaternion();
var zee=new THREE.Vector3(0,0,1),eu=new THREE.Euler(),q0=new THREE.Quaternion(),q1=new THREE.Quaternion(-Math.sqrt(.5),0,0,Math.sqrt(.5));
addEventListener('deviceorientation',function(e){
  if(e.alpha===null||e.alpha===undefined)return;gyro=true;
  var o=((screen.orientation&&screen.orientation.angle)||window.orientation||0)*Math.PI/180,d=Math.PI/180;
  eu.set(e.beta*d,e.alpha*d,-e.gamma*d,'YXZ');gq.setFromEuler(eu);gq.multiply(q1);gq.multiply(q0.setFromAxisAngle(zee,-o))});
function blocked(e){return e.target.closest&&e.target.closest('button,input,#plist,#chatbox')}
addEventListener('touchstart',function(e){
  if(!playing||blocked(e))return;e.preventDefault();
  if(vr){fwd=true;return}
  for(var i=0;i<e.changedTouches.length;i++){var t=e.changedTouches[i];
    if(t.clientX<W*.4&&joy.id===null){joy={id:t.identifier,x0:t.clientX,y0:t.clientY,dx:0,dy:0};
      var j=$('joy');j.style.display='block';j.style.left=(t.clientX-50)+'px';j.style.top=(t.clientY-50)+'px';$('knob').style.transform='none'}
    else if(look.id===null&&t.clientX>=W*.4){look={id:t.identifier,x:t.clientX,y:t.clientY}}}
},{passive:false});
addEventListener('touchmove',function(e){
  if(!playing)return;
  for(var i=0;i<e.changedTouches.length;i++){var t=e.changedTouches[i];
    if(t.identifier===joy.id){var dx=t.clientX-joy.x0,dy=t.clientY-joy.y0,l=Math.hypot(dx,dy),m=50;if(l>m){dx=dx/l*m;dy=dy/l*m}
      joy.dx=dx/m;joy.dy=dy/m;$('knob').style.transform='translate('+dx+'px,'+dy+'px)'}
    else if(t.identifier===look.id){yaw-=(t.clientX-look.x)*sens;pitch-=(t.clientY-look.y)*sens;
      pitch=Math.max(-1.4,Math.min(1.4,pitch));look.x=t.clientX;look.y=t.clientY}}
},{passive:false});
function tend(e){
  if(vr)fwd=e.touches.length>0;
  for(var i=0;i<e.changedTouches.length;i++){var t=e.changedTouches[i];
    if(t.identifier===joy.id){joy={id:null,x0:0,y0:0,dx:0,dy:0};$('joy').style.display='none'}
    if(t.identifier===look.id)look.id=null}}
addEventListener('touchend',tend);addEventListener('touchcancel',tend);
addEventListener('keydown',function(e){if(e.target&&e.target.tagName==='INPUT')return;var k=e.key.toLowerCase();if(k in keys)keys[k]=1;if(k==' ')jump=true;if(k=='e')act()});
addEventListener('keyup',function(e){var k=e.key.toLowerCase();if(k in keys)keys[k]=0});
var md=false;addEventListener('mousedown',function(e){if(playing&&!blocked(e))md=true});
addEventListener('mouseup',function(){md=false});
addEventListener('mousemove',function(e){if(md&&playing&&!vr){yaw-=e.movementX*sens;pitch=Math.max(-1.4,Math.min(1.4,pitch-e.movementY*sens))}});

var handFwd=false;
/* ---- Mãos virtuais (21 pontos do MediaPipe: palma + dedos + manga) ---- */
var HB=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
var skin=new THREE.MeshLambertMaterial({color:0xe0ac84,side:THREE.DoubleSide}),sleeveM=new THREE.MeshLambertMaterial({color:0xff7a1a});
var jg=new THREE.SphereGeometry(1,8,6),cg2=new THREE.CylinderGeometry(1,1,1,8,1,false),UP=new THREE.Vector3(0,1,0);
function mkHand(){
  var g=new THREE.Group(),j=[],b=[];
  for(var i=0;i<21;i++){var m=new THREE.Mesh(jg,skin);m.scale.setScalar(i==0?.024:(i%4==0?.0085:.0105));g.add(m);j.push(m)}
  HB.forEach(function(){var m=new THREE.Mesh(cg2,skin);g.add(m);b.push(m)});
  var pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(36),3));
  var palm=new THREE.Mesh(pg,skin);palm.frustumCulled=false;g.add(palm);
  var sl=new THREE.Mesh(cg2,sleeveM);g.add(sl);g.visible=false;S.add(g);
  return {g:g,j:j,b:b,palm:palm,sl:sl}}
function updHand(h,p){
  for(var i=0;i<21;i++)h.j[i].position.copy(p[i]);
  HB.forEach(function(e,k){var a=p[e[0]],c=p[e[1]],d=c.clone().sub(a),len=d.length(),m=h.b[k];
    var r=(e[0]==0||(e[0]%4==1&&e[1]%4==1))?.013:.0092;
    m.position.copy(a).addScaledVector(d,.5);m.scale.set(r,len,r);m.quaternion.setFromUnitVectors(UP,d.normalize())});
  var T=[[0,1,5],[0,5,9],[0,9,13],[0,13,17]],pa=h.palm.geometry.attributes.position,n=0;
  T.forEach(function(t){t.forEach(function(i){pa.setXYZ(n++,p[i].x,p[i].y,p[i].z)})});
  pa.needsUpdate=true;h.palm.geometry.computeVertexNormals();
  var back=p[0].clone().sub(p[9]).normalize();
  h.sl.position.copy(p[0]).addScaledVector(back,.07);h.sl.scale.set(.034,.14,.034);h.sl.quaternion.setFromUnitVectors(UP,back);
  sleeveM.color.copy(torso.material.color)}
var HV=[mkHand(),mkHand()],SM=[[],[]];
window.CLO={hands:[null,null],setWalk:function(v){handFwd=v},act:function(){act()},jump:function(){jump=true},toast:function(t){toast(t)},cam:cam,P:P,S:S,specials:specials,ticks:[],getMoney:function(){return money},addMoney:function(v){money=Math.max(0,money+v)},getShirt:function(){return shirt},isPlaying:function(){return playing},isVR:function(){return vr},isTP:function(){return tp},body:body,boxes:boxes,lock:false,getInput:function(){var cl=function(a){return Math.max(-1,Math.min(1,a))};return{x:cl(joy.dx+keys.d-keys.a),z:cl(-joy.dy+keys.w-keys.s),fwd:fwd||handFwd}}};
/* ---------- UI ---------- */
function show(id){document.querySelectorAll('.panel').forEach(function(p){p.style.display='none'});if(id)$(id).style.display='flex'}
function toast(t){var el=$('toast');el.textContent=t;el.style.opacity=1;clearTimeout(toast.t);toast.t=setTimeout(function(){el.style.opacity=0},1800)}
document.querySelectorAll('[data-back]').forEach(function(b){b.onclick=function(){show(null)}});
$('mCus').onclick=function(){show('pCus')};$('mGar').onclick=function(){show('pGar')};$('mSet').onclick=function(){show('pSet')};
$('mExit').onclick=function(){try{window.close()}catch(e){}$('menu').querySelector('div').textContent='Pode fechar esta aba.'};
$('cSens').oninput=function(){sens=this.value*.001};
function askGyro(){try{if(typeof DeviceOrientationEvent!=='undefined'&&DeviceOrientationEvent.requestPermission)DeviceOrientationEvent.requestPermission()}catch(e){}}
$('cVR').onchange=function(){vr=this.checked;if(vr)askGyro();document.body.classList.toggle('vrx',vr);fwd=false};
$('mPlay').onclick=function(){
  $('menu').style.display='none';show(null);$('hud').style.display='block';playing=true;
  try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen()}catch(e){}
  try{screen.orientation.lock('landscape').catch(function(){})}catch(e){}
  if(vr)askGyro();toast('Bem-vindo à cidade!')};
$('pause').onclick=function(){playing=false;fwd=false;$('hud').style.display='none';$('menu').style.display='flex'};
$('bJump').onclick=function(){jump=true};
$('bRun').onclick=function(){run=!run;this.style.background=run?'var(--ac)':'var(--pn)'};
$('bCam').onclick=function(){tp=!tp};
function near(){var best=null,bd=17;specials.forEach(function(s){var d=Math.hypot(s.x-P.x,s.z-P.z);if(d<bd){bd=d;best=s}});return best}
function act(){var s=near();if(CLO.onAct&&CLO.onAct(s))return;if(!s)return;
  if(s.n=='Loja'&&money>=50){money-=50;setShirt(COLORS[Math.floor(Math.random()*COLORS.length)]);toast('Comprou uma roupa nova (-$50)')}
  else if(s.n=='Loja')toast('Loja: roupas custam $50')
  else toast(s.n+': interior chega na Etapa 2')}
$('bAct').onclick=act;

/* ---------- Loop ---------- */
var tod=.3,last=performance.now(),mm=$('mini').getContext('2d');
var sky0=new THREE.Color(0x0a1030),sky1=new THREE.Color(0x87ceeb),skyC=new THREE.Color();
function collide(){
  for(var i=0;i<boxes.length;i++){var b=boxes[i];if(P.y>b.h)continue;
    var r=.5,x0=b.x0-r,x1=b.x1+r,z0=b.z0-r,z1=b.z1+r;
    if(P.x>x0&&P.x<x1&&P.z>z0&&P.z<z1){
      var dl=P.x-x0,dr=x1-P.x,dn=P.z-z0,df=z1-P.z,m=Math.min(dl,dr,dn,df);
      if(m==dl)P.x=x0;else if(m==dr)P.x=x1;else if(m==dn)P.z=z0;else P.z=z1}}
  P.x=Math.max(-140,Math.min(140,P.x));P.z=Math.max(-140,Math.min(140,P.z))}
function step(dt){
  tod=(tod+dt/240)%1;
  var k=Math.sin((tod-.25)*Math.PI*2),L=Math.max(.08,Math.min(1,k*1.4+.35));
  skyC.copy(sky0).lerp(sky1,L);S.background=skyC;S.fog.color.copy(skyC);
  amb.intensity=.25+.5*L;sun.intensity=.9*L;sun.position.set(60,Math.max(5,k*100),30);
  var hh=Math.floor(tod*24),mi=Math.floor((tod*24-hh)*60);$('clock').textContent=(hh<10?'0':'')+hh+':'+(mi<10?'0':'')+mi;
  if(!playing)return;
  var useG=vr&&gyro;
  if(useG){cam.quaternion.copy(gq)}else{cam.rotation.set(pitch,yaw,0)}
  var f=new THREE.Vector3(0,0,-1).applyQuaternion(cam.quaternion);f.y=0;if(f.lengthSq()<1e-4)f.set(-Math.sin(yaw),0,-Math.cos(yaw));f.normalize();
  var rx=-f.z,rz=f.x;
  var mx=0,mz=0;
  if(vr){if(fwd)mz=1}else{mx=joy.dx+keys.d-keys.a;mz=-joy.dy+keys.w-keys.s}
  if(handFwd)mz=1;
  if(CLO.lock){mx=0;mz=0}
  var l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l}
  var sp=run?9:5;
  P.x+=(f.x*mz+rx*mx)*sp*dt;collide();
  P.z+=(f.z*mz+rz*mx)*sp*dt;collide();
  if(jump&&P.y<=0){P.vy=8}jump=false;
  P.vy-=25*dt;P.y+=P.vy*dt;if(P.y<=0){P.y=0;P.vy=0}
  for(var i=0;i<coins.length;i++){var c=coins[i];c.rotation.z+=dt*3;
    if(Math.hypot(c.position.x-P.x,c.position.z-P.z)<1.6){money+=10;c.position.set((rnd()-.5)*240,1.2,Math.floor(rnd()*6-3)*40+20);toast('+$10')}}
  $('money').textContent='$ '+money;
  var s=near();$('bAct').style.display=s?'block':'none';if(s)$('bAct').textContent=s.n.slice(0,9).toUpperCase();
  var third=tp&&!vr;body.visible=third;body.position.set(P.x,P.y,P.z);body.rotation.y=yaw;
  if(third){var d=new THREE.Vector3(0,0,-1).applyQuaternion(cam.quaternion);cam.position.set(P.x-d.x*4,P.y+1.8-d.y*4,P.z-d.z*4)}
  else cam.position.set(P.x,P.y+1.7,P.z);
  for(var q=0;q<2;q++){var hd=CLO.hands[q],hv=HV[q];hv.g.visible=!!(hd&&hd.lm)&&playing&&(!tp||vr);
    if(hv.g.visible){var pts=[];
      for(var kk=0;kk<21;kk++){var l=hd.lm[kk],t=new THREE.Vector3((l.x-.5)*.9,(.5-l.y)*.7,-.7-l.z*.9);
        if(!SM[q][kk])SM[q][kk]=t.clone();else SM[q][kk].lerp(t,.55);
        pts.push(SM[q][kk].clone().applyQuaternion(cam.quaternion).add(cam.position))}
      updHand(hv,pts)}else SM[q]=[]}
  for(var z=0;z<CLO.ticks.length;z++)CLO.ticks[z](dt);
  drawMini()}
function drawMini(){
  mm.clearRect(0,0,100,100);mm.fillStyle='#8a8d91';var sc=100/280;
  boxes.forEach(function(b){mm.fillRect((b.x0+140)*sc,(b.z0+140)*sc,(b.x1-b.x0)*sc,(b.z1-b.z0)*sc)});
  mm.fillStyle='#ffd400';coins.forEach(function(c){mm.fillRect((c.position.x+140)*sc-1,(c.position.z+140)*sc-1,2,2)});
  mm.save();mm.translate((P.x+140)*sc,(P.z+140)*sc);mm.rotate(-yaw+Math.PI);mm.fillStyle='#ff3b3b';
  mm.beginPath();mm.moveTo(0,-5);mm.lineTo(4,4);mm.lineTo(-4,4);mm.fill();mm.restore()}
function render(){
  if(!vr){R.setScissorTest(false);R.setViewport(0,0,W,H);cam.aspect=W/H;cam.updateProjectionMatrix();R.render(S,cam);return}
  R.setScissorTest(true);cam.aspect=(W/2)/H;cam.updateProjectionMatrix();
  var right=new THREE.Vector3(1,0,0).applyQuaternion(cam.quaternion).multiplyScalar(.032),base=cam.position.clone();
  for(var e=0;e<2;e++){R.setViewport(e*W/2,0,W/2,H);R.setScissor(e*W/2,0,W/2,H);
    cam.position.copy(base).addScaledVector(right,e?1:-1);R.render(S,cam)}
  cam.position.copy(base)}
function loop(now){requestAnimationFrame(loop);var dt=Math.min(.05,(now-last)/1000);last=now;step(dt);render()}
addEventListener('resize',function(){W=innerWidth;H=innerHeight;R.setSize(W,H)});
cam.position.set(P.x,1.7,P.z);requestAnimationFrame(loop);
})();
