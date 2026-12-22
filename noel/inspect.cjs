// Print aggregate timings and action transitions. Coordinates stay in memory.
const fs=require('node:fs')
async function read(path){
 if(!path.startsWith("http:"))return JSON.parse(fs.readFileSync(path,'utf8'))
 const url=new URL('trace',path)
 if(url.hostname!=='127.0.0.1')throw Error('Use the local diagnosis URL')
 const response=await fetch(url,{redirect:'error'})
 if(!response.ok)throw Error(response.status)
 return response.json()
}
function summarize({id,events,done}){
 if(!id){console.log('等待点击开始采集');return}
 const frames=events.filter(r=>r.kind==='frame'),hands=events.filter(r=>r.kind==='hand')
 const valid=hands.filter(h=>h.points),deltas=frames.map(f=>f.interval).filter(Boolean)
 const pt=(v,q=.5)=>v.slice().sort((a,b)=>a-b)[Math.floor(q*v.length)]?.toFixed(1)
 const timing=values=>[pt(values),pt(values,.95)]
 const delays=hands.map(h=>h.inferenceMs),gaps=hands.slice(1).map((h,i)=>h.capture-hands[i].capture)
 const missed=frames.filter(f=>f.interval>50)
 console.log({done,seconds:events.at(-1).ms/1000,recognized:valid.length,samples:hands.length,frames:frames.length,slow:missed.length,frame:timing(deltas),inference:timing(delays),sampleInterval:timing(gaps),marks:events.filter(r=>r.kind==='mark').map(r=>r.ms)})
 const group=[]
 for(const h of hands){
  const key=[h.raw,h.action,h.candidate,h.fistLocked,h.target,h.chosen,h.flick].join('/')
  if(group.at(-1)?.key!==key)group.push({key,rows:[]})
  group.at(-1).rows.push(h)
 }
 for(const {rows} of group){
  const a=rows[0],b=rows.at(-1)
  const end=b.ms+Number(pt(gaps)||50)
  const fr=frames.filter(f=>f.ms>=a.ms&&f.ms<end)
  const step=fr.length?(fr.at(-1).angle-fr[0].angle):0
  const dx=a.points&&b.points?(a.points[8][0]-b.points[8][0])*100:0
  console.log((a.ms/1000).toFixed(2),rows.length,a.raw,a.candidate!==a.raw?'→'+a.candidate:'',a.action,a.chosen>=0?'#'+a.chosen:'',a.fistLocked?'锁':'',a.gap??'-',dx.toFixed(1)+'%',step.toFixed(2)+'rad',a.flick??'')
 }
}
read(process.argv[2]).then(summarize)
