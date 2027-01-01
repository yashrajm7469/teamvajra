// Motion for the homepage only. Each sequence runs for a limited time.
(() => {
  'use strict';
  const $=selector=>document.querySelector(selector);
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const intro=$('#intro'), hero=$('.hero');
  const progress=$('.lap-progress');
  let queued=false;
  function progressFrame(){
    const distance=document.documentElement.scrollHeight-innerHeight;
    progress.style.transform='scaleX('+(distance>0?Math.min(1,Math.max(0,scrollY/distance)):0)+')';
    queued=false;
  }
  function updateProgress(){if(!queued){queued=true;requestAnimationFrame(progressFrame);}}
  addEventListener('scroll',updateProgress,{passive:true});
  new ResizeObserver(updateProgress).observe(document.body);
  updateProgress();

  // Reveal existing content on approach. Untouched elements stay visible if
  // the script doesn't load, the visitor deep-links, or motion is reduced.
  const enter=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      enter.unobserve(entry.target);
      if(!motion.matches)entry.target.classList.add('arrive');
    }
  },{rootMargin:'0px 0px -5% 0px'});
  document.querySelectorAll('.metrics>div,.tech,.viewer,.motor-copy,.power-photo,.imt-copy,.diagram,.section-head,.department-title,.photo,.race-promo,.route,#partners>div').forEach(node=>{
    const siblings=node.parentElement.children;
    const n=Array.prototype.indexOf.call(siblings,node);
    if(node.matches('.photo,.metrics>div'))node.style.setProperty('--wait',(n%4)*65+'ms');
    enter.observe(node);
    node.addEventListener('animationend',e=>{
      if(e.target===node)node.classList.remove('arrive');
    });
  });

  // Project a waving chequered strip into the hero's existing speed lines.
  // The static pattern stays in place on reduced-motion devices.
  const flag=$('#race-flag');
  let startTime=0,previous=0,raf=0;
  function flagFrame(now){
    const done=motion.matches||document.hidden||now-startTime>3800||scrollY>hero.offsetHeight||$('#game').open;
    raf=done?0:requestAnimationFrame(flagFrame);
    if(!done&&now-previous<40)return;
    previous=now;
    const t=(now-startTime)*.001;
    const amplitude=done?0:Math.min(1,t*4,(3.8-t)*1.8);
    function edge(col,row){
      const u=col/18, v=row/4;
      const wave=amplitude*Math.sin(10*u-5.7*t+v*.72);
      const x=624+527*u+v*(25-6*u)+wave*6;
      const y=356-235*u+v*(111+38*u)+wave*(5+10*u);
      return Math.round(x)+','+Math.round(y);
    }
    let path='';
    for(let i=0;i<18;i++)for(let j=i%2;j<4;j+=2){
      path+='M'+edge(i,j)+' '+edge(i+1,j)+' '+edge(i+1,j+1)+' '+edge(i,j+1)+'Z';
    }
    flag.setAttribute('d',path);flag.setAttribute('fill','#101113');
  }
  function launch(){
    if(motion.matches||location.hash||scrollY>hero.offsetHeight||hero.classList.contains('launch'))return;
    hero.classList.add('launch');
    startTime=performance.now();raf=requestAnimationFrame(flagFrame);
  }
  if(intro.open){
    intro.addEventListener('animationstart',event=>{
      if(event.animationName==='intro-away')launch();
    });
    intro.addEventListener('close',launch,{once:true});
  }else launch();

  // The miniature uses the same spline, radii, direction and start line as
  // the full-size game. Cache the static road and draw only the moving trace.
  const V=window.Vajra;
  const map=$('#route-map'),ctx=map.getContext('2d');
  if(!ctx)return;
  const W=760,H=440,lap=V.lapLength,angle=-.46;
  const track=document.createElement('canvas'),pen=track.getContext('2d');
  let ratio;
  const ca=Math.cos(angle),sa=Math.sin(angle);
  function project(x,z,height=0){
    const u=(x-85)*ca+(z-15)*sa,v=(x-85)*sa-(z-15)*ca;
    const scale=1/(1-v/870);
    return [380+u*3.25*scale,190+(v*1.56-height)*scale];
  }
  function point(d,side=0,height=0){
    const p=V.at(d,side);return project(p.x,p.z,height);
  }
  function stroke(path,colour,width){
    pen.strokeStyle=colour;pen.lineWidth=width;pen.stroke(path);
  }
  function ribbon(r,height=0){
    const shape=new Path2D();
    for(const s of [-1,1]){
      for(let i=0;i<=lap;i+=1.5){
        const p=point(i,s*r,height);
        if(i===0)shape.moveTo(...p);else shape.lineTo(...p);
      }
      shape.closePath();
    }
    return shape;
  }
  function paint(shape,colour){
    pen.fillStyle=colour;pen.fill(shape,'evenodd');
  }
  function strip(d,e,left,right,colour){
    const quad=new Path2D();
    quad.moveTo(...point(d,left));quad.lineTo(...point(e,left));
    quad.lineTo(...point(e,right));quad.lineTo(...point(d,right));quad.closePath();
    paint(quad,colour);
  }
  function buildTrack(){
    ratio=Math.max(1,Math.min(1.65,map.clientWidth*2/W));
    map.width=track.width=Math.round(W*ratio);map.height=track.height=Math.round(H*ratio);
    pen.setTransform(ratio,0,0,ratio,0,0);
    const lattice=new Path2D();
    for(let n=-180;n<=360;n+=14){
      lattice.moveTo(...project(-220,n,-23));lattice.lineTo(...project(350,n,-23));
      lattice.moveTo(...project(n,-240,-23));lattice.lineTo(...project(n,310,-23));
    }
    stroke(lattice,'#ffffff16',1);
    pen.globalCompositeOperation='destination-in';
    const mask=pen.createRadialGradient(380,220,80,380,220,377);
    mask.addColorStop(0,'black');mask.addColorStop(1,'transparent');pen.fillStyle=mask;pen.fillRect(0,0,W,H);
    pen.globalCompositeOperation='source-over';
    pen.save();pen.shadowColor='#000';pen.shadowBlur=24*ratio;pen.shadowOffsetY=9*ratio;
    paint(ribbon(6.6,-19),'#000b');pen.restore();
    const slab=ribbon(6.5);
    const side=pen.createLinearGradient(50,0,700,0);
    for(const [t,c] of [[0,'#765400'],[.23,'#ba8000'],[.39,'#503800'],[.58,'#db9500'],[.8,'#634300'],[1,'#dfa60c']])side.addColorStop(t,c);
    for(let i=17;i>=1;i--){
      pen.save();pen.translate(0,i);paint(slab,i>14?'#171a1d':i===14?'#ffcc00':side);pen.restore();
    }
    paint(slab,'#ffca00');stroke(slab,'#ffe163',1);
    paint(ribbon(5.45),'#191e24');
    const road=pen.createLinearGradient(0,10,200,440);
    road.addColorStop(0,'#545b68');road.addColorStop(1,'#242833');
    paint(ribbon(4.7),road);stroke(ribbon(4.6),'#e8e7df',.9);
    pen.beginPath();
    for(let i=0;i<=lap;i+=1.5)pen.lineTo(...point(i));
    pen.setLineDash([6,6]);pen.strokeStyle='#ffffff75';pen.lineWidth=1.3;pen.stroke();pen.setLineDash([]);
    for(const c of V.corners){
      for(let i=-6;i<6;i++)strip(c.apex+i*2.25,c.apex+(i+1)*2.25,c.dir*4,c.dir*5.5,i%2?'#fff':'#ef4832');
    }
    for(let i=0;i<3;i++)for(let j=0;j<6;j++){
      strip(1.65*i-2.4,1.65*(i+1)-2.4,j*1.54-4.62,(j+1)*1.54-4.62,(i+j)%2?'#fff':'#111');
    }
    for(const turn of [1,3,6]){
      const c=V.corners[turn-1],[x,y]=point(c.apex,-c.dir*6.55);
      const side=turn===6?1:-1;
      pen.strokeStyle='#ffcb00';pen.lineWidth=1.7;
      pen.beginPath();pen.moveTo(x,y);pen.lineTo(x+side*16,y-26);pen.lineTo(x+side*31,y-26);pen.stroke();
      pen.fillStyle='#ffcb00';pen.beginPath();pen.arc(x,y,3.6,0,2*Math.PI);pen.fill();
      pen.font='bold 24px Arial,sans-serif';pen.textAlign=side<0?'right':'left';
      pen.fillStyle='#fff';pen.fillText('T'+turn,x+side*37,y-20);
    }
    // Checkered flag at the grid, on the outside of the main straight.
    const [x,y]=point(0,-7);
    pen.save();pen.translate(x,y);pen.fillStyle='#f4f5f6';pen.fillRect(-2,-58,3,58);
    pen.transform(1,.15,0,1,0,-58);
    for(let row=0;row<4;row++)for(let col=0;col<6;col++){
      pen.fillStyle=(row+col)%2?'#17191b':'#fff';pen.fillRect(-43+col*7,row*7,7,7);
    }
    pen.restore();
  }
  function draw(d){
    ctx.clearRect(0,0,map.width,map.height);
    ctx.drawImage(track,0,0);
    ctx.save();ctx.scale(ratio,ratio);ctx.lineCap='round';
    for(let i=20;i>0;i--){
      ctx.beginPath();ctx.moveTo(...point(d-i*1.6));ctx.lineTo(...point(d-(i-1)*1.6));
      ctx.strokeStyle='rgba(255,202,0,'+(1-i/21)+')';ctx.lineWidth=7-i*.23;ctx.stroke();
    }
    ctx.translate(...point(d));
    ctx.shadowColor='#ffca00';ctx.shadowBlur=15*ratio;
    ctx.fillStyle='#ffcb00';ctx.beginPath();ctx.arc(0,0,9,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='white';ctx.beginPath();ctx.arc(0,0,5,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  let ready=false,visible=false,trace=0,elapsed=0,last=0;
  function lapFrame(now){
    trace=0;
    if(!visible||document.hidden||motion.matches||$('dialog[open]')){last=0;return;}
    if(!last||now-last>35){
      elapsed+=last?Math.min(80,now-last):0;last=now;
      draw(lap*Math.min(1,elapsed/4800));
    }
    if(elapsed<4800)trace=requestAnimationFrame(lapFrame);
  }
  function traceLap(){
    if(!visible||document.hidden||$('dialog[open]'))return;
    if(!ready){buildTrack();draw(0);ready=true;}
    if(!trace&&!motion.matches&&elapsed<4800)trace=requestAnimationFrame(lapFrame);
  }
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(!visible){last=0;elapsed=0;}
    else traceLap();
  }).observe(map);
  document.addEventListener('visibilitychange',traceLap);
  document.addEventListener('close',traceLap,true);
  motion.addEventListener('change',()=>{
    if(motion.matches){
      hero.classList.remove('launch');if(raf){cancelAnimationFrame(raf);flagFrame(performance.now());}
      if(ready)draw(0);
    }else traceLap();
  });
})();
