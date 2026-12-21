const {chromium}=require('playwright'),fs=require('node:fs');
(async()=>{
 let b=await chromium.launch({headless:true,executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'})
 try{
 let p=await b.newPage({viewport:{width:1140,height:900}})
 let src=['head.js',process.argv[2]||'film.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n').replace('return frame\n}',`frame.study=(ctx,time)=>{c=ctx;t=time;let a=pose(t);c.save();c.lineCap=c.lineJoin='round';c.translate(-a.g[0],-a.g[1]);character(a);c.restore()};return frame\n}`)
 await p.setContent('<body style="margin:0;background:#0b1932"><canvas width="1140" height="900"></canvas></body>')
 await p.addScriptTag({content:src})
 await p.evaluate(()=>{
 const film=christmasFilm((width,height)=>Object.assign(document.createElement('canvas'),{width,height})),c=document.querySelector('canvas').getContext('2d')
 ;[16.65,17.76,18.12,18.18,18.25,18.76,18.94,19.25,28].forEach((T,i)=>{
 c.save();c.translate(i%3*380,Math.floor(i/3)*300);c.beginPath();c.rect(0,0,379,299);c.clip();c.translate(228,150);c.scale(2.16,2.16);film.study(c,T);c.restore()
 c.fillStyle='#fff';c.font='15px sans-serif';c.fillText(T,i%3*380+12,Math.floor(i/3)*300+23)
 })
 })
 await p.screenshot({path:'/private/tmp/hands-check.jpg',quality:94})
 }finally{await b.close()}
})()
