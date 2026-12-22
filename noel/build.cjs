const fs=require('node:fs')
const read=f=>fs.readFileSync(f,'utf8'),b64=f=>fs.readFileSync(f).toString('base64')
let html=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>').replace(/<script src="(.*?)"><\/script>/g,(_,f)=>'<script>\n'+read(f)+'\n</script>')
html=html.replace(/assets\/(\w+)\.(jpg|png|ttf|mp3)/g,(f,n,ext)=>'data:'+({jpg:'image/jpeg',png:'image/png',ttf:'font/ttf',mp3:'audio/mpeg'})[ext]+';base64,'+b64(f))
const files={visionBundle:'vision.mjs',handModel:'hand.task',loaderFast:'vision_wasm_internal.js',wasmFast:'vision_wasm_internal.wasm',loaderPlain:'vision_wasm_nosimd_internal.js',wasmPlain:'vision_wasm_nosimd_internal.wasm'}
const data=Object.entries(files).map(([id,f])=>'<script id="'+id+'" type="application/octet-stream">'+b64('hands/'+f)+'</script>').join('\n')
let output='../星愿圣诞.html'
if(process.argv[2]==='--personal'){
 const {takes}=JSON.parse(read(process.argv[3]))
 if(!Array.isArray(takes)||takes.length!==55)throw Error('需要完整的 55 条记录')
 const fit=require('node:vm').runInNewContext(`
 const {min,max,abs}=Math,clamp=(v,a=0,b=1)=>min(b,max(v,a))
 ${read('gestures.js')}
 fitHandProfile`)
 // Only aggregate numbers go into the private build. Never bundle raw traces.
 const summary=JSON.stringify(fit(takes),(k,v)=>typeof v==='number'?+v.toFixed(5):v).replaceAll('<','\\u003c')
 html=html.replace('</head>',()=>'<script id="personalDefaults" type="application/json">'+summary+'</script></head>')
 output='../星愿圣诞-个人版.html'
}
fs.writeFileSync(output,html.replace('</body>',()=>data+'\n<!--\n'+read('hands/LICENSE')+'\n'+read('assets/OFL.txt')+'\n-->\n</body>'))
