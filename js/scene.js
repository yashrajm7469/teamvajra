// The circuit and driver are real meshes. Both render paths consume the same
// world-space triangles, track distances and perspective camera.
(() => {
  'use strict';
  const V=window.Vajra;
  const {at,clamp,lapLength}=V;
  const {sin,cos,PI}=Math;
  const ink=0x1a2030,white=0xf2f4ef,gold=0xffc900,red=0xed3934,silver=0x8695ac;
  const point=(p,x=0,y=0,z=0)=>[p.x+p.fz*x+p.fx*z,y,p.z-p.fx*x+p.fz*z];
  const color=(hex,light=1)=>[(hex>>16)*light/255,((hex>>8)&255)*light/255,(hex&255)*light/255];
  const STRIDE=12;
  let vertices=[];
  function vertex(p,c,m=0,u=0,v=0,n=null){
    vertices.push(p[0],p[1],p[2],c[0],c[1],c[2],m,u,v,n?n[0]:0,n?n[1]:1,n?n[2]:0);
  }
  function quad(a,b,c,d,col,m=0){
    vertex(a,col,m);vertex(b,col,m);vertex(c,col,m);
    vertex(c,col,m);vertex(d,col,m);vertex(a,col,m);
  }
  function box(p,x,y,z,w,h,l,paint,m=0){
    const corners=[];
    for(const s of [-1,1])for(const t of [-1,1])for(const u of [-1,1])
      corners.push(point(p,x+s*w/2,y+t*h/2,z+u*l/2));
    function side(a,b,c,d,k){quad(corners[a],corners[b],corners[c],corners[d],color(paint,k),m);}
    side(0,4,6,2,.87);side(1,3,7,5,.72);side(0,2,3,1,.77);side(4,5,7,6,.98);side(2,6,7,3,1.13);
  }
  function store(out,x,z,r){
    const data=new Float32Array(vertices);
    out.push({data,x,z,r});
    vertices=[];
  }
  function worldGeometry(){
    const groups=[],lights=[],signs=[];
    const fans=V.spectators({point,vertex,color,quad,store,box});
    for(let base=0;base<lapLength;base+=15){
      const middle=at(base+7.5);
      for(let j=0;j<10;j++){
        const d=base+j*1.5, a=at(d),b=at(d+1.5), stripe=(base/15*10+j)%2;
        const ribbon=(l,r,y,hex,shade=1)=>quad(point(a,l,y),point(a,r,y),point(b,r,y),point(b,l,y),color(hex,shade));
        // Texture coordinates are lateral offset and longitudinal distance.
        const lane=(p,x,s)=>vertex(point(p,x),color(0x414553,.94+.06*cos(s*PI/15)),1,x,s);
        lane(a,-4.35,d);lane(a,4.35,d);lane(b,4.35,d+1.5);
        lane(b,4.35,d+1.5);lane(b,-4.35,d+1.5);lane(a,-4.35,d);
        // Follow the local racing line into the apex. Marks stay on the
        // surface for both renderers as the camera turns.
        if(Math.abs(a.bend)>.014 || Math.abs(b.bend)>.014){
          const line=p=>clamp(p.bend*46,-2.35,2.35);
          for(const x of [-.54,.54]){
            const track=(p,left)=>point(p,line(p)+x+left,.007);
            quad(track(a,-.165),track(a,.165),track(b,.165),track(b,-.165),color(0x353946),5);
          }
        }
        if((base+j*3)%9===0){
          const s=cos(d*PI/15)>0?1:-1;
          const x=s*(2.9+.56*cos(d*17.1)),w=.24+.2*sin(d);
          quad(point(a,x-w,.009),point(a,x+.09,.009),point(b,x+w,.009),point(b,x-w*.2,.009),color(0x303b50),6);
        }
        for(const s of [-1,1]){
          ribbon(s*4.28,s*8.8,-.013,0x596839,stripe?.95:1);
          ribbon(s*4.13,s*4.32,.018,white);
          ribbon(s*4.3,s*4.94,.019,stripe?red:white);
          ribbon(s*4.91,s*5.67,.016,0x306858);
          ribbon(s*5.48,s*5.68,.024,0x203c36);
          const k=s*5.68,accent=base>=360&&base<435?0x37b7c7:base>=585&&base<675?red:gold;
          const wall=((j>>1)+base/3)%2?accent:ink;
          quad(point(a,k,0),point(a,k,.56),point(b,k,.56),point(b,k,0),color(wall,.83));
          quad(point(a,k,.56),point(a,k+s*.46,.56),point(b,k+s*.46,.56),point(b,k,.56),color(wall,1.12));
          const inset=k-.012*s;
          quad(point(a,inset,.09),point(a,inset,.16),point(b,inset,.16),point(b,inset,.09),color(ink,.76));
          if(j%4===0){
            box(a,k,.59,0,.27,.06,.1,white,2);
          }
        }
        if(d>lapLength-28 && j%3===0){
          const x=((d*2)%2?1:-1)*1.18;
          box(a,x,.012,0,1.75,.008,.105,white);
          for(const s of [-1,1])box(a,x+s*.84,.012,-.22,.08,.008,.5,white);
        }
      }
      const p=at(base), s=base%30===0?1:-1;
      box(p,6.45*s,3,0,.15,6,.15,ink);
      box(p,6.45*s,6,0,.33,.85,2.1,ink);
      box(p,6.21*s,6,0,.16,.6,1.95,white,2);
      lights.push(point(p,6.12*s,6));
      for(const sign of [-1,1]){
        if(base%15===0 && Math.abs(at(base+12).bend)>.027 && Math.sign(at(base+12).bend)!==sign){
          const post=at(base+6);
          box(post,sign*5.96,.85,.08,.11,.76,.11,ink);
          box(post,sign*5.93,1.7,0,1.2,1.1,.09,ink);
          const dir=at(base+12).bend>0?1:-1;
          for(const y of [-1,1]){
            const v=(x,h)=>point(post,sign*5.93+dir*x,1.7+y*h,-.078);
            quad(v(-.4,.44),v(-.07,.44),v(.39,0),v(.06,0),color(gold),2);
          }
        }
      }
      // Separate the track from the stands so the latter can be culled
      // without affecting the road, even when looking down the pit straight.
      store(groups,middle.x,middle.z,15);
      if(base<=30||base>=lapLength-30){
        // Pit garages and spectator stand beside the grid.
        box(middle,-10,1.65,0,4,3.3,15,0x4a5163);
        box(middle,-10,3.4,0,5.3,.24,15,ink);
        box(middle,-7.95,3.14,0,.24,.15,15,gold,2);
        for(let j=-6;j<=6;j+=3){
          box(middle,-7.9,1.4,j,.2,2.65,2.54,0x1a202b);
          box(middle,-7.78,2.5,j,.18,.09,2.17,white,2);
        }
        const pit=at(base+7.5,-10);
        store(groups,pit.x,pit.z,9);
        fans.stand(middle,1,5);
        fans.stand(middle,-1,1,true);
        box(middle,10,5.1,0,6,.19,15,ink);
        for(const t of [-7,7])box(middle,11,2.5,t,.14,5,.14,ink);
        const stand=at(base+7.5,10);
        store(groups,stand.x,stand.z,10);
      }
      if(vertices.length)store(groups,middle.x,middle.z,19);
      if([60,195,390,585,660].includes(base)){
        const outside=-Math.sign(middle.bend)||-1;
        fans.stand(middle,outside,3);
      }
    }
    // Marshal posts, observation tower and painted turn markers. The dark
    // outer faces of these boards carry chevrons only on the approach side.
    for(const zone of V.corners){
      const s=-zone.dir;
      const post=at(zone.entry-16);
      box(post,6.48*s,1.45,0,.14,2.9,.14,ink);
      box(post,6.48*s,2.46,0,1.3,1.32,.12,white,2);
      box(post,6.48*s,3.12,0,1.3,.12,.16,red,2);
      store(groups,post.x,post.z,10);
      const marshal=at(zone.apex,s*8);
      box(marshal,0,.94,0,2.48,1.88,2.85,ink);
      box(marshal,0,2.27,0,2.33,.82,2.7,0x73abc2);
      box(marshal,0,2.79,0,2.8,.18,3.1,gold);
      for(const x of [-.96,0,.96])box(marshal,x,2.28,-1.37,.08,.84,.12,ink);
      box(marshal,0,.99,-1.44,1.98,.15,.05,gold);
      store(groups,marshal.x,marshal.z,4);
      for(const offset of [-27,-24,-21]){
        const flag=at(zone.entry+offset);
        box(flag,s*6.18,1.51,0,.06,3,.07,silver);
        box(flag,s*6.18,2.37,0,.74,1.8,.08,offset===-24?ink:gold);
        box(flag,s*6.18,1.84,-.05,.75,.16,.025,white,2);
      }
      store(groups,post.x,post.z,16);
    }
    for(const d of [27,211,652]){
      const tower=at(d,-13);
      box(tower,0,3.9,0,3.4,7.8,3.3,0x444c62);
      for(const x of [-1.73,1.73])box(tower,x,3.95,0,.17,7.9,3.7,ink);
      for(const y of [2,4,6,7.8])box(tower,0,y,0,3.65,.17,3.58,white);
      box(tower,0,8.1,0,4.89,.67,4.75,ink);
      box(tower,0,9.3,0,4.36,1.8,4.2,0x6ba3b3);
      box(tower,0,10.3,0,5.28,.19,5.2,ink);
      box(tower,0,10.49,0,5.28,.18,5.2,gold,2);
      for(const x of [-2.17,-1.1,0,1.1,2.17])box(tower,x,9.3,-2.12,.11,1.8,.12,ink);
      for(const z of [-1,0,1])box(tower,2.18,9.3,z,.11,1.8,.12,ink);
      box(tower,-1.7,12,0,.09,3,.12,silver);
      box(tower,-1.7,13.53,0,.23,.23,.23,red,2);
      store(groups,tower.x,tower.z,8);
    }
    const gate=at(0);
    for(const dir of [-1,1])box(gate,dir*5.3,2.15,.075,.42,4.3,.35,ink);
    box(gate,0,4.71,0,11.1,1.5,.48,ink);
    box(gate,0,3.925,0,11.1,.089,.52,gold,2);
    for(const side of [-1,1])for(let i=0;i<6;i++)for(let j=0;j<4;j++){
      if((i+j)%2===0)box(gate,side*(3.42+i*.348),4.18+j*.354,-.252,.348,.354,.03,white,2);
    }
    for(let i=0;i<24;i++)for(let j=0;j<3;j++)
      box(gate,(i-11.5)*.35,.019,(j-1)*.35,.35,.012,.35,(i+j)%2?white:ink);
    signs.push({p:gate,center:point(gate,0,4.68,-.27),text:'TEAM VAJRA'});
    store(groups,gate.x,gate.z,10);
    const grove=V.makeGrove({vertex,color,store,groups});
    return {groups,lights,signs,grove,fans};
  }

  // Smooth slicks keep their highlights in world light. A shallow rim insert
  // rotates around the axle. Front wheels steer about their own centres.
  function buildWheel(front){
    const parts=[],rad=front?.127:.14,w=front?.064:.09;
    const ring=(a,r,x)=>[x,rad+r*sin(a),r*cos(a)];
    const profile=[[-w,.84],[-w*.79,1],[w*.79,1],[w,.84]];
    for(let i=0;i<22;i++){
      const a=i*PI/11,b=(i+1)*PI/11;
      for(let j=0;j<3;j++){
        const [x,r]=profile[j],[y,t]=profile[j+1];
        const tread=(angle,rx,rr,l)=>{
          const slope=[-.87,-.18,.18,.87][l],z=Math.sqrt(1-slope*slope);
          vertex(ring(angle,rr*rad,rx),color(0x25262b),7,0,0,[slope,z*sin(angle),z*cos(angle)]);
        };
        tread(a,x,r,j);tread(b,x,r,j);tread(b,y,t,j+1);
        tread(b,y,t,j+1);tread(a,y,t,j+1);tread(a,x,r,j);
      }
      for(const sign of [-1,1]){
        const x=w*sign;
        for(const [lo,hi,paint] of [[0,.49,0x16181a],[.49,.56,silver],[.56,.69,0x0c1018],[.69,.73,gold],[.73,.84,0x1d2027]]){
          const pad=(a,r)=>vertex(ring(a,r*rad,x),color(paint),paint===silver?8:paint===gold?12:7,0,0,[sign,0,0]);
          pad(a,lo);pad(b,lo);pad(b,hi);pad(b,hi);pad(a,hi);pad(a,lo);
        }
      }
    }
    store(parts,0,0,.2);
    for(const sign of [-1,1]){
      const x=(w+.002)*sign;
      for(let i=0;i<5;i++){
        const a=i*2*PI/5;
        quad(ring(a-.55,.018,x),ring(a+.55,.018,x),ring(a+.08,rad*.52,x),ring(a-.08,rad*.52,x),color(silver),4);
      }
      quad(ring(0,.014,x),ring(PI/2,.014,x),ring(PI,.014,x),ring(PI*1.5,.014,x),color(gold),4);
    }
    store(parts,0,0,.2);
    return parts;
  }
  function create3D(canvas){
    const gl=canvas.getContext('webgl',{antialias:true,alpha:true,premultipliedAlpha:false,powerPreference:'high-performance'});
    if(!gl)return soft3D(canvas);
    const program=gl.createProgram();
    function shader(type,source){
      const stage=gl.createShader(type);
      gl.shaderSource(stage,source);gl.compileShader(stage);
      if(!gl.getShaderParameter(stage,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(stage));
      gl.attachShader(program,stage);
    }
    shader(gl.VERTEX_SHADER,`
      attribute vec3 pos,rgb,attr,normal;
      uniform vec3 eye,body,tint,axle;
      uniform vec4 angle,screen;
      varying vec3 col,world,N;
      varying vec4 tex;
      void main(){
        float y=(pos.y-axle.z)*axle.y+pos.z*axle.x+axle.z;
        float f=pos.z*axle.y-(pos.y-axle.z)*axle.x;
        vec3 p=vec3(pos.x*angle.w+f*angle.z,y,f*angle.w-pos.x*angle.z)+body;
        float nz=normal.z*axle.y-normal.y*axle.x;
        N=vec3(normal.x*angle.w+nz*angle.z,normal.y*axle.y+normal.z*axle.x,nz*angle.w-normal.x*angle.z);
        vec3 r=p-eye;
        float side=r.x*angle.y-r.z*angle.x;
        float z=r.z*angle.y+r.x*angle.x;
        gl_Position=vec4(side*screen.x+screen.z*z,r.y*screen.y+screen.w*z,1.002*z-.2002,z);
        col=attr.x==3.0?tint*rgb.r:rgb;
        if(attr.x==12.0||attr.x==13.0)col=tint*rgb.r;
        world=p;
        tex=vec4(attr,z);
      }
`);
    shader(gl.FRAGMENT_SHADER,`
      precision highp float;
      varying vec3 col,world,N;
      varying vec4 tex;
      uniform vec3 eye,fog;
      uniform sampler2D leaves;
      uniform float density,storm,flash,detail;
      float grain(vec2 p){
        vec3 p3=fract(p.xyx*.1031);
        p3+=dot(p3,p3.yzx+33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
      const vec3 sun=vec3(.421,.375,.826);
      vec3 surface(float m,vec3 v){
        vec3 n=normalize(N);
        if(dot(n,v)<0.)n=-n;
        vec3 h=reflect(-v,n);
        float rim=pow(max(0.,1.-dot(v,n)),3.);
        float light=max(0.,dot(n,sun));
        float upper=clamp(.5+.5*n.y,0.,1.);
        vec3 warm=mix(vec3(1.,.75,.5),vec3(.6,.8,1.),storm);
        vec3 env=mix(vec3(.12,.136,.164),mix(fog,vec3(.22,.41,.68),smoothstep(.06,.8,h.y)),smoothstep(-.09,.08,h.y));
        vec3 c=col*(.35+.44*upper)+col*warm*(.55-.26*storm)*light;
        float rough=m==7.?15.:m==8.?85.:m==10.||m==13.?9.:m==11.?150.:64.;
        float shine=m==7.?.113:m==8.?.89:m==10.||m==13.?.055:m==11.?.91:m==14.?.18:m==16.?.21:.45;
        float hotspot=pow(max(0.,dot(h,sun)),rough);
        float strip=exp(-abs(h.y-.37)*42.)*smoothstep(.1,.63,abs(h.x));
        float band=pow(max(0.,1.-abs(h.y-.67)),12.);
        if(m==11.)c=mix(vec3(.016,.037,.068),vec3(.058,.36,.61),smoothstep(-.42,.4,h.y))+
          vec3(.32,.64,.81)*exp(-abs(h.y-.14)*10.);
        if(m==16.||m==10.){
          vec2 st=vec2(world.x+world.z,world.y)*440.;
          c*=.95+.047*sin(st.x+st.y)*sin(st.y-st.x);
        }
        if((m==11.||m==12.||m==9.)&&detail>=2.){
          // Thin overhead strip lights sweep across the visor and enamel.
          float bars=pow(max(0.,cos(atan(h.z,h.x)*11.)),18.);
          float ceiling=exp(-abs(h.y-.295)*88.);
          c+=vec3(.65,.82,1.)*bars*ceiling*(m==11.?.94:.52);
          float rimlight=pow(max(0.,1.-dot(v,n)),4.);
          c+=warm*rimlight*(.08+.15*max(0.,h.y));
        }
        if(m==15.)return vec3(.85,.083,.03);
        if(m==7.)c*=.93+.12*grain(floor(world.xz*842.));
        if(m==8.)c*=.63;
        c+=shine*(env*(.27+.35*rim)+warm*hotspot+vec3(.74,.87,1.)*(strip*.47+band*.43));
        c+=rim*(.08+.24*shine)*warm*(.31+light);
        c*=.77+.23*smoothstep(.03,.34,world.y);
        return c*mix(vec3(1.),vec3(.81,.91,1.09),storm)+flash*.2;
      }
      void main(){
        float d=tex.w,mat=floor(tex.x+.5);
        vec3 c=col;
        float mist=1.-exp(-pow(max(0.,d-5.)*density,1.72));
        vec3 light=mix(vec3(1.05,.96,.92),vec3(.57,.71,.88),storm)+flash*.38;
        vec3 v=normalize(eye-world);
        if(mat>17.5){
          gl_FragColor=vec4(.018,.023,.045,col.r*(1.-mist));
          return;
        }
        if(mat>16.5){
          vec4 leaf=texture2D(leaves,tex.yz);
          if(leaf.a<.44)discard;
          c=leaf.rgb*col*mix(vec3(1.17,.95,.77),vec3(.54,.71,.95),storm);
        }else if(mat>6.5&&mat<16.5)c=surface(mat,v);
        else if(mat>.5 && mat<1.5){
          float x=tex.y,z=tex.z;
          float n=grain(floor(world.xz*94.))-.5;
          float cloud=grain(floor(world.xz*13.))-.5;
          float pools=pow(.5+.5*cos(z*.418879),3.);
          float pos=x-3.72*cos(z*.20944);
          float glint=pow(max(0.,dot(reflect(-v,vec3(0.,1.,0.)),sun)),28.);
          c=c*light*(.85+(.32*n+.08*cloud)*(1.-smoothstep(4.,29.,d)));
          c+=vec3(.125,.124,.16)*pools*(.39+.43*exp(-abs(pos)*.68));
          c+=vec3(.21,.34,.54)*storm*exp(-abs(pos)*1.6)*(.8+n)*(.5+pools);
          c+=vec3(.42,.231,.13)*(1.-storm)*glint*(.7+n*.76);
          c+=fog*(.09+.18*storm)*pow(max(0.,1.-v.y),5.);
          if(detail>=1.){
            float line=x+.38*sin(z*.056)+.21*cos(z*.19);
            float groove=abs(abs(line)-.57);
            float polish=(1.-smoothstep(.025,.26,groove))*(.67+cloud*.4);
            c*=1.-.178*polish;
            if(detail>=2.){
              float seam=1.-smoothstep(.002,.026,abs(x-1.96-.02*cos(.72*z)));
              c*=1.-.23*seam;
              float puddles=smoothstep(.4,1.22,.59*sin(z*.92+x)+.71*cos(x*3.17-z*.61)+cloud*.3);
              float slant=exp(-abs(pos+cloud*.11)*(.87+cloud*.5));
              c+=storm*(puddles+.19)*slant*(.57+n*.39)*vec3(.37,.45,.54);
              c+=vec3(.95,.68,.33)*(1.-storm)*pow(glint,3.)*(.09+.13*polish);
            }
          }
        }else if(mat>5.5&&mat<6.5){
          if(storm<.5)discard;
          c=vec3(.11,.163,.223)+.044*grain(floor(world.xz*16.));
        }else if(mat>1.5&&mat<2.5)c*=1.32;
        else if(mat<2.5||mat>4.5)c*=light;
        gl_FragColor=vec4(mix(c,fog,mist),1.);
      }
`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
    const loc={};
    for(const key of ['body','axle','eye','angle','screen','fog','density','storm','flash','tint','detail'])
      loc[key]=gl.getUniformLocation(program,key);
    const attrs=['pos','rgb','attr','normal'].map(name=>gl.getAttribLocation(program,name));
    attrs.forEach(i=>gl.enableVertexAttribArray(i));
    const canopy=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,canopy);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
    let camera;
    return {
      begin(cam){
        camera=cam;
        gl.viewport(0,0,canvas.width,canvas.height);
        gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        gl.uniform3f(loc.eye,cam.x,cam.y,cam.z);
        gl.uniform4f(loc.screen,2*cam.f/cam.w,2*cam.f/cam.h,2*cam.cx/cam.w-1,1-2*cam.cy/cam.h);
        gl.uniform3fv(loc.fog,cam.fog);
        gl.uniform1f(loc.density,cam.density);
        gl.uniform1f(loc.storm,cam.storm?1:0);
        gl.uniform1f(loc.flash,cam.flash);
        gl.uniform1f(loc.detail,cam.tier);
      },
      draw(mesh,body){
        if(!mesh.buffer){
          if(mesh.atlas)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,mesh.size,mesh.size,0,gl.RGBA,gl.UNSIGNED_BYTE,mesh.atlas);
          mesh.buffer=gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);gl.bufferData(gl.ARRAY_BUFFER,mesh.data,gl.STATIC_DRAW);
        }else gl.bindBuffer(gl.ARRAY_BUFFER,mesh.buffer);
        attrs.forEach((i,j)=>gl.vertexAttribPointer(i,3,gl.FLOAT,false,STRIDE*4,j*12));
        if(mesh.dirty){gl.bufferSubData(gl.ARRAY_BUFFER,0,mesh.data.subarray(0,mesh.count*STRIDE));mesh.dirty=false;}
        gl.uniform3f(loc.body,body?.x||0,body?.lift||0,body?.z||0);
        gl.uniform3f(loc.axle,body?.sn||0,body?.cs??1,body?.rad||0);
        gl.uniform4f(loc.angle,camera.fx,camera.fz,body?.fx||0,body?.fz??1);
        gl.uniform3fv(loc.tint,body?.tint||[1,1,1]);
        if(mesh.shadow){
          gl.enable(gl.BLEND);
          gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
          gl.depthMask(false);
        }
        gl.drawArrays(gl.TRIANGLES,0,mesh.count??mesh.data.length/STRIDE);
        if(mesh.shadow){gl.depthMask(true);gl.disable(gl.BLEND);}
      },
      end(){},
      gpu:true
    };
  }


  // Shared-mesh depth-buffer fallback for browsers with WebGL disabled.
  function soft3D(canvas){
    const ctx=canvas.getContext('2d');
    let cam,W,H,image,pixels,depth;
    // Each lookup represents 10 cm. Build once per weather mode, outside
    // the raster loop, to avoid two powers for every visible triangle.
    const haze=density=>Float32Array.from({length:1100},(_,i)=>
      1-Math.exp(-Math.pow(Math.max(0,i*.1-5)*density,1.72)));
    const wetMist=haze(.035),sunMist=haze(.019);
    let fog;
    // Direct sunlight and a cool sky reflection. Interpolate vertex lighting in
    // software so the helmet, tyres and shell stay smooth without WebGL.
    const rgbA=[0,0,0],rgbB=[0,0,0],rgbC=[0,0,0];
    const shaded=[rgbA,rgbB,rgbC];
    // Adjacent faces share most vertices. Index each vehicle mesh once so
    // lighting work in the software renderer scales with the unique vertices.
    function lightingCache(data){
      const n=data.length/STRIDE,keys=new Map(),index=new Uint32Array(n);
      for(let j=0;j<n;j++){
        const b=j*STRIDE,key=data.subarray(b,b+STRIDE).join(',');
        let k=keys.get(key);
        if(k===undefined){k=keys.size;keys.set(key,k);}
        index[j]=k;
      }
      return {index,rgb:new Float32Array(3*keys.size),ready:new Uint8Array(keys.size)};
    }
    function shade(out,mat,ar,ag,ab,nx,ny,nz,vx,vy,vz,y){
      const inv=1/Math.sqrt(vx*vx+vy*vy+vz*vz+.000001);
      vx*=inv;vy*=inv;vz*=inv;
      let nv=nx*vx+ny*vy+nz*vz;
      if(nv<0){nx=-nx;ny=-ny;nz=-nz;nv=-nv;}
      const x=2*nv*nx-vx,b=2*nv*ny-vy,z=2*nv*nz-vz;
      const rim=(1-nv)**3,lit=Math.max(0,.421*nx+.375*ny+.826*nz);
      const strength=mat===7?.119:mat===8?.92:mat===10||mat===13?.05:mat===11?.92:mat===14?.18:mat===16?.19:.46;
      let spot=Math.max(0,x*.421+b*.375+z*.826);
      spot*=spot;spot*=spot;spot*=spot;
      if(strength>.1)spot*=spot;
      if(strength>.25){spot*=spot;spot*=spot;}
      const env=.11+.68*clamp((b+.06)*8,0,1)-.34*clamp(b,0,1);
      const band=Math.max(0,1-Math.abs(b-.37)*25)*clamp((Math.abs(x)-.1)*2,0,1)*.46+
        Math.max(0,1-Math.abs(b-.68)*5)**2*.45;
      const reflection=strength*(env*(.25+.34*rim)+band);
      const sunlit=spot*strength+(lit+.38)*rim*(.08+.24*strength);
      const brightness=(.77+.23*clamp((y-.03)*3.3,0,1))*(mat===8?.65:1);
      const amb=(.57+.22*ny)*brightness;
      const diff=lit*(cam.storm?.29:.55)*brightness;
      if(mat===11){
        const t=clamp((b+.42)*1.25,0,1);
        const horizon=Math.max(0,1-Math.abs(b-.14)*4.7)**2;
        ar=.023+.052*t+.31*horizon;ag=.054+.34*t+.63*horizon;ab=.101+.57*t+.81*horizon;
      }
      if(mat===15){out[0]=215;out[1]=22;out[2]=8;return;}
      const flash=cam.flash*.2;
      out[0]=255*(ar*amb+(ar*diff+sunlit)*(cam.storm?.53:1)+reflection*.75+flash);
      out[1]=255*(ag*amb+(ag*diff+sunlit)*(cam.storm?.79:.75)+reflection*.9+flash);
      out[2]=255*(ab*amb+(ab*diff+sunlit)*(cam.storm?1:.48)+reflection+flash);
    }
    // Microtexture is anchored in world coordinates so it stays planted on
    // the asphalt as the player changes speed and direction.
    const grit=new Int8Array(65536);
    for(let i=0,s=713;i<grit.length;i++){
      s=s*16807%2147483647;grit[i]=Math.round(22*(s/2147483647-.5));
    }
    function triangle(a,b,c,rgb,material=0,smooth=false){
      let ca=rgbA,cb=rgbB,cc=rgbC;
      if((a.y<0&&b.y<0&&c.y<0)||(a.y>=H&&b.y>=H&&c.y>=H))return;
      let tmp;
      if(a.y>b.y){tmp=a;a=b;b=tmp;tmp=ca;ca=cb;cb=tmp;}
      if(a.y>c.y){tmp=a;a=c;c=tmp;tmp=ca;ca=cc;cc=tmp;}
      if(b.y>c.y){tmp=b;b=c;c=tmp;tmp=cb;cb=cc;cc=tmp;}
      const ab=b.y-a.y,ac=c.y-a.y,bc=c.y-b.y;
      const width=b.x-a.x,height=c.x-a.x;
      const area=width*ac-height*ab;
      if(Math.abs(area)<.028||ac<.00001)return;
      const step=(ac*(b.q-a.q)-ab*(c.q-a.q))/area;
      const long=height/ac,dq=(c.q-a.q)/ac;
      const top=ab>0?width/ab:0,low=bc>0?(c.x-b.x)/bc:0;
      const end=Math.min(H,Math.ceil(c.y));
      let dr,dg,db,ur,ug,ub;
      if(smooth){
        dr=(ac*(cb[0]-ca[0])-ab*(cc[0]-ca[0]))/area;
        dg=(ac*(cb[1]-ca[1])-ab*(cc[1]-ca[1]))/area;
        db=(ac*(cb[2]-ca[2])-ab*(cc[2]-ca[2]))/area;
        ur=(cc[0]-ca[0])/ac;ug=(cc[1]-ca[1])/ac;ub=(cc[2]-ca[2])/ac;
      }
      for(let y=Math.max(0,Math.ceil(a.y));y<end;y++){
        const x0=a.x+(y-a.y)*long;
        const x1=y<b.y?a.x+(y-a.y)*top:b.x+(y-b.y)*low;
        const start=Math.max(0,Math.ceil(Math.min(x0,x1)-.00001));
        const stop=Math.min(W,Math.ceil(Math.max(x0,x1)+.00001));
        if(stop<=start)continue;
        let depthHere=a.q+(y-a.y)*dq+(start-x0)*step;
        let k=start+y*W,to=stop+y*W;
        if(material===18){
          let alpha=ca[0]+(y-a.y)*ur+(start-x0)*dr;
          for(;k<to;k++,depthHere+=step,alpha+=dr)if(depthHere>=depth[k]&&pixels[k]){
            const bg=pixels[k],l=1-alpha;
            pixels[k]=0xff000000|(((bg&255)*l+5*alpha)|0)|
              ((((bg>>8)&255)*l+6*alpha)<<8)|((((bg>>16)&255)*l+11*alpha)<<16);
          }
        }else if(smooth){
          let r=ca[0]+(y-a.y)*ur+(start-x0)*dr;
          let g=ca[1]+(y-a.y)*ug+(start-x0)*dg;
          let b=ca[2]+(y-a.y)*ub+(start-x0)*db;
          for(;k<to;k++,depthHere+=step,r+=dr,g+=dg,b+=db)if(depthHere>=depth[k]){
            const delta=material===10||material===16?((k^y)&1)?2:-2:0;
            pixels[k]=0xff000000|(clamp(r+delta,0,255)|0)|(clamp(g+delta,0,255)<<8)|(clamp(b+delta,0,255)<<16);
            depth[k]=depthHere;
          }
        }else if((material===1||material===5||material===6)&&y>cam.cy+cam.f*.066){
          const scale=cam.y/(y-cam.cy),d=cam.f*scale,side=(start-cam.cx)*scale;
          let x=(cam.x+cam.fx*d+cam.fz*side)*94,z=(cam.z+cam.fz*d-cam.fx*side)*94;
          const ux=cam.fz*94,uz=-cam.fx*94;
          const amount=Math.min(1,14/d)*(material===1?1:.48);
          const glint=cam.storm?0:Math.max(0,cam.fx*.453+cam.fz*.892);
          const intensity=glint>0?glint**8*clamp(1-Math.abs(d-6)*.17,0,1):0;
          const hot=cam.cx+((.453*cam.fz-.892*cam.fx)*cam.f);
          for(let col=start;k<to;k++,col++,x+=ux*scale,z+=uz*scale,depthHere+=step)if(depthHere>=depth[k]){
            const coarse=cam.tier>=2?grit[(((x>>3)&255)<<8)|((z>>3)&255)]*.24:0;
            const grain=(grit[((x&255)<<8)|(z&255)]+coarse)*amount;
            const glow=clamp(1-Math.abs(col-hot)/(.33*cam.f),0,1)*intensity*(26+grain);
            const value=rgb+((grain+glow*.5)|0)*65793+((glow*.65)|0)+(((glow*.24)|0)<<8);
            pixels[k]=value;depth[k]=depthHere;
          }
        }else for(;k<to;k++,depthHere+=step){
          if(depthHere>=depth[k]){depth[k]=depthHere;pixels[k]=rgb;}
        }
      }
    }
    const tmp=Array.from({length:3},()=>({x:0,y:0,z:0,q:0}));
    function clip(coords){
      const out=[];
      let prev=coords[2];
      for(const cur of coords){
        if((prev.z<.18)!==(cur.z<.18)){
          const t=(.18-prev.z)/(cur.z-prev.z);
          out.push({x:prev.x+(cur.x-prev.x)*t,y:prev.y+(cur.y-prev.y)*t,z:.18});
        }
        if(cur.z>=.18)out.push(cur);
        prev=cur;
      }
      return out;
    }
    return {
      gpu:false,
      begin(camera){
        cam=camera;fog=cam.storm?wetMist:sunMist;
        if(W!==cam.w||H!==cam.h){
          W=cam.w;H=cam.h;
          image=ctx.createImageData(W,H);depth=new Float32Array(W*H);
          pixels=new Uint32Array(image.data.buffer);
        }
        pixels.fill(0);depth.fill(0);
      },
      draw(mesh,body){
        const data=mesh.data,dx=(body?.x||0)-cam.x,dz=(body?.z||0)-cam.z;
        const fx=body?.fx||0,fz=body?.fz??1;
        const lift=body?.lift||0,sn=body?.sn||0,cs=body?.cs??1,rad=body?.rad||0;
        // Transform once per object. Static track meshes use identity axes.
        const shiftX=dx*cam.fz-dz*cam.fx,shiftZ=dx*cam.fx+dz*cam.fz;
        const right=fz*cam.fz+fx*cam.fx,along=fx*cam.fz-fz*cam.fx;
        const cache=body&&!mesh.shadow&&data[6]>=7?(mesh.cache??=lightingCache(data)):null;
        if(cache)cache.ready.fill(0);
        for(let i=0,max=mesh.count===undefined?data.length:mesh.count*STRIDE;i<max;i+=STRIDE*3){
          let near=1e6,far=0;
          for(let j=0;j<3;j++){
            const k=i+j*STRIDE;
            const y=data[k+1]-rad,forward=data[k+2]*cs-y*sn;
            const a=tmp[j];
            a.x=shiftX+data[k]*right+forward*along;
            a.z=shiftZ+forward*right-data[k]*along;
            a.y=cam.y-(y*cs+data[k+2]*sn+rad+lift);
            if(a.z>far)far=a.z;if(a.z<near)near=a.z;
          }
          if(far<.18||near>96)continue;
          const pts=near<.18?clip(tmp):tmp;
          if(pts.length<3)continue;
          for(const a of pts){a.q=1/a.z;a.x=cam.cx+a.x*a.q*cam.f;a.y=cam.cy+a.y*a.q*cam.f;}

          if(pts[0].x<0&&pts[1].x<0&&pts[2].x<0&&pts.length===3)continue;
          if(pts[0].x>W&&pts[1].x>W&&pts[2].x>W&&pts.length===3)continue;
          if(pts.length===3&&((pts[0].y<0&&pts[1].y<0&&pts[2].y<0)||(pts[0].y>=H&&pts[1].y>=H&&pts[2].y>=H)))continue;
          const mist=far<5?0:fog[Math.min(1099,Math.floor((near+far)*5))];
          const m=data[i+6];
          if(m===6&&!cam.storm)continue;
          if(m===18){
            if(near>=.18){
              for(let j=0;j<3;j++)shaded[j][0]=data[i+j*STRIDE+3]*(1-mist);
              triangle(pts[0],pts[1],pts[2],0,m,true);
            }
            continue;
          }
          if(m>=7&&m<=16&&pts.length===3&&near>=.18){
            // Skip subpixel triangles that meet no integer sample in the scan converter.
            const a=pts[0],b=pts[1],d=pts[2];
            if(Math.ceil(Math.min(a.y,b.y,d.y))>=Math.max(a.y,b.y,d.y)||
               Math.ceil(Math.min(a.x,b.x,d.x)-.00001)>Math.max(a.x,b.x,d.x))continue;
            const tint=m===12||m===13;
            const red=tint?body.tint[0]:data[i+3],green=tint?body.tint[1]:data[i+4],blue=tint?body.tint[2]:data[i+5];
            for(let j=0;j<3;j++){
              const values=shaded[j],id=cache.index[i/STRIDE+j],offset=id*3;
              if(cache.ready[id]){
                values[0]=cache.rgb[offset];values[1]=cache.rgb[offset+1];values[2]=cache.rgb[offset+2];
                continue;
              }
              const k=i+j*STRIDE,v=data[k+2]*cs-(data[k+1]-rad)*sn;
              const vx=-dx-data[k]*fz-v*fx,vz=-dz-v*fz+data[k]*fx;
              const ny=data[k+10]*cs+data[k+11]*sn,nz=data[k+11]*cs-data[k+10]*sn;
              const h=(data[k+1]-rad)*cs+data[k+2]*sn+rad+lift;
              shade(values,m,red,green,blue,data[k+9]*fz+nz*fx,ny,nz*fz-data[k+9]*fx,vx,cam.y-h,vz,h);
              if(mist>.0001)for(let q=0;q<3;q++)values[q]+=(255*cam.fog[q]-values[q])*mist;
              cache.ready[id]=1;
              cache.rgb[offset]=values[0];cache.rgb[offset+1]=values[1];cache.rgb[offset+2]=values[2];
            }
            triangle(pts[0],pts[1],pts[2],0,m,true);
            continue;
          }
          const f=(m===1?.98+.068*cos(data[i+8]*.419):m===2?1.4:1)+(cam.flash*.35);
          let packed=0xff000000;
          for(let j=0;j<3;j++){
            const val=m===3?body.tint[j]*data[i+3]:data[i+3+j];
            const light=cam.storm&&(m<2||m===5)?.57+j*.13:1;
            packed|=clamp(255*(f*val*light*(1-mist)+cam.fog[j]*mist),0,255)<<(8*j);
          }
          triangle(pts[0],pts[1],pts[2],packed,m);
          if(pts.length===4)triangle(pts[0],pts[2],pts[3],packed,m);
        }
      },
      leaves(items,levels){
        for(const p of items){
          const level=p.width>133?0:p.width>56?1:p.width>24?2:3;
          const data=levels[level],n=192>>level,stride=n*2;
          const x0=Math.max(0,Math.ceil(p.sx)),x1=Math.min(W,Math.ceil(p.sx+p.width));
          const y0=Math.max(0,Math.ceil(p.sy)),y1=Math.min(H,Math.ceil(p.sy+p.height));
          const step=(n-2)/p.width*(p.flip?-1:1);
          const u0=n*(p.style%2)+(p.flip?n-1:1)+(x0-p.sx)*step;
          const v0=n*(p.style>>1)+1,q=1/p.depth;
          const mist=fog[Math.floor(p.depth*10)],lit=p.light*(1-mist);
          const red=lit*(cam.storm?.54:1.17),green=lit*(cam.storm?.71:.95),blue=lit*(cam.storm?.95:.77);
          const R=cam.fog[0]*mist*255,G=cam.fog[1]*mist*255,B=cam.fog[2]*mist*255;
          for(let y=y0;y<y1;y++){
            const row=((v0+(y-p.sy)*(n-2)/p.height)|0)*stride;
            let u=u0;
            for(let k=y*W+x0,end=y*W+x1;k<end;k++,u+=step){
              if(depth[k]>=q)continue;
              const o=(row+(u|0))*4;if(!data[o+3])continue;
              const r=Math.min(255,data[o]*red+R),g=data[o+1]*green+G,b=data[o+2]*blue+B;
              pixels[k]=0xff000000|(r|0)|(g<<8)|(b<<16);
              depth[k]=q;
            }
          }
        }
      },
      end(){ctx.putImageData(image,0,0);}
    };
  }

  // Horizon and luminous foreground effects are independent of mesh resolution.
  const rgb=(c,a=1)=>'rgba('+c.map(x=>Math.round(x*255)).join(',')+','+a+')';
  function glow(ctx,x,y,r,c){
    if(r<=0||x<-r||y<-r||x>ctx.canvas.width+r||y>ctx.canvas.height+r)return;
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,rgb(c,.86));g.addColorStop(.16,rgb(c,.32));g.addColorStop(1,rgb(c,0));
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  // A seamless panoramic field of layered value noise. Bake each sky once.
  const weatherSkies=[];
  function cloudPanorama(storm){
    const width=1536,height=192,canvas=document.createElement('canvas');
    canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d'),img=ctx.createImageData(width,height),pix=img.data;
    const grid=new Float32Array(65536);
    for(let i=0,s=7573;i<grid.length;i++){s=s*16807%2147483647;grid[i]=s/2147483647;}
    const smooth=f=>f*f*(3-2*f);
    const lerp=(a,b,f)=>a+(b-a)*f;
    function noise(x,y,n){
      const ix=x|0,iy=y|0,s=smooth(x-ix),t=smooth(y-iy);
      const a=ix%n,b=(ix+1)%n,k=(iy&255)*256,l=((iy+1)&255)*256;
      return lerp(lerp(grid[k+a],grid[k+b],s),lerp(grid[l+a],grid[l+b],s),t);
    }
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const h=y/height,p=x/width;
      let q=0;
      for(let a=0;a<6;a++){
        const n=8<<a;
        q+=noise(p*n,(h*.77+.22*h*h+2)*n,n)*.48*(.551**a);
      }
      const mass=smooth(clamp((q-(storm?.32:.43))*(storm?2.75:3.9),0,1)),fade=1-smooth(clamp((h-.67)*3.4,0,1));
      const rim=(1-mass)*.84+h*.41,u=4*(x+y*width);
      pix[u]=storm?15+rim*38:63+rim*172;
      pix[u+1]=storm?26+rim*38:53+rim*82;
      pix[u+2]=storm?48+rim*47:81+rim*31;
      pix[u+3]=(storm?188:161)*mass*fade;
    }
    ctx.putImageData(img,0,0);
    return canvas;
  }
  function drawClouds(ctx,c,yaw){
    if(!c.tier||!document.createElement)return;
    const variant=c.storm?1:0;
    const clouds=weatherSkies[variant]??=cloudPanorama(c.storm);
    const width=c.f*PI*2;
    const start=c.cx-(yaw/PI/2+.5)*width;
    ctx.save();ctx.globalAlpha=c.tier===1?.73:1;
    for(let x=start-width;x<c.w;x+=width){
      if(x+width>0)ctx.drawImage(clouds,x,0,width+1,c.cy);
    }
    ctx.restore();
  }
  function horizon(ctx,c) {
    const {w,h,cy,storm,flash}=c;
    const yaw=Math.atan2(c.fx,c.fz);
    const sky=ctx.createLinearGradient(0,0,0,cy);
    sky.addColorStop(0,storm?'#111932':'#33436d');
    sky.addColorStop(.52,storm?'#303e61':'#c77d89');
    sky.addColorStop(.89,storm?'#7587a0':'#ffb275');
    sky.addColorStop(1,rgb(c.fog));
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,cy+1);
    drawClouds(ctx,c,yaw);
    if(!storm){
      const sx=c.cx+Math.sin(.47-yaw)*c.f*.81;
      const sy=cy-.12*h;
      if(Math.cos(.47-yaw)>0){
        glow(ctx,sx,sy,h*.38,[1,.77,.4]);
        ctx.fillStyle='#fff7cf';ctx.beginPath();ctx.arc(sx,sy,h*.051,0,2*PI);ctx.fill();
      }
    }
    for(let j=0;j<3;j++){
      ctx.beginPath();ctx.moveTo(0,cy);
      for(let x=0;x<w+6;x+=6){
        const a=yaw+Math.atan2(x-c.cx,c.f)+j*2.2;
        const y=cy-h*(.112-j*.027+sin(a*8)*.035+sin(a*13)*.018+cos(a*43)*.007+cos(a*90)*.002);
        ctx.lineTo(x,y);
      }
      ctx.lineTo(w,cy);ctx.closePath();
      ctx.fillStyle=(storm?['#536381','#3c4766','#2f3c56']:['#b9797d','#755977','#46445c'])[j];ctx.fill();
    }
    const mist=ctx.createLinearGradient(0,cy-h*.125,0,cy);
    mist.addColorStop(0,rgb(c.fog,0));mist.addColorStop(1,rgb(c.fog));
    ctx.fillStyle=mist;ctx.fillRect(0,cy-h*.125,w,h*.13);
    ctx.fillStyle=rgb(c.fog);ctx.fillRect(0,cy,w,h);
    const base=ctx.createLinearGradient(0,cy,0,h);
    base.addColorStop(0,rgb(c.fog));base.addColorStop(.13,storm?'#343e4e':'#555740');base.addColorStop(1,'#373c38');
    ctx.fillStyle=base;ctx.fillRect(0,cy,w,h);
    if(flash>0){
      ctx.fillStyle='rgba(180,210,255,'+flash*.24+')';ctx.fillRect(0,0,w,cy);
      ctx.strokeStyle='rgba(218,243,255,'+flash+')';ctx.lineWidth=2;
      ctx.beginPath();
      const baseX=w*(c.bolt%2?.71:.28);
      ctx.moveTo(baseX,0);
      for(let i=1;i<13;i++)ctx.lineTo(baseX+h*(sin(c.bolt*23+i*3.3)*.017+i*.004),i*cy*.064);
      ctx.stroke();
    }
  }
  function project(c,p){
    const x=p[0]-c.x,z=p[2]-c.z,d=c.fx*x+c.fz*z;
    if(d<.15||d>95)return null;
    const k=c.f/d;
    return {x:c.cx+(c.fz*x-c.fx*z)*k,y:c.cy+(c.y-p[1])*k,k,d};
  }
  function visible(c,mesh){
    const x=mesh.x-c.x,z=mesh.z-c.z;
    const along=c.fx*x+c.fz*z;
    const width=Math.max(c.cx,c.w-c.cx)/c.f;
    return along>-mesh.r&&along<mesh.r+(c.storm?61:94)&&Math.abs(c.fz*x-c.fx*z)<(along+mesh.r)*width+mesh.r;
  }
  function drawMap(ctx,race){
    const {samples}=V;
    ctx.clearRect(0,0,330,196);
    const point=p=>[84+p.x,108-p.z];
    ctx.beginPath();
    for(let i=0;i<samples.length;i+=5)ctx.lineTo(...point(samples[i]));
    ctx.closePath();ctx.lineJoin='round';
    ctx.lineWidth=11;ctx.strokeStyle='#0c121bcc';ctx.stroke();
    ctx.lineWidth=5;ctx.strokeStyle='#f5f5ee';ctx.stroke();
    for(let i=race.cars.length-1;i>=0;i--){
      const car=race.cars[i];
      ctx.fillStyle='#'+car.paint.toString(16).padStart(6,'0');
      ctx.lineWidth=3;ctx.strokeStyle='#0c1019';
      ctx.beginPath();ctx.arc(...point(at(car.d)),i===0?10:6.8,0,2*PI);ctx.fill();ctx.stroke();
    }
  }
  function effects(ctx,c,r,world,bodies) {
    const {w,h}=c;
    ctx.clearRect(0,0,w,h);
    for(const light of world.lights){
      const p=project(c,light);
      if(!p||p.d>78)continue;
      glow(ctx,p.x,p.y,p.k*2.9,[.8,.88,1]);
      const ground=project(c,[light[0],.04,light[2]]);
      if(ground&&c.storm&&ground.d<37){
        glow(ctx,ground.x,ground.y,ground.k*2,[.15,.21,.3]);
        if(c.tier>=2&&ground.x>=0&&ground.x<w){
          const origin=ground.x+(c.cx-ground.x)*.26;
          ctx.save();ctx.translate(origin,ground.y+.31*ground.k);ctx.scale(.25,1);
          glow(ctx,0,.92*ground.k,ground.k*1.55,[.12,.23,.36]);ctx.restore();
          for(let j=0;j<20;j++){
            const q=j/20,dx=sin(j*26.1)*.076;
            ctx.fillStyle='rgba(135,193,243,'+(.23*(1-q))+')';
            ctx.fillRect(origin+(dx-.14)*ground.k,ground.y+(.28+q*1.74)*ground.k,.28*ground.k,1);
          }
        }
      }
    }
    const turn=V.guide(r);
    if(turn.distance>16&&turn.distance<55){
      const p=project(c,point(at(turn.turn.entry-16),-turn.turn.dir*6.48,2.46,-.09));
      if(p&&p.k>8){
        ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#101522';
        ctx.font='700 '+p.k*.85+'px Barlow, sans-serif';ctx.fillText('T'+turn.turn.index,p.x,p.y,p.k*1.04);
      }
    }
    for (const sign of world.signs){
      const p=project(c,sign.center);
      if(!p||p.d<4.2||p.d>55||Math.abs(c.fx)>.36||c.fz<0)continue;
      ctx.save();ctx.translate(p.x,p.y);ctx.transform(1,0,-.14,1,0,0);
      ctx.globalAlpha=clamp(1-p.d/60,.2,1);
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ffdb33';
      ctx.font='700 '+p.k*1.15+'px Barlow, sans-serif';ctx.fillText(sign.text,0,0,p.k*5.45);ctx.restore();
    }
    const body=bodies[0],rearView=c.fx*body.fx+c.fz*body.fz>.44;
    // Project the baseline onto the bumper plane so the lettering follows yaw.
    const facing=rearView?1:-1,depth=rearView?-.912:.95,level=rearView?.132:.124;
    const plate=project(c,point(body,0,level,depth));
    const edge=project(c,point(body,facing*.12,level,depth));
    if(plate&&edge){
      const dx=(edge.x-plate.x)/(.12*plate.k);
      const dy=(edge.y-plate.y)/(.12*plate.k);
      ctx.save();ctx.translate(plate.x,plate.y);ctx.transform(dx,dy,-.13,1,0,0);
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=rearView?'#ffcc00':'#ffffff';
      ctx.font='700 '+Math.max(9,plate.k*(rearView?.094:.063))+'px Barlow, sans-serif';
      ctx.fillText('VAJRA',0,0,plate.k*(rearView?.38:.27));
      ctx.restore();
    }
    // Tie the lights and spray to each moving axle, including rivals.
    for(let i=0;i<bodies.length;i++){
      const kart=r.cars[i],b=bodies[i];
      if(kart.finish||!rearView||i>0&&(kart.d<r.p.d||kart.d-r.p.d>28))continue;
      for(const side of [-1,1]){
        const bulb=project(c,point(b,side*.354,.164,-.924));
        if(!bulb)continue;
        if(kart.brake||(!i&&(r.braking||r.thrust))){
          const hue=kart.brake||(!i&&r.braking)?[1,.095,.025]:[.09,.58,1];
          glow(ctx,bulb.x,bulb.y,bulb.k*.255,hue);
          if(c.storm)glow(ctx,bulb.x,bulb.y+bulb.k*.19,bulb.k*.18,hue.map(v=>v*.53));
        }
        if(!c.storm||c.reduced||kart.speed<6)continue;
        ctx.fillStyle='rgba(179,212,244,.29)';
        for(let j=0;j<(i?[3,5,9,14]:[10,16,26,40])[c.tier];j++){
          const age=(r.time*2.65+j*.863+i*.49)%1;
          const x=side*(.56+age*(.10+.49*sin(j*9.1)));
          const droplet=project(c,point(b,x,.08+age*(1-age)*.99,-.74-age*Math.min(kart.speed*.068,1.56)));
          if(!droplet)continue;
          const len=Math.max(1,droplet.k*(.003+age*.006));
          ctx.fillRect(droplet.x,droplet.y,len,len*2.2);
        }
      }
    }
    if(r.impact&&!c.reduced){
      const hit=r.impact,t=r.time-hit.time;
      if(t<.35){
        const base=at(hit.d,hit.x+.56*hit.side);
        ctx.strokeStyle='rgba(255,182,62,'+(1-t/.35)+')';
        ctx.lineWidth=1.5;ctx.beginPath();
        for(let i=0;i<16;i++){
          const spark=u=>project(c,point(base,-hit.side*(i%4)*u,.16+u*(1+i%5)-6*u*u,-u*(1+i%7)));
          const a=spark(t),b=spark(t+.027);
          if(a&&b){ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);}
        }
        ctx.stroke();
      }
    }
    if(c.storm&&!c.reduced){
      ctx.lineWidth=.9;
      ctx.strokeStyle='#cbdef24d';ctx.beginPath();
      for(let i=0;i<[52,90,140,215][c.tier];i++){
        const x=(i*219.38-r.time*98+w*1000)%w, y=(i*143.97+r.time*(640+i%27*13))%h;
        ctx.moveTo(x,y);ctx.lineTo(x-3,y+h*.017);
      }
      ctx.stroke();
    }
    if(r.thrust&&!c.reduced){
      ctx.lineWidth=1.7;ctx.strokeStyle='#e5f4ff6e';ctx.beginPath();
      for(let i=0;i<36;i++){
        const a=i*7.337,b=.46+((i*.7452+r.time*1.68)%1)*.46;
        ctx.moveTo(w*(.5+cos(a)*b),h*(.5+sin(a)*b));
        ctx.lineTo(w*(.5+cos(a)*(b+.059)),h*(.5+sin(a)*(b+.06)));
      }
      ctx.stroke();
    }
  }

  V.createScene=function(){
    let canvas=document.getElementById('road');
    const sky=document.getElementById('sky').getContext('2d');
    const over=document.getElementById('weather').getContext('2d');
    const map=document.getElementById('map').getContext('2d');
    const scene=worldGeometry(),{kart,rival}=V.raceModels({vertex,store,color});
    const front=buildWheel(true),rear=buildWheel(false);
    const tracks={data:new Float32Array(110*12*STRIDE),count:0};
    let lastTrack;
    function drawSkids(r){
      if(!r.skids.length)return;
      const last=r.skids[r.skids.length-1];
      if(lastTrack!==last){
        lastTrack=last;
        const tire=(p,off)=>point(at(p.d-.56,p.x+off),0,.013);
        for(const [a,b] of r.skids)for(const s of [-.55,.55]){
          quad(tire(a,s-.074),tire(a,s+.074),tire(b,s+.074),tire(b,s-.074),color(0x242832),5);
        }
        tracks.data.set(vertices);tracks.count=vertices.length/STRIDE;
        tracks.dirty=true;vertices=[];
      }
      renderer.draw(tracks);
    }
    function part(body,x,z,angle=0,lift=0,roll=0,rad=0){
      const pos=point(body,x,0,z),s=sin(angle),c=cos(angle);
      return {x:pos[0],z:pos[2],fx:body.fx*c+body.fz*s,fz:body.fz*c-body.fx*s,
        tint:body.tint,lift,sn:sin(roll),cs:cos(roll),rad};
    }
    function drawKart(body,car,main){
      const kit=main?kart:rival;
      // Light direction is fixed in world space. The driver's shadow remains
      // on the side opposite the sun as the kart changes direction.
      if(!weatherWet)renderer.draw(shadows[1],{x:body.x,z:body.z,fx:.454,fz:.891});
      renderer.draw(shadows[0],body);
      renderer.draw(kit[0],body);
      if(main){
        for(const sign of [-1,1]){
          for(const steer of [true,false]){
            const pair=steer?front:rear;
            const rad=steer?.127:.14;
            const wheel=part(body,sign*(steer?.532:.557),steer?.576:-.567,
              steer?car.steer*.27+at(car.d).bend*1.13:0);
            renderer.draw(pair[0],wheel);
            const phase=-car.roll*.14/rad;
            wheel.sn=sin(phase);wheel.cs=cos(phase);wheel.rad=rad;
            renderer.draw(pair[1],wheel);
          }
        }
      }
      const lean=car.lean,brake=car.pitch;
      if(main){
        renderer.draw(kit[3],body);
        const steer=car.steer*.52;
        for(let j=0;j<2;j++){
          const sign=j*2-1;
          renderer.draw(kit[4+j],part(body,lean*.013-sign*(1-cos(steer))*.052,
            brake*.008,-lean*.046,-sin(steer)*.036*sign,sign*.22*steer,.317));
        }
      }
      renderer.draw(kit[1],part(body,lean*.038,brake*.034,lean*.07,-.014*brake));
      renderer.draw(kit[2],part(body,lean*.089,brake*.093,lean*.34,-.026*brake-.013*lean*lean));
    }
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    function createRenderer(){
      try {
        return create3D(canvas);
      } catch (error) {
        // A canvas that acquired a WebGL context cannot switch to Canvas 2D.
        // Use a fresh layer when the device rejects a shader or GPU setup.
        const replacement=canvas.cloneNode(false);
        canvas.replaceWith(replacement);
        canvas=replacement;
        return soft3D(canvas);
      }
    }
    let renderer=createRenderer();
    canvas.addEventListener('webglcontextlost',event=>event.preventDefault());
    canvas.addEventListener('webglcontextrestored',()=>{
      [...scene.groups,scene.grove.mesh,...scene.fans.crowds,...scene.fans.meshes,...kart,...rival,...front,...rear,tracks,...shadows].forEach(item=>delete item.buffer);
      renderer=createRenderer();
      window.dispatchEvent(new Event('vajra-renderer-restored'));
    });
    // Feathered contact shadows keep the road grain and paint visible.
    const shadows=[];
    let weatherWet=false;
    function patch(cx,cz,rx,rz,y,alpha,core){
      const v=(t,r,a)=>vertex([cx+rx*r*cos(t),y,cz+rz*r*sin(t)],[a,0,0],18);
      for(let i=0;i<18;i++){
        const a=i*PI/9,b=(i+1)*PI/9;
        v(0,0,alpha);v(a,core,alpha);v(b,core,alpha);
        v(a,core,alpha);v(a,1,0);v(b,1,0);
        v(b,1,0);v(b,core,alpha);v(a,core,alpha);
      }
    }
    patch(0,-.025,.78,1.16,.025,.49,.62);
    patch(0,-.035,.58,1.04,.026,.45,.72);
    for(const side of [-.55,.55])for(const z of [-.57,.57])patch(side,z,.149,.216,.027,.84,.5);
    store(shadows,0,0,2);
    patch(0,-1.08,.389,1.054,.021,.35,.74);
    patch(0,-1.994,.228,.39,.021,.31,.61);
    store(shadows,0,0,3);
    for(const mesh of shadows)mesh.shadow=true;
    // Resolution budgets are pixel counts. Manual presets stay fixed.
    // Auto can move down quickly and waits for sustained headroom to move up.
    const tiers=['low','medium','high','ultra'];
    const hardware=globalThis.navigator||{};
    const touch=matchMedia('(pointer: coarse)').matches;
    const pick=()=>{
      const cores=hardware.hardwareConcurrency||4,ram=hardware.deviceMemory||4;
      if(!renderer.gpu)return cores>=6?1:0;
      if(touch)return ram<3||cores<=4?0:cores>=8&&ram>=8?2:1;
      return ram<3||cores<=2?0:cores>=8&&ram>=8?3:cores>=4&&ram>=4?2:1;
    };
    let mode='auto',tier=pick(),windowStart=0,frames=0,cameraView=0,headroom=0;
    const graphicsInfo=()=>({label:['Low','Medium','High','Ultra'][tier],gpu:!!renderer.gpu});
    function setQuality(name){
      mode=tiers.includes(name)?name:'auto';
      tier=mode==='auto'?pick():tiers.indexOf(mode);
      frames=windowStart=headroom=0;
    }
    function resize(still=false){
      const ceiling=(renderer.gpu?[510000,980000,1830000,3690000]:[310000,510000,810000,1320000])[tier];
      const available=still?Math.max(ceiling,[780000,1320000,1900000,3690000][tier]):ceiling;
      const dpr=devicePixelRatio||1;
      const scale=Math.min(Math.min(2.4,dpr*[.73,.89,1.03,1.32][tier]*(still?1.21:1)),Math.sqrt(available/Math.max(1,canvas.clientWidth*canvas.clientHeight)));
      const w=Math.max(1,Math.round(canvas.clientWidth*scale)),h=Math.max(1,Math.round(canvas.clientHeight*scale));
      for(const layer of [canvas,sky.canvas,over.canvas]){
        if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h;}
      }
    }
    function render(r,menu,active){
      if(active&&mode==='auto'){
        const now=performance.now();
        if(!windowStart)windowStart=now;
        frames++;
        if(now-windowStart>=(touch?900:1800)){
          const rate=1000*frames/(now-windowStart);
          headroom=rate>55?headroom+1:0;
          const next=clamp(tier+(rate<(touch?42:31)?-1:headroom>=(touch?8:4)?1:0),0,3);
          if(next!==tier){tier=next;resize();headroom=0;}
          windowStart=now;frames=0;
        }
      }else{frames=windowStart=headroom=0;}
      const w=canvas.width,h=canvas.height;
      const car=r.p,base=at(car.d,car.x);
      const narrow=w/h<1;
      const look=at(car.d+(menu?0:2.1+Math.min(2.8,car.speed*.135)));
      const angle=Math.atan2(look.fx,look.fz)+(menu?[-2.45,-.81,.03][cameraView]:0);
      const fx=sin(angle),fz=cos(angle);
      const follow=menu?(narrow?2.9:Math.max(3.0,4.03*h/w)):[3.73,3.14,4.42][cameraView]+(reduce.matches?0:.012*car.speed-.10*car.pitch);
      const side=menu?(narrow?0:-.17):-car.yaw*.63;
      const f=Math.min(h*1.11,w*.92)*(reduce.matches?1:1-r.boostView*.055);
      const cy=h*(menu?(narrow?.427:.386):narrow?.405:.365);
      const c={w,h,fx,fz,f,cy,tier,cx:w*(menu&&!narrow?.635:.5),
        x:base.x-follow*fx+side*fz,z:base.z-follow*fz-side*fx,
        y:follow*(h*(menu?(narrow?.76:.726):narrow?.744:cameraView===1?.727:.767)-cy)/f+(reduce.matches?0:r.curb*.014*sin(car.d*4.19)),
        fog:r.storm?[.46,.54,.66]:[.95,.72,.59],
        density:r.storm?.035:.019,storm:r.storm,
        flash:reduce.matches?0:r.flash,bolt:r.bolt,reduced:reduce.matches};
      weatherWet=c.storm;
      horizon(sky,c);
      renderer.begin(c);
      for(const mesh of scene.groups)if(visible(c,mesh))renderer.draw(mesh);
      scene.grove.draw(c,renderer);
      scene.fans.draw(c,renderer,visible,c.reduced?0:r.time);
      drawSkids(r);
      const bodies=r.cars.map(car=>{
        const body=at(car.d,car.x);
        const orient=Math.atan2(body.fx,body.fz)+car.yaw;
        body.fx=sin(orient);body.fz=cos(orient);
        body.tint=color(car.paint);body.r=1.6;
        return body;
      });
      for(let i=bodies.length-1;i>=0;i--){
        const body=bodies[i];
        if((i>0&&r.cars[i].finish)||!visible(c,body))continue;
        // Avoid a lapped driver sitting between the chase camera and the player.
        if(i>0&&!menu){
          const gap=V.wrap(r.cars[i].d-car.d+lapLength*.5)-lapLength*.5;
          if(gap<-.75&&gap>-6.3&&Math.abs(r.cars[i].x-car.x)<1.38)continue;
        }
        drawKart(body,r.cars[i],i===0);
      }
      renderer.end();effects(over,c,r,scene,bodies);drawMap(map,r);
    }
    return {resize,render,setQuality,graphicsInfo,nextCamera(){cameraView=(cameraView+1)%3;return cameraView;}};
  };
})();
