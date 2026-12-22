const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),path=require('path')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-fake-device-for-media-stream']})
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900}})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e);console.error(e)})
  p.setDefaultTimeout(8000)
  await p.addInitScript(()=>Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{throw new DOMException('test','NotAllowedError')}}))
  await p.goto(pathToFileURL(path.resolve('../星愿圣诞.html')).href)
  await p.evaluate(()=>{if(playing)document.querySelector('#skip').click()})
  await p.click('#scatter')
  await p.waitForFunction(()=>spread===1)
  const snap=async(n,delay=300)=>{await p.waitForTimeout(delay);await p.screenshot({path:'/private/tmp/'+n+'.jpg',quality:94})}
  await snap('cloud',1580)
  for(const [name,width,height] of [['wide',1440,900],['phone',390,844],['ipad',768,1024]]){
   await p.setViewportSize({width,height})
   await snap('cloud-'+name)
   const report=await p.evaluate(()=>{
    let crossings=0,wrongLayer=0,maxStep=0,photoRatio=Infinity
    const save=yaw
    let previous
    for(let k=0;k<=360;k++){
     yaw=Math.PI*k/180
     orbit.arrange()
     for(const o of spots){
      const hit=spots[nearest(o.x,o.y,true)]
      if(!hit||hit.layer<o.layer)wrongLayer++
      else if(hit.photo!==o.photo)crossings++
      if(previous){
       const q=previous[o.i]
       maxStep=Math.max(maxStep,Math.hypot(o.x-q.x,o.y-q.y)/Math.max(W,H))
      }
     }
     previous=spots
     const widths=spots.filter(s=>s.photo).map(s=>s.size)
     photoRatio=Math.min(photoRatio,Math.max(...widths)/Math.min(...widths))
    }
    yaw=save;orbit.arrange()
    return {crossings,wrongLayer,maxStep,photoRatio}
   })
   console.log(name,report)
   assert.ok(report.crossings>0)
   assert.equal(report.wrongLayer,0)
   assert.ok(report.maxStep<.02)
   assert.ok(report.photoRatio>1.5)
  }
  await p.setViewportSize({width:1440,height:900})
  await p.waitForTimeout(300)
  await p.mouse.move(36,421);await p.mouse.down();await p.mouse.move(354,380,{steps:12});await p.mouse.up()
  await snap('cloud-drag',900)
  const start=await p.evaluate(()=>spots.map(({x,y})=>[x,y]))
  await snap('cloud-rest',1300)
  assert.ok(await p.evaluate(start=>spots.some((p,i)=>Math.hypot(p.x-start[i][0],p.y-start[i][1])>20),start))
  for(const photo of [true,false]){
   await p.waitForTimeout(180)
   const o=await p.evaluate(isPhoto=>spots.filter(o=>o.photo===isPhoto&&nearest(o.x,o.y,true)===o.i).sort((a,b)=>b.depth-a.depth)[0],photo)
   await p.mouse.move(o.x,o.y);await p.mouse.down();await snap('cloud-'+(photo?'photo':'parcel'),790)
   assert.equal(await p.evaluate(()=>chosen),o.i)
   const x=await p.evaluate(i=>spots[i].x,o.i)
   await p.waitForTimeout(420)
   assert.ok(Math.abs(await p.evaluate(i=>spots[i].x,o.i)-x)<1)
   await p.mouse.up();await p.waitForTimeout(700)
   assert.equal(await p.evaluate(()=>held),-1)
  }
  await p.click('#gather');await snap('cloud-back',1700)
  assert.equal(await p.evaluate(()=>spread),0)
  await require('./gesture-tests.cjs')(p)
  assert.equal(errors.length,0)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
