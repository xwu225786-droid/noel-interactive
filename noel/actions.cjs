module.exports=async(p,snap)=>{
 p.setDefaultTimeout(6500)
 const show=async()=>console.log(await p.evaluate(()=>({target,spread,chosen,focus,handMode,playing,dt,lights:lights.length})))
 await p.click('#scatter');await snap('mobileOpen',1900);await show()
 await p.setViewportSize({width:1366,height:768});await snap('wideOpen')

 await p.mouse.move(500,370);await p.mouse.down();await p.mouse.move(640,390,{steps:8});await p.mouse.up()
 await p.waitForTimeout(850)
 console.log("drag",await p.evaluate(()=>yaw))
 await p.evaluate(()=>{yaw=spin=0})
 await p.waitForTimeout(200)
 let spot=await p.evaluate(()=>spots[1]);await p.mouse.move(spot.x,spot.y);await p.mouse.down();await snap('turning',236);await snap('pic',600);await show()
 await p.mouse.up();await p.waitForTimeout(800);await show()
 await p.click('#gather');await p.waitForTimeout(1600)
 spot=await p.evaluate(()=>spots[8]);await p.mouse.move(spot.x,spot.y);await p.mouse.down();await snap('opengift',290);await snap('giftpic',500);await p.mouse.up()
 await p.waitForTimeout(760)
 await p.click('#album');await p.setInputFiles('#files',['assets/village.png','assets/2.jpg']);await p.waitForTimeout(1550)
 console.log('photos',await p.evaluate(()=>photos.length))
 spot=await p.evaluate(()=>spots[0]);await p.mouse.move(spot.x,spot.y);await p.mouse.down();await snap('landscape',900);await p.mouse.up()
 await p.waitForTimeout(760);await p.click('#gather');await p.waitForTimeout(1400)
  await p.evaluate(async()=>{const h=await loadHands();console.log('model',h.detectForVideo(document.querySelector('canvas'),performance.now()).landmarks.length)})

 await p.evaluate(()=>{
  let points=Array.from({length:21},()=>({x:.5,y:.8}))
  const pose=(n,time)=>{
   points[4]={x:.26,y:.53}
   for(let i of [8,12,16,20]){
    let x=.39+(i-8)*.02
    points[i-3]={x,y:.6};points[i-2]={x,y:.47};points[i]={x,y:n==='fist'||n==='point'&&i>8?.68:.24}
   }
   if(n==='pinch')points[4]={x:.38,y:.255}
   classify(points,time);classify(points,time+280)
  }
  function check(ok,message){if(!ok)throw Error(message)}
  pose('palm',1000);check(target===1,'open')
  pose('point',1400);check(flyUntil>t,'follow')
  pose('pinch',1800);check(chosen!==-1,'open photo')
  pose('palm',2200);check(chosen===-1,'close photo')
  pose('fist',3000);check(target===0,'gather')
  console.log('synthetic gestures passed')
 })

 await p.click('#prologue');await p.waitForTimeout(450);await p.click('#skip');await show()
 await p.setViewportSize({width:1024,height:768});await snap('tablet')
}