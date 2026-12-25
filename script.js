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

  /* ------------ Parapet lesson: plays through the leaks, or tap one to follow it ------------ */
  var pw = document.getElementById('parapet');
  if (pw) {
    var pwTabs = pw.querySelectorAll('.pw-tab');
    var pwCaps = pw.querySelectorAll('.pw-cap');
    var pwAgain = document.getElementById('pwReplay');
    var pwStill = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    var pwTimer = null, pwLeft = 0, pwSince = 0, pwStep = 1, pwAuto = false, pwSeen = false;
    var pwTime = function (n) { return n < 5 ? 6200 : 5200; };
    var pwShow = function (n) {
      pwStep = n;
      pw.setAttribute('data-step', n);
      Array.prototype.forEach.call(pwTabs, function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-go') === n ? 'true' : 'false'); });
      Array.prototype.forEach.call(pwCaps, function (c) { c.classList.toggle('is-on', +c.getAttribute('data-cap') === n); });
    };
    var pwStop = function () { pwAuto = false; clearTimeout(pwTimer); pw.classList.remove('is-auto'); pwAgain.hidden = pwStill; };
    var pwWait = function (ms) { pwLeft = ms; pwSince = Date.now(); clearTimeout(pwTimer); pwTimer = setTimeout(pwNext, ms); };
    var pwNext = function () {
      if (pwStep >= 6) { pwStop(); return; }
      pwShow(pwStep + 1);
      pw.style.setProperty('--dur', pwTime(pwStep) + 'ms');
      pwWait(pwTime(pwStep));
    };
    var pwPlay = function () {
      pw.setAttribute('data-step', '0');
      pw.getBoundingClientRect();
      pwAuto = true; pwAgain.hidden = true;
      pw.style.setProperty('--dur', pwTime(1) + 'ms');
      pw.classList.add('is-auto');
      pwShow(1); pwWait(pwTime(1));
    };
    pw.classList.add('is-live');
    pwShow(1);
    pw.addEventListener('click', function (e) {
      var hit = e.target.closest('[data-go]');
      if (!hit) return;
      var n = +hit.getAttribute('data-go');
      pwSeen = true; /* a tap always wins over the autoplay */
      pwStop();
      pw.querySelector('.pw-caps').setAttribute('aria-live', 'polite');
      pw.setAttribute('data-step', '0'); pw.getBoundingClientRect();
      pwShow(n);
    });
    pwAgain.addEventListener('click', pwPlay);
    if (!pwStill && 'IntersectionObserver' in window) {
      pw.setAttribute('data-step', '0');
      /* Starts when the drawing is on screen, rests while it isn't */
      new IntersectionObserver(function (es) {
        var on = es[es.length - 1].isIntersecting;
        pw.classList.toggle('is-off', !on);
        if (on && !pwSeen) { pwSeen = true; pwPlay(); return; }
        if (!pwAuto) return;
        if (on) pwWait(pwLeft);
        else { clearTimeout(pwTimer); pwLeft = Math.max(400, pwLeft - (Date.now() - pwSince)); }
      }, { threshold: 0.3 }).observe(pw.querySelector('.pw-stage'));
    }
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
