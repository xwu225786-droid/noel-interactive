// Hand-drawn local portrait at a nominal 184-unit head diameter.
function drawHead(c, t=0, blink=0, smile=.8, gaze=.3, wind=0){
 c.save()
 c.lineJoin=c.lineCap='round'
 const tau=2*Math.PI, {cos,sin}=Math
 const grad=(k,co)=>{co.forEach((x,i)=>k.addColorStop(i/(co.length-1),x));return k}
 const G=(x,y,u,v,...co)=>grad(c.createLinearGradient(x,y,u,v),co)
 const R=(x,y,r,...co)=>grad(c.createRadialGradient(x,y,0,x,y,r),co)
 const fill=(d,f,s,w=1)=>{let p=typeof d==='string'?new Path2D(d):d;if(f){c.fillStyle=f;c.fill(p)}if(s){c.lineWidth=w;c.strokeStyle=s;c.stroke(p)}return p}
 const line=(d,s,w=1)=>fill(d,null,s,w)
 const oval=(x,y,a,b,f,r=0,s,w)=>{let p=new Path2D();p.ellipse(x,y,a,b,r,0,tau);return fill(p,f,s,w)}
 const clip=(p,f)=>{c.save();c.clip(p);f();c.restore()}
 const glow=(x,y,w,h,k)=>{c.save();c.translate(x,y);c.scale(w,h);oval(0,0,1,1,R(0,0,1,k,k.slice(0,7)+'00'));c.restore()}
 const outline='#44232c', dark='#2e1d2d', deep='#361d29', blond='#ce8043', sun='#ffda86'
 const shadowHair=G(-35,73,-57,-62,'#362231','#4f2622','#84432d','#56272d')
 const bob=sin(3.1*t)*3+wind*5
 let seed=307; const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 // Back curls lifted by air.
 const mane=fill('M-48 78 Q-77 95-91 72 C-125 85-151 57-132 39 C-141 23-118 12-112-4 C-110-74-51-91 16-74 C85-71 107-36 97-7 C129 15 117 25 111 31 C106 35 105 44 107 51 C117 77 83 77 73 65 Q25 55-48 78 Z',shadowHair,outline,2.6)
 const curl=(x,y,sz,angle,flip,shade=0)=>{
   c.save();c.translate(x,y);c.rotate(angle);c.scale(sz*flip,sz)
   const main=fill('M-21-33 C-18-22 1-36 16-15 C37 16-5 36-12 10 C-16-6 5-8 5 2 C0-3-9 1-5 7 C1 15 11 7 8-1 C-1-16-29 1-21-33Z',G(15,-26,-7,16,shade?'#efae59':'#ba6134','#92452c','#44212b','#693027'),dark,1.6)
   fill('M-14-28 Q-12-22 0-22 Q15-20 18-7 Q13-16 2-16 Q-11-17-14-28Z','#ffbe6b66')
   line('M-19-27 C-13-10-1-21 8-10 M12-13 C26 4 13 20 2 18 M-10 14Q-7 22 3 22','#ffcc8290',1)
   line('M-17-22 Q-14-16-6-15 M16 6 Q19 2 17-5','#ffdb8d',1.6)
   line('M2 4 C-6 0-9 12 1 13 C19 14 16-8 3-12 C-9-16-19-10-22-24','#421f27aa',1.15)
   c.restore()
 }
 curl(-110,29-bob,1.34,.2+wind*.3,-1)
 curl(-120,56-bob,1.23,.68+wind*.08,-1)
 curl(-91,66-bob*.46,1.56,-.38+wind*.16,-1)
 curl(-63,69,1.17,.5,-1)
 curl(95,55-bob,1.03,.32,1,1)
 curl(102,17-bob,.91,-.28,1,1)
 line(`M-92 29 C-143 ${45-bob}-157 ${16-bob}-140 ${17-bob} C-131 ${17-bob}-135 ${27-bob}-141 ${24-bob}`,'#e1a278',1.2)
 line(`M-94 54C-111 ${89-bob}-162 ${72-bob}-144 ${53-bob} M85 65 C121 81 137 42 114 34`,'#c9854d',1.2)
 // The long, tapered ear has a thin backlit edge.
 fill('M-31 27 C-67 10-92 19-135 2 Q-109 51-54 55 Q-33 69-31 27',G(-118,15,-62,54,'#ffe3a6','#ea975e','#ffc98c','#c77456'),outline,2.35)
 fill('M-48 35 C-73 19-98 26-120 13 Q-92 42-81 41 C-64 40-72 61-52 49 C-47 45-47 43-48 35',G(-70,27,-75,50,'#994039','#ec815d','#ffca85'))
 line('M-128 9 Q-97 21-81 20 Q-74 19-53 26 M-116 27 Q-91 49-64 52','#ffdda9',1.7)
 line('M-85 31 C-61 32-79 46-56 42','#904135',1.65)
 oval(-64,52,4,4,R(-63,50,6,'#fffad3','#efb457','#77362b'),0,'#98454a',.8)
 // Cheek contour: a slightly turned face, high forehead, soft chin.
 let face=fill('M-49 37 C-47 6-54-15-29-46 C-5-77 65-73 81-44 Q89-30 87-14 C88-4 94 7 91 16 C94 22 98 31 96 42 Q94 63 68 83 C56 94 45 94 34 92 Q11 88-18 71 Q-46 61-49 37Z',R(74,17,127,'#ffdcac','#ffd79f','#f0a271','#bd6959'),outline,2.2)
 clip(face,()=>{
   glow(-43,0,53,65,'#84383cd5');glow(13,-25,70,39,'#b4484177')
   glow(49,89,58,23,'#f49062a8')
   glow(27,35,45,29,'#e8654ea7');glow(17,38,33,20,'#f4634c8d')
   glow(93,31,22,21,'#ed705494');glow(50,70,31,22,'#dc5a444c')
   glow(43,19,33,27,'#fff8d66e')
   line('M82-22 Q84-11 88-3 M90 18 Q102 59 62 84','#ffefb4',4.4)
   line('M-13 71 Q12 87 43 91','#f8c383',1.86)
   for(let i=0;i<23;i++){
      const x=i<19?4+rng()*42:79+rng()*16,y=28+rng()*13
      oval(x,y,rng()*.84+.51,.9,'#a74c367f')
   }
   for(let i=0;i<13;i++)line('M'+(7+i*1.6)+' 31l-3 5','#b3393036',.89)
 })
 const closed=Math.max(0,Math.min(1,blink))
 const focus=Math.sin(t*2.63)*.35
 function eye(x,y,side){
  c.save();c.translate(x,y);c.rotate(-.1);c.scale(side?.68:1,side?.89:1)
  glow(0,-8,30,24,'#b5544090')
  // eyelid motion and iris stay clipped to the outer lash line
  const up=-20+closed*37, down=19-closed*7
  const outlinePath=`M-18 6C-16 ${up+1} 9 ${up-11} 16 2 Q16 ${down} -2 ${down*.77} Q-13 ${down*.7}-18 6Z`
  const lash=closed<.80?fill(outlinePath,G(0,-14,3,18,'#e5b283','#fffcdf','#fff6d6')):null
  if(lash)clip(lash,()=>{
    const xx=4+focus+2*sin(t*1.3),yy=-1-4*gaze
    oval(xx,yy,11.1,14.6,G(0,-8,-1,12,'#2c1921','#6d3021','#cd7a26'),0,'#512321',1.35)
    for(let i=0;i<20;i++){let a=tau*i/20
     line(`M${xx+7*cos(a)} ${yy+8*sin(a)}l${3*cos(a)} ${5*sin(a)}`,'#f8c75a6b',.65)
    }
    oval(xx+.4,yy-.9,7.5,10.3,'#281623')
    glow(xx,yy+10,8,4,'#ffc54890')
    oval(xx+3.5,yy-6,3.6,3.6,'#fff8e7')
    oval(xx-4.7,yy+4,1.67,1.67,'#ffebb7')
    line('M-22-8 Q3-24 18-3','#6a38244a',7)
  })
  const lid=closed>.81?'M-18 5 C-15 16 9 16 16 2':`M-18 6C-16 ${up+1} 9 ${up-11} 16 2`
  line(lid,dark,3.6)
  if(closed<.8){
    line('M-12 11 Q4 19 13 9','#854737ab',1.24)
    line(`M-17 ${up*.63-1} Q-10 ${up-6} 5 ${up*.91-2}`,'#a351364d',1.21)
    if(!side)line('M-15 9 Q-19 13-21 12 M-12 10 Q-15 14-18 14','#763027',.89)
  }
  c.save()
  if(side)c.scale(-1,1)
  c.translate(-16,closed*5)
  fill('M2 3 Q-3 4-9-3 Q-6-2-1-2 Q-5-3-8-9 Q-3-5 4-7Z',dark)
  c.restore()
  c.restore()
 }
 eye(78,3,true);eye(26,8,false)
 // Brows rotate as the spell intensifies.
 c.save();c.translate(18,-21-smile*4+closed*4);c.rotate((1-smile)*.26)
 fill('M-22 8 Q-12-7 5-6 Q21-5 21-1 Q21 1 9 0 Q-7-3-22 8Z',nut())
 c.restore()
 function nut(){return G(12,-4,8,4,'#55252d','#713027')}
 fill(`M66 ${-26-smile*2} Q80 -36 87 -23 Q80 -28 69 -20 Q65 -18 66 ${-26-smile*2}Z`,'#6b3128')
 // Nose and lips.
 glow(65,29,17,12,'#df694ead')
 fill('M67 14 Q69 21 77 23 C85 26 77 33 69 34 Q60 35 56 29Z',G(71,19,68,34,'#ffd39a','#ffab72','#d86b4e'))
 line('M71 21 Q85 24 76 31 M58 30 Q58 32 62 33','#a24936',1.34)
 oval(71,25,3.5,1.7,'#ffe3a0',.3)
 oval(63,32,2.31,.86,'#a94735',.27)
 c.save();c.translate(54,53);c.rotate(-.16)
 const opening=Math.min(1,Math.max(0,(smile-.25)/.58))
 c.scale(.67+.33*smile,.39+.61*opening)
 let opacity=c.globalAlpha
 if(opening>0){
 c.globalAlpha=opening*opacity
 glow(0,15,29,14,'#bb4d3d83')
 const mouth=fill('M-22-5 Q-2 2 21-6 C15 21-4 27-22-5Z','#571e28','#77322b',1.8)
 clip(mouth,()=>{
    oval(4,20,17,11,G(0,9,0,19,'#d86453','#fc9d73'))
    fill('M-22-8 L19-12 L18-1 Q2 8-14 2Z','#ffebcc')
    line('M-14 2 Q0 8 18-1','#ebc699',1.35)
 })
 line('M-25-2 Q-25-7-20-8 M21-5Q18-7 19-8','#a3362f',1.14)
 line('M-8 13 Q0 21 9 14','#ee7857',2.4)
 oval(2,17,4,1.3,'#ffcb91')
 }if(opening<1){
  c.globalAlpha=opacity*(1-opening)
  line('M-23-3 Q2 7 19-2','#842f2e',3.17)
  line('M-10 4 Q1 10 10 4','#f18a68',2.37)
  line('M-3 8 Q1 10 5 8','#ffdd9e',2.34)
 }
 c.restore()
 // A large swept fringe with fine strokes and stray lashes of light.
 const fringe=fill('M-102 4 Q-115-74-69-97 C-36-117 40-122 75-80 C82-80 108-69 110-40 Q112-24 99-21 Q79-25 68-50 C41-53 35-28 16-28 C-21-32 9-3-25 8 C-16 44-46 48-62 27 Q-80 21-102 4Z',G(64,-106,-38,14,'#50272f','#a74e2b','#663226','#321e2d'),outline,2.2)
 line('M-91 4 Q-95-91-5-93 M-52-11 Q-55-78 63-76 M-12-19 Q-1-58 33-63','#d6894d',1.3)
 // Cap behind the loose front curls.
 const tipY=-74-27*wind+7*sin(t*3.7),tipX=-175-7*wind+3*cos(t*3.7)
 const cap=fill(`M-101 0 C-120-34-110-61-104-88 Q-137-92 ${tipX} ${tipY} C-148 ${tipY-44} -73-157 -10-140 C21-137 54-113 67-86 C11-88-71-31-101 0Z`,G(-33,-145,-55,-35,'#ed7561','#c03537','#8b1b31','#581e34'),outline,2.4)
 clip(cap,()=>{
   fill('M-124-91 Q-99-93-91-107 Q-89-92-110-75 Q-98-86-82-78 Q-104-69-112-41Z','#48192985')
   fill('M-112-104 C-116-122-39-141-26-133 Q-50-124-47-114 Q-44-13-112-104','#e4533528')
   line('M-141-101 Q-125-117-95-118 M-111-99Q-71-105-72-128 Q-80-112-89-109 M-103-62 Q-98-81-82-79 M-42-137 Q-1-142 15-124','#ffb07085',2.8)
   line('M-99-125 Q-38-155-1-129 M-103-100 Q-78-102-75-108 M-105-53 C-90-97-47-107-38-136','#ffa67077',1.24)
   line('M-106-23 Q-66-86 50-104','#f7bc6c',1.3)
   for(let j=0;j<8;j++){
     let x=-89+j*16,y=-52-11*j+0.528*j*j
     line(`M${x} ${y} q7 22 16-11`,'#ffd29080',1.18)
   }
   for(let i=0;i<135;i++) {
      let x=-140+190*rng(),y=-145+119*rng()
      line('M'+x+' '+y+'l3 -5',i%2?'#ffc26a38':'#3608222e',.78)
   }
 })
 line('M-121-118 Q-21-171 25-125','#f6b27e',1.82)
 // Star embroidered in gold.
 c.save();c.translate(-58,-103);c.rotate(-.18)
 for(let i=0;i<6;i++){c.rotate(Math.PI/3);fill('M0 0L-1.5-7 L0-15 L1.5-7Z',sun)
 line('M0-5l-4-4 M0-5l4-4',sun,1.23)}
 oval(0,0,2.4,2.4,'#ffedb6');c.restore()
 const brocade=(x,y,r)=>{
  c.save();c.translate(x,y)
  oval(0,0,r,r,R(r*.46,-r*.47,r*1.43,'#fff9d9','#f7e0b6','#b68d84'),0,'#eccb9f',.74)
  for(let i=0;i<65;i++){let a=rng()*tau,dy=r*(.52+.47*rng()),len=.7+r*.17*rng()
    let vx=cos(a),vy=sin(a)
    line('M'+(vx*dy)+' '+(vy*dy)+'q'+(len*vx)+' '+(len*vy)+' '+(len*vx+1)+' '+(len*vy-2),i%3?'#fff4cecc':'#9b766749',.89)
  }
  c.restore()
 }
 brocade(tipX,tipY,18.6)
 const stripe='M-101-8Q-93-53-12-83Q19-98 58-89'
 line(stripe,'#702833',31)
 line(stripe,G(-108,0,-14,-96,'#b78676','#d9b99f','#ffe4bc'),27)
 for(let i=0;i<=24;i++){
   let u=i/24;let x=-103+162*u, y=-8-87*Math.pow(Math.sin(u*1.86),.72)
   if(i===0)y=-10
   let r=9.7+3*rng()
   oval(x,y,r,r+3,R(x-1,y-6,r*1.87,'#fff2d8','#f8d8ad','#c69b86'),.41)
   for(let j=0;j<10;j++){
    let v=x-6+rng()*15,h=y-5+(rng()-.5)*9;line('M'+v+' '+h+'q2 -4 6 -5','#fff7dbb9',1.08)
   }
 }
 // Shape the upper curls as large curved ribbons with reflected highlights.
 curl(-59,17,1.55,-.29,-1)
 curl(-31,25,1.15,-.18,-1)
 fill('M-87 8C-54 3-76-30-25-65C-12-74-7-98 21-104 C44-109 64-95 61-71 C52-50 35-46 24-42 C-8-30 2-6-15 6 C-43 25-44 5-87 8Z',G(-34,-73,25,-40,'#b46638','#924732','#703429','#4a2225'),dark,2.22)
 fill('M-71 8C-35-5-80-26-17-62 Q-35-43-47-11 Q-56 5-71 8Z','#f69e5255')
 line('M45-53 C68-62 81-34 93-35 Q99-35 101-39','#f29f59',1.1)
 line('M40-43 Q55-56 69-43 M73-40 Q85-28 95-30','#9f5638',2.65)
 line('M87-48 Q99-41 102-32 Q103-20 91-13',outline,1.14)
 fill('M-22-9 Q-39-16-18-49 Q-36-31-32-15 Q-30-10-22-9Z','#ffc26175')
 line('M-69 7C-34-7-72-27-26-58 C-4-74 4-118 42-96 M-73 2 Q-62-1-61-15 M-20-2 C-38 1-36-27-7-59','#f5ab5b',1.52)
 line('M-39 5 C-58-10-30-52-4-69 M-11 1 C-19-34-4-48 27-67 M-18-11 Q-24-35 23-70 M-59 6Q-24 20-13-8','#451d29',1.9)
 line('M-55 1 Q-66-17-33-50 M-17-42 Q-25-26-21-22','#ecaa6d',1)
 // Forelock with a little turned-up end.
 fill('M-6-61 C-5-104 47-125 79-93 Q94-77 102-74 C129-73 122-97 109-88 Q123-108 136-86 C151-54 105-37 89-45 C76-51 72-65 54-64 C39-61 21-38 22-55 Q22-60 27-61 Q23-54 32-59 C32-78 6-77-6-61Z',G(108,-95,89,-45,'#623124','#a55a32','#753a25','#42202a'),dark,2.06)
 line('M-1-80 Q31-126 72-94 C91-73 99-56 127-75 M105-47 Q128-47 133-68 M19-84 Q32-92 54-81','#e79448',2.14)
 line('M1-81 Q38-121 72-93 M55-89 Q70-86 78-73 M89-58 Q118-45 130-69 M110-88 C124-106 148-78 126-58','#ffe09b',1.16)
 line('M-14-51 C7-117 66-85 65-70 M24-79 Q50-86 63-73 C83-48 91-47 103-50 M114-80Q130-84 119-91','#4a2026',1.72)
 fill('M-2-57 Q8-90 48-78 Q71-67 53-51 C39-35 24-45 31-54 Q33-49 38-53 C52-67 11-68 2-50',G(7,-78,19,-45,'#ae6331','#73321e','#402025'),outline,1.9)
 line('M13-71 Q38-83 50-70 C62-62 51-48 40-46 M47-52 Q51-57 51-60','#f6ac5a',1.26)
 line('M10-67 Q33-79 43-72 M41-65Q50-60 39-53','#d67741',2.02)
 line('M45-46 Q24-36 31-55 M47-71 C61-65 50-52 48-51','#ffc268',.9)
 line('M-53 22 C-72 48-37 69-30 48 Q-28 44-36 47 Q-41 47-38 51',outline,2)
 line('M-53 31 Q-57 56-38 52 M-41 43 Q-26 53-14 34','#d28653',1.4)
 line('M-41-2 Q-78 14-48 35 M-16 16 C-7 34-26 56-38 42','#eca566',.85)
 // Fine silhouette hair.
 line(`M-118 14 C-113-6-87 4-96-21 M-97-20Q-105 9-80 13 M29-98 C47 ${-127-bob*.3} 79 -110 84-93 M104-62 C158 -47 145 -103 123-100 M112-50 Q136-50 128-25`,'#e7a76dbf',.89)
 c.restore()
}
