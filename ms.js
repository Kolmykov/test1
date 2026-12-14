// SPS, телефон: городок одной закреплённой сценой (образец 14.12 по разбору Vectr).
// Камера летит над картинкой городка (рендер ортографический: полёт = сдвиг и масштаб), у здания останавливается,
// здание раскрывается кадрами, внутри идёт работа коротким видео по времени. Внизу панель: 01–04, раскрыто одно.
// В конце зелёная дорожка рисуется к «Вашей компании». Память: картинка городка и одно-два здания.
(function () {
  var R = document.documentElement;
  if (!R.classList.contains('is-m')) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;          // остаётся обычная лента с конечными кадрами
  var city = document.querySelector('.city'), pin = city && city.querySelector('.city__pin');
  if (!pin) return;
  var cases = [].slice.call(city.querySelectorAll('.city__case[data-i]')), fin = city.querySelector('.city__fin');
  if (cases.length !== 4 || !fin) return;
  window.__MS = true;

  var NO = 10, F1 = 21, TX = -320, TY = -135, TW = 2400, TH = 1350;          // картинка городка в координатах мира
  var NAMES = ['Подбор', 'Временный персонал', 'Клининг', 'HR-⁠консалтинг'];
  var HTTP = /^https?:$/.test(location.protocol) && typeof fetch === 'function', BMP = typeof createImageBitmap === 'function';
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sm(a, b, t) { t = cl((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function io(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  var B = cases.map(function (c) {
    var i = +c.dataset.i, w = city.querySelector('.w-in[data-i="' + i + '"]'), mb = c.querySelector('.m-bld'), ww = mb.dataset.w.split(',').map(Number);
    return { i: i, A: [+w.dataset.x, +w.dataset.y, 1920 * +w.dataset.k], B: w.dataset['in'].split(',').map(Number), R: w.dataset.c.split(',').map(Number),
      W0: ww.slice(0, 3), W1: ww.slice(3), fr: [], gen: 0, near: false, v: null, vOk: false, played: false };
  });
  function viewAt(b, fo) { var A = b.A, Bv = b.B, w = A[2] * Math.pow(Bv[2] / A[2], sm(0.15, 1, fo / (NO - 1))), r = (w - A[2]) / (Bv[2] - A[2]); return [A[0] + (Bv[0] - A[0]) * r, A[1] + (Bv[1] - A[1]) * r, w]; }
  function win(b, pos) { var t = pos / (NO - 1), a = b.W0, c = b.W1; return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, a[2] + (c[2] - a[2]) * t]; }
  // камера: центр окна 4:3 вокруг здания и его ширина в мире
  function camAt(b, pos) { var q = viewAt(b, pos), wn = win(b, pos), w = wn[2] * q[2]; return { x: q[0] + wn[0] * q[2] + w / 2, y: q[1] + wn[1] * q[2] * 9 / 16 + w * 0.375, w: w }; }
  var CAM0 = { x: 930, y: 560, w: 1500 };                                       // весь городок
  var CAMF = { x: 875, y: 840, w: 720 };                                        // павильон SPS и «Ваша компания»

  // ---------- разметка ----------
  var sec = document.createElement('div'); sec.className = 'ms';
  sec.innerHTML = '<div class="ms__pin"><canvas class="ms__c" aria-hidden="true"></canvas><div class="ms__p"><div class="ms__tabs" role="tablist" aria-label="Направления"></div><div class="ms__cards"></div></div></div>';
  pin.appendChild(sec); city.classList.add('ms-on');
  var spin = sec.firstChild, cv = spin.firstChild, g = cv.getContext('2d', { alpha: false }), panel = spin.lastChild, tabs = panel.firstChild, cards = panel.lastChild;
  cases.concat(fin).forEach(function (c) { cards.appendChild(c); });
  var T = NAMES.map(function (nm, k) {
    var t = document.createElement('button'); t.type = 'button'; t.className = 'ms__t'; t.setAttribute('role', 'tab');
    t.innerHTML = '<span class="ms__n mono">0' + (k + 1) + '</span><span class="ms__nm">' + nm + '</span><i><b></b></i>';
    t.addEventListener('click', function () { go(k); });
    tabs.appendChild(t); return t;
  });
  B.forEach(function (b) {
    var v = document.createElement('video'); v.className = 'ms__v'; v.muted = true; v.defaultMuted = true; v.playsInline = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.preload = 'none'; v.setAttribute('aria-hidden', 'true');
    v.addEventListener('loadeddata', function () { b.vOk = true; kick(); });
    spin.insertBefore(v, panel); b.v = v;
  });

  // ---------- сценарий прокрутки (в экранах) ----------
  var S = [], L = 0;
  function seg(k, i, len) { S.push({ k: k, i: i, a: L, len: len }); L += len; }
  seg('in', 0, 0.45);
  B.forEach(function (b, i) { seg('open', i, 0.25); seg('hold', i, 0.4); seg('close', i, 0.2); seg('fly', i, 0.35); });
  seg('fin', 4, 0.45); seg('end', 4, 0.25);
  sec.style.setProperty('--msl', L.toFixed(3));

  // ---------- загрузка ----------
  var town = null, finImg = null;
  function load(url, done, gen, b) {
    var ok = function (o) { if (b && gen !== b.gen) { if (o && o.close) o.close(); return; } done(o); };
    var byImg = function () { var im = new Image(); im.decoding = 'async'; im.onload = function () { (im.decode ? im.decode() : Promise.resolve()).then(function () { ok(im); }, function () { ok(im); }); }; im.onerror = function () { ok(null); }; im.src = url; };
    if (HTTP && BMP) fetch(url).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (bl) { return createImageBitmap(bl); }).then(ok, byImg); else byImg();
  }
  load('img/t3/town.webp', function (o) { town = o; kick(); });
  load('img/t3/fin.webp', function (o) { finImg = o; kick(); });
  function need(b) {
    if (b.near) return; b.near = true; b.gen++;
    var q = [], n, gen = b.gen, busy = 0;
    for (n = 0; n < NO; n++) q.push(n); q.push(F1);
    (function pump() { while (busy < 3 && q.length && gen === b.gen) (function (f) { busy++; load('img/t3/s' + b.i + '-' + (f < 10 ? '0' : '') + f + '.webp', function (o) { b.fr[f] = o || false; busy--; pump(); kick(); }, gen, b); })(q.shift()); })();
    if (!b.v.src) { b.v.src = 'img/t3/mw' + b.i + '.mp4'; b.v.preload = 'auto'; b.v.load(); }
  }
  function drop(b) {
    if (!b.near) return; b.near = false; b.gen++;
    b.fr.forEach(function (o) { if (o && o.close) o.close(); }); b.fr = [];
    b.v.pause(); b.v.removeAttribute('src'); b.v.load(); b.vOk = false; b.played = false; b.v.classList.remove('is-on');
  }

  // ---------- размеры ----------
  // 14.12 Вова «моргание»: на iPhone панель браузера прячется и появляется при смене направления прокрутки, innerHeight
  // меняется на 80–100 px. Раньше от него считалась высота раздела (×7), и всё ниже сцены прыгало на 500–600 px.
  // Теперь длина раздела считается от «малой» и «большой» высоты экрана (svh, lvh): они от панели не зависят.
  // Закреплённый слой высотой 100dvh сам подстраивается под панель, раздел при этом не меняется.
  var cw = 0, ch = 0, sh = 0, dpr = 1, vh = 0, lvh = 0, top0 = 0, lastW = 0;
  var probe = function (u) { var d = document.createElement('div'); d.style.cssText = 'position:absolute;left:-9px;top:0;width:1px;visibility:hidden;pointer-events:none;height:100vh;height:100' + u; document.body.appendChild(d); var h = d.offsetHeight; d.remove(); return h || innerHeight; };
  function size() {
    if (innerWidth === lastW && vh) { top0 = sec.getBoundingClientRect().top + scrollY; kick(); return; }   // поменялась только высота (панель браузера): раздел не трогаем
    lastW = innerWidth; vh = probe('svh'); lvh = Math.max(vh, probe('lvh')); cw = spin.clientWidth;
    var ph = 0; cards.style.minHeight = '';
    [].forEach.call(cards.children, function (c) { c.classList.add('is-meas'); ph = Math.max(ph, c.offsetHeight); c.classList.remove('is-meas'); });
    cards.style.minHeight = ph + 'px';
    sh = Math.max(240, vh - panel.offsetHeight + 24);                            // зона сцены над панелью по малой высоте экрана: панель браузера её не закрывает
    dpr = Math.min(1.5, devicePixelRatio || 1); ch = sh;                           // 1,5: детали картинки городка и кадров мельче не бывают (Vectr держит 1,25 на iPhone)
    var W = Math.round(cw * dpr), H = Math.round(ch * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cv.style.height = ch + 'px'; }
    sec.style.height = Math.round(L * vh + lvh) + 'px';
    top0 = sec.getBoundingClientRect().top + scrollY;
    kick();
  }
  function refit() { lastW = 0; size(); }                                       // шрифты пришли, страница загрузилась: пересчитать всё

  // ---------- рисование ----------
  var cam = CAM0, s = 1;
  function wx(x) { return ((x - cam.x) * s + cw / 2) * dpr; }
  function wy(y) { return ((y - cam.y) * s + sh * 0.46) * dpr; }
  function setCam(c) { cam = c; s = cw / c.w; }
  function drawTown() {
    if (!town) return false;
    // видимая часть картинки: рисуем только её
    var x0 = cam.x - cw / 2 / s, y0 = cam.y - sh * 0.46 / s, x1 = x0 + cw / s, y1 = y0 + sh / s, k = town.width / TW;
    var sx = cl((x0 - TX) * k, 0, town.width), sy = cl((y0 - TY) * k, 0, town.height), ex = cl((x1 - TX) * k, 0, town.width), ey = cl((y1 - TY) * k, 0, town.height);
    if (ex - sx < 1 || ey - sy < 1) return true;
    g.drawImage(town, sx, sy, ex - sx, ey - sy, wx(TX + sx / k), wy(TY + sy / k), (ex - sx) / k * s * dpr, (ey - sy) / k * s * dpr);
    return true;
  }
  function patch(o, q, al) { g.globalAlpha = al; g.drawImage(o, wx(q[0]), wy(q[1]), q[2] * s * dpr, q[2] * 9 / 16 * s * dpr); g.globalAlpha = 1; }
  // vt: насколько здание «вынуто» из городка. Кадр раскрытия = здание на белом, поэтому кадр ложится с той же долей,
  // с какой белеет город вокруг него: соседи гаснут ровно, без края прямоугольника кадра
  function drawOpen(b, pos, workAl, vt) {
    var lo = Math.min(NO - 2, Math.floor(pos)), t = pos - lo, a = b.fr[lo], c = b.fr[lo + 1];
    if (!a || !c) return false;
    if (vt == null) vt = 1;
    var q = viewAt(b, lo), X0 = wx(q[0]), Y0 = wy(q[1]), X1 = X0 + q[2] * s * dpr, Y1 = Y0 + q[2] * 9 / 16 * s * dpr, W = cv.width, H = cv.height;
    g.globalAlpha = vt; g.fillStyle = '#fff';
    if (Y0 > 0) g.fillRect(0, 0, W, Y0); if (Y1 < H) g.fillRect(0, Y1, W, H - Y1);
    if (X0 > 0) g.fillRect(0, Math.max(0, Y0), X0, Math.min(H, Y1) - Math.max(0, Y0)); if (X1 < W) g.fillRect(X1, Math.max(0, Y0), W - X1, Math.min(H, Y1) - Math.max(0, Y0));
    g.globalAlpha = 1;
    patch(a, q, vt); if (t > 0.01) patch(c, viewAt(b, lo + 1), t * vt);
    if (workAl > 0 && b.fr[F1]) patch(b.fr[F1], viewAt(b, NO - 1), workAl);
    return true;
  }
  function vidRect(b) { var q = viewAt(b, NO - 1), r = b.R, fw = q[2], fh = q[2] * 9 / 16; return [q[0] + r[0] / 1600 * fw, q[1] + r[1] / 900 * fh, (r[2] - r[0]) / 1600 * fw, (r[3] - r[1]) / 900 * fh]; }
  function placeVid(b, on) {
    var v = b.v;
    if (!on) { if (v.classList.contains('is-on')) { v.classList.remove('is-on'); v.pause(); } return; }
    var r = vidRect(b), st = v.style;
    st.left = (wx(r[0]) / dpr) + 'px'; st.top = (wy(r[1]) / dpr) + 'px'; st.width = (r[2] * s) + 'px'; st.height = (r[3] * s) + 'px';
    if (b.vOk) {
      v.classList.add('is-on');
      if (!b.played) { b.played = true; try { v.currentTime = 0; } catch (e) {} var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    }
  }
  function drawFin(t) {
    if (!finImg) return;
    var X = 545.33, Y = 647, W = 453.33, H = 456.67, k = finImg.width / W;
    if (!drawFin.c) { drawFin.c = document.createElement('canvas'); drawFin.c.width = finImg.width; drawFin.c.height = finImg.height; drawFin.x = drawFin.c.getContext('2d'); }
    var o = drawFin.x, P = [[961.1, 684.2], [583.5, 900.8], [869.8, 1065.0], [940.4, 1024.6]], len = 0, seg = [], j;
    for (j = 1; j < P.length; j++) { var d = Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]); seg.push(d); len += d; }
    o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, finImg.width, finImg.height);
    o.lineWidth = 84 * k; o.lineCap = 'butt'; o.lineJoin = 'round'; o.strokeStyle = '#fff';
    o.beginPath(); o.moveTo((P[0][0] - X) * k, (P[0][1] - Y) * k);
    var left = len * t;
    for (j = 1; j < P.length && left > 0; j++) { var f = Math.min(1, left / seg[j - 1]); o.lineTo((lerp(P[j - 1][0], P[j][0], f) - X) * k, (lerp(P[j - 1][1], P[j][1], f) - Y) * k); left -= seg[j - 1]; }
    o.stroke();
    if (t > 0.97) { o.fillStyle = '#fff'; o.beginPath(); [[917.6, 1025.5], [938.8, 1037.6], [957.3, 1027.0], [936.1, 1014.8]].forEach(function (p, n) { o[n ? 'lineTo' : 'moveTo']((p[0] - X) * k, (p[1] - Y) * k); }); o.closePath(); o.lineWidth = 34 * k; o.stroke(); o.fill(); }
    o.globalCompositeOperation = 'source-in'; o.drawImage(finImg, 0, 0);
    g.drawImage(drawFin.c, wx(X), wy(Y), W * s * dpr, H * s * dpr);
  }

  var cur = -1, raf = 0, lastKey = '';
  function state(p) { for (var n = 0; n < S.length; n++) if (p < S[n].a + S[n].len || n === S.length - 1) return { g: S[n], t: cl((p - S[n].a) / S[n].len, 0, 1), n: n }; }
  function nextCam(i) { return i < 3 ? camAt(B[i + 1], 0) : CAMF; }
  function fly(a, b, t) { var e = io(t), d = Math.hypot(b.x - a.x, b.y - a.y), w = lerp(a.w, b.w, e) * (1 + Math.min(0.6, 0.18 + d / 2600) * Math.sin(Math.PI * e)); return { x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e), w: w }; }
  function setCur(k) {
    if (k === cur) return; cur = k;
    [].forEach.call(cards.children, function (c, n) { c.classList.toggle('is-cur', n === k); c.setAttribute('aria-hidden', n === k ? 'false' : 'true'); c.inert = n !== k; });
    T.forEach(function (t, n) { t.classList.toggle('is-on', n === k); t.setAttribute('aria-selected', n === k ? 'true' : 'false'); });
  }
  function bars(p) {
    T.forEach(function (t, n) {
      var a = S[1 + n * 4].a - (n ? S[n * 4].len / 2 : S[0].len), e = S[1 + n * 4 + 3].a + S[1 + n * 4 + 3].len / 2;
      t.lastChild.firstChild.style.transform = 'scaleX(' + cl((p - a) / (e - a), 0, 1).toFixed(3) + ')';
    });
  }
  function frame() {
    raf = 0; if (!cw) return;
    var p = cl((scrollY - top0) / vh, 0, L);
    if (p === lastP && !dirty) return;                                            // сцена не сдвинулась и ничего не пришло: кадр тот же
    lastP = p; dirty = false;
    var st = state(p), G = st.g, t = st.t, i = G.i, b = B[i], c, busy = false;
    // какие здания держим: текущее и следующее
    var want = {}; want[Math.min(3, i)] = 1; if (G.k === 'fly' || G.k === 'close') want[Math.min(3, i + 1)] = 1; if (G.k === 'in') want[0] = 1;
    if (i > 3) { /* финал: здания не нужны */ }
    B.forEach(function (bb, n) { if (want[n] && i <= 3) need(bb); else if (!want[n] || i > 3) drop(bb); });
    // панель
    var k = G.k === 'in' ? 0 : i > 3 ? 4 : (G.k === 'fly' && t > 0.5 ? i + 1 : i);
    setCur(k); bars(p);
    g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
    if (G.k === 'in') { setCam(fly(CAM0, camAt(B[0], 0), t)); drawTown(); }
    else if (G.k === 'open') { var pos = sm(0, 1, t) * (NO - 1), v = sm(0, 0.4, t); setCam(camAt(b, pos)); if (v < 0.999) drawTown(); if (!drawOpen(b, pos, 0, v) && v >= 0.999) drawTown(); }
    else if (G.k === 'hold') { setCam(camAt(b, NO - 1)); if (!drawOpen(b, NO - 1, 1, 1)) drawTown(); }
    else if (G.k === 'close') { var pc = (1 - sm(0.25, 1, t)) * (NO - 1), v = 1 - sm(0.6, 1, t); setCam(camAt(b, pc)); if (v < 0.999) drawTown(); if (!drawOpen(b, pc, 1 - sm(0, 0.3, t), v) && v >= 0.999) drawTown(); }
    else if (G.k === 'fly') { setCam(fly(camAt(b, 0), nextCam(i), t)); drawTown(); if (i === 3) drawFin(0); }
    else if (G.k === 'fin') { setCam(CAMF); drawTown(); drawFin(sm(0, 0.85, t)); }
    else { setCam(CAMF); drawTown(); drawFin(1); }
    B.forEach(function (bb, n) { placeVid(bb, G.k === 'hold' && n === i); });
    if (G.k !== 'hold') B.forEach(function (bb, n) { if (!(G.k === 'open' && n === i)) bb.played = bb.played && G.k === 'close' && n === i; });
    if (!town || busy) kick();
  }
  var lastP = -1, dirty = true;
  function kick() { dirty = true; if (!raf) raf = requestAnimationFrame(frame); }
  function onScroll() { if (!raf) raf = requestAnimationFrame(frame); }
  function go(k) { var a = S[1 + k * 4 + 1].a; scrollTo({ top: top0 + a * vh + 2, behavior: 'smooth' }); }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', size);
  addEventListener('load', refit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);
  size();
  window.__ms = { S: S, L: L, B: B, cam: function () { return cam; } };
})();
