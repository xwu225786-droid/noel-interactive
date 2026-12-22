const modal=document.querySelector('dialog'),video=document.querySelector('video')
let messageTimer,playingMusic=false,unlockMusic=false,soundRequest=0,audioCtx,heldBy=''
function tell(message,duration=2700){
 clearTimeout(messageTimer);$('notice').textContent=message;$('notice').classList.toggle('on',!!message)
 messageTimer=setTimeout(()=>$('notice').classList.remove('on'),duration)
}
function mode(){
 body.classList.toggle('camera',handMode&&!playing);body.classList.toggle('movie',playing)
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
const musicLevel=.54
const effects=new Map()
function fadeEffect(key){
 const bus=effects.get(key)
 if(!bus)return
 effects.delete(key)
 const now=bus.context.currentTime
 bus.gain.setTargetAtTime(0,now,.007)
 setTimeout(()=>bus.disconnect(),85)
}
function sound(on){
 const request=++soundRequest
 unlockMusic=false
 audioState(on)
 music.loop=true
 if(!on){
  music.pause()
  for(const key of effects.keys())fadeEffect(key)
  return
 }
 // The track contains the waltz alone. The one-shot spell is never looped.
 if(playing)music.currentTime=introTime
 music.volume=playing?musicLevel*.12:musicLevel
 music.play().then(()=>{
  if(request!==soundRequest||!playing)return
  // Loading the embedded MP3 can take several frames on a cold start.
  // Use the same wall clock as draw(), not the last painted frame.
  const elapsed=clockStart===null?introTime:max(introTime,performance.now()/1000-clockStart)
  if(elapsed>=castEnd-castStart)return
  if(abs(music.currentTime-elapsed)>.09)music.currentTime=elapsed
  playEffect('cast',elapsed)
 }).catch(e=>{
  if(request!==soundRequest)return
  audioState(false)
  unlockMusic=e.name==='NotAllowedError'
 })
}
// Browsers can block the first play until a trusted input. Never undo a manual pause.
function resumeAudio(e){
 if(unlockMusic&&!$('audio').contains(e.target)&&e.isTrusted)sound(true)
 else if(playingMusic&&audioCtx?.state==='suspended'&&e.isTrusted)audioCtx.resume()
}
window.addEventListener('pointerdown',resumeAudio,true)
window.addEventListener('click',resumeAudio,true)
window.addEventListener('keydown',resumeAudio,true)

// Audio-clock scheduling keeps the small accents evenly spaced during
// camera inference. Muting or reversing the tree fades only the relevant bus.
function playEffect(kind,elapsed=0){
 if(!playingMusic||!window.AudioContext)return
 try{
  audioCtx??=new AudioContext()
  const ctx=audioCtx
  if(ctx.state==='suspended')ctx.resume()
  const key=kind==='open'||kind==='close'?'tree':kind
  fadeEffect(key)
  const bus=ctx.createGain()
  bus.connect(ctx.destination);effects.set(key,bus)
  scoreEffect(ctx,bus,kind,elapsed)
 }catch(e){console.warn('音效暂不可用',e)}
}
function scoreEffect(ctx,bus,kind,elapsed=0){
 const now=ctx.currentTime
 // Envelopes can be entered partway through a rise after autoplay unlock.
 function voice(at,duration,from,to,level,attack,pan=0,wind=false){
  if(at+duration<=elapsed||(!wind&&attack<.05&&at<elapsed-.06))return
  const late=max(0,elapsed-at),start=now+max(0,at-elapsed)
  const end=start+duration-late,span=end-start
  if(span<.025)return
  const env=ctx.createGain(),stereo=ctx.createStereoPanner()
  stereo.pan.value=pan
  env.connect(stereo).connect(bus)
  let source,frequency
  if(wind){
   const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*span),ctx.sampleRate)
   const a=buffer.getChannelData(0)
   for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
   source=ctx.createBufferSource();source.buffer=buffer
   const filter=ctx.createBiquadFilter()
   filter.type='bandpass';filter.Q.value=1.15
   source.connect(filter).connect(env);frequency=filter.frequency
  }else{
   source=ctx.createOscillator();source.connect(env)
   frequency=source.frequency
  }
  frequency.setValueAtTime(from*(to/from)**(late/duration),start)
  frequency.exponentialRampToValueAtTime(to,end)
  const peak=start+clamp(attack-late,.006,span-.012)
  env.gain.setValueAtTime(0,start)
  env.gain.linearRampToValueAtTime(level,peak)
  env.gain.exponentialRampToValueAtTime(.00005,end)
  source.start(start);source.stop(end)
 }
 function bell(at,f,level,decay,pan=0){
  voice(at,decay,f*1.002,f,level,.009,pan)
  voice(at+.002,decay*.47,f*2.01,f*2,level*.29,.004,pan)
  voice(at,decay*.23,f*4.13,f*4.1,level*.11,.003,pan)
 }
 if(kind==='cast'){
  const strike=impact-castStart
  // Rising breath, accelerating D sus4 sparkles, a short intake, then G.
  voice(.13,strike-.44,196,784,.055,1.88,-.12)
  voice(.19,strike-.47,294,1175,.029,1.87,.18)
  voice(.07,strike-.32,370,4100,.20,1.98,0,true)
  ;[294,392,440,587,784,880,1175,1568,1760,2349].forEach((f,i)=>{
   const u=i/9
   bell(.19+1.89*(1-(1-u)**1.42),f,.024+.022*u,.83-.45*u,.46*sin(i*1.6))
  })
  voice(strike-.34,.49,4500,220,.44,.29,.15,true)
  voice(strike,.82,184,49,.17,.013)
  voice(strike,.68,1900,490,.21,.009,0,true)
  ;[392,587.33,784,987.77,1174.66,1568].forEach((f,i)=>bell(strike+i*.016,f,.078-i*.007,2.1-i*.08,(i-2)*.14))
  for(let i=0;i<5;i++)bell(strike+.25+i*.108,[1175,1568,1976,2350,3136][i],.027,1.08,.44*cos(i*2))
 }else if(kind==='open'){
  voice(0,.68,155,1080,.27,.105,0,true)
  voice(0,.49,98,196,.088,.028)
  ;[392,587,784,988,1175,1568,2349].forEach((f,i)=>bell(i*.066,f,.073-i*.005,1.56,(i%2?1:-1)*i*.107))
 }else if(kind==='close'){
  voice(0,.86,2600,240,.19,.49,0,true)
  ;[1568,1175,988,784,587,392].forEach((f,i)=>bell(i*.098,f,.049+.005*i,1.1,.45-.09*i))
  bell(.77,196,.092,1.44);bell(.79,784,.039,1.42)
 }else{
  ;[659,988,1318,1976].forEach((f,i)=>bell(i*.064,f,.042,.94))
 }
}
function chime(ascending){
 if(!playing)playEffect(ascending===undefined?'photo':ascending?'open':'close')
}
$('audio').onclick=()=>sound(!playingMusic)
let firstOpening=location.hash!=='#calibrate'
function replayOpening(){
 // Reuse the draw loop and camera session. Drop any active drag, delayed
 // photo press or flip before the next frame draws the opening.
 playing=true;clockStart=null;introTime=0;transition=null
 down=null;guiding=false;canvas.style.cursor=''
 resetGesture();motion.clear();handView.clear();release()
 held=-1;focus=0;preview()
 target=spread=yaw=lift=0;orbit.resetMotion()
 wand=fx=fy=null;trail=[]
 tell('');mode()
 for(const key of effects.keys())fadeEffect(key)
 if(playingMusic)sound(true)
}
function finishMovie(){
 if(!playing)return
 if(introTime<castEnd-castStart)fadeEffect('cast')
 music.volume=musicLevel
 playing=false;transition=null;elfClock=castEnd-27;fx=fy=null
 mode()
 // Replays must also respect a stopped or denied camera.
 if(!firstOpening)return
 firstOpening=false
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
 // The last painted object under the pointer wins, including depth ties.
 const order=orbit.drawOrder
 for(let j=order.length-1;j>=0;j--){
  const {i,x:a,y:b,size:s,r,angle,visible}=order[j]
  if(visible<.29)continue
  const photo=i<cardCount&&spread>.56,dx=x-a,dy=y-b
  const u=abs(dx*cos(r)+dy*sin(r)),v=abs(dy*cos(r)-dx*sin(r))
  const w=s*(photo?.54*abs(cos(angle)):.55),h=s*(photo?.66:.64)
  if(u<=w&&v<=h)return i
  const gap=hypot(max(0,u-w),max(0,v-h))
  if(gap<d&&(!strict||gap<max(4,20-min(w,h)))){best=i;d=gap}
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
 resetGesture();release();guiding=false;hover=-1;flyUntil=0
 if(target!==+on)chime(on)
 orbit.resetMotion();tilt=0
 target=+on;mode()
 tell(on?(handMode?'星尖对准照片捏合查看，捏住空白处转动，挥手恢复自转':'轻扫旋转星光，按住照片或礼盒查看'):'',4300)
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
 e.preventDefault();peek(hover>=0?hover:seq++%photos.length,'pointer')
}
$('pinchBtn').oncontextmenu=e=>e.preventDefault()
canvas.oncontextmenu=e=>e.preventDefault()
canvas.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||grip)return
 if(playing){finishMovie();return}
 let x=e.clientX,y=e.clientY
 canvas.setPointerCapture(e.pointerId);down={x,y,angle:yaw,moved:false,at:e.timeStamp,prev:x};spin=0
 let i=nearest(x,y,true)
 if(i>=0){
  if(!target||guiding)peek(i,'pointer')
  else{
   // Give a swipe starting on a photo a short window to become a drag.
   const press=down
   setTimeout(()=>{if(down===press&&!press.moved)peek(i,'pointer')},115)
   down.item=i
  }
  return
 }
 if(guiding)guide(x,y,5)
}
canvas.onpointermove=e=>{
 if(!e.isPrimary||playing||chosen>=0||grip)return
 let x=e.clientX,y=e.clientY
 if(down&&hypot(x-down.x,y-down.y)>8)down.moved=true
 if(down?.moved&&!guiding){
  let sensitivity=4.6/min(W,H*1.25)
  yaw=down.angle+(x-down.x)*sensitivity
  tilt=clamp((y-down.y)/H,-.22,.22)
  spin=mix(spin,clamp((x-down.prev)*sensitivity*1000/max(12,e.timeStamp-down.at),-3.6,3.6),.62)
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
 else if(down&&!down.moved&&!playing&&down.item===undefined){
  let {x,y}=down
  if(abs(x-X)<S*.45&&y>Y-S*.08&&y<Y+S*1.08&&!guiding)expand(!target)
  else guide(x,y,2)
 }
 down=null
})
window.addEventListener('pointercancel',()=>{down=null;release('pointer')})
window.addEventListener('blur',()=>{down=null;resetGesture();release()})
window.addEventListener('keydown',e=>{
 if(calibration.open){if(e.key==='Escape')calibration.close();return}
 if(modal.open||e.defaultPrevented||e.isComposing)return
 if(e.code==='Space'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){
  if(e.target.isContentEditable||e.target.matches?.('input,textarea,select'))return
  e.preventDefault()
  if(!e.repeat)replayOpening()
  return
 }
 if(e.repeat)return
 if(e.key==='Escape'){
  if(playing)finishMovie()
  else if(handMode)stopHand()
  else expand(false)
 }
 if(playing)return
 if(e.key==='Enter'&&document.activeElement===$('pinchBtn')){e.preventDefault();peek(seq++%photos.length,'key')}
})
window.addEventListener('keyup',()=>release('key'))
function showStrip(){
 const strip=$('strip')
 strip.replaceChildren()
 for(const [title,start,end] of [['漂浮照片',0,cardCount],['礼盒里的照片',cardCount,photos.length]]){
  const label=document.createElement('h3'),row=document.createElement('div')
  label.textContent=title
  for(let i=start;i<end;i++){
   const button=document.createElement('button'),pic=photos[i].cloneNode()
   pic.alt=''
   button.title='替换'+title+' '+(i-start+1)
   button.setAttribute('aria-label',button.title)
   button.append(pic)
   button.onclick=()=>{
    $('singleFile').onchange=e=>loadPhotos(e.target,i)
    $('singleFile').click()
   }
   row.append(button)
  }
  strip.append(label,row)
 }
}
let albumRequest=0
$('album').onclick=()=>{
 albumRequest++
 modal.removeAttribute('aria-busy')
 resetGesture();release();showStrip();modal.showModal()
}
$('choose').onclick=()=>$('files').click()
$('closeBtn').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal){
 let r=modal.getBoundingClientRect()
 if(e.clientX<r.x||e.clientX>r.right||e.clientY<r.y||e.clientY>r.bottom)modal.close()
}}
function replaceAlbum(slots){
 // Repeated slots share an image. Retire it only after its last use.
 for(const pic of new Set(photos)){
  if(!slots.includes(pic)&&pic.src.startsWith('blob:'))URL.revokeObjectURL(pic.src)
 }
 photos=slots;seq=0;showStrip()
}
$('reset').onclick=()=>{
 albumRequest++
 modal.removeAttribute('aria-busy')
 replaceAlbum(fillSlots(sample))
}
$('files').onchange=e=>loadPhotos(e.target)
async function loadPhotos(input,slot){
 const files=[...input.files],list=[]
 input.value=''
 if(!files.length)return
 const request=++albumRequest
 modal.setAttribute('aria-busy','true')
 for(const f of files){
  if(list.length===photos.length)break
  let im=new Image();im.src=URL.createObjectURL(f)
  try{await im.decode();list.push(im)}catch{URL.revokeObjectURL(im.src)}
  if(!modal.open||request!==albumRequest)break
 }
 if(!modal.open||request!==albumRequest){list.forEach(pic=>URL.revokeObjectURL(pic.src));return}
 modal.removeAttribute('aria-busy')
 if(!list.length){modal.close();tell('未能读取照片，请选择 JPG 或 PNG');return}
 if(slot!==undefined){
  replaceAlbum(photos.map((pic,i)=>i===slot?list[0]:pic))
  $('strip').querySelectorAll('button')[slot].focus({preventScroll:true})
  return
 }
 replaceAlbum(fillSlots(list));modal.close();expand(true)
 tell('已放入 '+list.length+' 张照片'+(list.length<photos.length?'，其余位置已重复填满':''))
}
let resumeCamera=false,detector,session=0
// Standalone so the same offline model can run in a classic worker (MediaPipe
// uses importScripts for its WASM loader) or on the page as a fallback.
async function makeHandModel(data){
 const url=(id,type)=>URL.createObjectURL(new Blob([Uint8Array.from(atob(data[id]),v=>v.charCodeAt(0))],{type}))
 const {FilesetResolver,HandLandmarker}=await import(data.root?data.root+'vision.mjs':url('visionBundle','text/javascript'))
 // The resolver adds its own slash before the loader and WASM filenames.
 const files=await FilesetResolver.forVisionTasks(data.root?.replace(/\/$/,'')||'hands')
 const baseOptions={modelAssetPath:data.root?data.root+'hand.task':url('handModel','application/octet-stream')}
 if(!data.root){
  const ext=files.wasmBinaryPath.includes('nosimd')?'Plain':'Fast'
  files.wasmLoaderPath=url('loader'+ext,'text/javascript')
  files.wasmBinaryPath=url('wasm'+ext,'application/wasm')
 }
 return HandLandmarker.createFromOptions(files,{baseOptions,runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.55,minTrackingConfidence:.5})
}
function handWorker(){
 let model
 self.onmessage=async ({data:{assets,image,time}})=>{
  try{
   if(assets){model=await makeHandModel(assets);postMessage({ready:true})}
   else{
    const {landmarks,worldLandmarks}=model.detectForVideo(image,time)
    postMessage({landmarks,worldLandmarks})
   }
  }catch(e){postMessage({error:String(e)})}
  finally{image?.close()}
 }
}
async function backgroundHands(assets){
 if(!window.createImageBitmap||!window.OffscreenCanvas)throw Error('Unsupported canvas')
 const src=new Blob([makeHandModel.toString(),'\n(',handWorker.toString(),')()'],{type:'text/javascript'})
 const url=URL.createObjectURL(src)
 let worker
 try{worker=new Worker(url)}finally{URL.revokeObjectURL(url)}
 function request(message,transfer=[]){
  return new Promise((resolve,reject)=>{
   worker.onmessage=({data})=>data.error?reject(Error(data.error)):resolve(data)
   worker.onerror=e=>{e.preventDefault();reject(Error(e.message))}
   worker.postMessage(message,transfer)
  })
 }
 try{await request({assets})}catch(e){worker.terminate();throw e}
 // A previous tracking session may still be finishing its last frame.
 let tail=Promise.resolve()
 return {
  background:true,
  detectForVideo(source,time){
   const result=tail.then(async()=>{
    const image=await createImageBitmap(source)
    return request({image,time},[image])
   })
   tail=result.catch(()=>{})
   return result
  }
 }
}
let loadingHands
async function loadHands(){
 if(detector)return detector
 if(!loadingHands){
  const keys=['visionBundle','handModel','loaderFast','wasmFast','loaderPlain','wasmPlain']
  const assets=$('visionBundle')?Object.fromEntries(keys.map(id=>[id,$(id).textContent])):{root:new URL('hands/',document.baseURI).href}
  loadingHands=backgroundHands(assets).catch(e=>{
   console.warn('Hand Worker unavailable, using local fallback',e)
   return makeHandModel(assets)
  }).finally(()=>{loadingHands=null})
 }
 detector=await loadingHands
 return detector
}
const motion=palmMotion()
function stopHand(){
 calibration.disconnect();motion.clear();handView.clear()
 resumeCamera=false;session++;handMode=false;resetGesture()
 video.srcObject?.getTracks().forEach(track=>track.stop());video.srcObject=null;mode();tell('')
}
$('stop').onclick=stopHand
async function startHand(){
 if(handMode)return
 const current=++session
 handMode=true;mode();tell('请允许使用摄像头，画面仅在本机识别',20000)
 let loadingModel=false
 try{
  let stream=await navigator.mediaDevices.getUserMedia({video:{width:640,height:480,facingMode:'user'},audio:false})
  if(current!==session){stream.getTracks().forEach(track=>track.stop());return}
  video.srcObject=stream
  stream.getVideoTracks()[0]?.addEventListener('ended',()=>{if(current===session)stopHand()},{once:true})
  await video.play()
  if(current!==session)return
  tell('正在加载本地手势识别…',18000)
  loadingModel=true
  let hand=await loadHands()
  loadingModel=false
  if(current!==session)return
  tell('张掌展开星光。握紧其余三指，分开拇指和食指引导精灵',4400)
  calibration.ready()
  // Consume the freshest camera frame without queuing inference or waiting
  // another polling interval after the worker has finished.
  const onFrame=hand.background&&typeof video.requestVideoFrameCallback==='function'
  let prev=-1,busy=false,fresh=false
  function cameraFrame(){
   if(current!==session)return
   video.requestVideoFrameCallback(cameraFrame)
   motion.frameAt(video,performance.now())
   fresh=true
   if(!busy)track()
  }
  async function track(){
   if(current!==session)return
   busy=true;fresh=false
   const now=performance.now()
   try{
    if(!playing&&!modal.open&&video.readyState>=2&&(onFrame||prev!==video.currentTime)){
     prev=video.currentTime
     if(!onFrame)motion.frameAt(video,now)
     const stamp=motion.snapshot(),hit=captureHit()
     const {landmarks,worldLandmarks}=await hand.detectForVideo(video,now)
     if(current!==session)return
     if(calibration.open){
      calibration.sample(landmarks[0],worldLandmarks?.[0],now)
     }else if(!playing&&!modal.open){
      if(landmarks[0])classify(landmarks[0],now,worldLandmarks?.[0],performance.now()-now<160?hit:null)
      else loseHand(now)
      const tracked=seen===now||!grip?.drag?landmarks[0]:null
      motion.sync(tracked,stamp)
      handView.sample(tracked,now)
     }
    }
    busy=false
    // On browsers without frame callbacks, count inference time toward
    // the polling interval instead of sleeping another 40 ms afterwards.
    if(!onFrame)setTimeout(track,max(1,(hand.background?23:40)-(performance.now()-now)))
    else if(fresh)track()
   }catch{if(current!==session)return;stopHand();tell('识别暂停了，可用底部按钮继续')}
  }
  if(onFrame)video.requestVideoFrameCallback(cameraFrame)
  else track()
 }catch(e){
  if(current!==session)return
  stopHand()
  if(loadingModel){
   console.warn('Hand model failed to load',e)
   tell('手势模型加载失败，请刷新重试，或使用下方按钮',5500)
  }else tell(e?.name==='NotAllowedError'?'没有摄像头权限，可用下方按钮体验':'摄像头暂不可用，可用下方按钮体验',4500)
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
music.volume=musicLevel
if(!firstOpening){
 playing=false;elfClock=castEnd-27;mode();calibration.menu()
}else{
 mode();sound(true)
}
// Start drawing only once the sound and gesture controllers exist.
requestAnimationFrame(draw)
