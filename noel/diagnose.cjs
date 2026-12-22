// Local-only, short-lived diagnostics. No writes to disk or external requests.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const token=require('node:crypto').randomBytes(16).toString('hex')
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8')
const follow=process.argv.includes('--follow')
const html=read(follow?'../星愿圣诞-个人版.html':'../星愿圣诞.html')
 .replace('mode();sound(true)','mode();sound(false)')
 .replace("else startHand()","else resumeCamera=false")
 .replace("mode()\nsound(true)","mode()\nsound(false)")
 .replace('music.volume=.76\nsound(true)','music.volume=.76\nsound(false)')
 .replace('if(document.hidden)resumeCamera=true','if(document.hidden)resumeCamera=false')
 .replace('resumeCamera=wasLive','resumeCamera=false')
 .replace('const rotation=phase+yaw, pitch=', 'window.viewAngle=phase+yaw;const rotation=phase+yaw, pitch=')
 .replaceAll('{landmarks,worldLandmarks}', '{landmarks,worldLandmarks,handedness}')
 .replace('if(landmarks[0])classify', 'window.sampleSide=handedness?.[0]?.[0];if(landmarks[0])classify')
 .replace('</body>',()=>'<script>\n'+'window.followCheck='+follow+';window.waveCheck='+process.argv.includes('--waves')+';\n'+read('diagnose.js')+'\n</script></body>')
if(!html.includes('window.viewAngle')||html.includes('else startHand()')||html.includes('music.volume=.76\nsound(true)'))throw Error('Rebuild 星愿圣诞.html before testing')
const prefix='/'+token+'/'
let origin,events=[],id='',size=0,lastPrint=0,done=false
const server=http.createServer(async(req,res)=>{
 const send=(status,body='',type='text/plain')=>{
  res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Permissions-Policy':'camera=(self), microphone=()'})
  res.end(body)
 }
 if(req.headers.host!==origin.slice(7)||!req.url.startsWith(prefix))return send(404)
 const route=req.url.slice(prefix.length)
 if(req.method==='GET'&&!route){console.log('诊断页面已打开');return send(200,html,'text/html')}
 if(req.method==='GET'&&route==='trace')return send(200,JSON.stringify({id,done,events}),'application/json')
 if(req.method!=='POST'||route!=='sample'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return send(403)
 try{
  let raw=''
  req.setEncoding('utf8')
  for await(const part of req){raw+=part;if(raw.length>256000)return send(413)}
  const data=JSON.parse(raw)
  if(!Array.isArray(data.rows)||!/^\d{1,16}$/.test(data.id))return send(400)
  if(id!==data.id){id=data.id;events=[];size=0;lastPrint=0;done=false}
  if(size+raw.length>16000000)return send(413)
  size+=raw.length
  events.push(...data.rows)
  const hand=data.rows.filter(e=>e.kind==='hand')
  const sample=hand.at(-1)
  if(sample&&Date.now()-lastPrint>1500){
   lastPrint=Date.now()
   console.log(JSON.stringify([sample.ms,sample.raw,sample.action,sample.inferenceMs,sample.hit,sample.direction,sample.flick]))
  }
  if(data.end){done=true;console.log('采集结束，共 '+events.length+' 条样本')}
  send(204)
 }catch{send(400)}
})
server.listen(0,'127.0.0.1',()=>{
 origin='http://127.0.0.1:'+server.address().port
 console.log(origin+prefix)
})
setTimeout(()=>{events=[];server.close()},30*60*1000)
