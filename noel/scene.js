'use strict';
const $=id=>document.getElementById(id),body=document.body, canvas=$('world'),ctx=canvas.getContext('2d')
let c=ctx,transition,yaw=0,spin=0,tilt=0,lift=0,clockStart=null,elfClock=0
const {PI,cos,sin,sqrt,min,max,abs,exp,pow,hypot}=Math,tau=2*PI
const clamp=(v,a=0,b=1)=>min(b,max(v,a)), mix=(a,b,u)=>a+(b-a)*u,ease=v=>(v=clamp(v),v*v*(3-2*v))
const surface=(w,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h}),film=christmasFilm(surface)
let seed=382,rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const sample=Array.from({length:3},(_,i)=>{let im=new Image();im.src=['assets/0.jpg','assets/1.jpg','assets/2.jpg'][i];return im})
let photos=sample, W,H,D,mobile,baseX,topY,S,X,Y,t=0,last=0,dt=0,spread=0,target=0,focus=0,held=-1,chosen=-1,hover=-1,guiding=false,playing=true,handMode=false,fx,fy,px,py,flyUntil=0,trail=[],spots=[],introTime=0
const sprite=(color,flare)=>{
 const o=surface(128),g=o.getContext('2d');let grad=g.createRadialGradient(64,64,0,64,64,64)
 for(let [s,v] of [[0,1],[.07,.85],[.21,.42],[.46,.14],[1,0]])grad.addColorStop(s,'rgba('+color+','+v+')')
 g.fillStyle=grad;g.fillRect(0,0,128,128)
 if(flare){g.translate(64,64);g.fillStyle='#fffde7';g.fill(new Path2D('M0 -63 Q2 -3 47 0 Q2 3 0 63 Q-2 3 -47 0 Q-2 -3 0 -63'))}
 return o
}
const amber=sprite('255,166,51'),sun=sprite('255,210,111',true),blue=sprite('116,184,255'),ice=sprite('202,233,255',true),mist=sprite('255,239,192')
function glow(ctx,s,x,y,r,a=1,h=r){
 if(a<.002||r<=0)return
 let old=ctx.globalAlpha;ctx.globalAlpha=old*min(1,a);ctx.drawImage(s,x-r,y-h,r*2,h*2);ctx.globalAlpha=old
}
function dot(ctx,x,y,r,col){ctx.fillStyle=col;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill()}
function streak(ctx,x,y,x2,y2,w,col){ctx.lineWidth=w;ctx.strokeStyle=col;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()}
const sky=Array.from({length:870},(_,i)=>[rand(),rand(),rand()**3,rand()*tau,rand()]),
 particles=Array.from({length:3500},(_,i)=>[rand(),rand()*tau,rand()**.6,rand(),rand(),rand()]),
 ornaments=[],lights=[]
function resize(){
 W=innerWidth;H=innerHeight;mobile=W<=H;D=min(2.25,max(1.35,devicePixelRatio),2600/max(W,H))
 canvas.width=W*D;canvas.height=H*D;transition=null
 S=min(H*.68,W*.61);topY=(H-S)*.437;baseX=.666*W
 if(mobile){S=min(H*.482,W*1.11);topY=H*.125;baseX=W*.52}
 fx=fy=null
}
addEventListener('resize',resize);resize()
// The branches are projected from concentric tiers of pine sprays. Cache needles separately from moving lights.
const tree=surface(1900,2260),g=tree.getContext('2d')
g.translate(950,150);g.scale(1.8,1.8)
function pine(){
 seed=1425
 const b=[]
 for(let j=0;j<19;j++){
  const v=j/18,y=36+825*v
  for(let k=0;k<13+v*13;k++){
   let a=tau*k/(13+Math.floor(v*13))+j*2.4+rand()*.14
   b.push({x:(35+v*340)*cos(a)*(.85+rand()*.22),z:sin(a),y:y+rand()*(20+16*v),v})
  }
 }
 b.sort((a,b)=>a.z-b.z)
 for(let {x,z,y,v} of b){
  let h=24+v*(84+rand()*45)+z*(9+v*33)
  let length=abs(x)+h
  for(let k=0;k<length*.13;k++){
   let p=rand(),ax=x*p,ay=y+h*(p*(1.38-.38*p))-(rand()-.45)*22
   let q=(.42+.58*p)*(.5+.5*v),dx=(rand()-.5)*128*q+Math.sign(x)*19,dy=(-35+rand()*57)*q
   let frost=rand()>.69,shade=rand()*.47+z*.2+.24
   streak(g,ax,ay,ax+dx,ay+dy,(1+rand()*4)*q,'#082438bc')
   for(let j=0;j<19;j++){
    let u=rand(),xx=ax+dx*u,yy=ay+dy*u
    let a=rand()*tau,len=(3+rand()*16)*(1.25-u*.74)*q
    let val=clamp(shade+rand()*.42-.35),l=9+val*27
    if(frost)l+=u*u*42
    streak(g,xx,yy,xx+(cos(a)+dx*.035)*len,yy+(sin(a)+dy*.047-.45)*len,.45+rand()*2.1,'hsla('+(175+val*28)+',39%,'+l+'%,.84)')
    if(rand()<.22)dot(g,xx,yy,.35+rand()**3*1.6,rand()>.39?'#c9ebffbd':'#ffdc9cbc')
   }
   if(rand()<.099)lights.push([ax+dx,ay+dy,rand(),rand()*tau])
  }
  if(rand()<.152&&z>-.52&&v>.03)ornaments.push([x*.89,y+h*.91,6+rand()**2*11+v*3,rand()>.46])
 }
 g.globalCompositeOperation='lighter'
 for(let [x,y,r,a] of lights){
  glow(g,r<.27?blue:amber,x,y,7+r**3*25,.14+r*.5)
  dot(g,x,y,.72+r*r*1.93,r<.27?'#d4efff':'#ffdc8b')
 }
 g.globalCompositeOperation='source-over'
}
function baubles(){
 for(let [x,y,r,gold] of ornaments){
  if(y>975)continue
  let [a,b,z]=orbitGift(x,y)
  if(z<-.35)continue
  c.save();c.globalAlpha*=ease((z+.35)/.6);c.translate(a,b);c.scale(r/18,r/18);drawTree.ball(c,gold);c.restore()
 }
}
pine()
function night(){
 let n=mobile?420:sky.length
 for(let i=0;i<n;i++){
  const [u,v,r,p,k]=sky[i],snow=i>n*.52
  let x=u*W,y=v*H
  if(snow){y=(y+t*(7+26*r))%(H+24)-12;x+=14*sin(t*.56+p)+6*cos(t*.24+x)}
  let a=(.12+k*.54)*(.8+sin(p+t*(1+k))*.22),l=(.44+r*(snow?1.54:.91))*(mobile?.82:1)
  if(!snow&&r>.82&&i%2===0)glow(c,i%3?ice:sun,x,y,4+6*k,a)
  else if(snow&&r>.8&&i%2)glow(c,mist,x,y,3+r*5,a*.6)
  else{c.globalAlpha=a;dot(c,x,y,l,'#f0f7ff');c.globalAlpha=1}
 }
}
const spiral=u=>{
 const a=u*4.22*tau+1.24+yaw, radius=29+u*403
 return [cos(a)*radius,35+927*u+sin(a)*radius*.15,sin(a)]
}
function ribbon(front){
 for(let i=0;i<1540;i++){
  let u=i/1540,[x,y,z]=spiral(u)
  if(z>0!==front)continue
  let pulse=.5+.5*cos(u*57+t*2.1),p=particles[i],r=p[3]
  if(i%4===0)glow(c,amber,x,y,13+pulse*13,front?.27:.17)
  if(i%11===0)glow(c,sun,x,y,3+9*r,.74)
  let dy=(p[2]-.6)*54*(.46+pulse),dx=(p[4]-.5)*39
  dot(c,x+dx,y+dy,.4+r**3*2.45,i%3?'#ffe9ab':'#ffa942')
  if(i%3===0){
   let [nx,ny]=spiral(u+.0022)
   streak(c,x,y,nx,ny,front?2:1.25,'#ffefb8')
   streak(c,x+dx*.17,y-7+3*sin(t+u*30),nx+dx*.17,ny-7+3*sin(t+u*30),.77,'#ffc951bd')
  }
 }
}
function magicTree(){
 c.save();c.translate(X,Y);c.scale(S/1000,S/1000)
 glow(c,blue,0,679,673,.32,857)
 glow(c,amber,0,1008,536,.38,60);glow(c,blue,0,1016,710,.47,88)
 for(let j=0;j<4;j++){
  c.beginPath();c.ellipse(0,1002,381+j*42,38+j*7,0,0,tau)
  c.strokeStyle=['#ffe4acbd','#ffcf7794','#ecce9757','#bfdbfa40'][j];c.lineWidth=j?1:2;c.stroke()
 }
 for(let i=0;i<500;i++){
  let [u,a,r,p]=particles[i],x=cos(a)*(345+r*185),y=1006+sin(a)*(25+r*36)
  glow(c,amber,x,y,1.5+p*6,.45+.3*sin(t*2+i))
  if(i%3===0)glow(c,amber,x*.82,y+u*130,9+p*30,.23*(1-u),.6+p*2)
 }
 c.save();c.globalCompositeOperation='lighter';ribbon(false);c.restore()
 const k=1-.082*sin(PI*clamp(spread*3))
 c.save();c.globalAlpha=1-ease((spread-.14)/.53)
 c.translate(0,485);c.scale(k,k);c.translate(0,-485)
 if(c.globalAlpha>.001){
  c.drawImage(tree,-950/1.8,-150/1.8,1900/1.8,2260/1.8)
  baubles()
  c.globalCompositeOperation='lighter'
  for(let i=0;i<lights.length;i+=4){
   let [x,y,r,p]=lights[i],f=pow(.5+.5*cos(p+t*2.2),5)
   glow(c,r<.23?ice:sun,x,y,(4+14*r)*(.52+f),f*.86)
  }
 }
 c.restore()
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha=1-.48*spread;ribbon(true);c.restore()
 const e=ease((spread-.13)/.87)
 // A very short inward breath, followed by rays that travel past the floating photos.
 if(spread>.115&&spread<.95){
  const q=(spread-.115)/.835,front=1-(1-q)**3
  c.save();c.globalCompositeOperation='lighter'
  glow(c,amber,0,484,300+front*665,Math.sin((1-q)**3*PI)*.76)
  for(let i=0;i<455;i++){
   let [u,a,r,p,b,d]=particles[i],dx=(.25+r)*W/S*502*cos(a),dy=(.25+r)*H/S*477*sin(a)
   let pos=front*.87+.13*u,dist=pos-.048*(1-q)*b
   c.globalAlpha=(1-q)**1.8
   streak(c,dx*dist,484+dy*dist,dx*pos,484+dy*pos,.6+p*1.2,i%4?'#ffdc8b':'#bbdeff')
   glow(c,i%4?sun:ice,dx*pos,484+dy*pos,5+p*13,.94)
  }
  c.restore()
 }
 c.globalCompositeOperation='lighter'
 for(let i=0;i<particles.length;i++){
  if(!e&&i>840)break
  let [u,a,r,p,b,d]=particles[i],z=a+yaw+t*(.04+p*.05),v=u*2-1
  let x=mix(cos(z)*(u*455+39)*(.4+r*.86),cos(z)*sqrt(1-v*v)*r*W/S*620,e)
  let y=mix(42+u*938,493+v*r*H/S*560+24*sin(z*3+t),e)
  let pulse=.5+.5*sin(i+t*(.8+2*d)),radius=(.42+2.2*p**4)*(1+e*(.67+1.22*d))
  c.globalAlpha=(.21+.67*pulse)*(.55+.45*sin(a)**2)
  if(e>0&&i%12===0)glow(c,b>.44?mist:blue,x,y,radius*4.1,.85*e)
  if(i%43===0||p>.994)glow(c,b>.23?sun:ice,x,y,radius*(3+3*pulse),.84)
  else dot(c,x,y,radius,b>.37?'#ffe1a2':'#a5dcff')
 }
 c.globalAlpha=1;glow(c,amber,0,0,191,.43+.08*sin(t*2))
 glow(c,sun,0,0,195,.66,3);glow(c,sun,0,0,4,.75,147)
 c.globalCompositeOperation='source-over';film.star(c,t,0,0,54+sin(t*2)*1.4)
 c.restore()
}
const giftLayout=[[-64,243,57,0],[135,359,63,1],[-164,496,76,3],[44,557,69,0],[223,660,80,0],[-94,762,82,1],[-280,821,88,0],[136,871,87,3],[-309,977,106,0],[-203,959,122,1],[-137,1000,74,3],[227,965,139,0],[333,989,85,1],[132,996,84,2]]
const layout=[[.19,.32],[.38,.22],[.615,.28],[.82,.36],[.75,.69],[.51,.65],[.27,.69]]
const portraitLayout=[[.18,.24],[.5,.24],[.82,.27],[.76,.51],[.68,.716],[.31,.70],[.2,.48]]
// Each photograph has two physical faces. Keep the projection origin at the centre
// of its own frame so landscape and portrait photos both rotate around their spine.
const mini=Array.from({length:7},()=>{
 const node=$('flip').cloneNode(true);node.removeAttribute('id');node.className='mini'
 canvas.after(node);return node
})
function project(node,i,x,y,w,h,roll,yRotate,pitch,opacity=1){
 const img=node.querySelector('img'),src=photos[i%photos.length].src
 if(img.src!==src)img.src=src
 const style=node.style
 style.display=opacity>.005?'block':'none'
 style.opacity=clamp(opacity)
 const maxSide=max(w,h)
 style.width=w+'px';style.height=h+'px';style.fontSize=min(w,h)*.145+'px'
 style.setProperty('--shine',abs(sin(yRotate))*.77)
 style.transform='translate3d('+(x-w/2)+'px,'+(y-h/2)+'px,0) perspective('+max(300,2.32*maxSide)+'px) rotateZ('+roll+'rad) rotateX('+pitch+'rad) rotateY('+yRotate+'rad)'
}
function orbitGift(x,y,i){
 const radius=max(abs(x)+10,.38*y+22)
 const depth=sqrt(max(0,radius*radius-x*x))
 const z=depth*cos(yaw)-x*sin(yaw)
 return [x*cos(yaw)+depth*sin(yaw),y+.087*(z-depth)+lift*z,z/radius]
}
const floatGifts=[[.291,.355],[.492,.28],[.737,.20],[.865,.55],[.65,.695],[.383,.77],[.138,.536]]
const mobileGifts=[[.327,.312],[.643,.194],[.84,.368],[.61,.555],[.82,.662],[.47,.746],[.16,.623]]
function field(i){
 const j=i%7,pic=i<7
 const [x,y]=(pic?(mobile?portraitLayout:layout):(mobile?mobileGifts:floatGifts))[j]
 let depth=.44*sin(4.12*i+1.63),dx=(x-.5)*1.91
 let z=depth*cos(yaw)-dx*sin(yaw),xx=dx*cos(yaw)+depth*sin(yaw)
 let zoom=1/(1-.24*z)
 return [W*clamp(.5+.51*xx*zoom+.016*sin(t*.44+i),mobile?.122:.07,mobile?.878:.93),H*clamp(.475+(y-.475)*zoom+lift*z+.019*cos(i*3+t*.64),mobile?.18:.158,mobile?.773:.78),zoom,z]
}
function sparks(){
 let amount=ease((spread-.17)/.83)
 if(!amount)return
 // Satellites of coloured glass, each with its own orbit, speed and depth.
 c.save()
 c.globalCompositeOperation='lighter'
 for(let i=0;i<940;i++){
  let [u,a,r,b,d]=particles[1400+i],angle=a+.08*t+yaw,z=sin(angle)*r
  let x=X+W*(.08+.32*r)*cos(angle)*amount*(.45+.55*u),y=H*(.145+u*.64+z*.058+z*lift)
  c.globalAlpha=amount*(.26+.23*sin(t*2+i)+.26*d)
  glow(c,i%3?ice:sun,x,y,(.8+5*b**3)*(1+z*.37),.9)
 }
 c.globalCompositeOperation='source-over'
 for(let i=0;i<112;i++){
  let [v,a,r,p,b,d]=particles[i+800],z=a+yaw+t*(.046+p*.053)
  let depth=sin(z)*r,s=1/(1-depth*.29)
  let xx=X+cos(z)*(.13+.39*r)*W*s*amount
  let yy=H*.49+(v-.5)*H*.87*s*amount+H*depth*lift
  let size=(.003+.011*b**3)*min(W,H)*s
  c.globalAlpha=(.52+.43*depth)*amount
  glow(c,i%2?amber:blue,xx,yy,3.8*size,.54)
  c.save();c.translate(xx,yy);c.rotate(sin(i+t)*.39);c.scale(size/18,size/18)
  drawTree.ball(c,i%3===0);c.restore()
 }
 c.restore()
}
function gifts(){
 let e=ease((spread-.136)/.864),shade=ease(focus)
 sparks()
 spots=[]
 for(let i=0;i<giftLayout.length;i++){
  let [u,v,w,id]=giftLayout[i],j=i%7,isPhoto=i<7
  const [gx,gy,gz]=orbitGift(u,v,i),[a,b,zoom,z]=field(i)
  let x=mix(X+gx*S/1000,a,e)
  let y=mix(Y+gy*S/1000+(i<8?2*sin(t*1.6+i):0),b,e)
  let size=mix(w*S/1000*(.88+.14*gz),zoom*(isPhoto?min(W*.147,H*.103):min(W*.107,H*.079))*(.94+.16*sin(4*i+1)),e)
  let r=mix(i<8?.19*sin(i*3.4+1)+.06*sin(t*1.8+i):0,.26*sin(i*2+1)+.092*cos(i+t*.74),e)
  let op=i===held?focus:0,hot=i===hover
  let visible=mix(.16+.84*ease((gz+.32)/.6),1,e)
  if(hot)size*=1.08
  let turn=ease((spread-.18-.028*(i%5))/.66)
  let angle=(i%2?1:-1)*PI*(1-turn)+turn*(.36*sin(t*.67+i)+z*.32)
  let pitch=.135*cos(t*.56+i)+turn*lift
  spots.push({x,y,size,r,angle,pitch,visible})
  c.save();c.globalAlpha=visible
  glow(c,amber,x,y,size*(hot?1.46:.93),hot?.96:.34)
  if(isPhoto){
   if(turn>0){
    let alpha=ease(turn*5)*(1-ease(op*9))*(1-.67*shade)
    project(mini[j],i,x,y,size,size*1.25,r,angle,pitch,alpha)
   }else mini[j].style.display='none'
  }
  if(!isPhoto||turn<.29){
   c.save();c.translate(x,y);c.rotate(r);c.scale(size/59,size/59)
   if(isPhoto)c.globalAlpha*=1-ease(turn/.29)
   drawTree.gift(c,id,ease(op*2.6));c.restore()
  }
  glow(c,sun,x-size*.28,y-size*.3,size*.18,(.5+.5*sin(t*2.4+i))**3)
  c.restore()
 }
}
function preview(){
 let node=$('flip')
 if(focus<=0||held<0){node.style.display='none';return}
 let {x,y,size,r,angle,pitch}=spots[held],i=held%7,f=ease(focus)
 let p=photos[i%photos.length]
 if(!p.naturalWidth)return
 let w=p.naturalWidth/.94,h=p.naturalHeight/.902,scale=min(W*.8/w,H*.711/h)
 let xx=mix(x,W/2,f),yy=mix(y,H*.49,f)-sin(f*PI)*H*.085
 let loose=held<7&&spread>.73,rot=loose?angle:PI
 let turn=loose?PI*2:0,dir=loose?1:(i%2?1:-1)
 const flip=mix(rot,turn,ease(focus*1.08))*dir
 let pop=1+.067*sin(PI*f)
 c.fillStyle='rgba(2,7,23,'+f*.67+')';c.fillRect(0,0,W,H)
 glow(c,amber,xx,yy,H*.58,f*.42)
 project(node,i,xx,yy,mix(size,w*scale,f)*pop,mix(1.25*size,h*scale,f)*pop,
   r*(1-f)+.145*sin(f*PI),flip,pitch*(1-f)-.22*sin(f*PI),loose?1:ease(focus*5))
 c.globalAlpha=f;c.fillStyle='#fff1ce';c.font='14px "PingFang SC",sans-serif';c.textAlign='center'
 c.fillText('松开，照片回到原处',W/2,H*.91);c.globalAlpha=1
}
function perch(){
 return [mix(X-S*(mobile?.279:.31),W*(mobile?.452:.348),ease(spread))+S*.017*cos(t*.97),
 mix(Y+S*.285,H*(mobile?.425:.45),ease(spread))+S*.023*sin(2.2*t),
 S*(mobile?.00039:.000419)]
}
function fairy(){
 let follow=t<flyUntil&&!playing
 let [tx,ty]=perch()
 let scale=S*(mobile?.00039:.000419)*(1-(mobile?.34:.2)*spread)
 if(follow){
  const [tipX,tipY]=film.wandTip(elfClock)
  tx=clamp(px-tipX*scale,340*scale,W-(tipX+43)*scale)
  ty=clamp(py-tipY*scale,370*scale,H-290*scale)
 }
 let f=1-exp(-dt*(follow?7:2.6))
 fx=mix(fx??tx,tx,f);fy=mix(fy??ty,ty,f)
 c.save();c.globalCompositeOperation='lighter'
 for(let j=0;j<245;j++){
  let [u,a,b,d,k]=particles[j],r=scale*(.5+u)*41
  let x=fx-(75+650*u)*scale+cos(a+t)*r,y=fy+(u*325+sin(7*u+t*.72)*86-40)*scale+r*sin(a+t*.84)
  let q=(1-u)*(.58+.42*sin(t*3+j))
  glow(c,amber,x,y,scale*(6+34*b),q*.93);glow(c,sun,x,y,scale*(2+d*21),q)
 }
 for(let p of trail){
  let a=1-(t-p.t)/.84
  glow(c,amber,p.x,p.y,13*a,a*.41);glow(c,sun,p.x,p.y,6*a,a*.96)
 }
 c.restore()
 let [x,y]=film.elf(c,elfClock,fx,fy,scale,follow?1:0)
 trail.push({x,y,t});trail=trail.filter(p=>t-p.t<.84)
 if(follow)glow(c,sun,px,py,14,.84)
}
const music=document.querySelector('audio')
const castStart=16.65,impact=18.25,castEnd=19.84
function flood(x,y,age){
 if(age<-.07||age>1.4)return
 // Screen coordinates, independent of the character's drawing transform.
 let radius=hypot(max(W-x,x),max(H-y,y)),wave=1-(1-clamp(age/1.26))**3
 let power=ease((age+.07)/.08)*(1-ease(age/.79))
 c.save();c.globalCompositeOperation='screen'
 const wash=c.createRadialGradient(x,y,0,x,y,radius*1.08)
 wash.addColorStop(0,'#ffeda5');wash.addColorStop(.49,'#ffc174');wash.addColorStop(1,'#ffbe92')
 c.globalAlpha=.39*power;c.fillStyle=wash;c.fillRect(0,0,W,H)
 if(age>0){
  c.globalAlpha=1
  for(let i=0;i<3;i++){
   let k=wave-i*.044
   if(k<=0)continue
   c.globalAlpha=.31*(1-wave)
   c.beginPath();c.ellipse(x,y,radius*k,radius*k*.55,-.14,0,tau)
   c.lineWidth=1+i;c.strokeStyle='#ffde84';c.stroke()
  }
  for(let i=0;i<560;i++){
   let [u,a,r,p,b]=particles[i],l=radius*wave*(.23+r*.93)
   let xx=x+l*cos(a),yy=y+l*sin(a)*.61+age*36
   c.globalAlpha=(1-ease((age-.18)/1.13))*(.29+.68*p)
   if(i%7===0)glow(c,sun,xx,yy,3+u*10,.95)
   else streak(c,xx,yy,xx-cos(a)*b*(1-wave)*66,yy-sin(a)*b*(1-wave)*42,.55+1.3*u,'#ffdf96')
  }
 }
 c.restore()
}
function opening(){
 let T=castStart+introTime,age=T-impact
 let k=min(W/1060,H/1700),ox=W/2-540*k,oy=H/2-958*k
 const [ax,ay]=film.impact(),hx=ox+ax*k,hy=oy+ay*k
 c.fillStyle='rgba(1,7,24,'+(.57*(1-ease((age+.05)/1.26)))+')';c.fillRect(0,0,W,H)
 if(age>0){
  const fly=ease(age/.77),x=mix(hx,X,fly),y=mix(hy,Y,fly)-sin(fly*PI)*S*.19
  if(fly<1){
   for(let j=25;j>0;j--){
    let u=ease(max(0,age-j*.008)/.77),l=1-j/26
    glow(c,amber,mix(hx,X,u),mix(hy,Y,u)-sin(u*PI)*S*.19,l*S*.064,.6*l)
   }
   film.star(c,t,x,y,S*(.033+fly*.021))
  }
  if(age>.57){
   // Grow the actual interactive tree from the star downwards, with a feathered light front.
   let grow=ease((age-.57)/1.01)
   transition??=surface(canvas.width,canvas.height)
   c=transition.getContext('2d');c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,W,H)
   magicTree();gifts()
   let edge=Y+S*(grow*1.49-.12)
   c.save();c.globalCompositeOperation='destination-in'
   let grad=c.createLinearGradient(0,edge-S*.13,0,edge+S*.12)
   grad.addColorStop(0,'black');grad.addColorStop(1,'transparent');c.fillStyle=grad;c.fillRect(0,0,W,H);c.restore()
   c=ctx;c.drawImage(transition,0,0,W,H)
   if(grow<1)glow(c,amber,X,edge,S*(.14+.53*grow),.82*sin(PI*grow),S*.09)
  }
 }
 film(c,T,k,ox,oy,perch())
 flood(hx,hy,age)
}
function draw(now){
 dt=min(.09,(now-last)/1000);last=now;t=now/1000
 c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,W,H);night()
 if(playing){
  clockStart??=t
  introTime=t-clockStart
  if(introTime>=castEnd-castStart)finishMovie()
 }
 spread=clamp(spread+dt*(target?1:-1)/1.12)
 X=mix(baseX,W*.5,ease(spread));Y=topY
 if(playing)opening()
 else{
  elfClock+=dt
  if(!down){
   yaw+=spin*dt;spin*=exp(-4.2*dt);tilt*=exp(-4*dt)
   if(!target&&chosen<0)yaw*=exp(-dt*(spread>.02?4.3:1.35))
  }
  lift=mix(lift,tilt,1-exp(-dt*10))
  focus=clamp(focus+dt*(chosen>=0?1.54:-2.04))
  if(!focus&&chosen<0)held=-1
  magicTree();gifts();fairy();preview()
 }
 requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
