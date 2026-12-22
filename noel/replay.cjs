// Re-run recorded hand samples against the gesture controller. Preserve the
// original star hit and frame cadence so both versions get the same inputs.
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
async function replay(){
 const file=process.argv[2]
 if(file.startsWith('http:')&&new URL(file).hostname!=='127.0.0.1')throw Error('Use the local diagnosis URL')
 const data=file.startsWith('http:')?await (await fetch(new URL('trace',file),{redirect:'error'})).json():JSON.parse(fs.readFileSync(file))
 const events=Array.isArray(data)?data:data.events
 const {w,h,cameraW,cameraH}=events[0]
 const controls=read('controls.js')
 const part=(a,b)=>controls.slice(controls.indexOf(a),controls.indexOf(b,controls.indexOf(a)))
 const src=read('gestures.js')+'\n'+read('orbit.js')
 const result=vm.runInNewContext(`
 const {PI,abs,sin,cos,exp,hypot,min,max}=Math
 const clamp=(x,a=0,b=1)=>max(a,min(x,b)),ease=x=>(x=clamp(x),x*x*(3-2*x)),mix=(a,b,t)=>a+(b-a)*t
 const video={videoWidth:cameraW,videoHeight:cameraH},document={createElement:()=>({getContext:()=>null})},modal={open:false}
 let hover=-1,held=-1,chosen=-1,heldBy='',target=0,spread=0,playing=false,down=null,focus=0,t=0,spin=0,yaw=0,lift=0,tilt=0,px,py,flyUntil=0,wand,handMode=true,guiding=false
 const tell=()=>{},chime=()=>{},mode=()=>{}
 ${src.replace('return {advance,scene,','return {angle:()=>phase+yaw,advance,scene,')}
 ${part('function peek(', "$('scatter').onclick")}
 let trace=[],previous=[],last=0
 const flicks=[],swipe=orbit.swipe
 orbit.swipe=speed=>{flicks.push([Math.round(t*1000),Math.sign(speed)]);swipe(speed)}
 for(const e of events){
  if(e.kind==='frame'){
   const dt=clamp((e.ms-last)/1000,0,.09)
   t=e.ms/1000;last=e.ms
   spread=clamp(spread+dt*(target?1:-1)/1.12)
   focus=clamp(focus+dt*(chosen>=0?2.12:-3.1))
   if(!focus&&chosen<0)held=-1
   if(!target&&!down&&held<0)yaw*=exp(-dt*(spread>.02?4.3:1.35))
   if(arrival&&(arrival.age+=min(dt,.048))>=fadeOut+fadeIn)arrival=null
   orbit.advance(dt)
   trace.push([e.ms,yaw,orbit.angle(),target,!!grip?.drag])
  }else if(e.kind==='hand'){
   const points=arr=>arr?.map(([x,y,z])=>({x,y,z}))
   wand=e.tip;orbit.pick=()=>e.hit
   if(e.points)classify(points(e.points),e.capture,points(e.world))
   else loseHand(e.capture)
   const action=!target?'tree':grip?.drag?'drag':chosen>=0?'photo'+chosen:'cloud'
   if(action!==previous.at(-1)?.[1])previous.push([Math.round(e.ms),action])
  }
 }
 ;({trace,previous,flicks})
 `,{events,W:w,H:h,cameraW,cameraH},{timeout:6500})
 const previous=[],flicks=[]
 let last=null
 for(const e of events){
  if(e.kind!=='hand')continue
  const action=!e.target?'tree':e.dragging?'drag':e.chosen>=0?'photo'+e.chosen:'cloud'
  if(action!==previous.at(-1)?.[1])previous.push([Math.round(e.ms),action])
  if(e.flick!=null&&e.flick!==last)flicks.push([Math.round(e.ms),e.direction])
  last=e.flick
 }
 const print=(name,actions,swipes)=>{
  console.log(name,actions.map(a=>a.join(' ')).join(' | '))
  console.log('swipe',swipes.map(([ms,d])=>ms+(d>0?'→':'←')).join(' '))
 }
 print('recorded',previous,flicks)
 print('replay',result.previous,result.flicks)
 for(const interval of process.argv.slice(3)){
  const [start,end]=interval.split('-').map(Number)
  const range=ms=>ms>=start*1000&&ms<=end*1000
  const summary=frames=>{
   const drag=frames.filter(e=>e.dragging).length/frames.length
   const degrees=(frames.at(-1).yaw-frames[0].yaw)*180/Math.PI
   return [Math.round(drag*100)+'%',Math.round(degrees)+'°']
  }
  const before=events.filter(e=>e.kind==='frame'&&range(e.ms))
  const after=result.trace.filter(([ms])=>range(ms)).map(([,yaw,,,dragging])=>({yaw,dragging}))
  if(before.length&&after.length)console.log(interval,'drag and yaw',summary(before),summary(after))
 }
}
replay()
