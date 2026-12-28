// Однократный набор количественных показателей SPS. Годы, сроки и тарифы статичны.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!window.IntersectionObserver || reduced.matches || navigator.connection?.saveData) return;
  const pending = new Map();
  const duration = 640;
  let frame = 0;
  let next = 0;
  function finish(node) {
    const item = pending.get(node);
    if (!item) return;
    node.replaceChildren(item.original);
    pending.delete(node);
    observer.unobserve(node);
  }
  function endAll() {
    cancelAnimationFrame(frame);
    frame = next = 0;
    pending.forEach((_, node) => finish(node));
  }
  function tick(time) {
    frame = 0;
    for (const [node, item] of pending) {
      const t = (time - item.start) / duration;
      if (t >= 1) { finish(node); continue; }
      if (t < 0) continue;
      const value = Math.floor(item.total * (1 - Math.pow(1 - t, 2.3)));
      if (item.last !== value) {
        item.visual.textContent = value + item.suffix;
        item.last = value;
      }
    }
    if (pending.size) frame = requestAnimationFrame(tick);
    else next = 0;
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const node = entry.target;
      if (!entry.isIntersecting) { finish(node); continue; }
      if (pending.has(node)) continue;
      if (document.hidden || reduced.matches) { observer.unobserve(node); continue; }
      const text = node.textContent;
      const total = parseInt(text, 10);
      const suffix = text.slice(String(total).length);
      // Итог остаётся в разметке, задаёт ширину и доступен для чтения.
      const base = document.createElement('span');
      const original = node.firstChild;
      const final = document.createElement('span');
      const visual = document.createElement('span');
      base.style.cssText = 'position:relative;display:inline-block;line-height:inherit';
      final.style.opacity = '0';
      visual.setAttribute('aria-hidden', 'true');
      visual.style.cssText = 'position:absolute;left:0;top:0;white-space:nowrap;line-height:inherit;user-select:none';
      final.append(original);
      base.append(final, visual);
      node.append(base);
      const start = Math.max(next, performance.now());
      next = start + 155;
      pending.set(node,{original,visual,start,total,suffix});
    }
    if (pending.size && !frame) frame = requestAnimationFrame(tick);
  }, {threshold:0, rootMargin:'0px 0px -4% 0px'});
  document.querySelectorAll('[data-count-up]').forEach(node => {
    if (node.childNodes.length === 1 && node.firstChild.nodeType === 3 && /^[1-9]\d+\+/.test(node.textContent)) observer.observe(node);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) endAll(); });
  window.addEventListener('pagehide', endAll);
  reduced.addEventListener('change', () => {
    if (reduced.matches) { endAll(); observer.disconnect(); }
  });
})();
