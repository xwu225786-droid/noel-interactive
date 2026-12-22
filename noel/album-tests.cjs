// Exercise the real file picker, thumbnails and opening animation with sample files.
const assert=require('node:assert/strict')
module.exports=async p=>{
 const slash=p.locator('#audio .muteSlash')
 assert(await slash.isVisible())
 await p.click('#audio')
 await p.waitForFunction(()=>playingMusic&&!music.paused)
 assert(!await slash.isVisible())
 await p.click('#audio')
 assert(await slash.isVisible())
 const files=['assets/0.jpg','assets/1.jpg','assets/2.jpg']
 await p.click('#album')
 assert.equal(await p.locator('#strip button').count(),14)
 await p.setInputFiles('#files',files)
 await p.waitForFunction(()=>!modal.open&&spread===1)
 assert(await p.evaluate(()=>photos.every((pic,i)=>pic===photos[i%3])&&new Set(photos).size===3))
 await p.click('#album')
 const before=await p.evaluate(()=>photos.map(pic=>pic.src))
 const chooser=p.waitForEvent('filechooser')
 await p.locator('#strip button').nth(13).click()
 await (await chooser).setFiles(files[0])
 await p.waitForFunction(src=>photos[13].src!==src,before[13])
 const after=await p.evaluate(()=>photos.map(pic=>pic.src))
 assert.deepEqual(after.slice(0,13),before.slice(0,13))
 assert(await p.evaluate(async()=>{await Promise.all([...$('strip').querySelectorAll('img')].map(i=>i.decode()));return true}))
 await p.setInputFiles('#files',Array.from({length:14},(_,i)=>files[i%3]))
 await p.waitForFunction(()=>!modal.open)
 assert(await p.evaluate(()=>{
  if(new Set(photos).size!==14)return false
  for(const {i} of spots){
   peek(i,'pointer');focus=1;preview()
   if($('flip').querySelector('img').src!==photos[i].src)return false
   release();focus=0;held=-1;preview()
  }
  return true
 }))
 await p.click('#album')
 await p.click('#reset')
 assert(await p.evaluate(()=>photos.every((pic,i)=>pic===sample[i%sample.length])))
 await p.click('#closeBtn')
 console.log('mute icon, independent slots, cycling, 14 reveals and reset passed')
}
