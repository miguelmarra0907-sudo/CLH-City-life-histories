/* CITY LIFE ONLINE - servidor (site + WebSocket). Rode: npm install && node server.js */
const http=require('http'),fs=require('fs'),path=require('path'),{WebSocketServer}=require('ws');
const FILES=new Set(['index.html','game.js','handtracking.js','crime.js','online.js','voice.js','vehicles.js']);
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8'};
const srv=http.createServer((req,res)=>{
  const f=req.url.split('?')[0].replace(/^\//,'')||'index.html';
  if(!FILES.has(f)){res.writeHead(404);return res.end('404')}
  fs.readFile(path.join(__dirname,f),(e,d)=>{
    if(e){res.writeHead(404);return res.end('404')}
    res.writeHead(200,{'Content-Type':MIME[path.extname(f)]});res.end(d)})});
const wss=new WebSocketServer({server:srv,maxPayload:16384});
const STORES={Loja:[40,0],Supermercado:[-40,0],Posto:[40,40]};
const rooms=new Map();let nid=1,pubN=0;
const send=(c,o)=>{if(c.ws.readyState===1)c.ws.send(JSON.stringify(o))};
const bcast=(r,o,except)=>r.clients.forEach(c=>{if(c!==except)send(c,o)});
function leave(c){
  const r=c.room;if(!r)return;
  if(c.veh!=null&&r.veh[c.veh]){r.veh[c.veh].o=0;bcast(r,{t:'vown',i:c.veh,o:0},c)}
  r.clients.delete(c);bcast(r,{t:'leave',id:c.id});
  if(!r.clients.size)rooms.delete(r.name);c.room=null}
wss.on('connection',ws=>{
  const c={id:nid++,ws,name:'Jogador',color:0xff7a1a,room:null,x:20,y:0,z:20,yaw:0,v:false,lp:0,lc:0};
  ws.on('message',raw=>{
    let m;try{m=JSON.parse(raw)}catch(e){return}
    const now=Date.now();
    if(m.t==='join'&&!c.room){
      const code=String(m.room||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);
      let r;
      if(m.mode==='create'){
        let k;do{k=Array.from({length:6},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random()*32)]).join('')}while(rooms.has(k));
        r={name:k,priv:true,clients:new Set(),stores:{},veh:{}};rooms.set(k,r)}
      else if(m.mode==='join'){
        r=rooms.get(code);if(!r||!r.priv){send(c,{t:'err',msg:'Sala privada não encontrada'});return ws.close()}}
      else{
        for(const x of rooms.values())if(!x.priv&&x.clients.size<16){r=x;break}
        if(!r){const k='pub'+(++pubN);r={name:k,priv:false,clients:new Set(),stores:{},veh:{}};rooms.set(k,r)}}
      if(r.clients.size>=16){send(c,{t:'err',msg:'Sala cheia'});return ws.close()}
      c.name=String(m.name||'Jogador').slice(0,16)||'Jogador';c.color=(m.color|0)&0xffffff;c.room=r;
      const others=[...r.clients].map(o=>({id:o.id,name:o.name,color:o.color,x:o.x,y:o.y,z:o.z,yaw:o.yaw,v:o.v}));
      const stores={};for(const k in r.stores)if(r.stores[k]>now)stores[k]=r.stores[k]-now;
      r.clients.add(c);
      send(c,{t:'welcome',id:c.id,room:r.name,priv:r.priv,players:others,stores,veh:r.veh});
      bcast(r,{t:'join',p:{id:c.id,name:c.name,color:c.color,x:c.x,y:c.y,z:c.z,yaw:0,v:false}},c);
      return}
    const r=c.room;if(!r)return;
    if(m.t==='p'){
      if(now-c.lp<60)return;c.lp=now;
      if(![m.x,m.y,m.z,m.yaw].every(Number.isFinite))return;
      c.x=m.x;c.y=m.y;c.z=m.z;c.yaw=m.yaw;
      bcast(r,{t:'p',id:c.id,x:c.x,y:c.y,z:c.z,yaw:c.yaw},c)}
    else if(m.t==='chat'){
      if(now-c.lc<400)return;c.lc=now;
      const text=String(m.text||'').slice(0,120).trim();if(!text)return;
      bcast(r,{t:'chat',id:c.id,name:c.name,text})}
    else if(m.t==='v'){c.v=!!m.on;bcast(r,{t:'v',id:c.id,on:c.v},c)}
    else if(m.t==='sig'){
      const to=[...r.clients].find(o=>o.id===m.to);if(to&&m.d)send(to,{t:'sig',from:c.id,d:m.d})}
    else if(m.t==='venter'){
      const i=m.i|0;if(i<0||i>63)return;const v=r.veh[i]||(r.veh[i]={o:0,x:0,z:0,yaw:0,c:0});
      if(v.o&&v.o!==c.id)return send(c,{t:'vdeny',i});
      if(c.veh!=null&&c.veh!==i&&r.veh[c.veh]){r.veh[c.veh].o=0;bcast(r,{t:'vown',i:c.veh,o:0})}
      v.o=c.id;c.veh=i;bcast(r,{t:'vown',i,o:c.id})}
    else if(m.t==='vexit'){const i=m.i|0,v=r.veh[i];if(v&&v.o===c.id){v.o=0;c.veh=null;bcast(r,{t:'vown',i,o:0})}}
    else if(m.t==='vs'){
      const i=m.i|0,v=r.veh[i];if(!v||v.o!==c.id||now-(c.lv||0)<60)return;c.lv=now;
      if(![m.x,m.z,m.yaw].every(Number.isFinite))return;
      v.x=m.x;v.z=m.z;v.yaw=m.yaw;v.c=(m.c|0)&0xffffff;bcast(r,{t:'vs',i,x:v.x,z:v.z,yaw:v.yaw,c:v.c},c)}
    else if(m.t==='rob'){
      const s=STORES[m.store];if(!s)return;
      if(Math.hypot(c.x-s[0],c.z-s[1])>25)return send(c,{t:'robfail',msg:'Você está longe demais'});
      if((r.stores[m.store]||0)>now)return send(c,{t:'robfail',msg:m.store+' já foi assaltada'});
      const cd=120000,amount=150+Math.floor(Math.random()*350);
      r.stores[m.store]=now+cd;
      send(c,{t:'robok',store:m.store,amount});
      bcast(r,{t:'robbed',store:m.store,by:c.name,id:c.id,rem:cd})}
  });
  ws.on('close',()=>leave(c));ws.on('error',()=>{});
});
srv.listen(process.env.PORT||3000,()=>console.log('CITY LIFE ONLINE rodando'));
