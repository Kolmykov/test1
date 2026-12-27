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
  // Одинаковая маска телефона в заявке и анкете. Каретку привязываем к цифре.
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!t.matches('.fx-form input[name="tel"], .pg-anketa input[name="tel"]')) return;
    var original = t.value, pos = t.selectionStart;
    var digits = original.replace(/\D/g, ''), count = original.slice(0, pos).replace(/\D/g, '').length;
    if (digits[0] === '8') digits = '7' + digits.slice(1);
    if (digits && digits[0] !== '7') { digits = '7' + digits; count++; }
    digits = digits.slice(0, 11);
    var value = digits ? '+7' : '';
    [1, 4, 7, 9].forEach(function (start, j, bounds) {
      if (digits.length > start) value += (j < 2 ? ' ' : '-') + digits.slice(start, bounds[j + 1]);
    });
    if (value === original) return;
    t.value = value;
    if (pos === null || pos === original.length || !value) return;
    var cursor = 0;
    while (cursor < value.length && count > 0) {
      if (/\d/.test(value[cursor])) count--;
      cursor++;
    }
    if (e.inputType === 'deleteContentForward' && /[ -]/.test(value[cursor])) cursor++;
    t.setSelectionRange(cursor, cursor);
  }, true);

  var forms = $$('.fx-form');
  function chipsIn(f) { return $$('.fx-chip', f); }
  forms.forEach(function (f) {
    chipsIn(f).forEach(function (c) {
      c.addEventListener('click', function () { var on = !c.classList.contains('is-on'); c.classList.toggle('is-on', on); c.setAttribute('aria-pressed', on); });
    });
    var chk = $('.fx-check', f), cons = $('[data-n=consent__text]', f);
    var note = document.createElement('strong');
    note.id = 'consent-error';
    note.setAttribute('role','alert');
    note.hidden = true;
    if (cons && chk) {
      cons.appendChild(note);
      chk.setAttribute('aria-required','true');
      chk.setAttribute('aria-describedby',note.id);
    }
    function setChk(v) {
      if (chk.disabled) return;
      chk.setAttribute('aria-checked', v);
      chk.classList.remove('is-bad');
      chk.removeAttribute('aria-invalid');
      note.hidden = true;
      note.textContent = '';
    }
    // После подтверждения заявки следующий явный переход начинает новую.
    var label = $('.fx-submit [data-n=button__label]', f);
    var initialLabel = label && label.textContent;
    var initialTopics = chipsIn(f).filter(function (c) { return c.classList.contains('is-on'); });
    function newRequest() {
      if (!f.classList.contains('is-sent')) return;
      f.reset();
      f.classList.remove('is-sent');
      $$('input,textarea,.fx-chip,.fx-check,.fx-submit', f).forEach(function (x) { x.disabled = false; });
      if (label) label.textContent = initialLabel;
      if (chk) setChk(false);
      chipsIn(f).forEach(function (c) {
        var on = initialTopics.indexOf(c) >= 0;
        c.classList.toggle('is-on', on);
        c.setAttribute('aria-pressed', on);
      });
      var task = $('#f-msg', f);
      if (task) { task._suggested = ''; task.dispatchEvent(new Event('input',{bubbles:true})); }
    }
    document.addEventListener('click', function (ev) {
      if (ev.button || ev.ctrlKey || ev.metaKey || ev.altKey || ev.shiftKey) return;
      if (ev.target.closest('a[href="#zayavka"],[data-req-text],[data-calc-go],[data-case-go]')) newRequest();
    }, true);
    document.addEventListener('sps:question', newRequest);
    if (chk) chk.addEventListener('click', function () { setChk(chk.getAttribute('aria-checked') !== 'true'); });
    if (cons && chk) cons.addEventListener('click', function () { setChk(chk.getAttribute('aria-checked') !== 'true'); });
    var tel = $('input[name=tel]', f);
    if (tel) tel.addEventListener('input', function () {
      tel.removeAttribute('aria-invalid'); tel.parentNode.classList.remove('is-bad');
    });
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var btn = $('.fx-submit', f); if (btn.disabled) return;
      var ok = true;
      if (tel && tel.value.replace(/\D/g, '').length < 11) { ok = false; tel.parentNode.classList.add('is-bad'); tel.setAttribute('aria-invalid','true'); tel.focus(); tel.setCustomValidity('Нужен телефон: +7 и 10 цифр'); tel.reportValidity(); setTimeout(function () { tel.setCustomValidity(''); }, 0); }
      else if (chk && chk.getAttribute('aria-checked') !== 'true') { ok = false; chk.classList.add('is-bad'); chk.setAttribute('aria-invalid','true'); note.hidden = false; note.textContent = 'Для отправки нужно согласие'; chk.focus(); }
      if (!ok) return;
      var lab = $('[data-n=button__label]', btn); if (lab) lab.textContent = 'Заявка отправлена';
      btn.disabled = true; f.classList.add('is-sent');
      $$('input,textarea,.fx-chip,.fx-check', f).forEach(function (x) { x.disabled = true; });
    });
  });
  // кнопки «в заявку»: тема переносится в поле «Задача» и в темы
  function toRequest(text, chip) {
    var m = $('#f-msg');
    if (m && text && !m.disabled) {
      // Повторный расчёт обновляет свою часть. Сохраняем всё, что клиент написал сам.
      var draft = m.value, previous = m._suggested;
      var paragraphs = draft.split('\n'), pos = previous ? paragraphs.lastIndexOf(previous) : -1;
      m._suggested = text;
      if (pos !== -1) {
        paragraphs[pos] = text;
        m.value = paragraphs.join('\n');
      } else m.value = (draft ? draft + '\n\n' : '') + text;
      m.dispatchEvent(new Event('input', {bubbles:true}));
    }
    if (chip) $$('.fx-form .fx-chip').forEach(function (c) { if (clean(c.textContent) === chip) { c.classList.add('is-on'); c.setAttribute('aria-pressed', 'true'); } });
  }
  // Сохраняем вопрос только по явному переходу из чата к заявке.
  var field = $('#f-msg'), key = 'sps.question';
  document.addEventListener('sps:question',function(e){
    var question=e.detail;
    if (!question) return;
    if (field && !field.disabled) {
      if (!field.value.split('\n').includes(question)) {
        field.value += (field.value ? '\n\n' : '') + question;
        field.dispatchEvent(new Event('input',{bubbles:true}));
      }
      e.preventDefault();
    } else if (!field) {
      try {
        sessionStorage.setItem(key,JSON.stringify({text:question,at:Date.now()}));
        e.preventDefault();
      } catch (err) { /* Браузер запретил хранилище. Ссылка останется доступной. */ }
    }
  });
  if (field) {
    try {
      var pending = sessionStorage.getItem(key);
      if (pending) {
        sessionStorage.removeItem(key);
        var saved = JSON.parse(pending);
        if (location.hash === '#zayavka' && Date.now()-saved.at<60000 && typeof saved.text === 'string')
          document.dispatchEvent(new CustomEvent('sps:question',{detail:saved.text}));
      }
    } catch(err) { /* У обычной заявки нет зависимости от хранилища. */ }
  }
  $$('[data-req-text]').forEach(function (a) { a.addEventListener('click', function () { toRequest(a.dataset.reqText, ''); }); });

  // ---------- кейсы: стрелки листают, счётчик прокручивается ----------
  var data = $('#cases-data'), sec = $('.fx-cases');
  if (data && sec) {
    // на странице направления только его кейсы (data-tags), на главной все, кроме двух
    var all = JSON.parse(data.textContent), SKIP = [2, 8], TAGS = sec.getAttribute('data-tags');
    var list = TAGS ? all.filter(function (c) { return TAGS.split(',').indexOf(c.tag) >= 0; }) : all.filter(function (c, k) { return SKIP.indexOf(k) < 0; });
    var F = sec.getAttribute('data-first'), fc = F !== null ? all[+F] : null; /* 11.12: на подстранице первым её кейс */
    if (fc && list.indexOf(fc) > 0) { list.splice(list.indexOf(fc), 1); list.unshift(fc); }
    var i = 0, cnt = $('.fx-cnt', sec);
    var picture = $('[data-case-fig]', sec);
    function setCaseArt(item) {
      var key = all.indexOf(item);
      sec.setAttribute('data-case-k', key);
      if (!picture) return;
      var prev = $('.sps-object', picture), name = (picture.dataset.art || '').split(' ')[key];
      if (!prev || !name || prev.dataset.scene === name) return;
      var library = picture.querySelector('template.case-library');
      var next = library && library.content.querySelector('[data-scene="' + name + '"]');
      if (!next) return;
      prev.replaceWith(next);
      library.content.appendChild(prev);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches && next.animate)
        next.animate([{opacity:.35},{opacity:1}],{duration:230,easing:'ease-out'});
    }
    if (list.length) setCaseArt(list[0]);
    var CHIP = { podbor: 'Подбор персонала', prom: 'Подбор персонала', hr: 'HR-консалтинг' };
    function two(t) { var m = /^(.+?[.!?])\s+(.+)$/.exec(t || ''); return m ? esc(m[1]) + ' <span class="fx-soft">' + esc(m[2]) + '</span>' : esc(t || ''); }
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    // счётчик: «01» внутри окна прокрутки, « / 08» стоит
    /* 10.12 12:55: на странице направления первым стоял кейс подбора и счётчик «/ 05» из общей разметки:
       сразу показываем первый кейс своего направления и их число */
    var tot = $('span', cnt); if (TAGS && tot && list.length) tot.textContent = ' / ' + pad(list.length);
    var first = cnt.firstChild, rest = cnt.innerHTML.replace(/^[^<]*/, '');
    cnt.innerHTML = '<span class="fx-roll"><span>' + pad(1) + '</span></span>' + rest;
    var roll = $('.fx-roll', cnt);
    var shown = 1, tok = 0;
    /* 10.12 11:10 «когда много раз нажимаю, цифры не то показывают»: каждое нажатие начинает прокрутку заново
       от прошлого номера к новому, прежние анимации гасятся, в окне всегда две цифры, итог всегда верный */
    function setCnt(n, dir) {
      var from = shown; shown = n; var my = ++tok;
      roll.getAnimations && roll.getAnimations({ subtree: true }).forEach(function (x) { x.cancel(); });
      while (roll.firstChild) roll.removeChild(roll.firstChild);
      var old = document.createElement('span'), nw = document.createElement('span');
      old.textContent = pad(from); nw.textContent = pad(n);
      if (RM || !roll.animate || from === n) { roll.appendChild(nw); return; }
      if (dir > 0) { roll.appendChild(old); roll.appendChild(nw); } else { roll.appendChild(nw); roll.appendChild(old); }
      var h = old.offsetHeight, a = dir > 0 ? [0, -h] : [-h, 0];
      var anims = [old, nw].map(function (k) { return k.animate([{ transform: 'translateY(' + a[0] + 'px)' }, { transform: 'translateY(' + a[1] + 'px)' }], { duration: 700, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards' }); });
      Promise.all(anims.map(function (x) { return x.finished; })).then(function () {
        if (my !== tok) return; if (old.parentNode) roll.removeChild(old); anims.forEach(function (x) { x.cancel(); });
      }, function () {});
    }
    function fill() {
      var c = list[i];
      setCaseArt(c);
      if (TAGS) { var dd = c.ind || c.dir; $('.c-dir', sec).textContent = dd.charAt(0).toUpperCase() + dd.slice(1); }
      else $('.c-dir', sec).innerHTML = esc(c.dir) + (c.ind ? ' <span style="color:#5E6863">' + esc(c.ind) + '</span>' : '');
      $('.c-q', sec).textContent = c.q;
      $('.c-task', sec).innerHTML = two(c.task);
      $('.c-did', sec).innerHTML = two(c.did);
      $('.c-num', sec).textContent = c.measure ? c.num + ' ' + c.measure : c.num;
      $('.c-res', sec).textContent = c.summary || (c.measure ? c.res : c.unit + '. ' + c.res);
    }
    function show(dir) {
      fill();
      setCnt(i + 1, dir);
      if (!RM) { sec.classList.remove('is-swap'); void sec.offsetWidth; sec.classList.add('is-swap'); }
    }
    $('.fx-prev', sec).addEventListener('click', function () { i = (i + list.length - 1) % list.length; show(-1); });
    $('.fx-next', sec).addEventListener('click', function () { i = (i + 1) % list.length; show(1); });
    if (list.length) fill();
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
    // В калькуляторе после перехода с главной сохраняем выбранный срок.
    if (groups[3] && new URLSearchParams(location.search).get('period') === 'season') {
      $$('.fx-chip', groups[3]).forEach(function (choice) {
        var on = clean(choice.textContent) === 'Сезон';
        choice.classList.toggle('is-on', on);
        choice.setAttribute('aria-pressed', String(on));
      });
    }
    function pick(k) { var c = $('.fx-chip.is-on', groups[k]); return c ? clean(c.textContent) : ''; }
    function num(s) { var m = /\d+/.exec(s); return m ? +m[0] : 0; }
    function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
    function m(t) { return '<span style="font-weight:500">' + t + '</span>'; }
    var RATE = { 'Производство': 430, 'Склад': 410, 'Торговля': 380, 'Гостиница': 450 }, costTxt = '';
    function money(v) { if (v >= 1e6) { var x = v / 1e6; return [x >= 100 ? fmt(Math.round(x)) : String(Math.round(x * 10) / 10).replace('.', ','), 'млн']; } return [fmt(Math.round(v / 1000)), 'тыс.']; }
    function upd() {
      var per = Math.max(1, Math.min(999, parseInt(calc.value, 10) || 1));
      var sh = num(pick(1)) || 1, len = num(pick(2)) || 8;
      var ppl = per * sh, hrs = ppl * len * 30;
      $('#calc-people').textContent = fmt(ppl);
      $('#calc-people-u').innerHTML = plural(ppl, 'человек', 'человека', 'человек') + ' в' + NB + 'сутки: ' + m(sh + NB + plural(sh, 'смена', 'смены', 'смен')) + ' по' + NB + m(per + NB + plural(per, 'человеку', 'человека', 'человек'));
      $('#calc-hours').textContent = fmt(hrs);
      $('#calc-hours-u').innerHTML = plural(hrs, 'час', 'часа', 'часов') + ' в' + NB + 'месяц: ' + m(ppl + NB + plural(ppl, 'человек', 'человека', 'человек') + ' по' + NB + len + NB + plural(len, 'час', 'часа', 'часов') + ', 30' + NB + 'дней');
      /* 17.12 ставки Славы без НДС, от: ₽ за человеко-час по объекту */
      var rate = RATE[pick(0)] || RATE['Производство'], c = money(hrs * rate), ce = $('#calc-cost');
      if (ce) {
        ce.textContent = c[0];
        $('#calc-cost-scale').textContent = c[1] + NB + '₽';
        $('#calc-cost-u').innerHTML = 'в' + NB + 'месяц без' + NB + 'НДС по' + NB + 'ставке от' + NB + m(rate + NB + '₽ за' + NB + 'человеко-\u2060час');
        costTxt = c[0] + ' ' + c[1] + ' ₽';
      }
    }
    upd();
    calc.addEventListener('input', function () { calc.value = calc.value.replace(/\D/g, '').slice(0, 3); if (calc.value) upd(); });
    calc.addEventListener('blur', function () { if (!calc.value || +calc.value < 1) calc.value = 1; upd(); });
    var fld = calc.parentNode;
    $('.fx-minus', fld).addEventListener('click', function () { calc.value = Math.max(1, (parseInt(calc.value, 10) || 1) - 1); upd(); });
    $('.fx-plus', fld).addEventListener('click', function () { calc.value = Math.min(999, (parseInt(calc.value, 10) || 0) + 1); upd(); });
    var cg = $('[data-calc-go]');
    if (cg) cg.addEventListener('click', function () {
      var per = parseInt(calc.value, 10) || 1;
      var t = 'Расчёт смен: ' + pick(0).toLowerCase() + ', ' + per + ' ' + plural(per, 'человек', 'человека', 'человек') + ' на смену, ' + pick(1) + ' по ' + pick(2) + ', срок: ' + pick(3).toLowerCase() + '. Получилось ' + clean($('#calc-people').textContent) + ' ' + plural(per * (num(pick(1)) || 1), 'человек', 'человека', 'человек') + ' в сутки и ' + clean($('#calc-hours').textContent) + ' ч в месяц' + (costTxt ? ', ориентир стоимости ' + costTxt + ' в месяц без НДС' : '') + '.';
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
      $('#pb-cost-scale').textContent = '';
      if (cs === 'Более 5') { cN.textContent = '—'; cU.innerHTML = pm('Назовём в' + NB + 'предложении') + ': для команды считаем отдельно'; lastCost = ''; }
      else if (z < 10000) { cN.textContent = '—'; cU.innerHTML = pm('Укажите зарплату') + ': покажем вилку стоимости'; lastCost = ''; }
      else {
        var lo = r5k(z * 1.0 * n), hi = r5k(z * 12 * 0.1 * n)   /* 17.12: от месячной зарплаты до 10% годовой */, mln = hi >= 1e6;
        // Если обе границы округлились в одну, показываем точную вилку в тысячах.
        if (lo === hi) { lo = z * n; hi = Math.round(lo * 1.2); }
        var f = function (v) { return mln ? String(Math.round(v / 1e5) / 10).replace('.', ',') : pfmt(v / 1000).replace('.', ','); };
        cN.textContent = f(lo) + '–' + f(hi);
        $('#pb-cost-scale').textContent = (mln ? 'млн' : 'тыс.') + NB + '₽';
        cU.innerHTML = 'за' + NB + 'проект при зарплате ' + pm(pfmt(z) + NB + '₽');
        lastCost = f(lo) + '–' + f(hi) + ' ' + (mln ? 'млн' : 'тыс.') + ' ₽';
      }
    }
    pg.forEach(function (g) {
      $$('.fx-chip', g).forEach(function (c) {
        c.addEventListener('click', function () { $$('.fx-chip', g).forEach(function (o) { o.classList.toggle('is-on', o === c); o.setAttribute('aria-pressed', o === c); }); pupd(); });
      });
    });
    sal.addEventListener('input', function () { var d = sal.value.replace(/\D/g, '').slice(0, 7); sal.value = d ? pfmt(+d) : ''; pupd(); });
    pupd();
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

  // Кнопка чата уступает место карточкам, калькулятору и полям форм только в нижней полосе экрана.
  var root = document.documentElement;
  var both = '.fx-form, .pg-anketa .pg-fs__f, .pg-anketa .pg-send, #raschet.sp-est .es-layout, #kejsy .fx-case';
  var narrow = '#footer .m-fg, #footer .m-fc, .fx-dir__head, .fx-mrows, .pg-faq, .svc-deck, .wk-grid, .sb-people, .research-choices, .benefits-list, .sb-route__list, .pg-roles, #obyazannosti .work-inner';
  var controls = $$(root.classList.contains('is-m') ? both + ', ' + narrow : both);
  if (bot && controls.length && 'IntersectionObserver' in window) {
    var controlView;
    function watchControls() {
      if (controlView) controlView.disconnect();
      var visible = new Set();
      controlView = new IntersectionObserver(function (entries) {
        entries.forEach(function (item) {
          if (item.isIntersecting) visible.add(item.target);
          else visible.delete(item.target);
        });
        root.classList.toggle('over-controls', visible.size > 0);
      }, {rootMargin: '-' + Math.max(0, innerHeight - (root.classList.contains('is-m') ? 152 : 100)) + 'px 0px 0px 0px'});
      controls.forEach(function (el) { controlView.observe(el); });
    }
    // Меню подвала создаётся в m.js после fx.js.
    if (root.classList.contains('is-m')) document.addEventListener('DOMContentLoaded', function () {
      controls = $$(both + ', ' + narrow);
      watchControls();
    });
    else watchControls();
    addEventListener('resize', watchControls);
  }

  // ---------- движение: блоки появляются один раз, когда видны ----------
  if (RM || !('IntersectionObserver' in window)) return;
  var DEEP = /^(row|tasks__grid|guarantees|economy|steps|duties|duties__list|news__list|vacancy__list|calc__form|calc__group|calc__result|calc__head|calc__stats|calc__cost|footer__box|sectors__pills|kuda__objects|case__head|task__text|task|fx-form)$/;
  var items = [];
  function collect(el) {
    Array.prototype.forEach.call(el.children, function (c) {
      var n = c.getAttribute('data-n') || (c.classList.contains('fx-form') ? 'fx-form' : '');
      if (c.classList.contains('fx-pic') || c.classList.contains('fx-draw') || c.classList.contains('fx-pop') || c.classList.contains('fx-drift') || c.classList.contains('fx__bleed') || c.classList.contains('sb-own')) return;
      if (n === 'chapter__title') return;
      if (DEEP.test(n) || c.classList.contains('fx-dirs') || c.classList.contains('fx-case__steps')) { collect(c); return; }
      if (c.classList.contains('fx-case')) { collect(c); return; }
      items.push(c);
    });
  }
  $$('.fx > .fx__c').forEach(collect);
  $$('.fx-mq').forEach(function (m) { items.push(m); });
  // При входе по ссылке на заявку поля и заголовок должны быть видны сразу.
  function needsReveal(el) { return location.hash !== '#zayavka' || !el.closest('#zayavka'); }
  items = items.filter(needsReveal);
  items.forEach(function (el) { el.classList.add('fx-rv'); });
  // глава поднимается из-под строки
  var rise = $$('.fx [data-n=chapter__title]').filter(needsReveal);
  rise.forEach(function (t) { t.innerHTML = '<span>' + t.innerHTML + '</span>'; t.classList.add('fx-rise'); });
  var waits = $$('.fx .fx-pic:not([data-case-fig]), .fx .fx-draw, .fx .fx-pop').filter(needsReveal);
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
  function seen(es, obs) {
    es.forEach(function (e) { if (e.isIntersecting) { var el = probeOf.get(e.target) || e.target; queue.push(el); obs.unobserve(e.target); if (el !== e.target) e.target.remove(); } });
    if (queue.length && !raf) raf = requestAnimationFrame(flush);
  }
  var io = new IntersectionObserver(seen, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
  /* 10.12 12:58: высокий блок (анкета целиком) не набирал 8% площади на первом экране и стоял пустым.
     Блок выше полэкрана появляется, как только его верх вошёл в экран */
  var ioTall = new IntersectionObserver(seen, { rootMargin: '0px 0px -6% 0px', threshold: 0 });
  items.concat(rise).forEach(function (el) { (el.getBoundingClientRect().height > innerHeight * 0.5 ? ioTall : io).observe(el); });
  waits.forEach(function (el) {
    var st = el.style, pr = document.createElement('i');
    pr.className = 'fx-probe'; pr.setAttribute('aria-hidden', 'true');
    pr.style.cssText = 'left:' + st.left + ';top:' + st.top + ';width:' + (st.width || el.offsetWidth + 'px') + ';height:' + (st.height || el.offsetHeight + 'px');
    el.parentNode.insertBefore(pr, el); probeOf.set(pr, el); io.observe(pr);
  });
})();

// ---------- 10.12 раскадровка Figma 628:1303 ----------
(function () {
  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // 2. Наведение на закрытый пункт «Направлений» показывает сцену направления (240 мс), клик открывает как раньше
  $$('.fx-dirs').forEach(function (box) {
    var sec = box.closest('.fx'), fig = sec && sec.querySelector('.fx-dirs__img'); if (!fig) return;
    var rows = $$('.fx-dir', box), imgs = $$('img', fig);
    function peek(i) {
      imgs.forEach(function (im, j) { im.classList.toggle('is-peek', j === i); });
      fig.classList.toggle('is-peeking', i >= 0);
    }
    rows.forEach(function (r, i) {
      var h = r.querySelector('.fx-dir__head'); if (!h || !imgs[i]) return;
      function on() { if (imgs[i].loading === 'lazy') imgs[i].loading = 'eager'; peek(r.classList.contains('is-open') ? -1 : i); }
      h.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') on(); });
      h.addEventListener('focus', function () { if (h.matches(':focus-visible')) on(); });
      h.addEventListener('blur', function () { peek(-1); });
      h.addEventListener('click', function () { peek(-1); });
    });
    box.addEventListener('pointerleave', function () { peek(-1); });
  });

  // 1. Лист «Сезона» наезжает на «Направления»: они стоят, уменьшаются до 96% и темнеют до 8%
  var napr = document.getElementById('napravleniya'), sheet = napr && napr.nextElementSibling;
  return; // 10.12 10:05: заменено общим блоком «листы-разделы» ниже
  var after = sheet.nextElementSibling;
  document.documentElement.classList.add('fx-stack');
  napr.classList.add('fx-stack__under'); sheet.classList.add('fx-stack__sheet'); if (after) after.classList.add('fx-stack__next');
  var raf = 0;
  function z() { return parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--z')) || 1; }
  function upd() {
    raf = 0;
    var k = z(), vh = innerHeight, top = sheet.getBoundingClientRect().top;
    var H = (parseFloat(napr.style.height) || 984) * k, S0 = Math.min(vh, H);
    var t = Math.min(Math.max(S0 - top, 0), S0), p = t / S0;
    if (p <= 0) { napr.style.transform = ''; napr.style.setProperty('--shade', 0); return; }
    napr.style.transform = 'translateY(' + (t / k) + 'px) scale(' + (1 - 0.04 * p) + ')';
    napr.style.setProperty('--shade', (0.08 * p).toFixed(3));
  }
  addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
  addEventListener('resize', upd); upd();
})();

// ---------- 10.12 «Куда выводим»: направления по очереди становятся чёрными при скролле (Figma 633:1641) ----------
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var cloud = document.querySelector('.fx-cloud'); if (!cloud) return;
  var ws = Array.prototype.slice.call(cloud.querySelectorAll('.fx-cloud__w')), n = ws.length, raf = 0;
  function upd() {
    raf = 0;
    var vh = innerHeight, top = cloud.getBoundingClientRect().top;
    var p = Math.min(Math.max((0.85 * vh - top) / (0.5 * vh), 0), 1), L = p * n;
    ws.forEach(function (w, k) {
      var o;
      if (L >= k + 1) o = 1; else if (L > k) o = 0.4 + 0.6 * (L - k); else o = Math.max(0.18, 0.4 - 0.12 * (k - L));
      w.style.color = o >= 1 ? '' : 'rgba(5,20,15,' + o.toFixed(3) + ')';
    });
  }
  addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
  addEventListener('resize', upd); upd();
})();

/* 10.12 09:45 «Кейсы»: заголовок кейса по ширине текста, правый край на правой линии (Figma 367:47) */
(function(){ document.querySelectorAll('.fx-cq-r').forEach(function(el){
  function hug(){ el.style.width='644px'; var H=el.offsetHeight, lo=200, hi=644;
    while(lo<hi){ var m=(lo+hi)>>1; el.style.width=m+'px'; if(el.offsetHeight<=H) hi=m; else lo=m+1; }
    el.style.width=lo+'px'; }
  hug(); new MutationObserver(hug).observe(el,{childList:true,characterData:true,subtree:true});
  if(document.fonts) document.fonts.ready.then(hug); }); })();

/* 10.12 10:05 Вова: «почему только 1 наезжающий блок? он не должен быть белым, он должен быть разделом».
   Листом наезжает сам цветной раздел: серая панель «Сезона» и зелёная «Заявка» на каждой странице.
   Раздел под листом стоит на месте, уменьшается до 96% и темнеет до 8%. Без белой подложки. */
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var pairs = [];
  function add(sheetSec, sheetEl) {
    if (!sheetSec) return;
    var under = sheetSec.previousElementSibling;
    while (under && under.tagName !== 'SECTION') under = under.previousElementSibling;
    if (!under) return;
    var after = sheetSec.nextElementSibling;
    if (!after && sheetSec.parentElement) after = sheetSec.parentElement.nextElementSibling;
    under.classList.add('fx-stack__under'); sheetSec.classList.add('fx-stack__sheet');
    if (after) after.classList.add('fx-stack__next');
    pairs.push({ under: under, sheet: sheetEl || sheetSec, H: 0, k: 1 });
  }
  var sez = document.getElementById('sezon');
  if (sez) add(sez); /* 10.12 10:41 лист = сам раздел сезона */
  /* 10.12 10:52 «заявка накладывается, новости нет. Нужно проверить все»: на главной наезжает каждый раздел после «Направлений», и подвал */
  if (document.getElementById('gorod')) {
    ['kejsy', 'cifry', 'novosti', 'vakansii'].forEach(function (id) { add(document.getElementById(id)); });
    var ft = document.getElementById('footer'), vk = document.getElementById('vakansii');
    if (ft && vk) { ft.classList.add('fx-stack__sheet'); vk.classList.add('fx-stack__under'); pairs.push({ under: vk, sheet: ft, H: 0, k: 1 }); }
  }
  /* 10.12 11:21 разделы 02–09: так же, как на главной, наезжает каждый раздел после первого экрана и подвал на заявку */
  var pgm = document.querySelector('.pg-main');
  if (pgm) {
    [].slice.call(pgm.children).forEach(function (s, k) { if (k > 0 && s.tagName === 'SECTION' && s.id !== 'zayavka') add(s); });
  }
  add(document.getElementById('zayavka'));
  if (pgm) {
    var ft2 = document.getElementById('footer'), zv = document.getElementById('zayavka') || (pgm.lastElementChild && pgm.lastElementChild.tagName === 'SECTION' ? pgm.lastElementChild : null); /* анкета: заявки нет, подвал наезжает на последний лист */
    if (ft2 && zv) { ft2.classList.add('fx-stack__sheet'); zv.classList.add('fx-stack__under'); pairs.push({ under: zv, sheet: ft2, H: 0, k: 1 }); }
  }
  if (!pairs.length) return;
  document.documentElement.classList.add('fx-stack');
  if (document.documentElement.classList.contains('is-m')) return;
  var raf = 0;
  function measure() {
    pairs.forEach(function (q) {
      q.under.style.transform = '';
      var h = q.under.getBoundingClientRect().height;
      q.H = h; q.k = q.under.offsetHeight ? h / q.under.offsetHeight : 1;
    });
  }
  function upd() {
    raf = 0; var vh = innerHeight;
    pairs.forEach(function (q) {
      var top = q.sheet.getBoundingClientRect().top, S0 = Math.min(vh * 0.5, q.H); /* 10.12 10:56 «слишком рано идёт наезд»: раздел докручивается до конца, лист закрывает его с середины экрана */
      var t = Math.min(Math.max(S0 - top, 0), S0), p = S0 ? t / S0 : 0;
      if (p <= 0) { q.under.style.transform = ''; q.under.style.setProperty('--shade', 0); return; }
      q.under.style.transform = 'translateY(' + (t / q.k) + 'px) scale(' + (1 - 0.04 * p) + ')';
      q.under.style.setProperty('--shade', (0.08 * p).toFixed(3));
    });
  }
  addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
  addEventListener('resize', function () { measure(); upd(); });
  addEventListener('load', function () { measure(); upd(); });
  measure(); upd();
})();
/* 10.12 10:45 окно помощи как на exactly.ai: приветствие, две карточки, «развернуть», чат по кнопке «Задать вопрос». */
(function () {
  var bot = document.getElementById('bot'); if (!bot) return;
  var win = bot.querySelector('.bot__win'), open = bot.querySelector('.bot__open'), x = bot.querySelector('.bot__x');
  var inp = bot.querySelector('.bot__in input'); if (!win || !open || !x) return;
  var lg = document.querySelector('.hdr .logo svg');
  var bar = document.createElement('div'); bar.className = 'bot__bar';
  bar.innerHTML = '<button class="bot__ic bot__back" type="button" aria-label="Назад"><svg viewBox="0 0 20 20"><path d="M12 4l-6 6 6 6"/></svg></button>' +
    '<span class="bot__logo" aria-hidden="true"></span><b class="bot__title">Помощник SPS</b>' +
    '<button class="bot__ic bot__wide" type="button" aria-label="Развернуть окно"><svg class="i-out" viewBox="0 0 20 20"><path d="M12 3h5v5M17 3l-5 5M8 17H3v-5M3 17l5-5"/></svg><svg class="i-in" viewBox="0 0 20 20"><path d="M16 9h-5V4M11 9l6-6M4 11h5v5M9 11l-6 6"/></svg></button>' +
    '<button class="bot__ic bot__close" type="button" aria-label="Закрыть"><svg viewBox="0 0 20 20"><path d="M5 5l10 10M15 5L5 15"/></svg></button>';
  if (lg) bar.querySelector('.bot__logo').appendChild(lg.cloneNode(true));
  var home = document.createElement('div'); home.className = 'bot__home';
  home.innerHTML = '<p class="bot__hi"><span>Здравствуйте</span>Чем можем помочь?</p>' +
    '<button class="bot__card bot__ask" type="button"><span><b>Задать вопрос</b><small>Отвечаем сразу, сложное передаём менеджеру</small></span><svg class="i-chat" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-6l-4 3v-3H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/></svg></button>' +
    '<a class="bot__card bot__req" href="' + (document.getElementById('zayavka') ? '#zayavka' : 'index.html#zayavka') + '"><span><b>Оставить заявку</b><small>Перезвоним за 30 минут в рабочее время</small></span><svg class="i-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 5h6v6M19 5l-8 8M17 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h4"/></svg></a>';
  win.insertBefore(home, win.firstChild); win.insertBefore(bar, win.firstChild);
  var wide = bar.querySelector('.bot__wide');
  function chat(on) { win.classList.toggle('is-chat', on); if (on && inp) inp.focus(); }
  var ask = home.querySelector('.bot__ask');
  function greeting() { chat(false); ask.focus({preventScroll:true}); }
  open.addEventListener('click', greeting);
  function closeChat() {
    x.click();
    // На телефоне кнопка становится видимой только после снятия блокировки страницы.
    if (document.documentElement.classList.contains('is-m')) requestAnimationFrame(function () {
      if (win.hidden) open.focus({preventScroll:true});
    });
  }
  bar.querySelector('.bot__close').addEventListener('click', closeChat);
  bar.querySelector('.bot__back').addEventListener('click', greeting);
  wide.addEventListener('click', function () { var on = win.classList.toggle('is-wide'); wide.setAttribute('aria-label', on ? 'Свернуть окно' : 'Развернуть окно'); });
  home.querySelector('.bot__ask').addEventListener('click', function () { chat(true); });
  home.querySelector('.bot__req').addEventListener('click', function () { x.click(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !win.hidden) closeChat(); });
})();
/* 10.12 10:58 переписка помощника как на exactly.ai: знак SPS в шапке, у сообщений помощника имя и время, кнопка отправки внутри поля. */
(function () {
  var bot = document.getElementById('bot'); if (!bot) return;
  var bar = bot.querySelector('.bot__bar'), log = bot.querySelector('.bot__log'), form = bot.querySelector('.bot__in');
  var inp = form && form.querySelector('input'), send = form && form.querySelector('button[type=submit]');
  if (!bar || !log || !form || !inp || !send) return;
  var DOTS = '<svg viewBox="0 0 93 38" aria-hidden="true"><circle cx="9.96" cy="27.69" r="9.96"/><circle cx="37.85" cy="23.81" r="13.85"/><circle cx="74.17" cy="18.91" r="18.69"/></svg>';
  var ava = document.createElement('span'); ava.className = 'bot__ava'; ava.setAttribute('aria-hidden', 'true'); ava.innerHTML = DOTS;
  var back = bar.querySelector('.bot__back'); bar.insertBefore(ava, back ? back.nextSibling : bar.firstChild);
  var t = bar.querySelector('.bot__title'); if (t) t.innerHTML = 'Помощник SPS<small>Отвечает сразу</small>';
  send.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 16V4M5 9l5-5 5 5"/></svg>';
  function upd() { form.classList.toggle('has-text', !!inp.value.trim()); }
  inp.addEventListener('input', upd); form.addEventListener('submit', function () { setTimeout(upd, 0); });
  form.addEventListener('click', function (e) { if (e.target === form) inp.focus(); });
  function hm() { var d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function wrap(n) {
    var g = document.createElement('div'); g.className = 'bot__grp'; log.insertBefore(g, n);
    g.innerHTML = '<span class="bot__who"><span class="bot__ava" aria-hidden="true">' + DOTS + '</span>Помощник SPS</span>';
    g.appendChild(n);
    var tm = document.createElement('time'); tm.className = 'bot__time'; tm.textContent = hm(); g.appendChild(tm);
  }
  Array.prototype.slice.call(log.children).forEach(function (n) { if (n.classList.contains('bot__msg--bot')) wrap(n); });
  // Колесо над помощником не двигает городок. Масштаб браузера доступен.
  var win = bot.querySelector('.bot__win');
  win.addEventListener('wheel',function(e){if(!e.ctrlKey && !e.metaKey)e.preventDefault();},{passive:false});
  var nav = document.createElement('div');
  nav.className = 'bot__pages';
  nav.innerHTML = '<button type="button">Все вопросы</button>'+
    '<button type="button" aria-label="Предыдущая страница"><svg viewBox="0 0 20 20"><path d="M12 4l-6 6 6 6"/></svg></button>'+
    '<span aria-live="polite"></span>'+
    '<button type="button" aria-label="Следующая страница"><svg viewBox="0 0 20 20"><path d="M8 4l6 6-6 6"/></svg></button>';
  win.insertBefore(nav, form);
  var topics=nav.children[0], prev=nav.children[1], info=nav.children[2], next=nav.children[3];
  var pages=[], current=0, dirty=true, recent=true, pending=0;
  function display(i){
    if(!pages.length)return;
    current=Math.max(0,Math.min(i,pages.length-1));
    Array.from(log.children).forEach(function(n){n.hidden=pages[current].indexOf(n)<0;});
    var quick=log.querySelector('.bot__quick');
    if(!quick.hidden)Array.from(quick.children).forEach(function(n){n.hidden=pages[current].indexOf(n)<0;});
    nav.hidden=pages.length===1;
    topics.textContent=quick.hidden?'Все вопросы':'К ответу';
    topics.style.visibility=quick.hidden||pages[pages.length-1].indexOf(quick)<0?'visible':'hidden';
    prev.disabled=current===0; next.disabled=current===pages.length-1;
    info.textContent=(current+1)+' / '+pages.length;
  }
  topics.onclick=function(){display(log.querySelector('.bot__quick').hidden?0:pages.length-1);};
  prev.onclick=function(){display(current-1);};
  next.onclick=function(){display(current+1);};
  function layout(){
    pending=0;
    if(!dirty||!log.clientHeight)return;
    var quick=log.querySelector('.bot__quick');
    if(!quick)return;
    dirty=false;
    var wanted=pages[current]&&pages[current][0],tail=recent||current===pages.length-1;
    var first=recent&&!log.querySelector('.bot__msg--me');
    recent=false;
    nav.hidden=false;
    var nodes=Array.from(log.children).filter(function(n){return n!==quick;});
    // Измеряем только видимое окно. Длинный текст делим на страницы по границам слов.
    observer.disconnect();
    log.querySelectorAll('[data-part]').forEach(function(n){n.remove();});
    nodes=nodes.filter(function(n){return !n.hasAttribute('data-part');});
    nodes.forEach(function(n){n.hidden=true;});
    var buttons=Array.from(quick.children);
    if(nodes.length===1){
      nav.hidden=true;nodes[0].hidden=false;quick.hidden=false;
      buttons.forEach(function(n){n.hidden=false;});
      if(fits()){
        pages=[[nodes[0],quick].concat(buttons)];
        observer.observe(log,{childList:true});display(0);return;
      }
      nav.hidden=false;nodes[0].hidden=true;
    }
    buttons.forEach(function(n){n.hidden=true;});
    var group=[];
    pages=[];
    function closePage(){
      if(group.length)pages.push(group);
      group.forEach(function(n){n.hidden=true;});group=[];
    }
    function fits(){return log.scrollHeight<=log.clientHeight+1;}
    // Убираем необходимость прокрутки даже при большом масштабе и длинном вопросе.
    function message(n){
      n.hidden=false;
      if(!fits()&&group.length){closePage();}
      if(fits()){group.push(n);return;}
      n.hidden=true;
      var bubble=n.querySelector('.bot__msg')||n;
      var rest=bubble.firstChild.textContent, link=bubble.querySelector('a');
      while(rest.length){
        var part=bubble.cloneNode(false);
        part.dataset.part='';part.hidden=false;
        log.insertBefore(part,n);
        var lo=1,hi=rest.length;
        while(lo<hi){
          var mid=Math.ceil((hi+lo)/2);
          part.textContent=rest.slice(0,mid);
          if(fits())lo=mid;else hi=mid-1;
        }
        if(lo<rest.length){
          var end=Math.max(rest.lastIndexOf(' ',lo),rest.lastIndexOf('\u00a0',lo));
          if(end>lo*.55)lo=end+1;
          if(lo>1&&/[\uD800-\uDBFF]/.test(rest[lo-1]))lo--;
        }
        part.textContent=rest.slice(0,lo);rest=rest.slice(lo);group.push(part);
        if(rest)closePage();
      }
      if(link){
        var more=link.cloneNode(true);more.dataset.part='';log.insertBefore(more,n);
        if(!fits())closePage();
        group.push(more);
      }
    }
    quick.hidden=true;
    if(nodes[0])message(nodes[0]);
    quick.hidden=false;group.push(quick);
    buttons.forEach(function(b){
      b.hidden=false;
      if(!fits()){
        b.hidden=true;
        if(group.length===2&&group[1]===quick)group.pop();
        closePage();quick.hidden=false;group.push(quick);b.hidden=false;
      }
      group.push(b);
    });
    closePage();
    nodes.slice(1).forEach(function(n){
      if(n.classList.contains('bot__msg--me'))closePage();
      message(n);
    });
    closePage();
    observer.observe(log,{childList:true});
    var keep=pages.findIndex(function(page){return page.indexOf(wanted)>=0;});
    display(first?0:tail?pages.length-1:Math.max(0,keep));
  }
  function queue(){
    dirty=true;
    if(!pending)pending=requestAnimationFrame(layout);
  }
  var observer=new MutationObserver(function(ms){
    ms.forEach(function(m){Array.from(m.addedNodes).forEach(function(n){
      if(n.nodeType===1&&n.parentNode===log&&n.classList.contains('bot__msg--bot'))wrap(n);
    });});
    recent=true;queue();
  });
  observer.observe(log,{childList:true});
  new ResizeObserver(queue).observe(win);
  // В мобильном браузере экранная клавиатура может уменьшать только видимую область.
  if(window.visualViewport){
    var viewport=window.visualViewport;
    function fitKeyboard(){
      if(viewport.scale!==1)return;
      if(innerWidth<900 && !win.hidden && innerHeight-viewport.height>90){
        win.style.height=Math.floor(viewport.height)+'px';
        win.style.top=Math.round(viewport.offsetTop)+'px';
      }else{
        win.style.removeProperty('height');
        win.style.removeProperty('top');
      }
    }
    viewport.addEventListener('resize',fitKeyboard);
    viewport.addEventListener('scroll',fitKeyboard);
    new MutationObserver(fitKeyboard).observe(win,{attributes:true,attributeFilter:['hidden']});
  }
  win.querySelector('.bot__ask').addEventListener('click',function(){recent=true;queue();});
  document.fonts.ready.then(queue);
})();

/* 10.12 11:21 разделы 02–09: комната «было → стало» при прокрутке и линия этапов (gen/build.py) */
(function () {
  if (!document.querySelector('.pg-main')) return;
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var stage = document.querySelector('.pg-stage'), steps = [].slice.call(document.querySelectorAll('.pg-steps'));
  if (RM) {
    if (stage) stage.style.setProperty('--p', 1);
    steps.forEach(function (s) { s.style.setProperty('--d', 1); [].forEach.call(s.children, function (li) { li.classList.add('is-on'); }); });
    return;
  }
  function ss(a, b, x) { var t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); }
  var raf = 0;
  function upd() {
    raf = 0; var vh = innerHeight, y = scrollY;
    if (stage) {
      /* первая прокрутка превращает «было» в «стало»: к 60% экрана комната уже зелёная */
      var p = ss(0.05, 0.6, y / vh), m = stage.classList;
      var s0 = m.contains('pg-stage--close') ? 1.35 : 1;
      var s = m.contains('pg-stage--zoom') ? 1 + 0.1 * ss(0, 1.2, y / vh) : s0 * (1.04 - 0.04 * p);
      stage.style.setProperty('--p', p.toFixed(3));
      stage.style.setProperty('--s', s.toFixed(4));
    }
    steps.forEach(function (el) {
      var r = el.getBoundingClientRect();
      var d = ss(0, 1, (vh * 0.85 - r.top) / (vh * 0.55));
      el.style.setProperty('--d', d.toFixed(3));
      var W = r.width;
      [].forEach.call(el.children, function (li) {
        var x = (li.getBoundingClientRect().left - r.left) / W;
        li.classList.toggle('is-on', d > 0.001 && d >= x);
      });
    });
  }
  addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
  addEventListener('resize', upd);
  upd();
})();

// ---------- 10.12 11:58 своя анкета соискателя (anketa.html) ----------
(function () {
  var f = document.querySelector('.pg-anketa'); if (!f) return;
  var done = document.querySelector('.pg-done');
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var NAMES = { job: 'Место работы', edu: 'Место обучения', add: 'Место обучения' };
  function renum(box) {
    $$('.pg-entry', box).forEach(function (e, k) { var h = e.querySelector('.pg-entry__h span'); if (h) h.textContent = NAMES[box.dataset.entries] + ' ' + (k + 1); });
  }
  var seq = 1;
  function addEntry(btn) {
    var box = btn.parentNode, first = box.querySelector('.pg-entry'), e = first.cloneNode(true), n = ++seq;
    $$('input,textarea', e).forEach(function (i) { i.value = ''; i.classList.remove('is-bad'); i.id += '-' + n; i.name += '_' + n; });
    $$('label[for]', e).forEach(function (l) { l.htmlFor += '-' + n; });
    $$('[id^="l-"]', e).forEach(function (p) { p.id += '-' + n; });
    $$('[aria-labelledby^="l-"]', e).forEach(function (g) { g.setAttribute('aria-labelledby', g.getAttribute('aria-labelledby') + '-' + n); });
    $$('.pg-chip', e).forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
    var h = document.createElement('div'); h.className = 'pg-entry__h';
    h.innerHTML = '<span></span><button class="pg-entry__x" type="button">Убрать</button>';
    e.insertBefore(h, e.firstChild); box.insertBefore(e, btn); renum(box);
    var inp = e.querySelector('input'); if (inp) inp.focus({ preventScroll: true });
  }
  f.addEventListener('click', function (ev) {
    var c = ev.target.closest('.pg-chip');
    if (c) { var on = c.getAttribute('aria-pressed') !== 'true'; $$('.pg-chip', c.parentNode).forEach(function (o) { o.setAttribute('aria-pressed', 'false'); }); c.setAttribute('aria-pressed', on ? 'true' : 'false'); return; }
    var a = ev.target.closest('.pg-add'); if (a) { addEntry(a); return; }
    var x = ev.target.closest('.pg-entry__x'); if (x) { var box = x.closest('.pg-fs__f'); x.closest('.pg-entry').remove(); renum(box); }
  });
  // маски: телефон как в заявке, даты цифрами с точками, зарплата с пробелами
  function digits(v, n) { return v.replace(/\D/g, '').slice(0, n); }
  f.addEventListener('input', function (ev) {
    var i = ev.target; i.classList.remove('is-bad');
    var nm = i.name.replace(/_\d+$/, '');
    if (nm === 'tel') {
      i.removeAttribute('aria-invalid');
    } else if (nm === 'birth') {
      var b = digits(i.value, 8); i.value = b.replace(/^(\d{2})(\d{1,2})?(\d{1,4})?$/, function (m, a, c, e) { return a + (c ? '.' + c : '') + (e ? '.' + e : ''); });
    } else if (/_(from|to)$/.test(nm)) {
      var q = digits(i.value, 6); i.value = q.length > 2 ? q.slice(0, 2) + '.' + q.slice(2) : q;
    } else if (nm === 'pay') {
      var p = digits(i.value, 7); i.value = p ? (+p).toLocaleString('ru-RU').replace(/\s/g, ' ') : '';
    }
    if (i.tagName === 'TEXTAREA') { i.style.height = 'auto'; i.style.height = i.scrollHeight + 'px'; }
    if (i.type === 'checkbox') i.closest('.pg-check').classList.remove('is-bad');
    var err = f.querySelector('.pg-send__err'); if (err) err.hidden = true;
  });
  f.addEventListener('change', function (ev) { if (ev.target.type === 'checkbox') ev.target.closest('.pg-check').classList.remove('is-bad'); });
  // строка вакансии на главной открывает анкету с этой вакансией
  try { var v = new URLSearchParams(location.search).get('v'); if (v) f.querySelector('[name=vac]').value = v.slice(0, 120); } catch (e) {}
  f.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var bad = [], fio = f.querySelector('[name=fio]'), tel = f.querySelector('[name=tel]'), ok = f.querySelector('[name=ok]');
    if (!fio.value.trim()) bad.push(fio);
    if (tel.value.replace(/\D/g, '').length < 11) bad.push(tel);
    bad.forEach(function (i) { i.classList.add('is-bad'); });
    if (!ok.checked) { ok.closest('.pg-check').classList.add('is-bad'); bad.push(ok); }
    var err = f.querySelector('.pg-send__err');
    if (bad.length) { err.hidden = false; bad[0].focus(); return; }
    f.hidden = true; done.hidden = false; f.closest('.pg-anketa-grid').classList.add('is-sent');
    var y = done.getBoundingClientRect().top + scrollY - 120; scrollTo({ top: Math.max(0, y), behavior: 'instant' }); done.focus({ preventScroll: true });
  });
})();
// оглавление анкеты: подсвечен блок, который сейчас читают
(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll('.pg-anav__a')); if (!links.length) return;
  var blocks = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
  var raf = 0;
  function upd() {
    raf = 0; var line = innerHeight * 0.4, k = 0;
    blocks.forEach(function (b, i) { if (b && b.getBoundingClientRect().top < line) k = i; });
    links.forEach(function (a, i) { a.classList.toggle('is-on', i === k); if (i === k) a.setAttribute('aria-current', 'step'); else a.removeAttribute('aria-current'); });
  }
  addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
  addEventListener('resize', upd); upd();
})();

/* ===== 11.12 18:00 без линий: плитки появляются по одной, карточки и картинки плывут ===== */
(function () {
  var own = [].slice.call(document.querySelectorAll('.sb-own'));
  // эксперты: выбор имени показывает карточку
  [].forEach.call(document.querySelectorAll('.sb-people'), function (p) {
    var tabs = [].slice.call(p.querySelectorAll('.sb-who')), cards = [].slice.call(p.querySelectorAll('.sb-ex'));
    function pick(k, focus) {
      tabs.forEach(function (t, j) { t.setAttribute('aria-selected', j === k ? 'true' : 'false'); t.tabIndex = j === k ? 0 : -1; });
      cards.forEach(function (c, j) { c.hidden = j !== k; c.classList.toggle('is-on', j === k); });
      if (focus) tabs[k].focus();
    }
    tabs.forEach(function (t, k) {
      t.addEventListener('click', function () { pick(k); });
      t.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
        if (d) { e.preventDefault(); pick((k + d + tabs.length) % tabs.length, true); } else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); pick(e.key === 'Home' ? 0 : tabs.length - 1, true); }
      });
    });
    pick(0);
  });
  if (!own.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('sb-js');
  own.forEach(function (b) { [].forEach.call(b.children, function (c, k) { c.style.setProperty('--i', Math.min(k, 8)); }); });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -12% 0px' });
  own.forEach(function (b) { io.observe(b); });
  var floats = [].slice.call(document.querySelectorAll('.sb-float')),
    pars = [].slice.call(document.querySelectorAll('.sb-par')), raf = 0;
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function upd() {
    raf = 0; var vh = innerHeight;
    floats.forEach(function (b) {
      var r = b.getBoundingClientRect(), p = clamp((vh - r.top) / (vh + r.height)), n = b.children.length;
      [].forEach.call(b.children, function (c, k) { c.style.transform = 'translateY(' + ((k - (n - 1) / 2) * 40 * (0.5 - p)).toFixed(1) + 'px)'; });
    });
    pars.forEach(function (im) {
      var r = im.parentNode.getBoundingClientRect(), p = clamp((vh - r.top) / (vh + r.height));
      im.style.setProperty('--py', ((0.5 - p) * 56).toFixed(1) + 'px');
    });
  }
  addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
  addEventListener('resize', upd); upd();
})();

/* ===== 11.12 19:07 этапы змейкой по рефу: линия темнеет до места, где вы сейчас ===== */
(function () {
  var rs = [].slice.call(document.querySelectorAll('.sb-route'));
  if (!rs.length) return;
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches, raf = 0;
  function geo() {
    rs.forEach(function (r) {
      var st = r.querySelectorAll('.sb-route__step'), line = r.querySelector('.sb-route__line');
      if (!st.length) return;
      var center = document.documentElement.classList.contains('is-m') ? 10 : 46;
      var a = st[0].offsetTop + center, b = st[st.length - 1].offsetTop + center;
      line.style.setProperty('--lt', a + 'px'); line.style.setProperty('--lh', (b - a) + 'px');
    });
  }
  function upd() {
    raf = 0; var mark = innerHeight * 0.6;
    rs.forEach(function (r) {
      var line = r.querySelector('.sb-route__line'), q = line.getBoundingClientRect();
      var d = RM ? 1 : Math.min(Math.max((mark - q.top) / Math.max(q.height, 1), 0), 1);
      line.style.setProperty('--d', d.toFixed(3));
      [].forEach.call(r.querySelectorAll('.sb-route__step'), function (s) {
        var y = s.getBoundingClientRect().top + (document.documentElement.classList.contains('is-m') ? 10 : 46) * (q.height / Math.max(line.offsetHeight,1));
        s.classList.toggle('is-on', RM || y <= mark + 1);
      });
    });
  }
  geo(); upd();
  addEventListener('resize', function () { geo(); upd(); });
  addEventListener('load', function () { geo(); upd(); });
  if (!RM) addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
})();

/* ===== 12.12 подсказка прокрутки в первом экране главной ===== */
(function () {
  var hero = document.querySelector('.city__hero'); if (!hero) return;
  var h = document.createElement('div'); h.className = 'sb-hint'; h.setAttribute('aria-hidden', 'true');
  h.innerHTML = '<span class="sb-hint__t">Листайте</span><span class="sb-hint__l"></span>';
  var bar0 = document.querySelector('.city .city__bar'); (bar0 ? bar0.parentNode : hero).appendChild(h);
  var raf = 0, bar = document.querySelector('.city .city__bar');
  function upd() {
    raf = 0; var o0 = Math.max(0, 1 - scrollY / 160), c = window.SPSCity, s = c && c.hint ? c.hint() : 0, o = Math.max(o0, s);   // 15.12: первый экран или остановка городка
    h.classList.toggle('is-step', s > o0); h.classList.toggle('is-hid', !o);
    h.style.setProperty('--hint-o', o.toFixed(3)); h.style.visibility = o ? '' : 'hidden';
    if (bar) { var b = Math.min(1, Math.max(0, (scrollY - 40) / 160)); bar.style.setProperty('--bar-o', b.toFixed(3)); bar.style.visibility = b ? '' : 'hidden'; }
  }
  addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
  addEventListener('resize', upd); addEventListener('load', upd);
  upd();
})();
// ===== 12.12 ответы на вопросы: плавное раскрытие =====
(function () {
  var items = [].slice.call(document.querySelectorAll('details.pg-q, details.pg-ex'));
  if (!items.length) return;
  var RM = matchMedia('(prefers-reduced-motion: reduce)').matches, EASE = 'cubic-bezier(.22,1,.36,1)';
  function h(d) { return parseFloat(getComputedStyle(d).height); }
  function stop(d) { if (d._a) { d._a.forEach(function (x) { x.cancel(); }); d._a = null; } d.classList.remove('is-moving', 'is-closing'); }
  function run(d, from, to, ms, done) {
    d.classList.add('is-moving');
    var a = d.animate([{ height: from + 'px' }, { height: to + 'px' }], { duration: ms, easing: EASE });
    d._a = [a];
    a.onfinish = function () { d._a = null; d.classList.remove('is-moving', 'is-closing'); if (done) done(); };
    return a;
  }
  function open(d) {
    stop(d); if (d.open) return;
    var a = h(d); d.open = true; var b = h(d);
    if (RM || !d.animate) return;
    run(d, a, b, 450);
    [].forEach.call(d.children, function (c) {
      if (c.tagName === 'SUMMARY') return;
      d._a.push(c.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 450, delay: 60, easing: EASE, fill: 'backwards' }));
    });
  }
  function close(d) {
    stop(d); if (!d.open) return;
    if (RM || !d.animate) { d.open = false; return; }
    var b = h(d); d.open = false; var a = h(d); d.open = true;
    d.classList.add('is-closing');
    run(d, b, a, 300, function () { d.open = false; });
    [].forEach.call(d.children, function (c) {
      if (c.tagName !== 'SUMMARY') d._a.push(c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease-out', fill: 'forwards' }));
    });
  }
  items.forEach(function (d) {
    var s = d.querySelector('summary'); if (!s) return;
    s.addEventListener('click', function (e) {
      e.preventDefault();
      var closing = d.classList.contains('is-closing');
      if (d.open && !closing) { close(d); return; }
      if (d.classList.contains('pg-q') && d.parentNode) [].forEach.call(d.parentNode.children, function (o) { if (o !== d && o.open) close(o); });
      if (closing) { stop(d); return; }
      open(d);
    });
  });
})();
// ===== /12.12 ответы на вопросы =====

// 14.12: бесконечные анимации (подсказка «Листайте», свечение кнопок, бегущие строки, плывущие пятна) стоят, пока их не видно.
// Иначе они крутятся за кадром и занимают главный поток на любой странице.
(function () {
  'use strict';
  if (!('IntersectionObserver' in window)) return;
  var SEL = '.sb-hint__l,.fx-glow,.btn,.fx-mq__track,.fx-drift,.more__arr,.mq7__track';
  function inf(e) {
    return [null, '::before', '::after'].some(function (p) { var c = getComputedStyle(e, p); return c.animationName !== 'none' && /infinite/.test(c.animationIterationCount); });
  }
  function boot() {
    var st = document.createElement('style');
    st.textContent = '.fx-off,.fx-off::before,.fx-off::after{animation-play-state:paused!important}';
    document.head.appendChild(st);
    var io = new IntersectionObserver(function (en) { en.forEach(function (x) { x.target.classList.toggle('fx-off', !x.isIntersecting); }); }, { rootMargin: '120px 0px' });
    Array.prototype.forEach.call(document.querySelectorAll(SEL), function (e) { if (inf(e)) io.observe(e); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();

/* 17.12 параллакс: «О компании» ближние здания идут быстрее дальних; комната в первом экране подстраниц уходит чуть быстрее текста */
(function () {
  if (matchMedia('(max-width:899px)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var town = document.querySelector('.pg-town'), side = document.querySelector('.pg-stage--side');
  var L = town ? [].slice.call(town.querySelectorAll('.pg-town__l')).map(function (l) { return [l, +l.getAttribute('data-d')]; }) : [];
  if (!town && !side) return;
  var raf = 0;
  function pr(el) { var r = el.getBoundingClientRect(), vh = innerHeight; return Math.min(Math.max((vh - r.top) / (vh + r.height), 0), 1); }
  function upd() {
    raf = 0;
    if (town) { var k = (0.5 - pr(town)) * 64; L.forEach(function (x) { x[0].style.setProperty('--ty', (k * x[1]).toFixed(1) + 'px'); }); }
    if (side) side.style.setProperty('--py', (Math.min(scrollY, innerHeight) * -0.1).toFixed(1) + 'px');   /* вверх: снизу комнату режет край раздела */
  }
  addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
  addEventListener('resize', upd); upd();
})();

/* 17.12 клик мышью по зданию не ставит фокус (рамка на Mac), переход по ссылке остаётся */
(function () {
  document.addEventListener('mousedown', function (e) { var a = e.target.closest && e.target.closest('.w-veil a, a.mark__lab'); if (a) e.preventDefault(); }, true);
})();

// Полноэкранное меню и чат не должны передавать Tab странице под ними.
(function () {
  var menu = document.getElementById('menu'), opener = document.querySelector('.hdr__menu');
  var chat = document.querySelector('.bot__win');
  if (menu && opener) {
    menu.setAttribute('role','dialog');
    menu.setAttribute('aria-label','Меню');
    menu.setAttribute('aria-modal','true');
    new MutationObserver(function () {
      if (!menu.hidden) menu.querySelector('.menu__x').focus({preventScroll:true});
    }).observe(menu, {attributes:true,attributeFilter:['hidden']});
    function restore() { opener.focus({preventScroll:true}); }
    menu.querySelector('.menu__x').addEventListener('click',restore);
    document.addEventListener('keydown',function (e) {
      if (e.key === 'Escape' && !menu.hidden) restore();
    },true);
  }
  document.addEventListener('keydown',function (e) {
    if (e.key !== 'Tab') return;
    var box = menu && !menu.hidden ? menu : chat && !chat.hidden ? chat : null;
    if (!box) return;
    var keys = Array.from(box.querySelectorAll('a[href],button,input,textarea,[tabindex]')).filter(function (el) {
      return el.tabIndex >= 0 && !el.disabled && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
    });
    if (!keys.length) return;
    var next = keys.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1);
    if (next < 0 || next >= keys.length || !box.contains(document.activeElement)) {
      e.preventDefault();
      keys[e.shiftKey ? keys.length-1 : 0].focus();
    }
  });
})();
