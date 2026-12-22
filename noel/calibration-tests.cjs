const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--use-fake-device-for-media-stream']})
 try{
 const p=await b.newPage({viewport:{width:1152,height:720}})
 p.on('pageerror',e=>console.error(e))
 await p.addInitScript(()=>Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async()=>{throw new DOMException('test','NotAllowedError')}}))
 await p.goto(require('url').pathToFileURL(require('path').resolve('../星愿圣诞.html')).href+'#calibrate')
 await p.evaluate(()=>{if(playing||!calibration.open)throw Error('missing studio');handMode=true;mode();calibration.ready()})
 await p.click('#resumePlay')
 console.log(await p.evaluate(()=>{
  function pose(k,shift=0){
   const pts=Array.from({length:21},()=>({x:.5,y:.81,z:0}))
   for(let j=0;j<4;j++){
    const i=5+j*4,x=.592-j*.061
    const up=k===0||k>=8||k===1&&!j
    pts[i]={x,y:.58,z:-.025}
    pts[i+1]={x,y:up?.48:.55,z:-.093}
    pts[i+2]={x,y:up?.40:.61,z:-.115}
    pts[i+3]={x,y:up?.33:.665,z:-.078}
   }
   pts[4]={x:k===7?.55:.75,y:.59,z:-.127}
   if([2,4,5].includes(k))pts[4]={...pts[8],x:.58}
   if([3,6].includes(k))pts[4]={...pts[8],x:.66}
   const world=pts.map(p=>({x:p.x*4/3,y:p.y,z:p.z*4/3}))
   for(const p of pts)p.x=(k===8?.5+(p.x-.5)*.26:p.x)+shift
   return [pts,world]
  }
  let time=performance.now()+3500
  const fail=()=>{throw new Error([$('round').textContent,$('cue').textContent,$('feedback').textContent].join(' / '))}
  const take=(k,frames,shift=0)=>{for(let i=0;i<frames;i++)calibration.sample(...pose(k,shift),time+=90)}
  // The ordinary recognizer calls this a fist. It must still be recorded
  // as the first pinch, exactly once, until the user lets go.
  take(7,45)
  if(!$('feedback').textContent.includes('已采 1 / 5'))fail()
  $('redo').click()
  calibration.sample(null,null,time+=1200)
  if(!$('round').textContent.includes('第 1 / 5'))fail()
  const draft=()=>JSON.parse(localStorage.getItem('noel.local-takes.v2'))
  const steps=[2,3,4,5,6,0,1,7,8,9,10]
  for(const [j,k] of steps.entries()){
   const sign=k===4||k===9?1:k===5||k===10?-1:0
   for(let r=0;r<5;r++){
    if(r===0)time+=2400
    if(r>0&&![3,6].includes(k))take(sign?k:k===0?2:0,6)
    if(!$('round').textContent.includes('第 '+(r+1)+' / 5'))fail()
    if([3,6].includes(k)){
     take(k,30)
     if(draft().takes.length!==j*5+r)throw Error('open start accepted')
     take(2,4);take(k,25)
     if(draft().takes.length!==j*5+r)throw Error('premature pinch accepted')
     take(2,14)
     if(k===6)take(2,3,-.12)
     take(k,24,k===6?-.12:0)
    }else if(sign){
     take(k,17)
     for(let i=0;i<6;i++)take(k,1,sign*i*.028)
     take(k,7,sign*.14)
    }else take(k,25)
    if(draft().takes.length!==j*5+r+1)fail()
   }
   take(0,35);take(2,35)
   if(!draft().pendingConfirm||draft().takes.length!==5*(j+1)||$('resumePlay').hidden)fail()
   if(j===0){
    calibration.close();calibration.menu();$('resumePlay').click()
    if(!$('cue').textContent.includes('已完成'))fail()
   }
   $('resumePlay').click()
  }
  if(!personal||!draft().finished||personal.repeats!==5)fail()
  const names=[0,1,2,3,7,8].map(k=>learnedPose(...pose(k)))
  if(names.join()!= 'palm,point,pinch,apart,fist,edge')throw Error(names.join())
  const prior=personal.poses.pinch
  personal.poses.pinch=handFeatures(...pose(1),measurePalm(pose(1)[0],0))
  personal.poses.point=prior
  if(learnedPose(...pose(1))!=='pinch')throw Error('standard pose overrode personal sample')
  return [names,$('savedCount').textContent,$('tune').textContent]
 }))
 await p.reload();await p.waitForFunction(()=>!!personal)
 if(!await p.evaluate(()=>calibration.open&&$('savedCount').textContent.includes('55 / 55')))throw Error('missing records after reload')
 p.once('dialog',d=>d.accept())
 await p.click('#forget')
 if(!await p.evaluate(()=>!personal&&!localStorage.length))throw Error('clear failed')
 } finally{await b.close()}
})()
