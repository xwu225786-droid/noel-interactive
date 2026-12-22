// Play an in-memory diagnosis without granting the viewer camera access.
// No byte of the hand trace is written to the project.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http')
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8')
const source=new URL('trace',process.argv[2])
if(source.protocol!=='http:'||source.hostname!=='127.0.0.1')throw Error('Local traces only')
async function serve(){
 const response=await fetch(source,{redirect:'error'})
 if(!response.ok)throw Error('No local trace')
 const data=await response.json()
 if(!data.done||!data.events.some(e=>e.kind==='frame'))throw Error('Wait for a complete capture')
 const html=read('playback.html')
  .replace('/*waveMode*/false',String(process.argv.includes('--waves')))
  .replace('/*style*/',()=>read('style.css').replace(/^@font-face.*$/m,''))
  .replace('/*scene*/',()=>['head','tree','film','orbit','scene','gestures'].map(f=>read(f+'.js')).join('\n')
    .replaceAll('requestAnimationFrame(draw)','')
    .replace('const rotation=phase+yaw, pitch=', 'clock=t;floatTime=t;const rotation=recorded.angle, pitch=')
    .replace('frame=spread?spots.slice()',`spots.forEach((o,i)=>{
      const v=recorded.spots[i]
      if(v){[o.x,o.y,o.depth,o.size]=v;if(spread===1)o.layer=o.depth}
     })
     frame=spread?spots.slice()`))
  .replace(/assets\/(\w+)\.(jpg|png)/g,(f,n,ext)=>'data:image/'+(ext==='jpg'?'jpeg':ext)+';base64,'+fs.readFileSync(path.join(__dirname,f)).toString('base64'))
 const prefix='/'+require('node:crypto').randomBytes(16).toString('hex')+'/'
 let host
 const server=http.createServer((req,res)=>{
  const send=(status,type,str)=>{
   res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','Permissions-Policy':'camera=(), microphone=()','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'})
   res.end(str)
  }
  if(req.method!=='GET'||req.headers.host!==host)return send(404,'text/plain','')
  if(req.url===prefix)return send(200,'text/html',html)
  if(req.url===prefix+'trace')return send(200,'application/json',JSON.stringify(data.events))
  send(404,'text/plain','')
 })
 server.listen(0,'127.0.0.1',()=>{
  host='127.0.0.1:'+server.address().port
  console.log('http://'+host+prefix)
 })
 setTimeout(()=>{data.events=[];server.close()},Math.min(30*60*1000,Number(process.argv[3])||30*60*1000))
}
serve()
