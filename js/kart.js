// Original, schematic 3D model. X runs from nose to rear axle, Y is height.
// The small software rasterizer works offline, including on devices without WebGL.
(() => {
  'use strict';
  const TAU = 2 * Math.PI, sin = Math.sin, cos = Math.cos;
  const minus = (a,b) => a.map((x,i) => x-b[i]);
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const unit = v => { const d = Math.hypot(...v)||1; return v.map(x => x/d); };
  const ink=0x181a20, trim=0x343943, black=0x0d0e12, gold=0xffc500, steel=0x949eaa, bright=0xdee1e4;
  const faces = [];
  // Assign rigid parts at construction. The showroom moves the groups
  // independently without changing the mesh shared with the game.
  let part='frame', bodywork=false, wheelPart=false;
  function face(points,color) {
    const normal=unit(cross(minus(points[1],points[0]),minus(points[2],points[0])));
    faces.push({points,normal,color,bodywork,wheelPart,part});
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
    part=s>0?'wheelsR':'wheelsL';
    tyre(-.576,.532*s,.127,.128,s);
    tyre(.567,.557*s,.14,.18,s);
    wheelPart=false;
    part='frame';
    slab(-.602,.19,s*.14,.028,.082,.074,steel);
    rod([-.6,.18,s*.14],[-.54,.081,s*.14],.009,trim);
  }
  for(const x of [-.87,.81]) {
    rod([x,.13,-.44],[x,.13,.44],.021,trim);
    for(const s of [-1,1]) rod([x,.13,.41*s],[x*.84,.09,.31*s],.017,trim);
  }
  // Bucket seat, engine casing and cooling fins.
  part='seat';
  loft([[-.13,.125,.153,.074],[.12,.13,.175,.086],[.23,.24,.183,.081],[.27,.45,.167,.055],[.31,.535,.148,.04]].map(([x,y,w,h])=>
    [[x,y+h,w],[x,y,.6*w],[x,y,-.6*w],[x,y+h,-w],[x+.028,y-.026,-w],[x+.028,y-.026,w]]),0x25262c);
  for(const s of [-1,1]) pipe([[-.13,.2,s*.15],[.13,.215,s*.176],[.24,.32,s*.18],[.29,.51,s*.16]],.008,gold);
  part='engine';
  slab(.405,.246,.286,.252,.22,.186,trim);
  rod([.412,.208,.322],[.412,.208,.399],.095,steel,20);
  rod([.412,.208,.39],[.412,.208,.405],.07,trim,20);
  for(let i=0;i<8;i++) slab(.41,.348+i*.013,.29,.155,.009,.19,i%2 ? steel : ink);
  slab(.41,.46,.29,.17,.045,.18,ink);
  pipe([[.47,.412,.27],[.6,.39,.26],[.68,.32,.23],[.69,.32,-.13]],.022,steel);
  rod([.69,.32,.07],[.69,.32,-.26],.053,trim,18);
  rod([.69,.32,-.25],[.69,.32,-.31],.025,steel,12);
  part='frame';
  rod([.566,.14,-.28],[.566,.14,-.273],.09,steel,24);
  slab(.58,.194,-.276,.078,.086,.052,gold);
  rod([.566,.14,.215],[.566,.14,.226],.079,steel,26);
  for (const y of [.064,.216]) rod([.41,y,.22],[.57,y,.22],.008,black);
  // The shaft points from the steering box to the driver. Construct the
  // entire wheel in a plane normal to it, with +u to the driver's right.
  const pivot=[-.584,.119,0],hub=[-.237,.43,0];
  const shaft=unit(minus(hub,pivot));
  const wheel=(u,v,h=0)=>[hub[0]-v*shaft[1]+h*shaft[0],hub[1]+v*shaft[0]+h*shaft[1],-u];
  rod(pivot,wheel(0,0,-.018),.013,steel,12);
  rod(pivot,[-.42,.12,0],.012,trim);
  for(const s of [-1,1])rod([-.43,.1,s*.132],wheel(0,0,-.23),.009,trim,8);
  rod(wheel(0,0,-.255),wheel(0,0,-.208),.023,ink,12);
  part='steering';
  // Continuous padded rim, flattened at the bottom, with thicker grips
  // at nine and three o'clock. Adjacent triangles share the same seam.
  const rings=48,sides=10;
  const rim=Array.from({length:rings},(_,i)=>{
    const a=TAU*i/rings,u=sin(a),v=cos(a);
    const centre=.137*v;
    const r=.0165+.004*Math.pow(Math.abs(u),8);
    return Array.from({length:sides},(_,j)=>{
      const b=j*TAU/sides;
      return wheel((.137+r*cos(b))*u,Math.max(-.121,centre)+v*r*cos(b),.93*r*sin(b));
    });
  });
  for(let i=0;i<rings;i++){
    const a=rim[i],b=rim[(i+1)%rings];
    const grip=Math.abs(sin(TAU*(i+.5)/rings))>.84;
    for(let j=0;j<sides;j++){
      const k=(j+1)%sides;
      face([a[j],b[j],b[k],a[k]],i===0||i===rings-1?gold:grip?0x23252b:0x141518);
    }
  }
  function plate(points,back,front,colour){
    loft([back,front].map(h=>points.map(([u,v])=>wheel(u,v,h))),colour);
  }
  function hubDisc(r,back,front,colour,n=24){
    rod(wheel(0,0,back),wheel(0,0,front),r,colour,n);
  }
  hubDisc(.032,-.055,-.011,steel,12);
  hubDisc(.041,-.034,-.025,gold);
  hubDisc(.051,-.021,.012,ink);
  hubDisc(.043,.012,.014,trim);
  hubDisc(.032,.014,.017,gold);
  hubDisc(.028,.017,.019,black);
  // Three tapered spokes, with recessed centre details.
  for(const a of [0,Math.PI,-Math.PI/2]){
    const along=pts=>pts.map(([u,v])=>[cos(a)*u-sin(a)*v,sin(a)*u+cos(a)*v]);
    plate(along([[.03,-.026],[.115,-.016],[.134,-.024],[.134,.024],[.115,.016],[.03,.026]]),-.009,.009,trim);
    plate(along([[.061,-.006],[.098,-.004],[.098,.004],[.061,.006]]),.009,.0105,black);
  }
  for(let i=0;i<6;i++){
    const a=i*TAU/6,u=.038*sin(a),v=.038*cos(a);
    rod(wheel(u,v,.014),wheel(u,v,.017),.0038,bright,6);
  }
  // Make the lightning badge in two convex pieces for fan triangulation.
  plate([[-.007,.015],[.012,.015],[.001,.002],[-.015,.002]],.019,.020,gold);
  plate([[-.004,.002],[.014,.002],[-.012,-.016]],.019,.020,gold);
  // The two proposed iMT paddles are fixed behind the spokes.
  for(const s of [-1,1]){
    plate([[.028*s,-.009],[.091*s,-.009],[.091*s,.009],[.028*s,.009]],-.036,-.026,steel);
    plate([[s*.072,-.046],[s*.091,-.043],[s*.099,.002],[s*.082,.075],[s*.061,.078],[s*.059,.065]],-.038,-.028,black);
    const bar=(w,h)=>plate([[.077*s-w,.051-h],[.077*s+w,.051-h],[.077*s+w,.051+h],[.077*s-w,.051+h]],-.028,-.026,bright);
    bar(.009,.002);
    if(s===1)bar(.002,.009);
  }
  // Detachable front fairing and side pods.
  bodywork=true;
  part='nose';
  loft([[.049,-.93,-.73,.435],[.095,-.955,-.745,.507],[.181,-.884,-.748,.464]].map(([y,x1,x2,w])=>
    [[x1,y,-w*.65],[x1+.059,y,-w],[x2,y,-w],[x2,y,w],[x1+.059,y,w],[x1,y,w*.65]]),ink);
  for(const s of [-1,1]){
    part='nose';
    const panel = (points,color) => face(points.map(([x,y,z])=>[x,y,z*s]),color);
    panel([[-.957,.095,0],[-.957,.095,.32],[-.896,.169,.302],[-.93,.128,.135]],gold);
    panel([[-.9,.094,.51],[-.747,.094,.51],[-.75,.173,.473],[-.825,.127,.498]],gold);
    panel([[-.81,.184,.15],[-.754,.184,.44],[-.84,.184,.43]],gold);
    part=s>0?'podR':'podL';
    loft([[.074,.345,.592],[.22,.298,.576],[.246,.275,.513]].map(([y,w,z])=>
      [[.015-w,y,s*.374],[.015-w+.05,y,s*z],[.04+w,y,s*z],[.04+w+.02,y,s*.362]]),ink);
    panel([[-.28,.084,.593],[.364,.084,.593],[.345,.217,.579],[.226,.159,.585],[-.01,.139,.59]],gold);
    panel([[-.224,.222,.578],[.196,.222,.578],[-.143,.175,.584]],bright);
    panel([[-.21,.248,.51],[.31,.248,.51],[.296,.248,.381],[.14,.248,.452]],gold);
  }
  part='fairing';
  loft([[-.855,.146,.084],[-.714,.217,.118],[-.455,.374,.111],[-.397,.407,.079]].map(([x,y,w])=>
    [[x,y,-w],[x-.02,y+.024,-w*.78],[x-.02,y+.024,w*.78],[x,y,w],[x+.045,y-.024,w*.78],[x+.045,y-.024,-w*.78]]),trim);
  face([[-.879,.175,0],[-.48,.404,-.082],[-.58,.35,0],[-.48,.404,.082]],gold);
  face([[-.51,.389,-.072],[-.442,.432,-.052],[-.442,.432,.052],[-.51,.389,.072]],gold);

  // Share the same geometry with the racing game.
  window.Vajra = { model:faces, steeringAxis:shaft };
})();
