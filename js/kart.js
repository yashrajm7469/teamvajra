// Original, schematic 3D model. X runs from nose to rear axle, Y is height.
// The small software rasterizer works offline, including on devices without WebGL.
(() => {
  'use strict';
  const canvas = document.querySelector('#model');
  const ctx = canvas?.getContext('2d');
  const TAU = 2 * Math.PI, sin = Math.sin, cos = Math.cos;
  const minus = (a,b) => a.map((x,i) => x-b[i]);
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit = v => { const d = Math.hypot(...v)||1; return v.map(x => x/d); };
  const ink=0x181a20, trim=0x343943, black=0x0d0e12, gold=0xffc500, steel=0x949eaa, bright=0xdee1e4;
  const faces = [];
  let bodywork=false, wheelPart=false;
  function face(points,color) {
    const normal=unit(cross(minus(points[1],points[0]),minus(points[2],points[0])));
    faces.push({points,normal,color,bodywork,wheelPart});
  }
  function loft(rings,color) {
    face(rings[0],color);
    for(let j=1;j<rings.length;j++){
      const a=rings[j-1],b=rings[j];
      for(let i=0;i<a.length;i++){
        const next=(i+1)%a.length;
        face([a[i],a[next],b[next],b[i]],color);
      }
    }
    face(rings[rings.length-1],color);
  }
  function slab(x,y,z,w,h,d,color) {
    loft([-1,1].map(s => [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+w*a/2,y+s*h/2,z+d*b/2])),color);
  }
  function rod(a,b,r,color,n=10){
    const axis = unit(minus(b,a));
    const u=unit(cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0]));
    const v=cross(axis,u);
    loft([a,b].map(p => Array.from({length:n},(_,i)=>p.map((x,k)=>x+r*(cos(i*TAU/n)*u[k]+sin(i*TAU/n)*v[k])))),color);
  }
  function pipe(points,r,color){
    for(let i=1;i<points.length;i++) rod(points[i-1],points[i],r,color);
  }
  function tyre(x,z,r,d,side) {
    const ax=(a,b,radius,color,n=26)=>rod([x,r,z+a*side],[x,r,z+b*side],radius,color,n);
    const profile=[[-.5,.85],[-.47,.95],[-.39,1],[.39,1],[.47,.95],[.5,.85]];
    loft(profile.map(([offset,f]) => Array.from({length:36},(_,i) => [x+r*f*cos(i*TAU/36),r+r*f*sin(i*TAU/36),z+side*d*offset])),0x24252a);
    const edge=d*.5;
    ax(edge,edge+.002,r*.77,0x17181b);
    ax(edge+.002,edge+.003,r*.737,gold,36);
    ax(edge+.003,edge+.004,r*.712,0x17181b,36);
    ax(edge+.005,edge+.012,r*.59,steel);
    ax(edge+.012,edge+.013,r*.51,black);
    ax(edge+.013,edge+.021,r*.24,steel);
    ax(edge+.021,edge+.028,r*.13,ink,6);
    for(let i=0;i<6;i++){
      const a=i*TAU/6, c=cos(a), s=sin(a);
      rod([x+.02*c,r+.02*s,z+side*(edge+.016)],[x+r*.54*c,r+r*.54*s,z+side*(edge+.014)],.008,trim,6);
      rod([x+.024*c,r+.024*s,z+side*(edge+.02)],[x+.024*c,r+.024*s,z+side*(edge+.026)],.005,bright,6);
    }
  }
  // Bumpers, live axle and the lower frame.
  rod([.57,.14,-.56],[.57,.14,.56],.021,steel);
  for(const x of [-.78,-.46,-.1,.32,.6,.78]) rod([x,.09,-.31],[x,.09,.31],.016,trim);
  slab(-.21,.069,0,1.04,.012,.6,0x484b53);
  for(const s of [-1,1]){
    pipe([[-.88,.1,s*.32],[-.5,.095,s*.31],[-.22,.08,s*.43],[.37,.08,s*.41],[.48,.09,s*.32],[.78,.09,s*.32]],.019,gold);
    pipe([[-.83,.09,s*.3],[-.64,.17,s*.28],[-.26,.12,s*.3],[.16,.12,s*.31],[.57,.15,s*.29],[.76,.1,s*.3]],.015,trim);
    pipe([[-.31,.08,s*.35],[-.25,.1,s*.56],[.31,.1,s*.58],[.36,.1,s*.32]],.014,steel);
    pipe([[.02,.09,s*.32],[.31,.72,s*.19],[.36,.75,s*.15],[.36,.75,0]],.017,ink);
    rod([.31,.72,s*.19],[.75,.11,s*.33],.0135,steel);
    rod([-.42,.12,0],[-.58,.135,s*.5],.008,steel);
    rod([-.58,.127,s*.3],[-.58,.127,s*.53],.018,trim);
    wheelPart=true;
    tyre(-.576,.532*s,.127,.128,s);
    tyre(.567,.557*s,.14,.18,s);
    wheelPart=false;
    slab(-.602,.19,s*.14,.028,.082,.074,steel);
    rod([-.6,.18,s*.14],[-.54,.081,s*.14],.009,trim);
  }
  for(const x of [-.87,.81]) {
    rod([x,.13,-.44],[x,.13,.44],.021,trim);
    for(const s of [-1,1]) rod([x,.13,.41*s],[x*.84,.09,.31*s],.017,trim);
  }
  // Bucket seat, engine casing and cooling fins.
  loft([[-.13,.125,.153,.074],[.12,.13,.175,.086],[.23,.24,.183,.081],[.27,.45,.167,.055],[.31,.535,.148,.04]].map(([x,y,w,h])=>
    [[x,y+h,w],[x,y,.6*w],[x,y,-.6*w],[x,y+h,-w],[x+.028,y-.026,-w],[x+.028,y-.026,w]]),0x25262c);
  for(const s of [-1,1]) pipe([[-.13,.2,s*.15],[.13,.215,s*.176],[.24,.32,s*.18],[.29,.51,s*.16]],.008,gold);
  slab(.405,.246,.286,.252,.22,.186,trim);
  rod([.412,.208,.322],[.412,.208,.399],.095,steel,20);
  rod([.412,.208,.39],[.412,.208,.405],.07,trim,20);
  for(let i=0;i<8;i++) slab(.41,.348+i*.013,.29,.155,.009,.19,i%2 ? steel : ink);
  slab(.41,.46,.29,.17,.045,.18,ink);
  pipe([[.47,.412,.27],[.6,.39,.26],[.68,.32,.23],[.69,.32,-.13]],.022,steel);
  rod([.69,.32,.07],[.69,.32,-.26],.053,trim,18);
  rod([.69,.32,-.25],[.69,.32,-.31],.025,steel,12);
  rod([.566,.14,-.28],[.566,.14,-.273],.09,steel,24);
  slab(.58,.194,-.276,.078,.086,.052,gold);
  rod([.566,.14,.215],[.566,.14,.226],.079,steel,26);
  for (const y of [.064,.216]) rod([.41,y,.22],[.57,y,.22],.008,black);
  // Steering column, spokes and wheel.
  const wheel = a=>[-.24+sin(a)*.076,.418+sin(a)*.115,cos(a)*.14];
  rod([-.52,.076,0],[-.24,.418,0],.014,steel);
  for(let i=0;i<28;i++) rod(wheel(i*TAU/28),wheel((i+1)*TAU/28),.015,i===7?gold:black,8);
  for (const angle of [0,Math.PI,1.5*Math.PI]) rod([-.24,.418,0],wheel(angle),.013,trim);
  rod([-.25,.402,0],[-.224,.44,0],.028,gold);
  // Detachable front fairing and side pods.
  bodywork=true;
  loft([[.049,-.93,-.73,.435],[.095,-.955,-.745,.507],[.181,-.884,-.748,.464]].map(([y,x1,x2,w])=>
    [[x1,y,-w*.65],[x1+.059,y,-w],[x2,y,-w],[x2,y,w],[x1+.059,y,w],[x1,y,w*.65]]),ink);
  for(const s of [-1,1]){
    const panel = (points,color) => face(points.map(([x,y,z])=>[x,y,z*s]),color);
    panel([[-.957,.095,0],[-.957,.095,.32],[-.896,.169,.302],[-.93,.128,.135]],gold);
    panel([[-.9,.094,.51],[-.747,.094,.51],[-.75,.173,.473],[-.825,.127,.498]],gold);
    panel([[-.81,.184,.15],[-.754,.184,.44],[-.84,.184,.43]],gold);
    loft([[.074,.345,.592],[.22,.298,.576],[.246,.275,.513]].map(([y,w,z])=>
      [[.015-w,y,s*.374],[.015-w+.05,y,s*z],[.04+w,y,s*z],[.04+w+.02,y,s*.362]]),ink);
    panel([[-.28,.084,.593],[.364,.084,.593],[.345,.217,.579],[.226,.159,.585],[-.01,.139,.59]],gold);
    panel([[-.224,.222,.578],[.196,.222,.578],[-.143,.175,.584]],bright);
    panel([[-.21,.248,.51],[.31,.248,.51],[.296,.248,.381],[.14,.248,.452]],gold);
  }
  loft([[-.855,.146,.084],[-.714,.217,.118],[-.455,.374,.111],[-.397,.407,.079]].map(([x,y,w])=>
    [[x,y,-w],[x-.02,y+.024,-w*.78],[x-.02,y+.024,w*.78],[x,y,w],[x+.045,y-.024,w*.78],[x+.045,y-.024,-w*.78]]),trim);
  face([[-.879,.175,0],[-.48,.404,-.082],[-.58,.35,0],[-.48,.404,.082]],gold);
  face([[-.51,.389,-.072],[-.442,.432,-.052],[-.442,.432,.052],[-.51,.389,.072]],gold);

  // Share the same geometry with the racing game.
  window.Vajra = { model:faces };
  if(!canvas)return;

  // Render the projected triangles with an inverse-depth buffer. The model
  // is redrawn only when a view or size changes.
  let yaw=.72, pitch=.34, showBody=true, frame=0;
  let image, depth, pixels;
  function triangle(a,b,c,colour) {
    const width=canvas.width, height=canvas.height;
    const minX=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])));
    const maxX=Math.min(width-1,Math.floor(Math.max(a[0],b[0],c[0])));
    const minY=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])));
    const maxY=Math.min(height-1,Math.floor(Math.max(a[1],b[1],c[1])));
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
  function draw(){
    frame=0;
    const w=Math.round(Math.min(1450,canvas.clientWidth*2)), h=Math.round(w/1.68);
    if(!w) return;
    if(!image || w!==canvas.width){
      canvas.width=w;canvas.height=h;
      image=ctx.createImageData(w,h);
      depth=new Float32Array(w*h);
      pixels=new Uint32Array(image.data.buffer);
    }
    depth.fill(0);pixels.fill(0);
    const ca=cos(yaw),sa=sin(yaw),ct=cos(pitch),st=sin(pitch);
    const rotate=([x,y,z])=>[ca*x+sa*z,ct*y-st*(ca*z-sa*x),st*y+ct*(ca*z-sa*x)];
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    function project(point) {
      const [x,y,z]=rotate(point), q=1/(4.8-z);
      const u=x*q,v=-y*q;
      x0=Math.min(u,x0);x1=Math.max(u,x1);y0=Math.min(v,y0);y1=Math.max(v,y1);
      return [u,v,q];
    }
    const positions=new Map();
    const visible=faces.filter(f=>showBody||!f.bodywork);
    for(const face of visible) for(const p of face.points) if(!positions.has(p)) positions.set(p,project(p));
    const scale=Math.min(w*.88/(x1-x0),h*.88/(y1-y0),w*2.1);
    const dx=w/2-scale*(x0+x1)/2, dy=h*.47-scale*(y0+y1)/2;
    for(const p of positions.values()){p[0]=dx+scale*p[0];p[1]=dy+scale*p[1];}
    for(const f of visible) {
      const n=rotate(f.normal), sign=n[2]<0 ? -1 : 1;
      const diffuse=.62+.54*Math.max(0,(-.41*n[0]+.76*n[1]+.51*n[2])*sign);
      const spec=50*Math.pow(Math.max(0,(-.19*n[0]+.46*n[1]+.865*n[2])*sign),20);
      const shine=spec+17*(1-Math.abs(n[2]))**4;
      const channel=shift=>Math.min(255,(((f.color>>shift)&255)*diffuse+shine)|0);
      const rgb=0xff000000 | channel(16) | channel(8)<<8 | channel(0)<<16;
      const points=f.points.map(point=>positions.get(point));
      for(let i=2;i<points.length;i++)triangle(points[0],points[i-1],points[i],rgb);
    }
    ctx.putImageData(image,0,0);
    ctx.save();
    ctx.globalCompositeOperation='destination-over';
    const shadow=(x,y,rx,ry,opacity)=>{
      ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
      const gradient=ctx.createRadialGradient(0,0,.05,0,0,1);
      gradient.addColorStop(0,'rgba(13,16,21,'+opacity+')');
      gradient.addColorStop(1,'rgba(15,18,20,0)');
      ctx.fillStyle=gradient;ctx.fillRect(-1,-1,2,2);ctx.restore();
    };
    shadow(dx,dy,scale*.27,scale*(.044+st*.2),.33);
    for(const x of [-.576,.567]) for(const z of [-.54,.54]){
      const p=project([x,0,z]);
      shadow(dx+scale*p[0],dy+scale*p[1],scale*.055,scale*.021,.6);
    }
    ctx.restore();
  }
  const refresh=()=>{if (!frame) frame=requestAnimationFrame(draw);};
  function turn(x,y){
    yaw+=x;pitch=Math.max(.055,Math.min(1.48,pitch+y));refresh();
  }
  let pointer=null;
  canvas.onpointerdown=e=>{
    if(pointer) return;
    canvas.setPointerCapture(e.pointerId);
    pointer={x:e.clientX,y:e.clientY,id:e.pointerId};
  };
  canvas.onpointermove=e=>{
    if(!pointer||pointer.id!==e.pointerId) return;
    turn((e.clientX-pointer.x)*.012,(e.clientY-pointer.y)*.009);
    pointer.x=e.clientX;pointer.y=e.clientY;
  };
  canvas.onlostpointercapture=()=>{pointer=null;};
  canvas.onkeydown=e=>{
    const move={ArrowLeft:[-.14,0],ArrowRight:[.14,0],ArrowUp:[0,.1],ArrowDown:[0,-.1]}[e.key];
    if(move){e.preventDefault();turn(...move);}
  };
  document.querySelector('#reset-view').onclick=()=>{yaw=.72;pitch=.34;refresh();};
  const modes=document.querySelectorAll('[data-body]');
  modes.forEach(btn=>btn.onclick=()=>{
    modes.forEach(other=>other.setAttribute('aria-pressed',String(btn===other)));
    showBody=btn.dataset.body==='true';refresh();
  });
  new ResizeObserver(refresh).observe(canvas);
  refresh();
})();
