// Один экземпляр иллюстрации на всю главную. Состояние определяет уже существующий аккордеон SPS.
(function(){
  const cover=document.querySelector('.pg-figure .sps-theatre');
  if(cover && 'IntersectionObserver' in window){
    let shown=false;
    const reduced=matchMedia('(prefers-reduced-motion:reduce)'),chat=document.querySelector('.bot__win');
    const sync=()=>cover.toggleAttribute('data-visible',shown&&!document.hidden&&!reduced.matches&&!navigator.connection?.saveData&&(!chat||chat.hidden));
    new IntersectionObserver(([entry])=>{shown=entry.isIntersecting;sync()}).observe(cover);
    document.addEventListener('visibilitychange',sync);
    reduced.addEventListener('change',sync);
    if(chat)new MutationObserver(sync).observe(chat,{attributes:true,attributeFilter:['hidden']});
  }
  const sec=document.getElementById('napravleniya');
  const theatre=sec?.querySelector('.sps-theatre');
  if(!theatre)return;
  const list=sec.querySelector('.fx-dirs'),rows=Array.from(list.querySelectorAll('.fx-dir'));
  const art=theatre.querySelector('.sps-cast'),actors=Array.from(art.querySelectorAll('.sp-role'));
  const assistant=document.querySelector('.bot__win');
  const phone=matchMedia('(max-width:899px)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const labels=['Рекрутер сверяет резюме кандидата','Сотрудник в каске принимает коробку на смене','Специалист моет стекло стяжкой','Консультант объясняет график на доске'];
  const home=theatre.parentNode;
  const slots=rows.map(row=>{
    const slot=document.createElement('div');
    slot.className='sp-slot';
    row.querySelector('.fx-dir__in').prepend(slot);
    return slot;
  });
  let inView=false;
  function sync(){
    const still=reduced.matches||navigator.connection?.saveData;
    theatre.toggleAttribute('data-visible',!!(inView&&!document.hidden&&!still&&(!assistant||assistant.hidden)));
  }
  function mount(){
    const i=rows.findIndex(row=>row.classList.contains('is-open'));
    if(i<0)return;
    const dest=phone.matches?slots[i]:home;
    if(theatre.parentNode!==dest)dest.insertBefore(theatre,phone.matches?null:list);
    actors.forEach((a,j)=>a.toggleAttribute('hidden',j!==i));
    art.setAttribute('aria-label',labels[i]);
  }
  // Только открытый пункт меняет рисунок. Положение указателя ничего не переключает.
  // На коротком экране после сворачивания предыдущего пункта заголовок может уйти за шапку.
  list.addEventListener('click',e=>{
    if(!phone.matches)return;
    const btn=e.target.closest('.fx-dir__head');
    if(!btn||btn.getAttribute('aria-expanded')==='true')return;
    const row=btn.closest('.fx-dir'),active=list.querySelector('.is-open');
    let top=btn.getBoundingClientRect().top;
    if(active&&rows.indexOf(active)<rows.indexOf(row))top-=active.querySelector('.fx-dir__body').getBoundingClientRect().height;
    const limit=Math.max(76,Math.min(innerHeight*.23,innerHeight-570));
    if(top<64||top>limit){
      window.scrollTo({top:window.scrollY+top-68,behavior:reduced.matches?'instant':'smooth'});
    }
  },true);
  const changes=new MutationObserver(mount);
  rows.forEach(row=>changes.observe(row,{attributes:true,attributeFilter:['class']}));
  phone.addEventListener('change',mount);
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  if(assistant)new MutationObserver(sync).observe(assistant,{attributes:true,attributeFilter:['hidden']});
  navigator.connection?.addEventListener?.('change',sync);
  mount();sync();
  // Соседняя секция накрывает рисунок, пока тот ещё пересекает окно.
  // Проверяем границу только во время наложения двух секций.
  const sheet=sec.nextElementSibling;
  let onScreen=false,overlap=false,frame=0;
  function measure(){
    frame=0;
    let visible=false;
    if(onScreen){
      const rect=theatre.getBoundingClientRect();
      const edge=sheet?sheet.getBoundingClientRect().top:innerHeight;
      visible=Math.min(edge,rect.bottom,innerHeight)-Math.max(0,rect.top)>=rect.height*.18;
    }
    if(visible!==inView){inView=visible;sync()}
  }
  function queue(){if(!frame)frame=requestAnimationFrame(measure)}
  function watch(){
    if(onScreen&&overlap){
      addEventListener('scroll',queue,{passive:true});
      addEventListener('resize',queue);
    }else{
      removeEventListener('scroll',queue);
      removeEventListener('resize',queue);
    }
    queue();
  }
  const observer=new IntersectionObserver(entries=>{
    entries.forEach(e=>{
      if(e.target===theatre)onScreen=e.isIntersecting&&e.intersectionRatio>=.18;
      else overlap=e.isIntersecting;
    });
    watch();
  },{threshold:[0,.18]});
  observer.observe(theatre);
  if(sheet)observer.observe(sheet);
})();
