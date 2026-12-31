// Seated spectators in tiered stands. The crowd uses the same depth buffer,
// sight lines and fog as the circuit. Only the cheering arms and flags move.
(() => {
  'use strict';
  window.Vajra.spectators=({point,vertex,color,quad,store,box})=>{
    const {cos,sin,PI}=Math;
    let seed=138;
    const random=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
    const choose=list=>list[Math.floor(random()*list.length)];
    const shirts=[0xe9312a,0xffcd07,0xffd317,0x193b79,0xdce6f3,0x242634,0xee7b39,0x139f9d,0xf1f4f5,0x566aac,0x141922];
    const skins=[0xe2a577,0x8b593e,0xa86b44,0xbe7c57,0xd29465,0x74402a];
    const crowds=[],flags=[],animated=[];
    const triangle=(a,b,c,v)=>{vertex(a,v);vertex(b,v);vertex(c,v);};
    function person(base,x,y,z,side,roof,tier){
      const v=(u,h,l)=>point(base,x-u*side,y+h,z+l);
      const shirt=choose(shirts),skin=choose(skins),hair=choose([0x151821,0x422722,0x211d21,0x231c18]);
      const cap=random()<.42,hat=cap?choose([0xffc600,0x152744,0xc63328,shirt]):hair;
      const lift=random()*.105,lean=(random()-.5)*.081;
      const head=.76+lift,shoulder=.545+lift;
      function ring(height,front,wr,depth,offset=0){
        return Array.from({length:6},(_,i)=>v(front+depth*cos(i*PI/3),height,offset+wr*sin(i*PI/3)));
      }
      function link(a,b,shade){
        for(let i=0;i<6;i++){
          const j=(i+1)%6;
          quad(a[i],a[j],b[j],b[i],color(shade,.64+.34*Math.max(0,cos((i+.77)*PI/3))));
        }
      }
      const wa=ring(-.025,.012,.19,.105),outer=ring(shoulder,.03,.245,.132,lean);
      link(wa,outer,shirt);
      const collar=ring(shoulder+.067,.018,.097,.089,lean);
      link(outer,collar,shirt);
      const jaw=ring(head-.116,.051,.087,.088,lean),brow=ring(head+.039,.04,.128,.114,lean);
      link(collar,jaw,skin);link(jaw,brow,skin);
      const top=ring(head+.126,.03,.073,.067,lean);
      link(brow,top,hat);
      for(let i=0;i<6;i++)triangle(top[i],top[(i+1)%6],v(.03,head+.147,lean),color(hat,1.14));
      if(cap){
        quad(v(.065,head+.033,lean-.102),v(.065,head+.033,lean+.102),v(.216,head+.012,lean+.078),v(.216,head+.012,lean-.078),color(hat,1.1));
      }
      if(random()>.55)quad(v(.157,head+.012,lean-.085),v(.157,head+.012,lean+.085),v(.149,head-.028,lean+.078),v(.149,head-.028,lean-.078),color(0x161b26));
      if(random()>.54)quad(v(.164,shoulder-.053,lean-.091),v(.164,shoulder-.053,lean+.091),v(.155,shoulder-.122,lean+.091),v(.155,shoulder-.122,lean-.091),color(0xf0e6c8));
      for(const dir of [-1,1]){
        const hand=random()<.28;
        const arm=(a,b,thick,c)=>{
          const corner=(p,j)=>v(p[0]+(j%2?1:-1)*thick,p[1],p[2]+(j>1?1:-1)*thick);
          for(const [i,j,l] of [[1,3,1],[3,2,.78],[0,1,.63],[2,0,.51]])
            quad(corner(a,i),corner(a,j),corner(b,j),corner(b,i),color(c,l));
        };
        const from=[.027,shoulder-.012,lean+dir*.174];
        const elbow=[.14,shoulder+(hand?.11:-.23),lean+dir*(hand?.311:.23)];
        arm(from,elbow,.059,shirt);
        if(hand){
          animated.push({a:v(...elbow),dir,skin,tier,base,side,phase:random()*6,freq:3.3+random()*3.5});
        }else arm(elbow,[.265,.155,dir*.129],.04,skin);
        arm([.018,.042,dir*.096],[roof?.02:.235,roof?-.69:-.23,dir*.101],.079,0x253047);
      }
    }
    function stand(base,side,rows,roof=false){
      const floor=roof?3.52:.74;
      if(!roof){
        for(let i=0;i<rows;i++)box(base,side*(8.6+i*.77),.37+i*.51,0,.8,.74+i*.05,15,i%2?0x454e60:0x6a7584);
      }
      const x=roof?7.79:7.88;
      for(const h of [.32,.73])box(base,side*x,floor+h,0,.035,.042,15,0xabb3bd);
      for(let i=-7;i<=7;i+=2)box(base,side*x,floor+.38,i,.042,.8,.042,0x455263);
      const center=point(base,side*9,0,0);
      store(crowds,center[0],center[2],9);
      crowds.at(-1).tier=-1;
      for(let tier=0;tier<4;tier++){
        for(let i=0;i<rows;i++)for(let j=0;j<19;j++){
          const level=[0,2,1,0,3,1,2,0][(i*3+j)%8];
          if(level!==tier||random()<.09)continue;
          const z=-6.92+j*.76+(random()-.5)*.138;
          person(base,side*(8.56+.77*i),floor+.536*i+(roof?.686:.28),z,side,roof,tier);
        }
        store(crowds,center[0],center[2],9);crowds.at(-1).tier=tier;
      }
      for(const z of [-4.65,3.88]){
        const origin=point(base,side*7.97,floor+.14,z);
        flags.push({origin,base,phase:random()*6,check:z>0,side});
      }
    }
    // Build a single reusable streaming buffer for the animated parts.
    const moving={data:new Float32Array(12*6*(animated.length*4+1)),count:0,dirty:true};
    function draw(c,renderer,visible,t){
      for(const group of crowds){
        if(group.tier>c.tier||!visible(c,group))continue;
        const dist=(group.x-c.x)*c.fx+(group.z-c.z)*c.fz;
        if(group.tier>0&&dist>23+c.tier*6||dist>55)continue;
        renderer.draw(group);
      }
      if(!moving.ready){
        moving.data=new Float32Array(72*(animated.length*3+flags.length*22));
        moving.ready=true;
      }
      let offset=0;
      const poly=(a,b,e,f,col)=>{
        const arr=moving.data;
        for(const p of [a,b,e,e,f,a]){
          arr[offset++]=p[0];arr[offset++]=p[1];arr[offset++]=p[2];
          arr[offset++]=col[0];arr[offset++]=col[1];arr[offset++]=col[2];
          arr[offset++]=0;arr[offset++]=0;arr[offset++]=0;
          arr[offset++]=0;arr[offset++]=1;arr[offset++]=0;
        }
      };
      const near=(a,max)=>{
        const dx=a[0]-c.x,dz=a[2]-c.z,d=dx*c.fx+dz*c.fz;
        return d>-.7&&d<max&&Math.abs(dx*c.fz-dz*c.fx)<d*Math.max(c.cx,c.w-c.cx)/c.f+2;
      };
      for(const a of animated){
        if(a.tier>c.tier||!near(a.a,a.tier?23+6*c.tier:55))continue;
        const w=sin(a.phase+t*a.freq),s=a.dir*(.055+.113*w),h=.306+.042*cos(t*6+a.phase);
        const pos=(z,y,x)=>[a.a[0]+a.base.fx*z+a.base.fz*x,a.a[1]+y,a.a[2]+a.base.fz*z-a.base.fx*x];
        poly(pos(-.04,0,0),pos(.04,0,0),pos(s+.033,h,0),pos(s-.033,h,0),color(a.skin));
        poly(pos(0,0,-.042),pos(0,0,.042),pos(s,h,.034),pos(s,h,-.034),color(a.skin,.78));
        poly(pos(s-.045,h,0),pos(s+.045,h,0),pos(s+.04,h+.117,0),pos(s-.053,h+.113,0),color(a.skin,1.12));
      }
      for(const {origin,base,phase,check,side} of flags){
        if(!near(origin,56))continue;
        const wave=sin(phase+2.95*t),tilt=.19*wave;
        const at=(x,y,z)=>[origin[0]+base.fx*z+base.fz*x,origin[1]+y,origin[2]+base.fz*z-base.fx*x];
        poly(at(0,0,-.02),at(0,0,.02),at(0,2.59,.02+tilt),at(0,2.59,-.02+tilt),color(0xb7bec9));
        const flag=(i,j)=>{
          const q=i/5,wind=sin(phase+4*t-6*q);
          return at(-side*(.23*q*wind+.54*q),2.59-j*.16+q*wind*.089,tilt+q*.93);
        };
        for(let i=0;i<5;i++)for(let j=0;j<4;j++)
          poly(flag(i,j),flag(i+1,j),flag(i+1,j+1),flag(i,j+1),color(check?((i+j)%2?0xf9faff:0x161824):(i+j===3||i+j===5?0x232631:0xffc700),.91+.12*cos(i+phase+4*t)));
      }
      if(offset){moving.count=offset/12;moving.dirty=true;renderer.draw(moving);}
    }
    return {stand,draw,meshes:[moving],crowds};
  };
})();
