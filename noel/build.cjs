const fs=require('node:fs')
const read=f=>fs.readFileSync(f,'utf8'),b64=f=>fs.readFileSync(f).toString('base64')
let html=read('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>').replace(/<script src="(.*?)"><\/script>/g,(_,f)=>'<script>\n'+read(f)+'\n</script>')
html=html.replace(/assets\/(\w+)\.(jpg|png|ttf|mp3)/g,(f,n,ext)=>'data:'+({jpg:'image/jpeg',png:'image/png',ttf:'font/ttf',mp3:'audio/mpeg'})[ext]+';base64,'+b64(f))
const files={visionBundle:'vision.mjs',handModel:'hand.task',loaderFast:'vision_wasm_internal.js',wasmFast:'vision_wasm_internal.wasm',loaderPlain:'vision_wasm_nosimd_internal.js',wasmPlain:'vision_wasm_nosimd_internal.wasm'}
const data=Object.entries(files).map(([id,f])=>'<script id="'+id+'" type="application/octet-stream">'+b64('hands/'+f)+'</script>').join('\n')
fs.writeFileSync('../星愿圣诞.html',html.replace('</body>',()=>data+'\n<!--\n'+read('hands/LICENSE')+'\n'+read('assets/OFL.txt')+'\n-->\n</body>'))
