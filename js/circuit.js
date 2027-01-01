// Loni Circuit is a fictional, closed kart course. World units are metres.
(() => {
  'use strict';
  const lapLength = 750, laps = 2, total = laps * lapLength;
  const clamp = (x,lo,hi) => Math.max(lo,Math.min(hi,x));
  const wrap = d => (d%lapLength + lapLength)%lapLength;
  // Cubic periodic B-spline control points, starting on the main straight.
  const controls = [[0,0],[0,50],[9,73],[40,77],[59,44],[85,39],[100,55],
    [95,100],[119,116],[160,98],[182,54],[163,25],[124,22],[91,6],
    [99,-23],[141,-24],[170,-44],[157,-77],[117,-89],[91,-64],
    [68,-37],[41,-53],[31,-88],[4,-81],[0,-49]];
  function curve(t) {
    const i=Math.floor(t), a=t-i, b=1-a;
    const weights=[b*b*b, 4-6*a*a+3*a*a*a, 4-6*b*b+3*b*b*b, a*a*a];
    let x=0,z=0;
    weights.forEach((w,j)=>{
      const point=controls[(i+j-1+controls.length)%controls.length];
      x+=w*point[0]/6;z+=w*point[1]/6;
    });
    return {x,z};
  }
  // Arc-length reparameterization makes race pace independent of bend density.
  const raw=[];
  let length=0;
  for(let i=0;i<=controls.length*60;i++){
    const p=curve(i/60);
    if(i)length+=Math.hypot(p.x-raw[i-1].x,p.z-raw[i-1].z);
    raw.push({...p,d:length});
  }
  const samples=[], step=.5, count=lapLength/step;
  for(let i=0,j=1;i<count;i++){
    const d=i/count*length;
    while(raw[j].d<d)j++;
    const a=raw[j-1],b=raw[j],t=(d-a.d)/(b.d-a.d);
    samples.push({x:(a.x+(b.x-a.x)*t)*lapLength/length,z:(a.z+(b.z-a.z)*t)*lapLength/length});
  }
  const sample=i=>samples[(i+count)%count];
  samples.forEach((p,i)=>{
    const a=sample(i-1),b=sample(i+1);
    const dist=Math.hypot(b.x-a.x,b.z-a.z);
    p.fx=(b.x-a.x)/dist;p.fz=(b.z-a.z)/dist;
  });
  samples.forEach((p,i)=>{
    const a=sample(i-5),b=sample(i+5);
    p.bend=Math.asin(clamp(a.fz*b.fx-a.fx*b.fz,-1,1))/5;
  });
  function at(distance,offset=0) {
    const n=wrap(distance)/step,i=Math.floor(n),t=n-i;
    const a=sample(i),b=sample(i+1);
    const fx=a.fx+(b.fx-a.fx)*t,fz=a.fz+(b.fz-a.fz)*t;
    return {x:a.x+(b.x-a.x)*t+fz*offset,z:a.z+(b.z-a.z)*t-fx*offset,fx,fz,bend:a.bend+(b.bend-a.bend)*t};
  }
  // The rounded body is a 1.8 by 1.28 metre footprint. Billboard posts sit
  // beyond the barriers. Use the tyre envelope for the kerb and wall tests.
  const paint=[0xffcc00,0xff513e,0x24c5e2,0xecedef,0x89eb51];
  const halfWidth=.64,wall=5.68-halfWidth,kerb=4.3-halfWidth;
  const practiceStart=6,practiceEnd=practiceStart+111;
  // Medium retains the original kart and opponent tuning. The same tyre
  // and brake limits drive both the simulation and the approach signs.
  const difficulties=[
    {id:'easy',   name:'Easy',   pace:.90, grip:1.24, brakes:1.2, drift:.65},
    {id:'medium', name:'Medium', pace:1,   grip:1,    brakes:1,   drift:1},
    {id:'hard',   name:'Hard',   pace:1.06,grip:.92,  brakes:.92, drift:1.08},
    {id:'extreme',name:'Extreme',pace:1.12,grip:.84,  brakes:.85, drift:1.16}
  ];
  const difficulty=id=>difficulties.find(level=>level.id===id)||difficulties[1];
  // Braking zones in arc metres. The first and last markers bracket the bend.
  const corners=[
    [53,65,98,'Pravara'],[119,149,163,'Switchback'],[194,208,225,'Tower'],
    [286,318,340,'Quarry'],[377,402,425,'Loni'],[458,482,505,'Orchard'],
    [522,541,560,'Sweeper'],[589,606,626,'S bends'],[645,661,686,'Vajra']
  ].map(([entry,apex,exit,name],index)=>{
    const bend=at(apex).bend;
    return {entry,apex,exit,name,index:index+1,dir:Math.sign(bend),curve:Math.abs(bend)};
  });
  function guide(r){
    const p=r.p,d=wrap(p.d);
    const turn=corners.find(c=>d<c.exit)||corners[0];
    const distance=turn.entry-d+(d>=corners.at(-1).exit?lapLength:0);
    // Aim for a modest reserve of grip, including a reaction allowance.
    const target=Math.min(25,Math.sqrt(r.grip/turn.curve));
    const brakeDistance=Math.max(0,(p.speed*p.speed-target*target)/(2*r.brakes));
    const urgent=distance<brakeDistance+p.speed*.42 && p.speed>target+1.3 && d<turn.apex+4;
    return {turn,distance,target,urgent};
  }
  function car(id){
    return {id,paint:paint[id],d:-16+id*3.6,x:(id%2===0?1:-1)*1.18,
      dx:0,speed:0,hit:0,finish:0,steer:0,returnTime:0,lean:0,pitch:0,yaw:0,roll:0,
      brake:false,onWall:false,contact:0,avoid:0,avoidTime:0};
  }
  function newRace(storm=false,practice=false,levelId='medium'){
    const level=difficulty(levelId);
    const cars=practice?[car(0)]:paint.map((_,i)=>car(i)),p=cars[0];
    if(practice)Object.assign(p,{d:practiceStart,x:-.85});
    return {cars,p,storm,practice,level,grip:(storm?11:15)*level.grip,brakes:(storm?10:14)*level.brakes,
      time:0,lap:1,rank:cars.length,boost:1,thrust:false,lock:0,
      braking:false,gas:false,slide:0,notice:'',noticeTime:0,gear:1,rpm:1150,
      flash:0,bolt:0,lastLightning:-20,hits:0,wide:false,apexSpeed:0,firstBrake:null,
      firstLap:0,gridTime:0,boostView:0,skids:[],skidPoint:null,impact:null,curb:0,clean:true};
  }
  const ease=(v,to,rate,dt)=>v+(to-v)*(1-Math.exp(-rate*dt));
  function notice(r,text,time=.85){r.notice=text;r.noticeTime=time;}
  function impact(r,play,side,type,strength){
    r.p.hit=.55;r.hits++;r.clean=false;
    r.impact={side,time:r.time,strength,x:r.p.x,d:r.p.d};
    play('hit');notice(r,type);
  }
  function wheelPose(c,bend,dt) {
    c.roll=(c.roll+c.speed*dt/.14)%(2*Math.PI);
    c.yaw=ease(c.yaw,Math.atan2(c.dx,Math.max(9,c.speed))*.83,13,dt);
    const g=clamp(bend*c.speed*c.speed/16,-1,1);
    c.lean=ease(c.lean,clamp(.65*g+.48*c.steer,-1,1),8.5,dt);
    c.pitch=ease(c.pitch,c.brake?Math.min(1,c.speed/5):-.08,10,dt);
  }
  function driveRival(r,bot,dt){
    if(bot.finish)return;
    const i=bot.id,here=at(bot.d);
    let pace=20.5+.96*i;
    // Look down the course, allowing time to slow for the next apex.
    for(let m=0;m<=26;m+=4){
      const bend=Math.abs(at(bot.d+m).bend);
      pace=Math.min(pace,Math.sqrt((13.8+i*.53)/(bend+.0005)+m*20));
    }
    if(r.storm)pace*=.88;
    pace*=r.level.pace;
    const corner=at(bot.d+6).bend;
    let line=clamp(corner*45,-2.1,2.1)+.55*Math.sin(bot.d*.038+i*1.7);
    bot.avoidTime=Math.max(0,bot.avoidTime-dt);
    for(const other of r.cars){
      if(other===bot||other.finish)continue;
      // Look ahead across the lap boundary, even if a driver is still on the grid.
      const gap=wrap(other.d-bot.d);
      if(gap>(other.speed<1?15:8)||Math.abs(other.x-bot.x)>1.6)continue;
      if(!bot.avoidTime){
        bot.avoid=other.x<=0?1:-1;
        bot.avoidTime=.52;
      }
      if(gap<3.6&&Math.abs(other.x-bot.x)<1.4)pace=Math.min(pace,Math.max(0,other.speed-1.1));
    }
    if(bot.avoidTime)line=bot.avoid*2.42;
    const previous=bot.speed;
    bot.speed+=clamp(pace-bot.speed,-(r.storm?9.8:13)*dt,(4.55+.24*i)*r.level.pace*dt);
    bot.brake=bot.speed<previous-.03;
    bot.dx=ease(bot.dx,clamp((line-bot.x)*2,-4,4),7,dt);
    bot.x=clamp(bot.x+bot.dx*dt,-3.8,3.8);
    bot.d+=bot.speed*dt/clamp(1-bot.x*here.bend,.79,1.23);
    bot.steer=bot.dx*.14;
    wheelPose(bot,here.bend,dt);
    if(bot.d>=total){bot.d=total;bot.finish=r.time;}
  }
  function resolveContact(r,a,b,play){
    if(a.finish||b.finish)return;
    let dz=b.d-a.d;
    dz-=Math.round(dz/lapLength)*lapLength;
    if(Math.abs(dz)>2.65){if(a.id===0)b.contact=0;return;}
    // Local arc length differs on the inside and outside of a bend.
    const scale=clamp(1-(a.x+b.x)*.5*at(a.d).bend,.76,1.25);
    dz*=scale;
    const dx=b.x-a.x,ox=1.28-Math.abs(dx),oz=1.79-Math.abs(dz);
    if(ox<=0||oz<=0){if(a.id===0&&(ox<-.12||oz<-.15))b.contact=0;return;}
    const sign=Math.sign(dx)||1,forward=Math.sign(dz)||1;
    const side=ox<oz;
    let force;
    if(side){
      force=Math.max(0,(a.dx-b.dx)*sign);
      const push=(ox+.001)*sign*.5;
      a.x=clamp(a.x-push,-wall,wall);b.x=clamp(b.x+push,-wall,wall);
      a.dx-=.68*force*sign;b.dx+=.68*force*sign;
    }else{
      force=Math.max(0,(a.speed-b.speed)*forward);
      const push=(oz+.001)*.5/scale*forward;
      a.d-=push;b.d+=push;
      a.speed=Math.max(0,a.speed-.63*force*forward);
      b.speed=Math.max(0,b.speed+.63*force*forward);
    }
    if(!a.id&&!b.contact&&force>.5){
      a.speed*=.96;
      if(!a.hit)impact(r,play,sign,'Contact',Math.min(1,.34+force*.08));
    }
    if(a.id===0)b.contact=1;
  }
  function simulate(r,input,dt,play=()=>{}){
    const p=r.p;
    if(p.finish)return;
    r.time+=dt;r.noticeTime-=dt;
    r.lock=Math.max(0,r.lock-dt);p.hit=Math.max(0,p.hit-dt);
    if(r.storm){
      if(r.time-r.lastLightning>10.8&&r.time>4){r.lastLightning=r.time;r.bolt++;play('thunder');}
      r.flash=Math.max(0,1-(r.time-r.lastLightning)*2.4);
    }
    const here=at(p.d),edge=Math.abs(p.x)>kerb;
    const brake=!!input.brake;
    if(brake&&r.firstBrake===null)r.firstBrake=p.d;
    p.brake=r.braking=brake;
    r.gas=!!input.gas&&!brake;
    const wasBoost=r.thrust;
    r.thrust=r.gas&&!!input.boost&&!r.lock&&!edge&&r.boost>0;
    if(r.thrust&&!wasBoost)play('boost');
    r.boost=clamp(r.boost+(r.thrust?-.31:.071)*dt,0,1);
    if(r.boost===0)r.lock=4;
    r.boostView=ease(r.boostView,r.thrust?1:0,6,dt);
    const top=r.thrust?33:r.storm?24.6:26.8;
    const limit=edge?13.5:top;
    const acceleration=r.thrust?11.4:7.2-.105*p.speed;
    const drag=edge?10.8:3.7;
    const braking=r.brakes*(edge?.77:1);
    const target=r.gas?limit:0;
    p.speed+=clamp(target-p.speed,-(brake?braking:drag)*dt,acceleration*dt);

    // Speed squared over radius determines the demand on the tyres. Steering
    // moves the kart across the track while the assist handles the base heading.
    const grip=r.grip*(edge?.76:1);
    const load=here.bend*p.speed*p.speed/clamp(1-p.x*here.bend,.78,1.2);
    const slip=clamp((Math.abs(load)/grip-.95)/.98,0,1);
    r.slide=ease(r.slide,slip,slip>r.slide?13:7,dt);
    p.speed=Math.max(0,p.speed-r.slide*dt*10.5);
    // A thumb already provides a proportional input. Smooth keyboard steps only.
    const steer=Number(!!input.right)-Number(!!input.left);
    const touch=Number.isFinite(input.axis);
    if(touch)p.returnTime=.11;
    else p.returnTime=steer?0:Math.max(0,p.returnTime-dt);
    if(touch)p.steer=clamp(input.axis,-1,1);
    else p.steer=p.returnTime?0:ease(p.steer,steer,steer?14:18,dt);
    const outward=clamp(load*(.055+.115*r.slide)*r.level.drift,-6.2,6.2);
    const across=p.steer*Math.min(7.5,p.speed*.69)*(1-.48*r.slide);
    const response=p.returnTime?(p.steer?34:45):(r.storm?5.7:8.8);
    const rate=p.returnTime&&r.storm?response*.77:response;
    p.dx=ease(p.dx,across-outward,rate*(1-.26*r.slide),dt);
    p.dx=clamp(p.dx,-p.speed*.78,p.speed*.78);
    p.x+=p.dx*dt;
    const side=Math.sign(p.x);
    if(Math.abs(p.x)>=wall){
      const impactSpeed=Math.max(0,p.dx*side);
      if(!p.onWall&&impactSpeed>.32&&!p.hit){
        const strength=clamp(impactSpeed/6,.18,1);
        p.speed*=1-.33*strength;
        impact(r,play,side,'Barrier',strength);
      }
      p.onWall=true;p.x=side*wall;p.dx=-side*impactSpeed*.21;
    }else if(Math.abs(p.x)<wall-.15)p.onWall=false;
    if(Math.abs(p.x)>4.13){r.wide=true;r.clean=false;}
    const prevD=p.d;
    p.d+=dt*Math.sqrt(Math.max(0,p.speed*p.speed-.82*p.dx*p.dx))/clamp(1-p.x*here.bend,.78,1.22);
    r.curb=edge?Math.min(1,p.speed/10):0;
    wheelPose(p,here.bend,dt);
    if((r.slide>.36||brake&&p.speed>15)&&!edge&&!r.storm){
      if(!r.skidPoint)r.skidPoint={x:p.x,d:p.d};
      if(p.d-r.skidPoint.d>.48){
        const next={x:p.x,d:p.d};
        r.skids.push([r.skidPoint,next]);
        if(r.skids.length>110)r.skids.shift();
        r.skidPoint=next;
      }
    }else r.skidPoint=null;
    for(let i=1;i<r.cars.length;i++)driveRival(r,r.cars[i],dt);
    for(let i=0;i<r.cars.length;i++)for(let j=i+1;j<r.cars.length;j++)
      resolveContact(r,r.cars[i],r.cars[j],play);
    r.gear=1+[5.6,10.3,14.2,18.5,23.3].filter(v=>p.speed>=v).length;
    r.rpm=clamp(1150+p.speed*[0,1,.68,.49,.39,.32,.265][r.gear]*1120,1150,9800);
    if(!r.practice&&!r.gridTime&&p.d>=0)r.gridTime=r.time;
    if(r.practice){
      if(prevD<corners[0].apex&&p.d>=corners[0].apex){r.apexSpeed=p.speed;if(p.speed>guide(r).target+2.25)r.clean=false;}
    }else{
      r.rank=1+r.cars.slice(1).filter(other=>other.finish||other.d>p.d).length;
      if(p.d>=lapLength&&r.lap===1){
        r.firstLap=r.time;r.lap=2;notice(r,'Final lap',1.4);play('lap');
      }
    }
    const finish=r.practice?practiceEnd:total;
    if(p.d>=finish){p.finish=r.time;p.d=finish;play('finish');}
  }
  Object.assign(window.Vajra,{at,lapLength,total,samples,difficulty,newRace,simulate,clamp,wrap,guide,corners,practiceEnd});
})();
