/* Collega i telefoni attraverso server MQTT pubblici. Dal codice nel link nascono il nome del canale
   e la chiave: ai server passano solo dati cifrati. Offre alla pagina la stessa "stanza" dell'artefatto. */
{
const BROKERS=window.LUPUS_BROKERS||['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081/mqtt'];
const enc=new TextEncoder(),dec=new TextDecoder(),sha=t=>crypto.subtle.digest('SHA-256',enc.encode(t));
const url64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');
const get=k=>{try{return localStorage.getItem(k)}catch{return null}},put=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const m=location.hash.match(/^#([\w-]{22})([\w-]{16})$/);
let code=get('lupus-tavolo');const owner=!m||m[1]==code;
if(owner&&!code){code=url64(crypto.getRandomValues(new Uint8Array(16)));put('lupus-tavolo',code)}
if(!owner)code=m[1];
addEventListener('hashchange',()=>location.reload());
const print=async k=>url64(await sha('chi ospita '+k)).slice(0,16);
let room;
async function open(){
 const topic='lupus-in-fabula/'+url64(await sha('canale '+code)).slice(0,24),key=await crypto.subtle.importKey('raw',await sha('chiave '+code),'AES-GCM',false,['encrypt','decrypt']);
 const me=url64(crypto.getRandomValues(new Uint8Array(9))),peers=new Map(),ids=new Set(),on={},st={p:[],c:[]};let mine={},seq=0,clients=[],up=false,queued=false;
 const say=async o=>{const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify({...o,f:me,s:seq=Math.max(Date.now(),seq+1)})))),b=new Uint8Array(12+c.length);b.set(iv);b.set(c,12);for(const x of clients)if(x.connected)x.publish(topic,b)};
 const tell=()=>{const l=[...peers.values()].map(({presence,updatedAt,peer})=>({peer,presence,updatedAt,kind:'viewer',sameTab:peer==me}));for(const f of st.p)f({peers:l})};
 const beat=()=>say({t:'p',d:mine}).catch(()=>{});
 const soon=()=>{if(!queued){queued=true;setTimeout(()=>{queued=false;beat()},40)}};
 const hear=async buf=>{let o;try{o=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:buf.slice(0,12)},key,buf.slice(12))))}catch{return}
  if(o.f==me)return;const id=o.f+o.s;if(ids.has(id))return;ids.add(id);if(ids.size>3000)ids.delete(ids.values().next().value);
  if(o.t=='p'){const q=peers.get(o.f),j=JSON.stringify(o.d);if(q&&q.s>o.s)return;peers.set(o.f,{peer:o.f,presence:o.d||{},j,s:o.s,seen:Date.now(),updatedAt:q&&q.j==j?q.updatedAt:Date.now()});if(!q)soon();if(!q||q.j!=j)tell()}
  else if(o.t=='bye'){if(peers.delete(o.f))tell()}
  else if(o.t=='e'){/* solo chi ha creato il link può parlare da arbitro */if(m&&await print(o.d?.k||'')!=m[2])return;on[o.n]?.({topic:o.n,data:o.d})}};
 const link=()=>{const u=clients.some(c=>c.connected);if(u!=up){up=u;st.c.forEach(f=>f(u))}};
 peers.set(me,{peer:me,presence:mine,updatedAt:0,seen:Infinity});
 clients=BROKERS.map(b=>{const c=mqtt.connect(b,{reconnectPeriod:2000,connectTimeout:8000,keepalive:15,clean:true,clientId:'lif-'+url64(crypto.getRandomValues(new Uint8Array(9)))});
  c.on('connect',()=>c.subscribe(topic,()=>{link();soon()}));c.on('close',link);c.on('error',()=>{});c.on('message',(_,p)=>hear(new Uint8Array(p)));return c});
 setInterval(()=>{beat();let x=0;for(const[k,q]of peers)if(Date.now()-q.seen>16000){peers.delete(k);x=1}if(x)tell()},5000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){for(const c of clients)if(!c.connected)c.reconnect();soon()}});
 addEventListener('pagehide',()=>say({t:'bye'}).catch(()=>{}));
 await new Promise(r=>{const t=setInterval(()=>{if(up){clearInterval(t);r()}},50);setTimeout(()=>{clearInterval(t);r()},9000)});
 return{id:code,
  presence:async p=>{mine={...mine,...p};for(const k in mine)if(mine[k]===null)delete mine[k];peers.get(me).presence=mine;soon();tell()},
  emit:(n,d)=>say({t:'e',n,d}),on:(n,f)=>{on[n]=f},onPeers:f=>{st.p.push(f);setTimeout(tell)},onConnection:f=>{st.c.push(f);setTimeout(()=>f(up))},
  link:async k=>location.href.split('#')[0]+'#'+code+await print(k)}}
window.claude={use:async n=>n=='room'?room??=open():n=='user'?{canEdit:async()=>owner}:null};
window.LUPUS_SITO=true;
}
