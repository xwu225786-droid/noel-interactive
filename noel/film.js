// Pointillist light and articulated ink drawing in an entirely procedural vertical stage.
function christmasFilm(makeCanvas) {
 const PI=Math.PI, TAU=2*PI,{min,max,sin,cos,pow,sqrt,abs,atan2,floor,hypot}=Math
 let c,t,cam
 const W=1080,H=1920,U=[0,0]
 const add=(p,q)=>[p[0]+q[0],p[1]+q[1]], sub=(p,q)=>[p[0]-q[0],p[1]-q[1]], mul=(p,n)=>[p[0]*n,p[1]*n]
 const sat=u=>max(0,min(1,u)), ease=u=>(u=sat(u),u*u*(3-2*u)), smooth=(a,b,x=t)=>ease((x-a)/(b-a))
 const mix=(a,b,u)=>a+(b-a)*u,lerp=(p,q,u)=>[mix(p[0],q[0],u),mix(p[1],q[1],u)]
 const v=(a,l=1)=>[cos(a)*l,sin(a)*l],ang=p=>atan2(p[1],p[0]),len=p=>hypot(...p),rot=([x,y],a)=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a)]
 const plus=(p,x,y)=>[p[0]+x,p[1]+y],perp=([x,y],k=1)=>{let f=k/(hypot(x,y)||1);return [-y*f,x*f]}
 function rand(i){i=Math.imul(i+819,0xb3272dd1); i=Math.imul(i^i>>>16,0x741bd731);return ((i^i>>>16)>>>0)/4294967296}
 const stop=(g,a)=>{a.forEach((b,i)=>g.addColorStop(i/(a.length-1),b));return g}
 const lg=(x,y,z,w,...a)=>stop(c.createLinearGradient(x,y,z,w),a)
 const rg=(x,y,r,...a)=>stop(c.createRadialGradient(x,y,0,x,y,r),a)
 const save=(p=U,a=0,k=1,l=k)=>{c.save();c.translate(...p);if(a)c.rotate(a);if(k!==1||l!==1)c.scale(k,l)},restore=()=>c.restore()
 function paint(path,f,b,w=1){
   if(f){c.fillStyle=f;c.fill(path)}
   if(b&&w>0){c.lineWidth=w;c.strokeStyle=b;c.stroke(path)}
 }
 const svg=(str,f,b,w)=>paint(new Path2D(str),f,b,w)
 function line(points,b,w=1,f=null){let path=new Path2D();path.moveTo(...points[0]);for(let i=1;i<points.length;i++)path.lineTo(...points[i]);if(f)path.closePath();paint(path,f,b,w)}
 function oval(p,a,b,f,e=null,w=1,tilt=0){if(a<=0||b<=0)return;let path=new Path2D();path.ellipse(...p,a,b,tilt,0,TAU);paint(path,f,e,w)}
 function circ(p,r,f){oval(p,r,r,f)}
 function bez(a,b,d,e,s){let u=1-s;return [0,1].map(i=>u*u*u*a[i]+3*u*u*s*b[i]+3*u*s*s*d[i]+s*s*s*e[i])}
 const ink='#472135',sun='#ffdb82',honey='#cf7a32',white='#fff6cf'
 const spriteCache={}
 function soft(p,size,k=1,key='g'){
  if(!(size>.01&&k>.002))return
  if(!spriteCache[key]){
    let el=makeCanvas(200,200),ctx=el.getContext('2d'),g=ctx.createRadialGradient(100,100,0,100,100,100)
    let palette={g:['#fffddf','#ffcf5ddd','#ffb44463','#ff94142d','#ff8c0913','#ff7a0000'],b:['#ffe98baa','#ffb85385','#ff99474c','#fe852626','#fe81230f','#f6420000'],s:['#fffef2','#fff7beef','#fbc24477','#f9a12036','#ef9c1615','#ff870000'],i:['#f7ffff','#d5f2ffd9','#c1deff7a','#aacbff36','#78caff11','#5193f600']}[key]
    ;[0,.072,.18,.4,.66,1].forEach((q,i)=>g.addColorStop(q,palette[i]))
    ctx.fillStyle=g;ctx.fillRect(0,0,200,200);spriteCache[key]=el
  }
  let a=c.globalAlpha;c.globalAlpha=a*sat(k)
  c.drawImage(spriteCache[key],p[0]-size,p[1]-size,size*2,size*2);c.globalAlpha=a
 }
 function dust(p,r,k,flash=false,ice=false){
  if(!(k>.009&&r>.035))return
  let [x,y]=p,a=c.globalAlpha;c.globalAlpha=a*sat(k)
  if(r>1.12||flash)soft(p,r*(flash?7:4),.59,ice?'i':'g')
  c.fillStyle=ice?'#dbeaff':(flash?'#fff6c8':'#ffcd67');c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
  if(flash){save(p,.11);c.scale(r,r);svg('M0 -5.2 Q.28 -.3 3.4 0 Q.24 .2 0 5.2 Q-.2 .4 -3.4 0 Q-.26 -.31 0 -5.2','#fff9d9');restore()}
  c.globalAlpha=a
 }
 function star(p,r,tilt,strength=1){
  save(p,tilt,r/80);soft(U,279,1*strength,'b');soft(U,126,.81*strength)
  let pts=Array.from({length:10},(_,i)=>v(i*PI/5-PI/2,i%2?36:83))
  line(pts,'#f1942688',9,'#ffc844')
  for(let i=0;i<10;i++){
    line([U,pts[i],pts[(i+1)%10]],'#fff0a4',.84,lg(0,0,...pts[i],white,...(i%2?['#fff1a7','#ffc040']:['#fcb339','#ffe775'])))
  }
  line(pts.map(p=>mul(p,.89)).concat([mul(pts[0],.89)]),'#fffbc8',1.84)
  line(pts.concat([pts[0]]),'#fff5be',2.1)
  save()
  c.globalCompositeOperation='screen'
  soft(U,171,.67,'s');soft(U,88,.89,'s');dust(U,7.5,.94,true)
  restore();dust([0,0],4,.97,true)
  for(let j=0;j<5;j++)dust(pts[j*2],1.3+sin(t*5+j*17)*.74,.94,true)
  restore()
 }
 // Smooth time-to-step map matches score.py exactly.
 function beat(i){return 4+10.4*Math.log(1+i/12)/Math.log(4)}
 function stepTime(T){
  let z=sat((Math.exp((T-4)*Math.log(4)/10.4)-1)/3)*36
  if(z<1)z*=z*(2-z);if(z>35)z=36-(36-z)**2*(2-(36-z));return z
 }
 // An analytic pose, in drawing units around the pelvis. Metatarsals are the contact points.
 function pose(T){
   const E=(a,b)=>smooth(a,b,T)
   let j=stepTime(T),run=E(4,5.68)-E(13.99,14.93),walk=E(3.22,3.98)-E(14.36,15.09)
   // Settle into the grip, lift, then hold the high pose for a beat.
   const dip=E(15.75,16.03)-E(16.03,16.56)
   const drawBack=E(17.24,17.71)-E(17.895,18.19)
   let charge=E(16.00,17.56),down=sat((T-17.895)/.355),rest=E(18.37,19.53),swing=down**1.82*(1-rest)
   let two=E(14.89,15.8)-E(18.57,19.69),float=sin(T*3.77),after=E(18.26,18.65)-E(18.65,19.49)
   // Flight is led by the raised sternum and wand. The neck stays above the shoulder girdle.
   let lean=mix(-.026,-.22,charge)+.044*dip-.034*drawBack+.018*float+.046*run+.534*swing+.204*rest-.062*after
   let B=(x,y)=>rot([x,y],lean),head=B(-2,-219),sh=B(5,-122),headRot=-.16+.091*sin(T*2.19)+.614*(E(2.39,3.66)-E(4.45,5.91))-.062*run-.422*charge+.911*swing+.726*rest
   let g=add(sh,lerp([156+6*float+15*run,-10+12*sin(3.6*T)-57*run],[165,-16],E(14.84,15.8)))
   g=plus(lerp(g,add(sh,[149,-145]),charge),-14*dip-9*drawBack,28*dip-8*drawBack)
   g=lerp(g,add(sh,[152+12*E(18.37,18.91),121]),swing)
   g=lerp(g,add(sh,[208+5*sin(T*2.1),9+9*float]),rest)
   let wa=mix(-1.048-.07*float+.154*run,-1.87,charge)+.23*dip-.115*drawBack
   wa=mix(mix(wa,1.18,down**2.35),-1.435+.055*float,rest)
   let tip=add(g,v(wa,174)),legs=[]
   for(let i=0;i<2;i++){
     let r=i?1:-1,phase=j*PI+i*PI,reach=(1-cos(phase))*.5
     let start=B(r*19,5)
     let hover=[-56+39*r-87*swing+18*cos(3.43*T-i),261-21*r-98*swing-16*drawBack+12*sin(3*T+i)]
     let tap=[31-231*reach**1.7+101*sin(phase),286-99*reach**1.7]
     let goal=lerp(hover,tap,walk)
     let footAngle=ang(add(goal,[5,48]))-.05+.28*reach*walk+.08*sin(4*T)
     let off=v(footAngle,72),ankle=sub(goal,off)
     if(len(ankle)>217)ankle=mul(ankle,217/len(ankle))
     let knee=add(start,add(mul(ankle,.514),perp(ankle,-sqrt(max(2,110**2-(len(ankle)/2)**2)))))
     legs.push({start,knee,ankle:add(start,ankle),toe:add(add(start,ankle),off),footAngle})
   }
   let blink=0
   for(let b of [1.34,2.68,5.46,7.92,10.6,13.86,15.39,18.14,20.73,23.1,25.44])blink=max(blink,1-smooth(.016,.115,abs(T-b)))
   blink=max(blink,E(17.48,17.79)-E(18.34,18.63))
   return {lean,B,sh,head,headRot,g,wa,tip,legs,blink,run,walk,two,charge,rest,after,swing,wind:run+.82*swing+.47*after,smile:.83-.66*two+.1*sin(4*T),gaze:.62-1.42*(E(2.31,3.6)-E(4.29,5.3))-.92*rest}
 }
 function boot(leg,far){
  save(leg.ankle,leg.footAngle-PI/2)
  svg('M-13 -14 Q-10 -5 -23 -1 Q-28 11 -13 33 Q-8 49 -4 63 Q-2 73 2 73 C10 68 19 39 17 22 L18 -28 Q11 -11 -4 -4 Z',lg(-21,11,17,0,'#30252b','#6a5134','#9c753f','#49392b','#2a2a23'),ink,1.53)
  svg('M-21 1 Q-4 6 18 -29 Q14 -2 6 13 Q-1 24 1 65 Q-15 10 -21 1',lg(-14,-2,11,19,'#273334','#45513b','#243431'),honey,2)
  svg('M-18 4 Q-5 7 17 -27 M18 -24 C10 14 4 7 2 28 M-17 26 C-2 22 -10 6 -16 12 C-21 23 0 10 -9 5 M10 19 C23 20 12 10 10 14 Q6 24 13 28 M-7 52 Q-5 65 1 72 Q10 58 12 47',null,'#ffd879',1.68)
  svg('M15 -17 Q10 -3 5 2 Q-1 9 -3 16 L-7 10 Q2 4 15 -17','#ffd46799')
  for(let k=0;k<8;k++)circ([-12+3.1*k,7-.23*k*k],.81,'#ffe49e')
  star([0,6],5.2,0,.53);restore()
 }
 function limb(a,b,r1,r2,far,curve=.08){
  let d=sub(b,a),h=len(d),k=curve*h
  save(a,ang(d)-PI*.5)
  const gr=lg(-r1,0,r1,0,...(far?['#ffbd79','#ae5e45','#bf724c','#e99763','#f7bd7d']:['#ef8c56','#ce7353','#ffb27c','#ffda99','#ffea9b']))
  svg('M '+(-r1)+' 0 Q '+(k-r1)+' '+(.4*h)+' '+(-r2)+' '+h+' C '+(-r2)+' '+(h+r2*1.15)+' '+r2+' '+(h+r2*1.15)+' '+r2+' '+h+' Q '+(r1+k)+' '+(.44*h)+' '+r1+' 0 Q 0 '+(-r1*1.59)+' '+(-r1)+' 0',gr,'#70373c',1.65)
  svg('M '+(r1-2)+' 0 Q '+(r1+k-2)+' '+(.44*h)+' '+(r2-1.4)+' '+h,null,'#fff1a9',1.7)
  svg('M '+(-r1+2)+' 0 Q '+(k-r1+1)+' '+(.4*h)+' '+(-r2+1)+' '+h,null,'#ed936390',1.07);restore()
 }
 function leg(l,far){
  limb(l.start,l.knee,30,18,far,-.018);limb(l.knee,l.ankle,17,11,far,-.052)
  circ(l.knee,17,lg(l.knee[0]-18,l.knee[1],l.knee[0]+16,l.knee[1],...(far?['#b66848','#d68d5a','#efb871']:['#e18f61','#ffbe83','#ffe89e'])))
  boot(l,far)
 }
 function wing(a,far,small){
  let f=sin(t*12.84+.83*sin(t*7.42)+.32*small)*(.26+.124*a.wind)
  let root=a.B(-39,-109)
  save(root, (small?-.255:.382)+a.lean*.48+(far?.15:-.065)+f*.46,(small?.742:.956)*(1+f*.72)*(far?.81:1),.9+.075*sin(t*14))
  c.globalAlpha*=far?.55:.94
  let main='M0 0 C-87 -67 -209 -100 -276 -86 C-254 -31 -194 33 -110 30 C-77 28 -31 13 0 0Z'
  svg(main,lg(-121,-70,-139,38,'#fffcca9c','#ffe69251','#c8daee47','#fbdb994d','#ffea97a1'),'#ffdb8f',2.2)
  c.save();c.clip(new Path2D(main))
  for(let i=0;i<5;i++){
    let p=new Path2D();p.moveTo(-5,-2);p.bezierCurveTo(-147,-86+36*i,-219,-69+28*i,-282,-92);paint(p,null,'#fff5baab',i==2?2:1.04)
  }
  for(let i=0;i<18;i++){
   let p=new Path2D();p.moveTo(-47-i*12,-1-i*2.75);p.quadraticCurveTo(-63-i*12,-18-i*2,-64-i*13,-57-i*2.4);paint(p,null,'#ffe6a7aa',1.32)
  }
  for(let i=0;i<95;i++)circ([-276*rand(i+90),-91+128*rand(i+365)],.48+rand(i*33)*1.19,'#fff3bb93')
  c.restore()
  svg('M-2 -2 Q-140 -73 -276 -86 M-178 19 Q-237 -6 -274 -84',null,'#ffe4a785',1.1)
  for(let i=0;i<7;i++){let p=bez(U,[-87,-67],[-209,-100],[-276,-86],.19+i*.13);dust(p,1.61,.58+.4*cos(i+t*5),!(i%3))}
  restore()
 }
 function scarfTail(a,i){
  let p=a.B(-33,-142),q=[[...p]],l=[],r=[]
  for(let j=0;j<=33;j++){
   let f=j/33,dd=t*3.99-5.69*f+i*.91
   let y=61*sin(dd)*f**.72+(121-141*a.wind)*f+19*sin(f*7+i)+f*(i*26)
   let z=plus(p,-(325-i*39+22*a.run)*f,y)
   q[j]=z
  }
  for(let j=0;j<=33;j++){
   let d=perp(sub(q[min(33,j+1)],q[max(0,j-1)]),15-(j/33)*4+4.57*sin(j*.26-t*4+i))
   l.push(add(q[j],d));r.push(sub(q[j],d))
  }
  line([...l,...r.slice().reverse()],'#6e25318c',2,lg(...p,...q[33],'#8e2626','#c33935','#bc4843','#fa98847c'))
  line(l,'#ffb96bdb',1.8);line(r,'#e88456c7',1.5);line(q,'#fa876775',3)
  for(let j=0;j<7;j++)line([lerp(l[33],r[33],j/7),plus(q[33],-19*rand(j),-7+j*2)],'#f4b28287',1.33)
 }
 function leaf(x,y,rotat,w,h,shade){
  save([x,y],rotat,w/40,h/139)
  let g=lg(-40,42,42,59,...shade)
  svg('M0 -7 C28 15 47 49 32 82 Q25 105 5 139 C-3 127 -39 100 -33 56 Q-31 23 0 -7',g,'#563c2c',1.9)
  svg('M0 -7 C21 19 -20 80 5 139 Q5 80 0 -7','#f9cb655e','#ffdd7cb3',1.5)
  svg('M4 -3 C29 18 46 49 31 82 Q25 105 5 139 M0 125 Q-14 112 -22 103',null,'#ffe891',2.1)
  for(let i=0;i<5;i++){
   let y=i*12+28
   svg('M0 '+y+' q12 -8 17 -18 M-3 '+(y+2)+' q-12 -7 -20 -17',null,'#fccc7272',1.31)
  }
  svg('M-6 110 Q-1 125 4 136 L9 105','#f2c46750')
  restore()
 }
 function dress(a){
  let K=sin(t*3.82),fold=a.wind*.32
  save(U,a.lean)
  svg('M-42 -133 Q-12 -153 28 -142 Q62 -127 52 -92 Q47 -54 41 -15 L55 13 Q8 31 -57 12 Q-38 -22 -46 -53 Q-69 -114 -42 -133Z',lg(-65,-32,58,-114,'#3e3731','#474c33','#687743','#979552','#38462f'),ink,2.8)
  svg('M-36 -110 Q6 -47 -26 -22 Q-27 -54 -57 -103 M-27 -121 Q-3 -76 12 -64 Q19 -83 44 -117 L48 -105 Q10 -66 15 -41','#263330ab')
  svg('M-33 -110 Q2 -87 19 -48 Q24 -69 51 -111 M20 -46 L22 -8 M22 -41 Q39 -55 42 -74 M21 -42 Q4 -42 -3 -63',null,'#edc16eb3',2)
  for(let i=0;i<3;i++)circ([22,-44+9*i],2,sun)
  let pale=['#393d2e','#81804a','#c5ae5d','#f8d67c'],base=['#34392a','#5b6d47','#8d945a','#b39c51'],shadow=['#2b3023','#384d35','#596636','#a97a37']
  for(let i=0;i<6;i++)leaf((i-2.5)*17,-3,(2.5-i)*.326+.115*sin(t*4+i)+fold,52,112+12*sin(i*5+t*3),i%2?pale:shadow)
  for(let i=0;i<5;i++)leaf((i-2)*19,-12,(2-i)*.409+.076*cos(i+t*4.39)+fold,42,87+16*sin(i*5+t*3),i%2?pale:base)
  leaf(16,-17,.226+.112*K+fold,31,83,base)
  svg('M-53 -25 Q-19 -21 43 -32 L48 -12 Q1 -3 -57 -6Z',lg(-59,-6,42,-35,'#391e23','#613623','#a55b2c','#421f1d'),'#382328',2)
  svg('M-53 -25 Q-19 -21 43 -32 M48 -12 Q1 -3 -57 -6',null,honey,1.8)
  oval([18,-20],14,12,'#934d23',sun,2.26);oval([18,-20],8,8,'#604022','#deb36f',1);dust([19,-21],3,.97,true)
  restore()
 }
 function collar(a){
  save(U,a.lean)
  svg('M-54 -160 Q-4 -135 47 -151 Q67 -133 47 -113 Q-19 -106 -67 -130 Q-72 -147 -54 -160',lg(-47,-145,64,-122,'#711b24','#c94239','#ff8762','#af3029'),'#4b1d2b',2)
  svg('M-64 -136 Q-2 -102 53 -133 Q57 -121 47 -110 Q-13 -107 -58 -120Z','#972728','#712427',2)
  svg('M-52 -146 Q-9 -132 43 -138 M-56 -123 Q0 -103 49 -117 M40 -134 Q57 -139 48 -148',null,'#ffb571',2.26)
  star([39,-115],9,.12,.54);restore()
 }
 // Local X points toward the star. Fingers, palms and wrists share two fixed
 // anchors. The near hand uncurls completely before it leaves the shaft.
 function solveArm(a,near){
  let sh=a.B(near?-35:41,-115),anchor=add(a.g,v(a.wa,near?-18:18))
  let uncurl=near?smooth(18.58,18.83):0
  let leave=near?smooth(18.8,19.68):0
  let free=add(sh,[-162-16*a.wind,82+13*sin(3.4*t)])
  let hand=lerp(anchor,free,leave)
  hand=plus(hand,-6*sin(leave*PI),44*sin(leave*PI))
  let d=sub(hand,sh),dist=len(d)
  // Resolve the arm in the projected shoulder / wrist plane. Shorten the
  // projected upper arm at the apex instead of folding the forearm backwards.
  const bend=min((.36+.34*a.rest)*dist,sqrt(max(38,109*109-.25*dist*dist))*(near?.76:.52+.54*a.rest))
  let elbow=add(lerp(sh,hand,near?.49:.48),perp(d,bend*(near?1:1-.86*a.swing)))
  if(near){
   let resting=add(sh,[-79,54+6*sin(3.4*t)])
   elbow=lerp(elbow,plus(resting,0,52*(1-leave)),leave)
   elbow=plus(elbow,-12*sin(leave*PI),29*sin(leave*PI))
  }
  // The forearm approaches the grip from below in the hovering pose.
  // Limit the projected wrist bend as the wand rises after the strike.
  if(!near){
   const forearm=sub(hand,elbow)
   const bearing=ang(forearm),neutral=a.wa+.99
   const reach=mix(bearing,neutral,smooth(18.78,19.56))
   elbow=sub(hand,v(reach,mix(len(forearm),104,smooth(18.78,19.56))))
  }
  let angle=ang(sub(hand,elbow)),wrist=add(hand,v(angle,-11))
  return {sh,hand,wrist,elbow,angle,uncurl,leave}
 }
 function arm(a,near){
  const info=solveArm(a,near),{sh,hand,wrist,elbow,angle}=info
  limb(sh,elbow,16,11.5,!near,-.012)
  limb(elbow,wrist,11.6,7.8,!near,.028)
  circ(elbow,11.6,rg(...plus(elbow,6,-4),22,'#ffdc98',near?'#f7b77b':'#da8e5a','#b76a4e'))
  save(sh,ang(sub(elbow,sh))-PI/2)
  svg('M-19 19 Q-19 -25 2 -18 Q22 -14 21 23 Q2 12 -19 19',lg(-17,0,22,0,'#242823','#53633e','#9a934e','#706330'),'#57342a',1.55)
  svg('M-18 19 Q2 12 21 23 M-12 8 Q3 10 12 13',null,'#f0bd60',1.67);restore()
  save(hand,angle)
  svg('M-24 -9 Q-21 -1 -24 9 L-12 8 Q-5 15 4 10 Q16 1 5 -10 L-10 -8Z',lg(0,-10,0,11,'#ffdf9e','#ffc58a','#dc845e'),'#8f4539',1)
  svg('M-24 -10 Q-19 0 -24 10 L-18 10 Q-13 0 -18 -10Z',lg(0,-10,0,10,'#b66c29','#ffe684','#c8822a','#ffdd76'),ink,1)
  svg('M-22 -9 Q-18 1 -22 9',null,sun,1.5)
  restore()
  return info
 }
 function clasp(a,info,near){
  let {hand,angle,uncurl,leave}=info
  let skin=near?['#ffe4ad','#ffc98c','#ee9d71','#cb7052']:['#ffe3a5','#ffc084','#e89766','#bf6a50']
  const edge='#853b32'
  const flesh=()=>lg(6,-13,-5,16,...skin)
  save(hand,a.wa)
  if(!near){
   // Work with the shaft upright in hand space. The palm enters from the
   // lower left, the finger pads curl in from the right, the thumb sits on top.
   save(U,PI/2)
   svg('M-18 2 Q-10 -10 -2 -12 L6 -11 Q14 -8 11 7 Q10 15 -2 16 Q-10 16 -15 14',lg(-9,-12,0,16,'#ffe8ad','#ffc485','#df885c'),edge,1.1)
   const folds=[
    'M-4 6 Q1 7 8 7 C14 8 11 15 5 15 Q1 15 -3 12Z',
    'M-3 0 Q3 0 10 1 C16 2 13 10 9 10 L-2 8 Q-5 6 -3 0Z',
    'M-3 -6 Q4 -6 11 -5 C17 -4 15 4 10 4 L-3 2Z',
    'M-2 -11 Q5 -12 10 -11 C16 -10 16 -3 11 -2 L-3 -3Z'
   ]
   for(let i=0;i<4;i++){
    let top=6-5.95*i
    svg(folds[i],lg(-2,top+5,13,top,'#b96249','#e69364','#ffbf88','#ffe2a3'),edge,.86)
   }
   // Thenar pad flows into the cuff. Only the tip of the bent thumb
   // overlaps the stacked fingers, leaving the shaft behind the palm.
   svg('M-18 2 C-11 -5 -10 -11 -2 -13 Q4 -15 11 -13 Q15 -12 14 -8 L14 -3 C14 1 9 1 8 -3 L7 -7 Q4 -5 2 -5 C1 1 -5 7 -11 9',lg(-6,-13,1,8,'#fff0bb','#ffcd91','#f5a46f','#eb9366'),edge,1.05)
   svg('M-10 9 Q-5 8 -2 4',null,'#c27251',.9)
   svg('M-4 -10 Q1 -13 9 -11.5',null,'#fff1bf',1.4)
   svg('M10 -5 Q12 -6 13 -5 L13 -2 Q12 -.6 10 -2Z','#ffe2b5')
   svg('M7 -7 Q9 -10 12 -10',null,'#cc7f59',.76)
   restore()
  }else{
   // On the near hand we see the back of the palm and the knuckle line.
   let close=1-uncurl
   if(uncurl>0&&uncurl<1)oval([0,0],11.6,10.3,flesh())
   c.globalAlpha*=close
   if(close>.001){
    svg('M6 -5 C10 -16 19 -12 16 -4 L12 4 L6 5Z',flesh(),edge,1)
    svg('M-14 -5 Q-14 -10 -9 -10 Q-6 -14 -2 -12 Q2 -15 6 -12 Q13 -13 14 -7 L14 2 Q14 8 9 10 Q3 15 -7 12 Q-15 10 -14 -5Z',flesh(),edge,1.1)
    svg('M-8 -10 Q-6 -7 -7 -3 M-1 -12 Q1 -8 0 -4 M6 -12 Q8 -10 7 -4',null,'#b66147',1)
    svg('M-12 -6 Q-11 -9 -9 -8 M-5 -9 L-3 -9.5 M2 -10 L4 -10 M9 -9 L11 -8',null,'#fff1be',1.4)
    svg('M12 -6 Q17 1 12 6 Q7 12 1 9',lg(9,-6,9,10,'#ffd59a','#ffad75','#ef9b6b'),edge,1)
   }
  }
  restore()
  if(!near||uncurl<=0)return
  save(hand,angle)
  c.globalAlpha*=ease(uncurl*1.5)
  // The fingers extend in order, following the wrist away from the handle.
  const extension=.14+.3*uncurl+.56*leave
  svg('M-13 -7 Q-3 -12 11 -9 L17 -3 L15 7 Q8 12 -12 7',lg(0,-10,0,11,...skin),edge,1)
  for(let i=3;i>=0;i--){
   save([9,-7+i*4.6],(-.3+i*.19)*(.72+leave*.34),extension*(.6+.4*ease((uncurl-.08*i)/.7)),1)
   const l=[17,20,17.5,13][i]
   svg('M0 -2.65 Q6 -3.2 '+l+' -1.9 q4 1.6 .1 3.7 Q6 2.7 0 2.6',lg(0,-3,0,3,'#ffdda4','#ffbd84','#df8b60'),edge,.85)
   restore()
  }
  svg('M0 -6 Q6 -12 14 -15 Q19 -14 14 -10 L8 -5',lg(0,-15,0,-5,'#ffd798','#eb935f'),edge,1)
  restore()
 }
 function staff(a,far){
  save(a.g,a.wa)
  svg('M-55 -4.2 L177 -5.3 L177 5.3 L-55 4.2Z',lg(0,-5,0,5,'#572e22','#bb7335','#ffe093','#7b3e24','#391e21'),ink,1.2)
  for(let i of [-51,-42,122,129,142])oval([i,0],3.35,6.36,lg(i-3,-2,i+4,3,'#844021','#ffda75','#652c21'),'#8b4a2f',.92)
  circ([-55,0],5.2,sun)
  restore()
  clasp(a,far,false)
  const near=arm(a,true)
  clasp(a,near,true)
  let k=(a.charge*(1-smooth(18.19,18.38)))
  star(a.tip,36+9*k+1.5*sin(4*t),.09*sin(3*t),1+k*.61)
  soft(a.tip,268,.19+k*.42,'b')
 }
 function character(a){
  for(let i=1;i>=0;i--)for(let j=1;j>=0;j--)wing(a,i,j)
  scarfTail(a,1);scarfTail(a,0)
  leg(a.legs[0],true);leg(a.legs[1],false)
  const far=arm(a,false)
  dress(a)
  limb(a.sh,lerp(a.sh,a.head,.76),21,24,true)
  save(a.head,a.headRot)
  drawHead(c,t,a.blink,a.smile,a.gaze,a.wind)
  restore()
  collar(a)
  staff(a,far)
 }

 // Local coordinates for the two-handed cast. The camera follows the raised hands.
 function camera(T,a=pose(T)){
   let load=smooth(16,17.66,T)-smooth(17.84,18.51,T)
   let k=1.504+.126*load
   let p=plus(lerp([479,993],[505,1073],load),-49*a.swing-28*a.after-32*(smooth(17.9,18.188,T)-smooth(18.2,18.33,T)),19*sin(T*3.8)+44*(smooth(15.75,16.06,T)-smooth(16.06,16.81,T))+101*a.swing-83*a.after)
   return {p,k,tip:add(p,mul(a.tip,k))}
 }
 function orbit(a,front){
   let absorb=smooth(16.03,17.84)-smooth(18.24,18.6)
   for(let i=0;i<253;i++){
    let f=rand(i+99)*TAU+t*1.58,r=257+24*sin(i*28)
    if((sin(f)>0)!==front)continue
    let v=[r*cos(f),.43*r*sin(f)-83*cos(f)-9+35*cos(i)+22*cos(3*t)]
    let b=lerp(v,plus(a.tip,53*cos(2*f),53*sin(f*2)),absorb)
    let fluct=sin(5*t+i)
    dust(b,(.86+2.48*rand(i*7)),(.82+.24*fluct)*(1-.39*absorb),i%21===1)
   }
 }
 function magic(a){
   let {tip,p,k}=cam
   let q=smooth(15.88,17.74)-smooth(17.92,18.20)
   if(q>0){
    // Short, tapering threads spiral into the tip. At the top the
    // last sparks collapse to a single bright point before the sweep.
    const lock=smooth(17.38,17.85)
    soft(tip,325+148*q,q*.64,'b')
    for(let j=0;j<5;j++){
     const phase=rand(j+33)*TAU+t*2.2+q*3.4
     let prev
     for(let i=0;i<42;i++){
      const u=i/41,theta=phase+u*1.57
      const radius=(63+u*u*(248+116*rand(j*9)))*(1-.75*lock)
      const b=add(tip,rot([cos(theta)*radius,sin(theta)*radius*.72],-.63))
      const power=q*(1-lock)*sin(PI*u)
      if(prev&&power>.018){
       c.globalAlpha=power*.52
       line([prev,b],'#ffdf94',2.4*(1-u)+.45)
       c.globalAlpha=1
      }
      if((i+j)%4===1)dust(b,2.8*rand(i+11*j)+.4,power,i%7===0)
      prev=b
     }
    }
    const pulse=lock*(1-smooth(17.86,18.05))
    if(pulse>0){
     save(tip,-.22,pulse)
     c.globalAlpha=.85*pulse
     for(let i=0;i<4;i++){
      const len=i%2?121:214
      svg('M-4 0 Q0 -17 0 -'+len+' Q1 -17 4 0',lg(0,0,0,-len,'#ffffee','#ffe6ad88','#ffe6ad00'))
      c.rotate(PI/2)
     }
     restore()
    }
    for(let i=0;i<508;i++){
      let u=(rand(i*89)+.41*t+q*.53)%1,theta=u*6+rand(7*i+11)*TAU
      let b=add(tip,v(theta,43+(1-u)**2*(172+rand(5*i)*486)*(1-.87*lock)))
      dust(b,1.15+2.12*rand(i*197),sin(u*PI)*q,i%39===1)
    }
   }
   if(t>17.89&&t<18.66){
     let trail=[]
     for(let i=0;i<=112;i++){
      let u=17.894+.356*i/112;if(u>t)break
      let life=(1-smooth(.019,.378,t-u))*smooth(17.94,18.14,u)
      if(life<.01)continue
      let b=camera(u).tip
      if(trail.length){
       let y=trail.at(-1)
       c.save();c.globalAlpha*=life
       for(let [w,s] of [[43,'#ff96243b'],[15,'#ffc4549a'],[5,'#fffec1']])line([y,b],s,w*life)
       soft(y,78,.183,'b');c.restore()
      }
      trail.push(b)
      for(let j=0;j<7;j++){
       let f=i*11+j
       dust(add(b,v(rand(f)*TAU,rand(11*f)*61)),1.58+rand(f*3)*2.6,life,f%25===4)
      }
     }
   }
   if(t<18.25)return
   let hit=camera(18.25).tip,x=t-18.25
   if(x<1.5){
    let u=1-(1-sat(x/1.39))**3
    c.save()
    for(let i=0;i<3;i++){
     c.globalAlpha=sat(1-u)*.83
     oval(hit,30+u*(697+i*80),14+u*(156+i*19),null,white,6*max(.05,1-u),-.14)
    }
    c.restore()
    for(let i=0;i<741;i++){
      let f=sat(x/(.54+1.02*rand(i+42))),dir=v(rand(i)*TAU,114+rand(i*3+18)*716)
      let e=plus(hit,dir[0]*(1-(1-f)**3),dir[1]*(1-(1-f)**3)+169*f*f)
      if(f<.75)line([e,add(e,mul(dir,-.19*(1-f)**5))],'#ffcf687f',1.94*(1-f))
      dust(e,1+rand(i*3+12)*4,1-f,i%23===0)
    }
    soft(hit,1107,1-u)
   }

 }
 function frame(context,time,k0,ox,oy,destination){
  c=context;t=time
  let a=pose(t);cam=camera(t,a)
  let q=smooth(18.25,19.81)
  let p=lerp(plus(mul(cam.p,k0),ox,oy),destination,q)
  p[1]-=100*k0*sin(PI*q)
  c.save();c.lineCap=c.lineJoin='round'
  save(p,0,mix(k0*cam.k,destination[2],q))
  orbit(a,false);character(a);orbit(a,true);restore()
  save([ox,oy],0,k0);magic(a);restore();c.restore()
 }
 frame.impact=()=>camera(18.25).tip
 frame.wandTip=time=>pose(time+27).tip
 frame.elf=(ctx,time,x,y,k,reach=0)=>{
   c=ctx;t=time+27
   let a=pose(t)
   a.blink=Math.max(0,1-Math.abs((time%4.67)-3.3)*9)
   save([x,y],0,k);c.lineJoin=c.lineCap='round'
   orbit(a,false);character(a);orbit(a,true)
   soft(a.tip,220,.55+reach*.4,'g')
   restore()
   return [x+a.tip[0]*k,y+a.tip[1]*k]
 }
 frame.star=(ctx,time,x,y,r)=>{ c=ctx;t=time;star([x,y],r,0) }
 return frame
}
