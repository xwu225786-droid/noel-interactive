// A mirror of the measured joints, never a camera preview.
const handView=(()=>{
 const panel=$('handScope'),label=$('handState'),bar=$('holdProgress')
 const g=$('skeleton').getContext('2d')
 const lines=[[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[17,0]]
 const names={palm:'张掌',edge:'侧掌',point:'请伸出拇指',pinch:'捏合',fist:'握拳',idle:'跟踪中'}
 let points=null,drawn=null,last=0,raf=0,stamp=0,hold=null,missing=false,scale=0
 function text(s){
  if(label.textContent!==s)label.textContent=s
 }
 function clear(){
  cancelAnimationFrame(raf);raf=last=scale=stamp=0
  points=drawn=hold=null;missing=false
  panel.removeAttribute('data-live')
  g.clearRect(0,0,420,250);text('等待手势');bar.style.transform='scaleX(0)'
 }
 function render(now){
  raf=0
  if(!handMode||!points)return
  const age=now-stamp
  if(age>500){clear();return}
  const k=1-exp(-max(.001,(now-last)/1000)*33)
  last=now
  g.clearRect(0,0,420,250)
  g.save()
  g.globalAlpha=missing?.38:1
  if(!drawn)drawn=points.map(p=>p.slice())
  for(let i=0;i<21;i++){
   drawn[i][0]=mix(drawn[i][0],points[i][0],k)
   drawn[i][1]=mix(drawn[i][1],points[i][1],k)
  }
  g.lineCap=g.lineJoin='round'
  g.strokeStyle='#a4d9fa';g.lineWidth=4
  for(const ids of lines){
   g.beginPath();g.moveTo(...drawn[ids[0]])
   for(const i of ids.slice(1))g.lineTo(...drawn[i])
   g.stroke()
  }
  for(let i=0;i<21;i++){
   const hot=i===4||i===8
   g.beginPath();g.arc(...drawn[i],hot?9:5,0,tau)
   g.fillStyle=hot?'#ffdc88':'#e8f7ff';g.fill()
   if(hot){
    g.strokeStyle='#ffbd5466';g.lineWidth=3
    g.beginPath();g.arc(...drawn[i],15,0,tau);g.stroke()
   }
  }
  g.restore()
  const progress=hold?clamp((hold.elapsed+age)/fistHoldMs,0,.97):0
  bar.style.transform='scaleX('+progress+')'
  raf=requestAnimationFrame(render)
 }
 function sample(joints,time){
  if(!joints){
   missing=true;hold=null;panel.removeAttribute('data-live')
   text('等待手势');bar.style.transform='scaleX(0)'
   if(points&&!raf)raf=requestAnimationFrame(render)
   return
  }
  missing=false;stamp=performance.now()
  if(!panel.hasAttribute('data-live'))panel.setAttribute('data-live','')
  hold=steadyFist?{elapsed:time-steadyFist.start}:null
  const flick=lastFlick&&time-lastFlick.time<380
  text(hold?'握拳保持':chosen>=0?'查看照片':grip?.drag?'捏合拖动':
    flick?(lastFlick.direction>0?'向右挥动':'向左挥动'):
    !target&&candidate===''?'已收拢':guidingMotion?.pair&&['apart','idle','point'].includes(candidate)?'双指引导':names[candidate]||'跟踪中')
  // Preserve hand proportions and a little screen movement while making
  // a distant hand legible in the small overlay.
  const aspect=(video.videoWidth||640)/(video.videoHeight||480)
  const xs=joints.map(p=>(1-p.x)*aspect),ys=joints.map(p=>p.y)
  const cx=(max(...xs)+min(...xs))/2,cy=(max(...ys)+min(...ys))/2
  const fit=min(292/max(.01,max(...xs)-min(...xs)),184/max(.01,max(...ys)-min(...ys)),1150)
  scale=scale?min(fit,mix(scale,fit,.23)):fit
  points=xs.map((x,i)=>[210+(cx/aspect-.5)*86+(x-cx)*scale,125+(cy-.5)*22+(ys[i]-cy)*scale])
  if(!raf)raf=requestAnimationFrame(render)
 }
 return {clear,sample}
})()

// Supervised calibration. The prompt supplies the label, independently
// of the production classifier. Keep only summaries between repetitions.
const calibration=(()=>{
 const key='noel.local-hand.v1',panel=$('coach')
 const lessons=[
  ['pinch','捏合','握紧中指、无名指和小指，拇指与食指捏合，采好后松开。'],
  ['apart','指尖稍微松开','保持其余三指握紧，先捏住，等提示再分开拇指和食指。'],
  ['leftDrag','捏住，向左滑 ←','先在右侧捏住，等提示向左滑。每次滑完回到右侧。'],
  ['rightDrag','捏住，向右滑 →','先在左侧捏住，等提示向右滑。每次滑完回到左侧。'],
  ['release','滑动后松手','先捏住，再按提示滑动、停下和松开。'],
  ['palm','张开手掌','像平时展开圣诞树那样张掌，采好后放松。'],
  ['point','单独伸出食指','收起拇指，只伸出食指。这是用来排除误触的对照动作。'],
  ['fist','握拳','用你习惯的方式握拳，采好后松开。'],
  ['edge','侧立手掌','做出你习惯的侧掌动作，采好后放松。'],
  ['leftWave','← 向左挥手','自然向左挥，挥完回到右侧。'],
  ['rightWave','向右挥手 →','自然向右挥，挥完回到左侧。']
 ]
 const repeats=5,n=lessons.length,total=repeats*n
 let phase='',rest=null,changedAt=0,lostAt=0,anchor=null
 const labels=['palm','point','pinch','apart','fist','edge','drag']
 const button=$('resumePlay')
 let index=-1,history=[],rows=[],readyAt=0
 const quantile=(a,q=.5)=>[...a].sort((a,b)=>a-b)[Math.round((a.length-1)*q)]
 const center=a=>poseWeights.map((_,j)=>quantile(a.map(r=>r[j])))
 const draftKey='noel.local-takes.v2'
 const embedded=$('personalDefaults')
 const disabledKey='noel.ignore-defaults'
 const range=(a,len,lo,hi)=>Array.isArray(a)&&a.length===len&&a.every(x=>Number.isFinite(x)&&x>=lo&&x<=hi)
 function load(){
  try{
   const v=JSON.parse(localStorage.getItem(key))
   if(v?.revision===2&&(!range(v.contact,2,.06,.45)||v.contact[1]<=v.contact[0]||
      !['wave','release'].every(k=>range(v.variants[k],13,0,2.5))||
      !Object.values(v.variants).every(a=>range(a,13,0,2.5))))return null
   if(v?.version===1&&(!v.repeats||v.repeats===repeats&&range(v.radii,labels.length,.085,.29))&&Object.keys(v.poses).length===labels.length&&
      labels.every(k=>range(v.poses[k],poseWeights.length,0,2.5))&&range(v.wave,2,.68,1.1)&&
      range(v.touch,2,.06,.45)&&Number.isFinite(v.still)&&v.still>=.09&&v.still<=.2&&
      Number.isFinite(v.dragNoise)&&v.dragNoise>=.01&&v.dragNoise<=.18&&Number.isFinite(v.jitter)&&v.jitter>=.012&&v.jitter<=.05){
    // Previous calibrations capped contact at .22. Apply the new allowance
    // once in memory, preserving narrower bands learned from close releases.
    if(v.revision===2&&!v.contactRevision){
     const far=min(v.poses.apart[0],v.variants.release[0])
     v.contact=contactBand(v.contact[0],far)
     v.touch[0]=v.contact[0]
     v.contactRevision=2
    }
    return v
   }
  }catch{}
  return null
 }
 function update(){
  $('tune').textContent=personal?'已校准 · 调整':'手势校准'
 }
 function currentProfile(){
  const saved=load()
  if(saved?.revision===2)return saved
  const draft=readDraft()
  if(draft?.finished&&draft.takes.length===total){
   const profile=fitHandProfile(draft.takes)
   try{localStorage.setItem(key,JSON.stringify(profile))}catch{}
   return profile
  }
  if(!saved&&embedded){
   try{if(localStorage.getItem(disabledKey))return null}catch{}
   return JSON.parse(embedded.textContent)
  }
  return saved
 }
 personal=currentProfile();update()
 window.addEventListener('storage',e=>{if(e.key===key||!e.key){personal=load();update()}})
 function display(message,fraction=0){
  if($('feedback').textContent!==message)$('feedback').textContent=message
  $('sampleFill').style.transform='scaleX('+clamp(fraction)+')'
 }
 // A checkpoint contains per-take summaries and relative motion, never frames.
 // The saved confirmation boundary survives reloads and backgrounding.
 let pendingConfirm=false,finished=false,connected=false,failed=false
 let hold=[],gate=null,slideX=null
 function validTakes(takes){
  return Array.isArray(takes)&&takes.length<=total&&takes.every((r,i)=>
   r?.action===lessons[Math.floor(i/repeats)][0]&&range(r.v,poseWeights.length,0,2.5)&&
   range(r.high,2,0,2.5)&&[r.jitter,r.radius,r.speed,r.count].every(x=>Number.isFinite(x)&&x>=0)&&
   (!r.trace||Array.isArray(r.trace)&&r.trace.length<=4096&&r.trace.every((a,j)=>
    range(a,5,-1e6,1e6)&&(!j||a[0]>=r.trace[j-1][0]))))
 }
 function readDraft(){
  try{
   const d=JSON.parse(localStorage.getItem(draftKey))
   if(validTakes(d?.takes))return d
  }catch{}
  return null
 }
 function save(){
  try{
   const raw=JSON.stringify({takes:history,pendingConfirm,finished},(k,v)=>typeof v==='number'?+v.toFixed(5):v)
   localStorage.setItem(draftKey,raw)
   return localStorage.getItem(draftKey)===raw
  }catch{return false}
 }
 function sidebar(){
  $('savedCount').textContent=(failed?'尚未写入 · ':'本机已保存 · ')+history.length+' / '+total
  const current=Math.floor((history.length-(pendingConfirm?1:0))/repeats)
  $('lessonList').replaceChildren(...lessons.map(([,label],i)=>{
   const el=document.createElement('li'),count=document.createElement('span')
   const done=clamp(history.length-i*repeats,0,repeats)
   el.className=i===current?'current':done===repeats?'done':''
   count.textContent=done+' / '+repeats;el.append(label,count)
   return el
  }))
  $('importTakes').hidden=index>=0
  $('exportTakes').hidden=!history.length
  $('forget').hidden=!(history.length||personal)||index>=0
 }
 function meter(rep){
  $('lessonProgress').replaceChildren(...Array.from({length:repeats},(_,i)=>{
   const el=document.createElement('span')
   el.className=i<rep?'done':i===rep?'current':''
   return el
  }))
 }
 function action(text){
  button.textContent=text;button.hidden=!text
 }
 function checkpoint(){
  failed=!save();sidebar()
  if(failed){
   phase='error';action('重试保存')
   $('redo').hidden=$('take').hidden=true
   display('写入失败，已暂停。请先导出记录，勿刷新。')
  }
  return !failed
 }
 function confirmStep(){
  phase='confirm';rows=[];hold=[];anchor=null
  const step=index/repeats-1
  $('round').textContent='动作 '+(step+1)+' / '+n+'　·　5 / 5 次'
  $('cue').textContent=lessons[step][1]+' · 已完成'
  $('how').textContent=index===total?'全部采集完成，点击确认后应用到圣诞树。':'下一项　'+lessons[step+1][1]+'。准备好后点击下方按钮。'
  meter(repeats);$('take').hidden=true;$('redo').hidden=false
  action(index===total?'确认并应用':'确认并继续 →')
  display('5 次记录已保存 · 等待鼠标确认',1)
 }
 function showStep(time){
  rows=[];hold=[];gate=slideX=rest=anchor=null;changedAt=lostAt=0
  const step=Math.floor(index/repeats),rep=index%repeats
  const [name,title,how]=lessons[step]
  $('round').textContent='动作 '+(step+1)+' / '+n+'　·　第 '+(rep+1)+' / '+repeats+' 次'
  $('cue').textContent=title
  $('how').textContent=name.endsWith('Drag')&&rep>=3?how+' 这次可以滑过脸前。':
    name.endsWith('Wave')&&rep>=3?how+' 这次可以侧掌挥。':how
  meter(rep);sidebar()
  $('redo').hidden=rep===0
  $('take').hidden=$('forget').hidden=true
  action('')
  phase='prepare'
  readyAt=time+(rep?500:2100)
  display('准备动作 · 留意下方提示')
 }
 function restart(time){
  phase='capture';readyAt=time;rows=[];lostAt=0
  $('take').hidden=true
  display('正在采样')
 }
 function close(){
  if(panel.hidden)return
  panel.hidden=true;body.classList.remove('studying')
  if(location.hash==='#calibrate')location.hash=''
  $('holdProgress').before($('skeleton'))
  index=-1;history=[];rows=[];hold=[];phase=''
  handView.clear();resetGesture();update()
  if(!handMode&&!playing&&!document.hidden)startHand()
 }
 function menu(){
  if(location.hash!=='#calibrate')location.hash='calibrate'
  resetGesture();motion.clear();release();tell('')
  panel.hidden=false;index=-1;phase='menu'
  body.classList.add('studying')
  $('mirror').append($('skeleton'))
  $('handPlaceholder').hidden=false
  const draft=readDraft()
  history=draft?.takes||[]
  finished=!!draft?.finished&&history.length===total
  pendingConfirm=!finished&&history.length>0&&history.length%repeats===0&&(!!draft?.pendingConfirm||history.length===total)
  failed=false;sidebar()
  $('round').textContent='个人校准　·　11 个动作，每项 5 次'
  $('cue').textContent=finished?'个人校准已完成':history.length?'继续上次采集':'认识你的手势'
  $('how').textContent='按你的习惯做动作。每项采满 5 次后停下，点击确认才会继续。切换页面会暂停，已保存的记录可以接着用。'
  $('lessonProgress').replaceChildren()
  $('take').hidden=$('redo').hidden=true
  action(finished?'重新采集':history.length?'继续采集':'开始采集')
  if(!history.length&&personal&&embedded){
   $('savedCount').textContent='个人版 · 已内置校准参数'
   $('cue').textContent='已应用个人版参数'
   $('how').textContent='可以直接返回圣诞树。此文件内含个人校准参数，分享时请使用通用版。'
  }
  const help=!history.length&&personal&&embedded?'无需重新采集':history.length?'点击继续，可从保存的位置接着采集':'第一项是捏合，请使用平时操作的那只手'
  const ignored=personal?.excluded?.length?'已排除 '+personal.excluded.length+' 次异常握拳，原始记录保留':'可导出本次记录，也可退出使用圣诞树'
  display(finished?ignored:help,history.length/total)
 }
 function run(){
  index=history.length
  if(pendingConfirm)confirmStep()
  else showStep(performance.now())
 }
 function begin(){
  if(finished){
   history=[];finished=pendingConfirm=false
  }
  if(connected){run();return}
  phase='connecting';action('');$('forget').hidden=true
  display('等待摄像头和手势识别就绪…')
  if(!handMode)startHand()
 }
 function ready(){
  connected=true
  if(phase==='connecting'){tell('');run()}
 }
 function disconnect(){
  connected=false
  if(panel.hidden||failed)return
  if(phase==='confirm')return
  menu();display('摄像头已暂停，已保存的进度会保留')
 }
 function finish(){
  const profile=fitHandProfile(history)
  try{
   const data=JSON.stringify(profile,(k,v)=>typeof v==='number'?+v.toFixed(4):v)
   localStorage.setItem(key,data)
   if(localStorage.getItem(key)!==data||!load())throw Error()
  }catch{display('参数保存失败，记录仍在，请导出或重试');return}
  personal=profile;finished=true;pendingConfirm=false
  if(!checkpoint())return
  update();menu()
  $('cue').textContent='已应用个人校准'
  $('how').textContent='已完成 11 项动作，55 次采集。可以导出数据，或回到圣诞树试试。'
  display('记录和个人参数已在本机验证',1)
  phase='done';action('返回圣诞树')
 }
 function advance(){
  if(phase==='menu')return begin()
  if(phase==='done')return close()
  if(phase==='error'){
   if(checkpoint()){if(finished)menu();else run()}
   return
  }
  if(phase!=='confirm')return
  if(index===total)return finish()
  pendingConfirm=false
  if(checkpoint())begin()
 }
 // Estimate the contact band from this user's five pinch takes only.
 // A prompt for releasing cannot start by observing an already open hand.
 function pinchBand(){
  const pinches=history.slice(0,repeats)
  return [0,1].map(i=>{
   const mid=quantile(pinches.map(r=>r.v[i]))
   const noise=quantile(pinches.map(r=>abs(r.v[i]-mid)))
   return mid+clamp(2*noise+.035,.04,.105)
  })
 }
 function waitForPinch(row,name){
  const {v,time}=row
  const band=pinchBand()
  if(v[0]>band[0]||v[1]>band[1]+.20){
   hold=[];display('先捏住，等提示后再动');return
  }
  hold.push(row)
  const fraction=min((time-hold[0].time)/700,hold.length/4)
  display('已捏住 · 保持一下',fraction)
  if(fraction<1)return
  gate=center(hold.map(r=>r.v));hold=[];rows=[];slideX=row.tip
  if(name==='apart'){phase='separate';display('现在松开一点，再保持住')}
  else if(name==='release'){phase='slide';display('保持捏合，向任意一侧滑动')}
  else{restart(time);rows.push(row);display(name==='leftDrag'?'保持捏合，向左滑 ←':'保持捏合，向右滑 →')}
 }
 function sample(points,world,time){
  if(['connecting','menu','confirm','done','error'].includes(phase)||index<0)return
  handView.sample(points,time)
  $('handPlaceholder').hidden=!!points
  if(time<readyAt)return
  const name=lessons[Math.floor(index/repeats)][0]
  const drag=name.endsWith('Drag'),moving=drag||name.endsWith('Wave')
  const releaseStep=name==='apart'||name==='release'
  const needPinch=drag||releaseStep
  const dir=name.startsWith('left')?-1:1
  if(!points||!world){
   if(!lostAt)lostAt=time
   if(time-lostAt>=360){
    rows=[];hold=[];changedAt=0
    if(phase==='reset')showStep(time)
    else phase='prepare'
   }
   display('等待手部回到画面')
   return
  }
  const palm=measurePalm(points,time)
  const v=handFeatures(points,world,palm)
  if(!v.every(Number.isFinite))return
  const tip=1-(points[4].x+points[8].x)/2
  const x=drag?tip:moving?mix(palm.x,palm.wrist,.30):palm.x
  const row={time,v,x,y:palm.y,size:palm.size,tip,root:palm.x}
  if((lostAt&&time-lostAt>=360)||(rows.length&&time-rows.at(-1).time>420)||
     (hold.length&&time-hold.at(-1).time>420)){
   rows=[];hold=[];phase='prepare'
  }
  lostAt=0
  if(phase==='reset'){
   const back=moving?(anchor.end-x)*dir>anchor.travel*.48:poseDistance(v,anchor.v)>anchor.change
   if(!back){changedAt=0;display(anchor.prompt,1);return}
   if(!changedAt)changedAt=time
   if(time-changedAt<200&&!moving)return
   showStep(time)
   if(!moving){
    rest=v;phase='armed';readyAt=time
    display('再做一次「'+$('cue').textContent+'」')
    $('take').hidden=false
   }else if(!needPinch){restart(time);rows.push(row)}
   return
  }
  if(phase==='armed'){
   if(poseDistance(v,rest)<.045){
    changedAt=0;display('再做一次「'+$('cue').textContent+'」');return
   }
   if(!changedAt)changedAt=time
   if(time-changedAt<140)return
   restart(time)
  }
  if(phase==='prepare'){
   if(needPinch){waitForPinch(row,name);return}
   restart(time)
  }
  if(releaseStep){
   const opening=v[0]-gate[0]
   if(phase==='slide'){
    if(opening>.085){phase='prepare';display('请先捏住滑动，再松开');return}
    if(abs(tip-slideX)<.22*palm.size)return
    phase='separate';display('现在停下，松开指尖');return
   }
   if(phase==='separate'){
    if(opening<.05){display('现在松开一点，再保持住');return}
    restart(time)
   }else if(opening<.025){
    rows=[];phase='prepare';display('重新捏住后，按提示松开');return
   }
  }
  if(drag&&v[0]>gate[0]+.16&&v[1]>gate[1]+.15){
   rows=[];phase='prepare';display('重新捏住，等提示后再滑动');return
  }
  rows.push(row)
  let speed=0,travel=0
  const fullTake=rows
  if(moving){
   // Find this stroke, excluding the trip back to the starting side.
   rows=rows.filter(r=>time-r.time<=2400)
   let first=0,last=0
   for(let j=1;j<rows.length;j++){
    if((rows[j].x-rows[first].x)*dir<0)first=j
   }
   rows=rows.slice(first)
   for(let j=1;j<rows.length;j++){
    const d=(rows[j].x-rows[0].x)*dir
    if(d>travel){travel=d;last=j}
   }
   const duration=rows[last].time-rows[0].time
   // Only reject camera noise. There is no required swipe speed,
   // fingertip gap, finger count, or preset travel across the screen.
   if(travel<.10*palm.size||last<1){
    display(dir<0?'向左移动 ←':'向右移动 →');return
   }
   display('正在记录轨迹',min(.93,(time-rows[0].time)/1500))
   if(time-rows[last].time<400&&duration<1800&&(rows[last].x-x)*dir<travel*.3)return
   rows=rows.slice(0,last+1)
   speed=travel*1000/max(1,duration)
  }else{
   // Allow the hand to settle. Each take gets equal weight regardless
   // of camera FPS; a prolonged hold must not fill multiple slots.
   const elapsed=time-rows[0].time
   const progress=min(elapsed/1500,rows.length/8)
   display('采样中 · 保持你的动作',progress)
   if(progress<1)return
   rows=rows.slice(Math.min(Math.floor(rows.length*.32),rows.length-4))
  }
  const mid=center(rows.map(r=>r.v))
  const radius=quantile(rows.map(r=>hypot(r.x-rows[0].x,r.y-rows[0].y)/r.size),.8)
  const jitter=quantile(rows.slice(1).map((r,i)=>abs(r.tip-rows[i].tip-(drag?r.root-rows[i].root:0))/r.size),.8)
  const high=[0,1].map(i=>quantile(rows.map(r=>r.v[i]),.85))
  const kind=drag?'drag':name==='release'?'apart':name
  const samples=moving?rows:fullTake
  const origin=samples[0]
  const trace=samples.map(r=>[Math.round(r.time-origin.time),r.x-origin.x,r.y-origin.y,r.v[0],r.v[1]])
  history.push({action:name,kind,v:mid,count:samples.length,high,speed,radius,jitter,trace})
  index++;pendingConfirm=index%repeats===0
  if(!checkpoint())return
  if(pendingConfirm){confirmStep();return}
  if(releaseStep){
   showStep(time);display('已保存 '+index%repeats+' / 5 · 请重新捏住');return
  }
  const hint=moving?(dir<0?'回到右侧':'回到左侧'):
    kind==='apart'?'请重新捏住':name==='point'?'请收回食指':'请松开、放松手'
  const prompt='已采 '+index%repeats+' / '+repeats+' · '+hint
  const noise=quantile(rows.map(r=>poseDistance(r.v,mid)),.80)
  anchor={v:mid,change:clamp(noise*2.2,.055,.145),end:rows.at(-1).x,travel,prompt}
  phase='reset';rows=[];changedAt=0
  $('lessonProgress').querySelector('.current').className='done'
  $('redo').hidden=$('take').hidden=false
  display(prompt,1)
 }
 $('tune').onclick=menu
 $('quitLesson').onclick=close
 button.onclick=advance
 $('take').onclick=()=>{
  if(phase!=='reset'&&phase!=='armed')return
  showStep(performance.now());readyAt=performance.now()+800
  display('准备采下一次')
 }
 $('redo').onclick=()=>{
  if(index<=0||!pendingConfirm&&index%repeats===0)return
  history.pop();index--;pendingConfirm=false
  if(checkpoint())begin()
 }
 $('importTakes').onclick=()=>$('recordFile').click()
 $('recordFile').onchange=async e=>{
  const file=e.target.files[0]
  e.target.value=''
  if(!file)return
  try{
   if(file.size>3000000)throw Error()
   const {takes}=JSON.parse(await file.text())
   if(panel.hidden||index>=0)return
   if(!validTakes(takes)||takes.length!==total)throw Error()
   if((history.length||personal)&&!confirm('用导入的 55 条记录替换本浏览器的采集和校准？'))return
   history=takes
   finish()
  }catch{display('无法导入，请选择完整的 55 次手势记录 JSON 文件')}
 }
 $('exportTakes').onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify({takes:history,profile:finished?personal:null})],{type:'application/json'}))
  const link=document.createElement('a')
  link.href=url;link.download='星愿圣诞-手势记录.json';link.click()
  setTimeout(()=>URL.revokeObjectURL(url),3000)
 }
 $('forget').onclick=()=>{
  const question=embedded?'清除浏览器记录并停用内置校准？文件中的参数仍会保留。':'清除本浏览器的全部手势采集记录和个人校准参数？'
  if(!confirm(question))return
  try{if(embedded)localStorage.setItem(disabledKey,'1');localStorage.removeItem(draftKey);localStorage.removeItem(key)}catch{display('无法清除本机记录');return}
  personal=null;update();menu();display('已恢复默认手势')
 }
 return {get open(){return !panel.hidden},close,sample,ready,menu,disconnect}
})()
