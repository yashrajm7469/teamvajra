// Local synthesis lets pitch, load and tyre noise respond continuously to driving.
// No audio context is created until a visitor touches a race control.
(() => {
  'use strict';
  window.Vajra.createSound=()=>{
    const Audio=window.AudioContext||window.webkitAudioContext;
    let ctx,master,engine,drive,wind,tyres,filter,noise,enabled=true,active=false,available=!!Audio;
    try{enabled=localStorage.getItem('vajra-audio')!=='off';}catch{}
    function gain(parent,volume){
      const node=ctx.createGain();node.gain.value=volume;node.connect(parent);return node;
    }
    function hiss(parent,hz,type){
      const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
      src.buffer=noise;src.loop=true;filter.type=type;filter.frequency.value=hz;
      src.connect(filter);filter.connect(parent);src.start();
    }
    function init(){
      ctx=new Audio();
      master=gain(ctx.destination,0);
      const size=Math.floor(ctx.sampleRate*1.7);
      noise=ctx.createBuffer(1,size,ctx.sampleRate);
      const data=noise.getChannelData(0);
      for(let i=0;i<size;i++)data[i]=Math.random()*2-1;
      drive=gain(master,0);wind=gain(master,0);tyres=gain(master,0);
      engine=ctx.createOscillator();
      const real=new Float32Array(36),imag=new Float32Array(36);
      for(let i=1;i<36;i++)imag[i]=(i%2?.54:1)*Math.exp(-i*.115);
      engine.setPeriodicWave(ctx.createPeriodicWave(real,imag));
      filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=400;
      engine.frequency.value=14;engine.connect(filter);filter.connect(drive);engine.start();
      hiss(wind,780,'lowpass');hiss(tyres,2400,'bandpass');
    }
    function sync(){
      if(!available)return;
      if(enabled&&active){
        if(!ctx){
          try{init();}catch{
            // Audio may be disabled by browser settings. Continue racing silently.
            if(ctx)ctx.close().catch(()=>{});
            ctx=null;available=false;enabled=false;
            return;
          }
        }
        if(ctx.state!=='running')ctx.resume().catch(()=>{});
      }
      if(ctx)master.gain.setTargetAtTime(enabled&&active?.57:0,ctx.currentTime,.023);
    }
    function start(){active=true;sync();}
    function stop(){
      active=false;sync();
      if(ctx)setTimeout(()=>{if(!active)ctx.suspend().catch(()=>{});},180);
    }
    function toggle(){
      enabled=!enabled;
      try{localStorage.setItem('vajra-audio',enabled?'on':'off');}catch{}
      sync();
    }
    function cue(name){
      if(!ctx||!enabled||!active)return;
      const now=ctx.currentTime;
      function beep(hz,to,delay,duration,volume,type='sine'){
        const osc=ctx.createOscillator(),amp=gain(master,0),t=now+delay;
        osc.type=type;osc.frequency.setValueAtTime(hz,t);
        osc.frequency.exponentialRampToValueAtTime(to,t+duration);
        amp.gain.setValueAtTime(.001,t);amp.gain.linearRampToValueAtTime(volume,t+.008);
        amp.gain.exponentialRampToValueAtTime(.001,t+duration);
        osc.connect(amp);osc.start(t);osc.stop(t+duration+.01);
      }
      if(name==='count')beep(660,660,0,.21,.27);
      if(name==='go')beep(1040,1040,0,.45,.32);
      if(name==='hit')beep(149,36,0,.29,.47,'triangle');
      if(name==='lap')beep(640,1180,0,.31,.19);
      if(name==='finish')beep(290,1240,0,.83,.22,'triangle');
      if(name==='boost')beep(180,1040,0,.43,.13,'triangle');
      if(name==='thunder'||name==='hit'){
        const src=ctx.createBufferSource(),lp=ctx.createBiquadFilter(),amp=gain(master,0);
        const thunder=name==='thunder',t=now+(thunder?.35:0);
        src.buffer=noise;lp.type='lowpass';lp.frequency.value=thunder?160:1100;
        amp.gain.setValueAtTime(.01,t);amp.gain.linearRampToValueAtTime(.72,t+.018);
        amp.gain.exponentialRampToValueAtTime(.001,t+(thunder?1.55:.34));
        src.connect(lp);lp.connect(amp);src.start(t);src.stop(t+(thunder?1.6:.38));
      }
    }
    function update(r){
      if(!ctx||!active||!enabled)return;
      const t=ctx.currentTime, speed=r.p.speed;
      const pitch=Math.max(13,r.rpm/120);
      const rumble=(r.curb||0)*(.5+.5*Math.sin(r.p.d*4.18879));
      engine.frequency.setTargetAtTime(pitch*(1+.012*Math.sin(t*29)),t,.055);
      filter.frequency.setTargetAtTime(320+speed*31+(r.thrust?770:0),t,.07);
      drive.gain.setTargetAtTime(r.p.finish?0:r.gas?.39:.23,t,.043);
      wind.gain.setTargetAtTime(r.p.finish?0:speed*.006+(r.storm?.085:0)+(r.thrust?.24:0),t,.08);
      tyres.gain.setTargetAtTime(r.p.finish?0:.28*r.slide+.16*rumble+(r.braking&&speed>9?.11:0),t,.045);
    }
    return {start,stop,toggle,cue,update,get enabled(){return enabled;},get available(){return available;}};
  };
})();
