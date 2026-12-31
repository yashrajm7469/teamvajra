// Vajra Sprint | UI, input, fixed-step simulation and race timing
(() => {
  'use strict';
  const $=id=>document.getElementById(id),V=window.Vajra;
  const dialog=$('game'),panel=$('game-panel'),start=$('start'),pause=$('pause');
  const controls=dialog.querySelector('.controls'), options=dialog.querySelector('.options');
  const buttons=Array.from(controls.querySelectorAll('button'));
  const sound=V.createSound(),mute=$('sound-toggle');
  const timing=V.timing;
  const held=new Map();
  const actions={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'gas',KeyW:'gas',
    KeyS:'brake',ArrowDown:'brake',Space:'boost',ShiftLeft:'boost'};
  const driving={};
  let state='closed',scene,race,auto=true,storm=false,practice=false;
  let frame=0,accum=0,last=0,countdown=0,previousCount=0;
  const bestTimes={};
  let lastCue=0;
  const recordKey=()=>practice?'vajra-hairpin-'+(storm?'storm':'sunset'):storm?'vajra-loni-storm-v2':'vajra-loni-sunset-v2';
  const format=seconds=>{
    const t=Math.round(seconds*100);
    return Math.floor(t/6000)+':'+(t%6000/100).toFixed(2).padStart(5,'0');
  };
  function best(){
    const key=recordKey();
    if(!bestTimes[key]){
      try{bestTimes[key]=Number(localStorage.getItem(key))||0;}catch{}
    }
    return bestTimes[key]||0;
  }
  function saveTime(time){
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
    for(const b of buttons){
      const key=b.dataset.drive;
      driving[key]=Array.from(held.values()).includes(key);
      b.classList.toggle('active',driving[key]);
    }
  }
  function release(){held.clear();updateInputs();}
  const playing=()=>state==='countdown'||state==='running';
  function displayHUD(){
    const p=race.p,g=V.guide(race),corner=g.turn;
    setText('pos-title',practice?'Turn':'Pos');setText('lap-title',practice?'To go':'Lap');
    setText('position',practice?'01':race.rank+'/5');
    setText('lap',practice?Math.max(0,Math.ceil(V.practiceEnd-p.d))+' m':race.lap+'/2');
    setText('clock',format(race.time));setText('speed',Math.round(p.speed*3.6));setText('gear',race.gear);
    const tip=race.noticeTime>0?race.notice:!race.auto&&p.speed<.1&&state==='running'?'Hold gas to go':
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
    timing.menu(state==='ready',practice);
    setText('counter','');setText('race-title',title);
    setText('race-tip',message);setText('start',label);
    setText('record',(storm?'Storm':'Sunset')+' · '+(best()?'Device best '+format(best()):practice?'Turn 1 · 111 m':'2 laps × 750 m'));
    start.focus({preventScroll:true});
  }
  function redraw(){
    if(!dialog.open||!scene)return;
    scene.resize(!playing());scene.render(race,state==='ready',false);
  }
  $('camera').onclick=()=>{
    if(scene){scene.nextCamera();redraw();}
  };
  function grid(){
    state='ready';race=V.newRace(storm,auto,practice);
    document.querySelectorAll('[data-weather]').forEach(el=>{
      el.setAttribute('aria-pressed',String((el.dataset.weather==='storm')===storm));
    });
    $('throttle').setAttribute('aria-pressed',String(auto));
    $('throttle').querySelector('span').textContent=auto?'On':'Off';
    if(practice){
      const speed=Math.round(V.guide(race).target*3.6);
      present('Hairpin','Start at 72 km/h. Brake to '+speed+' km/h, turn right and stay inside the white lines.','Start run');
    }else present('Loni Circuit',storm?'Reduced grip and low visibility. Brake early for the hairpins.':'Pass four rivals. Brake before the hairpins and boost on the straight.','Start race');
    redraw();
  }
  function open(){
    if(dialog.open)return;
    $('share-score').checked=false;
    dialog.showModal();
    if(!scene){scene=V.createScene();scene.setQuality(timing.quality());}
    grid();
  }
  function close(){
    state='closed';cancelAnimationFrame(frame);release();sound.stop();
  }
  dialog.addEventListener('close',close);
  document.querySelectorAll('[data-game]').forEach(el=>el.onclick=open);
  document.querySelectorAll('[data-weather]').forEach(el=>el.onclick=()=>{storm=el.dataset.weather==='storm';grid();});
  $('throttle').onclick=()=>{auto=!auto;grid();};
  $('practice').onclick=()=>{practice=!practice;grid();};
  $('restart').onclick=()=>{sound.stop();$('share-score').checked=false;practice=false;grid();};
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
    if(playing()||!dialog.open||$('pit-tools').open)return;
    if(state!=='paused'&&!timing.start(storm,practice))return;
    cancelAnimationFrame(frame);
    if(state!=='paused'){
      countdown=3;previousCount=0;lastCue=0;
      race=V.newRace(storm,auto,practice);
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
      present(race.rank===1?'Race win':'Finish','','Race again');
      timing.finish(race);
    }
    // Offer direct rematch and a way back to weather and throttle options.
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
        V.simulate(race,driving,1/90,sound.cue);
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
    if(!dialog.open||timing.blocked())return;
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
  // Track every finger separately so steering, brake and boost can overlap.
  const steer=controls.querySelector('.steer');
  timing.connect(()=>scene,()=>storm,()=>start.click(),redraw);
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
  for(const button of buttons){
    button.onpointerdown=e=>{
      if(!playing())return;
      e.preventDefault();button.setPointerCapture(e.pointerId);
      held.set(e.pointerId,button.dataset.drive);updateInputs();
    };
    button.onpointermove=e=>{
      if(!held.has(e.pointerId)||!steer.contains(button))return;
      const bounds=steer.getBoundingClientRect();
      const direction=e.clientX<bounds.left+bounds.width/2?'left':'right';
      if(direction!==held.get(e.pointerId)){held.set(e.pointerId,direction);updateInputs();}
    };
    button.onlostpointercapture=button.onpointerup=button.onpointercancel=e=>{
      if(held.delete(e.pointerId))updateInputs();
    };
    button.oncontextmenu=e=>e.preventDefault();
  }
})();
