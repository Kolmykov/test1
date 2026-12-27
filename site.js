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
  if (city && !document.documentElement.classList.contains('is-m')) cityApi = (function () {
    var pin = $('.city__pin', city), world = $('.world', city), town = $('.w-town', city);
    var ins = $$('.w-in', city), cases = $$('.city__case[data-i]', city), fin = $('.city__fin', city);
    var hero = $('.city__hero', city), more = $('.more', city), moreFin = $('.more--fin', city), tags = $$('.tagpos', city);
    var line = $('.w-fin .ln', city), place = $('.w-fin .pl', city), finSvg = $('.w-fin', city), finOff = null, plab = $('.placepos', city);
    var pres = $$('.w-pre', city), marks = $$('.markpos', city), barA = $$('.city__bar a', city), barFill = $('.city__bar-tr b', city);
    var hits = $$('.w-veil .hit', city), veil = $('.w-vbg', city), finOn = false, heroOn = false;
    // по остановке на каждое здание: наезд → пауза → отъезд над городом → следующий наезд; в конце отъезд к пустому месту
    // 12.12 единый 3D-городок. Остановка у здания: оболочка растворяется сверху вниз (кадры идут по прокрутке), внутри люди SPS
    // делают работу, на выходе здание собирается обратно. Кадры: 0–9 раскрытие, 21 «стало», 22–27 сборка поверх «стало», дальше 2, 1, 0.
    // 12.12 v7.58: работа внутри здания идёт не по прокрутке, а по времени: NK шагов с ровной скоростью, около 2 секунд.
    // Шаг ролика — вырезка той части кадра, где что-то движется, поверх кадра «стало».
    // Раскрытие и сборка идут по прокрутке; между их кадрами плавный переход, поэтому они идут с частотой экрана.
    var NO = 10, NW = 12, NC = 6, NF = NO + NW + NC, F1 = NO + NW - 1, NK = 72, CL = [F1];
    (function () { for (var q = 0; q < NC; q++) CL.push(NO + NW + q); CL.push(2, 1, 0); })();
    var FLY = 0.5, OPEN0 = 0.56, WORKF = 0.7, STOPF = 0.8;
    var N = ins.length, SEG = [{ k: 'hold', v: 'hero', len: 0.15 }, { k: 'in', a: 'hero', b: 's0', i: 0, len: 0.55 }, { k: 'hold', v: 's0', i: 0, len: 0.4 }];   /* 15.12: путь 8 → 5,3 экрана, как у vectrfl.com (4,6) */
    for (var n = 1; n < N; n++) SEG.push({ k: 'out', a: 's' + (n - 1), b: 'ov', i: n - 1, len: 0.3 }, { k: 'in', a: 'ov', b: 's' + n, i: n, len: 0.45 }, { k: 'hold', v: 's' + n, i: n, len: 0.4 });
    SEG.push({ k: 'fin', a: 's' + (N - 1), b: 'fin', i: N - 1, len: 0.6 }, { k: 'hold', v: 'fin', len: 0.15 });
    var TOTAL = SEG.reduce(function (s, x) { return s + x.len; }, 0);
    // опорные точки: первый экран, остановка у каждого здания (работа сделана, текст на месте), середина финала
    var AN = [0], HE = [], IN0 = [], HS = [];
    (function () { var acc = 0; SEG.forEach(function (g) { if (g.k === 'hold' && g.v !== 'hero') { AN.push(acc + g.len * (g.i !== undefined ? STOPF : 1));   /* финал: остановка на краю сцены */ if (g.i !== undefined) { HS[g.i] = acc; HE[g.i] = acc + g.len; } } if (g.k === 'in') IN0[g.i] = acc; acc += g.len; }); })();
    // кадры зданий: грузятся, когда до здания около одной остановки; далёкие отпускаем, чтобы не держать память
    // 12.12 оптимизация: кадр хранится распакованным (ImageBitmap). Иначе браузер выбрасывает распакованные картинки из кэша
    // и распаковывает их заново прямо в момент отрисовки, в главном потоке: отсюда рывки при раскрытии здания.
    var zero = function (v) { return ins.map(function () { return v; }); };
    var fr = ins.map(function () { return []; }), cr = ins.map(function () { return []; }), asked = zero(false), askedC = zero(false), gen = zero(0), genC = zero(0);
    var g2 = ins.map(function (c) { return c.getContext('2d', { alpha: false }); }), last = zero(''), lastW = zero(false);
    var cur = zero(0), rew = zero(false), uPrev = 0, foc = 0;
    var RA = ins.map(function (c) { return [+c.dataset.x, +c.dataset.y, 1920 * +c.dataset.k]; }), RB = ins.map(function (c) { return c.dataset.in.split(',').map(Number); }), RC = ins.map(function (c) { return c.dataset.c.split(',').map(Number); });
    var BMP = typeof createImageBitmap === 'function', townB = null;
    var cuts = $$('.w-cut', city), loaded = document.readyState === 'complete';
    // Распаковка не должна попадать в кадры прокрутки. С сервера: картинка читается как файл и распаковывается в фоновом потоке.
    // С диска (file://) чтение файлом запрещено: распаковываем по одному кадру в свободное время между кадрами (вырезки мелкие, их по две).
    var HTTP = /^https?:$/.test(location.protocol) && typeof fetch === 'function', queue = [], busy = 0;
    var idle = window.requestIdleCallback ? function (fn) { requestIdleCallback(fn, { timeout: 120 }); } : function (fn) { setTimeout(fn, 24); };
    function live(j) { return j.c ? askedC[j.i] && genC[j.i] === j.g : asked[j.i] && gen[j.i] === j.g; }
    function pick() {                                                              // первым идёт то, что понадобится раньше: ближнее здание, по порядку показа
      var b = -1, bk = 1e9; for (var n = 0; n < queue.length; n++) { var k = queue[n].p + 3 * Math.abs(queue[n].i - foc); if (k < bk) { bk = k; b = n; } }
      return b < 0 ? null : queue.splice(b, 1)[0];
    }
    function pump() {
      while (queue.length) {
        var j = pick(); if (!live(j)) continue;
        if (busy >= (HTTP ? 4 : j.c ? 2 : 1)) { queue.unshift(j); break; }
        (function (j) {
          busy++;
          var done = function () { busy--; if (HTTP) pump(); else idle(pump); };
          var put = function (src) { if (!live(j)) { if (src && src.close) src.close(); } else if (src) { (j.c ? cr : fr)[j.i][j.f] = { s: src, k: (j.c ? 'w' : '') + j.i + '-' + j.f }; if (!j.c) { last[j.i] = ''; lastW[j.i] = false; } req(); } done(); };
          var url = 'img/t3/' + (j.c ? 'w' : 's') + j.i + '-' + (j.f < 10 ? '0' : '') + j.f + '.webp';
          var byImg = function () {
            var im = new Image(); im.decoding = 'async';
            im.onload = function () { if (BMP) createImageBitmap(im).then(put, function () { put(im); }); else if (im.decode) im.decode().then(function () { put(im); }, function () { put(im); }); else put(im); };
            im.onerror = function () { put(null); }; im.src = url;
          };
          if (HTTP && BMP) fetch(url).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(createImageBitmap).then(put, byImg); else byImg();
        })(j);
      }
    }
    function ask(i, back) {
      if (asked[i]) return; asked[i] = true; var my = ++gen[i], f, add = function (f, p) { queue.push({ i: i, f: f, g: my, p: p }); };
      if (back) { add(0, 0); add(1, 0); add(2, 0); for (f = NF - 1; f >= F1; f--) add(f, 0); for (f = NO - 1; f > 2; f--) add(f, 1); }   // сначала те кадры, что понадобятся первыми
      else { for (f = 0; f < NO; f++) add(f, 0); add(F1, 0.5); for (f = F1 + 1; f < NF; f++) add(f, 2); }
      pump();
    }
    function askC(i, back) {                                                       // ролик работы: вырезки, только у ближнего здания
      if (askedC[i]) return; askedC[i] = true; var my = ++genC[i], k;
      if (back) for (k = NK - 1; k >= 0; k--) queue.push({ i: i, f: k, g: my, p: 1.5, c: 1 }); else for (k = 0; k < NK; k++) queue.push({ i: i, f: k, g: my, p: 1, c: 1 });
      pump();
    }
    function free(a) { a.forEach(function (o) { if (o && o.s.close) o.s.close(); }); }
    function drop(i) { if (!asked[i]) return; asked[i] = false; free(fr[i]); fr[i] = []; last[i] = ''; lastW[i] = false; }
    function dropC(i) { if (!askedC[i]) return; askedC[i] = false; free(cr[i]); cr[i] = []; lastW[i] = false; }
    function need(u) {
      if (!loaded) return;
      var bd = 1e9;
      for (var i = 0; i < N; i++) {
        var d0 = IN0[i] - u, d1 = u - HE[i], d = Math.max(d0, d1, 0); if (d < bd) { bd = d; foc = i; }
        if (d0 < 1.0 && d1 < 1.1) ask(i, d1 > 0); else if (d0 > 1.6 || d1 > 1.2) drop(i);   // в памяти не больше двух зданий: текущее и следующее по ходу
        if (d0 < 0.3 && d1 < 0.25) askC(i, d1 > 0); else if (d0 > 0.5 || d1 > 0.3) dropC(i);
      }
    }
    function near(i, f) { if (fr[i][f]) return fr[i][f]; for (var d = 1; d < 4; d++) { if (fr[i][f - d]) return fr[i][f - d]; if (fr[i][f + d]) return fr[i][f + d]; } return null; }
    // окно камеры кадра раскрытия (как в рендере): от здания целиком к комнате крупно. Камера без перспективы, поэтому
    // кадр с одним окном точно переводится в другое окно сдвигом и масштабом: так получаем промежуточные положения между кадрами.
    function viewAt(i, fo) { var A = RA[i], B = RB[i], w = A[2] * Math.pow(B[2] / A[2], sm(0.15, 1, fo / (NO - 1))), r = (w - A[2]) / (B[2] - A[2]); return [A[0] + (B[0] - A[0]) * r, A[1] + (B[1] - A[1]) * r, w]; }
    function foOf(f) { return f < NO ? f : f === F1 ? NO - 1 : NO - 2 - (f - NO - NW); }
    function under(i, c, g) {                                                      // вырезка города под кадром: соседи гаснут ровно, без прямоугольника
      var ts = townB || town; if (!townB && (!town.complete || !town.naturalWidth)) return false;
      var d = c.dataset, q = (townB ? townB.width : town.naturalWidth) / 2400, w = 1920 * +d.k;
      g.globalAlpha = 1; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(ts, (+d.x + 320) * q, (+d.y + 135) * q, w * q, w * 9 / 16 * q, 0, 0, c.width, c.height); return true;
    }
    function log(i, key) { last[i] = key; if (window.__tl) window.__tl.push([performance.now(), i, key]); }
    // раскрытие (cl = 0) и сборка (cl = 1): pos от 0 до 9, дробная часть — переход между соседними кадрами
    function paintSeq(i, pos, cl, a) {
      var lo = Math.min(NO - 1, Math.floor(pos)), tau = pos - lo; if (lo >= NO - 1 || tau < 0.03) tau = 0; else if (tau > 0.97) { lo++; tau = 0; }
      var fa = cl ? CL[lo] : lo, oa = near(i, fa), ob = tau ? fr[i][cl ? CL[lo + 1] : lo + 1] : null; if (!oa) return false;
      if (!ob || oa !== fr[i][fa]) tau = 0;
      var c = ins[i], g = g2[i], W = c.width, H = c.height, key = (cl ? 'c' : 'o') + oa.k + '|' + (tau ? Math.round(tau * 32) : 0) + '|' + (a >= 0.999 ? 1 : a.toFixed(2)); if (last[i] === key) return true;
      if (a < 0.999 && !under(i, c, g)) return false;
      if (!tau) { g.globalAlpha = a; g.drawImage(oa.s, 0, 0, W, H); }
      else {
        var v = viewAt(i, cl ? NO - 1 - pos : pos), wide = cl ? ob : oa, nar = cl ? oa : ob, fw = cl ? NO - 2 - lo : lo, fn = cl ? NO - 1 - lo : lo + 1;
        var put = function (o, fo, al) { var q = viewAt(i, fo), z = q[2] / v[2]; g.globalAlpha = al; g.drawImage(o.s, (q[0] - v[0]) / v[2] * W, (q[1] - v[1]) / (v[2] * 9 / 16) * H, z * W, z * H); };
        if (a >= 0.999) { g.globalAlpha = 1; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); }
        put(wide, fw, a); put(nar, fn, a * (cl ? 1 - tau : tau));                  // широкий кадр закрывает холст целиком, узкий ложится поверх своей долей
      }
      g.globalAlpha = 1; lastW[i] = false; log(i, key); return true;
    }
    // работа внутри здания: k от 0 («было») до NK («стало»); кадр «стало» целиком, поверх вырезка шага.
    // Шаги не смешиваем: два положения человека в одном кадре дают двоение. Вместо этого каждый шаг стоит ровно PER кадров экрана.
    function paintWork(i, k, a) {
      var lo = Math.floor(k + 1e-6), base = fr[i][F1]; if (lo >= NK || a < 0.999) return paintSeq(i, lo >= NK / 2 ? 0 : NO - 1, lo >= NK / 2 ? 1 : 0, a);
      var c0 = cr[i][lo];
      if (!base || !c0) { if (lastW[i]) return true; return paintSeq(i, NO - 1, 0, a); }   // вырезки ещё не пришли: стоит кадр «было»
      if (last[i] === c0.k) return true;
      var c = ins[i], g = g2[i], R = RC[i], sx = c.width / 1600, sy = c.height / 900;
      g.globalAlpha = 1; if (!lastW[i]) g.drawImage(base.s, 0, 0, c.width, c.height);
      g.drawImage(c0.s, R[0] * sx, R[1] * sy, (R[2] - R[0]) * sx, (R[3] - R[1]) * sy);
      lastW[i] = true; log(i, c0.k); return true;
    }
    // частота экрана: шаг ролика держится целое число кадров, тогда ход ровный (60 Гц: 30 шагов в секунду, 144 Гц: 36, 120 Гц: 40)
    var HZ = 60, PER = 2;
    (function () { var d = [], l = 0; (function t(now) { if (l && now - l < 50) d.push(now - l); l = now; if (d.length < 40) requestAnimationFrame(t); else { d.sort(function (x, y) { return x - y; }); HZ = 1000 / d[20]; PER = Math.max(1, Math.round(HZ / 36)); } })(0); })();
    function adv(i, d) {                                                            // вперёд ролик идёт только по загруженным шагам
      var nx = Math.min(NK, cur[i] + d), k = Math.floor(nx + 1e-6); if (!fr[i][F1] || (k < NK && !cr[i][k])) return; cur[i] = nx;
    }
    // один кадр здания: что рисовать, решает режим. Возвращает, нарисован ли кадр; go = true, пока ролик работы ещё идёт
    var go = false;
    function frame(i, st, a, du) {
      var m = st.m[i];
      if (m === 'x') return paintSeq(i, 0, 1, a);                                  // «уменьшить движение»: сразу «стало»
      if (m === 'w') {
        if (du < 0 && st.ht < 0.7) rew[i] = true; else if (du > 0 || st.ht >= 0.7) rew[i] = false;   // ушли от остановки назад: ролик быстро отматывается
        if (rew[i]) cur[i] = Math.max(0, cur[i] - 4 / PER); else adv(i, 1 / PER);
        if (cur[i] !== (rew[i] ? 0 : NK)) go = true;
        return paintWork(i, cur[i], a);
      }
      rew[i] = false;
      if (m === 'o') {
        if (cur[i] > 0 && st.f[i] > NO - 2) { cur[i] = Math.max(0, cur[i] - 4 / PER); if (cur[i] > 0) { go = true; return paintWork(i, cur[i], a); } }
        cur[i] = 0; return paintSeq(i, st.f[i], 0, a);
      }
      if (cur[i] < NK && st.f[i] < 2) { adv(i, 4 / PER); if (cur[i] < NK) { go = true; return paintWork(i, cur[i], a); } }   // ушли вперёд, не досмотрев: ролик быстро доигрывает
      cur[i] = NK; return paintSeq(i, st.f[i], 1, a);
    }
    function late() { cuts.forEach(function (c) { c.src = c.dataset.src; }); if (!BMP) return; var setB = function (b) { townB = b; }, no = function () {};
      if (HTTP) fetch(town.currentSrc || town.src).then(function (r) { return r.blob(); }).then(createImageBitmap).then(setB, no);
      else setTimeout(function () { idle(function () { if (town.naturalWidth) createImageBitmap(town).then(setB, no); }); }, 1500); }
    if (!loaded) window.addEventListener('load', function () { loaded = true; late(); req(); });
    else late();
    // замер на живой машине: index.html?perf=1 показывает время кадра, долгие кадры и видеокарту (для отладки, без параметра ничего нет)
    if (/[?&]perf=1/.test(location.search)) (function () {
      var el = document.createElement('div'); el.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:9999;padding:8px 10px;border-radius:8px;background:#05140F;color:#fff;font:12px/16px monospace;white-space:pre;pointer-events:none';
      document.body.appendChild(el);
      var gl = 'нет WebGL'; try { var c = document.createElement('canvas').getContext('webgl'); if (c) { var e = c.getExtension('WEBGL_debug_renderer_info'); gl = e ? String(c.getParameter(e.UNMASKED_RENDERER_WEBGL)) : 'WebGL есть'; } } catch (x) {}
      var ft = [], l = performance.now(), slow = 0, n = 0;
      (function t(now) {
        var d = now - l; l = now; ft.push(d); if (ft.length > 120) ft.shift(); if (d > 34) slow++;
        if (++n % 20 === 0) { var a = ft.reduce(function (x, y) { return x + y; }, 0) / ft.length; el.textContent = 'кадр ' + a.toFixed(1) + ' мс, ' + Math.round(1000 / a) + ' к/с\nдолгих кадров (>34 мс): ' + slow + '\nокно ' + innerWidth + '×' + innerHeight + ', масштаб ' + devicePixelRatio + '\n' + gl.slice(0, 64) + '\nкадры зданий: ' + (BMP ? 'bitmap' : 'img') + (HTTP ? ', с сервера' : ', с диска') + '\nэкран ' + Math.round(HZ) + ' Гц, ролик работы ' + Math.round(HZ / PER) + ' шагов/с'; }
        requestAnimationFrame(t);
      })(l);
    })();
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
      // 17.12: низкое широкое окно (ноутбук): текст меньше, город дальше и выше, чтобы дома были видны на первом экране
      var ha = Math.max(1, (innerWidth / innerHeight) / (16 / 9)), hz = Math.max(0.78, Math.pow(ha, -1.2)), hm = Math.min(1.5, Math.pow(ha, 1.5));
      city.style.setProperty('--hz', hz.toFixed(3));
      var hw = 1920 * hm, s = W / hw, hb = hero.offsetTop + hero.offsetHeight, hg = 60 - 36 * Math.min(1, (ha - 1) / 0.2);
      heroLim = hb + 24;
      V.hero = { x: -(hw - 1920) / 2, y: -(hb + hg - 232 * s) / s, w: hw };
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
      var B = { x0: -70, y0: 190, x1: 1800, y1: 1150 }, fx = fin.offsetLeft + fin.offsetWidth + 40;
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
      var z = function () { return ins.map(function () { return 0; }); };
      var st = { town: 1, a: z(), f: z(), m: ins.map(function () { return 'x'; }), ht: 0, cases: z(), fin: 0, line: 0, tags: 0 }, acc = 0, seg = SEG[SEG.length - 1], t = 1;
      for (var j = 0; j < SEG.length; j++) { if (u < acc + SEG[j].len) { seg = SEG[j]; t = (u - acc) / SEG[j].len; break; } acc += SEG[j].len; }
      var i = seg.i, on;
      if (seg.k === 'hold') {
        st.view = V[seg.v];
        if (seg.v === 'hero') st.tags = 1;
        if (i !== undefined) { st.a[i] = 1; st.cases[i] = 1; st.town = 0; st.m[i] = RM ? 'x' : 'w'; st.ht = t; }
        if (seg.v === 'fin') { st.line = 1; st.fin = 1; }
      } else if (seg.k === 'in') {
        if (seg.a === 'hero') st.tags = 1 - sm(0, 0.3, t);
        if (RM) { on = t >= 0.5 ? 1 : 0; st.view = V[on ? seg.b : seg.a]; st.a[i] = on; st.town = 1 - on; st.cases[i] = on; }
        else {
          // сначала камера доезжает до здания, потом соседи гаснут и оболочка растворяется; текст приходит к концу раскрытия
          st.view = lerpView(V[seg.a], V[seg.b], ease(Math.min(1, t / FLY)));
          st.a[i] = sm(0.42, 0.6, t); st.town = 1 - st.a[i];
          st.m[i] = 'o'; st.f[i] = (NO - 1) * Math.min(1, Math.max(0, (t - OPEN0) / (1 - OPEN0)));
          st.cases[i] = sm(0.86, 1, t);
        }
      } else {
        if (RM) { on = t >= 0.5 ? 0 : 1; st.view = V[on ? seg.a : seg.b]; st.a[i] = on; st.town = 1 - on; st.cases[i] = on; if (seg.k === 'fin') { st.line = 1 - on; st.fin = 1 - on; } }
        else {
          // здание собирается обратно, возвращается город, камера уходит дальше
          st.m[i] = 'c'; st.f[i] = (CL.length - 1) * Math.min(1, t / 0.5);
          st.a[i] = 1 - sm(0.42, 0.58, t); st.town = 1 - st.a[i];
          st.cases[i] = 1 - sm(0, 0.15, t);
          st.view = lerpView(V[seg.a], V[seg.b], ease(Math.max(0, (t - 0.45) / 0.55)));
          if (seg.k === 'fin') { st.line = sm(0.6, 0.97, t); st.fin = sm(0.86, 1, t); }
        }
      }
      st.marks = HE.map(function (e) { return sm(e + 0.2, e + 0.45, u); });
      st.u = u;
      return st;
    }
    function update() {
      raf = 0;
      var y = window.scrollY - y0, u = Math.max(0, y) / H, st = state(u), v = st.view, s = W / v.w;
      world.style.transform = 'translate(' + (-v.x * s).toFixed(2) + 'px,' + (-v.y * s).toFixed(2) + 'px) scale(' + s.toFixed(5) + ')';
      var tw = st.town, du = st.u - uPrev; uPrev = st.u; go = false;
      ins.forEach(function (c, i) {
        var a = st.a[i], ok = false;
        if (a > 0.001) ok = frame(i, st, a, du); else { cur[i] = st.u > HS[i] ? NK : 0; rew[i] = false; }   // здания нет на экране: до него работа не начата, после сделана
        if (a > 0.001 && !ok) tw = 1;                      // кадры ещё не пришли: на экране остаётся город
        c.style.visibility = ok ? 'visible' : 'hidden';
      });
      if (go) req();                                       // ролик работы идёт по времени: кадры продолжаются и без прокрутки
      town.style.opacity = tw; town.style.visibility = tw < 0.01 ? 'hidden' : 'visible'; st.town = tw;
      need(st.u);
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
      var fo = st.fin > 0.5; if (fo !== finOn) { finOn = fo; city.classList.toggle('is-fin', fo); if (!fo) hl(-1); marks.forEach(function (m) { m.querySelector('.mark__lab').tabIndex = fo ? 0 : -1; }); if (plab) plab.lastChild.tabIndex = fo ? 0 : -1; }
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
      line.style.strokeDashoffset = 1 - Math.min(1, st.line / 0.8);   // дорожка доходит до входа, потом здание раскрывается
      var foff = st.line < 0.001; if (foff !== finOff) { finOff = foff; finSvg.classList.toggle('is-off', foff); }   // слой с маской во весь мир не рисуем, пока линии нет
      place.style.opacity = sm(0.76, 1, st.line);
      if (plab) { var pp = toScreen(v, +plab.dataset.wx, +plab.dataset.wy), po = Math.min(st.fin, sm(0.8, 1, st.line)); plab.style.transform = 'translate(' + pp[0].toFixed(1) + 'px,' + pp[1].toFixed(1) + 'px)'; plab.style.opacity = po; plab.style.visibility = po < 0.02 ? 'hidden' : 'visible'; plab.style.setProperty('--s', (0.4 + 0.6 * po).toFixed(3)); }
      fin.style.transform = 'translateY(calc(-50% + ' + ((1 - st.fin) * 16).toFixed(1) + 'px))';
      fin.style.opacity = st.fin; fin.classList.toggle('is-live', st.fin > 0.5);
      if (moreFin) { moreFin.style.opacity = sm(0.5, 1, st.fin); moreFin.classList.toggle('is-live', st.fin > 0.5); }
    }
    function req() { if (!raf) raf = requestAnimationFrame(update); }
    // финал: наведение на здание: остальной город гаснет, у здания подпись с цифрой, нажатие ведёт в раздел
    function hl(i) {
      veil.classList.toggle('is-on', i >= 0);
      cuts.forEach(function (c, n) { c.classList.toggle('is-on', n === i); });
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
      return y0 + AN[i + 1] * H;
    }
    // 15.12: доводки к остановкам больше нет (было с 12.12): городок идёт за рукой, плавность даёт мягкое колесо в конце файла
    // 15.12 «Листайте» на каждом шаге: видна у каждой остановки (здание открыто, текст на месте) и на финале, гаснет, когда страница поехала дальше
    function hintO() {
      if (!H) return 0;
      var px = window.scrollY - y0;                                   // 15.12 18:50: весь городок, от появления строки глав до конца сцены
      return sm(170, 270, px) * (1 - sm(TOTAL * H, (TOTAL + 0.1) * H, px));
    }
    return (window.SPSCity = { stopY: stopY, end: function () { return y0 + TOTAL * H; }, hint: hintO, points: function () { return H ? AN.map(function (a) { return y0 + a * H; }) : []; } });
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
// Как Lenis на vectrfl.com (lerp 0.1, smoothWheel): страница догоняет прокрученное колесом по экспоненте (90% за 0,37 с),
// скорость задаёт рука, ничего не едет само. Только колесо и тачпад на компьютере; касание, стрелки, полоса прокрутки и ссылки как обычно.
// Внутренние окна с прокруткой (чат, меню) листаются сами. При «уменьшить движение» выключено.
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var LAMBDA = 6.32;                                     // = −ln(0.9)·60: lerp 0.1 за кадр на 60 Гц
  var cur = window.scrollY, tgt = cur, raf = 0, setY = cur, t0 = 0;
  var lastW = 0, bDir = 0, lim = null, atT = 0;           // 17.12: вращение колеса = щелчки без паузы дольше 0,22 с в одну сторону
  function newBurst(from, dir) {                         // ближайшая остановка городка впереди: до неё доедет это вращение
    atT = 0; lim = null;
    var P = window.SPSCity && window.SPSCity.points ? window.SPSCity.points() : [];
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
    if (Math.abs(window.scrollY - setY) > 2) { cur = tgt = window.scrollY; return; }   // страницу повели чем-то ещё (ссылка, полоса, клавиши): уступаем
    var dt = Math.min(0.05, (now - t0) / 1000); t0 = now;
    cur += (tgt - cur) * (1 - Math.exp(-LAMBDA * dt));
    if (Math.abs(tgt - cur) < 0.4) cur = tgt;
    window.scrollTo({ top: cur, behavior: 'instant' }); setY = window.scrollY;
    if (cur !== tgt) raf = requestAnimationFrame(tick);
  }
  window.addEventListener('wheel', function (ev) {
    if (ev.ctrlKey || ev.defaultPrevented) return;
    var dy = ev.deltaY * (ev.deltaMode === 1 ? 16 : ev.deltaMode === 2 ? window.innerHeight : 1);
    if (!dy || Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) return;
    if (inner(ev.target, dy)) return;
    if (getComputedStyle(document.documentElement).overflowY === 'hidden' || getComputedStyle(document.body).overflowY === 'hidden') return;   // открыто меню или окно: страница заперта
    if (!raf) { cur = tgt = setY = window.scrollY; t0 = performance.now(); }
    var m = maxY(); if ((dy < 0 && tgt <= 0) || (dy > 0 && tgt >= m)) return;
    ev.preventDefault();
    // 17.12 упор у остановок городка: одно вращение не проходит больше одной остановки
    var now = performance.now(), dir = dy > 0 ? 1 : -1;
    if (now - lastW > 220 || dir !== bDir) newBurst(tgt, dir);
    else if (lim !== null && Math.abs(tgt - lim) < 2 && Math.abs(window.scrollY - lim) < 6) { if (!atT) atT = now; else if (now - atT > 700) newBurst(lim, dir); }
    lastW = now; bDir = dir;
    tgt = Math.max(0, Math.min(m, tgt + dy));
    if (lim !== null) tgt = dir > 0 ? Math.min(tgt, lim) : Math.max(tgt, lim);
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: false });
})();
// ===== /15.12 мягкое колесо =====
