// SPS v7: поведение блоков из Figma (аккордеон направлений, кейсы, калькулятор смен, заявка) и базовое движение.
(function () {
  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var NB = ' ';
  function plural(n, a, b, c) { var m10 = n % 10, m100 = n % 100; if (m10 === 1 && m100 !== 11) return a; if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return b; return c; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function clean(s) { return String(s || '').replace(/ /g, ' ').replace(/⁠/g, '').trim(); }

  // ---------- направления: открыт один, картинка слева сменяется снизу вверх ----------
  $$('.fx-dirs').forEach(function (box) {
    var rows = $$('.fx-dir', box), sec = box.closest('.fx'), imgs = $$('.fx-dirs__img img', sec), cur = 0;
    rows.forEach(function (r, i) {
      $('.fx-dir__head', r).addEventListener('click', function () {
        if (i === cur) return;
        rows.forEach(function (o, j) { o.classList.toggle('is-open', j === i); $('.fx-dir__head', o).setAttribute('aria-expanded', j === i); });
        var next = imgs[i], prev = imgs[cur];
        if (next) {
          if (RM) { imgs.forEach(function (im) { im.classList.toggle('is-on', im === next); }); }
          else {
            next.classList.remove('is-on'); next.classList.add('is-enter');
            next.addEventListener('animationend', function done() { next.removeEventListener('animationend', done); next.classList.remove('is-enter'); imgs.forEach(function (im) { im.classList.toggle('is-on', im === next); }); });
          }
        }
        cur = i;
      });
    });
  });

  // ---------- заявка: темы, согласие, телефон ----------
  var forms = $$('.fx-form');
  function chipsIn(f) { return $$('.fx-chip', f); }
  forms.forEach(function (f) {
    chipsIn(f).forEach(function (c) {
      c.addEventListener('click', function () { var on = !c.classList.contains('is-on'); c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', on); });
    });
    var chk = $('.fx-check', f), cons = $('[data-n=consent__text]', f);
    function setChk(v) { chk.setAttribute('aria-checked', v); chk.classList.remove('is-bad'); }
    if (chk) chk.addEventListener('click', function () { setChk(chk.getAttribute('aria-checked') !== 'true'); });
    if (cons && chk) cons.addEventListener('click', function () { setChk(chk.getAttribute('aria-checked') !== 'true'); });
    var tel = $('input[name=tel]', f);
    if (tel) tel.addEventListener('input', function () {
      var d = tel.value.replace(/\D/g, ''); if (d.charAt(0) === '8') d = '7' + d.slice(1); if (d && d.charAt(0) !== '7') d = '7' + d; d = d.slice(0, 11);
      var s = d ? '+7' : ''; if (d.length > 1) s += ' ' + d.slice(1, 4); if (d.length > 4) s += ' ' + d.slice(4, 7); if (d.length > 7) s += '-' + d.slice(7, 9); if (d.length > 9) s += '-' + d.slice(9, 11);
      tel.value = s; tel.parentNode.classList.remove('is-bad');
    });
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var btn = $('.fx-submit', f); if (btn.disabled) return;
      var ok = true;
      if (tel && tel.value.replace(/\D/g, '').length < 11) { ok = false; tel.parentNode.classList.add('is-bad'); tel.focus(); tel.setCustomValidity('Нужен телефон: +7 и 10 цифр'); tel.reportValidity(); setTimeout(function () { tel.setCustomValidity(''); }, 0); }
      else if (chk && chk.getAttribute('aria-checked') !== 'true') { ok = false; chk.classList.add('is-bad'); chk.focus(); }
      if (!ok) return;
      var lab = $('[data-n=button__label]', btn); if (lab) lab.textContent = 'Заявка отправлена';
      btn.disabled = true; f.classList.add('is-sent');
      $$('input,textarea,.fx-chip,.fx-check', f).forEach(function (x) { x.disabled = true; });
    });
  });
  // кнопки «в заявку»: тема переносится в поле «Задача» и в темы
  function toRequest(text, chip) {
    var m = $('#f-msg'); if (m && text) { m.value = text; if (m._grow) m._grow(); }
    if (chip) $$('.fx-form .fx-chip').forEach(function (c) { if (clean(c.textContent) === chip) { c.classList.add('is-on'); c.setAttribute('aria-pressed', 'true'); } });
  }
  $$('[data-req-text]').forEach(function (a) { a.addEventListener('click', function () { toRequest(a.dataset.reqText, ''); }); });

  // ---------- кейсы: стрелки листают, счётчик прокручивается ----------
  var data = $('#cases-data'), sec = $('.fx-cases');
  if (data && sec) {
    // на странице направления только его кейсы (data-tags), на главной все, кроме двух
    var all = JSON.parse(data.textContent), SKIP = [2, 8], TAGS = sec.getAttribute('data-tags');
    var list = TAGS ? all.filter(function (c) { return TAGS.split(',').indexOf(c.tag) >= 0; }) : all.filter(function (c, k) { return SKIP.indexOf(k) < 0; });
    var i = 0, cnt = $('.fx-cnt', sec);
    var CHIP = { podbor: 'Подбор персонала', prom: 'Подбор персонала', hr: 'HR-консалтинг' };
    function two(t) { var m = /^(.+?[.!?])\s+(.+)$/.exec(t || ''); return m ? esc(m[1]) + ' <span class="fx-soft">' + esc(m[2]) + '</span>' : esc(t || ''); }
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    // счётчик: «01» внутри окна прокрутки, « / 08» стоит
    var first = cnt.firstChild, rest = cnt.innerHTML.replace(/^[^<]*/, '');
    cnt.innerHTML = '<span class="fx-roll"><span>' + pad(1) + '</span></span>' + rest;
    var roll = $('.fx-roll', cnt);
    function setCnt(n, dir) {
      var old = roll.firstChild, nw = document.createElement('span'); nw.textContent = pad(n);
      if (RM) { roll.replaceChild(nw, old); return; }
      if (dir > 0) roll.appendChild(nw); else roll.insertBefore(nw, old);
      var h = old.offsetHeight, a = dir > 0 ? [0, -h] : [-h, 0];
      if (dir < 0) roll.scrollTop = 0;
      var anim = roll.animate ? (function () { var kids = [roll.firstChild, roll.lastChild]; return Promise.all(kids.map(function (k) { return k.animate([{ transform: 'translateY(' + a[0] + 'px)' }, { transform: 'translateY(' + a[1] + 'px)' }], { duration: 700, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }).finished; })); })() : Promise.resolve();
      anim.then(function () { if (old.parentNode) roll.removeChild(old); nw.getAnimations && nw.getAnimations().forEach(function (x) { x.cancel(); }); });
    }
    function show(dir) {
      var c = list[i];
      if (TAGS) { var dd = c.ind || c.dir; $('.c-dir', sec).textContent = dd.charAt(0).toUpperCase() + dd.slice(1); }
      else $('.c-dir', sec).innerHTML = esc(c.dir) + (c.ind ? ' <span style="color:#5E6863">' + esc(c.ind) + '</span>' : '');
      $('.c-q', sec).textContent = c.q;
      $('.c-task', sec).innerHTML = two(c.task);
      $('.c-did', sec).innerHTML = two(c.did);
      $('.c-num', sec).textContent = c.num;
      $('.c-res', sec).innerHTML = esc(c.unit) + '. <span class="fx-soft">' + esc(c.res) + '</span>';
      setCnt(i + 1, dir);
      if (!RM) { sec.classList.remove('is-swap'); void sec.offsetWidth; sec.classList.add('is-swap'); }
    }
    $('.fx-prev', sec).addEventListener('click', function () { i = (i + list.length - 1) % list.length; show(-1); });
    $('.fx-next', sec).addEventListener('click', function () { i = (i + 1) % list.length; show(1); });
    var go = $('[data-case-go]', sec);
    if (go) go.addEventListener('click', function () { var c = list[i]; toRequest('Кейс «' + clean(c.q) + '»: хочу обсудить похожую задачу.', CHIP[c.tag] || ''); });
  }

  // ---------- калькулятор смен ----------
  var calc = $('#calc-n');
  if (calc) {
    var form = calc.closest('.fx__c');
    var groups = $$('.fx-group', form);
    groups.forEach(function (g) {
      $$('.fx-chip', g).forEach(function (c) {
        c.addEventListener('click', function () { $$('.fx-chip', g).forEach(function (o) { o.classList.toggle('is-on', o === c); o.setAttribute('aria-pressed', o === c); }); upd(); });
      });
    });
    function pick(k) { var c = $('.fx-chip.is-on', groups[k]); return c ? clean(c.textContent) : ''; }
    function num(s) { var m = /\d+/.exec(s); return m ? +m[0] : 0; }
    function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
    function m(t) { return '<span style="font-weight:500">' + t + '</span>'; }
    function upd() {
      var per = Math.max(1, Math.min(999, parseInt(calc.value, 10) || 1));
      var sh = num(pick(1)) || 1, len = num(pick(2)) || 8;
      var ppl = per * sh, hrs = ppl * len * 30;
      $('#calc-people').textContent = fmt(ppl);
      $('#calc-people-u').innerHTML = plural(ppl, 'человек', 'человека', 'человек') + ' в' + NB + 'сутки: ' + m(sh + NB + plural(sh, 'смена', 'смены', 'смен')) + ' по' + NB + m(per + NB + plural(per, 'человеку', 'человека', 'человек'));
      $('#calc-hours').textContent = fmt(hrs);
      $('#calc-hours-u').innerHTML = plural(hrs, 'час', 'часа', 'часов') + ' в' + NB + 'месяц: ' + m(ppl + NB + plural(ppl, 'человек', 'человека', 'человек') + ' по' + NB + len + NB + plural(len, 'час', 'часа', 'часов') + ', 30' + NB + 'дней');
    }
    calc.addEventListener('input', function () { calc.value = calc.value.replace(/\D/g, '').slice(0, 3); if (calc.value) upd(); });
    calc.addEventListener('blur', function () { if (!calc.value || +calc.value < 1) calc.value = 1; upd(); });
    var fld = calc.parentNode;
    $('.fx-minus', fld).addEventListener('click', function () { calc.value = Math.max(1, (parseInt(calc.value, 10) || 1) - 1); upd(); });
    $('.fx-plus', fld).addEventListener('click', function () { calc.value = Math.min(999, (parseInt(calc.value, 10) || 0) + 1); upd(); });
    var cg = $('[data-calc-go]');
    if (cg) cg.addEventListener('click', function () {
      var per = parseInt(calc.value, 10) || 1;
      var t = 'Расчёт смен: ' + pick(0).toLowerCase() + ', ' + per + ' ' + plural(per, 'человек', 'человека', 'человек') + ' на смену, ' + pick(1) + ' по ' + pick(2) + ', срок: ' + pick(3).toLowerCase() + '. Получилось ' + clean($('#calc-people').textContent) + ' ' + plural(per * (num(pick(1)) || 1), 'человек', 'человека', 'человек') + ' в сутки и ' + clean($('#calc-hours').textContent) + ' ч в месяц.';
      toRequest(t, 'Временный персонал');
    });
  }

  // ---------- калькулятор подбора (кадр 546:809): срок по средним срокам SPS, вилка стоимости по зарплате (формула v5, Слава 09.12) ----------
  var sal = $('#calc-sal');
  if (sal) {
    var psec = sal.closest('.fx'), pg = $$('.fx-group', psec);
    var BASE = { 'Специалист': [14, 14], 'Руководитель': [25, 25], 'Инженер или ИТР': [25, 25], 'Линейный персонал': [4, 5] };
    var G1 = { 'Специалист': 'специалиста', 'Руководитель': 'руководителя', 'Инженер или ИТР': 'инженера', 'Линейный персонал': 'сотрудника' };
    var G2 = { 'Специалист': 'специалистов', 'Руководитель': 'руководителей', 'Инженер или ИТР': 'инженеров', 'Линейный персонал': 'сотрудников' };
    var lastDays = '', lastCost = '';
    function ppick(k) { var c = $('.fx-chip.is-on', pg[k]); return c ? clean(c.textContent) : ''; }
    function pdays(b, n) { return b + Math.max(0, b - 5) * (n - 1); }
    function r5k(x) { return Math.round(x / 5000) * 5000; }
    function pfmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, NB); }
    function pm(t) { return '<span style="font-weight:500">' + t + '</span>'; }
    function pupd() {
      var w = ppick(0), cs = ppick(1), n = parseInt(cs, 10), wh = ppick(2), z = parseInt((sal.value || '').replace(/\D/g, ''), 10) || 0;
      var dN = $('#pb-days'), dU = $('#pb-days-u'), cN = $('#pb-cost'), cU = $('#pb-cost-u');
      if (cs === 'Более 5') { dN.textContent = '—'; dU.innerHTML = pm('Срок обсудим') + ': для команды больше 5' + NB + 'человек он зависит от' + NB + 'договорённостей'; lastDays = 'обсудим на переговорах'; }
      else if (wh === 'Вахта') { dN.textContent = '—'; dU.innerHTML = pm('Срок назовём') + ', когда узнаем регион и' + NB + 'график вахты'; lastDays = 'назовём, когда узнаем регион и график'; }
      else {
        var b = BASE[w] || BASE['Специалист'], d0 = pdays(b[0], n), d1 = pdays(b[1], n), dd = d0 === d1 ? String(d0) : d0 + '–' + d1;
        dN.textContent = dd;
        dU.innerHTML = pm(plural(d1, 'день', 'дня', 'дней')) + (n === 1 ? ' в' + NB + 'среднем на' + NB + 'поиск одного ' + G1[w] : ' на' + NB + 'поиск ' + n + NB + G2[w] + ': ищем параллельно');
        lastDays = dd + ' ' + plural(d1, 'день', 'дня', 'дней');
      }
      if (cs === 'Более 5') { cN.textContent = '—'; cU.innerHTML = pm('Назовём в' + NB + 'предложении') + ': для команды считаем отдельно'; lastCost = ''; }
      else if (!z) { cN.textContent = '—'; cU.innerHTML = pm('Укажите зарплату') + ': покажем вилку стоимости'; lastCost = ''; }
      else {
        var lo = r5k(z * 0.8 * n), hi = r5k(z * 1.2 * n), mln = hi >= 1e6;
        var f = function (v) { return mln ? String(Math.round(v / 1e5) / 10).replace('.', ',') : pfmt(v / 1000); };
        cN.textContent = f(lo) + '–' + f(hi);
        cU.innerHTML = pm((mln ? 'млн' : 'тыс.') + NB + '₽') + ' за' + NB + 'проект при зарплате ' + pfmt(z) + NB + '₽: ориентир стоимости';
        lastCost = f(lo) + '–' + f(hi) + ' ' + (mln ? 'млн' : 'тыс.') + ' ₽';
      }
    }
    pg.forEach(function (g) {
      $$('.fx-chip', g).forEach(function (c) {
        c.addEventListener('click', function () { $$('.fx-chip', g).forEach(function (o) { o.classList.toggle('is-on', o === c); o.setAttribute('aria-pressed', o === c); }); pupd(); });
      });
    });
    sal.addEventListener('input', function () { var d = sal.value.replace(/\D/g, '').slice(0, 7); sal.value = d ? pfmt(+d) : ''; pupd(); });
    var pgo = $('[data-calc-go]', psec);
    if (pgo) pgo.addEventListener('click', function () {
      pupd();
      var cs = ppick(1), n = parseInt(cs, 10), wh = ppick(2), z = clean(sal.value);
      var t = 'Подбор: ' + ppick(0).toLowerCase() + ', ' + (cs === 'Более 5' ? 'более 5 человек' : n + ' ' + plural(n, 'человек', 'человека', 'человек')) + ', ' + (wh === 'Воронеж' ? wh : wh.toLowerCase()) +
        (z ? ', зарплата ' + z + ' ₽' : '') + '. Срок: ' + lastDays + (lastCost ? '. Стоимость: ' + lastCost : '') + '.';
      toRequest(t, 'Подбор персонала');
    });
  }

  // ---------- поле сообщения растёт вниз вместе с формой: всё, что ниже поля в его колонке, и сама секция сдвигаются; полосы прокрутки нет ----------
  $$('.fx-field textarea').forEach(function (ta) {
    var f = ta.parentNode, sec = ta.closest('.fx'); if (!sec) return;
    var h0 = parseFloat(f.style.height), top0 = parseFloat(f.style.top), left0 = parseFloat(f.style.left), w0 = parseFloat(f.style.width);
    var secH0 = parseFloat(sec.style.height), below = [], bleeds = [];
    $$('[style*="top:"]', sec).forEach(function (el) {
      if (el === f || f.contains(el)) return;
      var p = el.parentNode, t = parseFloat(el.style.top), h = parseFloat(el.style.height);
      if (p === sec) { if (el.classList.contains('fx__bleed') && t <= 0.5 && Math.abs(h - secH0) < 2) bleeds.push([el, h]); return; }
      if (!(p.classList.contains('fx__c') || p.classList.contains('fx-form'))) return;
      var l = parseFloat(el.style.left);
      if (t >= top0 + h0 - 1 && l >= left0 - 1 && l < left0 + w0) below.push([el, t]);
    });
    function grow() {
      f.style.height = h0 + 'px';
      var ch = ta.clientHeight || h0, d = Math.ceil(Math.max(0, ta.scrollHeight - ch) * h0 / ch);
      f.style.height = (h0 + d) + 'px';
      below.forEach(function (b) { b[0].style.top = (b[1] + d) + 'px'; });
      sec.style.height = (secH0 + d) + 'px';
      bleeds.forEach(function (b) { b[0].style.height = (b[1] + d) + 'px'; });
    }
    ta._grow = grow;
    ta.addEventListener('input', grow);
    addEventListener('resize', grow);
    if (ta.value) grow();
  });

  // ---------- чат над зелёной заявкой: без заливки, тёмная обводка и тёмный значок (Вова 21:50) ----------
  var bot = $('#bot'), greens = $$('.fx--zayavka');
  if (bot && greens.length) {
    var bo = $('.bot__open', bot), braf = 0;
    var onAcc = function () {
      braf = 0; var r = bo.getBoundingClientRect(), cy = r.top + r.height / 2;
      bot.classList.toggle('is-on-acc', greens.some(function (g) { var q = g.getBoundingClientRect(); return cy > q.top && cy < q.bottom; }));
    };
    addEventListener('scroll', function () { if (!braf) braf = requestAnimationFrame(onAcc); }, { passive: true });
    addEventListener('resize', onAcc); onAcc();
  }

  // ---------- движение: блоки появляются один раз, когда видны ----------
  if (RM || !('IntersectionObserver' in window)) return;
  var DEEP = /^(row|tasks__grid|guarantees|economy|steps|duties|duties__list|news__list|vacancy__list|calc__form|calc__group|calc__result|calc__head|calc__stats|calc__cost|footer__box|sectors__pills|kuda__objects|case__head|task__text|task|fx-form)$/;
  var items = [];
  function collect(el) {
    Array.prototype.forEach.call(el.children, function (c) {
      var n = c.getAttribute('data-n') || (c.classList.contains('fx-form') ? 'fx-form' : '');
      if (c.classList.contains('fx-pic') || c.classList.contains('fx-draw') || c.classList.contains('fx-pop') || c.classList.contains('fx-drift') || c.classList.contains('fx__bleed')) return;
      if (n === 'chapter__title') return;
      if (DEEP.test(n) || c.classList.contains('fx-dirs') || c.classList.contains('fx-case__steps')) { collect(c); return; }
      if (c.classList.contains('fx-case')) { collect(c); return; }
      items.push(c);
    });
  }
  $$('.fx > .fx__c').forEach(collect);
  $$('.fx-mq').forEach(function (m) { items.push(m); });
  items.forEach(function (el) { el.classList.add('fx-rv'); });
  // глава поднимается из-под строки
  var rise = $$('.fx [data-n=chapter__title]');
  rise.forEach(function (t) { t.innerHTML = '<span>' + t.innerHTML + '</span>'; t.classList.add('fx-rise'); });
  var waits = $$('.fx .fx-pic, .fx .fx-draw, .fx .fx-pop');
  waits.forEach(function (el) { el.classList.add('fx-wait'); });
  var queue = [], raf = 0;
  function flush() {
    raf = 0;
    queue.sort(function (a, b) { var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(); return (ra.top - rb.top) || (ra.left - rb.left); });
    queue.forEach(function (el, k) {
      el.style.setProperty('--i', Math.min(k, 8)); el.classList.add('is-in');
      setTimeout(function () { el.classList.remove('fx-rv', 'fx-wait', 'fx-rise', 'is-in'); el.style.removeProperty('--i'); }, 2600);
    });
    queue = [];
  }
  // картинка до появления срезана clip-path, линия сжата в 0: у них нет площади, и наблюдатель их не видит.
  // Поэтому за ними следит невидимая метка того же размера на том же месте.
  var probeOf = new Map();
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { var el = probeOf.get(e.target) || e.target; queue.push(el); io.unobserve(e.target); if (el !== e.target) e.target.remove(); } });
    if (queue.length && !raf) raf = requestAnimationFrame(flush);
  }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
  items.concat(rise).forEach(function (el) { io.observe(el); });
  waits.forEach(function (el) {
    var st = el.style, pr = document.createElement('i');
    pr.className = 'fx-probe'; pr.setAttribute('aria-hidden', 'true');
    pr.style.cssText = 'left:' + st.left + ';top:' + st.top + ';width:' + (st.width || el.offsetWidth + 'px') + ';height:' + (st.height || el.offsetHeight + 'px');
    el.parentNode.insertBefore(pr, el); probeOf.set(pr, el); io.observe(pr);
  });
})();
