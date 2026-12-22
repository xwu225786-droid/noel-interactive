// Between landmark results, track small image patches on the same palm.
// These frames never decide what gesture is active or which object is hit.
function palmMotion(){
 const w=192,h=144
 const buffer=document.createElement('canvas')
 buffer.width=w;buffer.height=h
 const g=buffer.getContext('2d',{willReadFrequently:true})
 const pixels=[new Uint8Array(w*h),new Uint8Array(w*h)]
 let owner=null,anchors=[],frame=0,last=0,lastMove=0,dx=0,dy=0,failed=false
 function clear(){
  if(!owner)return
  owner.flow=null;owner=null;anchors=[];last=lastMove=dx=dy=0
  pixels.forEach(p=>p.fill(0));g.clearRect(0,0,w,h)
 }
 function patch(a,b,x,y,r){
  x=Math.round(x);y=Math.round(y)
  if(x<5||x>=w-5||y<5||y>=h-5)return null
  const centre=x+y*w
  let contrast=0
  for(let j=-4;j<=4;j+=2)for(let i=-4;i<=4;i+=2){
   const p=centre+j*w+i
   contrast+=abs(a[p]-a[p-1])+abs(a[p]-a[p-w])
  }
  if(contrast<130)return null
  let best=Infinity,bx=0,by=0
  function check(u,v,step){
   if(x+u<4||x+u>=w-4||y+v<4||y+v>=h-4)return
   const off=u+v*w
   let error=0
   for(let j=-4;j<=4;j+=step)for(let i=-4;i<=4;i+=step){
    const p=centre+j*w+i
    error+=abs(a[p]-b[p+off])
   }
   const cost=error/(step===1?81:25)+.095*(abs(u)+abs(v))
   if(cost<best){best=cost;bx=u;by=v}
  }
  for(let v=-r;v<=r;v+=2)for(let u=-r;u<=r;u+=2)check(u,v,2)
  const cx=bx,cy=by
  best=Infinity
  for(let v=cy-1;v<=cy+1;v++)for(let u=cx-1;u<=cx+1;u++)check(u,v,1)
  return best<21?[bx,by]:null
 }
 function median(values){return values.sort((a,b)=>a-b)[Math.floor(values.length/2)]}
 function frameAt(source,now){
  if(!grip?.drag||modal.open||playing){clear();return}
  if(failed||!g||!anchors.length||owner!==grip||now-seen>330)return
  const elapsed=now-last
  if(elapsed<22)return
  try{
   g.drawImage(source,0,0,w,h)
   const rgba=g.getImageData(0,0,w,h).data
   const old=pixels[frame],image=pixels[frame^=1]
   for(let i=0;i<image.length;i++){
    const k=i*4
    image[i]=(rgba[k]+2*rgba[k+1]+rgba[k+2])>>2
   }
   const compare=last&&elapsed<=100
   last=now
   if(!compare)return
   const radius=elapsed<48?8:12
   const offsets=anchors.map(([x,y])=>patch(old,image,x,y,radius)).filter(Boolean)
   if(offsets.length<3)return
   const u=median(offsets.map(p=>p[0])),v=median(offsets.map(p=>p[1]))
   const good=offsets.filter(p=>abs(u-p[0])<=2&&abs(v-p[1])<=2)
   if(good.length<max(3,offsets.length*.55))return
   const mx=good.reduce((s,p)=>s+p[0],0)/good.length
   const my=good.reduce((s,p)=>s+p[1],0)/good.length
   if(abs(mx)<.45&&abs(my)<.45)return
   for(const p of anchors){p[0]+=mx;p[1]+=my}
   dx-=mx/w;dy+=my/h
   const flow=grip.flow
   lastMove=flow.time=now;flow.active=true
   flow.x=flow.baseX+clamp(dx-flow.originX,-.14,.14)
   flow.y=flow.baseY+clamp(dy-flow.originY,-.14,.14)
  }catch{clear();failed=true}
 }
 function sync(points,stamp){
  if(owner!==grip||!grip?.drag)clear()
  if(!grip?.drag||!points||failed||!g)return
  const continuing=owner===grip&&stamp.owner===grip
  owner=grip
  const originX=continuing?stamp.dx:dx,originY=continuing?stamp.dy:dy
  const baseX=grip.dx||0,baseY=grip.dy||0
  const shiftX=clamp(dx-originX,-.12,.12),shiftY=clamp(dy-originY,-.12,.12)
  // Switch back at a measured sample, with its interpolation anchored
  // to the displayed position, if the image no longer has usable texture.
  grip.flow={active:continuing&&lastMove>0&&last-lastMove<110,time:max(lastMove,grip.sampleTime),originX,originY,baseX,baseY,x:baseX+shiftX,y:baseY+shiftY}
  anchors=[0,1,2,5,6,9,10,13,17].map(i=>[(points[i].x-shiftX)*w,(points[i].y+shiftY)*h])
 }
 return {frameAt,sync,clear,snapshot:()=>({owner,dx,dy})}
}
