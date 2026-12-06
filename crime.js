/* CrimeManager - assalto a lojas (estilo GTA, sem violência gráfica) */
(function(){
var $=function(i){return document.getElementById(i)};
var RO=['Loja','Supermercado','Posto'],until={},wanted=0,wt=0,prog=0,robbing=null,pending=false;
var now=function(){return Date.now()};
CLO.setStoreCooldown=function(n,rem){until[n]=now()+rem};
CLO.onRobbed=function(n,by,rem,mine){until[n]=now()+rem;if(!mine)CLO.toast('🚨 '+n+' assaltada por '+by+'!')};
CLO.onAct=function(s){
  if(s&&s.n==='Delegacia'&&wanted>0){var l=Math.floor(CLO.getMoney()*.3);CLO.addMoney(-l);wanted=0;CLO.toast('Você se entregou: -$'+l);return true}
  return false};
function nearStore(){var P=CLO.P,best=null,bd=17;
  CLO.specials.forEach(function(s){if(RO.indexOf(s.n)<0)return;var d=Math.hypot(s.x-P.x,s.z-P.z);if(d<bd){bd=d;best=s}});return best}
function start(){var s=nearStore();if(!s||robbing||pending)return;
  if((until[s.n]||0)>now()){CLO.toast(s.n+': já foi assaltada, volte depois');return}
  robbing=s;prog=0;CLO.toast('Assaltando '+s.n+'... fique perto!')}
function reward(a){CLO.addMoney(a);wanted=3;wt=0;CLO.toast('💰 +$'+a+' roubados! Procurado ★★★')}
function finish(s){
  if(NET.connected){pending=true;NET.send({t:'rob',store:s.n});setTimeout(function(){pending=false},5000)}
  else{until[s.n]=now()+120000;reward(150+Math.floor(Math.random()*350))}}
$('bRob').onclick=start;
addEventListener('keydown',function(e){if(e.target.tagName!=='INPUT'&&e.key.toLowerCase()==='r')start()});
window.addEventListener('load',function(){NET.on(function(m){
  if(m.t==='robok'){pending=false;until[m.store]=now()+120000;reward(m.amount)}
  else if(m.t==='robfail'){pending=false;CLO.toast(m.msg)}})});
CLO.ticks.push(function(dt){
  var s=nearStore();$('bRob').style.display=s?'block':'none';
  if(robbing){
    if(s!==robbing){robbing=null;prog=0;CLO.toast('Assalto cancelado')}
    else{prog+=dt/6;if(prog>=1){var r=robbing;robbing=null;prog=0;finish(r)}}}
  $('robwrap').style.display=robbing?'block':'none';$('robbar').style.width=(prog*100)+'%';
  if(wanted>0){wt+=dt;if(wt>25){wt=0;wanted--}}
  $('wanted').textContent=wanted?'★'.repeat(wanted)+'☆'.repeat(3-wanted):'';
  CLO.specials.forEach(function(sp){if(!sp.sign)return;
    if((until[sp.n]||0)>now())sp.sign.material.color.setHex(Math.floor(now()/300)%2?0xff0000:0x0000ff);
    else sp.sign.material.color.setHex(sp.c)})});
})();
