// Vajra Sprint | UI, input, fixed-step simulation and race timing
(() => {
  'use strict';
  const $=id=>document.getElementById(id),V=window.Vajra;
  const dialog=$('game'),panel=$('game-panel'),start=$('start'),pause=$('pause');
  const controls=dialog.querySelector('.controls'), options=dialog.querySelector('.options');
  const buttons=Array.from(controls.querySelectorAll('button'));
  const sound=V.createSound(),mute=$('sound-toggle');
  const tools=$('pit-tools'),tiers=Array.from(document.querySelectorAll('[data-tier]'));
  const levels=document.querySelectorAll('input[name="difficulty"]');
  let quality='auto',level=V.difficulty('medium');
  try{
    const saved=localStorage.getItem('vajra-graphics');
    if(tiers.some(b=>b.dataset.tier===saved))quality=saved;
    level=V.difficulty(localStorage.getItem('vajra-difficulty'));
  }catch{}
  const steer=controls.querySelector('.steer'),stick=steer.querySelector('.stick');
  let finger=null,centre=0,travel=0,tap=0;
  const held=new Map();
  const actions={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'gas',KeyW:'gas',
    KeyS:'brake',ArrowDown:'brake',Space:'boost',ShiftLeft:'boost'};
  const driving={};
  let state='closed',scene,race,storm=false,practice=false;
  let frame=0,accum=0,last=0,countdown=0,previousCount=0;
  const bestTimes=Object.create(null);
  let lastCue=0;
  function recordKey(){
    const weather=storm?'storm':'sunset';
    const key=practice?'vajra-hairpin-standing-'+weather:'vajra-loni-'+weather+'-v2';
    // Existing records were set with Medium physics.
    return level.id==='medium'?key:key+'-'+level.id;
  }
  const format=seconds=>{
    const t=Math.round(seconds*100);
    return Math.floor(t/6000)+':'+(t%6000/100).toFixed(2).padStart(5,'0');
  };
  // Saved times are device-local display data. Ignore malformed or overflowing values.
  function validTime(seconds){
    const hundredths=Math.round(seconds*100);
    return Number.isSafeInteger(hundredths)&&hundredths>0;
  }
  function best(){
    const key=recordKey();
    if(!bestTimes[key]){
      try{
        const raw=localStorage.getItem(key);
        if(raw&&raw.length<=32&&/^\d+(?:\.\d+)?$/.test(raw)){
          const time=Number(raw);
          if(validTime(time))bestTimes[key]=time;
        }
      }catch{}
    }
    return bestTimes[key]||0;
  }
  function saveTime(time){
    if(!validTime(time))return;
    bestTimes[recordKey()]=time;
    try{localStorage.setItem(recordKey(),String(time));}catch{}
  }
  const setText=(id,value)=>{
    const label=$(id);
    if(label.textContent!==String(value))label.textContent=value;
  };
  function syncAudio(){
    mute.hidden=!sound.available;
    mute.setAttribute('aria-pressed',String(sound.enabled));
    mute.setAttribute('aria-label',sound.enabled?'Mute sound':'Enable sound');
  }
  mute.onclick=()=>{if(sound.available)sound.toggle();syncAudio();};
  syncAudio();
  function updateInputs(){
    const keys=new Set(held.values());
    if(keys.has('gas+boost')){keys.add('gas');keys.add('boost');}
    for(const b of buttons){
      const key=b.dataset.drive;
      driving[key]=keys.has(key);
      b.classList.toggle('active',driving[key]);
    }
  }
  function centreStick(){
    finger=null;
    driving.axis=undefined;
    stick.style.transform='';
  }
  function release(){
    held.clear();updateInputs();
    tap=0;centreStick();
  }
  const playing=()=>state==='countdown'||state==='running';
  function displayHUD(){
    const p=race.p,g=V.guide(race),corner=g.turn;
    setText('pos-title',practice?'Turn':'Pos');setText('lap-title',practice?'To go':'Lap');
    setText('position',practice?'01':race.rank+'/5');
    setText('lap',practice?Math.max(0,Math.ceil(V.practiceEnd-p.d))+' m':race.lap+'/2');
    setText('clock',format(race.time));setText('speed',Math.round(p.speed*3.6));setText('gear',race.gear);
    const tip=race.noticeTime>0?race.notice:p.speed<.1&&state==='running'&&!race.gas?'Hold Gas or W to go':
      race.curb?'On the kerb':race.slide>.53?'Sliding':race.thrust?'Boost':'';
    setText('race-message',tip);
    const sign=$('guide'),exit=practice&&p.d>78;
    sign.hidden=state!=='running'||(!practice&&((g.distance>45&&g.distance>p.speed*2.15)||p.d>V.total-60));
    if(!sign.hidden){
      const speed=Math.round(g.target*3.6);
      if(g.urgent&&!race.braking)lastCue=race.time;
      const needBrake=!race.braking&&(g.urgent||(lastCue>0&&race.time-lastCue<.28&&p.speed>g.target));
      const past=exit||g.distance<corner.entry-corner.apex-3;
      const action=past?'Exit':needBrake?'Brake':race.braking&&p.speed<=g.target+1.3?'Release':
        race.braking?'Braking':g.distance>5?Math.ceil(g.distance)+' m':corner.dir>0?'Right':'Left';
      sign.classList.toggle('urgent',needBrake&&!past);
      sign.classList.toggle('left',corner.dir<0&&!exit);
      setText('corner-name',exit?'Pravara · T1':corner.name+' · T'+corner.index);
      setText('corner-action',action+(past?' · Gas':' · '+speed+' km/h'));
    }
    $('charge').style.transform='scaleX('+race.boost+')';
    $('revs').style.transform='scaleX('+Math.min(1,race.rpm/9400)+')';
    setText('energy',race.lock>0?'Ready in '+Math.ceil(race.lock)+'s':'Boost');
    $('charge').style.background=race.lock>0?'#ee7458':'';
  }
  function present(title,message,label){
    release();
    panel.hidden=false;$('hud').hidden=true;controls.hidden=true;pause.hidden=true;
    $('practice').hidden=state!=='ready';
    $('restart').hidden=state==='ready';
    setText('practice',practice?'Full race':'Hairpin challenge');
    setText('restart','Race menu');
    options.hidden=state!=='ready';
    $('difficulty').hidden=state!=='ready';
    $('scorecard').hidden=state!=='finished'||practice;
    setText('counter','');setText('race-title',title);
    setText('race-tip',message);setText('start',label);
    const conditions=(state==='ready'?'':level.name+' · ')+(storm?'Storm':'Sunset');
    setText('record',conditions+' · '+(best()?'Best '+format(best()):practice?'Turn 1 · 111 m':'2 laps × 750 m'));
    if(!options.contains(document.activeElement)&&!$('difficulty').contains(document.activeElement)){
      start.focus({preventScroll:true});
    }
  }
  function redraw(){
    if(!dialog.open||!scene)return;
    scene.resize(!playing());scene.render(race,state==='ready',false);
  }
  function showQuality(){
    for(const b of tiers)b.setAttribute('aria-pressed',String(quality===b.dataset.tier));
    const {label,gpu}=scene.graphicsInfo();
    setText('active-tier',(quality==='auto'?'Auto · ':'')+label+' · '+(gpu?'WebGL':'Software rendering'));
  }
  for(const b of tiers)b.onclick=()=>{
    quality=b.dataset.tier;
    try{localStorage.setItem('vajra-graphics',quality);}catch{}
    scene.setQuality(quality);redraw();showQuality();
  };
  $('show-graphics').onclick=()=>{
    if(playing()||tools.open)return;
    showQuality();tools.showModal();
  };
  $('graphics-done').onclick=$('hide-tool').onclick=()=>tools.close();
  $('camera').onclick=()=>{
    if(scene){scene.nextCamera();redraw();}
  };
  const raceTips={
    easy:'Slower rivals, extra grip and stronger brakes.',
    medium:'Balanced grip and pace.',
    hard:'Faster rivals and longer braking distances.',
    extreme:'Fastest rivals and least grip.'
  };
  function grid(){
    state='ready';race=V.newRace(storm,practice,level.id);
    for(const input of levels)input.checked=input.value===level.id;
    setText('race-level',level.name);
    document.querySelectorAll('[data-weather]').forEach(el=>{
      el.setAttribute('aria-pressed',String((el.dataset.weather==='storm')===storm));
    });
    if(practice){
      const speed=Math.round(V.guide(race).target*3.6);
      present('Hairpin','Aim for '+speed+' km/h at the first right turn. Stay inside the white lines.','Start run');
    }else{
      const hint=storm?'Brake early in the rain.':'Boost on the straights.';
      present('Loni Circuit',raceTips[level.id]+' '+hint,'Start race');
    }
    redraw();
  }
  function open(){
    if(dialog.open)return;
    dialog.showModal();
    if(!scene){scene=V.createScene();scene.setQuality(quality);}
    grid();
  }
  function close(){
    state='closed';cancelAnimationFrame(frame);release();sound.stop();
  }
  dialog.addEventListener('close',close);
  document.querySelectorAll('[data-game]').forEach(el=>el.onclick=open);
  document.querySelectorAll('[data-weather]').forEach(el=>el.onclick=()=>{storm=el.dataset.weather==='storm';grid();});
  for(const input of levels)input.onchange=()=>{
    if(!input.checked||state!=='ready')return;
    level=V.difficulty(input.value);
    try{localStorage.setItem('vajra-difficulty',level.id);}catch{}
    grid();
  };
  $('practice').onclick=()=>{practice=!practice;grid();};
  $('restart').onclick=()=>{sound.stop();practice=false;grid();};
  new ResizeObserver(redraw).observe(dialog);
  window.addEventListener('vajra-renderer-restored',redraw);
  function suspend(){
    if(!playing())return;
    state='paused';cancelAnimationFrame(frame);
    sound.stop();
    present('Paused',practice?'Hairpin · '+format(race.time):'Lap '+race.lap+' of 2 · Position '+race.rank+' of 5 · '+format(race.time),'Resume');
    redraw();
  }
  pause.onclick=suspend;
  window.addEventListener('blur',suspend);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();});
  start.onclick=()=>{
    if(playing()||!dialog.open||tools.open)return;
    cancelAnimationFrame(frame);
    if(state!=='paused'){
      countdown=3;previousCount=0;lastCue=0;
      race=V.newRace(storm,practice,level.id);
    }
    state=countdown>0?'countdown':'running';
    accum=0;last=performance.now();
    panel.hidden=true;controls.hidden=false;pause.hidden=false;$('hud').hidden=false;
    if(countdown>0)setText('counter',Math.ceil(countdown));
    scene.resize();displayHUD();release();sound.start();syncAudio();sound.update(race);
    frame=requestAnimationFrame(loop);
  };
  function finish(){
    state='finished';
    redraw();
    const previous=best(), record=!previous||race.time<previous;
    if(record&&(!practice||race.clean))saveTime(race.time);
    sound.update(race);
    const stamp=record?' · New best!':'';
    if(practice){
      const reason=race.hits?'Barrier contact. Brake earlier':race.wide?'Ran wide. Steer into the turn':'Too fast. Brake earlier';
      const result=race.clean?format(race.time)+stamp:reason;
      present(race.clean?'Clean turn':'Try again',result+' · Apex '+Math.round(race.apexSpeed*3.6)+' km/h','Retry');
    }else{
      const fastest=Math.min(race.firstLap-race.gridTime,race.time-race.firstLap);
      setText('card-time',format(race.time));
      setText('card-lap',format(fastest));
      setText('card-place',race.rank+' / 5');
      present(race.rank===1?'Race win':'Finish',record?'New personal best!':'','Race again');
    }
    // Offer a direct rematch and a way back to the race menu.
    $('restart').hidden=false;
    setTimeout(()=>{if(state==='finished')sound.stop();},1000);
  }
  function loop(now){
    if(!playing()||!dialog.open)return;
    const dt=Math.min(.3,Math.max(0,(now-last)/1000));
    last=now;
    let driveTime=dt;
    if(state==='countdown'){
      countdown-=dt;
      const n=Math.max(0,Math.ceil(countdown));
      if(n!==previousCount){
        sound.cue(n?'count':'go');setText('counter',n||'GO!');
        previousCount=n;
      }
      if(n===0){state='running';driveTime=-countdown;}
    }
    if(state==='running'){
      accum+=driveTime;
      while(accum>=1/90&&!race.p.finish){
        // Preserve a brief tap even when down and up fall between frames.
        if(tap&&finger===null)driving.axis=tap;
        V.simulate(race,driving,1/90,sound.cue);
        if(finger===null)driving.axis=undefined;
        tap=0;
        accum-=1/90;
      }
      if(race.time>.58)setText('counter','');
    }
    sound.update(race);displayHUD();
    scene.render(race,false,true);
    if(race.p.finish)finish();
    else frame=requestAnimationFrame(loop);
  }

  document.addEventListener('keydown',e=>{
    if(!dialog.open||tools.open)return;
    if(e.code==='KeyC'&&!e.repeat){$('camera').click();return;}
    if(e.code==='KeyM'&&!e.repeat){mute.click();return;}
    if(e.code==='KeyP'&&!e.repeat){
      if(state==='paused')start.click();else suspend();
      return;
    }
    if(!playing()||!actions[e.code])return;
    e.preventDefault();
    if(!e.repeat){held.set(e.code,actions[e.code]);updateInputs();}
  });
  document.addEventListener('keyup',e=>{if(held.delete(e.code))updateInputs();});
  // Cache the rail geometry on contact. Dragging only updates the axis and transform.
  function turn(clientX){
    const x=clientX-centre;
    const axis=Math.sign(x)*V.clamp((Math.abs(x)-3)/(travel-3),0,1);
    if(axis===driving.axis)return;
    driving.axis=axis;
    tap=state==='running'?axis:0;
    stick.style.transform='translate3d(calc(-50% + '+(axis*travel)+'px),-50%,0)';
  }
  steer.onpointerdown=e=>{
    if(!playing()||finger!==null)return;
    e.preventDefault();
    const bounds=steer.getBoundingClientRect();
    centre=bounds.left+bounds.width/2;
    travel=Math.max(12,(bounds.width-stick.offsetWidth)/2-8);
    finger=e.pointerId;
    steer.setPointerCapture(finger);
    turn(e.clientX);
  };
  steer.onpointermove=e=>{if(e.pointerId===finger)turn(e.clientX);};
  steer.onpointerup=steer.onpointercancel=steer.onlostpointercapture=e=>{
    if(e.pointerId!==finger)return;
    if(e.type!=='pointerup')tap=0;
    centreStick();
  };
  steer.oncontextmenu=e=>e.preventDefault();
  // Standalone edition opens on the track. The website can deep-link to #race.
  if(document.body.hasAttribute('data-arcade')){
    dialog.querySelector('.close').hidden=true;
    dialog.addEventListener('cancel',event=>{
      event.preventDefault();
      if(playing())suspend();
      else if(state!=='ready'||practice){sound.stop();practice=false;grid();}
    });
    open();
  }else if(location.hash==='#race')open();
  // One thumb can slide from Gas up to Boost while the other steers.
  const boostButton=buttons.find(b=>b.dataset.drive==='boost');
  for(const button of buttons){
    if(steer.contains(button))continue;
    let boostZone;
    button.onpointerdown=e=>{
      if(!playing())return;
      e.preventDefault();button.setPointerCapture(e.pointerId);
      if(button.dataset.drive==='gas')boostZone=boostButton.getBoundingClientRect();
      held.set(e.pointerId,button.dataset.drive);updateInputs();
    };
    if(button.dataset.drive==='gas')button.onpointermove=e=>{
      if(!held.has(e.pointerId))return;
      const boost=e.clientY<=boostZone.bottom&&e.clientY>=boostZone.top-12&&
        e.clientX>=boostZone.left-12&&e.clientX<=boostZone.right+12;
      const action=boost?'gas+boost':'gas';
      if(held.get(e.pointerId)!==action){held.set(e.pointerId,action);updateInputs();}
    };
    button.onlostpointercapture=button.onpointerup=button.onpointercancel=e=>{
      if(held.delete(e.pointerId))updateInputs();
    };
    button.oncontextmenu=e=>e.preventDefault();
  }
})();
