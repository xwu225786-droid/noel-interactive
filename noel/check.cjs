const {chromium}=require('playwright'),path=require('path'),{pathToFileURL}=require('url');
(async()=>{
 const b=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:[]})
 try{
 const p=await b.newPage({viewport:{width:1440,height:900}})
 const errors=[];p.on('pageerror',e=>{errors.push(e);console.error(e)});p.on('console',m=>{if(m.type()!=='warning')console.log(m.text().slice(0,200))})
 await p.goto(pathToFileURL(path.resolve(process.argv[2]||'index.html')).href)
 let snap=async(n,d=750)=>{await p.waitForTimeout(d);await p.screenshot({path:'/private/tmp/'+n+'.jpg',quality:92})}
 await p.waitForFunction(()=>introTime>0.25)
 await snap('newcast',0)
 await p.waitForFunction(()=>introTime>=1.555)
 await snap('swing',0)
 await snap('growth',720)
 await p.waitForFunction(()=>!playing)
 await snap('home')
 console.log('intro',await p.evaluate(()=>[introTime,playingMusic,spots.length]))
 
 await p.setViewportSize({width:390,height:844});await snap('mobile')
 if(process.argv[3])await require('./actions.cjs')(p,snap)
 if(errors.length)throw errors[0]
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
