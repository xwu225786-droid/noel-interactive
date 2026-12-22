const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
 const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']})
 try{
 const p=await b.newPage({viewport:{width:1440,height:900}})
 const errors=[];p.on('pageerror',e=>{errors.push(e);console.error(e)});p.on('console',m=>{if(m.type()!=='warning')console.log(m.text().slice(0,200))})
 await p.addInitScript(()=>{
  window.cameraChecks=[]
  // A local synthetic stream exercises the real hand worker without
  // waiting for the operating system's camera or microphone permissions.
  const capture=()=>{
   const src=document.createElement('canvas')
   src.width=640;src.height=480
   const g=src.getContext('2d'),stream=src.captureStream(15)
   const timer=setInterval(()=>{
    if(!stream.active){clearInterval(timer);return}
    g.fillStyle='#11213c';g.fillRect(0,0,640,480)
   },66)
   return stream
  }
  navigator.mediaDevices.getUserMedia=async constraints=>{
   window.cameraChecks.push({playing,clock:music.currentTime,audio:constraints.audio,time:performance.now()})
   if(location.hash==='#denied')throw new DOMException('Test refusal','NotAllowedError')
   return capture(constraints)
  }
 })
 await p.goto(pathToFileURL(path.resolve(process.argv[2]||'index.html')).href)
 let snap=async(n,d=750)=>{await p.waitForTimeout(d);await p.screenshot({path:'/private/tmp/'+n+'.jpg',quality:92})}
 await p.waitForFunction(()=>introTime>0.25)
 await snap('newcast',0)
 await p.waitForFunction(()=>introTime>=impact-castStart-.06)
 await snap('swing',0)
 await snap('growth',720)
 await p.waitForFunction(()=>!playing)
 await p.waitForFunction(()=>handMode&&detector&&video.readyState>=2,null,{timeout:45000})
 const transfer=await p.evaluate(()=>({requests:window.cameraChecks,removed:!document.querySelector('#start,#quickHand,#prologue'),audio:!music.paused&&music.loop,clock:music.currentTime,duration:music.duration,time:performance.now()}))
 console.log('handoff',transfer)
 const first=transfer.requests[0]
 if(!transfer.removed||!transfer.audio||transfer.requests.length!==1||first.playing||first.audio!==false||first.clock<3)throw Error('Handoff failed')
 // The song can complete a loop while a cold hand model initializes.
 const elapsed=(transfer.time-first.time)/1000
 const cycles=Math.round((elapsed+first.clock-transfer.clock)/transfer.duration)
 if(Math.abs(transfer.clock+cycles*transfer.duration-first.clock-elapsed)>1)throw Error('Audio restarted at handoff')
 await p.waitForTimeout(4400);await snap('home',50)
 console.log('intro',await p.evaluate(()=>[introTime,playingMusic,spots.length]))
 await p.evaluate(()=>{
  window.originalCamera=video.srcObject
  window.originalAlbum=photos
  expand(true);spread=1;peek(1,'pointer');focus=1
 })
 await p.waitForFunction(()=>$('flip').style.display!=='none'&&$('flip').style.display!=='')
 await p.keyboard.down('Space')
 await p.waitForFunction(()=>playing&&clockStart!==null&&introTime>.25)
 const started=await p.evaluate(()=>clockStart)
 await p.keyboard.down('Space')
 await p.keyboard.up('Space')
 if(!await p.evaluate(start=>clockStart===start&&playing&&!spread&&!target&&held<0&&chosen<0&&
  $('flip').style.display==='none'&&effects.has('cast')&&!music.paused&&music.currentTime<2,started))
  throw Error('Space replay or auto-repeat failed')
 await p.keyboard.press('Space')
 await p.waitForFunction(start=>playing&&clockStart>start,started)
 await p.waitForFunction(()=>!playing)
 if(!await p.evaluate(()=>video.srcObject===originalCamera&&handMode&&cameraChecks.length===1&&
  photos===originalAlbum&&!music.paused&&music.loop&&music.currentTime>3))
  throw Error('Replay lost camera, album or audio')
 console.log('Space replay, repeat suppression and handoff passed')
 
 await p.setViewportSize({width:390,height:844});await snap('mobile')
 if(process.argv[3])await require('./actions.cjs')(p,snap)
 await p.click('#stop')
 if(!await p.evaluate(()=>!handMode&&!video.srcObject))throw Error('Stop failed')
 await p.goto(pathToFileURL(path.resolve(process.argv[2]||'index.html')).href+'#denied')
 await p.reload()
 await p.click('#audio')
 await p.click('#skip')
 await p.waitForFunction(()=>!handMode&&!playing&&window.cameraChecks.length===1)
 if(!await p.evaluate(()=>music.paused&&spots.length>0))throw Error('Mute or fallback failed')
 await p.click('#scatter')
 await p.waitForFunction(()=>spread===1)
 await p.keyboard.press('Space')
 await p.waitForFunction(()=>playing&&!target&&spread===0)
 await p.click('#skip')
 if(!await p.evaluate(()=>!playing&&!handMode&&music.paused&&cameraChecks.length===1))
  throw Error('Replay ignored mute or camera refusal')
 console.log('denied, muted and fallback passed')
 await require('./album-tests.cjs')(p)
 if(errors.length)throw errors[0]
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
