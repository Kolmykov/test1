// Движение только в видимой части страницы. Один короткий жест за вход.
(function(){
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  const hover=matchMedia('(hover:hover) and (pointer:fine)');
  const frames=document.querySelectorAll('.sb-route__pic,[data-case-fig],.ed-audit,.ed-jobs article,[data-motion]');
  if(!frames.length||!('IntersectionObserver' in window))return;
  const active=new IntersectionObserver(entries=>{
    for(const e of entries){
      if(e.intersectionRatio>=.24)e.target.classList.add('art-live');
      else if(!e.isIntersecting)e.target.classList.remove('art-live');
    }
  },{threshold:[0,.24]});
  function policy(){
    active.disconnect();
    for(const frame of frames){
      frame.classList.remove('art-live');
      if(!still.matches&&!navigator.connection?.saveData)active.observe(frame);
    }
  }
  for(const frame of frames){
    function replay(){
      if(!hover.matches||still.matches||!frame.classList.contains('art-live'))return;
      if((frame.querySelector('svg') || frame).getAnimations?.({subtree:true}).length)return;
      frame.classList.remove('art-live');
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        if(!still.matches && !navigator.connection?.saveData && frame.getBoundingClientRect().bottom>0 && frame.getBoundingClientRect().top<innerHeight)frame.classList.add('art-live');
      }));
    }
    const trigger = frame.querySelector('.ed-audit .btn2') || frame;
    trigger.addEventListener('pointerenter',replay);
    if(trigger!==frame)frame.addEventListener('focus',()=>{if(frame.matches(':focus-visible'))replay()});
    if(frame.dataset.motion==='hero'){
      for(const link of frame.closest('.pg-hero__row')?.querySelectorAll('.ed-btn') || []){
        link.addEventListener('pointerenter',replay);
        link.addEventListener('focus',()=>{if(link.matches(':focus-visible'))replay()});
      }
    }
    const step=frame.previousElementSibling;
    if(step?.classList.contains('sb-route__step'))step.addEventListener('pointerenter',replay);
  }
  still.addEventListener('change',policy);
  policy();
})();
