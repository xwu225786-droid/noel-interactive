const modal=document.querySelector('dialog'),video=document.querySelector('video')
let messageTimer,playingMusic=false,unlockMusic=false,soundRequest=0,audioCtx,heldBy=''
function tell(message,duration=2700){
 clearTimeout(messageTimer);$('notice').textContent=message;$('notice').classList.toggle('on',!!message)
 messageTimer=setTimeout(()=>$('notice').classList.remove('on'),duration)
}
function mode(){
 body.classList.toggle('camera',handMode);body.classList.toggle('movie',playing)
 body.classList.toggle('busy',!!(target||guiding||playing))
 body.classList.toggle('viewing',chosen>=0)
 for(let [id,v] of [['scatter',target],['lead',guiding],['pinchBtn',chosen>=0]])$(id).classList.toggle('active',!!v)
}
function audioState(on){
 playingMusic=on
 $('audio').setAttribute('aria-pressed',String(on))
 $('audio').title=on?'关闭音乐':'播放音乐'
 $('audio').setAttribute('aria-label',$('audio').title)
}
function sound(on){
 const request=++soundRequest
 unlockMusic=false
 audioState(on)
 music.loop=true
 if(!on){music.pause();return}
 if(playing)music.currentTime=castStart+introTime
 music.play().catch(e=>{
  if(request!==soundRequest)return
  audioState(false)
  unlockMusic=e.name==='NotAllowedError'
 })
}
// Browsers can block the first play until a trusted input. Never undo a manual pause.
function resumeAudio(e){
 if(unlockMusic&&!$('audio').contains(e.target)&&e.isTrusted)sound(true)
}
window.addEventListener('pointerdown',resumeAudio,true)
window.addEventListener('click',resumeAudio,true)
window.addEventListener('keydown',resumeAudio,true)
function chime(ascending=true){
 if(!playingMusic||playing)return
 try{
  audioCtx??=new AudioContext()
  if(audioCtx.state==='suspended')audioCtx.resume()
  ;(ascending?[659,988,1318,1976]:[1318,988,659]).forEach((f,i)=>{
   let o=audioCtx.createOscillator(),a=audioCtx.createGain(),s=audioCtx.currentTime+i*.064
   o.frequency.value=f;o.connect(a).connect(audioCtx.destination)
   a.gain.setValueAtTime(.0001,s);a.gain.exponentialRampToValueAtTime(.042,s+.018);a.gain.exponentialRampToValueAtTime(.0001,s+.94)
   o.start(s);o.stop(s+1)
  })
 }catch{}
}
$('audio').onclick=()=>sound(!playingMusic)
function finishMovie(){
 if(!playing)return
 playing=false;transition=null;elfClock=castEnd-27;fx=fy=null
 mode()
 if(document.hidden)resumeCamera=true
 else startHand()
}
$('skip').onclick=finishMovie
$('size').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{tell('此浏览器暂不支持全屏')}
}
function nearest(x,y,strict=false){
 let best=-1,d=Infinity
 // Cards sit above the painted parcels. Prefer the closest visible face.
 for(let i=spots.length-1;i>=0;i--){
  let {x:a,y:b,size:s,r,angle,visible}=spots[i]
  if(visible<.29)continue
  const photo=i<7&&spread>.56,dx=x-a,dy=y-b
  let u=abs(dx*cos(r)+dy*sin(r)),v=abs(dy*cos(r)-dx*sin(r))
  let w=max(21,s*(photo?.54*abs(cos(angle)):.55)),h=max(22,s*(photo?.66:.64))
  if(u<=w&&v<=h){
   if(photo)return i
   if(d>0){best=i;d=0}
  }else if(!strict&&hypot(dx,dy)<d){best=i;d=hypot(dx,dy)}
 }
 return best
}
function guide(x,y,duration=1.4){
 px=x;py=y;flyUntil=t+duration
 hover=nearest(x,y,true)
}
function peek(i,source){
 if(playing||chosen>=0||i<0)return
 spin=0
 if(held!==i)focus=0
 chosen=held=i;heldBy=source;mode();tell('');chime()
}
function release(source){
 if(chosen<0||source&&heldBy!==source)return
 chosen=-1;heldBy='';mode()
}
function expand(on){
 if(playing)finishMovie()
 release();guiding=false;hover=-1;flyUntil=0
 if(target!==+on)chime(on)
 spin=tilt=0
 target=+on;mode()
 tell(on?'按住礼盒或照片查看，松开归位':'')
}
$('scatter').onclick=()=>expand(true)
$('gather').onclick=()=>{expand(false);$('gather').animate([{background:'#ffda8955'},{background:'transparent'}],400)}
$('back').onclick=()=>expand(false)
$('lead').onclick=()=>{
 guiding=!guiding;mode()
 if(guiding){guide(W*.5,H*.45);tell('移动鼠标或轻划屏幕，引导精灵飞向礼盒')}
 else flyUntil=0
}
let seq=0,down=null
$('pinchBtn').onpointerdown=e=>{
 e.preventDefault();peek(hover>=0?hover:[0,1,2,3,4,5,6][seq++%7],'pointer')
}
$('pinchBtn').oncontextmenu=e=>e.preventDefault()
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 if(playing){finishMovie();return}
 let x=e.clientX,y=e.clientY
 canvas.setPointerCapture(e.pointerId);down={x,y,angle:yaw,moved:false,at:e.timeStamp,prev:x};spin=0
 let i=nearest(x,y,true)
 if(i>=0){peek(i,'pointer');return}
 if(guiding)guide(x,y,5)
}
canvas.onpointermove=e=>{
 if(!e.isPrimary||playing||chosen>=0)return
 let x=e.clientX,y=e.clientY
 if(down&&hypot(x-down.x,y-down.y)>8)down.moved=true
 if(down?.moved&&!guiding){
  let sensitivity=4.6/min(W,H*1.25)
  yaw=down.angle+(x-down.x)*sensitivity
  tilt=clamp((y-down.y)/H,-.22,.22)
  spin=clamp((x-down.prev)*sensitivity*1000/max(12,e.timeStamp-down.at),-2.6,2.6)
  down.prev=x;down.at=e.timeStamp;hover=-1;flyUntil=0
  canvas.style.cursor='grabbing';return
 }
 if(guiding||target||(!down&&e.pointerType==='mouse'&&x>W*.4))guide(x,y,2.4)
 else hover=nearest(x,y,true)
 canvas.style.cursor=hover>=0||abs(x-X)<S*.45&&y>Y-S*.08&&y<Y+S*1.08?'pointer':'grab'
}
window.addEventListener('pointerup',e=>{
 if(!e.isPrimary)return
 if(chosen>=0)release('pointer')
 else if(down?.moved&&e.timeStamp-down.at>95)spin=0
 else if(down&&!down.moved&&!playing){
  let {x,y}=down
  if(abs(x-X)<S*.45&&y>Y-S*.08&&y<Y+S*1.08&&!guiding)expand(!target)
  else guide(x,y,2)
 }
 down=null
})
window.addEventListener('pointercancel',()=>{down=null;release('pointer')})
window.addEventListener('blur',()=>{down=null;release()})
window.addEventListener('keydown',e=>{
 if(e.repeat||modal.open)return
 if(e.key==='Escape'){
  if(playing)finishMovie()
  else if(handMode)stopHand()
  else expand(false)
 }
 if(playing)return
 if((e.code==='Space'||e.key==='Enter')&&document.activeElement===$('pinchBtn')){e.preventDefault();peek(seq++%7,'key')}
 else if(e.code==='Space'&&e.target===body){e.preventDefault();expand(!target)}
})
window.addEventListener('keyup',()=>release('key'))
function showStrip(){
 $('strip').replaceChildren(...photos.map((pic,i)=>{let el=pic.cloneNode();el.alt='照片 '+(i+1);return el}))
}
$('album').onclick=()=>{release();showStrip();modal.showModal()}
$('choose').onclick=()=>$('files').click()
$('closeBtn').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal){
 let r=modal.getBoundingClientRect()
 if(e.clientX<r.x||e.clientX>r.right||e.clientY<r.y||e.clientY>r.bottom)modal.close()
}}
function replaceAlbum(list){
 if(photos!==sample)photos.forEach(p=>URL.revokeObjectURL(p.src))
 photos=list;showStrip()
}
$('reset').onclick=()=>replaceAlbum(sample)
$('files').onchange=async e=>{
 let list=[]
 for(let f of [...e.target.files].slice(0,7)){
  let im=new Image();im.src=URL.createObjectURL(f)
  try{await im.decode();list.push(im)}catch{URL.revokeObjectURL(im.src)}
 }
 e.target.value=''
 if(list.length){replaceAlbum(list);modal.close();expand(true);tell('已放入 '+list.length+' 张照片，按住即可查看')}
 else{modal.close();tell('未能读取照片，请选择 JPG 或 PNG')}
}
let resumeCamera=false,detector,session=0,activeGesture='',candidate='',since=0,lastPinch=0,seen=0,aim=null
async function loadHands(){
 if(detector)return detector
 const embedded=$('visionBundle')
 const url=(id,type)=>URL.createObjectURL(new Blob([Uint8Array.from(atob($(id).textContent),v=>v.charCodeAt(0))],{type}))
 const {FilesetResolver,HandLandmarker}=await import(embedded?url('visionBundle','text/javascript'):'./hands/vision.mjs')
 let files=await FilesetResolver.forVisionTasks('hands'),baseOptions={modelAssetPath:'hands/hand.task'}
 if(embedded){
  const ext=files.wasmBinaryPath.includes('nosimd')?'Plain':'Fast'
  files.wasmLoaderPath=url('loader'+ext,'text/javascript')
  files.wasmBinaryPath=url('wasm'+ext,'application/wasm')
  baseOptions={modelAssetBuffer:Uint8Array.from(atob($('handModel').textContent),v=>v.charCodeAt(0))}
 }
 detector=await HandLandmarker.createFromOptions(files,{baseOptions,runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.55,minTrackingConfidence:.5})
 return detector
}
function classify(points,now){
 const p=points.map(({x,y})=>[x*(video.videoWidth||640)/(video.videoHeight||480),y])
 const dist=(a,b)=>hypot(p[a][0]-p[b][0],p[a][1]-p[b][1])
 const width=max(.02,dist(5,17)),open=[8,12,16,20].map(i=>dist(i,0)>1.18*dist(i-2,0)&&dist(i,i-3)>.59*width)
 let name='idle'
 if(!open.some(Boolean)&&dist(8,0)<dist(5,0)*1.23&&dist(8,5)<width*.73)name='fist'
 else if(dist(4,8)<width*(activeGesture==='pinch'?.52:.31))name='pinch'
 else if(open.every(Boolean))name='palm'
 else if(open[0]&&!open[1]&&!open[2])name='point'
 const u=clamp((.91-points[8].x)/.82)*W,v=clamp((points[8].y-.09)/.78)*H
 if(name!=='point'&&name!=='pinch'&&activeGesture!=='pinch')hover=-1
 if(name==='point'){
  aim=aim?[mix(aim[0],u,.47),mix(aim[1],v,.47)]:[u,v]
  guide(...aim,.76);hover=nearest(px,py)
 }
 if(candidate!==name){candidate=name;since=now}
 if(activeGesture===name||now-since<(name==='pinch'?70:name==='palm'||name==='fist'?245:115))return
 if(activeGesture==='pinch'){release('hand');lastPinch=now;hover=-1;aim=null;flyUntil=0;activeGesture='idle';candidate='idle';return}
 activeGesture=name
 if(name==='pinch'){peek(aim&&t<flyUntil?nearest(...aim):nearest(u,v),'hand')}
 if(name==='palm'&&now-lastPinch>480&&!target)expand(true)
 if(name==='fist'&&now-lastPinch>480)expand(false)
}
function stopHand(){
 resumeCamera=false;session++;handMode=false;release('hand');activeGesture=candidate='';aim=null;hover=-1;flyUntil=0
 video.srcObject?.getTracks().forEach(track=>track.stop());video.srcObject=null;mode();tell('')
}
$('stop').onclick=stopHand
async function startHand(){
 if(handMode)return
 const current=++session
 handMode=true;mode();tell('请允许使用摄像头，画面仅在本机识别',20000)
 try{
  let stream=await navigator.mediaDevices.getUserMedia({video:{width:640,height:480,facingMode:'user'},audio:false})
  if(current!==session){stream.getTracks().forEach(track=>track.stop());return}
  video.srcObject=stream
  stream.getVideoTracks()[0]?.addEventListener('ended',()=>{if(current===session)stopHand()},{once:true})
  await video.play()
  if(current!==session)return
  tell('正在加载本地手势识别…',18000)
  let hand=await loadHands()
  if(current!==session)return
  tell('张开手掌展开星光，伸出食指引导精灵',4400)
  let prev=-1
  function track(){
   if(current!==session)return
   try{
    if(!playing&&!modal.open&&video.readyState>=2&&prev!==video.currentTime){
     prev=video.currentTime;let now=performance.now(),points=hand.detectForVideo(video,now).landmarks[0]
     if(points){classify(points,now);seen=now}
     else if(now-seen>450){release('hand');activeGesture=candidate='';aim=null;hover=-1}
    }
    setTimeout(track,52)
   }catch{stopHand();tell('识别暂停了，可用底部按钮继续')}
  }
  track()
 }catch(e){
  if(current!==session)return
  stopHand();tell(e.name==='NotAllowedError'?'没有摄像头权限，可用下方按钮体验':'摄像头暂不可用，可用下方按钮体验',4500)
 }
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&handMode){
  const wasLive=!!video.srcObject
  stopHand()
  resumeCamera=wasLive
 }else if(!document.hidden&&resumeCamera){
  resumeCamera=false
  startHand()
 }
})
window.addEventListener('pagehide',stopHand)
mode()
music.volume=.76
sound(true)
