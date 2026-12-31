// Times use integer hundredths. Equal times have equal rank. Nicknames identify
// records across sessions on shared computers, with no account or sign-in.
(() => {
  'use strict';
  const V=window.Vajra,$=id=>document.getElementById(id);
  const time=t=>Math.floor(t/6000)+':'+String(Math.floor(t/100)%60).padStart(2,'0')+'.'+String(t%100).padStart(2,'0');
  const nameOf=value=>String(value||'').normalize('NFC').trim().replace(/\s+/gu,' ');
  const key=value=>nameOf(value).toLowerCase();
  const valid=name=>/^[\p{L}\p{N}][\p{L}\p{N}\p{M} ._'’-]{0,17}$/u.test(name);
  const soundRow=row=>row&&typeof row.name==='string'&&valid(row.name)&&
    Number.isSafeInteger(row.total)&&row.total>0&&Number.isSafeInteger(row.lap)&&row.lap>0&&row.lap*2<=row.total+1;
  const rank=entries=>{
    const sorted=entries.slice().sort((a,b)=>a.total-b.total||a.name.localeCompare(b.name));
    let place=0;
    return sorted.map((row,i)=>{
      if(!i||row.total!==sorted[i-1].total)place=i+1;
      return {...row,rank:place};
    });
  };
  const memory=new Map();
  let transient=false;
  function get(k){
    try{return localStorage.getItem(k)??memory.get(k);}catch{transient=true;return memory.get(k);}
  }
  function set(k,v){
    memory.set(k,v);
    try{localStorage.setItem(k,v);}catch{transient=true;}
  }
  const storeKey=weather=>'vajra-board-1-'+weather;
  function read(weather){
    let data;
    try{data=JSON.parse(transient?memory.get(storeKey(weather))||'[]':get(storeKey(weather))||'[]');}catch{return [];}
    return Array.isArray(data)?data.filter(soundRow):[];
  }
  function personal(weather,row){
    const data=read(weather),i=data.findIndex(entry=>key(entry.name)===key(row.name));
    const record=i<0||data[i].total>row.total;
    if(record){
      if(i<0)data.push(row);else data[i]=row;
      set(storeKey(weather),JSON.stringify(data));
    }
    const rows=rank(data),best=rows.find(entry=>key(entry.name)===key(row.name));
    return {best,record,rows};
  }
  const endpoint=String(V.scoreServer||'').trim().replace(/\/+$/,'');
  const online=/^https:\/\/[\w.-]+(?::\d+)?$/i.test(endpoint)&&/^https?:$/.test(location.protocol);
  async function api(route,body){
    const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),8000);
    try{
      const res=await fetch(endpoint+route,{signal:ctl.signal,credentials:'omit',cache:'no-store',
        ...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
      if(!res.ok)throw Error('Score service unavailable');
      return await res.json();
    }finally{clearTimeout(timer);}
  }
  const person=$('driver-name'),tools=$('pit-tools'),source=$('board-source');
  const scope=()=>transient?'This session':'This device';
  let player='',weather='sunset',filter='sunset',session=null,serial=0,load=0;
  let quality=get('vajra-graphics')||'auto';
  if(!['auto','low','medium','high','ultra'].includes(quality))quality='auto';
  const text=(id,v)=>{$(id).textContent=v;};
  function show(id,yes){$(id).hidden=!yes;}
  function pressed(button,value){button.setAttribute('aria-pressed',String(value));}
  person.value=get('vajra-driver')||'';
  person.oninput=()=>{$('share-score').checked=false;text('driver-error','');person.removeAttribute('aria-invalid');};
  const isPublic=()=>online&&$('share-score').checked;
  function start(storm,practice){
    const name=nameOf(person.value);
    if(!valid(name)){
      text('driver-error',name?'Use 1–18 characters. Start with a letter or number.':'Enter a driver name to start.');
      person.setAttribute('aria-invalid','true');person.focus();return false;
    }
    player=name;person.value=name;person.blur();set('vajra-driver',name);weather=storm?'storm':'sunset';
    serial++;
    session=!practice&&isPublic()?api('/sessions',{weather}).catch(()=>null):null;
    return true;
  }
  function menu(ready,practice){
    if(ready&&practice)$('share-score').checked=false;
    show('driver-entry',ready);
    show('share-choice',ready&&!practice&&online);
    show('scorecard',false);
    if(ready){text('driver-error','');person.removeAttribute('aria-invalid');}
  }
  function cardRank(best,scopeName){
    text('card-rank','#'+best.rank+' · '+scopeName);
  }
  function finish(r){
    const current=serial;
    const row={name:player,total:Math.round(r.time*100),lap:Math.round(Math.min(r.firstLap-r.gridTime,r.time-r.firstLap)*100)};
    const {record,best,rows}=personal(weather,row);
    text('card-name',player);text('card-time',time(row.total));text('card-lap',time(row.lap));
    text('card-place',r.rank+' / 5');text('card-award',record?'Personal best':'Best '+time(best.total));
    cardRank(best,scope());
    const gap=best.total-rows[0].total;
    text('card-status',transient?'Storage is blocked. Times last until reload.':gap?'Personal best is '+(gap/100).toFixed(2)+' s behind first place.':'Fastest time on this device.');
    show('scorecard',true);
    source.value='local';
    if(!session)return;
    text('card-status','Saving your time online…');
    session.then(ticket=>{
      if(!ticket?.token)throw Error();
      return api('/scores',{...row,weather:r.storm?'storm':'sunset',token:ticket.token});
    }).then(data=>{
      if(serial!==current)return;
      if(!soundRow(data.best)||!Number.isInteger(data.best.rank))throw Error();
      source.value='online';cardRank(data.best,'Online');
      text('card-status','Online best for '+player+' · '+time(data.best.total));
    }).catch(()=>{if(serial===current)text('card-status','Online time unconfirmed. Saved in '+scope().toLowerCase()+'.');});
  }
  function renderRows(rows){
    const tbody=$('places');tbody.replaceChildren();
    const me=key(person.value);
    for(const row of rows){
      if(!soundRow(row)||!Number.isInteger(row.rank)||row.rank<1)continue;
      const tr=document.createElement('tr');
      if(key(row.name)===me)tr.className='mine';
      if(row.rank<=3)tr.dataset.podium=String(row.rank);
      for(const value of ['#'+row.rank,row.name,time(row.total),time(row.lap)]){
        const td=document.createElement('td');td.textContent=value;tr.append(td);
      }
      tbody.append(tr);
    }
    text('board-empty',rows.length?'':'No finishes yet. Complete two laps to set the first time.');
    const mine=rows.find(x=>key(x.name)===me);
    text('board-summary',mine?'Your best  ·  #'+mine.rank+'  /  '+time(mine.total):rows.length?'Fastest  ·  '+time(rows[0].total):'Loni Circuit  ·  2 laps');
  }
  async function refresh(){
    const request=++load,remote=online&&source.value==='online';
    pressed($('board-sunset'),filter==='sunset');pressed($('board-storm'),filter==='storm');
    text('board-note',(remote?'Online · Top 50':scope())+' · Fastest two-lap time per nickname. Ties share a rank.');
    if(!remote){renderRows(rank(read(filter)));return;}
    $('places').replaceChildren();text('board-empty','Loading times…');text('board-summary','');
    try{
      const data=await api('/scores?weather='+filter);
      if(load!==request)return;
      if(!Array.isArray(data.rows)||!data.rows.every(soundRow))throw Error();
      renderRows(data.rows);
    }catch{if(request===load)text('board-empty','Unable to load online times. Refresh or choose This device.');}
  }
  function openTool(board){
    show('timing-board',board);show('graphics',!board);
    text('tool-title',board?'Leaderboard':'Graphics');
    if(!tools.open)tools.showModal();
    $('hide-tool').focus({preventScroll:true});
  }
  function connect(scene,current,startRace,redraw){
    person.onkeydown=e=>{
      if(e.key==='Enter'&&!e.isComposing){e.preventDefault();startRace();}
    };
    const change=()=>{
      for(const el of document.querySelectorAll('[data-tier]'))pressed(el,quality===el.dataset.tier);
      const {label,gpu}=scene().graphicsInfo();
      text('active-tier',(quality==='auto'?'Auto · ':'')+label+' · '+(gpu?'WebGL':'Software rendering'));
    };
    for(const el of document.querySelectorAll('[data-tier]'))el.onclick=()=>{
      quality=el.dataset.tier;set('vajra-graphics',quality);
      scene().setQuality(quality);redraw();change();
    };
    $('show-graphics').onclick=()=>{openTool(false);change();};
    $('graphics-done').onclick=$('hide-tool').onclick=()=>tools.close();
    $('board-sunset').onclick=()=>{filter='sunset';refresh();};
    $('board-storm').onclick=()=>{filter='storm';refresh();};
    source.hidden=!online;source.onchange=$('board-refresh').onclick=refresh;
    $('show-board').onclick=$('card-open').onclick=()=>{
      filter=current()?'storm':'sunset';openTool(true);refresh();
    };
    window.addEventListener('storage',e=>{if(tools.open&&e.key===storeKey(filter)&&!$('timing-board').hidden)refresh();});
  }
  V.timing={connect,menu,start,finish,quality:()=>quality,blocked:()=>tools.open||document.activeElement===person};
})();
