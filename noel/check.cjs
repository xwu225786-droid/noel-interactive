const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
 const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']})
 try{
 const p=await b.newPage({viewport:{width:1440,height:900}})
 const errors=[];p.on('pageerror',e=>{errors.push(e);console.error(e)});p.on('console',m=>{if(m.type()!=='warning')console.log(m.text().slice(0,200))})
 await p.addInitScript(()=>{
  window.cameraChecks=[]
  const capture=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
  navigator.mediaDevices.getUserMedia=async constraints=>{
   window.cameraChecks.push({playing,clock:music.currentTime,audio:constraints.audio})
   if(location.hash==='#denied')throw new DOMException('Test refusal','NotAllowedError')
   return capture(constraints)
  }
 })
 await p.goto(pathToFileURL(path.resolve(process.argv[2]||'index.html')).href)
 let snap=async(n,d=750)=>{await p.waitForTimeout(d);await p.screenshot({path:'/private/tmp/'+n+'.jpg',quality:92})}
 await p.waitForFunction(()=>introTime>0.25)
 await snap('newcast',0)
 await p.waitForFunction(()=>introTime>=1.555)
 await snap('swing',0)
 await snap('growth',720)
 await p.waitForFunction(()=>!playing)
 await p.waitForFunction(()=>handMode&&detector&&video.readyState>=2,null,{timeout:15000})
 const transfer=await p.evaluate(()=>({requests:window.cameraChecks,removed:!document.querySelector('#start,#quickHand,#prologue'),audio:!music.paused&&music.loop,clock:music.currentTime}))
 console.log('handoff',transfer)
 if(!transfer.removed||!transfer.audio||transfer.requests.length!==1||transfer.requests[0].playing||transfer.requests[0].audio!==false||transfer.requests[0].clock<17||transfer.clock<transfer.requests[0].clock)throw Error('Handoff failed')
 await p.waitForTimeout(4400);await snap('home',50)
 console.log('intro',await p.evaluate(()=>[introTime,playingMusic,spots.length]))
 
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
 console.log('denied, muted and fallback passed')
 if(errors.length)throw errors[0]
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
