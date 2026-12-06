/* MultiplayerManager - WebSocket, jogadores remotos, chat de texto, lista de jogadores */
(function(){
var $=function(i){return document.getElementById(i)};
var err=false,manual=false,ws=null,players={},rem={},hs=[],logs=[];
var NET=window.NET={connected:false,id:null,players:players,
  send:function(o){if(ws&&ws.readyState===1)ws.send(JSON.stringify(o))},
  on:function(f){hs.push(f)},
  setVisible:function(id,v){if(rem[id])rem[id].g.visible=v},
  dist:function(id){var r=rem[id];return r?Math.hypot(r.g.position.x-CLO.P.x,r.g.position.z-CLO.P.z):999}};
function tag(t){var c=document.createElement('canvas');c.width=256;c.height=64;var g=c.getContext('2d');
  g.font='bold 32px sans-serif';g.textAlign='center';g.fillStyle='rgba(0,0,0,.55)';g.fillRect(0,8,256,48);g.fillStyle='#fff';g.fillText(t,128,44);
  var s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));s.scale.set(1.6,.4,1);s.position.y=2.4;return s}
function avatar(p){var g=new THREE.Group(),L=function(c){return new THREE.MeshLambertMaterial({color:c})};
  var t=new THREE.Mesh(new THREE.BoxGeometry(.7,1,.4),L(p.color));t.position.y=1.1;
  var h=new THREE.Mesh(new THREE.SphereGeometry(.28,10,8),L(0xe0ac84));h.position.y=1.85;
  var l=new THREE.Mesh(new THREE.BoxGeometry(.6,.7,.35),L(0x24324a));l.position.y=.35;
  g.add(t,h,l,tag(p.name));CLO.S.add(g);return g}
function addP(p){players[p.id]=p;var g=avatar(p);g.position.set(p.x||0,p.y||0,p.z||0);
  rem[p.id]={g:g,t:new THREE.Vector3(p.x||0,p.y||0,p.z||0),yaw:p.yaw||0};list()}
function delP(id){var r=rem[id];if(r){CLO.S.remove(r.g);delete rem[id]}delete players[id];list()}
function log(t){logs.push(t);if(logs.length>5)logs.shift();var el=$('chatlog');el.textContent='';
  logs.forEach(function(l){var d=document.createElement('div');d.textContent=l;el.appendChild(d)});
  clearTimeout(log.t);log.t=setTimeout(function(){logs=[];el.textContent=''},9000)}
function list(){var el=$('plist');el.textContent='';var n=document.createElement('div');
  n.textContent=(NET.room?(NET.priv?'🔒 Código: '+NET.room:'Sala pública')+' · ':'')+'Online: '+(Object.keys(players).length+1);n.onclick=function(){try{navigator.clipboard.writeText(NET.room||'')}catch(e){}CLO.toast('Código copiado')};el.appendChild(n);
  Object.keys(players).forEach(function(id){var p=players[id],r=document.createElement('div');r.textContent=p.name+(p.v?' 🎤 ':' ');
    if(window.VOICE&&p.v){var b=document.createElement('button');b.textContent=VOICE.isMuted(id)?'🔇':'🔊';b.onclick=function(){VOICE.toggleMute(id);list()};r.appendChild(b)}
    el.appendChild(r)})}
function onMsg(m){
  switch(m.t){
  case 'welcome':NET.id=m.id;NET.room=m.priv?m.room:'';NET.priv=!!m.priv;m.players.forEach(addP);
    Object.keys(m.stores).forEach(function(k){CLO.setStoreCooldown(k,m.stores[k])});
    var lab=m.priv?'Sala privada '+m.room:'Sala pública';$('netst').textContent='Online · '+lab;CLO.toast(lab);list();break;
  case 'join':addP(m.p);log(m.p.name+' entrou');break;
  case 'leave':if(players[m.id])log(players[m.id].name+' saiu');delP(m.id);break;
  case 'p':var r=rem[m.id];if(r){r.t.set(m.x,m.y,m.z);r.yaw=m.yaw}break;
  case 'chat':log(m.name+': '+m.text);break;
  case 'v':if(players[m.id]){players[m.id].v=m.on;list()}break;
  case 'robbed':CLO.onRobbed(m.store,m.by,m.rem,m.id===NET.id);break;
  case 'err':CLO.toast(m.msg);$('netst').textContent=m.msg;err=true;break;
  case 'full':CLO.toast('Sala cheia');break}
  hs.forEach(function(f){f(m)})}
function connect(mode){
  if(ws)return;
  if(!location.host||location.protocol==='file:'){$('netst').textContent='Offline (sem servidor)';return}
  try{ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host)}catch(e){ws=null;return}
  ws.onopen=function(){NET.connected=true;NET.send({t:'join',name:$('nick').value||'Jogador',color:CLO.getShirt(),mode:mode,room:$('room').value})};
  ws.onmessage=function(e){try{onMsg(JSON.parse(e.data))}catch(x){}};
  ws.onclose=function(){if(ws&&ws!==this)return;NET.connected=false;NET.id=null;ws=null;
    Object.keys(players).forEach(delP);hs.forEach(function(f){f({t:'closed'})});
    if(err){err=false;$('pause').click();return}
    if(manual){manual=false;return}
    $('netst').textContent='Offline';CLO.toast('Sem conexão: modo offline')}}
var mode='public';
$('mCreate').onclick=function(){mode='create';$('mPlay').click()};
$('mPlay').addEventListener('click',function(){var m=mode==='create'?'create':($('room').value.trim()?'join':'public');mode='public';connect(m)});
$('pause').addEventListener('click',function(){if(ws){manual=true;ws.close()}});
setInterval(function(){
  if(!NET.connected||!CLO.isPlaying())return;
  var d=new THREE.Vector3(0,0,-1).applyQuaternion(CLO.cam.quaternion),P=CLO.P;
  NET.send({t:'p',x:+P.x.toFixed(2),y:+P.y.toFixed(2),z:+P.z.toFixed(2),yaw:+Math.atan2(-d.x,-d.z).toFixed(2)})},100);
CLO.ticks.push(function(dt){var k=Math.min(1,dt*10);
  for(var id in rem){var r=rem[id];r.g.position.lerp(r.t,k);
    var a=r.yaw-r.g.rotation.y;while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;r.g.rotation.y+=a*k}});
function sendChat(){var i=$('chatIn'),t=i.value.trim();if(!t)return;i.value='';
  if(NET.connected)NET.send({t:'chat',text:t});else log('Você: '+t)}
$('bChat').onclick=function(){var b=$('chatbox');b.style.display=b.style.display==='flex'?'none':'flex';if(b.style.display==='flex')$('chatIn').focus()};
$('chatSend').onclick=sendChat;
$('chatIn').addEventListener('keydown',function(e){if(e.key==='Enter')sendChat()});
$('bList').onclick=function(){var p=$('plist');p.style.display=p.style.display==='block'?'none':'block';list()};
list();
})();
