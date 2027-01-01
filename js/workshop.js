// A model viewer for the homepage. Only the unmodified mesh is shared with the game.
(() => {
  'use strict';
  const $=selector=>document.querySelector(selector);
  const canvas=$('#model'), ctx=canvas.getContext('2d');
  if(!ctx)return;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const modes=document.querySelectorAll('[data-view]'), orbit=$('#orbit'), spread=$('#spread');
  const {sin,cos,PI}=Math;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  // Translation per assembly, in model space. Each part keeps its shape
  // when moved. The axles and steering column stay on the frame.
  const offsets={
    frame:[0,0,0], nose:[-.53,.06,0], fairing:[-.31,.48,0],
    engine:[.43,.44,.15], seat:[.02,.56,-.05], steering:[-.15,.51,0],
    wheelsL:[0,0,-.54], wheelsR:[0,0,.54], podL:[0,.24,-.67], podR:[0,.32,.67]
  };
  const mounts=[
    ['engine',.41,.25,.29],['seat',.1,.17,0],['steering',-.237,.43,0],
    ['nose',-.85,.12,0],['fairing',-.62,.29,0]
  ];
  for(const s of [-1,1]){
    const side=s>0?'R':'L';
    mounts.push(['pod'+side,0,.12,.48*s],['wheels'+side,-.576,.127,.532*s],['wheels'+side,.567,.14,.557*s]);
  }
  // Cache projected vertices and triangle references. Rotation never
  // allocates a second copy of the kart or changes the game's vertices.
  let vertices,faces;
  function build(){
    const lookup=new Map();
    vertices=[];
    faces=window.Vajra.model.map(f=>{
      const points=f.points.map(xyz=>{
        if(!lookup.has(xyz)){
          const p={xyz,offset:offsets[f.part],uv:[0,0,0],steering:f.part==='steering'};
          lookup.set(xyz,p);vertices.push(p);
        }
        return lookup.get(xyz).uv;
      });
      return {points,normal:f.normal,color:f.color,body:f.bodywork,steering:f.part==='steering'};
    });
  }
  const home={yaw:.96,pitch:.32,amount:0,skin:1};
  const pose={...home};
  const wheelPitch=Math.asin(window.Vajra.steeringAxis[1]);
  let mode='body',scrubbing=false,releaseSlider;
  let motionScale=1,slowFrames=0;
  let image, depth, pixels;
  function triangle(a,b,c,colour,bound) {
    const width=canvas.width, height=canvas.height;
    const minX=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])));
    const maxX=Math.min(bound,Math.floor(Math.max(a[0],b[0],c[0])));
    const minY=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])));
    const maxY=Math.min(height-1,Math.floor(Math.max(a[1],b[1],c[1])));
    if(minX>maxX||minY>maxY)return;
    const ax=a[0]-c[0],ay=a[1]-c[1],bx=b[0]-c[0],by=b[1]-c[1];
    const det=ax*by-ay*bx;
    if(Math.abs(det)<.01) return;
    const du=by/det,dv=-ay/det,az=a[2]-c[2],bz=b[2]-c[2];
    for(let y=minY;y<=maxY;y++){
      let u=((minX-c[0])*by-(y-c[1])*bx)/det;
      let v=(ax*(y-c[1])-ay*(minX-c[0]))/det;
      let k=y*width+minX;
      for(let x=minX;x<=maxX;x++,k++,u+=du,v+=dv) {
        if(u<-.0001||v<-.0001||u+v>1.0001) continue;
        const z=c[2]+u*az+v*bz;
        if(z>depth[k]) {depth[k]=z;pixels[k]=colour;}
      }
    }
  }
  function draw(moving){
    if(!canvas.clientWidth)return;
    if(!vertices)build();
    const w=Math.round(moving?Math.min(640,canvas.clientWidth*1.2)*motionScale:Math.min(1450,canvas.clientWidth*2));
    const h=Math.round(w/1.68);
    if(!image||canvas.width!==w){
      canvas.width=w;canvas.height=h;image=ctx.createImageData(w,h);
      depth=new Float32Array(w*h);pixels=new Uint32Array(image.data.buffer);
    }
    depth.fill(0);pixels.fill(0);
    const {yaw,pitch,amount,skin}=pose;
    const closeUp=mode==='wheel';
    const ca=cos(yaw),sa=sin(yaw),ct=cos(pitch),st=sin(pitch);
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    function project(x,y,z,p){
      const side=ca*z-sa*x;
      const q=1/(4.8-st*y-ct*side);
      p[0]=(ca*x+sa*z)*q;p[1]=(st*side-ct*y)*q;p[2]=q;
      return p;
    }
    for(const p of vertices){
      if(closeUp&&!p.steering)continue;
      const a=p.xyz,b=p.offset,u=p.uv;
      project(a[0]+b[0]*amount,a[1]+b[1]*amount,a[2]+b[2]*amount,u);
      x0=Math.min(u[0],x0);x1=Math.max(u[0],x1);y0=Math.min(u[1],y0);y1=Math.max(u[1],y1);
    }
    const scale=Math.min(w*.88/(x1-x0),h*.84/(y1-y0),w*(closeUp?10:2.1));
    const dx=w/2-scale*(x0+x1)/2,dy=h*.47-scale*(y0+y1)/2;
    for(const p of vertices){
      if(closeUp&&!p.steering)continue;
      const u=p.uv;u[0]=dx+scale*u[0];u[1]=dy+scale*u[1];
    }
    const cutoff=Math.round(w*skin)-1;
    for(const f of faces){
      if(closeUp&&!f.steering)continue;
      if(f.body&&skin===0)continue;
      const a=f.normal,b=ca*a[2]-sa*a[0];
      const nx=ca*a[0]+sa*a[2],ny=ct*a[1]-st*b,nz=st*a[1]+ct*b;
      const sign=nz<0?-1:1;
      const diffuse=.59+.57*Math.max(0,(-.41*nx+.76*ny+.51*nz)*sign);
      const spec=56*Math.pow(Math.max(0,(-.19*nx+.46*ny+.865*nz)*sign),22);
      const shine=spec+18*(1-Math.abs(nz))**4;
      const red=Math.min(255,(f.color>>16)*diffuse+shine);
      const green=Math.min(255,((f.color>>8)&255)*diffuse+shine);
      const blue=Math.min(255,(f.color&255)*diffuse+shine);
      const rgb=0xff000000|red|green<<8|blue<<16;
      const points=f.points,bound=f.body?cutoff:w-1;
      for(let i=2;i<points.length;i++)triangle(points[0],points[i-1],points[i],rgb,bound);
    }
    ctx.putImageData(image,0,0);
    if(closeUp)return;
    ctx.save();
    if(skin>0&&skin<1){
      const band=ctx.createLinearGradient(cutoff-15,0,cutoff+15,0);
      band.addColorStop(0,'#ffcb0000');band.addColorStop(.5,'#ffcb0090');band.addColorStop(1,'#ffcb0000');
      ctx.fillStyle=band;ctx.fillRect(cutoff-15,h*.05,30,h*.9);
      ctx.fillStyle='#ffcb00';ctx.fillRect(cutoff-1,h*.05,2,h*.9);
    }
    ctx.globalCompositeOperation='destination-over';
    if(amount>.03){
      ctx.beginPath();
      for(const [part,x,y,z] of mounts){
        const b=offsets[part],p=project(x,y,z,[]);
        const q=project(x+b[0]*amount,y+b[1]*amount,z+b[2]*amount,[]);
        ctx.moveTo(dx+scale*p[0],dy+scale*p[1]);ctx.lineTo(dx+scale*q[0],dy+scale*q[1]);
      }
      ctx.lineWidth=w*.0019;ctx.setLineDash([w*.008,w*.005]);ctx.strokeStyle='#755900a8';ctx.stroke();
      ctx.setLineDash([]);
    }
    function shadow(x,y,rx,ry,opacity){
      ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
      const fill=ctx.createRadialGradient(0,0,.06,0,0,1);
      fill.addColorStop(0,'rgba(13,16,21,'+opacity+')');fill.addColorStop(1,'#10111900');
      ctx.fillStyle=fill;ctx.fillRect(-1,-1,2,2);ctx.restore();
    }
    shadow(dx,dy,scale*.27,scale*(.044+st*.2),.33);
    for(const x of [-.576,.567])for(const s of [-1,1]){
      const p=project(x,0,s*(.54+.54*amount),[]);
      shadow(dx+scale*p[0],dy+scale*p[1],scale*.055,scale*.021,.6);
    }
    // Graduated turntable in the ground plane, under the kart.
    const radius=1.15+amount*.44;
    function ring(r,start,end,colour,weight){
      ctx.beginPath();
      for(let i=start;i<=end;i++){
        const a=i*PI/90,p=project(r*cos(a),-.015,r*sin(a),[]);
        ctx.lineTo(dx+scale*p[0],dy+scale*p[1]);
      }
      ctx.lineWidth=weight*w/800;ctx.strokeStyle=colour;ctx.stroke();
    }
    ring(radius,0,180,'#28344246',1.1);
    ring(radius+.06,0,180,'#28344220',1);
    ring(radius,63,83,'#ffbf00',4);
    ring(radius,153,173,'#ffbf00',4);
    ctx.restore();
  }

  let animation,frame=0,last=0,pointer,spin=false,visible=false,seen=false;
  const allowed=()=>visible&&!document.hidden&&!document.querySelector('dialog[open]');
  function refresh(){
    if(!frame&&allowed())frame=requestAnimationFrame(tick);
  }
  function tick(now){
    frame=0;
    if(!allowed())return;
    if((spin||animation)&&now-last<30){refresh();return;}
    if(animation){
      const {begin,duration,from,to}=animation;
      const t=motion.matches?1:clamp((now-begin)/duration,0,1);
      const easing=t*t*(3-2*t);
      for(const key in to)pose[key]=from[key]+(to[key]-from[key])*easing;
      if(t===1)animation=null;
    }else if(spin)pose.yaw+=Math.min(65,now-last)*.00048;
    last=now;
    const moving=Boolean(animation||pointer||spin||scrubbing);
    const start=performance.now();
    draw(moving);
    // Lower the temporary moving resolution on consistently slow devices.
    // Static frames are always redrawn at full detail.
    if(moving&&motionScale===1){
      slowFrames=performance.now()-start>24?slowFrames+1:0;
      if(slowFrames>=4)motionScale=.78;
    }
    if(animation||spin)refresh();
  }
  function setSpin(value){
    spin=value;
    orbit.setAttribute('aria-pressed',String(spin));refresh();
  }
  function move(to,duration){
    if(motion.matches){Object.assign(pose,to);animation=null;}
    else animation={begin:performance.now(),duration,from:{...pose},to};
    refresh();
  }
  function settle(){
    if(animation){
      pose.skin=mode==='chassis'?0:1;
      pose.amount=mode==='apart'?Number(spread.value)/100:0;
      animation=null;
    }
    setSpin(false);
  }
  function select(next,reset=false){
    const exitingWheel=mode==='wheel'&&next!=='wheel';
    mode=next;
    canvas.setAttribute('aria-label',(mode==='wheel'?'3D steering wheel with iMT paddles.':'3D go-kart concept.')+' Drag or use arrow keys to rotate.');
    setSpin(false);
    modes.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.view===mode)));
    const apart=mode==='apart';
    $('.spread').hidden=!apart;$('.view-hint').hidden=apart;
    if(apart)spread.value='100';
    const to={skin:mode==='chassis'?0:1,amount:apart?1:0};
    if(mode==='wheel'){
      Object.assign(pose,{yaw:-PI/2-.84,pitch:wheelPitch-.22,amount:0,skin:1});
      move({yaw:-PI/2,pitch:wheelPitch},620);
      return;
    }
    if(exitingWheel)Object.assign(pose,home);
    if(reset||apart){
      const target=reset?home.yaw:.61;
      to.yaw=pose.yaw+Math.atan2(sin(target-pose.yaw),cos(target-pose.yaw));
      to.pitch=reset?home.pitch:.63;
    }
    move(to,apart||pose.amount>0?780:520);
  }
  for(const btn of modes)btn.onclick=()=>select(btn.dataset.view);
  const inspect=$('#inspect-wheel');
  if(inspect)inspect.onclick=()=>{
    select('wheel');
    canvas.scrollIntoView({block:"center",behavior:motion.matches?"instant":"smooth"});
    canvas.focus({preventScroll:true});
  };
  $('#reset-view').onclick=()=>select('body',true);
  spread.oninput=()=>{
    settle();pose.amount=Number(spread.value)/100;scrubbing=true;refresh();
    clearTimeout(releaseSlider);
    releaseSlider=setTimeout(()=>{scrubbing=false;refresh();},110);
  };
  orbit.onclick=()=>setSpin(!spin);
  canvas.onpointerdown=e=>{
    if(pointer||e.button!==0)return;
    settle();canvas.setPointerCapture(e.pointerId);
    pointer={x:e.clientX,y:e.clientY,id:e.pointerId};
  };
  canvas.onpointermove=e=>{
    if(pointer?.id!==e.pointerId)return;
    pose.yaw+=(e.clientX-pointer.x)*.012;
    pose.pitch=clamp(pose.pitch+(e.clientY-pointer.y)*.009,.055,1.48);
    pointer.x=e.clientX;pointer.y=e.clientY;refresh();
  };
  canvas.onlostpointercapture=()=>{pointer=null;refresh();};
  canvas.onkeydown=e=>{
    const delta={ArrowLeft:[-.14,0],ArrowRight:[.14,0],ArrowUp:[0,.1],ArrowDown:[0,-.1]}[e.key];
    if(!delta)return;
    e.preventDefault();settle();pose.yaw+=delta[0];pose.pitch=clamp(pose.pitch+delta[1],.055,1.48);refresh();
  };
  function visibility(){
    if(!allowed()){cancelAnimationFrame(frame);frame=0;return;}
    if(!seen){
      seen=true;
      if(!motion.matches&&mode==='body'&&!animation){pose.yaw=-.23;pose.pitch=.61;move(home,1150);}
    }
    refresh();
  }
  motion.addEventListener('change',()=>{if(motion.matches){settle();refresh();}});
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;visibility();},{threshold:0}).observe(canvas);
  new ResizeObserver(refresh).observe(canvas);
  document.addEventListener('visibilitychange',visibility);
  const observeDialog=new MutationObserver(visibility);
  document.querySelectorAll('dialog').forEach(el=>observeDialog.observe(el,{attributes:true,attributeFilter:['open']}));
})();
