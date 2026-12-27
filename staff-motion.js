// На сенсорном экране проигрываем жест при входе в середину экрана. Касание сразу открывает ссылку.
(function(){
  const links=Array.from(document.querySelectorAll('.wk-grid .wk-card,.svc-deck .sb-link'));
  if(!links.length||!('IntersectionObserver' in window))return;
  const mode=matchMedia('(hover:none) and (prefers-reduced-motion:no-preference)');
  let watch,band;
  function observe(){
    const height=window.innerHeight;
    if(watch)watch.disconnect();
    links.forEach(a=>a.classList.remove('is-current'));
    if(!mode.matches||navigator.connection?.saveData)return;
    band=height;
    const top=Math.round(height*.46);
    watch=new IntersectionObserver(entries=>{
      entries.forEach(e=>e.target.classList.toggle('is-current',e.isIntersecting));
    },{rootMargin:'-'+top+'px 0px -'+(height-top-4)+'px 0px'});
    links.forEach(a=>watch.observe(a));
  }
  mode.addEventListener('change',observe);
  addEventListener('resize',()=>{if(mode.matches&&Math.abs(band-innerHeight)>90)observe()});
  observe();
})();
