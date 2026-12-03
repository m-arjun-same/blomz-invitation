/* Blomz Fashion Grand Opening invitation. Own engine, no libraries. v1 */
(function () {
  'use strict';

  var doc = document, root = doc.documentElement;
  var $ = function (id) { return doc.getElementById(id); };
  var qs = new URLSearchParams(location.search);
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- event facts (single source) ---------- */
  var EVENT = {
    start: Date.UTC(2026, 11, 19, 9, 0, 0),   // 19 Dec 2026 17:00 Singapore (UTC+8)
    end: Date.UTC(2026, 11, 19, 11, 0, 0),    // 19 Dec 2026 19:00 Singapore
    rsvpBy: Date.UTC(2026, 11, 10, 16, 0, 0), // end of 10 Dec 2026 in Singapore
    wa: '6593686357',
    title: 'Blomz Fashion Grand Opening',
    place: '147A Selegie Road, #02-147A, Singapore 188313',
    notes: 'Food and refreshments served. RSVP by 10 December 2026 on WhatsApp +65 9368 6357.'
  };

  /* test hook: ?now=2026-12-19T18:00:00+08:00 shifts the clock */
  var offset = 0;
  if (qs.get('now')) { var forced = Date.parse(qs.get('now')); if (!isNaN(forced)) offset = forced - Date.now(); }
  function now() { return Date.now() + offset; }

  /* ---------- easing ---------- */
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(t, a, b) { return clamp((t - a) / (b - a)); }
  function out(x) { return 1 - Math.pow(1 - x, 4); }                         // easeOutQuart, close to (.22,1,.36,1)
  function inout(x) { return x < .5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2; } // close to (.76,0,.24,1)

  /* =====================================================
     ENVELOPE GATE
     t runs 0 → 1: seal breaks, flap lifts, card rises, envelope clears
     ===================================================== */
  var gate = $('gate'), page = $('page');
  var opened = false;

  function finishOpen() {
    if (opened) return;
    opened = true;
    root.classList.add('is-open');
    if (gate && gate.parentNode) gate.parentNode.removeChild(gate);
    if (page) page.inert = false;
    window.scrollTo(0, 0);
    startPage();
  }

  if (!gate || qs.get('open') === '1') {
    root.classList.add('is-open');
    if (gate && gate.parentNode) gate.parentNode.removeChild(gate);
    opened = true;
  } else {
    page.inert = true;
    initGate();
  }

  function initGate() {
    var env = $('env'), card = $('envCard'), flapWrap = $('envFlapWrap');
    var seal = $('seal'), sealL = $('sealL'), sealR = $('sealR'), hint = $('gateHint');
    var back = gate.querySelector('.env-back'), front = gate.querySelector('.env-front'), note = gate.querySelector('.env-note');
    var mark = gate.querySelector('.gate-mark');
    var t = 0, playing = false, revealed = false;
    var DRAG_MAX = 0.46;       // dragging scrubs the seal and the flap only
    var TOTAL = 3600;          // ms for a full play from 0

    function render(v) {
      t = v;
      var H = env.offsetHeight || 1;

      hint.style.opacity = String(1 - seg(v, 0, .08));

      // 1. seal breaks
      var s = out(seg(v, 0, .17));
      var so = String(1 - seg(v, .09, .24));
      sealL.style.transform = 'translate(' + (-22 * s) + '%,' + (14 * s) + '%) rotate(' + (-16 * s) + 'deg)';
      sealR.style.transform = 'translate(' + (22 * s) + '%,' + (10 * s) + '%) rotate(' + (14 * s) + 'deg)';
      sealL.style.opacity = so; sealR.style.opacity = so;

      // 2. flap lifts (hinged on the top edge, swings toward the viewer, then up)
      var angle = 180 * inout(seg(v, .10, .46));
      flapWrap.style.transform = 'perspective(' + Math.round(H * 2.4) + 'px) rotateX(' + angle.toFixed(2) + 'deg)';
      flapWrap.classList.toggle('is-back', angle > 90);

      // 3. card rises, 4. envelope clears
      var c = out(seg(v, .40, .76));
      var k = inout(seg(v, .72, 1));
      var settle = inout(seg(v, .10, .50)) * H * .2;   // envelope eases down to make room
      var drop = k * H * .95;
      env.style.transform = 'translate3d(0,' + (settle + drop).toFixed(1) + 'px,0)';
      card.style.transform = 'translate3d(0,' + (-c * H * .56 - drop + k * H * .22).toFixed(1) + 'px,0) scale(' + (1 + k * .1).toFixed(3) + ')';
      var shell = String(1 - seg(v, .74, .9));
      back.style.opacity = shell; front.style.opacity = shell; note.style.opacity = shell; flapWrap.style.opacity = shell;
      mark.style.opacity = String(1 - seg(v, .12, .26));

      // the invitation underneath starts its own entrance as the gate thins out
      if (v >= .84 && !revealed) { revealed = true; root.classList.add('is-open'); }
      gate.style.opacity = String(1 - out(seg(v, .86, 1)));
    }

    function play(from) {
      if (playing) return;
      playing = true;
      seal.classList.add('is-idle-off');
      gate.style.cursor = 'default';
      if (reduce) {
        root.classList.add('is-open');
        gate.style.transition = 'opacity .45s ease-out';
        gate.style.opacity = '0';
        setTimeout(finishOpen, 480);
        return;
      }
      var t0 = from, dur = TOTAL * (1 - t0), startAt = null;
      function frame(ts) {
        if (startAt === null) startAt = ts;
        var p = clamp((ts - startAt) / dur);
        render(t0 + (1 - t0) * p);
        if (p < 1) requestAnimationFrame(frame); else finishOpen();
      }
      requestAnimationFrame(frame);
    }

    function settleBack() {
      var t0 = t, startAt = null, dur = 600;
      function frame(ts) {
        if (playing || dragging) return;
        if (startAt === null) startAt = ts;
        var p = clamp((ts - startAt) / dur);
        render(t0 * (1 - out(p)));
        if (p < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }

    var dragging = false, moved = false, sx = 0, sy = 0, pid = null;
    gate.addEventListener('pointerdown', function (e) {
      if (playing || (e.pointerType === 'mouse' && e.button !== 0)) return;
      dragging = true; moved = false; sx = e.clientX; sy = e.clientY; pid = e.pointerId;
      seal.classList.add('is-idle-off');
      try { gate.setPointerCapture(pid); } catch (err) {}
    });
    gate.addEventListener('pointermove', function (e) {
      if (!dragging || playing || e.pointerId !== pid) return;
      var dy = sy - e.clientY, dx = e.clientX - sx;
      if (!moved && Math.abs(dy) < 7 && Math.abs(dx) < 7) return;
      moved = true;
      if (reduce) return;
      var H = env.offsetHeight || 1;
      render(clamp(dy / (H * .62)) * DRAG_MAX);
    });
    function release(e) {
      if (!dragging || e.pointerId !== pid) return;
      dragging = false;
      try { gate.releasePointerCapture(pid); } catch (err) {}
      if (playing) return;
      if (!moved) { play(0); return; }                     // tap
      if (reduce) { play(0); return; }
      if (t >= .12) play(t); else { seal.classList.remove('is-idle-off'); settleBack(); }
    }
    gate.addEventListener('pointerup', release);
    gate.addEventListener('pointercancel', function (e) {
      if (!dragging || e.pointerId !== pid) return;
      dragging = false; if (!playing) { seal.classList.remove('is-idle-off'); settleBack(); }
    });
    gate.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); play(t); }
    });
    gate.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    render(0);
    window.__gate = { render: render, play: play, get t() { return t; } };  // for QA only
  }

  /* =====================================================
     PAGE
     ===================================================== */
  var pageStarted = false;
  function startPage() {
    if (pageStarted) return; pageStarted = true;

    /* scroll reveals */
    var items = [].slice.call(doc.querySelectorAll('[data-r]'));
    if ('IntersectionObserver' in window && !reduce) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
      }, { threshold: .12, rootMargin: '0px 0px -6% 0px' });
      items.forEach(function (el) { io.observe(el); });
    } else {
      items.forEach(function (el) { el.classList.add('in'); });
    }

    /* hero image drift + floating RSVP pill */
    var hero = $('hero'), archImg = doc.querySelector('.arch img'), pill = $('pill');
    var rsvp = $('rsvp'), foot = $('foot');
    var nearRsvp = false, nearFoot = false, ticking = false;
    if ('IntersectionObserver' in window) {
      var io2 = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.target === rsvp) nearRsvp = en.isIntersecting;
          if (en.target === foot) nearFoot = en.isIntersecting;
        });
        onScroll();
      }, { threshold: 0 });
      io2.observe(rsvp); io2.observe(foot);
    }
    function paint() {
      ticking = false;
      var y = window.pageYOffset || 0, hh = hero.offsetHeight || 1;
      if (!reduce && archImg && y < hh) {
        var p = clamp(y / hh);
        archImg.style.setProperty('--py', (-p * 34).toFixed(1) + 'px');
        archImg.style.setProperty('--ps', (1 + p * .07).toFixed(3));
      }
      var show = y > hh * .55 && !nearRsvp && !nearFoot && !ended;
      pill.classList.toggle('show', show);
      pill.setAttribute('aria-hidden', show ? 'false' : 'true');
      pill.tabIndex = show ? 0 : -1;
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    paint();
  }

  /* ---------- countdown ---------- */
  var ended = false;
  var cd = { d: $('cdD'), h: $('cdH'), m: $('cdM'), s: $('cdS') };
  var clock = $('clock'), countState = $('countState'), countH = $('countH');
  var lastVals = {}, phase = '';
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function setNum(key, val) {
    if (lastVals[key] === val) return;
    var first = lastVals[key] === undefined;
    lastVals[key] = val;
    var el = cd[key]; el.textContent = val;
    if (!first && !reduce) { el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); }
  }
  function setPhase(p) {
    if (phase === p) return; phase = p;
    if (p === 'before') { clock.hidden = false; countState.hidden = true; return; }
    clock.hidden = true; countState.hidden = false;
    var script = doc.querySelector('.count-script');
    if (p === 'live') {
      script.textContent = 'Right now';
      countH.textContent = 'The doors are open';
      countState.textContent = 'Happening now, until 7:00 PM.';
    } else {
      ended = true;
      script.textContent = 'Grand Opening';
      countH.textContent = 'The doors have opened';
      countState.innerHTML = 'The Grand Opening took place on Saturday, 19 December 2026.<br><a href="https://www.instagram.com/blomzfashion/" target="_blank" rel="noopener">Follow @blomzfashion on Instagram</a>';
      var form = $('rsvpForm'), endedMsg = $('rsvpEnded'), lede = $('rsvpLede');
      form.hidden = true; lede.hidden = true;
      endedMsg.hidden = false; endedMsg.textContent = 'RSVPs for the Grand Opening are now closed.';
      $('icsBtn').hidden = true; $('gcalLink').hidden = true;
      var pl = $('pill'); pl.classList.remove('show');
      $('countFoot').hidden = true;
      var fs = doc.querySelector('.foot-script'); if (fs) fs.hidden = true;
    }
  }
  var deadlineShown = false;
  function tickClock() {
    var n = now();
    if (n >= EVENT.end) { setPhase('ended'); return; }
    if (n >= EVENT.start) { setPhase('live'); }
    else {
      setPhase('before');
      var left = Math.floor((EVENT.start - n) / 1000);
      setNum('d', String(Math.floor(left / 86400)));
      setNum('h', two(Math.floor(left % 86400 / 3600)));
      setNum('m', two(Math.floor(left % 3600 / 60)));
      setNum('s', two(left % 60));
    }
    if (!deadlineShown && n >= EVENT.rsvpBy) {
      deadlineShown = true;
      $('rsvpLede').innerHTML = 'RSVPs were due by <strong>Thursday, 10 December 2026</strong>.';
      $('pill').textContent = 'RSVP';
    }
  }
  tickClock();
  setInterval(tickClock, 250);

  /* ---------- add to calendar ---------- */
  function icsStamp(ms) { return new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
  function icsEsc(s) { return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n'); }
  function fold(line) {
    var outp = [], rest = line;
    while (rest.length > 73) { outp.push(rest.slice(0, 73)); rest = ' ' + rest.slice(73); }
    outp.push(rest); return outp.join('\r\n');
  }
  function buildICS() {
    var lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Blomz Fashion//Grand Opening Invitation//EN',
      'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
      'UID:grand-opening-20261219@blomzfashion',
      'DTSTAMP:' + icsStamp(Date.now()),
      'DTSTART:' + icsStamp(EVENT.start),
      'DTEND:' + icsStamp(EVENT.end),
      'SUMMARY:' + icsEsc(EVENT.title),
      'LOCATION:' + icsEsc(EVENT.place),
      'DESCRIPTION:' + icsEsc(EVENT.notes),
      'END:VEVENT', 'END:VCALENDAR'
    ];
    return lines.map(fold).join('\r\n') + '\r\n';
  }
  window.__buildICS = buildICS; // for QA only
  var icsBtn = $('icsBtn');
  if (icsBtn) icsBtn.addEventListener('click', function () {
    var blob = new Blob([buildICS()], { type: 'text/calendar;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = doc.createElement('a');
    a.href = url; a.download = 'blomz-fashion-grand-opening.ics';
    doc.body.appendChild(a); a.click(); doc.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  });

  /* ---------- RSVP → WhatsApp ---------- */
  var form = $('rsvpForm');
  if (form) {
    var fName = $('fName'), fMsg = $('fMsg'), gVal = $('gVal'), gMinus = $('gMinus'), gPlus = $('gPlus');
    var guestsField = $('guestsField'), preview = $('waPreview'), errName = $('errName');
    var guests = 1, MAXG = 20;

    var attending = function () { return form.elements.attend.value === 'yes'; };
    var buildMessage = function (forPreview) {
      var name = fName.value.replace(/\s+/g, ' ').trim();
      var msg = fMsg.value.trim();
      var lines = [
        'Hello Blomz Fashion! This is my RSVP for the Grand Opening on Saturday, 19 December 2026.',
        '',
        'Name: ' + (name || (forPreview ? '(your name)' : ''))
      ];
      if (attending()) { lines.push('Attending: Yes'); lines.push('Guests: ' + guests + ' (including me)'); }
      else { lines.push("Attending: No, sorry I can't make it"); }
      if (msg) lines.push('Message: ' + msg);
      return lines.join('\n');
    };
    var waUrl = function () { return 'https://wa.me/' + EVENT.wa + '?text=' + encodeURIComponent(buildMessage(false)); };
    var refresh = function () {
      gVal.textContent = String(guests);
      gMinus.disabled = guests <= 1; gPlus.disabled = guests >= MAXG;
      guestsField.hidden = !attending();
      preview.textContent = buildMessage(true);
      form.dataset.url = waUrl();
    };
    gMinus.addEventListener('click', function () { if (guests > 1) { guests--; refresh(); } });
    gPlus.addEventListener('click', function () { if (guests < MAXG) { guests++; refresh(); } });
    form.addEventListener('input', function () {
      if (fName.value.trim()) { errName.hidden = true; fName.parentNode.classList.remove('bad'); fName.removeAttribute('aria-invalid'); }
      refresh();
    });
    form.addEventListener('change', refresh);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!fName.value.trim()) {
        errName.hidden = false; fName.parentNode.classList.add('bad'); fName.setAttribute('aria-invalid', 'true'); fName.focus();
        return;
      }
      var a = doc.createElement('a');
      a.href = waUrl(); a.target = '_blank'; a.rel = 'noopener';
      doc.body.appendChild(a); a.click(); doc.body.removeChild(a);
    });
    refresh();
  }

  if (opened) startPage();
})();
