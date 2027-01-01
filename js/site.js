(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  // Include dynamically created thumbnails and the full-size viewer. Keep the
  // browser menu and selection available on ordinary links and page text.
  function stopMediaMenu(event) {
    if (event.target.closest?.('img, video, canvas, .photo, .detail-image, .photo-frame, .film-stage')) {
      event.preventDefault();
    }
  }
  document.addEventListener('contextmenu', stopMediaMenu, true);
  document.addEventListener('dragstart', stopMediaMenu, true);

  // Navigation follows the section underneath the fixed header.
  const menu = $('.menu');
  const nav = $('#navigation');
  function setMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
  }
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  const links = all('nav a');
  const sections = links.map(link => $(link.dataset.section || link.hash));
  function highlight() {
    const marker = Math.min(200, innerHeight * .32);
    let current = sections.reduce((n,s,i) => s.getBoundingClientRect().top <= marker ? i : n,0);
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) current = sections.length - 1;
    links.forEach((link,i) => {
      if (i === current) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }
  addEventListener('scroll',highlight,{passive:true});
  addEventListener('resize',highlight);
  highlight();

  // Stable print-like streaks. Their positions stay the same across reloads.
  let seed = 1758;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const ns = 'http://www.w3.org/2000/svg';
  for(let i=0; i<80; i++) {
    const path = document.createElementNS(ns,'path');
    const x = 870 + random()*360, y = 40 + random()*448;
    const length = 135 + random()*450;
    const width = 1 + random()**4*15;
    path.setAttribute('d',`M${x} ${y}l${-length} ${length*.38} ${length} ${width-length*.38}Z`);
    path.setAttribute('fill',['#ffcb00','#18191b','#fff'][i%3]);
    if(i%5 === 0) {
      path.classList.add('dash');
      path.style.animationDelay = -random()*4+'s';
    }
    $('#streaks').append(path);
  }
  const hero = $('.hero');
  hero.addEventListener('pointermove', event => {
    if (reduceMotion.matches || event.pointerType !== 'mouse') return;
    const box = hero.getBoundingClientRect();
    hero.style.setProperty('--tilt-x', ((event.clientX-box.left)/box.width-.5)*18+'px');
    hero.style.setProperty('--tilt-y', ((event.clientY-box.top)/box.height-.5)*10+'px');
  });
  hero.addEventListener('pointerleave', () => {
    hero.style.removeProperty('--tilt-x');
    hero.style.removeProperty('--tilt-y');
  });

  // The team list contains public names only. Keep the first two in leadership order.
  const roster = [
    'Aniket Parkhe','Om Kotkar','Abhijit Gaikar','Aditya Deokar','Aditya Sanjay Thakare',
    'Akshada Gagare','Akshara Sanjay Kangune','Ankush Ugle','Aaditi Kasav','Dipak Sangle',
    'Kshitij Tambe','Mayur Kanade','Om Subhash Varpe','Omkar Landage','Riya Erande',
    'Rushikesh Supekar','Sahil Balasaheb Shelke','Sandesh Rahane','Sanika Ganesh Malkar',
    'Sanket Bhalerao','Sarthak Sitaram Kadhane','Sarthak Matade','Shital Nana Dhone',
    'Shreya Ravindra Kale','Siddhesh Tilekar','Sushant Jadhav','Vilas Gaikwad','Vivek Jadhav',
    'Yashraj Mandre','Yashraj Ashok Ukirde'
  ];
  roster.forEach((name,index) => {
    const item = document.createElement('li');
    item.textContent = name;
    if (index < 2) item.style.fontWeight = '700';
    $('#names').append(item);
  });
  $('#roster').addEventListener('click', () => $('#members').showModal());
  const faculty = [
    ['mhaske','Dr. M.S. Mhaske','HOD, Mechanical Engineering'],
    ['kabudke','Dr. P.D. Kabudke','Faculty Advisor']
  ];
  const leaders = [
    ['aniket','Aniket Parkhe','Team captain'],
    ['om','Om Kotkar','Team manager'],
    ['crew','Team Vajra','2026–27 season']
  ];
  const departments = [
    ['cad','CAD','Models the chassis and components in SOLIDWORKS and checks how they respond to loads.'],
    ['manufacturing','Manufacturing','Cuts, bends and welds the steel tubing, then fits parts to the chassis.'],
    ['steering','Steering','Sets the steering geometry, aligns the tie rods and checks wheel travel.'],
    ['braking','Braking','Works on the pedal, master cylinder, caliper and rear disc.'],
    ['documentation','Documentation','Records design decisions, calculations, costs and competition submissions.'],
    ['media','Social media','Films workshop sessions and introduces the people behind the kart.']
  ];
  const teamAlbum = [['workshop','Manufacturing & steering','The two groups work together on fit and alignment.'], ...faculty, ...leaders, ...departments];
  const cad = [
    ['image4','Kart assembly','The single-seater in SOLIDWORKS.'],
    ['image5','Four views','Side, front, plan and isometric views of the assembly.'],
    ['image18','Steering geometry','Steering column, linkage and front wheels.'],
    ['image20','Chain drive','13-tooth driver and 30-tooth driven sprocket.'],
    ['image22','Rear brake disc','The drilled stainless steel rotor.'],
    ['image27','Pedal assembly','The pedal and mounting bracket design.']
  ];
  const engineering=[
    ['engine','Engine study','Side view of the engine model.'],
    ['imt','iMT paddle shifter','Proposed controller, RPM sensor and two linear actuators.']
  ];
  const photoURL = key => key==='engine'||key==='imt' ? 'assets/tech/'+key+'.webp' : key.startsWith('image') ? 'assets/images/'+key+'.png' : 'assets/team/'+key+'.webp';
  let slides, index;
  const box = $('#lightbox');
  function expandIcon() {
    const badge = document.createElement('span');
    badge.className = 'enlarge';
    const svg = document.createElementNS(ns,'svg');
    svg.setAttribute('class','icon');
    svg.setAttribute('aria-hidden','true');
    const use = document.createElementNS(ns,'use');
    use.setAttribute('href','#expand');
    svg.append(use);
    badge.append(svg);
    return badge;
  }
  function showPhoto(i) {
    const step=i-index;
    const photo=$('#large-photo');
    photo.classList.remove('photo-shift');
    photo.onload=()=>{
      if(!box.open||!step||reduceMotion.matches)return;
      photo.style.setProperty('--step',step>0?'26px':'-26px');
      photo.classList.add('photo-shift');
    };
    index = (i+slides.length)%slides.length;
    const [key,title,detail] = slides[index];
    $('#large-photo').src = photoURL(key);
    $('#large-photo').alt = slides===engineering ? all('[data-tech] img')[index].alt : title;
    $('#photo-title').textContent = title;
    $('#photo-desc').textContent = detail;
  }
  function renderPhotos(parent,items) {
    parent.replaceChildren();
    items.forEach(([key,title,detail], i) => {
      const button = document.createElement('button');
      button.className = 'photo'+(items === cad ? ' cad' : '');
      button.setAttribute('aria-label','View '+title+(items === faculty ? ', '+detail : ''));
      const img = new Image();
      img.draggable = false;
      img.loading = 'lazy';
      img.alt = title;
      img.src = photoURL(key);
      const caption = document.createElement('span');
      caption.className = 'caption';
      if (items === leaders || items === faculty) {
        const role = document.createElement('small');
        role.textContent = detail;
        caption.append(role);
      }
      const heading = document.createElement('b');
      heading.textContent = title;
      caption.append(heading);
      button.append(expandIcon(),img,caption);
      if(items===cad){
        button.addEventListener('pointermove',e=>{
          if(e.pointerType!=='mouse'||reduceMotion.matches)return;
          const b=button.getBoundingClientRect();
          button.style.setProperty('--ay',((e.clientX-b.left)/b.width-.5)*13+'deg');
          button.style.setProperty('--ax',(.5-(e.clientY-b.top)/b.height)*10+'deg');
        });
      }
      button.addEventListener('click', () => {
        slides = items === cad ? cad : teamAlbum;
        showPhoto(slides.indexOf(items[i]));
        box.showModal();
      });
      parent.append(button);
    });
  }
  renderPhotos($('#faculty'),faculty);
  renderPhotos($('#leaders'),leaders);
  renderPhotos($('#departments'),departments);
  renderPhotos($('#gallery-grid'),cad);
  $('#joint').onclick = () => {
    slides = teamAlbum;
    showPhoto(0);
    box.showModal();
  };
  $('#prev').onclick = () => showPhoto(index-1);
  $('#next').onclick = () => showPhoto(index+1);
  box.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') showPhoto(index-1);
    if (e.key === 'ArrowRight') showPhoto(index+1);
  });
  let swipe;
  box.addEventListener('touchstart',e => {swipe=e.touches[0].clientX;},{passive:true});
  box.addEventListener('touchend',e => {
    const move = swipe-e.changedTouches[0].clientX;
    if (Math.abs(move)>55) showPhoto(index+Math.sign(move));
  });
  all('dialog').forEach(dialog => {
    dialog.querySelector('.close').onclick = () => dialog.close();
    dialog.addEventListener('click',e => {
      if (e.target !== dialog) return;
      const b = dialog.getBoundingClientRect();
      if (e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom) dialog.close();
    });
  });

  // Engine study and iMT illustration share the accessible image viewer.
  for(const button of all('[data-tech]')){
    button.onclick=()=>{
      slides=engineering;
      showPhoto(Number(button.dataset.tech));
      box.showModal();
    };
  }
  // A conceptual shift sequence only. No measured shift times or telemetry.
  const up=$('#shift-up'),down=$('#shift-down'),status=$('#shift-status');
  let gear=2,busy=false;
  function shift(step){
    if(busy||gear+step<1||gear+step>6)return;
    const target=gear+step;
    const phases=['Reading engine RPM','Releasing the clutch','Selecting gear '+target,'Re-engaging the clutch'];
    const finish=()=>{
      gear=target;
      $('#selected-gear').textContent=gear;
      status.textContent='Gear '+gear+' engaged. '+(gear===6?'Tap − to shift down.':gear===1?'Tap + to shift up.':'');
      up.disabled=gear===6;down.disabled=gear===1;
      busy=false;
      $('.shift-demo').classList.remove('shifting');
    };
    if(reduceMotion.matches){finish();return;}
    busy=true;
    $('.shift-demo').classList.add('shifting');
    let phase=0;
    function next(){
      if(phase===phases.length){finish();return;}
      status.textContent=phases[phase++];
      setTimeout(next,530);
    }
    next();
  }
  up.onclick=()=>shift(1);
  down.onclick=()=>shift(-1);

  // An original synthesized four-stroke pulse with a rising and falling firing rate.
  let audio;
  const rev = $('#rev');
  rev.onclick = async () => {
    if (rev.disabled) return;
    if (!(window.AudioContext || window.webkitAudioContext)) {
      rev.textContent='Audio unavailable';
      return;
    }
    rev.disabled=true;
    rev.classList.add('revving');
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      await audio.resume();
      const buffer = audio.createBuffer(1,Math.round(audio.sampleRate*2.3),audio.sampleRate);
      const samples = buffer.getChannelData(0);
      let phase=0, noise=0;
      for(let j=0; j<samples.length; j++){
        const t=j/audio.sampleRate;
        const load = Math.min(1,t*1.4)*Math.exp(-Math.max(0,t-.82)*2.05);
        phase += (15 + load*54)/audio.sampleRate;
        const wave = phase*2*Math.PI;
        noise = .82*noise + .18*(Math.random()-.5);
        const pulse = Math.sin(wave*2)+.65*Math.sin(wave*4+.6)+.45*Math.sin(wave*7)+.2*Math.sin(wave*13);
        samples[j] = .19*Math.min(1,t*20,(2.3-t)*3)*(.4+load)*Math.tanh(pulse+noise*3);
      }
      const source = audio.createBufferSource();
      source.buffer=buffer;
      source.connect(audio.destination);
      source.start();
      await new Promise(resolve => {source.onended = resolve;});
    } finally {
      rev.disabled=false;
      rev.classList.remove('revving');
    }
  };
})();
