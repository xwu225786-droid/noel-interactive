const {chromium}=require('playwright')
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs')
;(async()=>{
 const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-fake-device-for-media-stream','--autoplay-policy=no-user-gesture-required','--mute-audio']})
 try{
  const p=await b.newPage({viewport:{width:720,height:680}})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.message);console.error(e)})
  p.on('console',m=>{if(m.type()==='warning')console.log(m.text().slice(0,120))})
  await p.addInitScript(()=>{
   // Evaluate the animation at exact instants. No physical camera or microphone.
   window.requestAnimationFrame=()=>1
   Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{throw new DOMException('test','NotAllowedError')}})
  })
  await p.goto(require('node:url').pathToFileURL(path.resolve(process.argv[2]||'../星愿圣诞.html')).href)
  await p.waitForFunction(()=>!music.paused&&effects.has('cast'),null,{polling:80,timeout:10000})
  console.log('cast',await p.evaluate(()=>[music.duration,music.loop,music.volume,audioCtx.state]))
  const frames=await p.evaluate(()=>{
   const sheet=surface(4*304,2*380),pen=sheet.getContext('2d')
   const w=canvas.width,h=canvas.height
   for(const [i,time] of [0,.31,1.02,1.7,2.08,2.407,2.5,3.45].entries()){
    draw(1000+time*1000)
    pen.drawImage(canvas,w/2-.4*h,0,.8*h,h,i%4*304,Math.floor(i/4)*380,304,380)
   }
   return sheet.toDataURL('image/jpeg',.94)
  })
  fs.writeFileSync('/private/tmp/winter-charge-check.jpg',Buffer.from(frames.split(',')[1],'base64'))
  console.log('rendered poses')
  const levels=await p.evaluate(async()=>{
   const result={}
   const hz=32000
   for(const kind of ['cast','open','close','photo']){
    const ctx=new OfflineAudioContext(2,hz*(kind==='cast'?5:2.5),hz)
    scoreEffect(ctx,ctx.destination,kind)
    const audio=await ctx.startRendering(),data=audio.getChannelData(0)
    const peaks=[]
    for(let off=0;off<data.length;off+=hz/4){
     peaks.push(+Math.max(...data.slice(off,off+hz/4).map(v=>Math.abs(v))).toFixed(4))
    }
    result[kind]=peaks
   }
   return result
  })
  console.log('quarter-second peaks',levels)
  for(const a of Object.values(levels))assert(Math.max(...a)>.02&&Math.max(...a)<.9)
  assert(levels.cast[10]>levels.cast[8]&&levels.cast[7]>levels.cast[0])
  const states=await p.evaluate(()=>{
   const calls=[]
   const render=scoreEffect
   scoreEffect=(ctx,bus,kind,offset)=>{calls.push(kind);render(ctx,bus,kind,offset)}
   finishMovie()
   if(effects.has('cast'))throw Error('skip left spell playing')
   expand(true);expand(true);expand(false);expand(false)
   sound(false)
   if(!music.paused||effects.size)throw Error('mute left sound playing')
   expand(true);sound(true)
   return calls
  })
  assert.deepEqual(states,['open','close'])
  await p.waitForFunction(()=>!music.paused&&music.readyState>=2,null,{polling:80})
  await p.evaluate(()=>{music.currentTime=music.duration-.35})
  await p.waitForFunction(()=>music.currentTime>.05&&music.currentTime<3&&!music.paused,null,{polling:50,timeout:6000})
  assert(await p.evaluate(()=>music.loop&&music.duration>47&&music.duration<49&&!effects.has('cast')))
  assert.deepEqual(errors,[])
  console.log('intro, skip, toggle, loop boundary, mute passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
