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

  var city = $('.city');
  if(city)cityApi=window.createSpsTown(city,jump);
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
    var a = ev.target.closest && ev.target.closest('a[href^="#"], .bot__log a[href*="#"], #menu a[href*="#"]');
    if (!a || a.origin !== location.origin || a.pathname !== location.pathname) return;
    var id = a.hash.slice(1), t = id && document.getElementById(id); if (!t) return;
    // метка внутри скрытого слоя не имеет места на странице: ведём к её разделу
    if (!t.getClientRects().length) t = t.closest('section,footer') || t;
    ev.preventDefault();
    function follow() { jump(t === city ? 0 : targetTop(t)); history.replaceState(null, '', '#' + id); }
    if (document.body.classList.contains('m-lock')) requestAnimationFrame(follow);
    else follow();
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
    var setMenu = function (o) {
      menu.hidden = !o;
      mb.setAttribute('aria-expanded', o);
      // На телефоне m.js запоминает позицию до блокировки. Вторая блокировка сбрасывает её в Firefox.
      if (!document.documentElement.classList.contains('is-m')) document.documentElement.style.overflow = o ? 'hidden' : '';
    };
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
      { q: 'Какие гарантии?', k: /гарант|замен|не подойд|не подош/i, a: 'Гарантийная замена: 90 дней для специалистов, 180 дней для руководителей. Оплата частями, с финансовой гарантией: возврат оплаты, если не выполним условия договора. Кандидат проходит у вас стажировку 2–3 дня.', go: ['Условия подбора', 'podbor.html'] },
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
      var field = $('#f-msg'), sent = field && field.disabled;
      if (sent) {
        say('bot', 'Заявку уже заполнили. Чтобы задать ещё один вопрос, свяжитесь с нами по телефону или почте.', ['Контакты', '#footer']);
      } else {
        say('bot', 'Оставьте телефон в заявке. Менеджер перезвонит за 30 минут в рабочее время.', [text ? 'Перенести вопрос в заявку' : 'К заявке', ZV]);
        // При разбиении ответа на страницы копия ссылки сохраняет текст вопроса.
        if (text) log.lastElementChild.querySelector('a').dataset.question = text;
      }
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
    log.addEventListener('click', function (ev) {
      var link = ev.target.closest('a[href]');
      if (!link || ev.defaultPrevented || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey || link.target === '_blank') return;
      if (link.dataset.question) {
        var event = new CustomEvent('sps:question', {cancelable:true, detail:link.dataset.question});
        if (document.dispatchEvent(event)) {
          ev.preventDefault();
          say('bot','Скопируйте вопрос и вставьте его в поле «Задача».',['К заявке',ZV]);
          return;
        }
      }
      // При переходе внутри той же страницы сначала освобождаем прокрутку.
      toggle(false);
    });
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

// ===== 15.12 мягкое колесо =====
// Скорость между остановками одинакова на разных мониторах. Меню и внутренние окна листаются самостоятельно.
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var cur = window.scrollY, tgt = cur, raf = 0, setY = cur, t0 = 0;
  var lastW = -Infinity, bDir = 0, lim = null, atT = 0, magnitude = 0, pitch = 0;
  function newBurst(from, dir) {                         // ближайшая остановка городка впереди: до неё доедет это вращение
    atT = 0; lim = null;
    var P = window.SPSCity && window.SPSCity.points ? window.SPSCity.points() : [];
    pitch = P.length > 1 ? P[1] - P[0] : 0;
    if (P.length < 2 || from < P[0] - 2 || from > P[P.length - 1] + 2) return;   // вне городка листается как обычно
    for (var k = 0; k < P.length; k++) {
      if (dir > 0 && P[k] > from + 4) { lim = P[k]; return; }
      if (dir < 0 && P[P.length - 1 - k] < from - 4) { lim = P[P.length - 1 - k]; return; }
    }
  }
  function maxY() { return document.documentElement.scrollHeight - window.innerHeight; }
  function inner(el, dy) {                               // есть ли под курсором свой блок с прокруткой, которому есть куда ехать
    for (; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
      if (el.closest && el.closest('.bot__win,.menu,[data-own-scroll]') === el) return true;
      if (el.scrollHeight > el.clientHeight + 1) {
        var oy = getComputedStyle(el).overflowY;
        if ((oy === 'auto' || oy === 'scroll') && (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0)) return true;
      }
    }
    return false;
  }
  function tick(now) {
    raf = 0;
    if (Math.abs(window.scrollY - setY) > 2) { lastW = -Infinity; cur = tgt = window.scrollY; return; }   // страницу повели чем-то ещё (ссылка, полоса, клавиши): уступаем
    var dt = Math.max(.001, Math.min(lim === null ? .085 : .034, (now - t0) / 1000)); t0 = now;
    cur += (tgt - cur) * (1 - Math.exp(-(lim === null ? 6.32 : 7.6) * dt));
    if (Math.abs(tgt - cur) < 0.4) cur = tgt;
    window.scrollTo({ top: cur, behavior: 'instant' }); setY = window.scrollY;
    if (window.SPSCity && window.SPSCity.follow) window.SPSCity.follow(cur);
    if (cur !== tgt) raf = requestAnimationFrame(tick);
  }
  window.addEventListener('wheel', function (ev) {
    if (ev.ctrlKey || ev.defaultPrevented) return;
    var dy = ev.deltaY * (ev.deltaMode === 1 ? 16 : ev.deltaMode === 2 ? window.innerHeight : 1);
    if (!dy || Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) return;
    if (inner(ev.target, dy)) return;
    if (getComputedStyle(document.documentElement).overflowY === 'hidden' || getComputedStyle(document.body).overflowY === 'hidden') return;   // открыто меню или окно: страница заперта
    if (!raf) {
      if (Math.abs(window.scrollY - setY) > 2) lastW = -Infinity;
      cur = tgt = setY = window.scrollY; t0 = performance.now();
    }
    var m = maxY(); if ((dy < 0 && tgt <= 0) || (dy > 0 && tgt >= m)) return;
    ev.preventDefault();
    var now = performance.now(), dir = dy > 0 ? 1 : -1, amount = Math.abs(dy);
    // Пауза, разворот или новое нажатие после остановки. Затухающий хвост тачпада не запускает следующую главу.
    var atEdge = lim !== null && tgt === lim;
    var fresh = now - lastW > 155 || dir !== bDir;
    var repeat = atEdge && now - atT >= 180 && Math.abs(window.scrollY - lim) < pitch * .10 &&
        amount >= 32 && amount >= magnitude * .94;
    if (fresh || repeat || !raf && !atEdge && lim === null) {
      if (dir !== bDir && raf) tgt = cur = window.scrollY;
      newBurst(tgt, dir);
    }
    lastW = now; bDir = dir; magnitude = amount;
    if (lim !== null) {
      // Четыре обычных деления колеса или тот же путь пальцем. Мелкие дельты остаются пропорциональными.
      var scale = pitch / 400;
      var delta = ev.deltaMode === 1 ? ev.deltaY * (100 / 3) : dy;
      var next = tgt + delta * scale;
      if ((lim - next) * dir <= Math.min(pitch * .085,Math.abs(delta) * scale * .52)) {
        if (tgt !== lim) atT = now;
        tgt = lim;
      } else tgt = next;
    } else tgt = Math.max(0, Math.min(m, tgt + dy));
    if (!raf && Math.abs(tgt - cur) > .01) raf = requestAnimationFrame(tick);
  }, { passive: false });
})();
// ===== /15.12 мягкое колесо =====

