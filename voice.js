/* VoiceManager - chat de voz WebRTC (P2P), opcional, com mudo e volume por distância */
(function(){
var $=function(i){return document.getElementById(i)};
var on=false,want=false,muted=false,stream=null,pcs={},auds={},pend={},mp={};
var ICE={iceServers:[{urls:'stun:stun.l.google.com:19302'}]};
window.VOICE={isOn:function(){return on},isMuted:function(id){return !!mp[id]},toggleMute:function(id){mp[id]=!mp[id]}};
function mk(id){
  var pc=new RTCPeerConnection(ICE);pcs[id]=pc;pend[id]=pend[id]||[];
  stream.getTracks().forEach(function(t){pc.addTrack(t,stream)});
  pc.onicecandidate=function(e){if(e.candidate)NET.send({t:'sig',to:id,d:{ice:e.candidate}})};
  pc.ontrack=function(e){var a=auds[id]||(auds[id]=new Audio());a.srcObject=e.streams[0];a.play().catch(function(){})};
  pc.onconnectionstatechange=function(){if(pc.connectionState==='failed')drop(id)};
  return pc}
function drop(id){if(pcs[id]){pcs[id].close();delete pcs[id]}if(auds[id]){auds[id].srcObject=null;delete auds[id]}delete pend[id]}
function flush(id,pc){(pend[id]||[]).forEach(function(c){pc.addIceCandidate(c).catch(function(){})});pend[id]=[]}
async function call(id){var pc=mk(id),o=await pc.createOffer();await pc.setLocalDescription(o);NET.send({t:'sig',to:id,d:{sdp:pc.localDescription}})}
function connectTo(id){if(!on||pcs[id])return;if(NET.id<id)call(id).catch(function(){})}
async function onSig(m){
  if(!on)return;var id=m.from,d=m.d,pc=pcs[id];
  if(d.sdp){
    if(d.sdp.type==='offer'){if(pc){pc.close();delete pcs[id]}
      pc=mk(id);await pc.setRemoteDescription(d.sdp);flush(id,pc);
      var a=await pc.createAnswer();await pc.setLocalDescription(a);NET.send({t:'sig',to:id,d:{sdp:pc.localDescription}})}
    else if(pc){await pc.setRemoteDescription(d.sdp);flush(id,pc)}}
  else if(d.ice){if(pc&&pc.remoteDescription)pc.addIceCandidate(d.ice).catch(function(){});else(pend[id]=pend[id]||[]).push(d.ice)}}
async function start(){
  if(on)return;
  try{stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}})}
  catch(e){$('cVoice').checked=false;want=false;alert('Microfone indisponível: '+e.message);return}
  on=true;muted=false;$('bMic').style.display='block';$('bMic').textContent='🎤';
  NET.send({t:'v',on:true});
  Object.keys(NET.players).forEach(function(id){if(NET.players[id].v)connectTo(+id)});CLO.toast('Chat de voz ligado')}
function stop(){
  on=false;if(stream)stream.getTracks().forEach(function(t){t.stop()});stream=null;
  Object.keys(pcs).forEach(drop);$('bMic').style.display='none';NET.send({t:'v',on:false})}
$('cVoice').onchange=function(){want=this.checked;if(want&&NET.connected)start();if(!want)stop()};
$('bMic').onclick=function(){if(!stream)return;muted=!muted;stream.getAudioTracks()[0].enabled=!muted;this.textContent=muted?'🔇':'🎤'};
window.addEventListener('load',function(){NET.on(function(m){
  if(m.t==='welcome'&&want)start();
  else if(m.t==='v'){if(m.on)connectTo(m.id);else drop(m.id)}
  else if(m.t==='leave')drop(m.id);
  else if(m.t==='closed')stop();
  else if(m.t==='sig')onSig(m).catch(function(){})})});
CLO.ticks.push(function(){for(var id in auds)auds[id].volume=mp[id]?0:Math.max(0,1-NET.dist(+id)/60)});
})();
