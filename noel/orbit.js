// Stars, photo prints and wrapped parcels share one view of a 3-D volume.
// Coordinates are relative to the centre of the tree, positive Z toward the eye.
const orbit = (() => {
 const faces=new WeakMap(),hoverEase=[]
 const homes=[
  [-.78,-.24,.26],[.27,-.53,-.27],[.61,.04,.42],[.39,.51,-.45],
  [-.62,.48,-.26],[-.12,.39,.78],[-.14,-.01,-.62],
  [.55,-.33,.59],[-.36,-.55,-.24],[.28,.25,.29],[-.57,.06,.33],
  [.81,.33,-.25],[-.72,-.04,-.53],[.05,-.24,.48]
 ]
 let phase=0,clock=0,floatTime=0,amount=0,frame=[],base,rx,ry,cy,ca,sa,cp,sp
 const cruise=Math.PI/20
 let drift=cruise,kick=0,elapsed=0,initial=0
 function resetMotion(speed=cruise){
  drift=speed;initial=kick=spin=0;tilt=lift
 }
 function boost(){
  return mix(initial,kick,ease(elapsed/.15))*exp(-max(0,elapsed-.15)*2)
 }
 function swipe(speed){
  const direction=Math.sign(speed)
  initial=direction*max(0,direction*boost())
  kick=direction*min(4.4,abs(speed)+max(0,initial*direction))
  elapsed=spin=0;drift=direction*cruise
 }
 // Both sensors feed a single velocity controller. A grip owns its
 // state, so release stops the motion without any residual momentum.
 function advanceDrag(dt){
  const flow=grip.flow?.active
  if(!flow&&grip.dx===undefined)return
  const {x,y,time}=flow?grip.flow:{x:grip.dx,y:grip.dy,time:grip.sampleTime}
  const m=grip.motion??={x:0,y:0,time:grip.started??grip.sampleTime,
    vx:0,vy:0,sx:0,sy:0,fx:0,fy:0,age:0}
  if(time>m.time){
   const gap=(time-m.time)*.001
   const dx=x-m.x,dy=y-m.y
   const distance=hypot(dx,dy)
   const speed=hypot(m.vx,m.vy)
   // A reversed sample smaller than the normal landmark noise isn't a
   // turn. Test against the predicted position as displacement accumulates.
   const ex=x-(m.fx+m.vx*gap),ey=y-(m.fy+m.vy*gap)
   const error=hypot(ex,ey)
   const along=dx*m.vx+dy*m.vy
   const turn=distance>.0035&&along<=.30*distance*speed||
     along<0&&error>.006
   const start=!m.lag||m.brake||gap>.21||turn||
     (distance>.025&&distance>2.5*speed*gap)
   const span=clamp(gap,.04,.105)
   // Predict through the gap between camera samples, correcting small
   // errors gradually. Real acceleration or a deliberate turn wins at once.
   const gain=start?1:mix(1-exp(-gap/.095),1,ease((error-.003)/.012))
   const nextX=x-(1-gain)*ex,nextY=y-(1-gain)*ey
   const rateGain=start?1:1-exp(-gap/.090)
   m.vx=mix(m.vx,(nextX-m.fx)/max(.022,gap),rateGain)
   m.vy=mix(m.vy,(nextY-m.fy)/max(.022,gap),rateGain)
   m.fx=nextX;m.fy=nextY
   const rx=nextX-(yaw-grip.angle)/pinchTurn,ry=nextY-(grip.tip?(py-grip.tip[1])/H:0)
   const reserve=clamp((span-.04)*1.2,0,.04)
   m.lag=start?span:mix(m.lag,min(.116,span+reserve),1-exp(-gap/.45))
   m.still=distance<.0008?(m.still||0)+gap:0
   const stop=m.still>=.07||speed>.09&&distance<.0035&&(distance<.0001||error>.006&&along<.24*speed*speed*gap)
   const duration=start?span:.13
   m.tx=(rx+(duration-m.lag)*m.vx)/duration
   m.ty=(ry+(duration-m.lag)*m.vy)/duration
   if(start&&!stop){m.sx=m.tx;m.sy=m.ty}
   m.brake=stop?clamp(hypot(rx,ry)/max(.001,speed),.03,.08):0
   // Cruise through late samples briefly, then ease to a bounded stop.
   const rate=max(.001,hypot(m.tx,m.ty))
   const coast=clamp(.055*rate,.012,.036)
   m.limit=start?span:min(.171,(hypot(rx,ry)+coast)/rate)
   m.age=0;m.x=x;m.y=y;m.time=time
  }
  if(!m.lag)return
  const k=1-exp(-dt/.034)
  m.sx=mix(m.sx,m.tx,k);m.sy=mix(m.sy,m.ty,k)
  const tail=min(.012,m.limit*.35),limit=m.limit-tail
  const travel=t=>t<limit?t:limit+tail*(1-exp(-(t-limit)/tail))
  const delta=travel(m.age+dt)-travel(m.age)
  m.age+=dt
  const x0=(yaw-grip.angle)/pinchTurn,y0=grip.tip?(py-grip.tip[1])/H:0
  const settle=m.brake?1-exp(-dt/m.brake):0
  const u=m.brake?mix(x0,m.x,settle):x0+m.sx*delta
  const v=m.brake?mix(y0,m.y,settle):y0+m.sy*delta
  yaw=grip.angle+u*pinchTurn
  if(grip.tip){px=grip.tip[0]+u*W;py=grip.tip[1]+v*H}
 }
 function advance(dt){
  if(grip?.drag)advanceDrag(dt)
  if(held>=0||down||pending||!spread)return
  floatTime+=dt
  if(abs(spin)>.32)drift=cruise*Math.sign(spin)
  if(!drift)return
  clock+=dt
  elapsed+=dt
  phase+=dt*(drift+boost())*ease((spread-.39)/.61)
 }
 function view(){
  amount=ease((spread-.135)/.865)
  if(!spread){phase=clock=floatTime=0;drift=cruise}
  base=min(W*(mobile?.137:.108),H*.097)
  rx=min(W*(mobile?.435:.447),H*.82)
  ry=H*(mobile?.415:.432)
  cy=H*(mobile?.486:.47)
  const rotation=phase+yaw, pitch=.105+lift*1.34+.041*sin(clock*.27)
  ca=cos(rotation);sa=sin(rotation);cp=cos(pitch);sp=sin(pitch)
 }
 function projectPoint(x,y,z){
  const xx=x*ca+z*sa,zz=z*ca-x*sa
  const depth=zz*cp-y*sp,q=1/(1-.342*depth)
  return [X+xx*rx*q,cy+(y*cp+zz*sp)*ry*q,depth,q]
 }
 function arrange(){
  view()
  spots=giftLayout.map(([u,v,w,id],i)=>{
   const photo=i<cardCount,[gx,gy,gz]=orbitGift(u,v,i)
   const [x0,y0,z0]=homes[i],wave=i*2.39996,bob=sin(clock*(.58+.12*cos(i))+wave)
   // The drift of each point is independent of the rotation of the whole field.
   const dx=x0+.062*cos(clock*.39+wave)+.023*sin(.84*clock+i)
   const dy=y0+.086*bob+.043*cos(.35*clock+3*i)
   const dz=z0+.095*sin(clock*.52+2.8*i)
   const [ox,oy,z,zoom]=projectPoint(dx,dy,dz)
   const a=Math.atan2(dx,dz)+phase+yaw
   const f=ease((spread-.12-.07*(.5+.5*cos(i*23)))/.80)
   const launch=sin(PI*f),k=f+.21*launch*f
   const rawX=mix(X+gx*S/1000,ox,k)+launch*base*.42*sin(wave)
   const near=clamp((z+1)*.5)
   const floatY=base*(.07+.05*near)*sin(floatTime*(1.12+.25*cos(i))+wave)
   const rawY=mix(Y+gy*S/1000+(i<8?2*sin(t*1.6+i):0),oy+floatY,k)-launch*base*(.42+.47*cos(i*19))
   const depthScale=zoom*(.60+.54*near)
   const size0=w*S/1000*(.88+.14*gz)
   const size1=base*depthScale*(photo?1:.83)*(1+.12*cos(i*4.1))
   const hot=hover===i&&held<0
   if(held<0)hoverEase[i]=mix(hoverEase[i]||0,+hot,1-exp(-dt*10))
   // Limit only the screen edges. Crossings never change either trajectory.
   const width=mix(size0,size1,f),margin=width*.67+6
   const x=mix(rawX,clamp(rawX,margin,W-margin),amount)
   const y=mix(rawY,clamp(rawY,min(88,H*.112)+margin,H-min(112,H*.128)-margin),amount)
   const size=width*(1+.093*(hoverEase[i]||0))
   const r=mix(i<8?.19*sin(i*3.4+1)+.06*sin(t*1.8+i):0,.215*bob+.139*sin(1.3*i)-.12*sin(a)+.52*launch*(i%2?1:-1),f)
   const turn=ease((spread-.18-.024*(i%5))/.69)
   const angle=(i%2?1:-1)*PI*(1-turn)+turn*(-.39*sin(a)+.26*cos(clock*.74+i))
   const pitch=turn*(-.05+.18*sin(clock*.56+i)+.115*z+lift)
   const visible=mix(.16+.84*ease((gz+.32)/.6),1,f)
   return {i,id,x,y,size,r,angle,pitch,visible,hot,turn,photo,depth:z,layer:mix(gz,z,f),a,op:held===i?focus:0}
  })
  frame=spread?spots.slice().sort((a,b)=>a.layer-b.layer||a.i-b.i):spots
 }
 // Uniform volume samples with a second, denser core. Use a private seed so
 // adding glints never changes the shape of the unexpanded tree.
 let seed=271828
 function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const colors=['#9dccff','#eef8ff','#fff0c8','#ffad75']
 const grains=Array.from({length:5400},(_,i)=>{
  const y=rnd()*2-1,bearing=2*Math.PI*rnd(),radius=Math.cbrt(rnd())*(i%3?1.08:.79)
  const radial=radius*Math.sqrt(1-y*y)
  const rate=.18+rnd()*.42,p=rnd()*2*Math.PI,hue=rnd()
  return {x:radial*Math.cos(bearing),y:y*radius,z:radial*Math.sin(bearing),rate,p,hue,
    color:colors[hue<.30?0:hue<.73?1:hue<.91?2:3],weight:rnd()**3,kind:i%97}
 })
 const layers=[[],[],[],[],[]]
 function cloud(){
  for(const l of layers)l.length=0
  const count=mobile?3300:grains.length
  for(let i=0;i<count;i++){
   const g=grains[i]
   if(g.kind>=2&&g.kind%11&&g.weight<.19*loadRelief**3)continue
   const angle=g.p+clock*g.rate
   const x=g.x+.049*cos(angle),y=g.y+.067*sin(angle*1.27),z0=g.z+.06*sin(angle)
   const zz=z0*ca-x*sa,z=zz*cp-y*sp,q=1/(1-.342*z)
   const f=spread===1?1:ease((spread-.105-.12*g.hue)/(.62+.15*g.weight))
   if(!f)continue
   const u=f===1?1:f+.31*sin(f*PI)*f
   g.sx=X+mix(S*.25*g.x,(x*ca+z0*sa)*rx*q,u)
   g.sy=mix(Y+S*(.49+.42*g.y),cy+(y*cp+zz*sp+.019*sin(floatTime*(.52+g.rate)+g.p))*ry*q,u)
   g.light=f*clamp(.68+.29*cos((g.p+t*g.rate)*4.8)+.105*z)
   g.r=(mobile?.73:1)*(.62+2.05*g.weight)*q*(1+z*.34)
   g.depth=z
   layers[z<-.42?0:z<0?1:z<.39?2:z<.74?3:4].push(g)
  }
 }
 function dust(band){
  c.save();c.globalCompositeOperation='lighter'
  for(const g of layers[band]){
   const {sx:x,sy:y,r,hue:h,light:k,kind}=g
   if(kind<2)continue
   const cold=h<.67
   c.globalAlpha=k
   if(kind%11===0||r>2.7){
    glow(c,cold?blue:amber,x,y,4.5*r,k*.81)
    if(kind%4===0)glow(c,cold?ice:sun,x,y,r*4.6,.98)
   }
   if(kind===3&&g.depth>.57){glow(c,mist,x,y,7*r,.54);continue}
   dot(c,x,y,r,g.color)
  }
  c.globalCompositeOperation='source-over'
  for(const g of layers[band]){
   if(g.kind>=2)continue
   const size=(mobile?5.5:7.2)*(1+.78*g.depth)*(.66+.75*g.weight)
   c.globalAlpha=amount*(.72+.26*g.depth)
   glow(c,g.hue>.6?blue:amber,g.sx,g.sy,3*size,.42)
   c.save();c.translate(g.sx,g.sy);c.rotate(.5*sin(clock+g.p));c.scale(size/18,size/18)
   paintBauble(g.hue>.53);c.restore()
  }
  c.restore()
 }
 function texture(pic,back){
  const key=back?faces:pic
  if(faces.has(key))return faces.get(key)
  if(!back&&!pic.naturalWidth)return null
  const img=surface(384,480),g=img.getContext('2d')
  g.fillStyle=back?'#102849':'#fff4da';g.fillRect(0,0,384,480)
  g.strokeStyle='#e7bc73';g.lineWidth=5;g.strokeRect(2,2,380,476)
  if(back){
   g.strokeRect(14,14,356,452)
   g.fillStyle='#ffe2a0';g.textAlign='center';g.font='108px Georgia';g.fillText('✧',192,244)
   g.font='62px Georgia';g.fillText('Noël',192,321)
  }else{
   const scale=max(360/pic.naturalWidth,436/pic.naturalHeight)
   const w=360/scale,h=436/scale
   g.imageSmoothingQuality='high'
   g.drawImage(pic,(pic.naturalWidth-w)/2,(pic.naturalHeight-h)/2,w,h,12,13,360,436)
  }
  faces.set(key,img)
  return img
 }
 // Project successive vertical strips of the print, including its reverse.
 // Rendering on the same surface as the tree allows real foreground occlusion.
 function card(o){
  const {i,size:w,angle,pitch}=o
  const back=cos(angle)<0,image=texture(photos[i],back)
  if(!image)return
  const h=w*1.25,sy=sin(angle),sx=sin(pitch),cy=abs(cos(angle)),cx=cos(pitch)
  function edge(u){
   const s=1/(1+u*sy*.4)
   return [s*w*u*cy,s*w*u*sy*sx,s*h*cx]
  }
  const left=edge(-.5),right=edge(.5)
  c.save()
  const outline=new Path2D()
  outline.moveTo(left[0],left[1]-left[2]*.5);outline.lineTo(right[0],right[1]-right[2]*.5)
  outline.lineTo(right[0],right[1]+right[2]*.5);outline.lineTo(left[0],left[1]+left[2]*.5);outline.closePath()
  o.shape.addPath(outline,c.getTransform())
  c.shadowColor='#020712bf';c.shadowBlur=w*.15;c.shadowOffsetY=w*.08
  c.strokeStyle=o.hot?'#fff4a9':'#f5cd82';c.lineWidth=max(1,w*(o.hot?.055:.027));c.stroke(outline)
  c.shadowColor='transparent';c.clip(outline)
  if(cy>.018){
   let cols=clamp(Math.ceil(w*abs(sy)*.5),5,48)
   let a=left
   for(let j=0;j<cols;j++){
    const b=edge((j+1)/cols-.5),bh=(a[2]+b[2])*.5
    c.save();c.translate(a[0],a[1]);c.transform(1,(b[1]-a[1])/(b[0]-a[0]),0,1,0,0)
    c.drawImage(image,j*384/cols,0,384/cols,480,0,-bh*.5,b[0]-a[0]+.55/D,bh)
    c.restore();a=b
   }
   const sheen=c.createLinearGradient(-w*.55,0,w*.55,0)
   sheen.addColorStop(0,'#fff3ce00');sheen.addColorStop(.49+.41*sy,'#fff5dc38');sheen.addColorStop(1,'#ffffff00')
   c.fillStyle=sheen;c.fillRect(-w,-h,2*w,2*h)
  }
  c.restore()
 }
 // The box and lid share a rigid transform. Only the near side of each
 // pair of faces is painted. Ribbons and trim are in local face coordinates.
 function parcel(o){
  const {id,size,i,op,a}=o
  const az=.44+.49*sin(.65*clock+i)+.47*sin(a)+.68*sin(PI*amount)
  const el=.28+.136*sin(clock*.78+i)+.09*cos(a)
  const ca=cos(az),sa=sin(az),ce=cos(el),se=sin(el),open=ease(op*2.6)
  const paper=[['#741021','#c51932','#ff6354'],['#a66a31','#efc67a','#fff6d5'],['#063533','#14716a','#62b19b'],['#68142c','#af1738','#f84955']][id]
  const ribbon=(id===1||id===2)?['#640f21','#e12d39','#ff8c68']:['#91501b','#ffbf48','#fff1ad']
  function paint(colors,width){
   const g=c.createLinearGradient(-width/2,0,width/2,0)
   g.addColorStop(0,colors[1]);g.addColorStop(.28,colors[2]);g.addColorStop(1,colors[1]);return g
  }
  function panel(w,h,side,top,lid){
   const face=new Path2D()
   face.rect(-w/2,-h/2,w,h)
   o.shape.addPath(face,c.getTransform())
   c.fillStyle=paint(paper,w);c.fillRect(-w/2,-h/2,w,h)
   c.fillStyle=paint(ribbon,8);c.fillRect(-4,-h/2,8,h)
   if(top){c.fillStyle=ribbon[1];c.fillRect(-w/2,-4,w,8)}
   if(!top&&!lid){c.fillStyle='#27061042';c.fillRect(-w/2,-h/2,w,3)}
   if(side){c.fillStyle='rgba(33,9,24,'+(.69*side)+')';c.fillRect(-w/2,-h/2,w,h)}
   c.lineWidth=.67;c.strokeStyle='#ffecb788';c.strokeRect(-w/2,-h/2,w,h)
  }
  function box(w,h,y,lid){
   const l=w/2
   for(let [u,v,light] of [[ca,sa,1-abs(ca)],[sa,-ca,1-abs(sa)]]){
    if(abs(u)<.001)continue
    const k=Math.sign(u)
    c.save();c.transform(u,-se*v,0,ce,v*k*l,ce*y+se*u*k*l)
    panel(w,h,light,false,lid);c.restore()
   }
   c.save();c.transform(ca,-se*sa,sa,se*ca,0,ce*(y-h/2))
   panel(w,w,0,true,lid);c.restore()
  }
  c.save();c.scale(size/60,size/60)
  box(45,35,5,false)
  c.translate(-open*9,-open*32);c.rotate(-open*.23)
  box(48,10,-17,true)
  c.translate(0,-22*ce);c.rotate(.105*(hoverEase[i]||0)*sin(8*t));c.scale(.64,.59)
  o.bow=c.getTransform().inverse()
  drawTree.bow(c,id);c.restore()
 }
 // Probe the silhouettes in reverse paint order. Transparent corners and
 // glows aren't targets. Keep the canvas pixel ratio in the same transform.
 const probe=document.createElement('canvas').getContext('2d')
 function silhouette(draw){
  const ctx=surface(128).getContext('2d')
  ctx.translate(64,64);ctx.scale(1.45,1.45);draw(ctx,0)
  const pixels=ctx.getImageData(0,0,128,128).data
  return (x,y)=>{
   const u=Math.floor(64+1.45*x),v=Math.floor(64+1.45*y)
   return u>=0&&v>=0&&u<128&&v<128&&pixels[(v*128+u)*4+3]>100
  }
 }
 let bowMask,giftMask
 function pick(x,y){
  const point=new DOMPoint(x*D,y*D)
  for(let j=frame.length-1;j>=0;j--){
   const o=frame[j]
   if(o.visible<.29||abs(x-o.x)>o.size||abs(y-o.y)>o.size)continue
   if(spread&&o.layer<0&&treeCovers(x,y))break
   if(o.shape&&probe.isPointInPath(o.shape,point.x,point.y))return o.i
   if(o.bow){
    const p=point.matrixTransform(o.bow)
    bowMask??=silhouette(drawTree.bow)
    if(bowMask(p.x,p.y))return o.i
   }
   if(o.flat){
    const p=point.matrixTransform(o.flat)
    giftMask??=silhouette(drawTree.gift)
    if(giftMask(p.x,p.y))return o.i
   }
  }
  return -1
 }
 function paint(o){
  const {i,id,x,y,r,op,size,visible,photo,turn}=o
  o.shape=new Path2D()
  c.save();c.translate(x,y);c.rotate(r)
  const warm=hoverEase[i]||0
  c.globalAlpha=visible
  glow(c,amber,0,0,size*(.93+warm*.59),.33+warm*.66)
  if(photo&&turn>0){
   c.save();c.globalAlpha*=ease(turn*5)*(1-ease(op*9))
   card(o);c.restore()
  }
  const boxOpacity=photo?1-ease(turn/.29):1
  if(boxOpacity>0){
   const three=photo?0:ease((amount-.12)/.54)
   if(three<1){
    c.save();c.globalAlpha*=boxOpacity*(1-three);c.scale(size/59,size/59)
    o.flat=c.getTransform().inverse()
    drawTree.gift(c,id,ease(op*2.6));c.restore()
   }
   if(three>0){c.globalAlpha*=three;parcel(o)}
  }
  glow(c,sun,-size*.28,-size*.3,size*.18,(.5+.5*sin(t*2.4+i))**3)
  c.restore()
 }
 function scene(){
  arrange()
  if(!spread){magicTree();spots.forEach(paint);return}
  cloud()
  c.save();c.globalCompositeOperation='lighter'
  glow(c,blue,X,cy,rx*1.11,.26*amount,H*.56)
  glow(c,amber,X,Y+.97*S,S*.55,.39*amount,S*.136)
  c.restore()
  let next=0
  function through(depth){
   while(next<frame.length&&frame[next].layer<depth)paint(frame[next++])
  }
  dust(0);through(-.38);dust(1);through(0)
  magicTree()
  dust(2);through(.42);dust(3);through(.74);dust(4);through(Infinity)
 }
 return {advance,scene,arrange,resetMotion,swipe,pick,get drawOrder(){return frame}}
})()
