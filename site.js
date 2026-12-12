// SPS, прототип на «Городке»: камера по готовым картинкам, кейсы, калькуляторы, заявка. Без библиотек.
(function () {
  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  // короткие слова склеиваем со следующим, перед тире неразрывный пробел (как в сборке страниц)
  function nb(s) { return String(s).replace(/(^|[^\w\u0400-\u04FF-])([\u0400-\u04FFA-Za-z0-9]{1,3}) /g, '$1$2\u00a0').replace(/(^|[^\w\u0400-\u04FF-])([\u0400-\u04FFA-Za-z0-9]{1,3}) /g, '$1$2\u00a0').replace(/(^|[^\w\u0400-\u04FF@.-])([\u0400-\u04FFA-Za-z0-9]{1,3})-(?=[\u0400-\u04FFA-Za-z])/g, '$1$2-\u2060').replace(/ — /g, '\u00a0— '); }
  function nbAll(els) { els.forEach(function (x) { if (x) x.textContent = nb(x.textContent); }); }

  // шапка: линия снизу после начала прокрутки; при прокрутке вниз прячется, при прокрутке вверх возвращается.
  // Внутри городка шапка стоит на месте: от её высоты зависит закреплённая сцена.
  var hdr = $('.hdr'), cityApi = null, lastY = window.scrollY, turnY = lastY, dir = 0;
  function onScroll() {
    var y = window.scrollY, d = y > lastY ? 1 : y < lastY ? -1 : 0;
    if (d && d !== dir) { dir = d; turnY = lastY; }
    lastY = y;
    if (!hdr) return;
    hdr.classList.toggle('is-scrolled', y > 8);
    var lock = false; /* 10.12 11:15 «шапка должна пропадать при скроле вниз, а пропадает только в середине»: в городке шапка тоже прячется */
    if (lock || y < 120 || (dir < 0 && turnY - y > 24)) hdr.classList.remove('is-hidden');
    else if (dir > 0 && y - turnY > 24) hdr.classList.add('is-hidden');
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // переходы по странице без долгой прокрутки: экран гаснет, страница встаёт на место, экран проявляется.
  // «Назад» возвращает туда, откуда пришли; при «уменьшить движение» переход мгновенный, «Назад» тоже есть.
  var back = $('.back'), backY = null, landY = 0;
  function targetTop(t) { return t.getBoundingClientRect().top + window.scrollY - (hdr ? hdr.offsetHeight : 0); }
  function jump(top, noBack) {
    var from = window.scrollY;
    function go() {
      window.scrollTo({ top: Math.max(0, Math.round(top)), behavior: 'instant' });
      lastY = turnY = window.scrollY; if (hdr) hdr.classList.remove('is-hidden');
      if (!back) return;
      if (noBack) { back.classList.remove('is-on'); backY = null; } else { backY = from; landY = window.scrollY; back.classList.add('is-on'); }
    }
    if (RM) { go(); return; }
    var root = document.documentElement; root.classList.add('is-jump');
    setTimeout(function () { go(); requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.remove('is-jump'); }); }); }, 170);
  }
  if (back) {
    back.addEventListener('click', function () { if (backY !== null) jump(backY, true); });
    window.addEventListener('scroll', function () { if (backY !== null && Math.abs(window.scrollY - landY) > window.innerHeight * 1.5) { back.classList.remove('is-on'); backY = null; } }, { passive: true });
  }

  // ---------- сцена: мир 1920 × 1080, камера = transform ----------
  function Stage(el) {
    var v = (el.dataset.view || '0 0 1920 1080').split(' ').map(Number);
    this.el = el; this.world = $('.world', el); this.view = { x: v[0], y: v[1], w: v[2], h: v[3] };
    this.rect = this.view; this.ins = $$('.world .in', el);
    var self = this;
    window.addEventListener('resize', function () { self.apply(self.rect, false); });
    this.apply(this.view, false);
  }
  Stage.prototype.apply = function (r, animate) {
    this.rect = r;
    var W = this.el.clientWidth, s = W / r.w;
    this.el.classList.toggle('is-moving', !!animate && !RM);
    this.world.style.transform = 'translate(' + (-r.x * s) + 'px,' + (-r.y * s) + 'px) scale(' + s + ')';
    $$('[data-wx]', this.el).forEach(function (n) {
      n.style.left = ((+n.dataset.wx - r.x) * s) + 'px';
      n.style.top = ((+n.dataset.wy - r.y) * s) + 'px';
    });
  };

  // ---------- главная: один городок, камера едет по скроллу без склеек ----------
  // город → офис изнутри (кейс) → назад над городом → цех изнутри (кейс) → отъезд к пустому месту.
  // Длины отрезков в высотах экрана; вид камеры = прямоугольник мира, переход между видами = чистый наезд вокруг неподвижной точки.
  var city = $('.city');
  if (city) cityApi = (function () {
    var pin = $('.city__pin', city), world = $('.world', city), town = $('.w-town', city);
    var ins = $$('.w-in', city), cases = $$('.city__case[data-i]', city), fin = $('.city__fin', city);
    var hero = $('.city__hero', city), more = $('.more', city), moreFin = $('.more--fin', city), tags = $$('.tagpos', city);
    var line = $('.w-fin .ln', city), place = $('.w-fin .pl', city);
    var pres = $$('.w-pre', city), marks = $$('.markpos', city), barA = $$('.city__bar a', city), barFill = $('.city__bar-tr b', city);
    var hits = $$('.w-veil .hit', city), hole = $('.w-veil .hole', city), veil = $('.w-veil .veil', city), finOn = false, heroOn = false;
    // по остановке на каждое здание: наезд → пауза → отъезд над городом → следующий наезд; в конце отъезд к пустому месту
    var N = ins.length, SEG = [{ k: 'hold', v: 'hero', len: 0.35 }, { k: 'in', a: 'hero', b: 's0', i: 0, len: 1.3 }, { k: 'hold', v: 's0', i: 0, len: 0.9 }];
    for (var n = 1; n < N; n++) SEG.push({ k: 'out', a: 's' + (n - 1), b: 'ov', i: n - 1, len: 0.7 }, { k: 'in', a: 'ov', b: 's' + n, i: n, len: 0.8 }, { k: 'hold', v: 's' + n, i: n, len: 0.9 });
    SEG.push({ k: 'fin', a: 's' + (N - 1), b: 'fin', i: N - 1, len: 1.3 }, { k: 'hold', v: 'fin', len: 1.0 });
    var TOTAL = SEG.reduce(function (s, x) { return s + x.len; }, 0);
    // опорные точки шкалы: начало, середина паузы каждой остановки, середина финала; конец паузы остановки = здание получает отметку
    var AN = [0], HE = [];
    (function () { var acc = 0; SEG.forEach(function (g) { if (g.k === 'hold' && g.v !== 'hero') { AN.push(acc + g.len / 2); if (g.i !== undefined) HE[g.i] = acc + g.len; } acc += g.len; }); })();
    var W = 0, H = 0, V = {}, y0 = 0, raf = 0, heroLim = 1;
    function sm(a, b, t) { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); }
    function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    function fit(cx, cy, w, h) { var vw = Math.max(w, h * W / H); return { x: cx - vw / 2, y: cy - vw * H / W / 2, w: vw }; }
    // подписи шкалы стоят с ровным шагом, заливка доходит до правого края активной подписи
    var barIn = $('.city__bar-in', city), ends = [];
    /* 12.12 линия глав */ // линия под текущей главой рисуется в CSS; здесь только сторона, с которой она уходит и приходит
    function barEnds() {
      if (!barIn) return; if (barIn.dataset.ends) { ends = barIn.dataset.ends.split(",").map(Number); return; } var r0 = barIn.getBoundingClientRect(), w = r0.width || 1; ends = [];
      for (var n = 0; n < barA.length; n++) ends.push((barA[n].getBoundingClientRect().right - r0.left) / w);
      ends[ends.length - 1] = 1;
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { barEnds(); });
    function layout() {
      W = pin.clientWidth; H = pin.clientHeight;
      var bo = $('.bot__open'); if (bo) city.style.setProperty('--bot', (bo.offsetWidth + 24 + 32) + 'px');
      barEnds();
      city.style.height = (H * (1 + TOTAL)) + 'px';
      y0 = city.offsetTop - (parseFloat(getComputedStyle(pin).top) || 0);
      // первый экран: город во всю ширину под текстом, как кадр 1
      var s = W / 1920, hb = hero.offsetTop + hero.offsetHeight;
      heroLim = hb + 24;
      V.hero = { x: 0, y: -(hb + 60 - 232 * s) / s, w: 1920 };
      // остановки: картинка «изнутри» справа, её пустое поле слева занимает текст кейса
      ins.forEach(function (im, i) {
        var d = im.dataset, R = { x: +d.x, y: +d.y, w: 1920 * +d.k }, free = +d.free;
        var col = cases[i], xt = col.offsetLeft + col.offsetWidth + 40;
        var pw = Math.min((W - xt) / (1 - free - 0.02), 1.04 * H * 16 / 9);
        var px = W + 0.02 * pw - pw, py = (H - pw * 9 / 16) / 2, sc = pw / R.w;
        V['s' + i] = { x: R.x - px / sc, y: R.y - py / sc, w: W / sc };
      });
      V.ov = fit(960, 540, 1920 * 1.04, 1080 * 1.04);
      // финал: город и пустое место справа от колонки текста, как у кейсов
      var B = { x0: -140, y0: -20, x1: 1940, y1: 1150 }, fx = fin.offsetLeft + fin.offsetWidth + 40;
      var ft = 24, fb = moreFin ? moreFin.offsetTop - 16 : H - 24, fcy = (ft + fb) / 2;
      var fs = Math.min((W - fx - 24) / (B.x1 - B.x0), (fb - ft) / (B.y1 - B.y0));
      V.fin = { x: B.x0 - fx / fs, y: (B.y0 + B.y1) / 2 - (fcy - 0.075 * H) / fs, w: W / fs };
      fin.style.top = fcy.toFixed(1) + 'px';
      update();
    }
    function lerpView(A, B, t) {
      if (Math.abs(B.w - A.w) < 1e-3) return { x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t, w: A.w };
      var px = (A.x * B.w - B.x * A.w) / (B.w - A.w), py = (A.y * B.w - B.y * A.w) / (B.w - A.w);
      var w = A.w * Math.pow(B.w / A.w, t), r = w / A.w;
      return { x: px + (A.x - px) * r, y: py + (A.y - py) * r, w: w };
    }
    function toScreen(v, x, y) { var s = W / v.w; return [(x - v.x) * s, (y - v.y) * s]; }
    function state(u) {
      var st = { town: 1, ins: ins.map(function () { return 0; }), cases: ins.map(function () { return 0; }), after: ins.map(function () { return 0; }), fin: 0, line: 0, tags: 0 }, acc = 0, seg = SEG[SEG.length - 1], t = 1;
      for (var j = 0; j < SEG.length; j++) { if (u < acc + SEG[j].len) { seg = SEG[j]; t = (u - acc) / SEG[j].len; break; } acc += SEG[j].len; }
      var te = RM ? (t < 0.5 ? 0 : 1) : ease(t);
      if (seg.k === 'hold') {
        st.view = V[seg.v];
        if (seg.v === 'hero') st.tags = 1;
        if (seg.i !== undefined) { st.ins[seg.i] = 1; st.cases[seg.i] = 1; st.town = 0; st.after[seg.i] = sm(0.08, 0.6, t); }
        if (seg.v === 'fin') { st.line = 1; st.fin = 1; }
      } else {
        st.view = lerpView(V[seg.a], V[seg.b], te);
        if (seg.k === 'in') {
          if (seg.a === 'hero') st.tags = 1 - sm(0, 0.3, t);
          st.ins[seg.i] = sm(0.58, 0.86, t); st.town = 1 - sm(0.82, 1, t); st.cases[seg.i] = sm(0.85, 1, t);
        } else {
          st.cases[seg.i] = 1 - sm(0, 0.2, t); st.ins[seg.i] = 1 - sm(0.05, 0.45, t); st.town = sm(0, 0.25, t); st.after[seg.i] = 1;
          if (seg.k === 'fin') { st.line = sm(0.5, 0.95, t); st.fin = sm(0.85, 1, t); }
        }
      }
      st.marks = HE.map(function (e) { return sm(e + 0.12, e + 0.5, u); });
      st.u = u;
      return st;
    }
    function update() {
      raf = 0;
      var y = window.scrollY - y0, u = Math.max(0, y) / H, st = state(u), v = st.view, s = W / v.w;
      world.style.transform = 'translate(' + (-v.x * s).toFixed(2) + 'px,' + (-v.y * s).toFixed(2) + 'px) scale(' + s.toFixed(5) + ')';
      town.style.opacity = st.town; town.style.visibility = st.town < 0.01 ? 'hidden' : 'visible';
      ins.forEach(function (im, i) { var o = st.ins[i] * st.after[i]; im.style.opacity = o; im.style.visibility = o < 0.01 ? 'hidden' : 'visible'; });
      pres.forEach(function (im, i) { im.style.opacity = st.ins[i]; im.style.visibility = st.ins[i] < 0.01 || st.after[i] > 0.99 ? 'hidden' : 'visible'; });
      marks.forEach(function (m, i) {
        var p = toScreen(v, +m.dataset.wx, +m.dataset.wy), o = st.marks[i] * st.town;
        m.style.transform = 'translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px)';
        m.style.opacity = o; m.style.visibility = o < 0.02 ? 'hidden' : 'visible'; m.style.setProperty('--s', (0.4 + 0.6 * o).toFixed(3));
      });
      // шкала: линия дорастает до этапа, активный этап тёмный
      var k = 0; while (k < AN.length - 1 && st.u >= AN[k + 1]) k++;
      var e0 = ends.length ? ends : null;
      var f = k >= AN.length - 1 ? 1 : e0 ? e0[k] + (e0[k + 1] - e0[k]) * (st.u - AN[k]) / (AN[k + 1] - AN[k]) : (k + 1 + (st.u - AN[k]) / (AN[k + 1] - AN[k])) / AN.length;
      barFill.style.width = (Math.min(1, Math.max(e0 ? e0[0] : 1 / AN.length, f)) * 100).toFixed(2) + '%';
      var act = k < AN.length - 1 && st.u > (AN[k] + AN[k + 1]) / 2 ? k + 1 : k;
      barA.forEach(function (a, n) { a.classList.toggle('is-on', n === act); if (n === act) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
      barA.forEach(function (a, n) { if (n !== act) a.classList.toggle('is-past', n < act); });
      var ho = st.tags > 0.5; if (ho !== heroOn) { heroOn = ho; city.classList.toggle('is-hero', ho); if (!ho) { hl(-1); barA.forEach(function (a) { a.classList.remove('is-hover'); }); } }
      var fo = st.fin > 0.5; if (fo !== finOn) { finOn = fo; city.classList.toggle('is-fin', fo); if (!fo) hl(-1); marks.forEach(function (m) { m.querySelector('.mark__lab').tabIndex = fo ? 0 : -1; }); }
      marks.forEach(function (m) { m.querySelector('.mark__lab').style.opacity = st.fin; });
      cases.forEach(function (c, i) {
        var o = st.cases[i];
        c.style.opacity = o; c.style.transform = 'translateY(calc(-50% + ' + ((1 - o) * 16).toFixed(1) + 'px))';
        c.classList.toggle('is-live', o > 0.5);
      });
      // первый экран уезжает вверх вместе со скроллом, как обычная страница
      var sh = Math.min(Math.max(0, y), heroLim);
      hero.style.transform = 'translateY(' + (-sh) + 'px)';
      hero.style.opacity = 1 - sm(0.5, 1, sh / heroLim);
      hero.style.visibility = sh >= heroLim ? 'hidden' : '';
      if (more) more.style.opacity = 1 - sm(0, 80, y);
      tags.forEach(function (tg) {
        var p = toScreen(v, +tg.dataset.wx, +tg.dataset.wy);
        tg.style.transform = 'translate(' + p[0].toFixed(1) + 'px,' + p[1].toFixed(1) + 'px)';
        tg.style.opacity = st.tags; tg.style.visibility = st.tags < 0.02 ? 'hidden' : '';
      });
      line.style.strokeDashoffset = 1 - st.line;
      place.style.opacity = sm(0.6, 1, st.line);
      fin.style.transform = 'translateY(calc(-50% + ' + ((1 - st.fin) * 16).toFixed(1) + 'px))';
      fin.style.opacity = st.fin; fin.classList.toggle('is-live', st.fin > 0.5);
      if (moreFin) { moreFin.style.opacity = sm(0.5, 1, st.fin); moreFin.classList.toggle('is-live', st.fin > 0.5); }
    }
    function req() { if (!raf) raf = requestAnimationFrame(update); }
    // финал: наведение на здание: остальной город гаснет, у здания подпись с цифрой, нажатие ведёт в раздел
    function hl(i) {
      if (i < 0) { veil.classList.remove('is-on'); marks.forEach(function (m) { m.classList.remove('is-on'); }); return; }
      hole.setAttribute('points', hits[i].getAttribute('points')); veil.classList.add('is-on');
      marks.forEach(function (m, n) { m.classList.toggle('is-on', n === i); });
    }
    // 08.12 v7: ярлыков на домах нет. На первом экране здание при наведении подсвечивается вместе со своим этапом на шкале,
    // нажатие ведёт к остановке камеры в этом здании; этап на шкале при наведении подсвечивает здание.
    function barHover(i, on) { if (barA[i + 1]) barA[i + 1].classList.toggle('is-hover', on); }
    hits.forEach(function (h, i) {
      h.addEventListener('mouseenter', function () { hl(i); if (heroOn) barHover(i, true); });
      h.addEventListener('mouseleave', function () { hl(-1); barHover(i, false); });
      h.parentNode.addEventListener('click', function (ev) { if (!heroOn) return; ev.preventDefault(); hl(-1); barHover(i, false); jump(stopY(i), true); });
    });
    marks.forEach(function (m, i) {
      var a = m.querySelector('.mark__lab');
      a.addEventListener('mouseenter', function () { hl(i); }); a.addEventListener('mouseleave', function () { hl(-1); });
      a.addEventListener('focus', function () { hl(i); }); a.addEventListener('blur', function () { hl(-1); });
    });
    barA.forEach(function (a, n) {
      a.addEventListener('mouseenter', function () { if (heroOn && n > 0 && n <= hits.length) hl(n - 1); });
      a.addEventListener('mouseleave', function () { if (heroOn) hl(-1); });
      a.addEventListener('click', function (ev) { ev.preventDefault(); jump(y0 + AN[n] * H + (n ? 0 : 1), true); });
    });
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', layout);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    layout();
    // остановка i: середина её паузы; конец сцены: где закреплённый блок отпускает страницу
    function stopY(i) {
      var acc = 0;
      for (var j = 0; j < SEG.length; j++) { if (SEG[j].k === 'hold' && SEG[j].i === i) return y0 + (acc + SEG[j].len * 0.5) * H; acc += SEG[j].len; }
      return y0;
    }
    return { stopY: stopY, end: function () { return y0 + TOTAL * H; } };
  })();
  // подпись здания и «Листайте» ведут к остановке камеры (внутри истории, без «Назад»)
  $$('[data-stop]').forEach(function (a) {
    a.addEventListener('click', function (ev) {
      if (!cityApi) return; ev.preventDefault();
      jump(cityApi.stopY(+a.dataset.stop), true);
    });
  });
  // любая ссылка на место этой же страницы: переход без долгой прокрутки и «Назад»
  document.addEventListener('click', function (ev) {
    if (ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
    var a = ev.target.closest && ev.target.closest('a[href^="#"]'); if (!a) return;
    var id = a.getAttribute('href').slice(1), t = id && document.getElementById(id); if (!t) return;
    // метка внутри скрытого слоя не имеет места на странице: ведём к её разделу
    if (!t.getClientRects().length) t = t.closest('section,footer') || t;
    ev.preventDefault(); jump(t === city ? 0 : targetTop(t)); history.replaceState(null, '', '#' + id);
  });

  // ---------- заявка: линия доходит до свободного места ----------
  $$('.reqs .stage').forEach(function (el) {
    var s = new Stage(el);
    new IntersectionObserver(function (es, ob) {
      es.forEach(function (e) { if (e.isIntersecting) { el.classList.add('is-drawn'); ob.disconnect(); } });
    }, { threshold: 0.45 }).observe(el);
  });
  $$('.chip').forEach(function (c) {
    c.addEventListener('click', function () { c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') !== 'true'); });
  });
  $$('form.form').forEach(function (f) {
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!f.reportValidity()) return;
      f.closest('.reqs').classList.add('is-sent');
    });
  });

  // ---------- шапка v7 ----------
  var svc = $('.nav__svc');
  if (svc) {
    var sb = $('.nav__btn', svc), tmr = 0;
    var setOpen = function (o) { svc.classList.toggle('is-open', o); sb.setAttribute('aria-expanded', o); };
    sb.addEventListener('click', function (ev) { /* 11.12 стресс-тест */ if (ev.detail && matchMedia('(hover: hover)').matches) { clearTimeout(tmr); setOpen(true); return; } setOpen(!svc.classList.contains('is-open')); });
    svc.addEventListener('mouseenter', function () { clearTimeout(tmr); setOpen(true); });
    svc.addEventListener('mouseleave', function () { tmr = setTimeout(function () { setOpen(false); }, 160); });
    document.addEventListener('click', function (ev) { if (!svc.contains(ev.target)) setOpen(false); });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') setOpen(false); });
  }
  if (/[?&]hdr=menu/.test(location.search)) document.body.classList.add('hdr-b');
  if (/[?&]blur=0/.test(location.search)) document.body.classList.add('no-blur');
  var menu = $('#menu'), mb = $('.hdr__menu');
  if (menu && mb) {
    var setMenu = function (o) { menu.hidden = !o; mb.setAttribute('aria-expanded', o); document.documentElement.style.overflow = o ? 'hidden' : ''; };
    mb.addEventListener('click', function () { setMenu(true); });
    $('.menu__x', menu).addEventListener('click', function () { setMenu(false); });
    $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') setMenu(false); });
  }
  $$('.n7').forEach(function (n) {
    var rows = $$('.n7__row', n), imgs = $$('.n7__scene img', n), caps = $$('.cap7 span', n);
    rows.forEach(function (r, i) {
      $('.n7__head', r).addEventListener('click', function () {
        rows.forEach(function (o, j) { o.classList.toggle('is-open', j === i); $('.n7__head', o).setAttribute('aria-expanded', j === i); });
        imgs.forEach(function (im, j) { im.classList.toggle('is-on', j === i); }); caps.forEach(function (c, j) { c.classList.toggle('is-on', j === i); });
      });
    });
  });

  // ---------- кейсы ----------
  var data = $('#cases-data');
  $$('.cases').forEach(function (sec) {
    var all = JSON.parse(data.textContent), only = sec.dataset.only;
    var skip = (sec.dataset.skip || '').split(',').filter(Boolean).map(Number);
    all.forEach(function (c, k) { c.k = k; });
    var list = all.filter(function (c) { return (!only || c.tag === only) && skip.indexOf(c.k) < 0; });
    var i = 0, box = $('.case', sec), cnt = $('.cases__cnt', sec), v7 = sec.classList.contains('cases--v7');
    // первое предложение основным цветом, остальное приглушённым (как в кадрах Фигмы v7)
    function two(el, t) { var m = /^(.+?[.!?])\s+(.+)$/.exec(t || ''); if (!m) { el.textContent = t || ''; return; } el.textContent = m[1] + ' '; var sp = document.createElement('span'); sp.className = 'soft'; sp.textContent = m[2]; el.appendChild(sp); }
    var go = $('.k7__go', sec), CHIP = { podbor: 'Подбор персонала', prom: 'Подбор персонала', hr: 'HR-консалтинг' };
    if (go) go.addEventListener('click', function (ev) { ev.preventDefault(); var c = list[i]; toRequest('Кейс «' + c.q + '»: хочу обсудить похожую задачу.', CHIP[c.tag] || ''); });
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function show() {
      var c = list[i];
      var cd = $('.case__dir', box); cd.textContent = c.dir;
      if (c.ind) { var ci = document.createElement('span'); ci.className = 'case__ind'; ci.textContent = c.ind; cd.appendChild(ci); }
      $('.case__q', box).textContent = c.q;
      $('.case__num', box).textContent = c.num;
      $('.case__unit', box).textContent = c.unit;
      $('.c-task', box).textContent = c.task; $('.c-did', box).textContent = c.did; $('.c-res', box).textContent = c.res;
      cnt.textContent = pad(i + 1) + ' / ' + pad(list.length);
      if (v7) { two($('.c-task', box), c.task); two($('.c-did', box), c.did); cnt.innerHTML = '<b>' + pad(i + 1) + '</b> / ' + pad(list.length); }
      box.classList.remove('is-in'); void box.offsetWidth; box.classList.add('is-in');
    }
    $('.prev', sec).addEventListener('click', function () { i = (i + list.length - 1) % list.length; show(); });
    $('.next', sec).addEventListener('click', function () { i = (i + 1) % list.length; show(); });
    show();
    if (!only) sec.showCase = function (k) { var p = list.findIndex(function (c) { return c.k === k; }); if (p >= 0) { i = p; show(); } };
  });
  // подпись здания в городке открывает свой кейс
  $$('[data-case]').forEach(function (a) {
    a.addEventListener('click', function (ev) {
      var sec = $('.cases:not([data-only])'); if (!sec || !sec.showCase) return;
      ev.preventDefault(); sec.showCase(+a.dataset.case);
      // из городка к кейсам: сразу, не прокручивая всю сцену
      jump(targetTop(sec));
    });
  });

  // ---------- линия шагов рисуется, когда блок на экране ----------
  $$('.steps').forEach(function (el) {
    new IntersectionObserver(function (es, ob) { es.forEach(function (e) { if (e.isIntersecting) { el.classList.add('is-in'); ob.disconnect(); } }); }, { threshold: 0.6 }).observe(el);
  });

  // ---------- калькуляторы ----------
  function single(group, cb) {
    $$('.chip', group).forEach(function (c) {
      c.addEventListener('click', function () {
        $$('.chip', group).forEach(function (o) { o.setAttribute('aria-pressed', o === c); });
        cb();
      });
    });
  }
  function lc(t) { t = String(t || ''); return t.length > 1 && t.charAt(1) === t.charAt(1).toLowerCase() ? t.charAt(0).toLowerCase() + t.slice(1) : t; }
  function val(group) { var c = $('.chip[aria-pressed=true]', group); return c ? c.textContent.replace(/\u00a0/g, ' ').replace(/\u2060/g, '') : ''; }
  function toRequest(text, chip) {
    var m = $('#f-msg'); if (m) m.value = text;
    $$('#zayavka .chip, #zayavka .fx-chip').forEach(function (c) { if (c.textContent.replace(/[\u00a0\u2060]/g, function (x) { return x === '\u2060' ? '' : ' '; }) === chip) { c.setAttribute('aria-pressed', 'true'); c.classList.add('is-on'); } });
    if (m && m._grow) m._grow();
    jump(targetTop($('#zayavka')));
  }
  function plural(n, a, b, c) { var m10 = n % 10, m100 = n % 100; if (m10 === 1 && m100 !== 11) return a; if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return b; return c; }

  // кнопка предложения сезона: переносит в заявку с темой
  $$('[data-req]').forEach(function (b) { b.addEventListener('click', function (ev) { ev.preventDefault(); toRequest(b.dataset.req + ': хочу узнать условия.', ''); }); });

  // срок подбора (слово Славы 03.12): специалист ≈14 дней, руководитель и ИТР ≈25, линейный 4–5; несколько человек складываем, за каждого следующего минус 5 дней.
  // Линейный персонал ищем параллельно: на 1–5 человек тот же срок (наше допущение, ждёт подтверждения Славы). Более 5 и вахта: срок на переговорах.
  var cp = $('#calc-podbor');
  if (cp) {
    var who = $('[data-g=who]', cp), cnt = $('[data-g=cnt]', cp), where = $('[data-g=where]', cp), sal = $('.salary', cp);
    var BASE = { 'Специалист': [14, 14], 'Руководитель': [25, 25], 'Инженер или ИТР': [25, 25], 'Линейный персонал': [4, 5] };
    var K = [0.8, 1.2]; // доля месячной зарплаты за одного человека (v5; Слава 09.12: вилка адекватная, вернуть)
    function days(b, n) { return b + Math.max(0, b - 5) * (n - 1); }
    function r5k(x) { return Math.round(x / 5000) * 5000; }
    function upd() {
      var w = val(who), c = val(cnt), n = parseInt(c, 10), big = $('.big', cp), note = $('.note', cp), wh = val(where);
      if (c === 'Более 5') { big.textContent = 'Срок обсудим на переговорах'; big.classList.add('is-text'); note.textContent = 'Для команды больше 5 человек срок зависит от договорённостей: сколько людей ищем параллельно и с какого дня нужны.'; }
      else if (wh === 'Вахта') { big.textContent = 'Зависит от региона'; big.classList.add('is-text'); note.textContent = 'Срок для вахты назовём, когда узнаем регион и график.'; }
      else {
        var b = BASE[w], d0 = days(b[0], n), d1 = days(b[1], n);
        big.textContent = '≈ ' + (d0 === d1 ? d0 : d0 + '–' + d1) + ' ' + plural(d1, 'день', 'дня', 'дней'); big.classList.remove('is-text');
        note.textContent = n === 1 ? 'Средний срок поиска одного человека. Воронеж и другие регионы одинаково.'
          : (w === 'Линейный персонал' ? 'Линейный персонал ищем параллельно, поэтому срок почти не растёт.' : 'Ищем параллельно: за каждого следующего человека срок меньше примерно на 5 дней.');
      }
      var z = sal ? parseInt((sal.value || '').replace(/\D/g, ''), 10) : 0, cost = $('.cost', cp), cn = $('.cost-note', cp);
      if (cost) {
        if (c === 'Более 5') { cost.textContent = 'Назовём в предложении'; cn.textContent = 'Для команды считаем отдельно.'; }
        else if (!z) { cost.textContent = '—'; cn.textContent = 'Укажите зарплату: покажем вилку стоимости.'; }
        else { cost.textContent = r5k(z * K[0] * n).toLocaleString('ru-RU') + '–' + r5k(z * K[1] * n).toLocaleString('ru-RU') + ' ₽'; cn.textContent = 'Вилка за весь проект. Точную цену назовём в предложении.'; }
      }
      nbAll([big, note, cn]);
      $('.sum', cp).textContent = w + ', ' + c + ' ' + plural(n || 6, 'человек', 'человека', 'человек') + ', ' + (wh === 'Воронеж' ? wh : lc(wh)) + (z ? ', зарплата ' + z.toLocaleString('ru-RU') + ' ₽' : '');
    }
    single(who, upd); single(cnt, upd); single(where, upd); if (sal) sal.addEventListener('input', function () { var z = sal.value.replace(/\D/g, ''); sal.value = z ? (+z).toLocaleString('ru-RU') : ''; upd(); }); upd();
    $('.to-req', cp).addEventListener('click', function () { toRequest('Подбор: ' + $('.sum', cp).textContent + '. Срок: ' + $('.big', cp).textContent + ($('.cost', cp) ? '. Стоимость: ' + $('.cost', cp).textContent : '') + '.', 'Подбор персонала'); });
  }

  var cs = $('#calc-smena');
  if (cs) {
    var obj = $('[data-g=obj]', cs), sh = $('[data-g=sh]', cs), hr = $('[data-g=hr]', cs), term = $('[data-g=term]', cs), pp = $('input[type=range]', cs), o2 = $('output', cs);
    function upd2() {
      o2.textContent = pp.value;
      var p = +pp.value, s = parseInt(val(sh), 10), h = parseInt(val(hr), 10);
      $('.big', cs).textContent = p * s;
      $('.big-u', cs).textContent = plural(p * s, 'человек', 'человека', 'человек') + ' на объекте в сутки';
      $('.hours', cs).textContent = (p * s * h * 30).toLocaleString('ru-RU') + ' часов работы в месяц';
      var box = $('.shifts', cs); box.innerHTML = '';
      for (var k = 0; k < s; k++) {
        var row = document.createElement('div'); row.className = 'shift';
        row.innerHTML = '<em>' + (k + 1) + ' смена</em>' + new Array(p + 1).join('<i></i>');
        $$('i', row).forEach(function (d, j) { d.style.animationDelay = (j * 6) + 'ms'; });
        box.appendChild(row);
      }
      nbAll([$('.big-u', cs), $('.hours', cs)]);
      $('.sum', cs).textContent = val(obj) + ', ' + p + ' на смену, ' + s + ' ' + plural(s, 'смена', 'смены', 'смен') + ' по ' + h + ' ч, ' + lc(val(term));
    }
    [obj, sh, hr, term].forEach(function (g) { single(g, upd2); }); pp.addEventListener('input', upd2); upd2();
    $('.to-req', cs).addEventListener('click', function () { toRequest('Временный персонал: ' + $('.sum', cs).textContent + '.', 'Временный персонал'); });
  }

  // ---------- помощник: частые вопросы, ответы по фактам сайта; чего нет в ответах, передаём менеджеру через заявку ----------
  var bot = $('#bot');
  if (bot) {
    var win = $('.bot__win', bot), log = $('.bot__log', bot), open = $('.bot__open', bot), form = $('.bot__in', bot), inp = $('input', form);
    var ZV = document.getElementById('zayavka') ? '#zayavka' : 'index.html#zayavka'; /* 11.12: на анкете заявки нет */
    var QA = [
      { q: 'Сколько стоит подбор?', k: /стои|цен|сколько.*(руб|₽)|прайс|оплат/i, a: 'Стоимость зависит от должности, зарплаты и числа людей. Точную цену назовём в предложении: оставьте заявку, менеджер перезвонит за 30 минут в рабочее время.', go: ['К заявке', ZV] },
      { q: 'Как быстро найдёте сотрудника?', k: /срок|быстр|сколько.*(дн|врем)|когда/i, a: 'В среднем специалиста ищем около 14 дней, руководителя и инженера около 25, линейный персонал 4–5 дней. Срок зависит от зарплаты, региона и условий.', go: ['Рассчитать срок', 'podbor.html#raschet'] },
      { q: 'Какие гарантии?', k: /гарант|замен|не подойд|не подош/i, a: 'Гарантийная замена сотрудника до 180 дней. Оплата частями, с финансовой гарантией за невыполненные показатели. Кандидат проходит у вас стажировку 2–3 дня.', go: ['Условия подбора', 'podbor.html'] },
      { q: 'Работаете с НДС?', k: /ндс|безнал|договор/i, a: 'Да. Работаем с НДС или без НДС, как удобно заказчику.' },
      { q: 'Нужны люди на смену', k: /смен|времен|аутстаф|аутсор|склад|производ/i, a: 'Выводим персонал на смены на производство, склад, в торговлю и гостиницы. Замена за 5 часов, пустую смену вы не оплачиваете.', go: ['Временный персонал', 'personal.html'] },
      { q: 'Нужна уборка объекта', k: /убор|клин|чист/i, a: 'Убираем торговые, офисные и производственные объекты по чек-листу и переделываем по замечанию. Сейчас обслуживаем больше 20 объектов.', go: ['Клининг', 'kliring.html'] },
      { q: 'Я ищу работу', k: /работ[уы]|ваканс|резюме|устро/i, a: 'Открытые вакансии SPS и наших клиентов собраны в разделе «Вакансии».', go: ['Смотреть вакансии', 'index.html#vakansii'] }
    ];
    function say(who, text, go) {
      var m = document.createElement('div'); m.className = 'bot__msg bot__msg--' + who; m.textContent = nb(text);
      if (go) { var a = document.createElement('a'); a.className = 'link'; a.href = go[1]; a.textContent = go[0]; m.appendChild(document.createElement('br')); m.appendChild(a); }
      log.appendChild(m); log.scrollTop = log.scrollHeight;
    }
    function quick() {
      var old = $('.bot__quick', log); if (old) old.remove();
      var box = document.createElement('div'); box.className = 'bot__quick';
      QA.forEach(function (x) { var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = x.q; b.onclick = function () { ask(x.q, x); }; box.appendChild(b); });
      var h = document.createElement('button'); h.type = 'button'; h.className = 'chip'; h.textContent = 'Связаться с менеджером'; h.onclick = function () { human(''); }; box.appendChild(h);
      log.appendChild(box); log.scrollTop = log.scrollHeight;
    }
    function human(text) {
      say('me', text || 'Связаться с менеджером');
      say('bot', 'Оставьте телефон в заявке: менеджер перезвонит за 30 минут в рабочее время. Ваш вопрос я перенёс в заявку.', ['К заявке', ZV]);
      var m = $('#f-msg'); if (m && text) m.value = text;
      quick();
    }
    function ask(text, x) {
      x = x || QA.filter(function (y) { return y.k.test(text); })[0];
      if (!x) return human(text);
      say('me', text); say('bot', x.a, x.go); quick();
    }
    function toggle(on) {
      win.hidden = !on; open.setAttribute('aria-expanded', on); bot.classList.toggle('is-open', on);
      if (on && !log.children.length) { say('bot', 'Здравствуйте! Подскажу по срокам, гарантиям и условиям SPS. Выберите вопрос или напишите свой.'); quick(); }
      if (on) inp.focus();
    }
    open.addEventListener('click', function () { toggle(win.hidden); });
    // на главной первый экран держит одно действие: помощник появляется, когда человек начал листать
    // 17:15: кнопка видна сразу кругом 56 справа внизу, подпись по наведению
    $('.bot__x', bot).addEventListener('click', function () { toggle(false); open.focus(); });
    form.addEventListener('submit', function (ev) { ev.preventDefault(); var t = inp.value.trim(); if (!t) return; inp.value = ''; ask(t); });
    log.addEventListener('click', function (ev) { if (ev.target.closest('a[href="#zayavka"]')) toggle(false); });
  }
  // ---------- движение 08.12 18:00 (документ «SPS: дизайн-система и движение»): блоки появляются один раз, когда видны.
  // Скрытое состояние включает класс rv-on, поэтому без скрипта и при «уменьшить движение» всё стоит на месте.
  (function () {
    if (RM || !('IntersectionObserver' in window)) return;
    var watch = [];
    function items(row) {
      // ячейки строки по порядку чтения: подпись слева, потом текст, список и кнопки справа
      var out = [];
      Array.prototype.forEach.call(row.children, function (c) {
        if (c.classList.contains('row7__l') || c.classList.contains('row7__r') || c.classList.contains('k7__lbl') || c.classList.contains('z7__l') || c.classList.contains('z7__r')) {
          Array.prototype.forEach.call(c.children, function (k) { if (!k.classList.contains('jb7')) out.push(k); });
        } else out.push(c);
      });
      return out;
    }
    function prep(row, line) {
      if (line) row.classList.add('rvl');
      items(row).forEach(function (el, i) { if (el.matches('form')) { Array.prototype.forEach.call(el.children, function (f, k) { f.classList.add('rv'); f.style.setProperty('--i', i + k); }); } else { el.classList.add('rv'); el.style.setProperty('--i', i); } });
      watch.push(row);
    }
    $$('main .s7 .ch7').forEach(function (el) { watch.push(el); });
    $$('main .s7 .row7, main .s7 .k7__top, main .s7 .n7__row, main .s7 .num7__row, main .s7 .jb7__row, main .s7 .k7__step').forEach(function (r) { prep(r, true); });
    $$('main .s7 .z7, main .s7 .nw7__all, main .s7 .k7__foot').forEach(function (r) { prep(r, false); });
    $$('main .s7 .mq7').forEach(function (el) { el.classList.add('rv'); watch.push(el); });
    $$('main .s7 .n7__scene, main .s7 .k7__fig').forEach(function (el) { el.classList.add('rvp'); watch.push(el); });
    document.documentElement.classList.add('rv-on');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target; el.classList.add('is-in');
        var rv = $$('.rv', el); if (el.classList.contains('rv')) rv.push(el);
        rv.forEach(function (x) { x.classList.add('is-in'); });
        // после появления элемент возвращается к своим переходам (наведение, нажатие)
        setTimeout(function () { rv.forEach(function (x) { x.classList.remove('rv', 'is-in'); x.style.removeProperty('--i'); }); }, 2200);
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    watch.forEach(function (el) { io.observe(el); });
  })();
  /* 18:50: у конца страницы чат поднимается над нижней строкой подвала, чтобы не закрывать «Политику» */
  (function () {
    var bot = document.querySelector('.bot'), row = document.querySelector('.f7__bot');
    if (!bot || !row || !('IntersectionObserver' in window)) return;
    new IntersectionObserver(function (es) { bot.classList.toggle('is-lift', es[0].isIntersecting); }, { threshold: 0 }).observe(row);
  })();
})();

// 08.12 вечер, v7.1: поле сообщения растёт вместе с текстом, своей полосы прокрутки нет
(function () {
  Array.prototype.forEach.call(document.querySelectorAll('textarea:not(.fx-in)'), function (ta) {
    var h0 = 0;
    function grow() { if (!h0) h0 = ta.offsetHeight; ta.style.height = h0 + 'px'; var d = ta.scrollHeight - ta.clientHeight; if (d > 0) ta.style.height = (h0 + d) + 'px'; }
    ta.addEventListener('input', grow);
  });
})();

// ===== 12.12 подписи глав: варианты по ?bar= =====
(function () {
  var m = /[?&]bar=(capsule|capsule-green|menu)(&|$)/.exec(location.search); if (!m) return;
  document.documentElement.setAttribute('data-bar', m[1]);
  var inn = document.querySelector('.city .city__bar-in'); if (!inn || m[1] === 'menu') return;
  var tr = inn.querySelector('.city__bar-tr'), was = null;
  // бегунок встаёт под текущую главу; первый раз и при смене ширины окна без движения
  function place(jump) {
    var a = inn.querySelector('a.is-on'); if (!a || !tr) return;
    if (jump === true || was === null) tr.style.transition = 'none';
    inn.style.setProperty('--tx', a.offsetLeft + 'px'); inn.style.setProperty('--tw', a.offsetWidth + 'px');
    if (jump === true || was === null) { tr.offsetWidth; tr.style.transition = ''; }
    was = a;
  }
  new MutationObserver(function () { if (inn.querySelector('a.is-on') !== was) place(); }).observe(inn, { subtree: true, attributes: true, attributeFilter: ['class'] });
  window.addEventListener('resize', function () { place(true); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { place(true); });
  place(true);
})();
// ===== /12.12 подписи глав =====
