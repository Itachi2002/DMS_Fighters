// QR version 5-L, byte mode, mask 0. Single data block with 26 parity bytes.
function drawCode(canvas,url){
 const bytes=new TextEncoder().encode(url)
 if(bytes.length>106)throw Error('URL te lang')
 const data=[64|bytes.length>>4];let last=bytes.length<<4
 for(const b of bytes){data.push(last&240|b>>4);last=b<<4}
 data.push(last&240)
 for(let i=0;data.length<108;i++)data.push(i++%2?17:236)
 function mul(x,y){let v=0;while(y){if(y&1)v^=x;x=x<<1^(x&128?285:0);y>>=1}return v}
 let poly=[1],root=1
 for(let k=0;k<26;k++){
 let next=[...poly,0];poly.forEach((v,j)=>next[j+1]^=mul(v,root));poly=next;root=mul(root,2)}
 const buf=data.concat(Array(26).fill(0))
 for(let i=0;i<108;i++){let f=buf[i];poly.forEach((v,j)=>buf[i+j]^=mul(f,v))}
 const bits=data.concat(buf.slice(108)),n=37,a=Array.from({length:n},()=>Array(n).fill(null))
 function set(x,y,v){if(x>=0&&y>=0&&x<n&&y<n)a[y][x]=v}
 for(let i=0;i<n;i++){set(6,i,1-i%2);set(i,6,1-i%2)}
 for(const [x,y] of [[3,3],[33,3],[3,33],[30,30]]){
 let r=x===30?2:4
 for(let u=-r;u<=r;u++)for(let v=-r;v<=r;v++){let d=Math.max(Math.abs(u),Math.abs(v));set(x+u,y+v,r===2?d!==1:d!==2&&d!==4)}}
 for(let i=0;i<15;i++){
 let bit=0x77c4>>i&1
 if(i<8)set(8,i<6?i:i+1,bit);else set(i===8?7:14-i,8,bit)
 if(i<8)set(36-i,8,bit);else set(8,22+i,bit)}
 set(8,29,1)
 let k=0,up=true
 for(let x=36;x>0;x-=2){
 if(x===6)x--
 for(let j=0;j<n;j++){let y=up?36-j:j
 for(let u=x;u>=x-1;u--)if(a[y][u]===null){
 set(u,y,(bits[k>>3]>>(7-k%8)&1)^((u+y)%2===0));k++}}
 up=!up}
 canvas.width=canvas.height=270
 const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,270,270);ctx.fillStyle='black'
 a.forEach((row,y)=>row.forEach((v,x)=>{if(v)ctx.fillRect((x+4)*6,(y+4)*6,6,6)}))
}
