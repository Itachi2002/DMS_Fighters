const el=id=>document.getElementById(id)
const [room,token]=location.hash.slice(1).split('.')
let device,seq=0,mode='select',axis=0,stickId=null,last=0,buttons=new Map()
function info(s){
 mode=s.state
 el('name').textContent=s.name
 el('status').textContent=!s.loaded?'Laden…':!s.other?'Wacht op speler':s.ready?'Klaar ✓':'Verbonden'
 el('mode').textContent=mode==='select'?'PAGINA':mode==='end'||mode==='paused'?'EXIT':'PAUZE'
 el('start').textContent=mode==='paused'?'VERDER':mode==='end'?'REMATCH':mode==='select'?(s.ready?'KLAAR ✓':'KLAAR'):'FIGHT!'
}
function send(action,force){
 let mask=axis
 for(let b of buttons.values())mask|=1<<Number(b.dataset.key)
 if(force||action||last!==mask)device?.send({seq:++seq,mask,action})
 last=mask
}
el('start').onclick=()=>send('start')
el('mode').onclick=()=>send(mode==='select'?'page':mode==='paused'||mode==='end'?'exit':'pause')
function steer(e){
 if(e.pointerId!==stickId)return
 let r=el('stick').getBoundingClientRect(),x=(e.clientX-r.left)/r.width*2-1,y=(e.clientY-r.top)/r.height*2-1
 let scale=r.width*.265/Math.max(1,Math.hypot(x,y))
 el('knob').style.transform='translate('+x*scale+'px,'+y*scale+'px)'
 axis=(x<-.29?1:x>.29?2:0)|(y<-.4?4:y>.4?8:0)
 if(mode==='select'&&Math.abs(x)>.29&&Math.abs(y)>.4)axis&=Math.abs(x)>Math.abs(y)?3:12
 send()
}
el('stick').onpointerdown=e=>{if(stickId!=null)return;stickId=e.pointerId;el('stick').setPointerCapture(e.pointerId);steer(e)}
el('stick').onpointermove=steer
for(let b of document.querySelectorAll('[data-key]'))b.onpointerdown=e=>{
 b.setPointerCapture(e.pointerId);buttons.set(e.pointerId,b);b.classList.add('active');send()}
function release(e){
 let id=e.pointerId
 if(id===stickId){axis=0;stickId=null;el('knob').style.transform=''}
 if(buttons.has(id)){buttons.get(id).classList.remove('active');buttons.delete(id)}
 send()
}
onpointerup=onpointercancel=release
document.addEventListener('lostpointercapture',release)
oncontextmenu=e=>e.preventDefault()
function clearPad(){for(let pointerId of [...buttons.keys(),stickId])release({pointerId});send(null,true)}
onblur=clearPad
document.onvisibilitychange=()=>{if(document.hidden)clearPad()}
const phone=new Peer()
function offline(){
 device=null
 el('status').textContent='Scan opnieuw · controleer wifi'
}
phone.on('open',()=>{
 if(!room||!token)return offline()
 const c=phone.connect(room,{metadata:{ticket:token},reliable:true})
 const timeout=setTimeout(()=>{if(!device){c.close();offline()}},15000)
 c.on('data',s=>{
 if(s.player){
 clearTimeout(timeout)
 el('player').textContent='DMS  /  P'+s.player
 if(s.player===2)document.body.style.setProperty('--p','#279dec')
 device=c;clearPad()
 }else if(device)info(s)
 })
 c.on('close',offline);c.on('error',offline)
})
phone.on('error',()=>{if(!device?.open)offline()})
setInterval(()=>{if(!document.hidden)send(null,true)},800)

// Gameplay uses pointer events. Suppress the extra browser gestures on the pad
// without interfering with ordinary clicks on the menu and fullscreen controls.
function preventZoom(e){if(e.cancelable)e.preventDefault()}
for(const event of ['gesturestart','gesturechange','gestureend','dblclick']){
 document.addEventListener(event,preventZoom,{capture:true,passive:false})
}
for(const event of ['touchstart','touchend','touchmove']){
 document.addEventListener(event,e=>{
  if(e.target.closest('#stick,[data-key],main')||e.touches.length>1)preventZoom(e)
 },{capture:true,passive:false})
}
const root=document.documentElement
const enterScreen=root.requestFullscreen||root.webkitRequestFullscreen
const isFull=()=>document.fullscreenElement||document.webkitFullscreenElement
const supported=!!enterScreen&&(document.fullscreenEnabled??document.webkitFullscreenEnabled??true)
function screenChanged(){
 clearPad()
 el('screen').hidden=!supported||!!isFull()
}
function dismiss(){el('intro').hidden=true;clearPad()}
async function expand(){
 if(!supported||isFull()){dismiss();return}
 try{
  await enterScreen.call(root)
  dismiss()
  screenChanged()
 }catch{
  el('intro').hidden=false
  el('hint').textContent='Volledig scherm is niet beschikbaar. Je kunt gewoon in de browser spelen.'
  el('go').hidden=true
  el('skip').textContent='Verder spelen'
 }
}
if(!supported){
 el('screen').hidden=true
 el('hint').textContent='Draai je telefoon horizontaal. Deze browser ondersteunt geen volledig scherm voor de controller.'
 el('go').textContent='Controller openen'
 el('skip').hidden=true
}
el('go').onclick=el('screen').onclick=expand
el('skip').onclick=dismiss
for(const type of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(type,screenChanged)
window.addEventListener('orientationchange',clearPad)
