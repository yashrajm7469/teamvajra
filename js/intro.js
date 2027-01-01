// Run as soon as the wordmark is parsed, before the homepage paints.
(() => {
  'use strict';
  const intro=document.getElementById('intro');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  if(location.hash||motion.matches||!intro.showModal)return;

  const dismiss=()=>intro.close();
  intro.addEventListener('click',dismiss);
  intro.addEventListener('animationend',event=>{
    if(event.animationName==='intro-away')dismiss();
  });
  intro.showModal();
  // Still release the page if CSS animations are disabled or interrupted.
  const timeout=setTimeout(dismiss,2900);
  motion.addEventListener('change',dismiss);
  window.addEventListener('pagehide',dismiss);
  intro.addEventListener('close',()=>{
    clearTimeout(timeout);
    motion.removeEventListener('change',dismiss);
    window.removeEventListener('pagehide',dismiss);
  },{once:true});
})();
