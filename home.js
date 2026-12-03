/* ================================================================
   HOME.JS, behaviour for the supermarket homepage (index.html)
   1. Intro (doors open -> camera push-in -> store)   2. Sound (off by default)
   3. Basket directory   4. Draggable objects   5. Receipt, active nav, easter eggs
================================================================ */
(function () {
  'use strict';
  var root = document.documentElement;
  var $ = function (id) { return document.getElementById(id); };
  var intro = $('intro'), stage = $('introStage'), store = $('store');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── 2. SOUND EFFECTS: synthesized in the browser (no audio files). ON by default, one switch turns them off.
     Browsers only let audio start after the first click / tap / key press, so nothing plays before that. ── */
  var ctx = null, sfxOn = true;
  function audio() {
    if (!ctx) { var C = window.AudioContext || window.webkitAudioContext; if (C) ctx = new C(); }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, vol, type, when) {                 // sound effect blip
    if (!sfxOn || !audio()) return;
    var t = ctx.currentTime + (when || 0), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  /* soft shop-door bell: a few slightly "out of tune" overtones that ring out and fade, struck twice like a door swinging.
     Change BELL_PITCH for a higher/lower bell, or the volumes (0.05...) for louder/softer. */
  var BELL_PITCH = 1318;
  function bellStrike(when, vol) {
    if (!sfxOn || !audio()) return;
    [[1, 1, 2.6], [2.76, .45, 1.8], [5.4, .22, 1.1], [8.93, .1, .6]].forEach(function (p) {
      var t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = BELL_PITCH * p[0];
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * p[1], t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + p[2]);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + p[2] + 0.05);
    });
  }
  function chime() { bellStrike(0, 0.06); bellStrike(0.34, 0.04); }
  function click() { tone(520, 0.07, 0.035, 'triangle'); }
  function whoosh() {
    if (!sfxOn || !audio()) return;
    var n = ctx.sampleRate * 1.2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
    s.buffer = b; f.type = 'lowpass'; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(1800, t + 1);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    s.connect(f); f.connect(g); g.connect(ctx.destination); s.start();
  }

  /* switch: header button + the small one on the storefront */
  function paint(ids, on, label) { ids.forEach(function (id) { var b = $(id); if (!b) return; b.setAttribute('aria-pressed', on); var l = b.querySelector('.lbl'); if (l) l.textContent = label + (on ? ' on' : ' off'); b.classList.toggle('is-off', !on); }); }
  function setSfx(on) { sfxOn = on; paint(['sfxBtn', 'introSfx'], on, 'Sound'); if (on) click(); }
  ['sfxBtn', 'introSfx'].forEach(function (id) { var b = $(id); b && b.addEventListener('click', function () { setSfx(!sfxOn); }); });
  document.addEventListener('click', function (e) { if (sfxOn && e.target.closest('a, button, .toy')) click(); }, true);

  /* ── 1. INTRO (plays on every visit, and again whenever "Viha's Portfolio" is clicked) ── */
  var done = false, hideTimer = null;
  function showStore() {
    if (done) return; done = true;
    root.classList.remove('lock');
    store.classList.add('show');                                   // the store fades in underneath...
    if (intro) {
      intro.classList.add('fade-out');                             // ...while the storefront dissolves away on top
      hideTimer = setTimeout(function () { root.classList.add('skip-intro'); intro.setAttribute('hidden', ''); intro.style.display = 'none'; }, 1000);
    } else root.classList.add('skip-intro');
  }
  /* push the camera into a door: gapId is the invisible rectangle marking the doorway. onDone runs when the crossfade should start. */
  function pushIn(gapId, openClass, onDone) {
    intro.classList.add('opening', openClass); chime();
    var gap = $(gapId);
    if (reduce || !gap) { setTimeout(onDone, 400); return; }
    setTimeout(function () {          // measure after the tilt has settled back to flat (see .opening in home.css)
      var r = gap.getBoundingClientRect(), s = stage.getBoundingClientRect();
      var ox = r.left + r.width / 2 - s.left, oy = r.top + r.height / 2 - s.top;
      stage.style.transformOrigin = ox + 'px ' + oy + 'px';
      var scale = Math.min(window.innerWidth / r.width, window.innerHeight / r.height) * 1.05;   // door fills the screen height, so the storefront never turns into a flat colour
      whoosh(); stage.style.animation = 'none'; stage.style.transform = 'scale(' + scale.toFixed(2) + ')';
    }, 700);
    setTimeout(onDone, 950);
  }
  function openDoors() {              // main door -> the portfolio store (homepage)
    if (!intro || done || intro.classList.contains('opening')) return;
    pushIn('doorGap', 'doors-open', showStore);
  }
  function openSide() {               // second door -> personal.html (fades to the page colour, then loads it)
    if (!intro || done || intro.classList.contains('opening')) return;
    pushIn('doorGap2', 'doors-open2', function () {
      intro.classList.add('to-page');
      setTimeout(function () { window.location.href = 'personal.html'; }, 850);
    });
  }
  /* the building "turns" to show the personal side (and back). Only the visible side can be clicked or tabbed to. */
  var turned = false, sceneFront = $('sceneFront'), sceneSide = $('sceneSide');
  function setTurned(on) {
    turned = on; intro.classList.toggle('turned', on); intro.classList.remove('peek', 'peek2');
    sceneFront.inert = on; sceneSide.inert = !on; sceneSide.setAttribute('aria-hidden', !on); sceneFront.setAttribute('aria-hidden', on);
  }
  function turn(on) {
    if (done || turned === on || intro.classList.contains('opening')) return;
    setTurned(on); tone(on ? 392 : 330, .22, .02, 'sine');
  }
  /* put the storefront back to its starting state and show it again */
  function replayIntro() {
    if (!intro || reduce) { window.scrollTo({ top: 0, behavior: 'auto' }); return; }
    clearTimeout(hideTimer); done = false;
    window.scrollTo(0, 0);
    store.classList.remove('show'); root.classList.remove('skip-intro'); root.classList.add('lock');
    intro.classList.remove('fade-out', 'opening', 'doors-open', 'doors-open2', 'to-page', 'washing'); setTurned(false);
    intro.removeAttribute('hidden'); intro.style.display = '';
    stage.style.transition = 'none'; stage.style.animation = 'none'; stage.style.transform = ''; void stage.offsetWidth;
    stage.style.transition = ''; stage.style.animation = '';        // restarts the fade-in
    intro.classList.remove('peek'); var h = $('doorHit'); h && h.focus({ preventScroll: true });
  }
  if (root.classList.contains('skip-intro')) { store.classList.add('show'); if (intro) intro.style.display = 'none'; }
  else store.classList.remove('show');
  if (intro) {
    var hit = $('doorHit');           // the door itself is the only button: hover = peek, click = enter
    function peek(on) { if (!intro.classList.contains('opening')) intro.classList.toggle('peek', on); }
    hit.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') { peek(true); tone(660, .12, .02, 'sine'); } });
    hit.addEventListener('pointerleave', function () { peek(false); });
    hit.addEventListener('focus', function () { peek(true); }); hit.addEventListener('blur', function () { peek(false); });
    hit.addEventListener('click', openDoors);
    hit.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDoors(); } });
    /* second door (personal side): hover = peek, click = go */
    var hit2 = $('doorHit2');
    function peek2(on) { if (!intro.classList.contains('opening')) intro.classList.toggle('peek2', on); }
    hit2.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') { peek2(true); tone(660, .12, .02, 'sine'); } });
    hit2.addEventListener('pointerleave', function () { peek2(false); });
    hit2.addEventListener('focus', function () { peek2(true); }); hit2.addEventListener('blur', function () { peek2(false); });
    hit2.addEventListener('click', openSide);
    hit2.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openSide(); } });
    setTurned(false);
    $('turnRight').addEventListener('click', function () { turn(true); });
    $('turnLeft').addEventListener('click', function () { turn(false); });
    // hovering an edge arrow turns the building too (mouse only; touch uses tap)
    $('turnRight').addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') turn(true); });
    $('turnLeft').addEventListener('pointerenter', function (e) { if (e.pointerType !== 'touch') turn(false); });
    // scrolling (wheel, swipe up, arrow/page keys) also walks you in, and it plays the same door animation
    var touchY = null, touchX = null;
    window.addEventListener('wheel', function (e) { if (!done && !turned && e.deltaY > 4) openDoors(); }, { passive: true });
    window.addEventListener('touchstart', function (e) { touchY = e.touches[0].clientY; touchX = e.touches[0].clientX; }, { passive: true });
    window.addEventListener('touchmove', function (e) {
      if (done || touchY === null) return;
      var dy = touchY - e.touches[0].clientY, dx = touchX - e.touches[0].clientX;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) { turn(dx > 0); touchY = null; }   // swipe left = personal side, right = back
      else if (!turned && dy > 24) openDoors();
    }, { passive: true });
    window.addEventListener('keydown', function (e) {
      if (done) return;
      if (['ArrowDown', 'PageDown'].indexOf(e.key) > -1 && !turned) { e.preventDefault(); openDoors(); }
      if (e.key === 'ArrowRight') turn(true); if (e.key === 'ArrowLeft') turn(false);
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !done) showStore(); });
    // pointer parallax on the storefront (cheap, subtle)
    // moving the mouse to the far right turns the building to the personal side; the far left turns it back
    intro.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var fx = e.clientX / innerWidth;
      if (fx > .86) turn(true); else if (fx < .14) turn(false);
    });
    if (!reduce) intro.addEventListener('pointermove', function (e) {
      intro.style.setProperty('--px', (((e.clientX / innerWidth) - .5) * 2).toFixed(3));
      intro.style.setProperty('--py', (((e.clientY / innerHeight) - .5) * 2).toFixed(3));
    });
    var neon = $('neonOpen');   // easter egg: poke the OPEN sign
    if (neon) { var poke = function () { neon.classList.remove('zap'); void neon.getBoundingClientRect(); neon.classList.add('zap'); tone(180, .4, .05, 'sawtooth'); };
      neon.addEventListener('click', poke); neon.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); poke(); } }); }
    
  }
  $('replay').addEventListener('click', replayIntro);
  /* clicking "Viha's Portfolio" replays the door animation (Esc skips it) */
  $('logoTop').addEventListener('click', function (e) { e.preventDefault(); replayIntro(); });

  /* ── 4. SELF-CHECKOUT: tap (or press Enter on) an item to scan it. Beep, a red laser sweep, and a fact about Viha. ── */
  var scanned = {}, scanRead = $('scanRead'), scanBtns = document.querySelectorAll('.scan .item');
  scanBtns.forEach(function (el) {
    el.addEventListener('click', function () {
      el.classList.add('scanned'); el.classList.remove('scanning'); void el.offsetWidth; el.classList.add('scanning');
      tone(1500, .09, .035, 'square'); tone(1900, .07, .03, 'square', .1);
      scanned[el.dataset.name] = true;
      var n = Object.keys(scanned).length;
      scanRead.textContent = n === scanBtns.length ? 'All scanned · Total: 1 great hire. Thanks for shopping!' : el.dataset.fact + '  (' + n + ' of ' + scanBtns.length + ')';
      if (n === scanBtns.length) setTimeout(chime, 250);
    });
  });

  /* ── 5. DYNAMIC RECEIPT: lists what you looked at while browsing, then prints line by line at checkout ── */
  var seen = [];                       // names of products / roles the visitor hovered, focused or tapped
  function note(el, name) { if (name && seen.indexOf(name) < 0) seen.push(name); }
  document.querySelectorAll('.product').forEach(function (el) { var n = el.querySelector('.ptitle').textContent + ' (case study)'; ['pointerenter', 'focus', 'click'].forEach(function (ev) { el.addEventListener(ev, function () { note(el, n); }); }); });
  document.querySelectorAll('.xp').forEach(function (el) { var n = el.querySelector('h3').textContent + ' (experience)'; ['pointerenter', 'focus', 'click'].forEach(function (ev) { el.addEventListener(ev, function () { note(el, n); }); }); });
  var rc = $('receipt'), wrap = rc.parentNode, run = 0;
  function esc(t) { return String(t).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function resetReceipt() { run++; rc.classList.remove('printed'); wrap.classList.remove('printing'); rc.innerHTML = ''; }
  function printReceipt() {         // prints again every time the checkout scrolls into view
    var my = ++run;
    var d = new Date(), stamp = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) + ' · ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    var rows = [['h3', "Viha's Portfolio"], ['sub', 'Lane 1 · ' + stamp]];
    if (seen.length) seen.forEach(function (n) { rows.push(['line', '1 × ' + n, '✓']); });
    else rows.push(['line', '1 × Curiosity', 'free']);
    rows.push(['line', 'Research papers', 'Springer 2024'], ['line', 'Availability', 'Summer 2027'],
              ['tot', 'ITEMS LOOKED AT', String(seen.length)], ['tot2', 'TOTAL', '1 great hire'],
              ['thanks', 'Thank you! Email me → vihanagarkatti@gmail.com']);
    rc.innerHTML = rows.map(function (r) {
      if (r[0] === 'h3') return '<h3 class="rl">' + esc(r[1]) + '</h3>';
      if (r[0] === 'sub' || r[0] === 'thanks') return '<div class="' + r[0] + ' rl">' + esc(r[1]) + '</div>';
      return '<div class="' + (r[0] === 'tot2' ? 'tot' : r[0]) + ' rl"><span>' + esc(r[1]) + '</span><span>' + esc(r[2]) + '</span></div>';
    }).join('');
    rc.classList.add('printed'); wrap.classList.add('printing');
    var lines = rc.querySelectorAll('.rl'), i = 0;
    function next() {
      if (my !== run) return;           // a newer print (or a reset) took over
      if (i >= lines.length) { wrap.classList.remove('printing'); return; }
      lines[i++].classList.add('show'); tone(260 + Math.random() * 60, .05, .02, 'square');
      setTimeout(next, reduce ? 0 : 320);
    }
    next();
  }
  var links = document.querySelectorAll('.sh-nav a');
  if ('IntersectionObserver' in window) {
    var onScreen = false;
    new IntersectionObserver(function (en) { en.forEach(function (x) {
      if (x.intersectionRatio >= .6 && !onScreen) { onScreen = true; printReceipt(); }
      else if (x.intersectionRatio === 0 && onScreen) { onScreen = false; resetReceipt(); }
    }); }, { threshold: [0, .6] }).observe(wrap);
    ['staff', 'about', 'projects'].map($).forEach(function (sec) {
      new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) links.forEach(function (a) {  }); }); }, { rootMargin: '-40% 0px -55% 0px' }).observe(sec);
    });
  } else printReceipt();
  console.log("%cHi recruiter 👋, thanks for peeking behind the shelves.", "font:700 13px DM Sans,sans-serif");
})();
