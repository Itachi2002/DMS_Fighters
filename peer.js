async function linkRoom(id,token,event){
 const url='./link?r='+id,headers={Authorization:token}
 const stream=await fetch(url,{headers})
 if(!stream.ok)throw Error(stream.status===409?'Plek bezet':'Scan opnieuw')
 const reader=stream.body.getReader(),decoder=new TextDecoder()
 let pending='',queue=Promise.resolve()
 function send(to,data){
 queue=queue.then(()=>fetch(url,{method:'POST',headers,body:JSON.stringify({to,data})})).then(r=>{if(!r.ok)throw Error('Offline')}).catch(()=>reader.cancel())
 }
 async function listen(){
 try{for(;;){
 const {done,value}=await reader.read()
 if(done)break
 pending+=decoder.decode(value,{stream:true})
 let lines=pending.split('\n');pending=lines.pop()
 for(let line of lines)if(line.startsWith('data: '))event(JSON.parse(line.slice(6)),send)
 }}finally{event({type:'offline'},send)}
 }
 listen().catch(console.error)
 return send
}
function pair(offerer,relay,receive){
 let pc,dc,chain=Promise.resolve()
 const handle=channel=>{dc=channel;dc.onmessage=e=>{try{receive(JSON.parse(e.data))}catch{}}}
 function task(fn){chain=chain.then(fn).catch(()=>pc?.close())}
 try{
 pc=new RTCPeerConnection({iceServers:[]})
 pc.onicecandidate=e=>{if(e.candidate)relay({ice:e.candidate})}
 pc.ondatachannel=e=>handle(e.channel)
 if(offerer){handle(pc.createDataChannel('pad'));task(async()=>{await pc.setLocalDescription(await pc.createOffer());relay({sdp:pc.localDescription})})}
 }catch{}
 return {
 signal(m){
 if(m?.input)receive(m.input)
 else if(pc&&m?.sdp)task(async()=>{await pc.setRemoteDescription(m.sdp)
 if(!offerer){await pc.setLocalDescription(await pc.createAnswer());relay({sdp:pc.localDescription})}})
 else if(pc&&m?.ice)task(()=>pc.addIceCandidate(m.ice))
 },
 send(input){if(dc?.readyState==='open'&&dc.bufferedAmount<4096){try{dc.send(JSON.stringify(input));return}catch{}}relay({input})},
 close(){pc?.close()}
 }
}
