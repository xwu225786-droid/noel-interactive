/*
 * Christmas fir, drawn from curved evergreen sprigs. Coordinates in this layer
 * are relative to the tree topper. All textures are generated in memory.
 */
var drawTree = (() => {
  const {cos, sin, max, min, PI, sqrt, pow} = Math, tau = PI * 2
  let seed = 7351
  const rand = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296)
  const range = (a, b) => a + rand() * (b - a)
  const pick = a => a[Math.floor(rand() * a.length)]
  const ease = u => (u = max(0, min(1, u)), u*u*(3-2*u))
  const fade = (a,b,x) => ease((x-a)/(b-a))
  function gradient(g, colors) {
    colors.forEach((s,i) => g.addColorStop(i / (colors.length - 1), s))
    return g
  }
  const linear = (c,x,y,u,v,...colors) => gradient(c.createLinearGradient(x,y,u,v),colors)
  function radial(c,x,y,r,...colors) {
    return gradient(c.createRadialGradient(x,y,0,x,y,r),colors)
  }
  function line(c,x,y,u,v,color,width) {
    c.beginPath(); c.moveTo(x,y); c.lineTo(u,v); c.strokeStyle=color; c.lineWidth=width; c.stroke()
  }
  function oval(c,x,y,w,h,color) {
    c.beginPath(); c.ellipse(x,y,w,h,0,0,tau); c.fillStyle=color; c.fill()
  }
  function path(c,data,color,stroke,width=1) {
    const p = new Path2D(data)
    if (color) { c.fillStyle=color; c.fill(p) }
    if (stroke) { c.strokeStyle=stroke; c.lineWidth=width; c.stroke(p) }
  }
  function wash(c,x,y,r,rgb) {
    c.fillStyle=radial(c,x,y,r,rgb+'b0',rgb+'48',rgb+'0e',rgb+'00')
    c.fillRect(x-r,y-r,2*r,2*r)
  }
  const darks=['#0e2027','#122625','#16302e','#172720','#283424','#1b2c2c','#102630']
  const mid=['#193732','#233e37','#243c27','#33492d','#2b4743','#284236','#304334']
  const light=['#457065','#637244','#576741','#757744','#385657','#44563b','#6f743e']
  const gold=['#a48c45','#d0a856','#edcc77','#b68a3e']
  const ice=['#778c9a','#95a39f','#c0c5c3','#f4e8d4']
  const white=['#f9efe1','#fff2d9','#ffeace','#fffaec']
  // A tapered crown of thin needles, following a pencil-thin spine.
  function sprig(c,x,y,sx,sy,width,shine) {
    let length=sqrt(sx*sx+sy*sy), nx=-sy/length, ny=sx/length
    let count=9+Math.floor(length*.14)
    line(c,x,y,x+sx,y+sy,pick(darks),width*.25)
    for (let i=0;i<count;i++) {
      let u=i/count, qx=x+sx*u, qy=y+sy*u
      for (const sign of [-1,1]) {
        let w=sign*width*(1-.50*u)*range(.4,1.1)
        let len=range(.23,.48), a=qx+nx*w+sx*len, b=qy+ny*w+sy*len
        const t=rand()
        let pal= t<.18 ? darks : t<.83-shine*.42? mid : t<.996-shine*.039? light : gold
        line(c,qx,qy,a,b,pick(pal),range(.5,1.62))
        if (shine>.6 && rand()<.12) line(c,a,b,a+sx*.09,b+sy*.09,pick(gold),.76)
      }
    }
  }
  function bough(c,x,y,w,h,depth,size,snowy) {
    const swing=range(0,1)
    function pt(t) {
      let u=1-t
      return [x+w*(t*.75+t*t*.25), y+h*(t*t*(3-2*t)*.66+.34*t)+swing*27*size*sin(PI*t)*t + depth*size*16*t]
    }
    const num=Math.round((Math.abs(w)+h)*.058)+4
    let tip=pt(1)
    c.beginPath();c.moveTo(x-6,y)
    c.bezierCurveTo(x+w*.3,y+h*.44,x+w*.59,tip[1]+8,tip[0],tip[1])
    c.quadraticCurveTo(x+w*.60,tip[1]+16,x-w*.25,y+h*.6)
    c.closePath()
    c.fillStyle=linear(c,0,y,0,tip[1]+40,'#1e292ceb','#102322ed','#183129d9','#182d25bc');c.fill()
    let side=w>=0?1:-1
    for(let pass=0;pass<2;pass++) for(let j=0;j<num;j++) {
      let t=.06+.92*(j+rand()*.85)/num
      let [a,b]=pt(t)
      let p=pow(t,.75)
      let length=size*range(19,48)*(1-p*.42)
      let dx=side*length*(pass?range(.26,1.1):range(-.5,.66))
      let dy=length*(pass?range(-.18,.93):range(.61,1.35))
      b+=range(-4,10)*size
      sprig(c,a,b,dx,dy,size*range(5,11),pass?.14+.8*t:.02)
    }
    // Scalloped caps of snow. The underside reflects the night sky.
    if(snowy && Math.abs(w)>.27*h) {
      let start=range(.40,.70)
      const hills=[]
      let count=Math.max(4,Math.round(Math.abs(w)*(1-start)*.115))
      for(let j=0;j<=count;j++) {
        let u=j/count, f=.18+sin(PI*u)*.82
        let [a,b]=pt(start+(1-start)*u)
        hills.push([a,b,f*range(5,16)*size])
      }
      function cap(color,lift,thick) {
        c.beginPath()
        for(let j=0;j<=count;j++) {
          let [a,b,r]=hills[j]
          if (!j) c.moveTo(a,b-lift)
          else {
            let [z,v,rr]=hills[j-1]
            c.quadraticCurveTo((a+z)*.5,(v+b)*.5-(r+rr)*thick*.85-lift,a,b-r*thick-lift)
          }
        }
        for(let j=count;j>0;j--) {
          let [a,b,r]=hills[j], [z,v,rr]=hills[j-1]
          c.quadraticCurveTo((a+z)*.5,(v+b)*.5+r*.92-lift,z,v-lift)
        }
        c.closePath();c.fillStyle=color;c.fill()
      }
      cap('#293f51d4',-6*size,1.56)
      cap(linear(c,tip[0],tip[1],x,y,'#a7b1c9','#626d80','#364450'),-2*size,1.08)
      cap(linear(c,x,y,tip[0],tip[1],'#708ca6','#adc0d3','#ffeace'),2*size,.83)
      let prev=hills[0]
      for(let [a,b,r] of hills){
        let [z,v,rr]=prev;prev=[a,b,r]
        line(c,z,v-rr-2,a,b-r-2,pick(white),range(.7,2.3))
        for(let n=0;n<7;n++)oval(c,a+range(-9,9),b+range(-1,9),range(.44,1.8),range(.4,1.55),pick(ice))
      }
    }
  }
  let layers=[],decorations=[],lamps=[], packagedGround=null
  function tier(i,makeCanvas) {
    seed=810+i*485
    const top=72+i*84, width=25+i*36, size=.57+i*.046
    const h=92+8*i
    const sx=width+66, sy=h+124
    const quality= i<6?1.95:1.4
    const tex=makeCanvas(Math.ceil(2*sx*quality),Math.ceil(sy*quality))
    let c=tex.getContext('2d')
    c.scale(quality,quality);c.translate(sx,26)
    c.lineCap='round';c.lineJoin='round'
    let p='M0 -6 Q '+(-width*.35)+' '+h*.34+' '+(-width*.9)+' '+h+' Q 0 '+h*1.15+' '+(width*.9)+' '+h+' Q '+(width*.39)+' '+h*.34+' 0 -6'
    path(c,p,linear(c,0,0,0,h*1.27,'#192527','#0b1c23','#112623','#1c2e28'))
    const count=3+Math.ceil(i*.53)
    for(let j=0;j<count;j++) {
      for(let side of [-1,1]) {
        const f=j/count, w=(width*range(.935,1.035)+range(-4,2))*(1-f)
        const start=range(-4,10)
        const len=h*range(.81,1.01)+f*14
        bough(c,side*width*(1-f)*range(.0,.22),start,(w*.93)*side,len,f,size,(j===0&&i!==3)||rand()<.37)
      }
    }
    // Pronounced foreground shoots veil each bough joint.
    for(let n=0;n<Math.max(15,i*5);n++){
      let px=range(-1,1), q=range(.29,1.12)
      let y=h*q-10
      let dx=px*range(2,20)+range(-5,5), dy=range(13,35)*size
      sprig(c,px*(13+i*3)*q,y,dx,dy,range(6,12)*size,.065+.26*q)
    }
    if(i<3) {
      for(let j=0;j<8;j++) {
        sprig(c,0,range(4,47),range(-22,22),range(16,37),6,.62)
      }
    }
    // small warm flecks on the branch tips, with brighter bulbs animated later
    for(let k=0;k<40+i*14;k++) {
      const y=h*range(.41,1.16)
      const x=width*range(-.95,.95)*min(1,y/h*1.09)
      let r=range(.34,1.33)
      if(k%17===0) {
        lamps.push({x,y:y+top,r:range(.62,1.29),ph:rand()*tau,delay:i*.34+range(.12,.49),i})
        wash(c,x,y,range(10,24),'#ffa121')
      }
      oval(c,x,y,r,r,pick(gold))
    }
    layers.push({tex,sx,sy,top})
  }
  const ruby=['#570f21','#b72a20','#f24a2b','#ffb263']
  const honey=['#682b19','#bd7516','#f4b94f','#fff2b7']
  const paper=[
    ['#771e22','#be2627','#ed5641','#ff9a6a'],
    ['#8c5424','#e6ab5c','#ffd38c','#fff7d5'],
    ['#0d3436','#1a5551','#2f8371','#89b793'],
    ['#792425','#aa1820','#cf3534','#ec7b4e']
  ]
  function bow(c,pal=ruby) {
    const [deep,main,lite,edge]=pal
    const w=linear(c,0,-21,0,22,lite,edge,main,deep)
    const ribbon=linear(c,0,0,0,37,deep,main,lite,main)
    for(let j of [-1,1]) {
      c.save(); c.scale(j,1)
      if(j===1)c.rotate(.09)
      path(c,'M1 1 Q14 13 21 28 L29 25 L28 34 Q18 41 0 5Z',ribbon,deep,.75)
      path(c,'M2 2 Q16 20 24 30 L28 29 L24 31 Q14 24 2 2',edge)
      path(c,'M1 -1 C27 -31 41 -19 32 -4 Q26 7 6 3 Z',w,deep,1)
      path(c,'M7 -1 Q18 -12 27 -11 Q36 -8 30 -3 Q20 2 7 -1',deep)
      path(c,'M4 -1 Q21 -14 27 -11 Q16 -9 4 -1',main)
      path(c,'M2 0 Q23 -22 29 -18 Q18 -17 2 0 M5 2 Q27 7 31 -3 Q23 5 5 2',edge)
      c.restore()
    }
    oval(c,.7,1,7.2,7.4,deep)
    oval(c,0,0,6,7,radial(c,-2,-4,12,edge,lite,main,deep))
    line(c,-3,-4,-2,3,edge,.95)
  }
  function present(c,id,open=0) {
    const [dark,main,lite,edge]=paper[id%4]
    const ribbon=(id%4===1||id%4===2)?ruby:honey
    const ribbonGrad=linear(c,0,-31,0,20,...ribbon.slice().reverse())
    path(c,'M -26 -15 L28 -18 L28 19 L-12 25 L-26 18Z',linear(c,0,-16,0,24,dark,main,lite,main),'#481d25',1.4)
    path(c,'M-26 -17 L-12 -12 L-12 25 L-26 18Z',dark)
    path(c,'M-26 -14 L-12 -8 L28 -15 L28 -7 L-12 -1 L-26 -7Z','#3b071e73')
    if(id%2===1){
      for(let j=0;j<4;j++)for(let k=0;k<5;k++)oval(c,-8+k*8+(j%2)*1.6,3+j*5.8-k*.89,.8,.85,edge)
    }else {
      for(let j=0;j<4;j++)line(c,-6+j*10,0,-6+j*10,24-j*1.6,main,1)
    }
    path(c,'M3 -8 L12 -10 L12 22 L3 23Z',linear(c,3,0,12,0,...ribbon))
    line(c,3,-6,3,22,ribbon[3],.8)
    path(c,'M-22 -12 L-17 -10 L-17 22 L-22 19Z',ribbon[1])
    c.save();c.translate(-open*9,-open*33);c.rotate(-open*.25)
    path(c,'M-28 -22 L-11 -15 L30 -22 L30 -12 L-11 -5 L-28 -13Z',linear(c,-28,-19,23,-19,dark,lite,main,lite),'#651716',.75)
    path(c,'M-28 -22 L12 -28 L30 -22 L-11 -15Z',linear(c,-10,-27,0,-16,edge,lite),edge,.7)
    path(c,'M-12 -25 L-3 -26 L12 -19 L12 -9 L3 -7.4 L3 -17Z',ribbonGrad)
    path(c,'M-22 -9 L-22 -19 L18 -26 L24 -24 L-16 -17 L-16 -7Z',ribbonGrad)
    path(c,'M-11 -5 L-11 -15 L30 -22 M-11 24 L26 19',null,edge,.95)
    path(c,'M-26 -13 L-11 -5 L28 -11 L28 18 L-11 25 L-26 18Z',linear(c,0,-11,0,25,'#24122266','#3b162600','#43222d3b'))
    path(c,'M-11 -5 L-11 24 M-26 -15 L-26 17 M28 -11 L28 19',null,'#fff6cc80',.64)
    c.save(); c.translate(0,-24); c.scale(.65,.59); bow(c,ribbon);c.restore();c.restore()
  }
  function ornament(c,pal) {
    const [deep,main,lite,edge]=pal
    path(c,'M-4 -17 L-4 -22 L4 -22 L4 -17',linear(c,-4,0,4,0,...honey))
    oval(c,0,0,18,18,radial(c,-6,-10,31,edge,lite,main,deep,'#daa057'))
    path(c,'M-16 -1 Q-3 -8 8 -4 Q13 -3 17 -1 C10 1 2 0 -14 3Z','#fff2c540')
    path(c,'M-15 6 Q-1 24 14 6 Q-2 20 -15 6',edge)
    path(c,'M-16 0 Q-14 -12 -3 -16 Q-12 -10 -16 0',edge)
    oval(c,-5,-10,3.3,2.8,'#fff6ce')
    oval(c,-9,-6,1.75,1.25,'#fff3d0')
    oval(c,15,0,1,2,'#ffecbf')
  }
  function setup(makeCanvas) {
    for(let i=0;i<11;i++)tier(i,makeCanvas)
    seed=708
    function add(x,y,type,scale,id,rotation=range(-.19,.19)) {
      decorations.push({x,y,type,scale,id,rotation,phase:rand()*tau})
    }
    // Selected landmarks, asymmetric by design. Small pendants fill in the gaps.
    for(let [x,y,r] of [[0,218,.89],[-56,528,1.19],[86,752,.98],[-17,953,1.36],[197,930,.82],[-205,847,.75]])add(x,y,'bow',r,0)
    for(let [x,y,r,id] of [[-52,364,.79,0],[72,426,.75,1],[6,464,.84,2],[-128,598,1.03,3],[139,626,.92,0],[-47,684,.94,1],[192,795,1.02,0],[-169,752,.94,2],[-231,971,1.04,0],[257,1039,1.08,1],[-133,1044,1.13,1],[153,1054,1.11,2]])add(x,y,'gift',r,id)
    for(let n=0;n<107;n++){
      const y=range(174,1112)
      const radius=.32*(y-153)
      const x=range(-radius,radius),size=range(.52,1.05)*(.64+y/2048)
      if(decorations.some(o=>Math.hypot(o.x-x,o.y-y)<26*size+(o.type==='glass'?26:47)*o.scale))continue
      add(x,y,'glass',size,n%3,0)
    }
    const shapes=new Map()
    for(let o of decorations){
      const key=o.type+o.id
      if(!shapes.has(key)){
        const tex=makeCanvas(236,264)
        const c=tex.getContext('2d')
        c.translate(118,132);c.scale(2.5,2.5)
        c.lineCap='round';c.lineJoin='round'
        if(o.type==='bow') bow(c)
        if(o.type==='gift') present(c,o.id)
        if(o.type==='glass') ornament(c,o.id===0?honey:ruby)
        shapes.set(key,tex)
      }
      o.tex=shapes.get(key)
    }
  }
  function ground(c,t) {
    const s=fade(22.35,23.72,t)
    if(s===0)return
    c.save()
    c.globalAlpha*=s
    c.translate(0,1220); c.scale(s,s)
    // A low, feathered pool of lit snow leaves the horizon to the background.
    c.save()
    c.scale(1,.19)
    c.fillStyle=radial(c,0,0,488,'#f7d9b7','#c9bccc','#8886a1d5','#7281a600')
    c.fillRect(-490,-490,980,980)
    c.restore()
    const bark=linear(c,-36,0,36,0,'#5c3831','#35262a','#835031','#6c3820','#382327')
    path(c,'M-35 -242 L31 -242 Q28 -29 49 -10 Q0 5 -56 -10 Q-30 -34 -35 -242Z',bark)
    path(c,'M-18 -14 Q-6 -61 -12 -116 M23 -95 Q28 -20 37 -15 M-26 -86 Q-30 -16 -40 -14',null,'#e39e6060',3)
    for(let [x,y,r,id,angle] of [[-278,-21,1.72,3,.07],[-192,-26,2.37,1,-.07],[-80,-23,1.66,0,.02],[63,-34,2.19,3,.07],[185,-25,2.26,2,-.05],[296,-11,1.87,0,-.09],[-329,-2,1.38,1,-.04],[-233,12,1.48,0,.05],[-120,16,1.93,2,-.02],[-24,20,1.26,1,-.06],[109,18,1.74,1,.04],[240,17,1.41,0,.06]]) {
      const f=fade(22.44+Math.abs(x)/610,23.12+Math.abs(x)/610,t)
      if(f<=0)continue
      c.save()
      c.translate(x,y+25*r)
      c.scale(r*f,r*f)
      c.rotate(angle)
      oval(c,0,0,35,5,'#1122359e')
      c.translate(0,-25)
      present(c,id)
      c.restore()
    }
    c.restore()
  }
  function drawTree(c,t,makeCanvas) {
    if(t<=18.55)return
    if(layers.length===0)setup(makeCanvas)
    c.save()
    if(t>23.78) {
      if(!packagedGround) {
        packagedGround=makeCanvas(1500,405)
        const g=packagedGround.getContext('2d')
        g.scale(1.5,1.5);g.translate(500,-1020)
        ground(g,t)
      }
      c.drawImage(packagedGround,-500,1020,1000,270)
    }else ground(c,t)
    for(let i=10;i>=0;i--) {
      const {tex,sx,sy,top}=layers[i]
      const u=t-18.63-i*.346
      if(u<=0) continue
      const f=fade(0,1.05,u), h=fade(0,.96,u)
      const swell=1+.069*sin((u-.52)*4.41)*(1-fade(.6,1.66,u))
      c.save(); c.translate(0,top)
      c.globalAlpha*=fade(0,.28,u)
      c.scale(f*swell,h)
      c.drawImage(tex,-sx,-26,2*sx,sy)
      c.restore()
    }
    for(const o of decorations) {
      const u=t-19.05-(o.y-90)*.00359
      if(u<0)continue
      let size=o.scale*fade(.02,.43,u)*(1+.12*sin(10*(u-.257))*(1-fade(.34,.89,u)))
      if(size<.001)continue
      const amplitude=o.type==='bow'?.01:.069
      const pendulum=sin(t*2.63+o.phase)*(amplitude+.32*(1-fade(.04,1.5,u)))
      c.save()
      c.translate(o.x*fade(-.46,.35,u),o.y-29*o.scale)
      c.rotate(pendulum)
      c.scale(size,size)
      if(o.type!=='bow') {
        line(c,0,-16,0,22,'#ffdf86',.93)
        line(c,1,-16,1,22,'#482919',.58)
      }
      c.translate(0,29)
      c.rotate(o.rotation)
      c.globalAlpha*=fade(0,.42,u)
      oval(c,1,5,o.type==='glass'?20:31,o.type==='glass'?18:24,'#08142a55')
      c.drawImage(o.tex,-47.2,-52.8,94.4,105.6)
      c.restore()
    }
    c.save()
    c.globalCompositeOperation='lighter'
    const opacity=c.globalAlpha
    for(let {x,y,ph,delay,r,i} of lamps) {
      const visible=fade(18.98+delay,19.48+delay,t)
      if(!visible)continue
      const u=t-18.63-i*.346
      if(u<1.66){
        x*=fade(0,1.05,u)*(1+.069*sin((u-.52)*4.41)*(1-fade(.6,1.66,u)))
        y=layers[i].top+(y-layers[i].top)*fade(0,.96,u)
      }
      const q=.5+.5*cos(4.63*t+ph)
      const radius=(1.56+1.1*q)*r
      const fl=pow(q,10)*r
      c.globalAlpha=opacity*visible*(.54+.38*q)
      wash(c,x,y,8*radius,'#ff891f')
      oval(c,x,y,radius,radius,'#ffefc3')
      if(fl>.28) {
        path(c,'M'+(x-13*fl)+' '+y+'q'+(13*fl)+' 0 '+(13*fl)+' '+(-19*fl)+'q0 '+(19*fl)+' '+(13*fl)+' '+(19*fl)+'q'+(-13*fl)+' 0 '+(-13*fl)+' '+(19*fl)+'q0 '+(-19*fl)+' '+(-13*fl)+' '+(-19*fl),'#f9bc4894')
      }
    }
    c.restore()
    c.restore()
  }
  // Optional eager initialization when the browser is idle.
  drawTree.prepare = function(makeCanvas){ if (!layers.length) setup(makeCanvas) }
  drawTree.bow=(c,id)=>bow(c,(id===1||id===2)?ruby:honey);
  drawTree.gift=present; drawTree.ball=(c,i)=>ornament(c,i?honey:ruby);
  return drawTree
})();
