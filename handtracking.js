/* HandTrackingManager - MediaPipe Hands (camera traseira do celular)
   Gestos: punho fechado = andar | pinça (polegar+indicador) = usar/interagir
   As mãos aparecem como mãos 3D (palma, dedos e manga) na frente da câmera do jogo. */
(function(){
var video=document.createElement('video');video.setAttribute('playsinline','');video.muted=true;
var hands=null,on=false,busy=false,pinchHeld=false,lastT=0;
function d(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function onResults(r){
  var L=r.multiHandLandmarks||[],walk=false,pinch=false;
  CLO.hands[0]=CLO.hands[1]=null;
  L.slice(0,2).forEach(function(lm,i){
    var palm=d(lm[0],lm[9])||.1;
    var tips=[8,12,16,20].reduce(function(s,k){return s+d(lm[k],lm[0])},0)/4/palm;
    if(tips<1.05)walk=true;
    if(d(lm[4],lm[8])/palm<.28)pinch=true;
    CLO.hands[i]={x:lm[9].x,y:lm[9].y,lm:lm};
  });
  CLO.setWalk(walk);
  if(pinch&&!pinchHeld)CLO.act();
  pinchHeld=pinch;
}
async function loop(t){
  if(!on)return;requestAnimationFrame(loop);
  if(busy||t-lastT<50||video.readyState<2)return;
  busy=true;lastT=t;try{await hands.send({image:video})}catch(e){}busy=false;
}
async function start(){
  if(typeof Hands==='undefined')throw new Error('MediaPipe não carregou (precisa de internet).');
  if(!navigator.mediaDevices)throw new Error('Câmera exige HTTPS ou localhost.');
  var s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:320,height:240}});
  video.srcObject=s;await video.play();
  hands=new Hands({locateFile:function(f){return 'https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/'+f}});
  hands.setOptions({maxNumHands:2,modelComplexity:0,minDetectionConfidence:.6,minTrackingConfidence:.5});
  hands.onResults(onResults);on=true;requestAnimationFrame(loop);
}
function stop(){on=false;CLO.setWalk(false);CLO.hands[0]=CLO.hands[1]=null;
  if(video.srcObject)video.srcObject.getTracks().forEach(function(t){t.stop()})}
var cb=document.getElementById('cHand');
cb.onchange=function(){
  if(cb.checked){start().then(function(){CLO.toast('Hand tracking ligado')}).catch(function(e){cb.checked=false;alert('Hand tracking falhou: '+e.message)})}
  else stop();
};
})();
