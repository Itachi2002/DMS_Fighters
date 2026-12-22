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
 peers[i]?.close();peers[i]=null
 if(padConnected[i]&&!paused&&['fight','intro'].includes(state))tap('p')
 padConnected[i]=false;ready.fill(false);seq[i]=-1;masks[i]=0;keys[i].forEach(k=>press(k,false))
}
let previous=['','']
function update(){
 dock.hidden=state!=='select'&&!paused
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
async function connect(){
 const secret=location.hash.slice(1)||sessionStorage.admin
 sessionStorage.admin=secret;history.replaceState(null,'',location.pathname)
 const res=await fetch('./new',{method:'POST',headers:{Authorization:secret}})
 if(!res.ok)throw Error('Open via het startbestand')
 const {id,tokens}=await res.json()
 await linkRoom(id,tokens[0],({type,index,data},send)=>{
 let i=index-1
 if(type==='offline'){for(let j of [0,1]){drop(j);slots[j].querySelector('small').textContent='Offline · vernieuw scherm'}return}
 if(type==='open')slots.forEach((s,j)=>{
 const url=new URL('pad.html',location.href);url.hash=id+'.'+tokens[j+1]
 drawCode(s.querySelector('canvas'),url.href)
 s.querySelector('small').textContent='Scan met je camera'
 })
 if(type==='join'){
 lastSeen[i]=performance.now();previous[i]='';padConnected[i]=true
 peers[i]=pair(true,m=>send(index,m),m=>input(i,m))}
 if(type==='leave')drop(i)
 if(type==='message')peers[i]?.signal(data)
 })
}
connect().catch(e=>slots.forEach(s=>s.querySelector('small').textContent=e.message))
