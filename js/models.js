// Original race meshes in metres. The kart faces +Z. Every surface carries
// a material and a local normal for both the GPU and software lighting paths.
(() => {
  'use strict';
  const V=window.Vajra;
  V.raceModels=({vertex,store,color})=>{
    const {PI,cos,sin,sqrt}=Math,TAU=PI*2;
    const rubber=7,metal=8,enamel=9,fabric=10,glass=11,paint=12,panel=13,
      leather=14,lamp=15,carbon=16;
    const coal=0x10141a,ink=0x191f2b,gun=0x536174,steel=0xaab6c6,
      white=0xeff4f7,black=0x090a0f,gold=0xffc300;
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const unit=a=>{const m=Math.hypot(...a)||1;return a.map(x=>x/m)};
    const sub=(a,b)=>a.map((x,i)=>x-b[i]);
    const lerp=(a,b,f)=>a.map((x,i)=>x+(b[i]-x)*f);
    const emit=(p,c,m,n)=>vertex(p,color(c),m,0,0,n);
    function face(points,c,m,normal){
      const n=normal||unit(cross(sub(points[1],points[0]),sub(points[2],points[0])));
      for(let i=2;i<points.length;i++)for(const p of [points[0],points[i-1],points[i]])emit(p,c,m,n);
    }
    function strip(a,b,c,d,ab,cd,bc,da,hex,m){
      emit(a,hex,m,ab);emit(b,hex,m,cd);emit(c,hex,m,bc);
      emit(c,hex,m,bc);emit(d,hex,m,da);emit(a,hex,m,ab);
    }
    function tube(a,b,r,c,m=metal,n=9,t=r){
      const dir=unit(sub(b,a)),u=unit(cross(dir,Math.abs(dir[1])>.92?[1,0,0]:[0,1,0])),v=cross(dir,u);
      const radial=j=>u.map((x,k)=>x*cos(j*TAU/n)+v[k]*sin(j*TAU/n));
      const edge=(a,r,l)=>a.map((x,k)=>x+r*l[k]);
      for(let j=0;j<n;j++){
        const l=radial(j),k=radial(j+1),p=edge(a,r,l),q=edge(a,r,k),s=edge(b,t,k),z=edge(b,t,l);
        strip(p,q,s,z,l,k,k,l,c,m);
        face([b,s,z],c,m,dir);face([a,p,q],c,m,dir.map(x=>-x));
      }
    }
    function pipe(points,r,c,m=metal,n=8){
      for(let i=1;i<points.length;i++)tube(points[i-1],points[i],r,c,m,n);
    }
    // Slices [height, centre x, centre z, half-width, half-depth].
    // The superellipse exponent rounds the moulded and cloth cross sections.
    function loft(rows,n,c,m,e=1){
      const pow=(x,k)=>Math.sign(x)*Math.pow(Math.abs(x),k);
      const rings=rows.map(([y,x,z,w,d],j)=>{
        const prev=rows[Math.max(0,j-1)],next=rows[Math.min(rows.length-1,j+1)];
        return Array.from({length:n},(_,i)=>{
          const a=i*TAU/n,co=cos(a),si=sin(a),u=pow(co,e),v=pow(si,e);
          const nx=pow(co,2-e)/w,nz=pow(si,2-e)/d;
          const ny=-((next[1]-prev[1]+u*(next[3]-prev[3]))*nx+
            (next[2]-prev[2]+v*(next[4]-prev[4]))*nz)/(next[0]-prev[0]);
          return {p:[x+u*w,y,z+v*d],n:unit([nx,ny,nz])};
        });
      });
      for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
        const k=(i+1)%n,a=rings[j-1][i],b=rings[j-1][k],d=rings[j][i],q=rings[j][k];
        const coat=typeof c==='function'?c(i,j,n):[c,m];
        strip(a.p,b.p,q.p,d.p,a.n,b.n,q.n,d.n,...coat);
      }
      if(typeof c!=='function'){
        face(rings[0].map(p=>p.p),c,m,[0,-1,0]);
        face(rings.at(-1).map(p=>p.p),c,m,[0,1,0]);
      }
    }
    const block=(x,y,z,w,h,d,c,m=metal)=>loft([[y-h/2,x,z,w/2,d/2],[y+h/2,x,z,w/2,d/2]],8,c,m,.22);
    function sphere(x,y,z,w,h,d,c,m,n=12){
      const steps=n<11?4:6;
      loft(Array.from({length:steps+1},(_,j)=>{
        const t=(j/steps-.5)*3.1;
        return [y+h*sin(t),x,z,w*cos(t),d*cos(t)];
      }),n,c,m);
    }
    const finish=out=>store(out,0,0,2);
    function shell(out,low){
      // Retain the workshop model's 45-inch wheelbase, steering and frame.
      if(!low)for(const f of V.model){
        if(f.wheelPart||f.bodywork||f.points.some(p=>p[1]>.575))continue;
        const steelPart=f.color===0x949eaa||f.color===0xdee1e4;
        const m=steelPart?metal:f.color===0xffc500?paint:f.color===0x25262c?leather:enamel;
        face(f.points.map(p=>[p[2],p[1],-p[0]]),f.color,m,[f.normal[2],f.normal[1],-f.normal[0]]);
      }else{
        block(0,.099,0,.79,.082,1.42,coal,carbon);
        block(.28,.27,-.42,.24,.32,.24,gun);
        tube([-.56,.14,-.565],[.56,.14,-.565],.027,steel);
      }
      // Rounded nose, crash rail and tapered fairing under the steering column.
      loft([[.046,0,.82,.436,.094],[.073,0,.829,.49,.12],[.118,0,.823,.493,.126],
        [.174,0,.804,.465,.113],[.193,0,.794,.429,.077]],low?10:28,coal,enamel,.59);
      loft([[.071,0,.83,.491,.122],[.094,0,.83,.496,.127]],low?10:28,white,paint,.59);
      loft([[.154,0,.823,.482,.122],[.171,0,.812,.468,.116]],low?10:28,white,paint,.59);
      loft([[.132,0,.84,.156,.078],[.196,0,.76,.179,.112],[.295,0,.612,.149,.123],
        [.384,0,.445,.129,.115],[.405,0,.414,.097,.067]],low?8:16,white,paint,.54);
      for(const side of [-1,1]){
        const a=(x,y,z)=>[side*x,y,z];
        const stripe=(pts,c,m)=>face(pts.map(v=>a(...v)),c,m,[0,.81,.58]);
        stripe([[.006,.201,.878],[.094,.2,.875],[.058,.32,.704],[.006,.374,.591]],ink,carbon);
        stripe([[.099,.204,.866],[.119,.204,.855],[.09,.296,.741]],white,enamel);
        stripe([[.153,.122,.953],[.41,.114,.917],[.31,.16,.937]],white,paint);
        const x=.458*side;
        loft([[.057,x,-.014,.114,.297],[.081,x,-.012,.143,.331],[.145,x,0,.15,.348],
          [.209,x,.029,.141,.308],[.247,x,.052,.108,.232]],low?10:22,ink,carbon,.39);
        loft([[.079,x,-.012,.147,.334],[.104,x,-.012,.152,.346]],low?10:22,white,paint,.39);
        const pod=(pts,c,m)=>face(pts.map(v=>a(...v)),c,m,[side*.96,.26,0]);
        pod([[.612,.123,-.218],[.611,.12,.16],[.592,.218,.22],[.598,.211,.149]],white,paint);
        pod([[.61,.133,-.223],[.605,.175,-.181],[.597,.211,.104]],white,enamel);
        stripe([[.366,.249,-.112],[.544,.249,-.148],[.553,.247,.18],[.482,.247,.253]],white,paint);
        stripe([[.432,.252,-.124],[.485,.252,-.133],[.535,.251,.159]],ink,carbon);
        stripe([[.416,.252,-.121],[.426,.252,-.122],[.513,.251,.154]],white,enamel);
        // Side protection and the wrap-around rear bumper.
        if(low)continue;
        pipe([a(.292,.106,-.598),a(.305,.115,-.824),a(.438,.128,-.86),a(.48,.177,-.789)],.018,steel);
        pipe([a(.41,.087,-.825),a(.562,.095,-.844),a(.637,.129,-.78)],.026,coal,enamel);
      }
      loft([[.044,0,-.851,.444,.041],[.068,0,-.856,.462,.056],
        [.151,0,-.85,.459,.058],[.191,0,-.84,.428,.039]],low?12:24,ink,carbon,.28);
      loft([[.057,0,-.86,.458,.051],[.073,0,-.86,.462,.056]],low?12:24,white,paint,.29);
      for(const side of [-1,1]){
        const x=side*.343;
        block(x,.134,-.91,.18,.062,.014,black,carbon);
        if(low)block(x,.134,-.92,.144,.032,.008,0xff2e19,lamp);
        else for(let j=-2;j<=2;j++)block(x+j*.031,.134,-.92,.019,.036,.008,0xff2e19,lamp);
      }
      if(!low){
        // Stainless silencer with bands, a rolled outlet and a welded header.
        tube([-.27,.309,-.717],[.083,.309,-.717],.069,0xc29368,metal,24);
        for(const x of [-.26,-.21,.033,.079])
          tube([x,.309,-.717],[x+.012,.309,-.717],.073,steel,metal,20);
        pipe([[-.264,.309,-.717],[-.309,.309,-.732],[-.315,.326,-.82]],.038,gun,metal,16);
        tube([-.315,.326,-.814],[-.315,.328,-.839],.041,steel,metal,20);
        tube([-.315,.328,-.840],[-.315,.328,-.842],.032,black,rubber,20);
        pipe([[.067,.309,-.717],[.185,.294,-.685],[.24,.319,-.579],[.302,.423,-.507]],.024,0xba7952);
        block(.283,.466,-.413,.183,.046,.196,0x343945,enamel);
        for(let j=0;j<7;j++)block(.284,.345+j*.014,-.516,.17,.006,.023,steel,metal);
        for(const i of [-1,1])for(const j of [-1,1])
          tube([.284+i*.066,.485,-.418+j*.062],[.284+i*.066,.5,-.418+j*.062],.011,steel,metal,6);
        pipe([[.38,.411,-.47],[.401,.328,-.45],[.406,.258,-.412]],.009,0xef4532,enamel);
        block(-.303,.31,-.393,.139,.157,.161,gun,carbon);
        for(let i=0;i<6;i++)block(-.3,.256+.021*i,-.476,.113,.008,.017,steel,metal);
        for(const x of [-.408,-.247,.247,.408])
          tube([x,.087,-.906],[x,.088,-.922],.009,steel,metal,6);
      }else{
        tube([-.27,.302,-.694],[.17,.302,-.694],.059,steel,metal,8);
        for(const x of [-.547,.547])for(const z of [-.566,.575])
          tube([x-.091,.137,z],[x+.091,.137,z],.137,0x252731,rubber,12);
      }
      finish(out);
    }
    function body(out,low){
      const n=low?8:22;
      // High collar, tapered rib cage, stitched shoulder yoke and side panels.
      loft([[.164,0,-.05,.141,.133],[.265,0,-.096,.166,.126],[.369,0,-.112,.16,.119],
        [.467,0,-.11,.181,.142],[.574,0,-.094,.212,.129],[.622,0,-.084,.211,.107],
        [.654,0,-.075,.144,.096],[.666,0,-.07,.092,.08]],n,0x242832,fabric,.8);
      loft([[.63,0,-.069,.118,.092],[.666,0,-.07,.104,.087],[.696,0,-.06,.096,.079]],n,coal,leather);
      loft([[.656,0,-.074,.113,.092],[.668,0,-.069,.109,.091]],n,white,panel);
      for(const s of [-1,1]){
        const a=(x,y,z)=>[s*x,y,z];
        const patch=(pts,c,m,back=true)=>face(pts.map(v=>a(...v)),c,m,[0,.12,back?-1:1]);
        patch([[0,.59,-.241],[.196,.636,-.157],[.168,.578,-.207],[0,.547,-.254]],white,panel);
        patch([[.003,.537,-.254],[.172,.57,-.21],[.148,.547,-.215],[.019,.52,-.257]],white,fabric);
        patch([[.03,.629,.03],[.183,.623,-.01],[.131,.558,.026],[.036,.579,.05]],white,panel,false);
        patch([[.05,.552,.052],[.134,.535,.032],[.067,.504,.049]],white,fabric,false);
        patch([[.147,.359,-.202],[.17,.513,-.219],[.193,.571,-.18],[.171,.355,-.132]],white,panel);
        tube(a(.193,.582,-.075),a(.247,.398,.054),.083,0x242937,fabric,n,.062);
        sphere(s*.194,.586,-.07,.081,.071,.094,white,panel,n);
        tube(a(.236,.424,.035),a(.247,.399,.052),.068,white,panel,n);
        sphere(.247*s,.398,.055,.067,.067,.066,ink,leather,n);
        if(low)tube(a(.248,.398,.055),a(.14,.427,.23),.059,ink,leather,7,.048);
        else{
          pipe([a(.153,.625,-.16),a(.203,.579,-.146),a(.236,.501,-.067),a(.255,.425,-.01)],.005,white,enamel,6);
          pipe([a(.043,.63,-.181),a(.12,.615,-.184),a(.159,.603,-.16)],.004,steel,leather,6);
          pipe([a(.098,.412,-.239),a(.135,.493,-.229),a(.168,.539,-.21)],.004,gun,fabric,5);
          block(.265*s,.539,-.044,.011,.056,.062,ink,leather);
        }
      }
      finish(out);
    }
    function helmet(out,low){
      // Full-face shell with a flared chin, recessed eye port and rear vents.
      const rows=[[.677,-.042,.115,.148],[.698,-.034,.141,.171],[.732,-.023,.151,.18],
        [.77,-.042,.16,.168],[.818,-.058,.163,.156],[.856,-.062,.156,.148],
        [.892,-.065,.142,.137],[.922,-.065,.116,.115],[.943,-.063,.079,.077],[.956,-.063,.022,.02]];
      const n=low?14:40;
      loft(rows.map(([y,z,w,d])=>[y,0,z,w,d]),n,(i,j)=>{
        const a=(i+.5)*TAU/n;
        if(j===1||j===3&&sin(a)<.25)return [coal,leather];
        const edge=Math.abs(cos(a));
        if(j>=6&&edge>.16&&edge<.32 || j>=5&&edge>.69&&edge<.94 || j===4&&sin(a)<0)return [ink,enamel];
        return [white,paint];
      });
      // The curved iridium visor sits on top of the eye port and seals.
      const visor=[[-.05,.758,.164,.188],[-.058,.783,.171,.189],[-.06,.82,.172,.186],[-.062,.851,.165,.172],[-.062,.86,.155,.159]];
      const steps=low?10:28;
      for(let j=1;j<visor.length;j++)for(let i=0;i<steps;i++){
        const p=(k,l)=>{
          const a=(l/steps-.5)*3.31,[z,y,w,d]=visor[k];
          return [[sin(a)*w,y+.009*(1-cos(a)),z+cos(a)*d],unit([sin(a),(k-2)*.23,cos(a)])];
        };
        const [a,A]=p(j-1,i),[b,B]=p(j-1,i+1),[c,C]=p(j,i+1),[d,D]=p(j,i);
        strip(a,b,c,d,A,B,C,D,j===4?black:0x245673,j===4?leather:glass);
      }
      if(!low){
        for(const s of [-1,1]){
          const at=(x,y,z)=>[s*x,y,z];
          tube(at(.153,.797,-.064),at(.176,.797,-.064),.032,coal,enamel,15);
          tube(at(.175,.797,-.064),at(.18,.797,-.064),.017,steel,metal,12);
          tube(at(.18,.797,-.064),at(.182,.797,-.064),.008,black,metal,6);
          face([at(.156,.79,-.111),at(.085,.831,-.203),at(.151,.806,-.134)],white,enamel,[s*.76,0,-.65]);
          face([at(.005,.819,-.221),at(.095,.859,-.19),at(.061,.812,-.217),at(.006,.789,-.222)],white,paint,[0,.15,-1]);
          face([at(.012,.742,.158),at(.084,.746,.132),at(.047,.705,.135),at(.018,.704,.142)],black,carbon,[0,0,1]);
          for(let i=0;i<3;i++){
            const y=.715+i*.011;
            pipe([at(.02,y,.158),at(.052,y,.148)],.0025,gun,metal,5);
          }
          pipe([at(.128,.842,-.166),at(.063,.862,-.207),at(.016,.86,-.219)],.005,white,enamel,6);
          pipe([at(.023,.889,-.204),at(.075,.88,-.189)],.009,coal,carbon,6);
        }
        block(0,.734,-.218,.105,.022,.012,ink,carbon);
        block(0,.734,-.226,.053,.008,.005,white,enamel);
        block(0,.865,.102,.165,.016,.009,ink,enamel);
      }
      finish(out);
    }
    function build(low=false){
      const mesh=[];
      shell(mesh,low);body(mesh,low);helmet(mesh,low);
      if(!low){
        for(const s of [-1,1]){
          const a=(x,y,z)=>[s*x,y,z];
          tube(a(.089,.228,-.008),a(.116,.31,.291),.091,ink,fabric,12,.07);
          sphere(s*.119,.304,.293,.077,.073,.079,ink,leather,10);
          tube(a(.118,.307,.287),a(.136,.136,.534),.069,ink,fabric,12,.05);
          pipe([a(.176,.246,.03),a(.182,.293,.21),a(.174,.316,.298),a(.187,.18,.492)],.009,white,panel);
          sphere(s*.141,.15,.553,.059,.069,.119,black,leather);
          block(.141*s,.117,.561,.117,.024,.191,white,paint);
        }
        finish(mesh);
        for(const s of [-1,1]){
          const a=(x,y,z)=>[s*x,y,z];
          tube(a(.247,.4,.055),a(.151,.423,.223),.065,0x303744,fabric,14,.047);
          tube(a(.182,.416,.168),a(.155,.422,.218),.052,white,panel,12,.048);
          sphere(s*.133,.428,.237,.052,.053,.054,coal,leather);
          for(let i=-1;i<3;i++)tube(a(.157,.423+i*.015,.262),a(.106,.423+i*.015,.273),.01,white,panel,7);
          finish(mesh);
        }
      }
      return mesh;
    }
    return {kart:build(),rival:build(true)};
  };
})();

// A seed builds clumps of individual leaves only once. Each branch carries
// several depth-tested clumps, with separate parallax and a visible fork.
(() => {
  const V=window.Vajra;
  V.makeGrove=({vertex,color,store,groups})=>{
    const {sin,cos,PI}=Math;
    let seed=1937;
    const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
    const scale=192,size=scale*2,atlas=new Uint8Array(size*size*4);
    const shadeMap=new Float32Array(size*size).fill(-1);
    const foliage=[];
    // Bake self-shaded rosettes into four original cutout textures.
    for(let style=0;style<4;style++){
      const cx=(style%2+.5)*scale,cy=(Math.floor(style/2)+.5)*scale;
      const hue=[[80,126,43],[97,129,51],[79,111,62],[125,141,54]][style];
      for(let cluster=0;cluster<71;cluster++){
        const angle=rand()*2*PI,rad=Math.sqrt(rand())*(style===3?.88:.76);
        const x=cos(angle)*rad,y=sin(angle)*rad;
        const z=.45*Math.sqrt(1-rad*rad)+.48*rand();
        const w=.125+rand()*.163;
        for(let j=0;j<385;j++){
          const a=rand()*PI*2,q=rand()**.62;
          const dx=q*cos(a),dy=q*sin(a);
          const u=x+w*dx,v=y+w*dy;
          if(Math.abs(u)>.98||Math.abs(v)>.98)continue;
          const xx=Math.floor(cx+u*scale*.49),yy=Math.floor(cy+v*scale*.49);
          const depth=z+w*Math.sqrt(1-q*q)*.86+rand()*.065;
          const light=Math.max(.21,.57-.33*v+.156*u+.23*(depth-.5)+.33*(rand()-.5)-.38*dy+.14*dx);
          const rim=Math.max(0,light-1)*.93;
          const slope=rand()>.45?1:-1;
          const leafSize=1+Math.floor(rand()*3);
          for(let k=0;k<leafSize;k++)for(let l=0;l<2;l++){
            const b=(yy+slope*k)*size+xx+k+l;
            if(shadeMap[b]>=depth)continue;
            shadeMap[b]=depth;
            atlas[b*4]=Math.min(255,9+hue[0]*light+105*rim);
            atlas[b*4+1]=Math.min(255,18+hue[1]*light+45*rim);
            atlas[b*4+2]=Math.min(255,20+hue[2]*light);
            atlas[b*4+3]=255;
          }
        }
      }
    }
    const levels=[atlas];
    for(let n=size/2;n>=24;n/=2){
      const src=levels.at(-1),next=new Uint8Array(n*n*4);
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        const k=4*(y*n+x),p=4*(4*y*n+2*x);
        let hits=0,red=0,green=0,blue=0;
        for(const start of [p,p+4,p+8*n,p+8*n+4])if(src[start+3]){
          hits++;red+=src[start];green+=src[start+1];blue+=src[start+2];
        }
        if(hits>1){next[k]=red/hits;next[k+1]=green/hits;next[k+2]=blue/hits;next[k+3]=255;}
      }
      levels.push(next);
    }
    function branch(a,b,u,w){
      const at=(p,r,t)=>[p[0]+r*cos(t),p[1],p[2]+r*sin(t)];
      for(let j=0;j<5;j++){
        const t=PI*.4*j,s=PI*.4*(j+1);
        const A=at(a,u,t),B=at(a,u,s),C=at(b,w,s),D=at(b,w,t);
        const c=color(0x503429,.57+.55*Math.max(0,cos(t-1)));
        for(const p of [A,B,C,C,D,A])vertex(p,c);
      }
    }
    function place(t,h,far){
      const x=t.x,z=t.z;
      const lx=(rand()-.5)*.83,lz=(rand()-.5)*.83;
      const fork=[x+lx,h*.36,z+lz];
      branch([x,-.33,z],fork,h*.033,h*.018);
      const width=h*(.29+.22*rand());
      const style=Math.floor(rand()*4),count=far?5:7;
      const spin=rand()*6;
      for(let i=0;i<count;i++){
        const a=spin+i*2.4,q=i/(count-1),r=width*(.70-.47*q)*(.67+rand()*.38);
        const tip=[fork[0]+r*cos(a),h*(.51+.35*q+.095*rand()),fork[2]+r*sin(a)];
        if(i<4||!far)branch(fork,tip,h*.014,h*.004);
        const w=width*(.91+.52*rand());
        foliage.push({x:tip[0],y:tip[1],z:tip[2],w,h:w*(.67+.35*rand()),style,
          light:.61+q*.34+rand()*.2,flip:rand()>.5});
        if(!far&&i<4){
          foliage.push({x:tip[0]+.66*r*cos(a),y:tip[1]-.09*h,z:tip[2]+.66*r*sin(a),
            w:w*.66,h:w*.54,style,light:.78+rand()*.32,flip:rand()>.5});
        }
      }
      for(let i=0;i<(far?1:3);i++){
        foliage.push({x:x+(rand()-.5)*4,y:.38+.31*rand(),z:z+(rand()-.5)*4,w:1.45+rand()*1.81,h:1.6+rand()*.5,
          style:Math.floor(rand()*3),light:.58+rand()*.24,flip:i%2});
      }
      store(groups,x,z,5.7);
    }
    const clear=p=>{
      for(let k=0;k<V.samples.length;k+=6){
        const q=V.samples[k];
        if((q.x-p.x)**2+(q.z-p.z)**2<8.9**2)return false;
      }
      return true;
    };
    for(const side of [-1,1]){
      for(let d=44;d<716;d+=4.8+rand()*3.1){
        const p=V.at(d,side*(9.25+rand()*3.1));
        if(clear(p))place(p,4.1+rand()*5.1,false);
      }
      for(let d=0;d<750;d+=6.5+rand()*3.3){
        const p=V.at(d,side*(17+rand()*12));
        if(clear(p))place(p,7+rand()*8,true);
      }
    }
    const mesh={data:new Float32Array(12*6*foliage.length),count:0,dirty:true,atlas,size};
    function visible(c){
      const max=c.storm?69:100,seen=[];
      for(const p of foliage){
        const x=p.x-c.x,z=p.z-c.z,d=x*c.fx+z*c.fz;
        if(d<.65||d>max)continue;
        const k=c.f/d,cx=c.cx+(x*c.fz-z*c.fx)*k,cy=c.cy+(c.y-p.y)*k;
        const width=p.w*k,h=p.h*k;
        if(cx+width*.5<0||cy+h*.5<0||cx-width*.5>=c.w||cy-h*.5>=c.h)continue;
        p.depth=d;p.sx=cx-width*.5;p.sy=cy-h*.5;p.width=width;p.height=h;
        seen.push(p);
      }
      seen.sort((a,b)=>a.depth-b.depth);
      return seen;
    }
    function draw(c,renderer){
      const seen=visible(c);
      if(!renderer.gpu){renderer.leaves(seen,levels);return;}
      const d=mesh.data;
      let j=0;
      for(const p of seen){
        const put=(s,t)=>{
          const x=(s-.5)*p.w;
          d[j++]=p.x+c.fz*x;d[j++]=p.y+(.5-t)*p.h;d[j++]=p.z-c.fx*x;
          d[j++]=p.light;d[j++]=p.light;d[j++]=p.light;
          d[j++]=17;d[j++]=.5*(p.style%2+(p.flip?1-s:s)*.98+.01);
          d[j++]=.5*((p.style>>1)+t*.98+.01);
          d[j++]=0;d[j++]=1;d[j++]=0;
        };
        put(0,0);put(1,0);put(1,1);put(1,1);put(0,1);put(0,0);
      }
      mesh.count=j/12;mesh.dirty=true;
      if(j)renderer.draw(mesh);
    }
    return {draw,mesh};
  };
})();
