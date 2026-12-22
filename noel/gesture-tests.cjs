// Deterministic, camera-free landmark playback against the rendered page.
module.exports=async p=>{
 await p.waitForFunction(()=>!playing&&held<0)
 const result=await p.evaluate(()=>{
  let now=1000
  function check(ok,label){if(!ok)throw Error(label)}
  function pose(type,x=.5,ms=60,y=.36,offsetY=0,hit){
   const u=1-x
   const pts=Array.from({length:21},()=>({x:u,y:.8}))
   pts[4]={x:type==='pinch'?u:u+.21,y:type==='pinch'?y:.54}
   for(let j=0;j<4;j++){
    const i=8+j*4,X=u-j*(type==='edge' ? .012 : .065)
    pts[i-3]={x:X,y:.61};pts[i-2]={x:X,y:.48}
    const extended=type==='palm'||(type==='edge'&&j<2)||(type!=='fist'&&!j)
    pts[i]={x:X,y:extended?y:.68}
   }
   if(type==='pair'){
    for(const p of pts)p.y+=y-.36
    pts[4]={x:u+.056,y:y+.045};pts[8]={x:u-.056,y:y-.045}
   }
   if(type==='single')pts[4]={x:u-.03,y:.59}
   if(type==='near')pts[4]={x:u+.034,y}
   if(type==='crossed')pts[4]={x:u,y,z:-.09}
   for(const p of pts)p.y+=offsetY
   now+=ms;classify(pts,now,null,hit)
  }
  function releasePinch(){
   pose('palm');pose('palm',.5,105)
   check(!grip&&chosen<0,'release')
   focus=0;held=-1
  }
  function folded(type,ms=40,shift=0){
   const pts=Array.from({length:21},()=>({x:.5,y:.81,z:0}))
   for(let j=0;j<4;j++){
    const i=5+j*4,x=.592-j*.061
    pts[i]={x,y:.58,z:-.025}
    pts[i+1]={x,y:.55,z:-.093}
    pts[i+2]={x,y:.61,z:-.115}
    pts[i+3]={x,y:.665,z:-.078}
   }
   pts[4]={x:.55,y:.59,z:-.127}
   if(type==='ambiguous')pts[4]={x:.58,y:.59,z:-.127}
   if(type==='tucked')pts[8]={x:.592,y:.646,z:-.078}
   if(type==='collapsed')pts[8]={x:.592,y:.61,z:-.078}
   if(type==='thumb-out')pts[4]={x:.76,y:.53,z:-.07}
   if(type==='loose')pts[12]={x:.531,y:.55,z:-.20}
   if(type==='half')pts[20]={x:.41,y:.53,z:-.14}
   // Extend the active pair in front of the three tucked fingers.
   if(['pinch','pads','apart','side'].includes(type)){
    pts[6].y=.5;pts[7].y=.46;pts[8].y=.425
   }
   if(type==='pinch')pts[4]={...pts[8]}
   if(type==='pads')pts[4]={x:.57,y:.415,z:-.091}
   if(type==='apart')pts[4]={x:.67,y:.45,z:-.105}
   if(type==='overlap')pts[4]={x:.592,y:.665,z:-.19}
   if(type==='side')pts[4]={x:.556,y:.425,z:-.144}
   for(const p of pts)p.x+=shift
   const world=pts.map(p=>({x:p.x*4/3,y:p.y,z:p.z*4/3}))
   now+=ms;classify(pts,now,world);return pts
  }
  function redraw(){
   c.setTransform(D,0,0,D,0,0)
   X=W/2;Y=topY+(mobile?H*.043:0)
   orbit.scene()
  }
  resetGesture();target=spread=0
  pose('palm');check(!target,'single-frame palm')
  pose('palm',.5,16);check(target,'quick open palm')
  spread=1;yaw=spin=tilt=lift=0;redraw()
  function step(seconds){
   const old=spots[0].a
   for(let k=0;k<Math.round(seconds*100);k++)orbit.advance(.01)
   orbit.arrange()
   return (spots[0].a-old)/seconds
  }
  check(step(.5)>0,'initial rotation')
  redraw()
  pose('single');pose('single',.64)
  check(!grip&&!aim,'solo index moved wand')
  // Drive the real fairy to empty space before closing the pinch.
  pose('pair',.19,60,.2)
  const savedDt=dt;dt=1/30
  for(let k=0;k<22;k++)fairy()
  dt=savedDt
  check(hypot(wand[0]-px,wand[1]-py)<2,'wand alignment')
  if(orbit.pick(...wand)>=0)wand=[12,15]
  for(const type of ['near','crossed']){
   pose(type);pose(type)
   check(!grip&&!pending&&chosen<0,'false pinch '+type)
  }
  for(const type of ['thumb-out','loose','half','apart','overlap']){
   folded(type);folded(type)
   check(target&&!grip&&!pending&&candidate!=='fist','false closed gesture '+type)
  }
  // A sideways pinch can have a much larger predicted 3D gap than the
  // visible separation. Only shared hand motion should initiate this drag.
  wand=[6,6]
  folded('side');folded('side',90)
  check(!grip,'uncertain stationary pinch')
  const angle=yaw
  folded('side',90,-.05);step(.08)
  check(grip?.drag&&yaw>angle+.1,'missed sideways drag')
  const sideGrip=grip
  folded('side',90,-.11);step(.08)
  check(grip===sideGrip&&yaw>angle+.4,'depth noise interrupted drag')
  releasePinch()
  // Regression: when three fingers curl, small tip offsets used to trigger
  // a gather. Keep the same interaction across one occluded camera sample.
  folded('pads')
  const anchor=grip
  check(anchor?.drag,'missed curled pinch')
  folded('fist')
  check(!grip&&!aim&&target,'folded thumb retained drag')
  folded('pads')
  check(grip?.drag&&target,'pinch failed to resume')
  folded('apart')
  check(!grip&&target,'fingers parted')
  const releasedYaw=yaw
  for(let i=1;i<=20;i++){
   const pts=folded('apart',50,-i*.009)
   const centre=(pts[4].x+pts[8].x)/2
   check(!grip&&aim&&guidingMotion?.pair&&abs(px/W-(.91-centre)/.82)<.001,'two-finger follow after release')
   check(yaw===releasedYaw&&chosen<0&&!lastFlick,'open fingers retained the drag')
  }
  for(let j=0;j<8;j++)folded('ambiguous',90)
  for(let j=0;j<3;j++)folded('fist',90)
  check(target,'accidental gather after pinch')
  pose('single');pose('single')
  check(!fistLocked,'finger release did not rearm')
  wand=[6,6]
  folded('pinch')
  check(grip?.drag&&!pending&&chosen===-1,'first contact should anchor drag')
  const start=yaw
  pose('pinch',grip.x+.005,80)
  check(yaw===start,'camera callback jumped directly to target')
  orbit.advance(.016)
  check(yaw>start+.002&&yaw<grip.target,'small motion ignored on second sample')
  const intermediate=yaw
  orbit.advance(.016)
  check(yaw>intermediate&&yaw<grip.target,'between camera frames')
  pose('pinch',.67,100)
  const increments=[]
  for(let i=0;i<6;i++){
   const prev=yaw
   orbit.advance(1/60)
   increments.push(yaw-prev)
  }
  check(Math.min(...increments)>.55*Math.max(...increments),'uneven motion at 10 Hz')
  const turning=yaw
  const front=spots.find(o=>o.layer>0)
  wand=[front.x,front.y]
  pose('pinch',.31,95);orbit.advance(.016)
  check(yaw<turning,'immediate direction reversal')
  step(.12);check(yaw<start&&chosen<0,'drag left across object')
  loseHand(now+160);check(grip?.drag,'brief tracking loss')
  pose('near',.32,40)
  check(!grip&&!pending&&aim&&flyUntil>t,'immediate release on small gap')
  const xBefore=px
  pose('pair',.49,33)
  check(px>xBefore+.18*W,'first movement after release')
  // Restore the rendered tip after the synthetic drag across an object.
  dt=0;fairy()
  const before=hypot(wand[0]-px,wand[1]-py)
  dt=1/60;fairy()
  check(hypot(wand[0]-px,wand[1]-py)<before*.5,'slow wand on first frame')
  dt=savedDt
  orbit.arrange()
  const atRest=spots
  for(let k=0;k<6;k++){
   check(step(.5)===0,'angle drift after release')
   check(spots.every((o,i)=>o.x===atRest[i].x&&o.depth===atRest[i].depth),'horizontal drift')
   check(spots.every((o,i)=>Math.abs(o.y-atRest[i].y)<H*.025),'excessive bob')
  }
  for(const photo of [true,false]){
   check(spots.some((o,i)=>o.photo===photo&&Math.abs(o.y-atRest[i].y)>2),'missing bob')
  }
  // At 10 Hz the rendered star and cloud should travel together in all
  // six 60 Hz frames. The camera callback must not teleport either.
  resetGesture();orbit.resetMotion(0);redraw()
  wand=[.2*W,.24*H]
  if(orbit.pick(...wand)>=0)wand=[.15*W,.17*H]
  pose('pinch',.3,65,.25)
  check(grip?.drag,'drag start away from photos')
  const origin=wand,angle0=yaw
  pose('pinch',.42,100,.33)
  check(px===origin[0]&&py===origin[1],'jump on camera sample')
  dt=1/60
  const distances=[]
  for(let k=0;k<6;k++){
   const old=wand
   orbit.advance(dt);fairy()
   const fraction=(yaw-angle0)/(grip.target-angle0)
   check(abs(wand[0]-origin[0]-.1185*W*fraction)<1,'star horizontal phase')
   check(abs(wand[1]-origin[1]-.08*H*fraction)<1,'star vertical phase')
   distances.push(hypot(wand[0]-old[0],wand[1]-old[1]))
  }
  check(min(...distances)>.55*max(...distances),'star stuck between camera frames')
  pose('pinch',.36,52,.25)
  const end=wand
  orbit.advance(dt);fairy()
  check(wand[0]<end[0]&&wand[1]<end[1],'star direction reversal')
  dt=savedDt;orbit.arrange()
  pose('palm',.7);pose('palm',.68)
  check(!grip&&!lastFlick&&step(.1)===0,'release became a wave')
  // A hand reappearing far away should relocate at nearly zero opacity,
  // without drawing across intermediate objects or leaving a diagonal trail.
  resetGesture()
  dt=1/60
  const oldX=fx,oldY=fy
  const across=wand[0]<W*.5 ? .85 : .15
  pose('pair',across,500,.35)
  check(departing(),'no fade on distant hand entry')
  for(let i=0;i<5;i++)fairy()
  check(fx===oldX&&fy===oldY&&hover<0&&!captureHit(),'travelled while fading out')
  pose('pair',across+.02,85,.36)
  fairy()
  check(!departing()&&arrival&&trail.length===1&&hypot(wand[0]-px,wand[1]-py)<1,'relocation missed latest point')
  for(let i=0;i<10;i++)fairy()
  check(!arrival,'fade did not finish')
  pose('pair',across-.13,65,.37);fairy()
  check(!arrival,'ordinary tracking restarted fade')
  dt=savedDt
  // Folding the active pair stops dragging even if the wrist keeps moving.
  resetGesture();orbit.resetMotion(0)
  wand=[8,8];folded('pinch')
  const angleBefore=yaw
  check(grip?.drag,'missing palm anchor')
  for(let i=1;i<=12;i++){
   folded('fist',100,-.024*i)
   step(.1)
   check(!grip&&!aim&&target===1,'moving fist controlled the fairy')
  }
  check(yaw===angleBefore,'palm translation rotated cloud')
  const beforeReturn=yaw
  folded('pinch',90,-.288);step(.12)
  check(abs(yaw-beforeReturn)<.055,'jump on fingertip recovery')
  folded('apart')
  check(!grip,'clear release after occlusion')
  pose('pair');pose('pair')
  for(let i=0;i<7;i++)folded('fist',90,.04*i)
  check(target,'traveling fist gathered')
  for(let i=0;i<7;i++)folded('collapsed',90)
  check(target,'projected tip at knuckle gathered')
  resetGesture();orbit.resetMotion(0)
  // Feed moving hand texture over a stationary, patterned background.
  // A camera frame can arrive while the worker has no reliable landmarks.
  const frame=surface(192,144),pen=frame.getContext('2d')
  const tracker=palmMotion()
  function cameraStep(offset,ms){
   pen.fillStyle='#424552';pen.fillRect(0,0,192,144)
   pen.fillStyle='#e4ddcb'
   for(let i=0;i<192;i+=5)pen.fillRect(i,0,2,144)
   for(let i=0;i<14;i++)for(let j=0;j<11;j++){
    pen.fillStyle='hsl(23 65% '+(18+(i*17+j*29+i*j*3)%70)+'%)'
    pen.fillRect(68+offset+i*4,74+j*5,4,5)
   }
   tracker.frameAt(frame,now+ms)
  }
  wand=[6,6]
  const sample=folded('pinch')
  tracker.sync(sample,tracker.snapshot())
  const base=yaw
  cameraStep(0,1);cameraStep(-4,34);orbit.advance(.016)
  check(grip.flow.active&&yaw>base+.02,'no motion between results')
  const interim=yaw
  loseHand(now+40);tracker.sync(null,tracker.snapshot())
  cameraStep(-8,67);orbit.advance(.016)
  check(yaw>interim+.02&&target,'drag stalled on missing landmarks')
  const captured=tracker.snapshot()
  cameraStep(-12,100)
  tracker.sync(folded('pinch',67,-8/192),captured)
  check(abs(grip.flow.x-12/192)<.005,'motion applied twice or lost on recovery')
  const original=grip.palm
  const falseHand=sample.map(p=>({x:p.x*.45,y:p.y*.45,z:p.z*.45}))
  classify(falseHand,now+=50,falseHand)
  check(grip.palm===original&&seen!==now,'background jump displaced grip')
  folded('apart',60,-12/192);tracker.sync(null,tracker.snapshot())
  check(!grip&&!tracker.snapshot().owner,'image tracking continued after release')
  resetGesture();orbit.resetMotion(0)
  orbit.arrange()
  const speeds=[]
  for(const sign of [-1,1]){
   pose('palm',.5,380);pose('palm',.5+.095*sign);pose('palm',.5+.19*sign)
   const v=[step(.04),step(.12),step(2.5),step(.45)].map(n=>n*sign)
   speeds.push(v)
   check(v[0]>0&&v[1]>v[0]&&v[1]>v[2]&&v[2]>v[3]&&v[3]>.08&&v[3]<.24,'wave '+sign+' '+v)
  }
  // Short palm / edge flicks, as well as sustained smaller sweeps.
  for(const type of ['palm','edge'])for(const sign of [-1,1]){
   resetGesture();orbit.resetMotion(0)
   pose(type,.5);pose(type,.5+.075*sign,100)
   check(step(.13)*sign>0,'short flick '+type)
   resetGesture();orbit.resetMotion(0)
   for(let k=0;k<=4;k++)pose(type,.5+sign*.021*k,58)
   check(step(.13)*sign>0,'small sweep '+type)
   resetGesture();orbit.resetMotion(0)
   for(const n of [0,.01,-.005,.015,.012,-.006])pose(type,.5+sign*n,50)
   check(!lastFlick&&step(.1)===0,'jitter became swipe')
  }
  // Side-on palms can lose two fingertips. Test both direct and wound-up
  // strokes, including a quick reversal within the old cooldown period.
  for(const sign of [-1,1]){
   resetGesture();orbit.resetMotion(0)
   pose('edge',.5);pose('edge',.5+.08*sign);pose('edge',.5+.16*sign)
   const direct=step(.16)*sign
   check(direct>.7,'edge wave '+sign)
   resetGesture();orbit.resetMotion(0)
   pose('edge',.5);pose('edge',.5-.06*sign,100);pose('edge',.5-.12*sign,100)
   check(step(.10)===0,'slow preparation must not trigger')
   pose('edge',.5-.04*sign);pose('edge',.5+.04*sign)
   check(step(.16)*sign>direct+.05,'wind-up should add speed '+sign)
   resetGesture();orbit.resetMotion(0)
   pose('palm',.5);pose('palm',.5-.09*sign);pose('palm',.5-.18*sign)
   check(step(.12)*sign<0,'first stroke')
   pose('palm',.5-.05*sign);pose('palm',.5+.08*sign)
   check(step(.08)*sign>0,'fast reversal '+sign)
  }
  for(const sign of [-1,1]){
   resetGesture();orbit.resetMotion(0)
   pose('edge',.5);loseHand(now+65);pose('edge',.5+sign*.12,145)
   check(step(.15)*sign>0,'wave across missing frame')
   resetGesture();orbit.resetMotion(0)
   for(let k=0;k<7;k++)pose('palm',.5+sign*k*.021,56)
   check(step(.15)*sign>0,'sustained sweep')
   resetGesture();orbit.resetMotion(0)
   pose('palm',.5);pose('pair',.56);pose('edge',.5+sign*.18)
   check(step(.1)===0,'point incorrectly connected two wave segments')
  }
  resetGesture();orbit.resetMotion(0)
  pose('edge',.5);pose('edge',.56,60,.36,-.12);pose('edge',.62,60,.36,-.22)
  check(step(.1)===0,'lifting hand triggered wave')
  redraw()
  for(const photo of [true,false]){
   const o=spots.find(o=>o.photo===photo&&o.layer>0&&orbit.pick(o.x,o.y)===o.i)
   check(o,'visible target')
   // Drive the rendered fairy to the target, not just a simulated hit.
   pose('pair',.09+.82*o.x/W,60,.09+.78*o.y/H)
   dt=1/60
   for(let i=0;i<10;i++)fairy()
   dt=savedDt
   check(hover===o.i&&captureHit()?.i===o.i,'star missed visible target')
   folded('pads')
   check(chosen===o.i&&!pending,'delayed photo on clear contact')
   folded('pads')
   check(chosen===o.i&&heldBy==='hand','wrong wand target '+o.i)
   check(target&&chosen===o.i,'valid pinch lost the photo')
   pose('pinch',.74)
   check(chosen===o.i,'lost selection')
   const flip=$('flip')
   focus=.22;preview()
   const width=flip.style.width,rotation=flip.style.transform
   focus=.8;preview()
   check(width&&width===flip.style.width&&flip.style.display==='block'&&
    rotation.includes('rotateY')&&rotation!==flip.style.transform,'3D flip layout')
   pose('pair',.43,35)
   check(!grip&&chosen<0&&held===o.i&&aim,'photo release follow')
   pose('pair',.55,32)
   check(Math.abs(px-(.55-.09)*W/.82)<1,'tracking during photo return')
   if(photo){
    pose('edge',.37);pose('edge',.50,90)
    check(lastFlick?.direction===1&&chosen<0,'lost wave during return')
    orbit.resetMotion(0)
   }
   focus=0;held=-1;preview()
   check(flip.style.display==='none','print did not return')
  }
  // A single sweep should accelerate once. A natural curl persists
  // longer than the cooldown and must not open or stop a moving photo.
  for(const sign of [-1,1]){
   resetGesture();orbit.resetMotion(0)
   pose('edge',.50);loseHand(now+145);pose('palm',.5+.20*sign,310)
   const first=lastFlick
   check(first?.direction===sign,'missed sparse wave')
   pose('palm',.5+.27*sign,125);pose('edge',.5+.35*sign,160)
   check(lastFlick===first,'multiple boosts on the same stroke')
   redraw()
   const o=spots.find(o=>o.layer>0&&orbit.pick(o.x,o.y)===o.i)
   wand=[o.x,o.y]
   for(let i=0;i<8;i++)pose('pinch',.6,105)
   check(!grip&&chosen<0&&step(.15)*sign>0,'curl stole wave')
   redraw()
   const selected=spots.find(item=>item.layer>0&&orbit.pick(item.x,item.y)===item.i)
   wand=[selected.x,selected.y]
   const y=.09+.78*selected.y/H
   pose('pair',.09+.82*selected.x/W,55,.36,y-.36)
   pose('pinch',.53)
   check(chosen===selected.i,'deliberate pinch blocked after release')
   releasePinch()
   resetGesture();orbit.resetMotion(0)
   pose('palm',.50);pose('palm',.5+sign*.16,100)
   for(let i=0;i<7;i++)folded('ambiguous',80)
   for(let i=0;i<3;i++)folded('fist',80)
   check(target&&!grip,'curled hand gathered after wave')
   pose('palm',.5);pose('palm',.5-sign*.16,100)
   check(lastFlick?.direction===-sign,'opposite swipe blocked')
  }
  resetGesture();orbit.resetMotion(0)
  // Simulate inference latency: the star was on the edge at capture
  // and has only just slipped off when the result arrives.
  redraw()
  const card=spots.find(o=>o.photo&&o.layer>0&&orbit.pick(o.x,o.y)===o.i)
  check(card,'front photo')
  let edge=card.x
  while(edge<card.x+card.size&&orbit.pick(edge+1,card.y)===card.i)edge++
  wand=[edge,card.y];hover=card.i;aim=wand
  const snap=captureHit()
  check(snap,'capture hit')
  wand=[edge+3,card.y]
  if(orbit.pick(...wand)<0){
   pose('pinch',.5,65,.36,0,snap)
   check(chosen===card.i,'lost painted hit during inference')
   releasePinch()
  }
  aim=[0,0];wand=[4,4]
  pose('pinch',.5,60,.36,0,snap)
  check(grip?.drag&&chosen<0,'stale hit stole a drag')
  releasePinch()
  // Uneven intervals as seen on slower cameras. Check actual motion in
  // the rendered frames prior to each new sample, plus a late/absent frame.
  resetGesture();orbit.resetMotion(0)
  wand=[.12*W,.14*H]
  check(orbit.pick(...wand)<0,'test needs clear background')
  let handX=.22
  pose('pinch',handX)
  const deltas=[]
  for(const gap of [67,83,50,117,50,83,67,133,67,100,50,117]){
   for(let i=0;i<Math.round(gap*.06);i++){
    const before=px
    orbit.advance(1/60)
    if(handX>.27)deltas.push((px-before)/W)
   }
   handX+=gap*.0003
   pose('pinch',handX,gap)
  }
  check(min(...deltas)>.001&&max(...deltas)<.011,'uneven camera cadence caused stalls or jumps')
  const lastX=grip.end[0]
  step(.45)
  check(abs(px-lastX)<.019*W,'tracking loss overshoot')
  releasePinch()
  // Simulate the sensor changing cadence during a constant-speed drag.
  // Measure the angular velocity of rendered frames, including the switch.
  function steadyDrag(fps,slow,velocity=slow ? .0625 : .3,noise=.001){
   resetGesture();orbit.resetMotion(0);wand=[6,6]
   const gaps=slow?[33,34,33]:[33,34,33,33,34,33,100,100,33]
   pose('pinch',.2)
   const start=now,values=[]
   let next=gaps[0],i=0
   for(let n=0;n<fps*1.8;n++){
    const ms=1000*n/fps
    if(ms+.0001>=next){
     const x=velocity*next*.001+noise*sin(i*1.8)
     const active=slow||next%520<320
     if(!active||i%3===0)dragSample(grip.x+x,grip.y,start+next)
     grip.flow={active,x,y:0,time:start+next}
     next+=gaps[++i%gaps.length]
    }
    const old=yaw
    orbit.advance(1/fps)
    if(ms>=300)values.push((yaw-old)*fps/pinchTurn)
   }
   const mean=values.reduce((sum,v)=>sum+v,0)/values.length
   const variation=Math.sqrt(values.reduce((s,v)=>s+(v-mean)**2,0)/values.length)/mean
   check(abs(mean-velocity)<.05*velocity&&variation<.13&&min(...values)>0,
    'drag speed ripple '+[fps,slow,mean,variation])
   now=start+1800
   const finalAngle=yaw
   releasePinch();step(.2)
   check(yaw===finalAngle,'drag momentum after release')
   return +variation.toFixed(3)
  }
  // Even if a noisy measurement briefly heads backwards, slow forward
  // travel must stay monotonic at both refresh rates.
  check(abs(pinchTurn-5.12)<1e-6,'pinch sensitivity')
  const ripple=[60,120].map(fps=>[steadyDrag(fps,false),steadyDrag(fps,true),
    steadyDrag(fps,true,.045,.002),steadyDrag(fps,true,.03,.001)])
  let hidden,partial,overlap
  for(let k=0;k<30&&!(hidden&&partial&&overlap);k++){
   yaw=k*.21;redraw()
   for(const o of spots){
    if(o.layer<0&&treeCovers(o.x,o.y)&&orbit.pick(o.x,o.y)===-1){
     hidden=true
     wand=[o.x,o.y];pose('pinch');pose('pinch',.5,100)
     check(chosen===-1&&grip?.drag,'hidden selection')
     releasePinch()
     for(let dx of [-.35,0,.35])for(let dy of [-.38,0,.38]){
      if(orbit.pick(o.x+o.size*dx,o.y+o.size*dy)===o.i)partial=true
     }
    }
    const hit=orbit.pick(o.x,o.y)
    if(hit>=0&&hit!==o.i&&spots[hit].layer>o.layer)overlap=true
   }
  }
  check(hidden&&partial&&overlap,'occlusion '+[hidden,partial,overlap])
  wand=[6,6];pose('pinch');pose('pinch',.5,100);loseHand(now+520)
  check(!grip,'tracking timeout')
  folded('fist',540);check(target,'single-frame fist')
  folded('fist',16);check(target,'brief fist during pinch approach')
  folded('fist',16)
  check(target,'three fast frames should not gather')
  folded('fist',167,.003);check(target,'early gather at 199ms')
  folded('fist',1);check(!target,'gather at 200ms')
  expand(true);spread=1
  folded('tucked');folded('tucked',200)
  check(!target,'two measured samples 200ms apart should gather')
  expand(true);spread=1
  folded('fist');folded('fist',150);pose('palm')
  folded('fist');folded('fist',100);check(target,'open palm did not cancel hold')
  folded('fist',100,.09);check(target,'movement did not cancel hold')
  loseHand(now+50);folded('fist',120,.09);check(target,'missing hand did not cancel hold')
  folded('fist',380,.09);check(target,'stale sample confirmed hold')
  resetGesture();wand=[6,6];folded('pinch')
  folded('fist');folded('fist',200)
  check(!target&&!grip,'deliberate fist after drag')
  expand(true);spread=1
  pose('palm',.50);pose('palm',.66,100);check(lastFlick,'wave setup')
  folded('fist');folded('fist',200)
  check(!target,'deliberate fist after wave')
  // Move the open pair at a constant speed, reverse and stop. Sample the
  // rendered tip between camera updates, including a delayed observation.
  function steadyFollow(fps,gaps,speed,noise){
   resetGesture()
   wand=[W*.2,H*.4]
   const values=[]
   let next=0,i=0,reversal
   for(let n=0;n<fps*2.8;n++){
    const ms=1000*n/fps
    if(ms+.0001>=next){
     const path=next>2000?850:next>1425?2850-next:next
     const x=.2+speed*path*.001+(next<2000?noise*sin(i*1.8):0)
     followFinger({x:.91-.82*x,y:.09+.78*.4},false,now+next,true)
     next+=gaps[i++%gaps.length]
    }
    const old=wand[0]
    wand=guideFrame(1/fps)||[mix(old,px,1-exp(-58/fps)),py]
    const v=(wand[0]-old)*fps/W
    if(ms>=320&&ms<1425)values.push(v)
    if(ms>1425&&v<0)reversal??=ms-1425
   }
   const mean=values.reduce((s,v)=>s+v,0)/values.length
   const variation=Math.sqrt(values.reduce((s,v)=>s+(v-mean)**2,0)/values.length)/mean
   check(abs(mean-speed)<.06*speed&&variation<.23&&min(...values)>0,
    'wand speed ripple '+[fps,speed,mean,variation])
   check(reversal<130&&abs(wand[0]/W-(.2+.85*speed))<.001,'wand reversal or stop')
   now+=2800
   return +variation.toFixed(3)
  }
  const follow=[60,120].map(fps=>[
   steadyFollow(fps,[41,52,44,53,77,35,50,48,49,50],.3,.001),
   steadyFollow(fps,[45,58,40,108,43,67,33,46,60,52,33],.28,.002),
   steadyFollow(fps,[33,34,33],.08,.0015)])
  resetGesture()
  return {speeds,ripple,follow,hidden,partial,overlap}
 })
 console.log('gestures',result)
}
