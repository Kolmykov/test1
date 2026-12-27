// Без скрипта весь текст остаётся на странице.
(function(){
 const root=document.querySelector('.research-choices');
 if(!root)return;
 const controls=Array.from(root.querySelectorAll('.research-trigger'));
 const small=matchMedia('(max-width:899px)');
 function choose(current){
  controls.forEach(button=>{
   const on=button===current;
   button.setAttribute('aria-expanded',String(on));
   document.getElementById(button.getAttribute('aria-controls')).hidden=!on;
  });
 }
 for(const button of controls){
  button.addEventListener('click',()=>{
   const closing=small.matches&&button.getAttribute('aria-expanded')==='true';
   choose(closing?null:button);
   if(small.matches&&!closing&&button.getBoundingClientRect().top<78)
     button.scrollIntoView({block:'start',behavior:'instant'});
  });
 }
 small.addEventListener('change',()=>{if(!small.matches&&!root.querySelector('[aria-expanded=true]'))choose(controls[0])});
 choose(controls[0]);
 root.classList.add('is-ready');
})();