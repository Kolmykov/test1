// Один короткий отклик на вход в ссылку. Смена фокуса не двигает саму карточку.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const hover = matchMedia('(any-hover: hover)');
  for (const group of document.querySelectorAll('.ed-tasks__group')) {
    const art = group.querySelector('svg');
    if (!art || !art.animate) continue;
    let running = [];
    function stop() {
      running.forEach(animation => animation.cancel());
      running = [];
    }
    function play() {
      if (reduce.matches || document.hidden) return;
      stop();
      const motion = (node, keys, duration, delay = 0) => {
        running.push(node.animate(keys, {duration, delay, easing: 'cubic-bezier(.33,0,.22,1)', fill:'backwards'}));
      };
      const lens = art.querySelector('[data-part=lens]');
      if (lens) motion(lens, {transform:['translate(0,0)','translate(-22px,10px)','translate(0,0)']}, 700);
      const minute = art.querySelector('[data-part=minute]');
      if (minute) {
        minute.style.transformOrigin = '425px 264px';
        motion(minute, {transform:['rotate(-60deg)','rotate(0deg)']}, 670);
      }
      art.querySelectorAll('[data-part=slot]').forEach((bar,i) => {
        bar.style.transformBox = 'fill-box';
        bar.style.transformOrigin = 'left center';
        motion(bar, {transform:['scaleX(.64)','scaleX(1)']}, 385, i*55);
      });
      art.querySelectorAll('[data-part=tick]').forEach((tick,i) => {
        motion(tick, {strokeDasharray:['1 1','1 1'],strokeDashoffset:[1.1,0]}, 290, i*172);
      });
    }
    for (const link of group.querySelectorAll('a')) {
      link.addEventListener('pointerenter', e => { if (hover.matches && e.pointerType !== 'touch') play(); });
      link.addEventListener('focus', () => { if (link.matches(':focus-visible')) play(); });
    }
    reduce.addEventListener('change',stop);
  }
})();
