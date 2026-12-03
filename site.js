// SPS, прототип на «Городке»: камера по готовым картинкам, кейсы, калькуляторы, заявка. Без библиотек.
(function () {
  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // шапка: линия снизу после начала прокрутки
  var hdr = $('.hdr');
  function onScroll() { if (hdr) hdr.classList.toggle('is-scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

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
  var cityApi = null;
  if (city) cityApi = (function () {
    var pin = $('.city__pin', city), world = $('.world', city), town = $('.w-town', city);
    var ins = $$('.w-in', city), cases = $$('.city__case[data-i]', city), fin = $('.city__fin', city);
    var hero = $('.city__hero', city), more = $('.more', city), moreFin = $('.more--fin', city), tags = $$('.tagpos', city);
    var line = $('.w-fin .ln', city), place = $('.w-fin .pl', city);
    // по остановке на каждое здание: наезд → пауза → отъезд над городом → следующий наезд; в конце отъезд к пустому месту
    var N = ins.length, SEG = [{ k: 'hold', v: 'hero', len: 0.35 }, { k: 'in', a: 'hero', b: 's0', i: 0, len: 1.3 }, { k: 'hold', v: 's0', i: 0, len: 0.9 }];
    for (var n = 1; n < N; n++) SEG.push({ k: 'out', a: 's' + (n - 1), b: 'ov', i: n - 1, len: 0.7 }, { k: 'in', a: 'ov', b: 's' + n, i: n, len: 0.8 }, { k: 'hold', v: 's' + n, i: n, len: 0.9 });
    SEG.push({ k: 'fin', a: 's' + (N - 1), b: 'fin', i: N - 1, len: 1.3 }, { k: 'hold', v: 'fin', len: 1.0 });
    var TOTAL = SEG.reduce(function (s, x) { return s + x.len; }, 0);
    var W = 0, H = 0, V = {}, y0 = 0, raf = 0, heroLim = 1;
    function sm(a, b, t) { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); }
    function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    function fit(cx, cy, w, h) { var vw = Math.max(w, h * W / H); return { x: cx - vw / 2, y: cy - vw * H / W / 2, w: vw }; }
    function layout() {
      W = pin.clientWidth; H = pin.clientHeight;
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
      var fs = Math.min((W - fx - 24) / (B.x1 - B.x0), (H - 48) / (B.y1 - B.y0));
      V.fin = { x: B.x0 - fx / fs, y: (B.y0 + B.y1) / 2 - H / 2 / fs, w: W / fs };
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
      var st = { town: 1, ins: ins.map(function () { return 0; }), cases: ins.map(function () { return 0; }), fin: 0, line: 0, tags: 0 }, acc = 0, seg = SEG[SEG.length - 1], t = 1;
      for (var j = 0; j < SEG.length; j++) { if (u < acc + SEG[j].len) { seg = SEG[j]; t = (u - acc) / SEG[j].len; break; } acc += SEG[j].len; }
      var te = RM ? (t < 0.5 ? 0 : 1) : ease(t);
      if (seg.k === 'hold') {
        st.view = V[seg.v];
        if (seg.v === 'hero') st.tags = 1;
        if (seg.i !== undefined) { st.ins[seg.i] = 1; st.cases[seg.i] = 1; st.town = 0; }
        if (seg.v === 'fin') { st.line = 1; st.fin = 1; }
      } else {
        st.view = lerpView(V[seg.a], V[seg.b], te);
        if (seg.k === 'in') {
          if (seg.a === 'hero') st.tags = 1 - sm(0, 0.3, t);
          st.ins[seg.i] = sm(0.58, 0.86, t); st.town = 1 - sm(0.82, 1, t); st.cases[seg.i] = sm(0.85, 1, t);
        } else {
          st.cases[seg.i] = 1 - sm(0, 0.2, t); st.ins[seg.i] = 1 - sm(0.05, 0.45, t); st.town = sm(0, 0.25, t);
          if (seg.k === 'fin') { st.line = sm(0.5, 0.95, t); st.fin = sm(0.85, 1, t); }
        }
      }
      return st;
    }
    function update() {
      raf = 0;
      var y = window.scrollY - y0, u = Math.max(0, y) / H, st = state(u), v = st.view, s = W / v.w;
      world.style.transform = 'translate(' + (-v.x * s).toFixed(2) + 'px,' + (-v.y * s).toFixed(2) + 'px) scale(' + s.toFixed(5) + ')';
      town.style.opacity = st.town; town.style.visibility = st.town < 0.01 ? 'hidden' : 'visible';
      ins.forEach(function (im, i) { im.style.opacity = st.ins[i]; im.style.visibility = st.ins[i] < 0.01 ? 'hidden' : 'visible'; });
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
  // подпись здания и «Листайте» ведут к остановке камеры; дальние ссылки не прокручивают всю сцену, а переходят сразу
  $$('[data-stop]').forEach(function (a) {
    a.addEventListener('click', function (ev) {
      if (!cityApi) return; ev.preventDefault();
      window.scrollTo({ top: cityApi.stopY(+a.dataset.stop), behavior: RM ? 'auto' : 'smooth' });
    });
  });
  if (cityApi) $$('a[href^="#"]').forEach(function (a) {
    if (a.hasAttribute('data-stop') || a.hasAttribute('data-case')) return;
    var id = a.getAttribute('href').slice(1), t = id && document.getElementById(id);
    if (!t || t === city) return;
    a.addEventListener('click', function (ev) {
      var end = cityApi.end(), top = t.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0);
      if ((window.scrollY < end) !== (top < end)) { ev.preventDefault(); window.scrollTo({ top: top, behavior: 'instant' }); history.replaceState(null, '', '#' + id); }
    });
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

  // ---------- кейсы ----------
  var data = $('#cases-data');
  $$('.cases').forEach(function (sec) {
    var all = JSON.parse(data.textContent), only = sec.dataset.only;
    var skip = (sec.dataset.skip || '').split(',').filter(Boolean).map(Number);
    all.forEach(function (c, k) { c.k = k; });
    var list = all.filter(function (c) { return (!only || c.tag === only) && skip.indexOf(c.k) < 0; });
    var i = 0, box = $('.case', sec), cnt = $('.cases__cnt', sec);
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function show() {
      var c = list[i];
      $('.case__dir', box).textContent = c.dir;
      $('.case__q', box).textContent = c.q;
      $('.case__num', box).textContent = c.num;
      $('.case__unit', box).textContent = c.unit;
      $('.c-task', box).textContent = c.task; $('.c-did', box).textContent = c.did; $('.c-res', box).textContent = c.res;
      cnt.textContent = pad(i + 1) + ' / ' + pad(list.length);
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
      sec.scrollIntoView({ behavior: RM || cityApi ? 'instant' : 'smooth' });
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
  function val(group) { var c = $('.chip[aria-pressed=true]', group); return c ? c.textContent.replace(/\u00a0/g, ' ') : ''; }
  function toRequest(text, chip) {
    var m = $('#f-msg'); if (m) m.value = text;
    $$('#zayavka .chip').forEach(function (c) { if (c.textContent === chip) c.setAttribute('aria-pressed', 'true'); });
    $('#zayavka').scrollIntoView({ behavior: RM ? 'auto' : 'smooth' });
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
    var K = [0.8, 1.2]; // пример: доля месячной зарплаты за одного человека. Коэффициенты ждём от Славы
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
      var z = parseInt((sal.value || '').replace(/\D/g, ''), 10), cost = $('.cost', cp), cn = $('.cost-note', cp);
      if (c === 'Более 5') { cost.textContent = 'Назовём в предложении'; cn.textContent = 'Для команды считаем отдельно.'; }
      else if (!z) { cost.textContent = '—'; cn.textContent = 'Укажите зарплату: покажем вилку стоимости.'; }
      else { cost.textContent = r5k(z * K[0] * n).toLocaleString('ru-RU') + ' – ' + r5k(z * K[1] * n).toLocaleString('ru-RU') + ' ₽'; cn.textContent = 'Вилка за весь проект. Точную цену назовём в предложении.'; }
      $('.sum', cp).textContent = w + ' · ' + c + ' ' + plural(n || 6, 'человек', 'человека', 'человек') + ' · ' + wh + (z ? ' · зарплата ' + z.toLocaleString('ru-RU') + ' ₽' : '');
    }
    single(who, upd); single(cnt, upd); single(where, upd); sal.addEventListener('input', function () { var z = sal.value.replace(/\D/g, ''); sal.value = z ? (+z).toLocaleString('ru-RU') : ''; upd(); }); upd();
    $('.to-req', cp).addEventListener('click', function () { toRequest('Подбор: ' + $('.sum', cp).textContent + '. Срок: ' + $('.big', cp).textContent + '. Стоимость: ' + $('.cost', cp).textContent + '.', 'Подбор персонала'); });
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
      $('.sum', cs).textContent = val(obj) + ' · ' + p + ' на смену · ' + s + ' ' + plural(s, 'смена', 'смены', 'смен') + ' по ' + h + ' ч · ' + val(term);
    }
    [obj, sh, hr, term].forEach(function (g) { single(g, upd2); }); pp.addEventListener('input', upd2); upd2();
    $('.to-req', cs).addEventListener('click', function () { toRequest('Временный персонал: ' + $('.sum', cs).textContent + '.', 'Временный персонал'); });
  }

  // ---------- помощник: частые вопросы, ответы по фактам сайта; чего нет в ответах, передаём менеджеру через заявку ----------
  var bot = $('#bot');
  if (bot) {
    var win = $('.bot__win', bot), log = $('.bot__log', bot), open = $('.bot__open', bot), form = $('.bot__in', bot), inp = $('input', form);
    var QA = [
      { q: 'Сколько стоит подбор?', k: /стои|цен|сколько.*(руб|₽)|прайс|оплат/i, a: 'Стоимость зависит от должности, зарплаты и числа людей. Ориентир покажет расчёт на странице подбора, точную цену назовём в предложении.', go: ['Рассчитать', 'podbor.html#raschet'] },
      { q: 'Как быстро найдёте сотрудника?', k: /срок|быстр|сколько.*(дн|врем)|когда/i, a: 'В среднем специалиста ищем около 14 дней, руководителя и инженера около 25, линейный персонал 4–5 дней. Срок зависит от зарплаты, региона и условий.', go: ['Рассчитать срок', 'podbor.html#raschet'] },
      { q: 'Какие гарантии?', k: /гарант|замен|не подойд|не подош/i, a: 'Гарантийная замена сотрудника до 180 дней. Оплата частями, с финансовой гарантией за невыполненные показатели. Кандидат проходит у вас стажировку 2–3 дня.', go: ['Условия подбора', 'podbor.html'] },
      { q: 'Работаете с НДС?', k: /ндс|безнал|договор/i, a: 'Да. Работаем с НДС или без НДС, как удобно заказчику.' },
      { q: 'Нужны люди на смену', k: /смен|времен|аутстаф|аутсор|склад|производ/i, a: 'Выводим персонал на смены на производство, склад, в торговлю и гостиницы. Замена за 5 часов, пустую смену вы не оплачиваете.', go: ['Временный персонал', 'personal.html'] },
      { q: 'Нужна уборка объекта', k: /убор|клин|чист/i, a: 'Убираем торговые, офисные и производственные объекты по чек-листу и переделываем по замечанию. Сейчас обслуживаем больше 20 объектов.', go: ['Клининг', 'kliring.html'] },
      { q: 'Я ищу работу', k: /работ[уы]|ваканс|резюме|устро/i, a: 'Открытые вакансии SPS и наших клиентов собраны в разделе «Вакансии».', go: ['Смотреть вакансии', 'index.html#vakansii'] }
    ];
    function say(who, text, go) {
      var m = document.createElement('div'); m.className = 'bot__msg bot__msg--' + who; m.textContent = text;
      if (go) { var a = document.createElement('a'); a.className = 'link'; a.href = go[1]; a.textContent = go[0] + ' →'; m.appendChild(document.createElement('br')); m.appendChild(a); }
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
      say('bot', 'Оставьте телефон в заявке: менеджер перезвонит за 30 минут в рабочее время. Ваш вопрос я перенёс в заявку.', ['К заявке', '#zayavka']);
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
    if ($('.city')) { var away = function () { bot.classList.toggle('is-away', window.scrollY < 80 && win.hidden); }; window.addEventListener('scroll', away, { passive: true }); away(); }
    $('.bot__x', bot).addEventListener('click', function () { toggle(false); open.focus(); });
    form.addEventListener('submit', function (ev) { ev.preventDefault(); var t = inp.value.trim(); if (!t) return; inp.value = ''; ask(t); });
    log.addEventListener('click', function (ev) { if (ev.target.closest('a[href="#zayavka"]')) toggle(false); });
  }
})();
