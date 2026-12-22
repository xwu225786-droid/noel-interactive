// Loaded only by diagnose.cjs. Observe the existing app without replacing its
// recognizer, worker, gesture decisions, renderer or main animation loop.
;(()=>{
 document.title='星愿圣诞 · 手势诊断'
 if(playing)finishMovie()
 const panel=document.createElement('aside')
 panel.id='handLab'
 panel.innerHTML=`
 <style>
 #handLab{position:fixed;z-index:9;left:3vw;top:15vh;width:min(290px,90vw);padding:18px;box-sizing:border-box;border:1px solid #ffda9144;background:#050f22f2;color:#fff1d5;font:14px/1.6 "PingFang SC",sans-serif;border-radius:18px;box-shadow:0 12px 45px #02061166}
 #handLab b{font-size:16px;letter-spacing:1px}#handLab small{color:#b1bfd7;display:block;margin:9px 0;font-size:12px}
 #handLab button{padding:9px 16px;color:#12203a;background:#f9d995;font-weight:600;display:inline-flex;margin-top:6px}
 #handLab button:disabled{opacity:.6}#handLab [hidden],#handScope,#skip,#album,main{display:none!important}
 #handLab canvas{position:static;display:block;width:100%;height:auto;background:#0c1930;border-radius:9px;margin:8px 0}
 #handLab.live{width:min(224px,46vw);padding:12px;top:12vh;font-size:12px}
 #handLab output{display:block;white-space:pre-line;font-variant-numeric:tabular-nums}
 #handLab .secondary{margin-left:6px;background:#ffffff14;color:#f9d995}
 @media(max-height:600px){#handLab{top:4vh}#handLab canvas{max-height:90px;object-fit:contain}}
 </style>
 <b>手势诊断</b>
 <div id="instructions"><p>张掌展开后，先捏住空白处左右拖动，再分别用张掌、侧掌向两边挥手。遇到卡顿或漏挥时可按空格标记。</p><small>最多 35 秒，可随时结束。手部关节坐标、识别结果和动画轨迹只在本机内存中临时保留，供本次排查。不会录下摄像头画面或声音。</small></div>
 <canvas hidden width="400" height="232"></canvas><output></output>
 <button id="sampleStart">开始采集</button><button hidden id="sampleStop">停止采集</button>
 <button hidden class="secondary" id="sampleMark">标记问题</button>
 <button hidden class="secondary" id="sampleSave">保存数据</button>`
 body.append(panel)
 const out=panel.querySelector('output'),status=panel.querySelector('b'),map=panel.querySelector('canvas'),g=map.getContext('2d')
 if(window.waveCheck){
  status.textContent='挥手诊断'
  panel.querySelector('p').textContent='先张掌展开，跟着提示左右挥动。每次挥完稍停一下，漏挥时可按空格标记。'
 }
 if(window.followCheck){
  status.textContent='双指跟随诊断 · 35 秒'
  panel.querySelector('p').textContent='树会自动展开。握紧后三指，拇指和食指分开，在画面中间、两侧和脸前移动。最后再捏合拖动。出现卡顿可按空格标记。'
 }
 const start=$('sampleStart'),end=$('sampleStop'),mark=$('sampleMark'),save=$('sampleSave')
 let id,begin=0,rows=[],queued=[],running=false,starting=false,timer,flushTimer,fail=false
 let latest,frameTime,paintTime=0,link=Promise.resolve(),markers=0
 const rawNames={pinch:'捏合',point:'食指',palm:'张掌',fist:'握拳',edge:'竖掌',idle:'过渡',lost:'未识别到手'}
 const round=x=>Math.round(x*1000)/1000
 const coords=p=>p?.map(round)
 const joints=list=>list?.map(p=>[p.x,p.y,p.z].map(v=>Math.round(v*10000)/10000))
 function record(row){rows.push(row);queued.push(row)}
 function send(final=false){
  if(!queued.length&&!final)return
  const payload=JSON.stringify({id,rows:queued,end:final})
  queued=[]
  link=link.then(async()=>{
   const r=await fetch('sample',{method:'POST',headers:{'Content-Type':'application/json'},body:payload})
   if(!r.ok)throw Error()
  }).catch(()=>{fail=true;save.hidden=false;out.textContent='本机连接中断，可保存数据。'})
 }
 const action=()=>window.followCheck&&aim?'跟随':grip?.drag?'旋转':chosen>=0?'看照片':pending?'等待确认':target?'已展开':'已聚合'
 function observe(points,time,world){
  if(!running)return
  const raw=points?handPose(points,world):'lost'
  const features=points&&window.followCheck?handFeatures(points,world,measurePalm(points,time)):null
  const hit=wand?orbit.pick(...wand):-1
  const shape=points?handGeometry(world||points,world?1:video.videoWidth/video.videoHeight):null
  latest={kind:'hand',ms:round(performance.now()-begin),capture:round(time-begin),inferenceMs:round(performance.now()-time),raw,side:window.sampleSide?.categoryName,sideScore:window.sampleSide?.score,
    hit,features:coords(features),following:!!aim,gap:shape?round(shape.gap):null,atTip:shape?.atTip,points:joints(points),world:joints(world)}
 }
 function finishSample(){
  if(!running||!latest)return
  Object.assign(latest,{following:!!aim,candidate,activeGesture,fistLocked,chosen,action:action(),target,dragTarget:grip?.target,waveCount:wave.length,dragging:!!grip?.drag,uncertain:!!grip?.uncertain,tip:coords(wand),direction:lastFlick?.direction,speed:lastFlick?.speed,flick:lastFlick?round(lastFlick.time-begin):null})
  record(latest)
 }
 const recognize=classify,missing=loseHand,stop=stopHand
 classify=(points,time,world,hit)=>{observe(points,time,world);recognize(points,time,world,hit);finishSample()}
 loseHand=time=>{observe(null,time);missing(time);finishSample()}
 stopHand=()=>{if(running||starting)finish();else stop()}
 function drawMap(){
  g.clearRect(0,0,400,232)
  const hand=latest?.points
  if(!hand)return
  const xy=i=>[(1-hand[i][0])*400,hand[i][1]*232]
  g.lineWidth=3;g.strokeStyle='#7cbbda'
  for(const ids of [[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[17,0]]){
   g.beginPath();g.moveTo(...xy(ids[0]));for(const i of ids.slice(1))g.lineTo(...xy(i));g.stroke()
  }
  for(let i=0;i<21;i++){g.fillStyle=i===4||i===8?'#ffcc61':'#d9f6ff';g.beginPath();g.arc(...xy(i),i===4||i===8?7:4,0,2*Math.PI);g.fill()}
 }
 function frame(now){
  if(!running)return
  const ms=round(performance.now()-begin)
  record({kind:'frame',ms,interval:frameTime?round(now-frameTime):null,angle:round(window.viewAngle||0),yaw:round(yaw),spread:round(spread),
    tip:coords(wand),aim:coords(aim),dragging:!!grip?.drag,progress:grip?.progress,duration:grip?.interval,
    end:coords(grip?.end),elf:coords([fx,fy]),relocating:!!arrival,detail:round(loadRelief),hover,held,focus:round(focus),target,spots:spots.map(o=>[round(o.x),round(o.y),round(o.depth),round(o.size)])})
  frameTime=now
  if(ms-paintTime>=100){
   paintTime=ms;drawMap()
   status.textContent='采集中 · '+Math.max(0,Math.ceil(35-ms/1000))+' 秒'
   if(window.waveCheck){
    const cue=ms<3000?'张掌展开':ms<15500?'张开手掌，左右挥动':ms<28000?'手掌侧立，左右挥动':'自然快挥、反向挥动'
    status.textContent=cue+' · '+Math.max(0,Math.ceil(35-ms/1000))+' 秒'
   }
   if(window.followCheck){
    const cue=ms<4000?'握紧后三指，分开拇指食指':ms<12500?'保持两指分开，居中左右移':ms<21500?'移到左右边缘再回来':ms<28500?'保持分开，移过脸前':'空白处捏合拖动，再松开'
    status.textContent=cue+' · '+Math.max(0,Math.ceil(35-ms/1000))+' 秒'
   }
   out.textContent=(rawNames[latest?.raw]||'正在识别')+'　→　'+action()+'\n'+(latest?'识别 '+Math.round(latest.inferenceMs)+' ms　':'')+'标记 '+markers+' 次'
  }
  requestAnimationFrame(frame)
 }
 function finish(){
  const wasRunning=running
  running=starting=false
  clearInterval(flushTimer);clearTimeout(timer);stop()
  panel.classList.remove('live')
  map.hidden=end.hidden=mark.hidden=true
  start.hidden=false;start.disabled=false;start.textContent='重新采集'
  if(!wasRunning){status.textContent='采集未开始';out.textContent='请检查摄像头权限。';return}
  send(true)
  status.textContent='已停止 · 摄像头已关闭'
  const hands=rows.filter(e=>e.kind==='hand'),valid=hands.filter(e=>e.points)
  const frames=rows.filter(e=>e.kind==='frame')
  out.textContent='手部识别 '+valid.length+' / '+hands.length+' 次\n动画 '+frames.length+' 帧　标记 '+markers+' 次'+(valid.length?'':'\n未检测到手，请在光线充足处重试。')
  start.disabled=true
  link.finally(()=>{start.disabled=false;if(fail)out.textContent+='\n本机连接中断，可保存数据。'})
  save.hidden=false
 }
 mark.onclick=()=>{markers++;record({kind:'mark',ms:round(performance.now()-begin)})}
 window.addEventListener('keydown',event=>{
  if(running&&event.code==='Space'&&!event.repeat){
   event.preventDefault();event.stopImmediatePropagation();mark.click()
  }
 },true)
 end.onclick=finish
 save.onclick=()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify({id,events:rows})],{type:'application/json'}))
  a.download='手势诊断-'+id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 start.onclick=async()=>{
  if(running||starting)return
  starting=true;start.hidden=save.hidden=true;end.hidden=false
  $('instructions').hidden=true;status.textContent='请允许摄像头访问';out.textContent='模型就绪后开始计时'
  resumeCamera=false;expand(!!window.followCheck)
  await startHand()
  if(!starting)return
  if(!handMode||!detector){finish();return}
  if(window.followCheck)tell('')
  id=String(Date.now());begin=performance.now();rows=[];queued=[];latest=null
  frameTime=paintTime=markers=0;fail=starting=false;running=true
  panel.classList.add('live');map.hidden=mark.hidden=false
  record({kind:'start',ms:0,w:W,h:H,cameraW:video.videoWidth,cameraH:video.videoHeight,worker:!!detector.background})
  send();flushTimer=setInterval(()=>send(),350);timer=setTimeout(finish,35000)
  requestAnimationFrame(frame)
 }
 addEventListener('pagehide',()=>{if(running||starting)finish()})
})()
