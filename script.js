/* ============================================================
   AGENCY ROOFING CO. — script.js
   Progressive enhancement only. Site works without it.
   ============================================================ */

(function () {
  'use strict';

  /* ------------ Year stamp ------------ */
  var yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ------------ Sticky nav scroll state ------------ */
  var nav = document.getElementById('nav');
  if (nav) {
    var onScroll = function () {
      if (window.scrollY > 24) nav.classList.add('scrolled');
      else nav.classList.remove('scrolled');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ------------ Rose gold lines in the header: the light moves with the phone ------------
     Android reads the tilt straight away. iPhones only allow it after a tap and a yes, so we never
     ask on our own: tapping the lines turns it on. Until then scrolling and touch move the light. */
  if (nav) {
    var topo = document.createElement('span');
    topo.className = 'nav-topo';
    topo.setAttribute('aria-hidden', 'true');
    topo.innerHTML = '<i class="t-shade"></i><i class="t-metal"></i><i class="t-edge"></i><i class="t-sun"></i>';
    /* Glints sit on the lines: x from the right edge, y from the top */
    var glints = [[9.2, 62.2], [82.6, 14.6], [94.4, 48.0], [131.1, 19.8], [156.4, 42.7]].map(function (g) {
      var b = document.createElement('b');
      b.style.right = g[0] - 15 + 'px'; b.style.top = g[1] + 'px';
      topo.appendChild(b);
      return { el: b, x: g[0], y: g[1] };
    });
    nav.insertBefore(topo, nav.firstChild);

    var light = { x: 0.15, y: 0, tx: 0.15, ty: 0 };
    var width = topo.offsetWidth || 285;
    var lim = function (v) { return Math.max(-1, Math.min(1, v)); };
    var paint = function () {
      topo.style.setProperty('--lx', light.x.toFixed(3));
      topo.style.setProperty('--ly', light.y.toFixed(3));
      glints.forEach(function (g) {
        var d = Math.abs((0.56 + light.x * 0.42) * width - (width - g.x)) / 34 + Math.abs(light.y * 40 + 42 - g.y) / 110;
        var o = Math.max(0, 1 - d);
        g.el.style.opacity = (o * 0.6).toFixed(2);
        g.el.style.transform = 'scale(' + (0.4 + o * 0.7).toFixed(2) + ')';
      });
    };
    paint();

    if (!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      var tilting = false, pushed = 0, rest = null, odd = false;
      var aim = function (x, y) { light.tx = lim(x); light.ty = lim(y); pushed = Date.now(); };

      var onTilt = function (e) {
        if (e.gamma === null || e.beta === null) return;
        var turn = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
        var side = e.gamma, tip = e.beta;
        if (turn === 90) { side = e.beta; tip = -e.gamma; }
        else if (turn === 270 || turn === -90) { side = -e.beta; tip = e.gamma; }
        /* However they hold the phone becomes "level", so small tilts always show */
        if (!rest) rest = { s: side, t: tip };
        rest.s += (side - rest.s) * 0.006; rest.t += (tip - rest.t) * 0.006;
        tilting = true;
        aim((side - rest.s) / 20, (tip - rest.t) / 20);
      };
      var needsAsk = window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function';
      /* Always listen: a phone that wants permission first simply sends nothing until it has it */
      if (window.DeviceOrientationEvent) window.addEventListener('deviceorientation', onTilt);
      if (needsAsk) {
        nav.addEventListener('click', function (e) {
          if (tilting || e.target.closest('a, button, .mobile-menu') || e.clientX < window.innerWidth / 2) return;
          DeviceOrientationEvent.requestPermission().catch(function () {});
        });
      }

      window.addEventListener('pointermove', function (e) {
        if (!tilting) aim(e.clientX / window.innerWidth * 2 - 1, e.clientY / window.innerHeight * 2 - 1);
      }, { passive: true });
      window.addEventListener('scroll', function () {
        var y = window.scrollY;
        if (!tilting) aim(Math.sin(y / 260), Math.cos(y / 340) * 0.6);
      }, { passive: true });

      var prev = 0;
      requestAnimationFrame(function step(t) {
        requestAnimationFrame(step);
        var idle = Date.now() - pushed > 2500;
        /* Left alone, the light drifts slowly, at half the frame rate to spare the battery */
        if (idle) {
          odd = !odd; if (odd) return;
          if (!tilting) { light.tx = Math.sin(t / 2600) * 0.85; light.ty = Math.cos(t / 3700) * 0.5; }
        }
        /* Timed, not per frame, so it keeps up with the hand on slower phones */
        var ease = 1 - Math.exp(-Math.min(120, t - prev) / (idle ? 420 : 95));
        prev = t;
        var dx = (light.tx - light.x) * ease, dy = (light.ty - light.y) * ease;
        if (Math.abs(dx) + Math.abs(dy) < 0.0006) return;
        light.x += dx; light.y += dy;
        paint();
      });
    }
  }

  /* ------------ Mobile menu toggle ------------ */
  var toggle = document.getElementById('navToggle');
  var menu = document.getElementById('mobileMenu');

  if (toggle && menu) {
    var setMenu = function (open) {
      toggle.classList.toggle('open', open);
      menu.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      menu.setAttribute('aria-hidden', open ? 'false' : 'true');
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };

    toggle.addEventListener('click', function () {
      var isOpen = menu.classList.contains('open');
      setMenu(!isOpen);
    });

    /* Close menu when any link inside it is tapped */
    Array.prototype.forEach.call(menu.querySelectorAll('a'), function (a) {
      a.addEventListener('click', function () { setMenu(false); });
    });

    /* Close menu on escape */
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.classList.contains('open')) setMenu(false);
    });
  }

  /* ------------ Contact form → mailto fallback ------------
     GitHub Pages has no backend. Compose a prefilled email
     and hand it off to the user's mail client.
  ------------------------------------------------------------ */
  var form = document.getElementById('contactForm');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var name = (document.getElementById('name').value || '').trim();
      var phone = (document.getElementById('phone').value || '').trim();
      var email = (document.getElementById('email').value || '').trim();
      var projectType = (document.getElementById('projectType').value || '').trim();
      var message = (document.getElementById('message').value || '').trim();

      /* Light validation — require name + phone */
      if (!name || !phone) {
        alert('Please add at least your name and phone so we can reach you.');
        if (!name) document.getElementById('name').focus();
        else document.getElementById('phone').focus();
        return;
      }

      var subject = 'Agency Roofing Estimate Request — ' + name;

      var bodyLines = [
        'Hi Orlando,',
        '',
        'I\'d like to request an estimate from Agency Roofing Co.',
        '',
        '— Name: ' + name,
        '— Phone: ' + phone
      ];
      if (email) bodyLines.push('— Email: ' + email);
      if (projectType) bodyLines.push('— Project type: ' + projectType);
      if (message) {
        bodyLines.push('');
        bodyLines.push('Details:');
        bodyLines.push(message);
      }
      bodyLines.push('');
      bodyLines.push('Thanks,');
      bodyLines.push(name);

      var body = bodyLines.join('\n');

      var mailto = 'mailto:orlando.montanez@agencyroofingco.com'
        + '?subject=' + encodeURIComponent(subject)
        + '&body=' + encodeURIComponent(body);

      window.location.href = mailto;
    });
  }

  /* ------------ Animated lessons (parapet, drainage): play through the steps, or tap one ------------ */
  Array.prototype.forEach.call(document.querySelectorAll('.pw'), function (pw) {
    var tabs = pw.querySelectorAll('.pw-tab');
    var caps = pw.querySelectorAll('.pw-cap');
    var again = pw.querySelector('.pw-replay');
    var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var last = tabs.length, timer = null, left = 0, since = 0, step = 1, auto = false, seen = false;
    var time = function (n) { return +tabs[n - 1].getAttribute('data-ms') || (n < 5 ? 6200 : 5200); };
    var show = function (n) {
      step = n;
      pw.setAttribute('data-step', n);
      Array.prototype.forEach.call(tabs, function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-go') === n ? 'true' : 'false'); });
      Array.prototype.forEach.call(caps, function (c) { c.classList.toggle('is-on', +c.getAttribute('data-cap') === n); });
      pw.dispatchEvent(new CustomEvent('lessonstep', { detail: n }));
    };
    var restart = function (n) { pw.setAttribute('data-step', '0'); pw.getBoundingClientRect(); show(n); };
    var stop = function () { auto = false; clearTimeout(timer); pw.classList.remove('is-auto'); again.hidden = still; };
    var wait = function (ms) { left = ms; since = Date.now(); clearTimeout(timer); timer = setTimeout(next, ms); };
    var next = function () {
      if (step >= last) { stop(); return; }
      show(step + 1);
      pw.style.setProperty('--dur', time(step) + 'ms');
      wait(time(step));
    };
    var play = function () {
      auto = true; again.hidden = true;
      pw.style.setProperty('--dur', time(1) + 'ms');
      pw.classList.add('is-auto');
      restart(1); wait(time(1));
    };
    pw.classList.add('is-live');
    show(1);
    pw.addEventListener('click', function (e) {
      var hit = e.target.closest('[data-go]');
      if (!hit) return;
      seen = true; /* a tap always wins over the autoplay */
      stop();
      pw.querySelector('.pw-caps').setAttribute('aria-live', 'polite');
      restart(+hit.getAttribute('data-go'));
    });
    again.addEventListener('click', play);
    if (!still && 'IntersectionObserver' in window) {
      /* Starts when the drawing is on screen, rests while it isn't */
      new IntersectionObserver(function (es) {
        var on = es[es.length - 1].isIntersecting;
        pw.classList.toggle('is-off', !on);
        if (on && !seen) { seen = true; play(); return; }
        if (!auto) return;
        if (on) wait(left);
        else { clearTimeout(timer); left = Math.max(400, left - (Date.now() - since)); }
      }, { threshold: 0.3 }).observe(pw.querySelector('.pw-stage'));
    }
  });

  /* ------------ Drainage lesson, last step: the house in 3D. Turns once on its own, then drag it ------------ */
  var spin = document.getElementById('drSpin');
  if (spin && spin.getContext) {
    var house = document.getElementById('drainage'), cx = spin.getContext('2d');
    var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var U = 300, V = 212, W = 62, E = 9, CAN = [78, 222], START = Math.PI / 4;
    var yaw = START, solid = 1, zoom = 0.9, t0 = null, turned = 0, before = 0, live = false, held = null, dash = 0, sn, cs, unit;
    var hgt = function (v) { return 4 + 36 * (1 - v / V); };
    var pt = function (p) {
      var u = p[0] - 150, v = p[1] - 106, k = 1.2247 * zoom, ease = (1 - zoom) / 0.1;
      return [(229.7 + ease * 0.3 + k * (u * cs - v * sn)) * unit, (224 - ease * 14 + k * 0.5774 * (u * sn + v * cs) - p[2] * zoom) * unit];
    };
    var trace = function (ps) { cx.beginPath(); ps.forEach(function (p, i) { var q = pt(p); if (i) cx.lineTo(q[0], q[1]); else cx.moveTo(q[0], q[1]); }); };
    var face = function (ps, fill, edge, a) { trace(ps); cx.closePath(); cx.globalAlpha = a === undefined ? 1 : a; cx.fillStyle = fill; cx.fill(); if (edge) { cx.strokeStyle = edge; cx.lineWidth = unit; cx.stroke(); } cx.globalAlpha = 1; };
    var line = function (ps, color, w, d) { trace(ps); cx.strokeStyle = color; cx.lineWidth = w * unit; cx.lineCap = 'round'; cx.setLineDash(d ? [d[0] * unit, d[1] * unit] : []); cx.lineDashOffset = d ? -dash * unit : 0; cx.stroke(); cx.setLineDash([]); };
    /* Walls catch more or less light as they turn */
    var lit = function (nu, nv, lo, hi) { var k = 0.5 + 0.5 * (nu * cs - nv * sn); return 'rgb(' + lo.map(function (c, i) { return Math.round(c + (hi[i] - c) * k); }).join(',') + ')'; };
    var near = function (nu, nv) { return nu * sn + nv * cs; };
    var tag = function (p, text, dx, dy, a) {
      if (a <= 0) return;
      var q = pt(p), x = q[0] + dx * unit, y = q[1] + dy * unit;
      cx.globalAlpha = a; cx.font = '600 ' + 15 * unit + 'px Inter, sans-serif';
      var w = cx.measureText(text).width / 2 + 10 * unit;
      x = Math.max(w + 3 * unit, Math.min(460 * unit - w - 3 * unit, x)); y = Math.max(28 * unit, y); if (dy > 0) y += 20 * unit;
      cx.strokeStyle = '#F0C8C2'; cx.lineWidth = 1.4 * unit; cx.beginPath(); cx.moveTo(q[0], q[1]); cx.lineTo(x, dy > 0 ? y - 24 * unit : y); cx.stroke();
      cx.fillStyle = '#F0C8C2'; cx.beginPath(); cx.arc(q[0], q[1], 3 * unit, 0, 7); cx.fill();
      cx.fillStyle = '#1C1A18'; cx.fillRect(x - w, y - 24 * unit, w * 2, 26 * unit); cx.strokeStyle = 'rgba(240,200,194,.55)'; cx.lineWidth = unit; cx.strokeRect(x - w, y - 24 * unit, w * 2, 26 * unit);
      cx.fillStyle = '#F4F0E8'; cx.textAlign = 'center'; cx.fillText(text, x, y - 6 * unit); cx.globalAlpha = 1;
    };
    var spout = function (c) {
      var L = V + E + 26, fall = pt([c, L, 0]);
      face([[c - 9, V, 2], [c + 9, V, 2], [c + 9, L, -1], [c - 9, L, -1]], '#8F877A');
      line([[c, V, 4], [c, L, 1]], '#A9D6E6', 6, [10, 6]);
      [[-9, near(-1, 0)], [9, near(1, 0)]].sort(function (a, b) { return a[1] - b[1]; }).forEach(function (s, i) { face([[c + s[0], V, 13], [c + s[0], L, 10], [c + s[0], L, -1], [c + s[0], V, 2]], i ? '#D8D2C8' : '#A39A8C'); });
      cx.strokeStyle = '#8FC3D6'; cx.globalAlpha = 0.85; cx.lineWidth = 5.5 * unit; cx.setLineDash([9 * unit, 5 * unit]); cx.lineDashOffset = -dash * unit;
      cx.beginPath(); cx.moveTo(fall[0], fall[1]); cx.lineTo(fall[0], fall[1] + 74 * zoom * unit); cx.stroke(); cx.setLineDash([]); cx.globalAlpha = 1;
    };
    var opening = function (f, a, b) {
      face([f(a, -24), f(b, -24), f(b, -52), f(a, -52)], '#2A2724', 'rgba(244,240,232,.75)');
      line([f((a + b) / 2, -24), f((a + b) / 2, -52)], 'rgba(244,240,232,.6)', 1.2);
    };
    var SIDES = [
      { n: [0, 1], a: [-E, V + E], b: [U + E, V + E], ia: [0, V], ib: [U, V], at: function (p, z) { return [p, V + E, z]; }, w: [[4, 32], [126, 160], [256, 286]] },
      { n: [1, 0], a: [U + E, V + E], b: [U + E, -E], ia: [U, V], ib: [U, 0], at: function (p, z) { return [U + E, p, z]; }, w: [[40, 74], [138, 172]] },
      { n: [0, -1], a: [U + E, -E], b: [-E, -E], ia: [U, 0], ib: [0, 0], at: function (p, z) { return [p, -E, z]; }, w: [[34, 68], [133, 167], [232, 266]] },
      { n: [-1, 0], a: [-E, -E], b: [-E, V + E], ia: [0, 0], ib: [0, V], at: function (p, z) { return [-E, p, z]; }, w: [[40, 74], [138, 172]] }
    ];
    var z = function (p, h) { return [p[0], p[1], h]; };
    var drawHouse = function () {
      var box = spin.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      if (!box.width) return;
      if (spin.width !== Math.round(box.width * dpr)) { spin.width = Math.round(box.width * dpr); spin.height = Math.round(box.height * dpr); }
      unit = spin.width / 460; sn = Math.sin(yaw); cs = Math.cos(yaw);
      cx.clearRect(0, 0, spin.width, spin.height);
      var g = pt([150, 106, -72]), sh = cx.createRadialGradient(0, 0, 0, 0, 0, 226 * unit);
      sh.addColorStop(0, 'rgba(0,0,0,.6)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
      cx.save(); cx.translate(g[0], g[1]); cx.scale(1, 0.55); cx.fillStyle = sh; cx.fillRect(-230 * unit, -230 * unit, 460 * unit, 460 * unit); cx.restore();
      var front = near(0, 1), crick = [96, 204];
      if (front <= 0) CAN.forEach(spout);
      SIDES.forEach(function (s) {
        if (near(s.n[0], s.n[1]) >= 0) return;
        face([z(s.ia, W), z(s.ib, W), z(s.ib, 0), z(s.ia, 0)], lit(-s.n[0], -s.n[1], [158, 112, 88], [214, 168, 144]));
      });
      /* roof, cricket, water */
      var hi = pt([150, 0, 40]), lo = pt([150, V, 4]), gr = cx.createLinearGradient(hi[0], hi[1], lo[0], lo[1]);
      gr.addColorStop(0, '#FFFFFF'); gr.addColorStop(0.55, '#ECE6DB'); gr.addColorStop(1, '#C9C0B2');
      face([[0, 0, 40], [U, 0, 40], [U, V, 4], [0, V, 4]], gr);
      [53, 106, 159].forEach(function (v) { line([[0, v, hgt(v)], [U, v, hgt(v)]], 'rgba(107,100,92,.3)', 1); });
      if (front < 0) CAN.forEach(function (c) { face([[c - 10, V, 18], [c + 10, V, 18], [c + 10, V, 4], [c - 10, V, 4]], '#17120F', '#D8D2C8'); });
      [[24, 0], [62, 0], [238, 1], [276, 1]].forEach(function (f) { line([[f[0], 14, hgt(14)], [f[0], 110, hgt(110)], [(f[0] + CAN[f[1]]) / 2, 170, hgt(170)], [CAN[f[1]], V, 5]], '#4F93AD', 3.2, [7, 15]); });
      [[100, 0, 108], [136, 0, 122], [164, 1, 178], [200, 1, 192]].forEach(function (f) { line([[f[0], 14, hgt(14)], [f[0], 96, hgt(96)], [f[2], V - 72, hgt(V - 72)], [(f[2] + CAN[f[1]]) / 2, V - 24, hgt(V - 24)], [CAN[f[1]], V, 5]], '#4F93AD', 3.2, [7, 15]); });
      var R = [150, V, 28], T = [150, V - 74, hgt(V - 74)];
      crick.map(function (u, i) { return { p: [[u, V, 4], R, T], d: (u - 150) * sn, f: i ? '#D99A92' : '#F0C8C2' }; }).sort(function (a, b) { return a.d - b.d; }).forEach(function (f) { face(f.p, f.f, '#974930'); });
      line([R, T], 'rgba(255,255,255,.7)', 1.5);
      /* near walls go solid so you can see what they hide */
      SIDES.forEach(function (s) {
        if (near(s.n[0], s.n[1]) < 0) return;
        var c = lit(s.n[0], s.n[1], [160, 112, 88], [222, 178, 154]);
        if (solid < 1) {
          face([z(s.a, 0), z(s.b, 0), z(s.b, -72), z(s.a, -72)], c);
          face([z(s.a, W), z(s.b, W), z(s.b, 0), z(s.a, 0)], c, null, 0.14 + 0.86 * solid);
        } else face([z(s.a, W), z(s.b, W), z(s.b, -72), z(s.a, -72)], c, c);
        s.w.forEach(function (w) { opening(s.at, w[0], w[1]); });
      });
      SIDES.forEach(function (s) { face([z(s.a, W), z(s.b, W), z(s.ib, W), z(s.ia, W)], '#E9C6B1', '#F1D8C8', near(s.n[0], s.n[1]) < 0 ? 1 : 0.34 + 0.66 * solid); });
      if (front > 0) CAN.forEach(spout);
      var seen = Math.max(0, Math.min(1, (-front - 0.25) * 4)) * solid;
      tag([150, V + E, W], 'Top of parapet', 0, -22, seen);
      tag([150, V - 34, hgt(V - 34) + 12], 'Cricket', 0, 66, seen);
    };
    var tick = function (now) {
      if (!live) return;
      requestAnimationFrame(tick);
      var dt = before ? Math.min(60, now - before) : 16; before = now;
      if (house.classList.contains('is-off')) return;
      if (!calm) dash += dt * 0.024;
      if (t0 !== null) {
        turned += dt;
        var a = Math.max(0, Math.min(1, (turned - 450) / 900)), k = Math.max(0, Math.min(1, (turned - 1100) / 15000));
        solid = a; zoom = 1 - 0.1 * a * (2 - a);
        /* eases in and out, and lingers halfway, where the cricket sits against the far wall */
        var m = k < 0.1 ? k * k / 0.18 : k > 0.9 ? 1 - (1 - k) * (1 - k) / 0.18 : (k - 0.05) / 0.9;
        yaw = START + Math.PI * 2 * m + 0.6 * Math.sin(Math.PI * 2 * m);
        if (k >= 1) { t0 = null; house.classList.add('can-turn'); }
      }
      drawHouse();
    };
    house.addEventListener('lessonstep', function (e) {
      if (e.detail !== 5) { live = false; return; }
      before = 0; turned = 0; held = null;
      house.classList.toggle('can-turn', calm);
      if (calm) { t0 = null; solid = 1; zoom = 0.9; yaw = START + Math.PI; } else { t0 = 1; solid = 0; zoom = 1; yaw = START; }
      if (!live) { live = true; requestAnimationFrame(tick); }
      if (spin.getBoundingClientRect().width) drawHouse();
    });
    var grab = function () { t0 = null; solid = 1; zoom = 0.9; house.classList.add('is-turned'); };
    spin.addEventListener('pointerdown', function (e) { held = e.clientX; spin.setPointerCapture(e.pointerId); });
    spin.addEventListener('pointermove', function (e) {
      if (held === null) return;
      if (t0 !== null && Math.abs(e.clientX - held) < 4) return;
      grab(); yaw -= (e.clientX - held) * 0.011; held = e.clientX;
    });
    ['pointerup', 'pointercancel'].forEach(function (n) { spin.addEventListener(n, function () { held = null; }); });
    spin.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault(); grab(); yaw += e.key === 'ArrowLeft' ? 0.2 : -0.2;
    });
  }

  /* ------------ Before / after slider ------------ */
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var compare = document.getElementById('compare');
  if (compare) {
    var range = compare.querySelector('input');
    var touched = false;
    var setPos = function (v) { compare.style.setProperty('--pos', v + '%'); };
    range.addEventListener('input', function () { touched = true; setPos(range.value); });
    range.addEventListener('pointerdown', function () { touched = true; });

    /* First time it's on screen, wipe from "before" to the middle so people see it moves */
    if (!reduce && 'IntersectionObserver' in window) {
      setPos(96);
      var cio = new IntersectionObserver(function (es) {
        if (!es[es.length - 1].isIntersecting) return;
        cio.disconnect();
        var t0 = null;
        requestAnimationFrame(function step(t) {
          if (touched) return;
          if (t0 === null) t0 = t;
          var k = Math.min(1, (t - t0) / 1500);
          setPos(96 - 46 * (1 - Math.pow(1 - k, 4)));
          if (k < 1) requestAnimationFrame(step);
        });
      }, { threshold: 0.45 });
      cio.observe(compare);
    }
  }

  if (reduce || !('IntersectionObserver' in window)) return;

  /* ------------ Roof install: starts when the drawing is on screen, can be replayed ------------ */
  var heroRoof = document.getElementById('heroRoof');
  var replay = document.getElementById('roofReplay');
  if (heroRoof && replay) {
    var ready = null;
    var play = function () {
      heroRoof.classList.add('is-reset');
      heroRoof.getBoundingClientRect();
      heroRoof.classList.remove('is-reset', 'is-waiting');
      replay.hidden = true;
      clearTimeout(ready);
      ready = setTimeout(function () { replay.hidden = false; }, 9800);
    };
    heroRoof.classList.add('is-waiting');
    var rio = new IntersectionObserver(function (es) {
      if (!es[es.length - 1].isIntersecting) return;
      rio.disconnect();
      play();
    }, { threshold: 0.35 });
    rio.observe(document.getElementById('roofLayers'));
    replay.addEventListener('click', play);
  }

  /* ------------ Reveal on scroll ------------ */
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      e.target.classList.add('is-in');
      /* Drop the classes afterwards so hover effects keep their own timing */
      setTimeout(function () { e.target.classList.remove('reveal', 'reveal-title', 'is-in'); e.target.style.removeProperty('--d'); }, 1600);
    });
  }, { rootMargin: '0px 0px -8% 0px' });

  var fold = window.innerHeight;
  var targets = '.section-title, .credentials-title, .owner-title, .section-lede, .service-list li, .service-card, ' +
    '.why-card, .owner-frame, .compare, .work-shots figure, .review, .process-item, .cred-item, .faq-item, .quote-block, .contact-form';
  /* Homepage: only the headings come in, so the roof stays the main motion */
  if (document.body.classList.contains('home')) targets = '.section-title, .credentials-title, .owner-title';
  Array.prototype.forEach.call(document.querySelectorAll(targets), function (el) {
    if (el.getBoundingClientRect().top < fold) return;
    var isTitle = /title/.test(el.className);
    /* Side-by-side items follow each other in; stacked lists don't need a delay */
    if (/service-card|why-card|review|cred-item/.test(el.className)) {
      var n = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.style.setProperty('--d', (n % 3) * 0.09 + 's');
    }
    el.classList.add('reveal');
    if (isTitle) el.classList.add('reveal-title');
    io.observe(el);
  });

  /* ------------ Scroll-linked: roof layers close up, process line fills ------------ */
  var roof = document.getElementById('roofLayers');
  var steps = document.querySelector('.process-list');
  var items = steps ? steps.querySelectorAll('.process-item') : [];
  var queued = false;
  var clamp = function (v) { return Math.max(0, Math.min(1, v)); };
  var draw = function () {
    queued = false;
    var vh = window.innerHeight;
    if (roof) {
      var r = roof.getBoundingClientRect();
      if (r.bottom > -50) {
        /* 0 while the roof is in full view, 1 as it leaves the top */
        var start = Math.min(r.top + window.scrollY, vh * 0.14);
        var p = clamp((start - r.top) / (r.height * 0.75));
        roof.style.setProperty('--gap', (26 * (1 - p)).toFixed(2));
        roof.style.setProperty('--labels', clamp(1 - p * 1.8).toFixed(2));
      }
    }
    if (steps) {
      var s = steps.getBoundingClientRect();
      var mark = vh * 0.62;
      steps.style.setProperty('--p', clamp((mark - s.top) / s.height).toFixed(4));
      Array.prototype.forEach.call(items, function (it) {
        it.classList.toggle('is-ahead', it.getBoundingClientRect().top + 30 > mark);
      });
    }
  };
  if (roof || steps) {
    var ask = function () { if (!queued) { queued = true; requestAnimationFrame(draw); } };
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    draw();
  }

})();
