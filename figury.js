// Фигуры SPS: изометрические объёмы тонкой линией, один зелёный шар = человек SPS.
// Свой маленький движок без библиотек: сцена из коробок и шаров, поворот вокруг вертикали, порядок рисования по перекрытию.
// Рисует в canvas, размер берёт с экрана (учитывает масштаб кадра и плотность пикселей). Работает, только пока фигура видна.
(function () {
  'use strict';
  var C30 = Math.cos(Math.PI / 6), RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var INK = '5,20,15', GREEN = '#429C39';
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function sm(a, b, t) { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function out(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 4); }           // кривая сайта (.22,1,.36,1), близко
  function mix(a, b, t) { return a + (b - a) * t; }

  // ---------- сцена ----------
  function box(x0, y0, z0, x1, y1, z1, o) { o = o || {}; o.k = 'box'; o.x0 = x0; o.y0 = y0; o.z0 = z0; o.x1 = x1; o.y1 = y1; o.z1 = z1; return o; }
  function ball(x, y, z, r, o) { o = o || {}; o.k = 'ball'; o.x = x; o.y = y; o.z = z; o.r = r; o.x0 = x - r; o.x1 = x + r; o.y0 = y - r; o.y1 = y + r; o.z0 = z - r; o.z1 = z + r; return o; }
  function spot(x, y, z, r, a) { return { k: 'spot', x: x, y: y, z: z, r: r, a: a, x0: x - r, x1: x + r, y0: y - r, y1: y + r, z0: z, z1: z + 0.001 }; }

  // размер холста по раскладке, без transform: лист при наезде следующего уменьшается, а холст не должен пересоздаваться
  function csize(cv) { var z = cv.currentCSSZoom; if (z && cv.clientWidth) return { width: cv.clientWidth * z, height: cv.clientHeight * z }; var r = cv.getBoundingClientRect(); return { width: r.width, height: r.height }; }
  function draw(cv, items, yaw, scale, alpha) {
    var dpr = Math.min(2, window.devicePixelRatio || 1), q = cv._q || (cv._q = csize(cv));
    var W = Math.max(1, Math.round(q.width * dpr)), H = Math.max(1, Math.round(q.height * dpr));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    var g = cv.getContext('2d'); g.clearRect(0, 0, W, H);
    var U = H / 8.4 * scale, cs = Math.cos(yaw), sn = Math.sin(yaw), ox = W / 2, oy = H * (0.57 + (draw.oy || 0)), lw = Math.max(1, 1.15 * dpr * Math.min(1, q.width / 420 + 0.35));
    var vx = cs + sn, vy = cs - sn;                                               // откуда смотрим, в осях сцены
    function P(x, y, z) { var xr = x * cs - y * sn, yr = x * sn + y * cs; return [ox + (xr - yr) * C30 * U, oy + ((xr + yr) * 0.5 - z) * U]; }
    function dep(o) { var x = (o.x0 + o.x1) / 2, y = (o.y0 + o.y1) / 2; return x * vx + y * vy + (o.z0 + o.z1) / 2; }
    var E = 1e-4, n = items.length, i, j;
    // A можно рисовать раньше B, если между ними есть плоскость, и B с нашей стороны
    function safe(a, b) {
      return (vx > 0 ? a.x1 <= b.x0 + E : a.x0 >= b.x1 - E) || (vy > 0 ? a.y1 <= b.y0 + E : a.y0 >= b.y1 - E) || a.z1 <= b.z0 + E;
    }
    var deg = [], adj = [];
    for (i = 0; i < n; i++) { deg[i] = 0; adj[i] = []; items[i]._d = dep(items[i]); }
    for (i = 0; i < n; i++) for (j = i + 1; j < n; j++) {
      var ab = safe(items[i], items[j]), ba = safe(items[j], items[i]);
      if (ab && ba) continue;
      if (!ab && !ba) { ab = items[i]._d < items[j]._d; ba = !ab; }
      if (ab) { adj[i].push(j); deg[j]++; } else { adj[j].push(i); deg[i]++; }
    }
    var order = [], done = [];
    for (var step = 0; step < n; step++) {
      var best = -1;
      for (i = 0; i < n; i++) if (!done[i] && deg[i] === 0 && (best < 0 || items[i]._d < items[best]._d)) best = i;
      if (best < 0) for (i = 0; i < n; i++) if (!done[i] && (best < 0 || items[i]._d < items[best]._d)) best = i;
      done[best] = 1; order.push(best); adj[best].forEach(function (k) { deg[k]--; });
    }
    g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = lw;
    function poly(pts, fill, stroke) { g.beginPath(); pts.forEach(function (p, k) { if (k) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.stroke(); } }
    function side(nx, ny) {                                                       // свет слева спереди: боковые грани чуть темнее верха
      var rx = nx * cs - ny * sn, ry = nx * sn + ny * cs, s = 0.5 + 0.5 * (rx * 0.29 + ry * 0.96);
      var v = function (a, b) { return Math.round(mix(a, b, s)); };
      return 'rgb(' + v(232, 247) + ',' + v(235, 248) + ',' + v(230, 245) + ')';
    }
    order.forEach(function (ix) {
      var o = items[ix], a = (o.a === undefined ? 1 : o.a) * alpha; if (a <= 0.004) return;
      g.globalAlpha = a;
      var st = 'rgba(' + INK + ',' + (o.soft ? 0.34 : 0.62) + ')';
      if (o.k === 'box') {
        var x0 = o.x0, x1 = o.x1, y0 = o.y0, y1 = o.y1, z0 = o.z0, z1 = o.z1, glass = o.glass;
        var fx = vx > 0 ? x1 : x0, fy = vy > 0 ? y1 : y0;
        poly([P(fx, y0, z0), P(fx, y1, z0), P(fx, y1, z1), P(fx, y0, z1)], glass ? 'rgba(255,255,255,.55)' : side(vx > 0 ? 1 : -1, 0), st);
        poly([P(x0, fy, z0), P(x1, fy, z0), P(x1, fy, z1), P(x0, fy, z1)], glass ? 'rgba(255,255,255,.55)' : side(0, vy > 0 ? 1 : -1), st);
        poly([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], glass ? 'rgba(255,255,255,.7)' : '#FFFFFF', st);
        if (o.hatch) {                                                            // штриховка сверху: «пыль», которую ещё не убрали
          g.save(); g.globalAlpha = a * o.hatch.a; g.strokeStyle = 'rgba(' + INK + ',.38)'; g.lineWidth = lw * 0.8; g.beginPath();
          for (var hx = x0 + 0.16; hx < x1 - 0.05; hx += 0.2) { if (hx > o.hatch.from - 0.01 && hx < o.hatch.to + 0.01) continue; var p0 = P(hx, y0 + 0.14, z1), p1 = P(hx, y1 - 0.14, z1); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); }
          g.stroke(); g.restore();
        }
      } else if (o.k === 'ball') {
        var c = P(o.x, o.y, o.z), r = o.r * U * (o.s === undefined ? 1 : o.s);
        g.beginPath(); g.arc(c[0], c[1], r, 0, 6.2832); g.fillStyle = o.white ? '#FFFFFF' : GREEN; g.fill();
        if (o.white) { g.strokeStyle = st; g.stroke(); g.beginPath(); g.ellipse(c[0], c[1], r, r * 0.5, 0, 0, 6.2832); g.stroke(); }
      } else if (o.k === 'spot') {
        var c2 = P(o.x, o.y, o.z); g.globalAlpha = alpha * o.a; g.beginPath(); g.ellipse(c2[0], c2[1], o.r * U * 1.22, o.r * U * 0.61, 0, 0, 6.2832); g.fillStyle = 'rgb(' + INK + ')'; g.fill();
      }
    });
    g.globalAlpha = 1;
  }

  // ---------- фигуры. t: секунды простоя, a: сборка 0..1 ----------
  var FIG = {
    // Подбор: решётка мест, одно свободно; человек встаёт точно в своё место, соседи расступаются и смыкаются
    podbor: function (t, a) {
      var T = 6.4, u = (t % T) / T, seat = u < 0.2 ? out(u / 0.2) : u < 0.62 ? 1 : u < 0.78 ? 1 - sm(0.62, 0.78, u) : 0;
      var gap = 0.1 + 0.16 * (1 - seat), w = 1, tot = 3 * w + 2 * gap, s0 = -tot / 2, it = [];
      it.push(box(-2.0, -2.0, -0.2, 2.0, 2.0, 0, { a: a }));
      for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) {
        var x = s0 + i * (w + gap), y = s0 + j * (w + gap), d = sm(0.08 * (i + j), 0.5 + 0.08 * (i + j), a), dz = (1 - out(d)) * 2.2;
        if (i === 1 && j === 1) { it.push(spot(x + 0.5, y + 0.5, 0, 0.36 * (0.55 + 0.45 * seat), 0.04 + 0.06 * seat)); it.push(ball(x + 0.5, y + 0.5, 0.46 + 1.5 * (1 - seat) + (1 - a) * 1.5, 0.46, { a: a })); continue; }
        it.push(box(x, y, dz, x + w, y + w, 0.56 + dz, { a: d }));
      }
      return { items: it, scale: 1.06, oy: 0.01 };
    },
    // Временный персонал: свой штат стоит ровно, пик по сменам закрывают люди SPS и уходят, когда пик прошёл
    personal: function (t, a) {
      var it = [], n = 5, w = 0.8, gap = 0.34, tot = n * w + (n - 1) * gap, s0 = -tot / 2;
      it.push(box(s0 - 0.35, -0.75, -0.22, s0 + tot + 0.35, 0.75, 0, { a: a }));
      for (var i = 0; i < n; i++) {
        var x = s0 + i * (w + gap), d = out(sm(0.07 * i, 0.55 + 0.07 * i, a)), h = 1.15 * d;
        it.push(box(x, -0.4, 0, x + w, 0.4, Math.max(0.02, h), { a: d }));
        var L = (1.55 + 1.45 * Math.sin(6.2832 * (t / 7.5 - i / n))) * a;
        for (var k = 0; k < 3; k++) { var p = out(clamp(L - k, 0, 1)); if (p > 0.01) it.push(ball(x + w / 2, 0, h + 0.36 + k * 0.72 + (1 - p) * 0.9, 0.34, { a: p, s: 0.55 + 0.45 * p })); }
      }
      return { items: it, scale: 0.84, oy: 0.06 };
    },
    // Клининг: помещение с полом из плит; человек проходит ряд за рядом, за ним плиты чистые
    kliring: function (t, a) {
      var T = 10.4, u = (t % T), it = [], R = 0.3, NX = 4, NY = 3, w = 0.92, gp = 0.08, X0 = -(NX * w + (NX - 1) * gp) / 2, Y0 = -(NY * w + (NY - 1) * gp) / 2;
      var XL = X0 + 0.34, XR = -X0 - 0.34, seg = 1.7, turn = 0.45;
      function ry(r) { return Y0 + r * (w + gp) + w / 2; }
      function e(x) { return x * x * (3 - 2 * x); }
      // ряд 0 слева направо, поворот, ряд 1 справа налево, поворот, ряд 2 слева направо, пауза, пыль возвращается
      var t1 = seg, t2 = t1 + turn, t3 = t2 + seg, t4 = t3 + turn, t5 = t4 + seg, t6 = t5 + 1.4, f;
      var bx = XL, by = ry(0), ba = 1, cut = [null, null, null], back = 0;
      if (u < t1) { bx = mix(XL, XR, e(u / seg)); cut[0] = [-9, bx]; }
      else if (u < t2) { f = e((u - t1) / turn); bx = XR; by = mix(ry(0), ry(1), f); cut[0] = [-9, 9]; }
      else if (u < t3) { bx = mix(XR, XL, e((u - t2) / seg)); by = ry(1); cut[0] = [-9, 9]; cut[1] = [bx, 9]; }
      else if (u < t4) { f = e((u - t3) / turn); bx = XL; by = mix(ry(1), ry(2), f); cut[0] = cut[1] = [-9, 9]; }
      else if (u < t5) { bx = mix(XL, XR, e((u - t4) / seg)); by = ry(2); cut[0] = cut[1] = [-9, 9]; cut[2] = [-9, bx]; }
      else if (u < t6) { bx = XR; by = ry(2); cut[0] = cut[1] = cut[2] = [-9, 9]; }
      else { f = (u - t6) / (T - t6); back = sm(0.15, 0.85, f); ba = sm(0.25, 1, Math.abs(1 - 2 * f)); if (f < 0.5) { bx = XR; by = ry(2); } else { bx = XL; by = ry(0); } }
      var xa = X0 - 0.14, xb = -X0 + 0.14, ya = Y0 - 0.14, yb = -Y0 + 0.14, wh = 0.8 * out(sm(0.3, 1, a));
      it.push(box(xa, ya, -0.2, xb, yb, 0, { a: a }));                                                // основание
      it.push(box(xa - 0.1, ya - 0.1, -0.2, xa, yb, Math.max(0.02, wh), { a: a }));                   // две задние стены: это помещение, а не полки
      it.push(box(xa, ya - 0.1, -0.2, xb, ya, Math.max(0.02, wh), { a: a }));
      for (var r = 0; r < NY; r++) for (var c = 0; c < NX; c++) {
        var x = X0 + c * (w + gp), y = Y0 + r * (w + gp), d = out(sm(0.05 * (r + c), 0.5 + 0.05 * (r + c), a));
        var h = back ? { a: back, from: 99, to: 99 } : cut[r] ? { a: 1, from: cut[r][0], to: cut[r][1] } : { a: 1, from: 99, to: 99 };
        it.push(box(x, y, 0, x + w, y + w, 0.1, { a: d, hatch: h, soft: 1 }));
      }
      it.push(spot(bx, by, 0.1, R * 0.8, 0.07 * a * ba));
      it.push(ball(bx, by, 0.1 + R + (1 - a) * 1.4, R, { a: a * ba }));
      return { items: it, scale: 1.0, oy: -0.07 };
    },
    // HR-консалтинг: снимаем крышку и опускаем стенки: видно, как устроена компания внутри и где в ней человек
    hr: function (t, a) {
      var it = [], e = (0.5 - 0.5 * Math.cos(6.2832 * t / 7)) * a, e2 = out(e), c = 0.72, g = 0.12, tot = 2 * c + g, s0 = -tot / 2;
      for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) for (var k = 0; k < 2; k++) {
        var x = s0 + i * (c + g), y = s0 + j * (c + g), z = 0.12 + k * (c + g), d = out(sm(0.06 * (i + j + k), 0.5 + 0.06 * (i + j + k), a));
        if (i === 1 && j === 1 && k === 1) { it.push(ball(x + c / 2, y + c / 2, z + c / 2, c / 2 - 0.02, { a: d })); continue; }
        it.push(box(x, y, z, x + c, y + c, z + c, { a: d, soft: 1 }));
      }
      var S = tot / 2 + 0.2, th = 0.1, o = 0.12 + 0.5 * e2, dn = 1.45 * e2, up = 0.2 + 1.05 * e2, top = 0.12 + tot + 0.12;
      it.push(box(-S, -S, -0.02, S, S, 0.08, { a: a }));                                             // основание
      it.push(box(-S - o - th, -S, 0.08, -S - o, S, top, { a: a }));                                  // задние стенки стоят
      it.push(box(-S, -S - o - th, 0.08, S, -S - o, top, { a: a }));
      it.push(box(S + o, -S, 0.08 - dn, S + o + th, S, top - dn, { a: a }));                          // передние опускаются
      it.push(box(-S, S + o, 0.08 - dn, S, S + o + th, top - dn, { a: a }));
      it.push(box(-S, -S, top + up, S, S, top + up + th, { a: a }));                                  // крышка поднимается
      return { items: it, scale: 0.84, oy: 0.03 };
    }
  };

  // ---------- 12.12 новые фигуры: шаги маршрута «Временный персонал» и кейсы ----------
  function kf(u, K) {                                                             // значение по ключам [[u, v], …], между ключами плавно
    if (u <= K[0][0]) return K[0][1];
    for (var i = 1; i < K.length; i++) if (u <= K[i][0]) { var f = (u - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return mix(K[i - 1][1], K[i][1], f * f * (3 - 2 * f)); }
    return K[K.length - 1][1];
  }
  // шесть мест бригады 3×2: общая сцена шагов 01, 04, 05, 06
  function seats(a, fn) {
    var NX = 3, NY = 2, w = 1, gp = 0.22, X0 = -(NX * w + (NX - 1) * gp) / 2, Y0 = -(NY * w + (NY - 1) * gp) / 2, it = [], C = [];
    it.push(box(X0 - 0.32, Y0 - 0.32, -0.2, -X0 + 0.32, -Y0 + 0.32, 0, { a: a }));
    for (var k = 0; k < NX * NY; k++) {
      var r = Math.floor(k / NX), c = r % 2 ? NX - 1 - (k % NX) : k % NX, x = X0 + c * (w + gp), y = Y0 + r * (w + gp);
      C.push({ x: x + w / 2, y: y + w / 2, x0: x, y0: y, w: w, d: out(sm(0.06 * k, 0.5 + 0.06 * k, a)) });
    }
    fn(it, C);
    return it;
  }
  // 01 Знакомство с проектом: считаем, сколько людей нужно. Шар обходит места, посчитанное место поднимается
  FIG.p1 = function (t, a) {
    var T = 7.6, u = (t % T) / T, R = 0.34;
    var it = seats(a, function (it, C) {
      var n = C.length, walk = clamp(u / 0.6, 0, 1) * n, back = sm(0.88, 0.98, u), ba = sm(0, 0.04, u) * (1 - sm(0.84, 0.9, u));
      C.forEach(function (c, k) { var up = out(clamp(walk - k, 0, 1)) * (1 - back); c.h = 0.08 + 0.42 * up; it.push(box(c.x0, c.y0, 0, c.x0 + c.w, c.y0 + c.w, c.h, { a: c.d, soft: up < 0.5 ? 1 : 0 })); });
      var q = clamp(walk - 0.5, 0, n - 1), i = Math.min(n - 2, Math.floor(q)), f = clamp(q - i, 0, 1), e = f * f * (3 - 2 * f);
      var bx = mix(C[i].x, C[i + 1].x, e), by = mix(C[i].y, C[i + 1].y, e), bz = 0.5 * (1 - back) + 0.08 * back + R + 0.45 * Math.sin(3.1416 * f) + (1 - a) * 1.4;
      it.push(ball(bx, by, bz, R, { a: a * ba }));
    });
    return { items: it, scale: 1.2, oy: 0.0 };
  };
  // 02 Разработка решения: три модели сотрудничества, человек примеряет каждую и встаёт на подходящую
  FIG.p2 = function (t, a) {
    var T = 8.4, u = (t % T) / T, R = 0.36, it = [], M = [{ x: -1.75, w: 1.3, h: 0.32 }, { x: 0, w: 1.0, h: 0.78 }, { x: 1.6, w: 0.74, h: 1.3 }];
    var pick = sm(0.56, 0.66, u) * (1 - sm(0.9, 0.98, u));
    it.push(box(-2.75, -1.0, -0.2, 2.3, 1.0, 0, { a: a }));
    M.forEach(function (m, k) { var d = out(sm(0.1 * k, 0.55 + 0.1 * k, a)), h = m.h * d * (k === 1 ? 1 + 0.12 * pick : 1 - 0.35 * pick); it.push(box(m.x - m.w / 2, -m.w / 2, 0, m.x + m.w / 2, m.w / 2, Math.max(0.02, h), { a: d * (k === 1 ? 1 : 1 - 0.5 * pick), soft: k === 1 ? 0 : 1 })); });
    var bx = kf(u, [[0, -1.75], [0.12, -1.75], [0.22, 0], [0.3, 0], [0.4, 1.6], [0.46, 1.6], [0.56, 0], [1, 0]]);
    var hov = kf(u, [[0, 1.75], [0.5, 1.75], [0.62, 0], [0.9, 0], [0.97, 1.75], [1, 1.75]]);
    var top = bx < -0.9 ? M[0].h : bx > 0.85 ? M[2].h : M[1].h * (1 + 0.12 * pick), base = Math.max(top, 0.78 * 1.12 * (1 - Math.min(1, Math.abs(bx) / 0.6)));
    var ba = 1 - sm(0.9, 0.95, u) + sm(0.97, 1, u);
    it.push(ball(bx, 0, Math.max(base, top) + R + hov * 0.5 + (1 - a) * 1.4, R, { a: a * clamp(ba, 0, 1) }));
    return { items: it, scale: 1.2, oy: 0.03 };
  };
  // 03 Согласование условий: две стороны сходятся, сверху ложится договор
  FIG.p3 = function (t, a) {
    var T = 7.4, u = (t % T) / T, R = 0.36, it = [], rst = sm(0.88, 0.98, u), join = sm(0.08, 0.36, u) * (1 - rst), g = 0.75 * (1 - join) + 0.04, dr = out(sm(0.4, 0.6, u)) * (1 - sm(0.86, 0.92, u));
    it.push(box(-2.05 - g, -1.0, 0, -g, 1.0, 0.42, { a: a }));
    it.push(box(g, -1.0, 0, 2.05 + g, 1.0, 0.42, { a: a }));
    it.push(ball(-1.3 - g, 0.2, 0.42 + R + (1 - a) * 1.4, R, { a: a, white: 1 }));
    it.push(ball(1.3 + g, -0.2, 0.42 + R + (1 - a) * 1.4, R, { a: a }));
    if (dr > 0.01) it.push(box(-0.62, -0.78, 0.42 + (1 - dr) * 1.5, 0.62, 0.78, 0.5 + (1 - dr) * 1.5, { a: a * sm(0, 0.3, dr) }));
    return { items: it, scale: 1.12, oy: 0.0 };
  };
  // 04 Подбор и оформление: люди по одному приходят на посчитанные места
  FIG.p4 = function (t, a) {
    var T = 8, u = (t % T) / T, R = 0.34;
    var it = seats(a, function (it, C) {
      var gone = sm(0.88, 0.97, u);
      C.forEach(function (c, k) {
        it.push(box(c.x0, c.y0, 0, c.x0 + c.w, c.y0 + c.w, 0.5, { a: c.d }));
        var p = out(sm(0.05 + 0.1 * k, 0.2 + 0.1 * k, u)) * (1 - gone);
        if (p > 0.01) it.push(ball(c.x + (1 - p) * 1.6, c.y - (1 - p) * 1.6, 0.5 + R + (1 - p) * 1.5, R, { a: a * sm(0, 0.35, p) }));
      });
    });
    return { items: it, scale: 1.2, oy: 0.0 };
  };
  // 05 Запуск проекта: бригада на местах и работает, рядом ответственный за взаимодействие
  FIG.p5 = function (t, a) {
    var R = 0.34;
    var it = seats(a, function (it, C) {
      C.forEach(function (c, k) {
        var h = 0.5 + 0.22 * Math.sin(6.2832 * (t / 3.6 - k / 6)) * a;
        it.push(box(c.x0, c.y0, 0, c.x0 + c.w, c.y0 + c.w, h, { a: c.d }));
        it.push(ball(c.x, c.y, h + R + (1 - c.d) * 1.4, R, { a: c.d }));
      });
      var d = out(sm(0.5, 1, a));
      it.push(box(-2.75, 1.5, -0.2, -2.05, 2.2, 1.25 * d, { a: d }));
      it.push(ball(-2.4, 1.85, 1.25 * d + R + (1 - d) * 1.4, R, { a: d }));
    });
    return { items: it, scale: 1.14, oy: 0.04 };
  };
  // 06 Постоянное сопровождение: человек уходит, на его место сразу встаёт другой
  FIG.p6 = function (t, a) {
    var T = 3.4, n = Math.floor(t / T), u = (t % T) / T, R = 0.34, who = [1, 4, 2, 5, 0, 3][n % 6];
    var it = seats(a, function (it, C) {
      C.forEach(function (c, k) {
        it.push(box(c.x0, c.y0, 0, c.x0 + c.w, c.y0 + c.w, 0.5, { a: c.d }));
        if (k !== who) { it.push(ball(c.x, c.y, 0.5 + R + (1 - c.d) * 1.4, R, { a: c.d })); return; }
        var o = sm(0.12, 0.42, u), i = out(sm(0.46, 0.8, u));
        if (o < 0.99) it.push(ball(c.x - o * 1.5, c.y + o * 1.5, 0.5 + R + o * 1.5, R, { a: c.d * (1 - o) }));
        if (i > 0.01) it.push(ball(c.x + (1 - i) * 1.6, c.y - (1 - i) * 1.6, 0.5 + R + (1 - i) * 1.5, R, { a: c.d * sm(0, 0.35, i) }));
      });
    });
    return { items: it, scale: 1.2, oy: 0.0 };
  };

  // ---------- кейсы: фигура показывает итог кейса, его число ----------
  // N человек: все встали на свои места
  function people(nx, ny) {
    return function (t, a) {
      // 15.12: люди всегда на местах (садятся волной, пока фигура появляется), круг = волна подскоков от угла, площадка не пустеет
      var T = 4.2, u = (t % T) / T, n = nx * ny, w = Math.min(1, 4.6 / nx), R = 0.33 * w, X0 = -nx * w / 2, Y0 = -ny * w / 2, it = [], mx = nx + ny - 2 || 1;
      it.push(box(X0 - 0.25, Y0 - 0.25, -0.2, -X0 + 0.25, -Y0 + 0.25, 0, { a: a }));
      for (var i = 0; i < nx; i++) for (var j = 0; j < ny; j++) {
        var x = X0 + (i + 0.5) * w, y = Y0 + (j + 0.5) * w, k = (i + j) / mx, p = out(sm(0.35 * k, 0.45 + 0.35 * k, a)), q = clamp((u - 0.08 - 0.5 * k) / 0.14, 0, 1), hop = Math.sin(3.1416 * q) * 0.55 * R;
        if (n <= 20) it.push(spot(x, y, 0, R * 0.8 * (1 - 0.3 * hop / R), 0.05 * a));
        if (p > 0.01) it.push(ball(x, y, R + hop + (1 - p) * 1.6, R, { a: sm(0, 0.3, p) }));
      }
      return { items: it, scale: ny > 6 ? 0.8 : ny > 3 ? 0.92 : 1.0, oy: ny > 6 ? 0.03 : 0.0 };
    };
  }
  // руководители: каждый на своей высокой опоре
  function chiefs() {
    return function (t, a) {
      var T = 4.2, u = (t % T) / T, R = 0.4, it = [], H = [1.5, 1.1, 1.1, 1.1], P = [[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75]];   // 15.12: все на опорах, по очереди привстают
      it.push(box(-1.75, -1.75, -0.2, 1.75, 1.75, 0, { a: a }));
      P.forEach(function (q, k) {
        var d = out(sm(0.08 * k, 0.5 + 0.08 * k, a)), h = H[k] * d, p = out(sm(0.2 + 0.1 * k, 0.6 + 0.1 * k, a)), g = clamp((u - 0.08 - 0.16 * k) / 0.14, 0, 1), hop = Math.sin(3.1416 * g) * 0.25;
        it.push(box(q[0] - 0.5, q[1] - 0.5, 0, q[0] + 0.5, q[1] + 0.5, Math.max(0.02, h), { a: d }));
        if (p > 0.01) it.push(ball(q[0], q[1], h + R + hop + (1 - p) * 1.6, R, { a: sm(0, 0.3, p) }));
      });
      return { items: it, scale: 0.94, oy: 0.05 };
    };
  }
  // N дней: календарь, дни закрываются по одному, в последний день человек на месте
  function days(n) {
    return function (t, a) {
      var T = 9, u = (t % T) / T, NX = 7, NY = Math.ceil(n / NX), w = 0.62, gp = 0.07, X0 = -(NX * w + (NX - 1) * gp) / 2, Y0 = -(NY * w + (NY - 1) * gp) / 2, R = 0.26, it = [];
      var walk = clamp(u / 0.66, 0, 1) * n, back = sm(0.9, 0.98, u), cx = 0, cy = 0;
      it.push(box(X0 - 0.22, Y0 - 0.22, -0.2, -X0 + 0.22, -Y0 + 0.22, 0, { a: a }));
      for (var k = 0; k < n; k++) {
        var c = k % NX, r = Math.floor(k / NX), x = X0 + c * (w + gp), y = Y0 + r * (w + gp), d = out(sm(0.3 * k / n, 0.5 + 0.3 * k / n, a)), done = clamp(walk - k, 0, 1) * (1 - back);
        it.push(box(x, y, 0, x + w, y + w, 0.08 + 0.1 * done, { a: d, soft: 1, hatch: { a: 1 - done, from: 99, to: 99 } }));
        if (k === Math.min(n - 1, Math.floor(walk))) { cx = x + w / 2; cy = y + w / 2; }
      }
      var f = walk >= n ? 1 : walk - Math.floor(walk), ba = sm(0, 0.03, u) * (1 - sm(0.86, 0.92, u));
      it.push(ball(cx, cy, 0.18 + R + 0.3 * Math.sin(3.1416 * f) + (1 - a) * 1.4, R, { a: a * ba }));
      return { items: it, scale: NY > 5 ? 0.82 : NY > 3 ? 0.95 : 1.05, oy: NY > 5 ? 0.02 : NY > 3 ? 0.0 : -0.02 };
    };
  }
  // сравнение: пять разных условий, человек проходит по каждому
  function compare() {
    return function (t, a) {
      var T = 9, u = (t % T) / T, H = [0.9, 1.5, 0.7, 1.25, 1.05], n = 5, w = 0.8, gp = 0.34, tot = n * w + (n - 1) * gp, s0 = -tot / 2, R = 0.34, it = [];
      it.push(box(s0 - 0.35, -0.75, -0.22, s0 + tot + 0.35, 0.75, 0, { a: a }));
      for (var i = 0; i < n; i++) { var x = s0 + i * (w + gp), d = out(sm(0.07 * i, 0.55 + 0.07 * i, a)); it.push(box(x, -0.4, 0, x + w, 0.4, Math.max(0.02, H[i] * d), { a: d })); }
      var q = clamp(u / 0.8, 0, 1) * (n - 1), k = Math.min(n - 2, Math.floor(q)), f = clamp((q - k) / 0.55, 0, 1), e = f * f * (3 - 2 * f), ba = sm(0, 0.04, u) * (1 - sm(0.9, 0.96, u));
      it.push(ball(s0 + w / 2 + (k + e) * (w + gp), 0, mix(H[k], H[k + 1], e) + R + 0.5 * Math.sin(3.1416 * e) + (1 - a) * 1.4, R, { a: a * ba }));
      return { items: it, scale: 0.84, oy: 0.07 };
    };
  }
  // порядок кейсов в данных страницы: 12, 15, 50, 4 директора, 18, 25 дней, 100, 43 дня, 1–2 недели, 5 конкурентов
  var CASE = ['k12', 'k15', 'k50', 'k4', 'k18', 'k25', 'k100', 'k43', 'k14', 'k5'];
  FIG.k12 = people(4, 3); FIG.k15 = people(5, 3); FIG.k50 = people(10, 5); FIG.k4 = chiefs(); FIG.k18 = people(6, 3);
  FIG.k25 = days(25); FIG.k100 = people(10, 10); FIG.k43 = days(43); FIG.k14 = days(14); FIG.k5 = compare();
  // кадр для режима «уменьшить движение»: итог виден целиком (все люди на местах, все дни закрыты)
  ['k12', 'k15', 'k50', 'k18', 'k100'].forEach(function (k) { FIG[k].rest = 4.0; }); FIG.k4.rest = 4.0; ['k25', 'k43', 'k14'].forEach(function (k) { FIG[k].rest = 6.8; }); FIG.k5.rest = 3.6;
  FIG.p1.rest = 5.3; FIG.p2.rest = 6.3; FIG.p3.rest = 5.2; FIG.p4.rest = 5.6; FIG.p5.rest = 1; FIG.p6.rest = 0;

  // ключ кадра: те же положения и прозрачность всех предметов = тот же рисунок
  function key4(fig, yaw, sc, al) {
    var k = yaw.toFixed(3) + '|' + sc.toFixed(3) + '|' + al.toFixed(3) + '|' + (fig.oy || 0), it = fig.items, o;
    for (var i = 0; i < it.length; i++) { o = it[i]; k += '|' + o.x0.toFixed(3) + ',' + o.y0.toFixed(3) + ',' + o.z0.toFixed(3) + ',' + o.x1.toFixed(3) + ',' + o.y1.toFixed(3) + ',' + o.z1.toFixed(3) + ',' + (o.a === undefined ? 1 : o.a).toFixed(3) + ',' + (o.s === undefined ? 1 : o.s).toFixed(3) + (o.hatch ? ',' + o.hatch.a.toFixed(3) : ''); }
    return k;
  }

  // ---------- сцена на странице: появление, простой, уход ----------
  function Stage(cv, name) {
    var self = this, t0 = performance.now(), vis = false, raf = 0, st = { a: 0, yaw: -1.2, sc: 0.62, al: 0 }, tgt = name, phase = 'in', pt = performance.now(), next = null, last = '', lt = 0, tc = 0;
    function off(n) { var f = FIG[n]; return f.rest === undefined ? 2.2 : f.rest; }   // 15.12: фигура начинается с кадра, где всё на месте
    this.name = name;
    function frame(now) {
      raf = 0; if (!vis) return;
      if (now - lt < 12) { raf = requestAnimationFrame(frame); return; } lt = now;   // экран 120 Гц: не чаще 60 кадров в секунду
      var p = (now - pt) / 1000, f;
      if (phase === 'in') { f = out(p / 0.65); st.a = clamp(p / 0.7, 0, 1); st.yaw = -1.15 * (1 - f); st.sc = mix(0.62, 1, f); st.al = sm(0, 0.3, p); cv.style.filter = p < 0.3 ? 'blur(' + (10 * (1 - sm(0, 0.3, p))).toFixed(1) + 'px)' : ''; if (p >= 0.72) { phase = 'idle'; t0 = now; } }
      else if (phase === 'out') { f = sm(0, 0.4, p); st.yaw = 0.5 * f * f; st.sc = mix(1, 0.78, f); st.al = 1 - f; cv.style.filter = 'blur(' + (10 * f).toFixed(1) + 'px)'; if (p >= 0.4) { tgt = next; self.name = tgt; phase = 'in'; pt = now; t0 = now; st.a = 0; } }
      if (phase === 'idle') tc = off(tgt) + (now - t0) / 1000; else if (phase === 'in') tc = off(tgt);   // уход: время стоит
      var t = tc, fn = FIG[tgt], fig = fn(RM ? (fn.rest === undefined ? 2.2 : fn.rest) : t, RM ? 1 : st.a);   // без движения: кадр, где мысль фигуры видна целиком
      var yaw = RM ? 0 : st.yaw, sc = fig.scale * (RM ? 1 : st.sc), al = RM ? 1 : st.al, key = key4(fig, yaw, sc, al);
      if (key !== last) { last = key; draw.oy = fig.oy || 0; draw(cv, fig.items, yaw, sc, al); }   // фигура стоит: холст не трогаем
      if (!RM || phase !== 'idle') raf = requestAnimationFrame(frame);
    }
    this.show = function (n) { if (n === tgt && phase !== 'out') return; next = n; if (RM) { tgt = n; self.name = n; phase = 'idle'; kick(); return; } if (phase !== 'out') { phase = 'out'; pt = performance.now(); } kick(); };
    function kick() { if (vis && !raf) raf = requestAnimationFrame(frame); }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { var v = en[0].isIntersecting; if (v && !vis) { vis = true; if (phase === 'in' && st.al === 0) pt = performance.now(); kick(); } vis = v; }, { threshold: 0, rootMargin: '0px 0px 15% 0px' }).observe(cv);
    else { vis = true; kick(); }
    function refit() { cv._q = null; last = ''; kick(); }                        // размер поменялся: перемерить и перерисовать
    if ('ResizeObserver' in window) new ResizeObserver(refit).observe(cv);
    addEventListener('resize', refit);
  }
  window.SPSFig = { Stage: Stage, FIG: FIG, draw: draw, CASE: CASE };

  // ---------- на странице: блок с data-figs показывает фигуру открытого пункта списка рядом ----------
  function boot() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-figs]'), function (fig) {
      var names = fig.getAttribute('data-figs').split(','), labels = (fig.getAttribute('data-figs-alt') || '').split('|'), cv = fig.querySelector('canvas');
      var sec = fig.closest('section') || document, list = sec.querySelector('.fx-dirs'); if (!cv || !list) return;
      var rows = list.querySelectorAll('.fx-dir'), cur = 0;
      Array.prototype.forEach.call(rows, function (r, i) { if (r.classList.contains('is-open')) cur = i; });
      var st = new Stage(cv, names[cur]); if (labels[cur]) cv.setAttribute('aria-label', labels[cur]);
      new MutationObserver(function () {
        Array.prototype.forEach.call(rows, function (r, i) { if (r.classList.contains('is-open') && i !== cur) { cur = i; st.show(names[i]); if (labels[i]) cv.setAttribute('aria-label', labels[i]); } });
      }).observe(list, { attributes: true, subtree: true, attributeFilter: ['class'] });
    });
    // кейсы: фигура по номеру кейса, который стоит в блоке (номер ставит fx.js в data-case-k)
    Array.prototype.forEach.call(document.querySelectorAll('[data-case-fig]'), function (fig) {
      var cv = fig.querySelector('canvas'), sec = fig.closest('section'); if (!cv || !sec) return;
      function nm() { return CASE[+sec.getAttribute('data-case-k') || 0] || CASE[0]; }
      var st = new Stage(cv, nm());
      new MutationObserver(function () { st.show(nm()); }).observe(sec, { attributes: true, attributeFilter: ['data-case-k'] });
    });
    // одна фигура без переключателя: <… data-fig="podbor"><canvas></canvas></…>
    Array.prototype.forEach.call(document.querySelectorAll('[data-fig]'), function (fig) {
      var cv = fig.querySelector('canvas'); if (cv && FIG[fig.getAttribute('data-fig')]) new Stage(cv, fig.getAttribute('data-fig'));
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
