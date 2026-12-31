/* ===========================================================================
   Ashraf Ali Khan Royalpet — portfolio 2026
   Vanilla JS. No modules, no build step, no network requests.
   Every effect has a visible resting state, so a JS failure never blanks
   the page.
   =========================================================================== */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };
  var reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  var reduce = reduceQuery.matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  var lerp = function (a, b, t) { return a + (b - a) * t; };

  document.documentElement.classList.add('js');

  /* ========================================================== 1. preloader */
  var loader = $('#loader');
  var loaderCount = $('#loaderCount');
  var loaderBar = $('#loaderBar');
  var loaderWord = $('#loaderWord');
  var words = ['Instrumentation', 'Telemetry', 'Automation'];

  function startLoader() {
    if (!loader) { document.body.classList.add('ready'); return; }
    if (reduce) {
      loader.classList.add('done');
      document.body.classList.add('ready');
      return;
    }
    var started = performance.now();
    var DURATION = 1450;
    var wordTick = 0;

    function frame(now) {
      var t = clamp((now - started) / DURATION, 0, 1);
      // ease-out so the count decelerates into 100
      var e = 1 - Math.pow(1 - t, 3);
      var n = Math.round(e * 100);
      if (loaderCount) loaderCount.textContent = String(n).padStart(3, '0');
      if (loaderBar) loaderBar.style.transform = 'scaleX(' + e.toFixed(4) + ')';
      if (loaderWord && t > (wordTick + 1) / 3 && wordTick < 2) {
        wordTick++;
        loaderWord.textContent = words[wordTick];
      }
      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        finishLoader();
      }
    }
    requestAnimationFrame(frame);

    function finishLoader() {
      if (loaderCount) loaderCount.textContent = '100';
      document.body.classList.add('ready');
      setTimeout(function () {
        loader.classList.add('done');
        setTimeout(function () { loader.setAttribute('hidden', ''); }, 800);
      }, 260);
    }
  }
  // Hard stop: never let the loader trap the page.
  setTimeout(function () {
    if (loader && !loader.classList.contains('done')) {
      loader.classList.add('done');
      document.body.classList.add('ready');
    }
  }, 3200);
  window.addEventListener('load', startLoader, { once: true });
  // In case load already fired (cached), start anyway.
  if (document.readyState === 'complete') startLoader();

  /* ==================================================== 2. scroll plumbing */
  var progressBar = $('#progressBar');
  var nav = $('.nav');
  var scrollQueued = false;

  function onFrame() {
    scrollQueued = false;
    var y = window.scrollY || window.pageYOffset;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (progressBar) {
      progressBar.style.width = (max > 0 ? (y / max) * 100 : 0).toFixed(2) + '%';
    }
    if (nav) nav.classList.toggle('stuck', y > 20);
    updateRail(y);
    updateStatement(y);
    spyNav(y);
  }
  function queue() {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(onFrame);
  }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', function () { measureRail(); queue(); }, { passive: true });

  /* ====================================================== 3. custom cursor */
  var cursor = $('#cursor');
  var cursorLabel = $('#cursorLabel');
  if (cursor && finePointer && !reduce) {
    var cx = window.innerWidth / 2, cy = window.innerHeight / 2;
    var tx = cx, ty = cy;
    var cursorOn = false;

    window.addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY;
      if (!cursorOn) {
        cursorOn = true;
        document.body.classList.add('cursor-on');
      }
    }, { passive: true });

    document.addEventListener('pointerleave', function () {
      document.body.classList.remove('cursor-on');
      cursorOn = false;
    });

    (function cursorLoop() {
      cx = lerp(cx, tx, 0.2);
      cy = lerp(cy, ty, 0.2);
      cursor.style.transform = 'translate3d(' + cx.toFixed(2) + 'px,' + cy.toFixed(2) + 'px,0)';
      requestAnimationFrame(cursorLoop);
    })();

    var hoverTargets = 'a, button, .card, .acc-btn, input[type=range]';
    document.addEventListener('pointerover', function (e) {
      var hit = e.target.closest(hoverTargets);
      if (!hit) return;
      var label = hit.getAttribute('data-cursor');
      if (!label) {
        if (hit.classList.contains('card')) label = 'View';
        else if (hit.matches('input[type=range]')) label = 'Drag';
      }
      if (label) {
        cursorLabel.textContent = label;
        cursor.classList.add('grow');
      }
    });
    document.addEventListener('pointerout', function (e) {
      var hit = e.target.closest(hoverTargets);
      if (!hit) return;
      cursor.classList.remove('grow');
    });
  }

  /* ==================================================== 4. magnetic buttons */
  if (finePointer && !reduce) {
    $$('.magnetic').forEach(function (el) {
      var raf = null, mx = 0, my = 0;
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        mx = (e.clientX - r.left - r.width / 2) * 0.22;
        my = (e.clientY - r.top - r.height / 2) * 0.28;
        if (!raf) raf = requestAnimationFrame(apply);
      });
      function apply() {
        raf = null;
        el.style.transform = 'translate(' + mx.toFixed(2) + 'px,' + my.toFixed(2) + 'px)';
      }
      el.addEventListener('pointerleave', function () {
        el.style.transform = '';
        mx = my = 0;
      });
    });
  }

  /* ========================================================== 5. nav state */
  var navToggle = $('#navToggle');
  var navLinks = $('#navLinks');
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', function () {
      var open = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', String(!open));
      navLinks.classList.toggle('open', !open);
      document.body.classList.toggle('locked', !open);
    });
    navLinks.addEventListener('click', function (e) {
      if (e.target.closest('a')) {
        navToggle.setAttribute('aria-expanded', 'false');
        navLinks.classList.remove('open');
        document.body.classList.remove('locked');
      }
    });
  }

  var spySections = ['about', 'work', 'journey', 'skills', 'lab']
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);
  var navAnchors = $$('#navLinks a');

  function spyNav(y) {
    var mid = y + window.innerHeight * 0.38;
    var current = '';
    spySections.forEach(function (s) {
      if (s.offsetTop <= mid) current = s.id;
    });
    navAnchors.forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('href') === '#' + current);
    });
  }

  /* ================================================ 6. reveal on viewport */
  var revealSelectors = [
    '.work-head', '.sec-head', '.sec-title', '.lede',
    '.about-body p', '.facts', '.tl-item', '.acc-item',
    '.awards li', '.panel', '.contact-actions', '.contact-grid', '.statement'
  ];
  var revealEls = [];
  revealSelectors.forEach(function (sel) {
    $$(sel).forEach(function (el) {
      if (el.dataset.rv) return;
      el.dataset.rv = '1';
      el.classList.add('rv');
      revealEls.push(el);
    });
  });

  if (reduce || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });

    revealEls.forEach(function (el) {
      // stagger siblings a little without hard-coding delays
      var sibs = el.parentElement ? Array.prototype.slice.call(el.parentElement.children) : [];
      var i = sibs.indexOf(el);
      if (i > 0 && i < 6) el.style.transitionDelay = (i * 60) + 'ms';
      io.observe(el);
    });
    // Anything above the fold should not wait for a scroll event.
    setTimeout(function () {
      revealEls.forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight * 0.92) el.classList.add('in');
      });
    }, 120);
  }

  /* ================================================== 7. statement reveal */
  var statement = $('#statement');
  var statementWords = [];
  if (statement && !reduce) {
    var raw = statement.textContent.trim().replace(/\s+/g, ' ');
    statement.textContent = '';
    raw.split(' ').forEach(function (word, i) {
      var span = document.createElement('span');
      span.className = 'w';
      span.textContent = word;
      statement.appendChild(span);
      if (i < raw.split(' ').length - 1) statement.appendChild(document.createTextNode(' '));
      statementWords.push(span);
    });
  }

  function updateStatement(y) {
    if (!statement || !statementWords.length || reduce) return;
    var r = statement.getBoundingClientRect();
    var vh = window.innerHeight;
    // 0 when the block first enters, 1 when it reaches the upper third
    var p = clamp((vh * 0.86 - r.top) / (vh * 0.6), 0, 1);
    var shown = Math.round(p * statementWords.length * 1.15);
    for (var i = 0; i < statementWords.length; i++) {
      statementWords[i].classList.toggle('on', i < shown);
    }
  }

  /* =========================================== 8. SIGNATURE: pinned rail */
  var work = $('#work');
  var workPin = $('#workPin');
  var workViewport = $('#workViewport');
  var workTrack = $('#workTrack');
  var workBar = $('#workBar');
  var workCount = $('#workCount');
  var railTravel = 0;
  var railTop = 0;
  var railEnabled = false;

  function measureRail() {
    if (!work || !workTrack || !workViewport) return;
    railEnabled = window.innerWidth > 900;
    if (!railEnabled) {
      work.style.height = '';
      workTrack.style.transform = '';
      workViewport.style.overflowX = '';
      railTravel = 0;
      return;
    }
    work.style.height = 'auto';
    workTrack.style.transform = 'none';
    var vw = workViewport.clientWidth;
    railTravel = Math.max(0, workTrack.scrollWidth - vw);
    railTop = work.offsetTop;
    var pinH = workPin ? workPin.offsetHeight : window.innerHeight;
    work.style.height = Math.round(pinH + railTravel) + 'px';
    onFrame();
  }

  function railUI(p) {
    if (workBar) workBar.style.transform = 'scaleX(' + Math.max(0.04, p).toFixed(4) + ')';
    if (workCount) {
      var idx = clamp(Math.round(p * 5) + 1, 1, 6);
      workCount.textContent = (idx < 10 ? '0' + idx : idx) + ' / 06';
    }
  }

  function updateRail(y) {
    if (!railEnabled || !railTravel) return;
    var p = clamp((y - railTop) / railTravel, 0, 1);
    workTrack.style.transform = 'translate3d(' + (-p * railTravel).toFixed(1) + 'px,0,0)';
    railUI(p);
  }

  // touch devices swipe the rail natively — keep the meter honest
  if (workViewport) {
    workViewport.addEventListener('scroll', function () {
      if (railEnabled) return;
      var max = workViewport.scrollWidth - workViewport.clientWidth;
      if (max <= 0) return;
      railUI(clamp(workViewport.scrollLeft / max, 0, 1));
    }, { passive: true });
  }

  /* initial measure after fonts settle */
  measureRail();
  window.addEventListener('load', function () { setTimeout(measureRail, 60); });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { setTimeout(measureRail, 30); });
  }

  /* ====================================================== 9. accordion */
  var accItems = $$('.acc-item');
  accItems.forEach(function (item, i) {
    var btn = $('.acc-btn', item);
    if (!btn) return;
    btn.addEventListener('click', function () {
      var isOpen = item.classList.contains('open');
      accItems.forEach(function (other) {
        other.classList.remove('open');
        var b = $('.acc-btn', other);
        if (b) b.setAttribute('aria-expanded', 'false');
      });
      if (!isOpen) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
    if (i === 0) btn.setAttribute('aria-expanded', 'false');
  });

  /* ==================================================== 10. hero canvas */
  (function heroSignal() {
    var canvas = $('#heroSignal');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var W = 0, H = 0, dpr = 1, lines = [], t = 0, running = true;

    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
    }

    function build() {
      lines = [];
      var n = Math.max(7, Math.round(H / 92));
      for (var i = 0; i < n; i++) {
        lines.push({
          y: (H / (n + 1)) * (i + 1),
          amp: 6 + Math.random() * 16,
          freq: 0.004 + Math.random() * 0.006,
          speed: 0.4 + Math.random() * 0.9,
          phase: Math.random() * Math.PI * 2,
          hot: i === Math.max(1, n - 2)
        });
      }
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      lines.forEach(function (l) {
        ctx.beginPath();
        for (var x = 0; x <= W; x += 8) {
          var y = l.y + Math.sin(x * l.freq + t * l.speed + l.phase) * l.amp
            + Math.sin(x * l.freq * 2.3 + t * l.speed * 0.7) * (l.amp * 0.28);
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        if (l.hot) {
          ctx.strokeStyle = 'rgba(201,247,111,.26)';
          ctx.lineWidth = 1.2;
        } else {
          ctx.strokeStyle = 'rgba(237,239,234,.075)';
          ctx.lineWidth = 1;
        }
        ctx.stroke();

        // travelling node on the hot trace
        if (l.hot) {
          var nx = ((t * 40) % (W + 160)) - 80;
          var ny = l.y + Math.sin(nx * l.freq + t * l.speed + l.phase) * l.amp;
          ctx.beginPath();
          ctx.arc(nx, ny, 2, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(201,247,111,.9)';
          ctx.fill();
        }
      });
    }

    function loop() {
      if (!running) return;
      t += 0.012;
      draw();
      requestAnimationFrame(loop);
    }

    size();
    if (reduce) { draw(); return; }
    draw();
    loop();

    window.addEventListener('resize', function () { size(); if (reduce) draw(); }, { passive: true });

    // pause when hero is off screen
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            if (!running && !reduce) { running = true; loop(); }
          } else {
            running = false;
          }
        });
      }, { threshold: 0 }).observe(canvas);
    }
  })();

  /* =================================================== 11. typed roles */
  (function typing() {
    var el = $('#roleText');
    if (!el || reduce) return;
    var roles = [
      'Customer Support Engineer',
      'Industrial IoT Engineer',
      'Automation Engineer',
      'Embedded Systems Engineer'
    ];
    var ri = 0, ci = el.textContent.length, deleting = false;
    function tick() {
      var word = roles[ri];
      if (!deleting) {
        ci++;
        el.textContent = word.slice(0, ci);
        if (ci >= word.length) { deleting = true; return setTimeout(tick, 2200); }
        return setTimeout(tick, 55);
      }
      ci--;
      el.textContent = word.slice(0, ci);
      if (ci <= 0) {
        deleting = false;
        ri = (ri + 1) % roles.length;
        return setTimeout(tick, 320);
      }
      return setTimeout(tick, 28);
    }
    setTimeout(tick, 3000);
  })();

  /* ==================================================== 12. conveyor sim */
  (function conveyor() {
    var belt = $('#belt');
    var box = $('#beltBox');
    var sensor = $('#beltSensor');
    var statusEl = $('#beltStatus');
    var textEl = $('#beltText');
    var startBtn = $('#startBtn');
    var stopBtn = $('#stopBtn');
    var faultBtn = $('#faultBtn');
    if (!belt || !box) return;

    var running = false, fault = false, done = 0, pos = 0, raf = null, last = 0;
    var speed = 0.00046; // progress per ms

    function setStatus(state) {
      if (!statusEl) return;
      statusEl.textContent = state;
      statusEl.classList.remove('run', 'fault');
      if (state === 'RUNNING') statusEl.classList.add('run');
      if (state === 'FAULT') statusEl.classList.add('fault');
    }
    function setText(prefix) {
      if (!textEl) return;
      textEl.textContent = prefix + ' · Parts transferred: ' + done;
    }
    function span() {
      return Math.max(40, belt.clientWidth - box.offsetWidth - 46);
    }
    function paint() {
      box.style.transform = 'translate3d(' + (pos * span()).toFixed(1) + 'px,0,0)';
    }
    function loop(now) {
      if (!running) return;
      if (!last) last = now;
      var dt = Math.min(now - last, 48);
      last = now;
      if (!fault) {
        pos += speed * dt;
        if (pos > 0.78 && sensor) sensor.classList.add('hit');
        if (pos >= 1) {
          pos = 0;
          done++;
          if (sensor) sensor.classList.remove('hit');
          setText('Running');
        }
        paint();
      }
      raf = requestAnimationFrame(loop);
    }
    function start() {
      if (running) return;
      fault = false;
      running = true;
      last = 0;
      box.classList.remove('fault');
      if (sensor) sensor.classList.remove('hit');
      setStatus('RUNNING');
      setText('Running');
      if (startBtn) startBtn.disabled = true;
      if (stopBtn) stopBtn.disabled = false;
      if (faultBtn) faultBtn.disabled = false;
      raf = requestAnimationFrame(loop);
    }
    function stop() {
      running = false;
      fault = false;
      if (raf) cancelAnimationFrame(raf);
      raf = null;
      pos = 0;
      paint();
      box.classList.remove('fault');
      if (sensor) sensor.classList.remove('hit');
      setStatus('IDLE');
      setText('Stopped');
      if (startBtn) startBtn.disabled = false;
      if (stopBtn) stopBtn.disabled = true;
      if (faultBtn) faultBtn.disabled = false;
    }
    if (startBtn) startBtn.addEventListener('click', start);
    if (stopBtn) stopBtn.addEventListener('click', stop);
    if (faultBtn) {
      faultBtn.addEventListener('click', function () {
        if (!running || fault) {
          // restart cleanly if idle
          if (!running) { start(); }
          return;
        }
        fault = true;
        box.classList.add('fault');
        if (sensor) sensor.classList.add('hit');
        setStatus('FAULT');
        setText('Sensor tripped — check part position');
      });
    }
    window.addEventListener('resize', function () { paint(); }, { passive: true });
    paint();
  })();

  /* ================================================= 13. energy + scope */
  (function energy() {
    var input = $('#loadInput');
    var out = $('#loadOut');
    var pEl = $('#outPower');
    var eEl = $('#outEnergy');
    var cEl = $('#outCost');
    var canvas = $('#scope');
    if (!input) return;

    var current = parseFloat(input.value) || 12;
    var visible = true;

    function fillTrack() {
      var min = parseFloat(input.min) || 1;
      var max = parseFloat(input.max) || 25;
      var pct = ((current - min) / (max - min)) * 100;
      input.style.setProperty('--fill', pct.toFixed(1) + '%');
    }

    function render() {
      var kw = 230 * current / 1000;
      var kwh = kw * 8;
      var cost = kwh * 0.26;
      if (out) out.textContent = current + ' A';
      if (pEl) pEl.textContent = kw.toFixed(2) + ' kW';
      if (eEl) eEl.textContent = kwh.toFixed(1) + ' kWh';
      if (cEl) cEl.textContent = '£' + cost.toFixed(2);
      fillTrack();
    }

    input.addEventListener('input', function () {
      current = parseFloat(input.value) || 1;
      render();
    });
    render();

    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var W = 0, H = 0, dpr = 1, t = 0;

    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);
      // grid
      ctx.strokeStyle = 'rgba(237,239,234,.055)';
      ctx.lineWidth = 1;
      for (var gx = 0; gx <= W; gx += W / 8) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke();
      }
      for (var gy = 0; gy <= H; gy += H / 3) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
      }
      // waveform: amplitude tracks line current
      var amp = (H / 2 - 12) * clamp(current / 25, 0.12, 1);
      var mid = H / 2;
      ctx.beginPath();
      for (var x = 0; x <= W; x += 2) {
        var phase = (x / W) * Math.PI * 8 + t;
        var y = mid - Math.sin(phase) * amp - Math.sin(phase * 3.1) * amp * 0.06;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(201,247,111,.85)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // baseline
      ctx.beginPath();
      ctx.moveTo(0, mid); ctx.lineTo(W, mid);
      ctx.strokeStyle = 'rgba(237,239,234,.12)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    size();
    draw();
    if (reduce) {
      input.addEventListener('input', draw);
      window.addEventListener('resize', function () { size(); draw(); }, { passive: true });
      return;
    }

    function loop() {
      if (!visible) return;
      t += 0.05;
      draw();
      requestAnimationFrame(loop);
    }
    loop();

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          visible = en.isIntersecting;
          if (visible) loop();
        });
      }, { threshold: 0 }).observe(canvas);
    }
    window.addEventListener('resize', function () { size(); draw(); }, { passive: true });
  })();

  /* ====================================================== 14. case dialog */
  var projects = [
    {
      title: 'ASH — Intelligent PLC Control',
      context: 'GBSIoT · Smart factory automation',
      img: 'assets/img/ash.jpg',
      q: 'How can a student control a training station without touching the HMI?',
      did: 'I linked Python and Node-RED to a Siemens PLC, translating voice commands and hand gestures into control inputs. OPC UA carried station data back for monitoring, and reachability checks flagged connectivity problems before a demonstration.',
      out: 'Users could operate the training equipment by voice or hand gesture. Siemens selected the project for the Connected Curriculum.',
      tags: ['Siemens PLC', 'Python', 'Node-RED', 'OPC UA']
    },
    {
      title: 'Telemetry to Cloud',
      context: 'PowTechnology · Industrial IoT',
      img: 'assets/img/telemetry.jpg',
      q: 'How can operators trace an individual sensor reading from a remote device to a dashboard?',
      did: 'I filtered timestamped data from the MetronView API in Python, then mapped sensor channels to asset variables in Visual Flow Creator using JavaScript, writing time-series data into Siemens Insights Hub.',
      out: 'Insights Hub displays the latest readings alongside historical trends for individual signals, so a single channel can be traced end to end.',
      tags: ['REST API', 'Python', 'JavaScript', 'Insights Hub']
    },
    {
      title: 'Electrical Energy Monitoring',
      context: 'PowTechnology · Industrial energy analytics',
      img: 'assets/img/energy.jpg',
      q: 'How much electricity did the monitored equipment consume today — and what did it cost?',
      did: 'I compared Socomec DIRIS B30 readings with MetronView, investigated RS485 and current input faults, and used changes in cumulative kWh against tariff data to estimate cost.',
      out: 'The dashboard shows voltage, current and power trends over 24 hours with estimated daily and weekly costs. An incomplete phase measurement limits what the total can represent, so that caveat is documented.',
      tags: ['Modbus RTU', 'RS485', 'Insights Hub', 'JavaScript']
    },
    {
      title: 'Smart Factory Integration',
      context: 'GBSIoT · Industry 4.0',
      img: 'assets/img/factory.jpg',
      q: 'How do you coordinate part transfer between conveyors?',
      did: 'I programmed object detection, stopper behaviour and transfer sequences in TIA Portal, configured IO-Link sensors and traced communication faults between CIROS simulations and the physical stations using Kepware and UaExpert.',
      out: 'I supported HMI demonstrations across eight Festo CP Lab stations, worked with MES4 production work orders and designed practical tasks for students.',
      tags: ['TIA Portal V18', 'Festo CP Lab', 'MES4', 'Kepware']
    },
    {
      title: 'Digital Radio & Diagnostics',
      context: 'Jasmin Infotech · Automotive embedded',
      img: 'assets/img/radio.jpg',
      q: 'How should an automotive radio handle weather and emergency announcements in the background?',
      did: 'I worked on the DAB core layer for a Toyota radio project and used a signal generator to exercise announcement scenarios on a hardware bench. On a separate Scania project I tested AUTOSAR diagnostics and port behaviour on a hardware-in-the-loop bench.',
      out: 'I implemented and functionally tested the background announcement feature, and the bench let me verify software behaviour under controlled inputs before vehicle integration.',
      tags: ['Embedded C', 'DAB', 'AUTOSAR', 'HIL']
    },
    {
      title: 'ESP32 Climate Sensor',
      context: 'Personal project · Embedded IoT',
      img: 'assets/img/embedded.jpg',
      q: 'Can one sensor supply a local display and a browser at the same time?',
      did: 'I connected a DHT11 to an ESP32, displayed temperature and humidity on an OLED and served the same readings over Wi-Fi through a small web interface.',
      out: 'The prototype made identical readings available at the device and in a browser, which was the point of the exercise.',
      tags: ['ESP32', 'DHT11', 'OLED', 'Wi-Fi']
    }
  ];

  var dialog = $('#caseDialog');
  var caseTitle = $('#caseTitle');
  var caseContext = $('#caseContext');
  var caseImg = $('#caseImg');
  var caseQ = $('#caseQ');
  var caseDid = $('#caseDid');
  var caseOut = $('#caseOut');
  var caseTags = $('#caseTags');
  var caseIndex = $('#caseIndex');
  var caseCount = $('#caseCount');
  var active = 0;

  function pad(n) { return n < 10 ? '0' + n : String(n); }

  function render(i) {
    var p = projects[i];
    if (!p) return;
    active = i;
    if (caseTitle) caseTitle.textContent = p.title;
    if (caseContext) caseContext.textContent = p.context;
    if (caseImg) { caseImg.src = p.img; caseImg.alt = p.title; }
    if (caseQ) caseQ.textContent = p.q;
    if (caseDid) caseDid.textContent = p.did;
    if (caseOut) caseOut.textContent = p.out;
    if (caseIndex) caseIndex.textContent = 'Case ' + pad(i + 1);
    if (caseCount) caseCount.textContent = pad(i + 1) + ' / ' + pad(projects.length);
    if (caseTags) {
      caseTags.textContent = '';
      p.tags.forEach(function (t) {
        var li = document.createElement('li');
        li.textContent = t;
        caseTags.appendChild(li);
      });
    }
  }

  function openCase(i) {
    if (!dialog || !dialog.showModal) { render(i); return; }
    render(i);
    if (!dialog.open) dialog.showModal();
    else dialog.scrollTop = 0;
    document.body.classList.add('locked');
  }
  function closeCase() {
    if (!dialog) return;
    if (dialog.open) dialog.close();
    document.body.classList.remove('locked');
  }

  $$('.card').forEach(function (card) {
    var i = parseInt(card.getAttribute('data-index'), 10) || 0;
    card.addEventListener('click', function () { openCase(i); });
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openCase(i); }
    });
  });

  var caseClose = $('#caseClose');
  if (caseClose) caseClose.addEventListener('click', closeCase);
  if (dialog) {
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) closeCase();
    });
    dialog.addEventListener('close', function () {
      document.body.classList.remove('locked');
    });
    dialog.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); render((active + 1) % projects.length); dialog.scrollTop = 0; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); render((active - 1 + projects.length) % projects.length); dialog.scrollTop = 0; }
    });
  }
  var prevBtn = $('#casePrev');
  var nextBtn = $('#caseNext');
  if (prevBtn) prevBtn.addEventListener('click', function () {
    render((active - 1 + projects.length) % projects.length);
    if (dialog) dialog.scrollTop = 0;
  });
  if (nextBtn) nextBtn.addEventListener('click', function () {
    render((active + 1) % projects.length);
    if (dialog) dialog.scrollTop = 0;
  });

  /* ===================================================== 15. copy + toast */
  var toast = $('#toast');
  var toastTimer = null;
  function showToast(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 2400);
  }

  var copyBtn = $('#copyBtn');
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      var email = copyBtn.getAttribute('data-email') || '';
      var markCopied = function () { showToast('Email copied — ' + email); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(markCopied, fallback);
      } else {
        fallback();
      }
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = email;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); markCopied(); }
        catch (err) { showToast(email); }
        document.body.removeChild(ta);
      }
    });
  }

  /* ======================================================= 16. local time */
  var localTime = $('#localTime');
  if (localTime) {
    (function tickClock() {
      var now = new Date();
      var str;
      try {
        str = new Intl.DateTimeFormat('en-GB', {
          hour: '2-digit', minute: '2-digit', hour12: false,
          timeZone: 'Europe/London'
        }).format(now);
      } catch (err) {
        str = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
      }
      localTime.textContent = str + ' local';
      setTimeout(tickClock, 30000);
    })();
  }

  /* ============================================================ 17. year */
  var yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ================================================= 18. smooth anchors */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href');
    if (!id || id === '#') return;
    var target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    if (reduce) {
      target.scrollIntoView();
    } else {
      var top = target.getBoundingClientRect().top + window.scrollY - 78;
      window.scrollTo({ top: top, behavior: 'smooth' });
    }
    if (navToggle && navToggle.getAttribute('aria-expanded') === 'true') {
      navToggle.setAttribute('aria-expanded', 'false');
      if (navLinks) navLinks.classList.remove('open');
      document.body.classList.remove('locked');
    }
  });

  /* kick everything once */
  requestAnimationFrame(function () { onFrame(); });
})();
