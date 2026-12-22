// Run locally with an exported study. No camera, personal fixtures or network.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const {takes}=JSON.parse(fs.readFileSync(process.argv[2],'utf8'))
const context=vm.createContext({orbit:{swipe:v=>events.push(v)},tell:()=>{}})
const events=[]
vm.runInContext(`
const {min,max,abs,hypot,exp}=Math, clamp=(x,a=0,b=1)=>max(a,min(x,b)),mix=(a,b,f)=>a+(b-a)*f
let hover,flyUntil
`+fs.readFileSync('gestures.js','utf8'),context)
const run=code=>vm.runInContext(code,context)
const fit=run('fitHandProfile'),match=run('matchFeatures')
const profile=context.profile=fit(takes)
const excluded=process.argv.slice(3).map(Number)
assert.deepEqual([...profile.excluded],excluded)
for(const i of excluded)assert.equal(match(takes[i-1].v,profile,false),'palm')
const expected=({action:a})=>a.endsWith('Drag')?'pinch':a==='release'?'apart':a
function score(drop){
 let failed=[],total=0
 for(const [i,r] of takes.entries()){
  if(excluded.includes(i+1))continue
  const p=drop?fit(takes.filter(t=>t!==r)):profile
  const label=match(r.v,p,false)
  if(r.action.endsWith('Wave')){
   if(!['edge','palm'].includes(label))failed.push([i+1,label])
  }else if(label!==expected(r))failed.push([i+1,label])
  total++
 }
 console.log(drop?'leave-one-out':'templates',total-failed.length,'/',total,failed)
 return failed
}
const failures=score(false)
const heldOut=score(true)
console.log('excluded',profile.excluded,'contact',profile.contact,'wave',profile.wave)
const [enter,exit]=profile.contact
const contactAt=(gap,held)=>match([gap,...profile.poses.pinch.slice(1)],profile,held)
assert.equal(contactAt(enter,false),'pinch')
assert.equal(contactAt(enter+.001,false),'apart')
assert.equal(contactAt(exit-.001,true),'pinch')
assert.equal(contactAt(exit,true),'apart')
let slides=0,stops=[],waves=0
for(const r of takes){
 if(r.action.endsWith('Drag')){
  for(const [ms,x,y,gap,depth] of r.trace){
   assert.equal(match([gap,depth,...r.v.slice(2)],profile,true),'pinch',r.action+' '+ms)
   slides++
  }
 }
 if(r.action==='release'||r.action==='apart'){
  const i=r.trace.findIndex(([ms,x,y,gap,depth])=>match([gap,depth,...r.v.slice(2)],profile,true)==='apart')
  assert(i>=0&&i<3)
  for(const [,,,gap,depth] of r.trace.slice(i+1))assert.notEqual(match([gap,depth,...r.v.slice(2)],profile,false),'pinch')
  stops.push(i+1)
 }
 if(r.action.endsWith('Wave')){
  events.length=0
  const dir=r.action==='leftWave'?-1:1
  context.trace=r.trace
  run(`personal=profile;wave=[];lastFlick=cooldown=null
    for(const [time,x,y] of trace)wavePalm({time,x,wrist:x,y})`)
  assert(events.length>0&&events.every(v=>v*dir>0),r.action+' '+events)
  waves++
 }
}
console.log({slides,stops,waves})
assert.deepEqual(failures,[])
assert.deepEqual(heldOut,[])

// The export has only two per-frame distances and relative movement. Use
// the take's remaining median features to exercise the real state machine.
context.takes=takes
context.assert=assert
run(`
const ease=x=>(x=clamp(x),x*x*(3-2*x))
let down=false,modal={open:false},playing=false,chosen=-1,held=-1,target=1,spread=1,
    yaw=0,t=0,wand=null,px,py,W=1440,H=900,time=0,hit=-1
function release(){chosen=held=-1}
function peek(i){chosen=held=i}
function expand(on){resetGesture();target=+on}
orbit.pick=()=>hit
orbit.resetMotion=()=>{}
handFeatures=(_,v)=>v
handGeometry=v=>({gap:v[1],atTip:v[1]<v[2]})
measurePalm=(p,time)=>({...p.palm,time})
function send(v,x=.5,y=.4,ms=45,half=0){
 time+=ms;t=time/1000
 const points={4:{x:1-x+half,y:y+.04},8:{x:1-x-half,y:y-.04},palm:{x,y,wrist:x,gap:v[0],size:.25,index:v[3]}}
 classify(points,time,v)
}
const by=name=>takes.find(r=>r.action===name).v
// These older takes include spread fingers, or a fully folded index.
const inactive=new Set([4,5,11,21])
for(const [i,r] of takes.entries()){
 if(!['pinch','apart','release','leftDrag','rightDrag','point'].includes(r.action))continue
 expand(true)
 hit=2;wand=[500,300]
 send(r.v);send(r.v,.61,.5)
 if(inactive.has(i+1)||r.action==='point')assert(!grip&&!aim&&chosen<0)
 else if(['apart','release'].includes(r.action))assert(aim&&!grip&&chosen<0)
 else assert(grip&&chosen===2)
}
for(let j=0;j<3;j++){
 const open=v=>{const copy=v.slice();copy[8+j]=1.28;copy[4+j]=.73;return copy}
 for(const photo of [true,false]){
  expand(true);hit=photo?2:-1
  send(by('apart'));assert(aim)
  send(open(by('apart')));assert(!aim&&!grip)
  send(open(by('pinch')));assert(!grip&&chosen<0)
  send(by('pinch'));assert(grip)
  send(open(by('pinch')));assert(!grip&&!aim&&chosen<0)
 }
}
// A rotated wrist shortens the measured thumb reach. Only an active
// two-finger interaction may use the continuation band, never an open hand.
function angled(base,gap,thumb=.61,reach=.59,extension=1.08){
 const v=by(base).slice()
 v[0]=gap;v[3]=reach;v[7]=extension;v[12]=thumb
 return v
}
const tilted=angled('apart',.49)
const marginal=angled('apart',.47,.54,.39,.84)
const bent=angled('pinch',.18,.54,.39,.88)
// Slightly more curl crosses this profile's fist boundary. It must
// retain the old fist decision and timer even within the grace period.
const folded=angled('pinch',.18,.54,.39,.84)
expand(true);hit=-1;send(by('pinch'));send(folded)
assert(!grip&&target&&steadyFist,'pair overrode fist')
send(folded,.5,.4,199);assert(target)
send(folded,.5,.4,1);assert(!target)
for(const photo of [true,false]){
 expand(true);hit=photo?2:-1;wand=[500,300]
 send(marginal);send(bent);assert(!grip&&!aim&&chosen<0,'weak pose started control')
 send(tilted);assert(aim&&!grip,'rotated thumb missed open pair')
 send(marginal,.58,.4,150);assert(aim&&px>W/2,'brief tilt interrupted following')
 send(angled('pinch',.19));const original=grip
 assert(original&&(photo?chosen===2:grip.drag),'rotated thumb missed contact')
 send(bent,.61,.4,50);send(bent,.64,.4,85)
 assert(grip===original&&(photo?chosen===2:grip.dx>0),'tilt restarted grip')
 send(angled('apart',profile.contact[1],.54,.39,.84),.64,.4,15)
 assert(!grip&&chosen<0&&aim,'grace delayed release')
 send(marginal,.64,.4,151)
 assert(!aim&&!grip,'stale pose kept controlling')
 send(tilted);send(by('point'));assert(!aim&&!grip,'single index kept control')
 send(tilted);resetGesture();send(marginal);assert(!aim&&!grip,'reset retained grace')
 send(tilted);loseHand(time+65);send(marginal,.6,.4,120);assert(aim,'short loss broke continuity')
 send(by('palm'));send(marginal);assert(!aim&&!grip,'palm retained grace')
}
hit=-1
for(const [i,r] of takes.entries()){
 if(!r.action.endsWith('Drag')&&!r.action.endsWith('Wave'))continue
 expand(true)
 let last=0
 if(r.action.endsWith('Drag')&&!inactive.has(i+1))send(by('pinch'))
 for(const [at,x,y,gap,depth] of r.trace){
  send([gap,depth,...r.v.slice(2)],.5+x,.4+y,at-last||40)
  last=at
  if(inactive.has(i+1))assert(!grip&&!aim&&target&&!steadyFist&&!lastFlick)
  else if(r.action.endsWith('Drag'))assert(grip?.drag&&target&&!steadyFist&&!lastFlick)
 }
 if(r.action.endsWith('Drag')){
  send(by('release'))
  assert(!grip&&target&&!lastFlick)
 }else assert.equal(lastFlick?.direction,r.action==='leftWave'?-1:1)
}
expand(true)
send(by('pinch'))
send(by('fist'));send(by('fist'),.5,.4,199);assert(target)
send(by('fist'),.5,.4,1);assert(!target)
expand(true)
wand=[500,300];hit=2
send(by('pinch'));assert.equal(chosen,2)
send(by('apart'));assert.equal(chosen,-1)
hit=-1
// Test both release shapes beyond the old 120 ms grace and .76 s timeout.
// The thumb and index are deliberately offset so index-only tracking fails.
for(const label of ['apart','release']){
 expand(true)
 wand=[W*.5,H*.4]
 hit=label==='apart'?2:-1
 send(by('pinch'))
 assert(hit===2?chosen===2:grip?.drag)
 const angle=yaw
 for(let j=0;j<26;j++){
  const x=.48+j*.008,y=.39+j*.005
  send(label==='release'?takes[21].v:by(label),x,y,45,.045)
  assert(aim&&!grip&&chosen<0&&!lastFlick&&yaw===angle&&flyUntil>t)
  assert(abs(px/W-(x-.09)/.82)<.0001&&abs(py/H-(y-.09)/.78)<.0001)
 }
 send(by('point'),.44,.5,45,.03)
 assert(!aim&&!grip)
 send(by('apart'),.52,.4,45,.04)
 send(by('pinch'))
 assert(hit===2?chosen===2:grip?.drag)
 hit=-1
}
expand(true)
send(by('apart'),.50,.45,45,.05)
assert(aim&&!grip&&guidingMotion.pair)
for(const sign of [1,-1]){
 expand(true)
 for(let j=0;j<7;j++)send(by('palm'),.5-j*sign*.012,.4,60)
 assert(!lastFlick)
 for(let j=1;j<5;j++)send(by('edge'),.5+sign*(j*.045-.072),.4,50)
 assert.equal(lastFlick?.direction,sign)
 send(by('pinch'))
 assert(!grip)
 send(by('apart'));send(by('pinch'))
 assert(grip?.drag)
}
`)
console.log('controller transitions passed')
