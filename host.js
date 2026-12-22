const lastSeen=[0,0]
const padConnected=[false,false],peers=[],slots=[...document.querySelectorAll('.slot')],masks=[0,0],seq=[-1,-1],ready=[false,false]
const dock=document.querySelector('#dock'),enable=document.querySelector('#enable')
enable.onclick=()=>{if(!audio)setupAudio(new AudioContext());audio.resume();enable.hidden=true}
function press(k,down){
 const event=new KeyboardEvent(down?'keydown':'keyup',{key:k})
 window.dispatchEvent(event)
}
function tap(k){press(k,true);press(k,false)}
function input(i,m){
 if(!Number.isSafeInteger(m?.seq)||m.seq<=seq[i]||!Number.isInteger(m.mask))return
 seq[i]=m.seq;lastSeen[i]=performance.now()
 let old=masks[i],next=m.mask&127
 masks[i]=next
 keys[i].forEach((key,n)=>{
 let bit=1<<n
 if((old^next)&bit){press(key,!!(next&bit));if(state==='select')ready[i]=false}
 })
 if(m.action==='page'&&state==='select'){tap(i?'o':'q');ready[i]=false}
 if(m.action==='pause'&&['fight','intro'].includes(state))tap('p')
 if(m.action==='exit'&&(paused||state==='end'))tap('escape')
 if(m.action==='start'){
 if(paused)tap('p')
 else if(state==='select'||state==='end'){
 ready[i]=!!frames
 if(ready.every(Boolean)&&padConnected.every(Boolean)){ready.fill(false);tap('enter')}
 }}
}
function drop(i){
 const oldPeer=peers[i];peers[i]=null;oldPeer?.close()
 if(padConnected[i]&&!paused&&['fight','intro'].includes(state))tap('p')
 padConnected[i]=false;ready.fill(false);seq[i]=-1;masks[i]=0;keys[i].forEach(k=>press(k,false))
}
let previous=['','']
function update(){
 dock.hidden=state!=="select"&&!paused&&!(state==="end"&&!padConnected.every(Boolean))
 slots.forEach((s,i)=>{
 if(padConnected[i]&&performance.now()-lastSeen[i]>3500&&!paused&&['fight','intro'].includes(state)){keys[i].forEach(k=>press(k,false));masks[i]=0;tap('p')}
 s.hidden=padConnected[i]
 let status={name:names[pick[i]],state:paused?'paused':state,ready:ready[i],other:padConnected[1-i],loaded:!!frames}
 let str=JSON.stringify(status)
 if(peers[i]&&str!==previous[i]){peers[i].send(status);previous[i]=str}
 })
 if(state!=='select'&&state!=='end')ready.fill(false)
 requestAnimationFrame(update)
}
update()
const randomId=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join('')
const hub=new Peer('dms'+randomId()), tickets=[randomId(),randomId()]
function displaySlot(i){
 const slot=slots[i],url=new URL('pad.html',location.href)
 url.hash=hub.id+'.'+tickets[i]
 drawCode(slot.querySelector('canvas'),url.href)
 slot.querySelector('small').textContent='Scan met je camera'
}
hub.on('open',()=>slots.forEach((_,i)=>displaySlot(i)))
hub.on('connection',c=>{
 const i=tickets.indexOf(c.metadata?.ticket)
 c.on('open',()=>{
 if(i<0||peers[i]||tickets[i]!==c.metadata.ticket){c.close();return}
 peers[i]=c;lastSeen[i]=performance.now();previous[i]='';padConnected[i]=true
 c.send({player:i+1})
 })
 c.on('data',m=>{if(peers[i]===c)input(i,m)})
 function leave(){
 if(peers[i]!==c)return
 drop(i);tickets[i]=randomId();displaySlot(i)
 }
 c.on('close',leave);c.on('error',leave)
})
hub.on('error',e=>{if(!hub.open)slots.forEach(s=>s.querySelector('small').textContent='PeerJS offline · herlaad')})
setInterval(()=>{
 if(hub.disconnected&&!hub.destroyed)hub.reconnect()
 for(let i of [0,1])if(peers[i]&&performance.now()-lastSeen[i]>5000)peers[i].close()
},1500)
