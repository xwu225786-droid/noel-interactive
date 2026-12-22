// Mirror camera X exactly once so the near side of the cloud follows the hand.
let aim=null,grip=null,pending=null,candidate='',activeGesture='',since=0,seen=null
let arrival=null
const fadeOut=.095,fadeIn=.145
function departing(){return arrival&&arrival.age<fadeOut}
let cooldown=null,previousPalm=null,steadyFist=null
let guidingMotion=null,visibleHit=null,reacquiring=false
let wave=[],lastFlick=null,fistLocked=false,approach=null
function resetGesture(){
 release('hand')
 arrival=aim=grip=pending=seen=null
 candidate=activeGesture=''
 guidingMotion=visibleHit=null;reacquiring=false
 cooldown=previousPalm=steadyFist=null
 wave=[];lastFlick=null;approach=null;fistLocked=false;hover=-1;flyUntil=0
}
function loseHand(now){
 if(seen===null)return
 if(now-seen>360)wave=[]
 approach=steadyFist=null
 if(!grip){candidate='';pending=null}
 if(now-seen>450){resetGesture();reacquiring=true}
}
// Compare joint distances in hand space so an edge-on or tilted hand with
// foreshortened fingers cannot look closed just because of the camera angle.
function handGeometry(joints,aspect){
 const d=(i,j)=>{
  const a=joints[i],b=joints[j]
  return hypot((a.x-b.x)*aspect,a.y-b.y,((a.z??0)-(b.z??0))*aspect)
 }
 const palm=max(d(5,17),d(0,9),.0001)
 return {d,palm,gap:d(4,8)/palm,atTip:d(4,8)<d(4,6)}
}
function closedFist({d,palm,gap,atTip}){
 // A fist has the thumb resting across the knuckles, away from the
 // index fingertip. Leave an ambiguous gap between the two gestures.
 if(gap<.35||atTip)return false
 // Thumb folded across the index/middle fingers, not sticking out.
 if(min(d(4,6),d(4,10))>.58*palm||d(4,9)>.82*palm)return false
 for(const tip of [8,12,16,20]){
  const base=tip-3,knuckle=tip-2
  const reach=d(base,tip)
  const chain=d(base,knuckle)+d(knuckle,tip-1)+d(tip-1,tip)
  if(reach>=.76*chain||reach>.72*palm||d(0,tip)>=1.01*d(0,knuckle))return false
 }
 return true
}
function handPose(points,world){
 const aspect=(video.videoWidth||640)/(video.videoHeight||480)
 const dist=(a,b)=>hypot((points[a].x-points[b].x)*aspect,points[a].y-points[b].y)
 const span=dist(5,17),length=dist(0,9),width=max(.02,span,.88*length)
 const fingers=[8,12,16,20]
 const open=fingers.map(i=>dist(i,0)>1.16*dist(i-2,0)&&dist(i,i-3)>.54*width)
 const count=open.filter(Boolean).length
 const gap=dist(4,8)/width
 const shape=handGeometry(world||points,world?1:aspect)
 // Use the 3-D estimate to tolerate foreshortening and landmark jitter,
 // but don't let a projected crossing or a thumb on the knuckle count.
 const holding=!!(grip||pending)
 const contact=gap<(holding ? .17 : .145)&&shape.gap<.30
 const padsMeet=world&&shape.atTip&&gap<(holding ? .26 : .23)&&shape.gap<(holding ? .29 : .245)
 if(contact||padsMeet)return 'pinch'
 // Depth estimates become noisy when fingers overlap in the image. Preserve
 // the original interaction through those samples, never re-pick mid-drag.
 if(world&&holding&&gap<.285&&shape.gap<.46)return 'pinch'
 if(world&&gap<.20&&shape.gap<.34&&(shape.atTip||gap<.155))return 'pinch'
 // In a real fist the fingertips can project directly onto their bases.
 // Trust curled joints in depth, while reserving pad contact for pinching.
 if(!count&&gap>.26&&closedFist(shape))return 'fist'
 if(count===4)return 'palm'
 // Side-on upright hands often lose one or two fingertips to occlusion.
 const upright=fingers.filter(i=>points[i-3].y-points[i].y>.45*width).length
 if(count>=2&&upright>=2&&points[0].y-points[9].y>.48*length&&
   (count>=3||span<.72*length||dist(8,20)<.68*width))return 'edge'
 // A palm viewed edge-on can obscure all but one fingertip. Require
 // two straight fingers in hand space so pointing alone cannot swipe.
 if(world&&gap>.30&&span<.83*length&&points[0].y-points[9].y>.26*length){
  const long=fingers.filter(i=>shape.d(i,i-3)>.64*shape.palm&&
   shape.d(i,0)>1.1*shape.d(i-2,0)&&points[i].y<points[i-3].y-.22*width)
  if(long.length>=2)return 'edge'
 }
 if(open[0]&&count===1)return 'point'
 return 'idle'
}
function measurePalm(points,now){
 const ids=[0,5,9,13,17]
 const x=1-ids.reduce((s,i)=>s+points[i].x,0)/ids.length
 const y=ids.reduce((s,i)=>s+points[i].y,0)/ids.length
 const aspect=(video.videoWidth||640)/(video.videoHeight||480)
 const d=(i,j)=>hypot((points[i].x-points[j].x)*aspect,points[i].y-points[j].y)
 const size=max(.02,d(5,17),.88*d(0,9))
 return {x,y,wrist:1-points[0].x,time:now,gap:d(4,8)/size,index:d(5,8)/size,size}
}
// A closing hand at the end of a stroke is one motion. Don't start a
// selection halfway through it just because a timer expired.
function finishingWave(name,palm,pair){
 if(!cooldown)return false
 const {x,y,time}=palm
 const elapsed=time-cooldown.last
 // A measured separation after the post-wave curl arms a fresh pinch.
 const opened=pair&&palm.gap>=(personal?.contact?.[1]??.29)
 if(opened){cooldown=null;wave=[];return false}
 if(name==='palm'||name==='edge'){
  const travel=hypot(x-cooldown.x,y-cooldown.y)
  if(elapsed>390||cooldown.curled){
   cooldown=null;wave=[]
  }else if(travel>.025){
   Object.assign(cooldown,{last:time,x,y})
  }else if(elapsed>=155&&time-lastFlick.time>=300){
   cooldown=null;wave=[]
  }
  return false
 }
 if(!cooldown.curled&&elapsed>310){cooldown=null;return false}
 cooldown.curled=true
 return true
}
function wavePalm(palm){
 // Turning from the edge to the face of a hand shifts the projected
 // knuckles. Weight the wrist as well, especially across a missing frame.
 const sample={x:mix(palm.x,palm.wrist,.30),y:palm.y,time:palm.time}
 const {x,y,time:now}=sample
 // Keep the run-up for energy, but measure direction from the last turn.
 if(wave.length&&now-wave.at(-1).time>360)wave=[]
 wave=wave.filter(p=>now-p.time<=570)
 wave.push(sample)
 const last=wave.length-1
 if(!last)return
 let start=last,direction=0,speed=0,burst=0
 for(let i=last-1;i>=0;i--){
  const ms=now-wave[i].time
  if(ms>435)break
  const dx=x-wave[i].x,travel=abs(dx),dy=abs(y-wave[i].y)
  if(!direction&&travel>.012)direction=Math.sign(dx)
  if(direction&&(wave[i+1].x-wave[i].x)*direction<-.018)break
  if(ms<32||dx*direction<=0||travel<1.28*dy)continue
  const v=1000*travel/ms
  // A short flick can span just two camera frames. A gentler sweep
  // needs a longer, clearly horizontal path to distinguish it from lifting.
  const tuned=personal?.revision===2
  const sensitivity=personal?(personal.wave[0]+personal.wave[1])/2:1
  // Measure acceleration across the most recent turn, in screen widths/s.
  // Do not dilute a fast reversal with the slower opposite run-up.
  let acceleration=0
  if(tuned&&ms<=200){
   for(let j=i-1;j>=0;j--){
    const dt=wave[i].time-wave[j].time
    if(dt>200)break
    if(dt<75)continue
    const before=(wave[i].x-wave[j].x)*direction*1000/dt
    acceleration=clamp((v-before-.16)/.65)
    break
   }
  }
  const flick=ms<=225&&v>=.65*sensitivity&&travel>=(last-i===1 ? .071 : .055)*(tuned?1:sensitivity)
  const accelerating=acceleration>.28&&travel>=.048&&last-i>=2&&v>.42
  const sweep=last-i>=3&&travel>=.075*sensitivity&&v>=.24*sensitivity&&travel>1.55*dy
  // At 5–10 Hz a fast hand may disappear between two good samples.
  const sparse=ms>=170&&ms<=360&&travel>=.135*sensitivity&&v>=.44*sensitivity&&travel>1.5*dy
  if(tuned&&v<.48*sensitivity&&!accelerating)continue
  if(flick||accelerating||sweep||sparse){start=i;speed=v;burst=acceleration;break}
 }
 if(start===last)return
 let windup=0
 for(let i=0;i<start;i++)windup=max(windup,(wave[i].x-wave[start].x)*direction)
 const charge=clamp((windup-.045)/.19)
 if(cooldown&&lastFlick?.direction===direction)return
 if(lastFlick&&now-lastFlick.time<245){
  if(direction===lastFlick.direction||(speed<lastFlick.speed*.76&&abs(x-wave[start].x)<.10))return
 }
 lastFlick={direction,speed,time:now}
 cooldown={x:palm.x,y,last:now,curled:false}
 orbit.swipe(direction*clamp(speed*1.9+.85*charge+.65*burst,1.45,4.35))
 visibleHit=guidingMotion=arrival=aim=null;hover=-1;flyUntil=0;tell('')
}
function followFinger(point,entering,now,pair=false){
 const x=clamp((.91-point.x)/.82)*W,y=clamp((point.y-.09)/.78)*H
 if(entering&&wand&&!arrival&&hypot((x-wand[0])/W,(y-wand[1])/H)>.23){
  arrival={age:0};visibleHit=null;hover=-1
 }
 const old=guidingMotion
 const gap=old?now-old.time:0
 const continuous=aim&&!arrival&&wand&&gap>0&&gap<220&&!entering
 const dx=aim?(x-aim[0])/W:0,dy=aim?(y-aim[1])/H:0
 const travel=hypot(dx,dy)
 // Keep the measured target separate from the rendered wand. The first
 // sample on release goes straight through, with no prediction from a drag.
 const seconds=max(.016,gap*.001)
 const turn=continuous&&travel>.003&&dx*old.vx+dy*old.vy<0
 const braking=continuous&&travel<.003&&max(.004,travel/.28)<seconds*hypot(old.vx,old.vy)
 const predict=continuous&&old.ready&&!turn&&!braking&&gap<120&&travel>.001
 const u=predict?old.vx*seconds:0,v=predict?old.vy*seconds:0
 const error=hypot(dx-u,dy-v)
 const k=continuous?mix(.32,1,ease(error/.009)):1
 const mx=mix(u,dx,k),my=mix(v,dy,k)
 aim=continuous?[clamp(aim[0]+mx*W,0,W),clamp(aim[1]+my*H,0,H)]:[x,y]
 px=aim[0];py=aim[1];flyUntil=t+.76
 const m=guidingMotion={time:now,age:0,pair,ready:!!continuous,vx:0,vy:0}
 if(!continuous)return
 const span=clamp(seconds,.034,.105)
 m.span=old.ready?mix(old.span,span,1-exp(-seconds/.36)):span
 const gain=turn||!old.ready?1:1-exp(-seconds/.096)
 m.vx=mix(old.vx,mx/seconds,gain)
 m.vy=mix(old.vy,my/seconds,gain)
 if(!old.ready)return
 m.from=wand
 // Stop promptly on a steady hand, and don't extrapolate a sudden jump
 // across a photo or the screen edge.
 const speed=hypot(m.vx,m.vy)
 if(turn||braking||travel<.0001||(travel<.0012&&speed<.036)||speed>1.7){
  m.vx=m.vy=0
  m.tau=turn||speed>1.7 ? .018 : .029
 }else m.tau=mix(.104,.034,ease((error-.005)/.016))
}
function guideFrame(dt){
 const m=guidingMotion
 if(!m?.from||!aim||arrival||grip)return null
 m.age+=dt
 // Run at measured velocity between observations. Amortize position
 // corrections across frames, allowing at most 1.3% of the viewport to coast
 // on a late camera sample. Settle on the exact target when input stops.
 const age=m.age,late=max(0,age-m.span)
 const tail=min(.060,.013/max(.001,hypot(m.vx,m.vy)))
 const lead=late?tail*Math.tanh(late/tail)*exp(-max(0,late-.092)/.044):age-m.span
 const decay=exp(-age/m.tau)
 const project=(x,p,v)=>x+v*lead+(p-x+v*m.span)*decay
 return [project(px,m.from[0],m.vx*W),project(py,m.from[1],m.vy*H)]
}
// Remember only a painted, unobscured hit. Pinch selection checks the
// corresponding point again after camera inference and object motion.
function updateHover(x,y){
 hover=orbit.pick(x,y)
 if(hover<0)return
 const o=spots[hover]
 visibleHit={i:hover,x,y,dx:x-o.x,dy:y-o.y,time:t}
}
function captureHit(){
 if(departing()||!aim||!wand||grip||held>=0)return null
 if(hover<0)return visibleHit&&t-visibleHit.time<.10?visibleHit:null
 const o=spots[hover]
 if(!o||orbit.pick(...wand)!==hover)return null
 return {i:hover,x:wand[0],y:wand[1],dx:wand[0]-o.x,dy:wand[1]-o.y,time:t}
}
function pinchItem(hit){
 if(!wand||departing())return -1
 const item=orbit.pick(...wand)
 if(item>=0||!aim)return item
 hit??=visibleHit
 if(!hit||t-hit.time>.18)return -1
 const o=spots[hit.i]
 if(!o||hypot(wand[0]-hit.x,wand[1]-hit.y)>.25*o.size)return -1
 const x=o.x+hit.dx,y=o.y+hit.dy
 return hypot(x-wand[0],y-wand[1])<.3*o.size&&orbit.pick(x,y)===hit.i?hit.i:-1
}
// Radians per camera width. Keep the wand itself at full travel.
const pinchTurn=5.12
function dragSample(x,y,now){
 const dx=x-grip.x,dy=y-grip.y
 const delta=Math.sign(dx)*max(0,abs(dx)-.0015)
 // Timestamp the measured target. The render loop owns the velocity,
 // including when a palm estimate arrives between two fingertip samples.
 grip.started??=grip.sampleTime
 Object.assign(grip,{dx:delta,dy,sampleTime:now,target:grip.angle+delta*pinchTurn})
 if(grip.tip)grip.end=[grip.tip[0]+delta*W,grip.tip[1]+dy*H]
}
// A foreshortened index tip can jump to the knuckle during a drag.
// Follow the coherent palm translation until the tips become usable again.
function trackDrag(palm,x,y,now,obscured,world){
 const old=grip.palm
 const mx=palm.x-old.x,my=palm.y-old.y
 const palmX=grip.trackedX+mx,palmY=grip.trackedY+my
 if(obscured){
  x=palmX;y=palmY
 }else if(grip.obscured){
  // Restore the fingertip anchor without a correction jump.
  grip.biasX=palmX-x;grip.biasY=palmY-y
 }
 if(!obscured){
  x+=grip.biasX;y+=grip.biasY
  if(world&&grip.dx!==undefined){
   // Suppress tiny tremors at rest. When the two tips diverge from
   // the palm abruptly, trust the much steadier knuckles for that step.
   const error=hypot(x-palmX,y-palmY)/palm.size
   const travel=hypot(x-grip.trackedX,y-grip.trackedY)/palm.size
   const calibrated=personal?.revision===2
   const gain=mix(calibrated ? .25 : .38,1,ease(travel/(personal?.jitter??.024)))
   // During a calibrated slide, trust the palm sooner when the
   // measured pinch tips wandered relative to the knuckles.
   const tolerance=personal?clamp(.125-personal.dragNoise*.48,.05,.12):.10
   const weight=calibrated ? .88*ease((error-clamp(personal.dragNoise*3,.045,.10))/.16)
                      : .7*ease((error-tolerance)/.24)
   x=mix(grip.trackedX,mix(x,palmX,weight),gain)
   y=mix(grip.trackedY,mix(y,palmY,weight),gain)
  }
  grip.biasX*=.65;grip.biasY*=.65
 }
 Object.assign(grip,{palm,trackedX:x,trackedY:y,obscured})
 dragSample(x,y,now)
}
const fistHoldMs=200
function deliberateFist(shape,palm,now,learned=false){
 // During a pinch the index can disappear. Require a thumb wrapped
 // across the fingers, rather than trusting the projected tip alone.
 if(!learned&&shape&&(grip||cooldown||fistLocked)){
  const {d,palm:size}=shape
  const span=d(5,17)
  const across=(d(4,5)**2+span**2-d(4,17)**2)/max(.000001,2*span**2)
  if(across<.13||d(4,9)>.72*size){steadyFist=null;return false}
 }
 // Time is measured from camera timestamps, independent of inference
 // and display frame rates. Do not confirm on a stale or missing hand.
 if(!steadyFist||now-steadyFist.last>300||
    hypot(palm.x-steadyFist.x,palm.y-steadyFist.y)>(personal?.still??.155)*steadyFist.size||
    abs(palm.size-steadyFist.size)>.24*steadyFist.size){
  steadyFist={x:palm.x,y:palm.y,size:palm.size,start:now}
 }
 steadyFist.last=now
 return now-steadyFist.start>=fistHoldMs
}
function unreliableDrag(palm,shape,name,now){
 if(!grip?.drag||!shape||name==='pinch'||name==='fist')return false
 const size=grip.palm.size
 const ratio=palm.size/size
 const uncertain=name==='idle'&&palm.gap<.38&&shape.gap<.54
 // Treat inconsistent landmark scale and depth as a short dropout.
 // An identifiable open palm or a separated index releases immediately.
 if((ratio<.64||ratio>1.55||uncertain&&palm.index<.33)&&name!=='palm'&&name!=='edge'){
  grip.noisySince??=now
  return now-grip.noisySince<180
 }
 return false
}
const pairContinuityMs=150
// The contact distance is meaningful only with thumb and index free.
// Check each of the other fingers independently: short reach relative to
// palm size AND a tip curled closer to the wrist than its middle joint.
function twoFingerControl(v,continuing=false){
 for(let j=0;j<3;j++){
  if(!(v[4+j]<.62&&v[8+j]<.93))return false
 }
 // Keep the original test for wide spans so a lone pointing index
 // with a tucked thumb cannot take over. A turning wrist shortens both
 // measured reaches; tolerate more flexion between consecutive samples.
 if(v[3]>.46&&v[7]>.89&&v[12]>.66)return true
 if(v[0]>=.80)return false
 return continuing
  ? v[3]>.36&&v[7]>.80&&v[12]>.53
  : v[3]>.43&&v[7]>.89&&v[12]>.56
}
function classify(points,now,world,hit){
 const entering=seen===null||now-seen>300||(!aim&&!grip&&t>=flyUntil)
 if(seen!==null&&now-seen>450){resetGesture();reacquiring=true}
 seen=now
 if(down||modal.open||playing||(chosen>=0&&!grip)){
  wave=[];steadyFist=approach=pending=null;candidate='';return
 }
 const palm=measurePalm(points,now)
 const features=handFeatures(points,world,palm)
 const learned=personal?.repeats&&world?learnedPose(points,world,features):null
 let name=learned||personalPose(points,world,handPose(points,world),features)
 // Only soften the pose test while tracking. Contact and release still
 // use the current sample, and a different gesture ends continuity.
 const continuing=(grip||guidingMotion?.pair)&&previousPalm&&now-previousPalm.time<=pairContinuityMs
 const pair=name!=='fist'&&name!=='palm'&&name!=='edge'&&twoFingerControl(features,continuing)
 if(!pair&&(name==='pinch'||name==='apart'))name='idle'
 // A single transient contact on re-entry has no trustworthy target.
 if(reacquiring){
  reacquiring=false
  if(name==='pinch')return
 }
 const pinchY=(points[4].y+points[8].y)/2
 const pinchX=1-(points[4].x+points[8].x)/2
 // A false detection on the background may replace the entire hand.
 // A single outlier must not move the drag anchor or start a fist hold.
 if(world&&grip?.drag&&name!=='palm'&&name!=='edge'){
  const old=grip.palm,ratio=palm.size/old.size
  const jump=hypot(palm.x-old.x,palm.y-old.y)
  if((ratio<.64||ratio>1.55)&&jump>.48*old.size){
   steadyFist=null
   seen=old.time;loseHand(now)
   return
  }
 }
 const prior=previousPalm
 previousPalm=palm
 const shape=world&&handGeometry(world,1)
 if(name!=='fist'||!target)steadyFist=null
 else if(target&&deliberateFist(shape,palm,now,learned==='fist')){
  expand(false);return
 }
 // A side-on open palm can briefly project the thumb across the index.
 // Only soften this ambiguous first sample, never a held or aimed pinch.
 if(!learned&&world&&!grip&&!aim&&name==='pinch'&&palm.gap>.17&&
    (candidate==='edge'||candidate==='palm')&&[12,16,20].every(i=>
     shape.d(i,0)>1.1*shape.d(i-2,0)))name='idle'
 const waving=name==='palm'||name==='edge'
 if(!grip&&finishingWave(name,palm,pair)){
  approach=null;candidate='';wave=[]
  return
 }
 // Never start a new grip on an ambiguous depth reading. An existing
 // grip has the stronger evidence of prior contact and hand continuity.
 const collapsed=shape&&palm.index<.29&&(name==='idle'||name==='fist')
 const depthNoise=shape&&name==='point'&&palm.gap<.235&&shape.gap<.56
 const noisy=learned!=='apart'&&unreliableDrag(palm,shape,name,now)
 const obscured=!!(pair&&grip&&(noisy||collapsed||grip.drag&&(name==='fist'||depthNoise)))
 if(grip&&!noisy)grip.noisySince=null
 if(obscured)name='pinch'
 let moving=null,confirmedItem=false
 const near=!learned&&shape&&(name==='idle'||name==='point')&&palm.gap<.235&&
   (shape.gap<.49||approach&&palm.gap<.20&&shape.gap<.56)
 if(pair&&target&&held<0&&!grip&&!pending&&(near||collapsed&&approach)){
  if(!approach||now-approach.time>240){
   approach=collapsed?null:{x:pinchX,y:pinchY,palm,time:now,angle:yaw,tip:wand,item:wand?orbit.pick(...wand):-1,
    tips:[points[4].x,points[8].x]}
  }else if(approach.item>=0&&wand&&orbit.pick(...wand)>=0){
   // Only accept a depth-uncertain contact on an object after multiple
   // converging samples on that same visible surface. Hover alone, a
   // crossing in projection or a nearby object cannot claim a drag.
   if(!collapsed&&prior&&aim&&wand&&prior.time>approach.time&&
      palm.gap<.145&&shape.gap<.39&&approach.palm.gap-palm.gap>.05&&
      prior.gap<=approach.palm.gap&&prior.gap>palm.gap&&
      orbit.pick(...wand)===approach.item){
    name='pinch';confirmedItem=true
   }
  }else{
   // A tentative hover never owns a gesture. On leaving the silhouette,
   // use the current star position while preserving hand motion evidence.
   if(approach.item>=0){
    approach.item=-1;approach.tip=wand;approach.angle=yaw
   }
   const dx=palm.x-approach.palm.x
   const direction=Math.sign(dx)
   const tipsMoved=[4,8].every((id,i)=>(approach.tips[i]-points[id].x)*direction>.008)
   if(abs(dx)>.012&&tipsMoved&&
     (collapsed||abs(points[8].x-approach.tips[1])>.018)){
    name='pinch';moving=approach
   }
  }
 }else approach=null
 if(name==='pinch'){approach=null;fistLocked=true}
 // An open pair is still the same control pose. Keep the existing
 // wrapped-thumb check active through the transition out of a pinch.
 else if(name==='palm'||(name==='point'&&!pair&&palm.gap>.29||name==='edge')&&candidate===name)fistLocked=false
 else if(name==='fist'&&fistLocked){
  if(pair&&grip&&!grip.uncertain){grip.uncertain=true;return}
  name='idle'
 }
 const released=grip&&name!=='pinch'
 if(released){
  release('hand');grip=pending=null;activeGesture='';hover=-1
 }
 if(name!==candidate){candidate=name;since=now}
 if(!waving&&(name!=='idle'||!wave.length||now-wave.at(-1).time>260))wave=[]
 if(grip){
  grip.uncertain=false
  if(grip.drag)trackDrag(palm,pinchX,pinchY,now,obscured,world)
  else if(pending&&held<0){
   if(orbit.pick(...wand)===grip.item)peek(grip.item,'hand')
   pending=null
  }
  return
 }
 if(name==='pinch'){
  // Do not grab a photo along an invisible relocation path.
  if(departing())return
  // Decide exactly once at contact. A drag crossing another object cannot
  // open it, and moving a held photo cannot turn the cloud.
  const item=moving?-1:pinchItem(hit)
  grip={x:moving?moving.x:pinchX,y:moving?moving.y:pinchY,
    angle:moving?moving.angle:yaw,item,tip:moving?moving.tip:wand,sampleTime:moving?moving.time:now}
  visibleHit=guidingMotion=aim=null;hover=-1;activeGesture=name;lastFlick=null
  if(grip.tip){[px,py]=wand??grip.tip;flyUntil=t+.55}
  if(item>=0){
   // Only defer a marginal depth estimate or a different returning print.
   // A definite contact starts the flip on this very sample.
   if((held>=0&&held!==item)||(!confirmedItem&&!learned&&shape&&!shape.atTip&&shape.gap>.28))pending=grip
   else peek(item,'hand')
  }else if(target){
   Object.assign(grip,{drag:true,palm:moving?.palm??palm,trackedX:grip.x,trackedY:grip.y,biasX:0,biasY:0})
   orbit.resetMotion(0)
   if(moving)trackDrag(palm,pinchX,pinchY,now,!!collapsed,world)
   tell('')
  }
  return
 }
 // An open pinch is a continuous pointer. Use the same centre as a drag,
 // without retaining the drag anchor or selecting again until new contact.
 const separated=name==='apart'||name==='point'||(name==='idle'&&palm.gap>=(personal?.contact?.[0]??.235))
 if(pair&&separated){
  followFinger({x:1-pinchX,y:pinchY},entering,now,true)
 }else if(aim){
  guidingMotion=visibleHit=aim=null;hover=-1
 }
 if(waving&&target&&spread>.7&&chosen<0&&!released)wavePalm(palm)
 if(activeGesture===name||now===since)return
 activeGesture=name
 if(name==='palm'&&!target)expand(true)
}

// Camera-independent pose features. The calibration stores robust summaries,
// never absolute hand coordinates, frames, or the original landmark arrays.
let personal=null
const poseWeights=[3,3,1.5,1.6,1,1,1,1.1,.9,.9,.9,1.2,1]
function handFeatures(points,world,measured){
 const aspect=(video.videoWidth||640)/(video.videoHeight||480)
 const {d,palm,gap}=handGeometry(world||points,world?1:aspect)
 const fingers=[8,12,16,20]
 const dist=(i,j)=>hypot((points[i].x-points[j].x)*aspect,points[i].y-points[j].y)
 const vector=[measured.gap,gap,d(4,6)/palm,
  ...fingers.map(i=>d(i,i-3)/palm),
  ...fingers.map(i=>d(i,0)/max(.00001,d(i-2,0))),
  dist(5,17)/max(.015,dist(0,9)),d(4,9)/palm]
 return vector.map(v=>min(2.5,v))
}
function poseDistance(a,b){
 let sum=0
 for(let i=0;i<a.length;i++)sum+=poseWeights[i]*min(.85,abs(a[i]-b[i]))**2
 return Math.sqrt(sum/poseWeights.length)
}
// Allow a little more projected tip error near the camera frame boundary.
// Keep the entry threshold well below each user's measured release distance.
function contactBand(base,far){
 const enter=clamp(min(base+.03,far*.65),.10,.25)
 return [enter,enter+clamp((far-enter)*.3,.035,.06)]
}
// Fit one vote per take. Rebuild old exports from action, since kind merges
// both release gestures. The source records stay intact for recalibration.
function fitHandProfile(takes){
 const median=(a,q=.5)=>a.slice().sort((a,b)=>a-b)[Math.round((a.length-1)*q)]
 const group=k=>takes.filter(r=>r.action===k)
 const center=rows=>poseWeights.map((_,i)=>median(rows.map(r=>r.v[i])))
 const palm=center(group('palm')),fist=center(group('fist'))
 const excluded=[]
 const fists=group('fist').filter(r=>{
  if(poseDistance(r.v,fist)<.35||poseDistance(r.v,palm)>.16)return true
  excluded.push(takes.indexOf(r)+1)
  return false
 })
 const pinch=group('pinch'),drag=[...group('leftDrag'),...group('rightDrag')]
 const waves=[...group('leftWave'),...group('rightWave')]
 const groups={palm:group('palm'),point:group('point'),pinch,apart:group('apart'),fist:fists,edge:group('edge'),drag}
 const poses={},radii=[]
 for(const [key,rows] of Object.entries(groups)){
  poses[key]=center(rows)
  radii.push(clamp(.055+1.65*median(rows.map(r=>poseDistance(r.v,poses[key])),.7),.085,.29))
 }
 const variants={release:center(group('release')),wave:center(waves)}
 // Free fingers can be relaxed or extended in either static or moving contact.
 for(const open of [false,true]){
  const rows=[...pinch,...drag].filter(r=>((r.v[8]+r.v[9]+r.v[10])>3)===open)
  if(rows.length)variants[open?'extended':'curled']=center(rows)
 }
 const near=median([...pinch,...drag].map(r=>r.high[0]),.85)
 const far=min(poses.apart[0],variants.release[0])
 const contact=contactBand(near+.04,far)
 const jitter=clamp(median(pinch.map(r=>r.jitter))*1.7,.014,.048)
 const still=clamp(.10+median(fists.map(r=>r.radius)),.10,.19)
 const dragNoise=clamp(median(drag.map(r=>r.jitter)),.01,.18)
 // Estimate the fast part of each stroke, excluding preparation and pauses.
 const peaks=waves.map(r=>{
  let peak=0
  const trace=r.trace||[],dir=r.action==='leftWave'?-1:1
  for(let i=1;i<trace.length;i++)for(let j=i-1;j>=0;j--){
   const dt=trace[i][0]-trace[j][0]
   if(dt>200)break
   if(dt>=90)peak=max(peak,dir*(trace[i][1]-trace[j][1])*1000/dt)
  }
  return peak||r.speed
 })
 const sensitivity=clamp(median(peaks,.25)*1.22,.74,.95)
 return {version:1,revision:2,contactRevision:2,repeats:5,poses,radii,variants,excluded,contact,
  touch:[contact[0],.34],jitter,still,dragNoise,wave:[sensitivity,sensitivity]}
}
function matchFeatures(v,p,holding){
 const {poses,variants,contact}=p
 const gap=v[0],closed=holding?gap<contact[1]:gap<=contact[0]
 const distance=a=>poseDistance(v,a)
 const fist=poses.fist
 // A curled index alone also occurs on release. Check the thumb across
 // the palm and the rest of the hand before starting the 200 ms timer.
 const curled=max(...v.slice(7,11))<1.02
 const fistLike=curled&&v[7]<fist[7]+.14&&v[3]<fist[3]+.18&&
  v[12]<fist[12]+.11&&gap<fist[0]+.15&&distance(fist)<.16
 const contactShapes=[poses.pinch,poses.drag,variants.extended,variants.curled].filter(Boolean)
 const pinch=min(...contactShapes.map(distance))
 if(fistLike&&distance(fist)<pinch)return 'fist'
 if(closed){
  // Depth fluctuates during occlusion. A sustained projected contact with
  // matching index and thumb is stronger evidence than any one Z sample.
  const aligned=contactShapes.some(a=>abs(v[7]-a[7])<.19&&abs(v[12]-a[12])<.22&&abs(v[3]-a[3])<.26)
  if(holding||pinch<.17||aligned&&pinch<.31)return 'pinch'
  return 'idle'
 }
 if(holding||gap<contact[1])return 'apart'
 const long=v.slice(7,11).filter(x=>x>1.07).length
 if(long>=2){
  const face=distance(poses.palm),side=min(distance(poses.edge),distance(variants.wave))
  if(min(face,side)<.30)return face<=side?'palm':'edge'
 }
 const apart=min(distance(poses.apart),distance(variants.release))
 const point=distance(poses.point)
 if(long<=2&&v[7]>1.04&&point<.25&&point<apart)return 'point'
 if(apart<.27||gap<.60)return 'apart'
 return null
}
// A confident personal match takes precedence over the generic hand
// rules. Pinching and sliding are two examples of the same contact.
function learnedPose(points,world,v=handFeatures(points,world,measurePalm(points,0))){
 if(personal.revision===2&&personal.poses.pinch[0]<personal.contact[1]){
  const label=matchFeatures(v,personal,!!(grip||pending))
  if(label)return label
  // Unfamiliar open hands may guide or wave, never grab or gather.
  const raw=handPose(points,world)
  return ['palm','edge','point'].includes(raw)?raw:'idle'
 }
 let best=Infinity,second=Infinity,name=null,radius=0
 const distances=new Map()
 for(const [i,[label,prototype]] of Object.entries(personal.poses).entries()){
  const key=label==='drag'?'pinch':label
  const d=poseDistance(v,prototype)
  if(!distances.has(key)||d<distances.get(key).d)distances.set(key,{d,r:personal.radii[i]})
 }
 for(const [label,{d,r}] of distances){
  if(d<best){second=best;best=d;name=label;radius=r}
  else second=min(second,d)
 }
 return best<=radius&&best<second*.82?name:null
}
function personalPose(points,world,raw,v){
 if(!personal||!world)return raw
 const [gap,depth,knuckle]=v
 const heldPinch=!!(grip||pending)
 const contact=gap<=personal.touch[0]+(heldPinch ? .025 : 0)&&depth<=personal.touch[1]+(heldPinch ? .035 : 0)
 let best=Infinity,next=Infinity,name=''
 for(const [label,center] of Object.entries(personal.poses)){
  const d=poseDistance(v,center)
  if(d<best){next=best;best=d;name=label}
  else next=min(next,d)
 }
 const match=best<.265&&best<.86*next
 const long=v.slice(7,11).filter(x=>x>1.085).length
 // Pad separation is a negative example. A learnt release must also
 // bypass the fallback that infers a drag from lateral movement.
 if(match&&name==='apart'&&!contact)return 'apart'
 if(contact&&(name==='pinch'||name==='drag')&&best<.29&&depth<knuckle+.065)return 'pinch'
 if(match&&name==='fist'&&long===0&&max(...v.slice(3,7))<.83&&
    depth>.28&&gap>.19&&depth>knuckle&&v[12]<.95)return 'fist'
 if(match&&name==='point'&&v[7]>1.06&&long<=2&&!contact)return 'point'
 if(match&&(name==='edge'||name==='palm')&&long>=2&&!contact)return name
 if(raw==='pinch'&&!contact&&name==='apart'&&best<.30)return 'apart'
 if(raw==='fist'&&best<.27&&['pinch','drag','apart'].includes(name))return 'idle'
 return raw
}
