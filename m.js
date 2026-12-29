// SPS, мобильная версия (14.12): работает только до 899 px. На компьютере скрипт сразу выходит.
(function () {
  var R = document.documentElement;
  if (!R.classList.contains('is-m')) return;
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  // iOS: отклик :active работает, только если на странице есть обработчик касания
  document.addEventListener('touchstart', function () {}, { passive: true });

  // ---------- страница под открытым меню и чатом стоит на месте ----------
  var lockY = 0, locked = false;
  function lock(on) {
    if (on === locked) return; locked = on;
    if (on) { lockY = scrollY; document.body.style.top = -lockY + 'px'; document.body.classList.add('m-lock'); }
    else { document.body.classList.remove('m-lock'); document.body.style.top = ''; scrollTo(0, lockY); }
  }
  var menu = $('#menu'), bot = $('.bot');
  function sync() { lock((menu && !menu.hidden) || (bot && bot.classList.contains('is-open'))); cta(); }
  if (menu) new MutationObserver(sync).observe(menu, { attributes: true, attributeFilter: ['hidden'] });
  if (bot) new MutationObserver(sync).observe(bot, { attributes: true, attributeFilter: ['class'] });

  // ---------- кнопка заявки внизу экрана: уходит, когда на экране форма или своя кнопка блока ----------
  var z = $('#zayavka'), bar = null, seen = [];
  function cta() {
    if (!bar) return;
    var on = scrollY > 240 && !locked && !seen.some(function (x) { return x; });
    bar.classList.toggle('is-on', on); bar.tabIndex = on ? 0 : -1;
  }
  if (z && 'IntersectionObserver' in window) {
    bar = document.createElement('a'); bar.className = 'm-cta'; bar.href = '#zayavka'; bar.textContent = 'Оставить заявку'; bar.tabIndex = -1;
    document.body.appendChild(bar);
    // 14.12 15:48 «мелькает»: прячется только у формы, у подвала, в городке и пока на экране кнопка заявки первого экрана; у групп с карточками прячется один раз на весь блок
    var own = [z, $('#footer'), $('.ms'), $('#raschet.sp-est'), $('#sezon .season-action'), $('.svc-deck'), $('.sb-people'), $('.research-choices'), $('.benefits'), $('#kejsy.fx-cases'), $('.sb-route'), $('.pg-roles'), $('#obyazannosti'), $('#kuda .wk-grid'), $('#napravleniya')].concat($$('[data-service-list], .ed-accordion, .ed-situations, .ed-clean-facts, .ed-clean-scope, .ed-clean-shifts, .ed-clean-services, .ed-clean-replies, .ed-tasks, .ed-projects')).concat($$('a[href="#zayavka"]').filter(function (a) { return a !== bar && !a.closest('.hdr') && !a.closest('.menu') && !a.closest('.bot') && !a.closest('.ms') && a.getBoundingClientRect().top + scrollY < innerHeight; })).filter(Boolean);
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { seen[own.indexOf(e.target)] = e.isIntersecting; }); cta(); }, { rootMargin: '0px 0px -40px 0px' });
    own.forEach(function (el) { io.observe(el); });
    addEventListener('scroll', cta, { passive: true });
  }

  // ---------- подвал: группы ссылок раскрываются по нажатию, контакты строками (14.12) ----------
  var fN = 0, ICO = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none"><path d="M4 8L10 14L16 8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"/></svg>';
  $$('#footer [data-n=footer__box]').forEach(function (box) {
    if ($('[data-n=footer__value]', box)) {
      box.classList.add('m-fc');
      $$('[data-n=footer__text]', box).forEach(function (t) { var v = t.nextElementSibling; if (!v || v.getAttribute('data-n') !== 'footer__value') return; var r = document.createElement('div'); r.className = 'm-fr'; box.insertBefore(r, t); r.appendChild(t); r.appendChild(v); });
      return;
    }
    var cur = null;
    [].slice.call(box.children).forEach(function (k) {
      if (k.getAttribute('data-n') === 'footer__title') {
        var g = document.createElement('div'), id = 'm-fg-' + (fN++);
        g.className = 'm-fg';
        g.innerHTML = '<button type="button" class="m-only m-fg__h" aria-expanded="false" aria-controls="' + id + '"><span></span>' + ICO + '</button><div class="m-fg__b" id="' + id + '"><div class="m-fg__in"></div></div>';
        var h = g.firstChild; h.firstChild.textContent = k.textContent.replace(/\s+/g, ' ').trim();
        box.insertBefore(g, k); cur = g.lastChild.firstChild; cur.appendChild(k);
        h.addEventListener('click', function () { var on = !g.classList.contains('is-open'); g.classList.toggle('is-open', on); h.setAttribute('aria-expanded', on ? 'true' : 'false'); });
      } else if (cur) cur.appendChild(k);
    });
  });

  // ---------- заголовок: длинное слово не рвём, а уменьшаем шрифт шагом 2 px (14.12 «текст криво», «персо-нал») ----------
  function fitWords() {
    $$('.pg-h1, .city h1, .fx [data-n=chapter__title], .fx [data-n=title]').forEach(function (h) {
      h.style.fontSize = ''; h.style.lineHeight = '';
      var w = h.clientWidth; if (!w) return;
      var words = h.textContent.split(/[\s\u00a0]+/).filter(Boolean), cv = document.createElement('canvas').getContext('2d');
      var cs = getComputedStyle(h), fs = parseFloat(cs.fontSize), lh = parseFloat(cs.lineHeight) / fs;
      function widest(size) { cv.font = cs.fontWeight + ' ' + size + 'px ' + cs.fontFamily; return Math.max.apply(null, words.map(function (x) { return cv.measureText(x).width + (parseFloat(cs.letterSpacing) || 0) * size / fs * x.length; })); }
      var size = fs; while (size > 24 && widest(size) > w) size -= 2;
      if (size !== fs) { h.style.fontSize = size + 'px'; h.style.lineHeight = Math.round(size * lh / 2) * 2 + 'px'; }
    });
  }
  fitWords(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitWords);
  var fitW = innerWidth; addEventListener('resize', function () { if (innerWidth !== fitW) { fitW = innerWidth; fitWords(); } });

  // ---------- поле сообщения растёт вместе с текстом ----------
  $$('.fx-form textarea').forEach(function (ta) {
    function grow() { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; }
    ta.addEventListener('input', grow);
    ta._grow = grow;   // расчёт и кейс подставляют текст в поле через _grow: на телефоне высоту считаем сами
  });

  // ---------- текст, который подставляет скрипт (кейсы, расчёты): длинную цепочку слов на неразрывных пробелах отпускаем ----------
  // то же правило, что в разметке: перенос после слова, которое не предлог, если дальше остаётся не меньше двух слов
  var SHORT = ' и в на под за по с к у о об от до для из без при не а но или что как то же ли бы во со ко над про ';
  function looseText(t) {
    return t.replace(/[^\s\u00a0]+(?:\u00a0[^\s\u00a0]+){2,}/g, function (ch) {
      var w = ch.split('\u00a0'), out = w[0];
      for (var k = 1; k < w.length; k++) {
        var prev = w[k - 1].replace(/[«»(),.:;]/g, '').toLowerCase();
        out += (SHORT.indexOf(' ' + prev + ' ') < 0 && w.length - k >= 2 ? ' ' : '\u00a0') + w[k];
      }
      return out;
    });
  }
  function loose(root) {
    var tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n, v;
    while ((n = tw.nextNode())) {
      if (n.nodeValue.indexOf('\u00a0') < 0) continue;
      v = looseText(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v;
      // всё равно не помещается в строку: лучше одно слово в последней строке, чем обрезанный текст
      var blk = n.parentElement; while (blk && getComputedStyle(blk).display.indexOf('inline') === 0) blk = blk.parentElement;
      if (blk && (blk.scrollWidth > blk.clientWidth + 1 || blk.getBoundingClientRect().right > R.clientWidth - 12) && n.nodeValue.indexOf('\u00a0') >= 0) {
        n.nodeValue = n.nodeValue.replace(/([^\s\u00a0]+)\u00a0/g, function (m, w1) { return SHORT.indexOf(' ' + w1.replace(/[«»(),.:;]/g, '').toLowerCase() + ' ') < 0 ? w1 + ' ' : m; });
      }
    }
  }
  // В узкой колонке этапа длинная пара слов не помещается. Снимаем только лишние склейки.
  function wrapLists() { $$('.sb-route__step, .pg-roles__col li').forEach(loose); }
  if (document.fonts) document.fonts.ready.then(wrapLists); else wrapLists();
  var listWidth = innerWidth;
  addEventListener('resize', function () {
    if (innerWidth !== listWidth) { listWidth = innerWidth; wrapLists(); }
  });
  $$('.fx-cases,.fx--kejsy,.fx--raschet,.bot').forEach(function (sec) {
    var busy = false;
    function run() { if (busy) return; busy = true; loose(sec); setTimeout(function () { busy = false; }, 0); }
    run();
    new MutationObserver(run).observe(sec, { childList: true, characterData: true, subtree: true });
  });

  // ---------- главная: здания городка в блоках направлений ----------
  // Блок на экране: здание раскрывается (кадры 0–9 с плавным переходом между соседними), затем внутри идёт работа:
  // 72 шага по времени, 30 в секунду, как на компьютере. Ушли далеко от блока: кадры отпускаем, память держит одно здание.
  (function () {
    var city = $('.city'), blds = $$('.m-bld[data-i]');
    if (!city || !blds.length || window.__MS) return;
    if (RM) { blds.forEach(function (b) { var im = $('img', b); im.src = im.dataset.end; }); return; }
    if (!('IntersectionObserver' in window)) return;
    var NO = 10, F1 = 21, NK = 72, STEP = 1000 / 30, OPEN = 1300;
    var HTTP = /^https?:$/.test(location.protocol) && typeof fetch === 'function', BMP = typeof createImageBitmap === 'function';
    function sm(a, b, t) { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); }
    var S = blds.map(function (b) {
      var i = +b.dataset.i, w = $('.w-in[data-i="' + i + '"]', city), c = $('canvas', b), ww = b.dataset.w.split(',').map(Number);
      return { i: i, el: b, c: c, g: c.getContext('2d', { alpha: false }), A: [+w.dataset.x, +w.dataset.y, 1920 * +w.dataset.k], B: w.dataset['in'].split(',').map(Number), R: w.dataset.c.split(',').map(Number),
        W0: ww.slice(0, 3), W1: ww.slice(3), fr: [], cr: [], gen: 0, near: false, vis: false, ph: 0, t0: 0, k: -1, drawn: '' };
    });
    function viewAt(s, fo) { var A = s.A, B = s.B, w = A[2] * Math.pow(B[2] / A[2], sm(0.15, 1, fo / (NO - 1))), r = (w - A[2]) / (B[2] - A[2]); return [A[0] + (B[0] - A[0]) * r, A[1] + (B[1] - A[1]) * r, w]; }
    function load(s, url, sc, done) {
      var g = s.gen, ok = function (o) { if (g !== s.gen) { if (o && o.close) o.close(); return; } done(o); };
      var byImg = function () { var im = new Image(); im.decoding = 'async'; im.onload = function () { if (im.decode) im.decode().then(function () { ok(im); }, function () { ok(im); }); else ok(im); }; im.onerror = function () { ok(null); }; im.src = url; };
      if (HTTP && BMP) fetch(url).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { return createImageBitmap(b); }).then(ok, byImg); else byImg();
    }
    function need(s) {
      if (s.near) return; s.near = true; s.gen++;
      var q = [], n;
      for (n = 0; n < NO; n++) q.push([0, n]);
      q.push([0, F1]);
      for (n = 0; n < NK; n++) q.push([1, n]);
      var busy = 0, g = s.gen;
      (function pump() {
        while (busy < 4 && q.length && g === s.gen) (function (j) {
          busy++;
          load(s, 'img/t3/' + (j[0] ? 'w' : 's') + s.i + '-' + (j[1] < 10 ? '0' : '') + j[1] + '.webp', 1, function (o) { (j[0] ? s.cr : s.fr)[j[1]] = o || false; busy--; pump(); kick(); });
        })(q.shift());
      })();
    }
    function drop(s) {
      if (!s.near) return; s.near = false; s.gen++;
      s.fr.concat(s.cr).forEach(function (o) { if (o && o.close) o.close(); });
      s.fr = []; s.cr = []; s.ph = 0; s.k = -1; s.drawn = ''; s.el.classList.remove('is-on');
    }
    // окно 4:3 внутри кадра 16:9 (доли кадра): в начале вокруг закрытого здания, в конце вокруг раскрытого
    function win(s, pos) { var t = pos / (NO - 1), a = s.W0, b = s.W1; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
    function put(s, o, fo, v, al, wn) {
      var W = s.c.width / wn[2], H = s.c.height / (wn[2] / 0.75), q = viewAt(s, fo), z = q[2] / v[2];
      s.g.globalAlpha = al; s.g.drawImage(o, (q[0] - v[0]) / v[2] * W - wn[0] * W, (q[1] - v[1]) / (v[2] * 9 / 16) * H - wn[1] * H, z * W, z * H);
    }
    function paintOpen(s, pos) {
      var lo = Math.min(NO - 2, Math.floor(pos)), t = pos - lo, a = s.fr[lo], b = s.fr[lo + 1];
      if (!a || !b) return false;
      var v = viewAt(s, pos), wn = win(s, pos);
      put(s, a, lo, v, 1, wn); if (t > 0.01) put(s, b, lo + 1, v, t, wn);
      s.g.globalAlpha = 1; return true;
    }
    function paintWork(s, k) {
      var base = s.fr[F1], c0 = s.cr[k];
      if (!base || !c0) return false;
      var wn = s.W1, W = s.c.width / wn[2], H = s.c.height / (wn[2] / 0.75), R = s.R, sx = W / 1600, sy = H / 900;
      if (s.drawn !== 'w') { s.g.globalAlpha = 1; s.g.drawImage(base, -wn[0] * W, -wn[1] * H, W, H); s.drawn = 'w'; }
      s.g.drawImage(c0, R[0] * sx - wn[0] * W, R[1] * sy - wn[1] * H, (R[2] - R[0]) * sx, (R[3] - R[1]) * sy);
      return true;
    }
    var raf = 0;
    function kick() { if (!raf) raf = requestAnimationFrame(tick); }
    function tick(now) {
      raf = 0; var go = false;
      S.forEach(function (s) {
        if (!s.near || !s.vis || s.ph === 3) return;
        if (s.ph === 0) {                                                        // ждём кадры раскрытия
          for (var n = 0; n < NO; n++) if (!s.fr[n]) { if (s.fr[n] === false) s.ph = 3; return; }
          if (!paintOpen(s, 0)) return;
          s.el.classList.add('is-on'); s.ph = 1; s.t0 = now + 350; go = true; return;
        }
        if (s.ph === 1) {                                                        // раскрытие по времени
          var p = Math.min(1, Math.max(0, (now - s.t0) / OPEN)), e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
          paintOpen(s, e * (NO - 1)); s.drawn = 'o';
          if (p >= 1) { s.ph = 2; s.t0 = now; s.k = -1; }
          go = true; return;
        }
        var k = Math.min(NK - 1, Math.floor((now - s.t0) / STEP));              // работа внутри: шаг держится целое число кадров
        if (k > s.k) {
          var nx = s.k + 1; if (k > nx + 1) { s.t0 += (k - nx) * STEP; k = nx; }   // кадр опоздал: не перескакиваем, продолжаем со следующего шага
          if (paintWork(s, k)) s.k = k; else s.t0 = now - (s.k + 1) * STEP;        // вырезка ещё не пришла: ждём на текущем шаге
        }
        if (s.k >= NK - 1) { s.ph = 3; return; }
        go = true;
      });
      if (go) kick();
    }
    var ioNear = new IntersectionObserver(function (es) { es.forEach(function (e) { var s = S[blds.indexOf(e.target)]; if (e.isIntersecting) need(s); else drop(s); }); kick(); }, { rootMargin: '120% 0px 120% 0px' });
    var ioVis = new IntersectionObserver(function (es) { es.forEach(function (e) { S[blds.indexOf(e.target)].vis = e.isIntersecting; }); kick(); }, { threshold: 0.6 });
    blds.forEach(function (b) { ioNear.observe(b); ioVis.observe(b); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) S.forEach(function (s) { if (s.ph === 2) s.t0 = performance.now() - (s.k + 1) * STEP; }), kick(); });
  })();
})();
