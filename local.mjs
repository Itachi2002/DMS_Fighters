import http from 'node:http'
import os from 'node:os'
import {readFile} from 'node:fs/promises'
import {randomBytes} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {execFile} from 'node:child_process'
const host=process.argv[2]||'127.0.0.1',port=Number(process.argv[3]||8732)
const net=Object.values(os.networkInterfaces()).flat().find(n=>n.address===host)
if(!net||!(/^(127\.0\.0\.1|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)))throw Error('Kies een lokaal wifi-adres')
const code=()=>randomBytes(16).toString('hex'),admin=code()
const origin='http://'+host+':'+port
let rooms=new Map()
function close(room){
 rooms.delete(room.id)
 for(const client of room.clients)client?.end()
}
function emit(r,v){if(r&&!r.destroyed)r.write('data: '+JSON.stringify(v)+'\n\n')}
const server=http.createServer(async(req,res)=>{
 const send=(status,body='')=>{res.writeHead(status);res.end(body)}
 const remote=req.socket.remoteAddress
 const same=remote.split('.').every((x,i)=>((+x^+host.split('.')[i])&+net.netmask.split('.')[i])===0)
 if(!same||req.headers.host!==origin.slice(7)||req.headers.origin&&req.headers.origin!==origin)return send(403)
 res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Cache-Control','no-store')
 const url=new URL(req.url,origin),path=url.pathname
 if(path==='/new'&&req.method==='POST'){
 if(req.headers.authorization!==admin)return send(403)
 for(const r of rooms.values())close(r)
 const id=code(),tokens=[code(),code(),code()]
 rooms.set(id,{id,tokens,clients:[],last:Date.now()})
 return send(200,JSON.stringify({id,tokens}))
 }
 if(path==='/link'){
 const room=rooms.get(url.searchParams.get('r')),index=room?.tokens.indexOf(req.headers.authorization)
 if(!room||index<0)return send(403)
 const peers=room.clients
 if(req.method==='GET'){
 if(peers[index]&&!peers[index].destroyed)return send(409)
 if(index&&!peers[0])return send(410)
 res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store'})
 peers[index]=res;emit(res,{type:'open',index})
 if(index)emit(peers[0],{type:'join',index})
 res.on('close',()=>{if(peers[index]!==res)return;peers[index]=null
 if(index)emit(peers[0],{type:'leave',index});else close(room)})
 return
 }
 if(req.method!=='POST'||!peers[index])return send(410)
 try{
 let body=''
 for await(const part of req){body+=part;if(body.length>24000)return send(413)}
 let {to,data}=JSON.parse(body)
 if(index)to=0
 else if(to!==1&&to!==2)return send(400)
 if(peers[to])emit(peers[to],{type:'message',index,data})
 return send(204)
 }catch{return send(400)}
 }
 if(path==='/'||/^\/(host\.js|f\d+\.png)$/.test(path)){
 if(remote!==host)return send(403)
 }else if(!['/pad.html','/pad.js','/peer.js','/qr.js'].includes(path))return send(404)
 const file=path==='/'?'index.html':path.slice(1)
 res.setHeader('Content-Type',file.endsWith('html')?'text/html; charset=utf-8':file.endsWith('png')?'image/png':'text/javascript')
 try{send(200,await readFile(new URL('./'+file,import.meta.url)))}catch{send(404)}
})
setInterval(()=>{for(let room of rooms.values())for(let c of room.clients)if(c)c.write(': ping\n\n')},5000).unref()
server.listen(port,host,()=>{
 const url=origin+'/#'+admin
 console.log(url)
 if(process.argv.includes('--open'))execFile('/usr/bin/open',[url])
})
