/* =========================================================
   R-TIM — praznični dodatak: pahulje + čarobna muzika
   Ubacivanje: pre </body> na svakoj strani dodati
     <script src="praznicno.js" defer></script>
   Uklanjanje posle praznika: obrisati tu liniju (i ovaj fajl).
   Muzika je originalna, sintetisana u pregledaču (Web Audio),
   bez audio fajlova i bez autorskih prava.
   ========================================================= */
(function () {
  "use strict";
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function store(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; }
  }

  /* ---------- stilovi ---------- */
  var css = document.createElement("style");
  css.textContent =
    ".xmas-snow{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:990}" +
    ".xmas-btn{position:fixed;right:max(16px,env(safe-area-inset-right));bottom:max(18px,env(safe-area-inset-bottom));z-index:995;" +
    "width:52px;height:52px;border-radius:50%;border:1px solid rgba(250,251,22,.55);background:rgba(8,10,12,.78);" +
    "color:#FAFB16;display:grid;place-items:center;cursor:pointer;padding:0;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);" +
    "box-shadow:0 6px 22px rgba(0,0,0,.45);transition:transform .2s,border-color .2s}" +
    ".xmas-btn:hover{transform:scale(1.06);border-color:#FAFB16}" +
    ".xmas-btn:focus-visible{outline:3px solid #FAFB16;outline-offset:3px}" +
    ".xmas-btn svg{width:24px;height:24px}" +
    ".xmas-btn .x-off{display:none}.xmas-btn[aria-pressed=false] .x-on{display:none}.xmas-btn[aria-pressed=false] .x-off{display:block}" +
    ".xmas-btn.is-playing::after{content:'';position:absolute;inset:-1px;border-radius:50%;border:1px solid #FAFB16;animation:xmasPulse 2.4s ease-out infinite}" +
    "@keyframes xmasPulse{from{transform:scale(1);opacity:.8}to{transform:scale(1.6);opacity:0}}" +
    ".xmas-hint{position:fixed;right:calc(max(16px,env(safe-area-inset-right)) + 62px);bottom:calc(max(18px,env(safe-area-inset-bottom)) + 9px);z-index:995;" +
    "background:rgba(8,10,12,.88);color:#e8eaec;border:1px solid #343A3F;padding:8px 12px;border-radius:2px;" +
    "font:500 .82rem/1.2 Inter,system-ui,sans-serif;white-space:nowrap;pointer-events:none;opacity:0;transform:translateX(8px);transition:opacity .4s,transform .4s}" +
    ".xmas-hint.show{opacity:1;transform:none}" +
    "body.nav-open .xmas-btn,body.nav-open .xmas-hint{opacity:0;pointer-events:none}" +
    "@media (max-width:420px){.xmas-hint{font-size:.76rem}}";
  document.head.appendChild(css);

  /* ---------- pahulje ---------- */
  var cv = document.createElement("canvas");
  cv.className = "xmas-snow";
  cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  var ctx = cv.getContext("2d");
  var W = 0, H = 0, dpr = 1, flakes = [], running = true, last = 0, t = 0;

  /* Kristali: šest krakova sa grančicama, nacrtani jednom u sprite, pa se samo rotiraju */
  var SPR = 96, sprites = [];
  var DESIGNS = [
    /* [dužina grane (udeo kraka), položaj na kraku, ugao] ... ; tip vrha ; srce */
    { br: [[0.32, 0.36, 50], [0.24, 0.62, 50], [0.14, 0.82, 50]], tip: "fork", core: "hex" },
    { br: [[0.42, 0.46, 60], [0.2, 0.74, 60]], tip: "diamond", core: "star" },
    { br: [[0.18, 0.28, 45], [0.3, 0.5, 45], [0.22, 0.7, 45], [0.12, 0.86, 45]], tip: "line", core: "dot" },
    { br: [[0.36, 0.55, 35]], tip: "plate", core: "hex" },
    { br: [[0.26, 0.4, 60], [0.26, 0.64, 60]], tip: "fork", core: "ring" },
    { br: [[0.14, 0.3, 60], [0.38, 0.56, 55], [0.16, 0.82, 60]], tip: "diamond", core: "hex" }
  ];
  function drawCrystal(g, d) {
    var c = SPR / 2, R = SPR * 0.44;
    g.translate(c, c);
    g.strokeStyle = "#fff"; g.fillStyle = "#fff"; g.lineCap = "round"; g.lineJoin = "round";
    g.shadowColor = "rgba(200,225,255,.9)"; g.shadowBlur = SPR * 0.05;
    for (var k = 0; k < 6; k++) {
      g.save(); g.rotate(k * Math.PI / 3);
      g.lineWidth = SPR * 0.034;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -R); g.stroke();
      g.lineWidth = SPR * 0.024;
      d.br.forEach(function (b) {
        var y = -R * b[1], L = R * b[0], an = b[2] * Math.PI / 180;
        g.beginPath();
        g.moveTo(0, y); g.lineTo(Math.sin(an) * L, y - Math.cos(an) * L);
        g.moveTo(0, y); g.lineTo(-Math.sin(an) * L, y - Math.cos(an) * L);
        g.stroke();
      });
      var tY = -R;
      if (d.tip === "fork") {
        g.beginPath(); g.moveTo(0, tY + R * 0.1); g.lineTo(R * 0.08, tY - R * 0.02);
        g.moveTo(0, tY + R * 0.1); g.lineTo(-R * 0.08, tY - R * 0.02); g.stroke();
      } else if (d.tip === "diamond") {
        g.beginPath(); g.moveTo(0, tY - R * 0.04); g.lineTo(R * 0.06, tY + R * 0.06);
        g.lineTo(0, tY + R * 0.16); g.lineTo(-R * 0.06, tY + R * 0.06); g.closePath(); g.fill();
      } else if (d.tip === "plate") {
        g.beginPath();
        for (var j = 0; j < 6; j++) { var aa = j * Math.PI / 3; g.lineTo(Math.cos(aa) * R * 0.1, tY + R * 0.06 + Math.sin(aa) * R * 0.1); }
        g.closePath(); g.stroke();
      }
      g.restore();
    }
    if (d.core === "hex" || d.core === "ring") {
      g.lineWidth = SPR * 0.022; g.beginPath();
      for (var h = 0; h < 6; h++) { var ha = h * Math.PI / 3 + Math.PI / 6; g.lineTo(Math.cos(ha) * R * 0.2, Math.sin(ha) * R * 0.2); }
      g.closePath(); d.core === "hex" ? g.stroke() : g.fill();
    } else if (d.core === "star") {
      g.beginPath();
      for (var q = 0; q < 12; q++) { var qa = q * Math.PI / 6, rr = q % 2 ? R * 0.08 : R * 0.18; g.lineTo(Math.sin(qa) * rr, -Math.cos(qa) * rr); }
      g.closePath(); g.fill();
    } else { g.beginPath(); g.arc(0, 0, R * 0.08, 0, 6.2832); g.fill(); }
  }
  DESIGNS.forEach(function (d) {
    var c = document.createElement("canvas"); c.width = c.height = SPR;
    drawCrystal(c.getContext("2d"), d); sprites.push(c);
  });

  function makeFlake(top) {
    var z = Math.pow(Math.random(), 1.6);   /* 0 daleko, 1 blizu; više malih nego velikih */
    var dot = z < 0.18;                     /* najdalje: sitne tačkice za dubinu */
    var size = dot ? 1 + z * 8 : 7 + z * 23;
    return {
      x: Math.random() * W,
      y: top ? -size - Math.random() * H * 0.3 : Math.random() * H,
      s: size, dot: dot,
      img: sprites[Math.floor(Math.random() * sprites.length)],
      rot: Math.random() * 6.2832, vr: (Math.random() - 0.5) * (0.5 + z),
      vy: 16 + z * 50,
      sway: 0.4 + Math.random() * 0.9,
      ph: Math.random() * 6.2832,
      fr: 0.3 + Math.random() * 0.7,
      a: dot ? 0.45 : 0.55 + z * 0.4
    };
  }
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var target = Math.round(Math.min(110, Math.max(30, W * H / 14000)) * (reduce ? 0.35 : 1));
    while (flakes.length < target) flakes.push(makeFlake(false));
    flakes.length = target;
  }
  function frame(now) {
    if (!running) return;
    var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now; t += dt;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var wind = Math.sin(t * 0.13) * 10;
    for (var i = 0; i < flakes.length; i++) {
      var f = flakes[i], m = reduce ? 0.5 : 1;
      f.y += f.vy * dt * m;
      f.x += (Math.sin(t * f.fr + f.ph) * f.sway * 14 + wind) * dt * m;
      f.rot += f.vr * dt * m;
      if (f.y > H + f.s || f.x < -40 || f.x > W + 40) { flakes[i] = makeFlake(true); continue; }
      ctx.globalAlpha = f.a;
      if (f.dot) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(f.x, f.y, f.s / 2, 0, 6.2832); ctx.fill();
      } else {
        var cs = Math.cos(f.rot) * dpr, sn = Math.sin(f.rot) * dpr;
        ctx.setTransform(cs, sn, -sn, cs, f.x * dpr, f.y * dpr);
        ctx.drawImage(f.img, -f.s / 2, -f.s / 2, f.s, f.s);
      }
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  resize();
  addEventListener("resize", resize);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) { running = false; }
    else if (!running) { running = true; last = 0; requestAnimationFrame(frame); }
  });
  requestAnimationFrame(frame);

  /* ---------- muzika (Web Audio) ---------- */
  var AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  var ac = null, master = null, wet = null, timer = null, playing = false;
  var nextBar = 0, bar = 0, step = 0;
  var BAR = 3.6;                            /* sekundi po akordu */
  /* originalna progresija u D-duru: D maj9, H min7, G maj7, A sus4 → A */
  var CHORDS = [
    { pad: [50, 57, 62, 66, 69], bell: [74, 78, 81, 85, 86, 88] },
    { pad: [47, 54, 59, 62, 66], bell: [71, 74, 78, 81, 83, 86] },
    { pad: [43, 50, 55, 59, 62], bell: [74, 79, 81, 83, 86, 90] },
    { pad: [45, 52, 57, 62, 64], bell: [76, 78, 81, 85, 88, 86] }
  ];
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function impulse(sec) {
    var len = Math.round(ac.sampleRate * sec), buf = ac.createBuffer(2, len, ac.sampleRate);
    for (var c = 0; c < 2; c++) {
      var d = buf.getChannelData(c);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    return buf;
  }
  function setup() {
    ac = new AC();
    master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
    var comp = ac.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3; comp.connect(master);
    var rev = ac.createConvolver(); rev.buffer = impulse(4.2);
    wet = ac.createGain(); wet.gain.value = 0.55; wet.connect(rev); rev.connect(comp);
    dry = ac.createGain(); dry.gain.value = 0.6; dry.connect(comp);
  }
  var dry = null;

  /* „anđeoski“ hor: mekani detunirani tonovi sa sporim nastupom */
  function pad(notes, t0, dur) {
    var g = ac.createGain(), lp = ac.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = 1500; lp.Q.value = 0.3;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(0.05, t0 + 1.4);
    g.gain.setValueAtTime(0.05, t0 + dur - 0.6);
    g.gain.linearRampToValueAtTime(0, t0 + dur + 1.2);
    g.connect(lp); lp.connect(wet); lp.connect(dry);
    notes.forEach(function (m) {
      [-7, 7].forEach(function (cents) {
        var o = ac.createOscillator();
        o.type = "triangle"; o.frequency.value = hz(m); o.detune.value = cents;
        var og = ac.createGain(); og.gain.value = 0.5;
        o.connect(og); og.connect(g);
        o.start(t0); o.stop(t0 + dur + 1.3);
      });
    });
  }
  /* zvonce / celesta: sinusni ton sa neharmonijskim prizvucima i dugim zvonjenjem */
  function bell(m, t0, vel) {
    var f = hz(m), parts = [[1, 1, 2.6], [2.76, 0.35, 1.4], [5.4, 0.16, 0.7], [8.93, 0.07, 0.4]];
    parts.forEach(function (p) {
      var o = ac.createOscillator(), g = ac.createGain();
      o.type = "sine"; o.frequency.value = f * p[0];
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.11 * vel * p[1], t0 + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + p[2]);
      o.connect(g); g.connect(wet); g.connect(dry);
      o.start(t0); o.stop(t0 + p[2] + 0.05);
    });
  }
  /* raspored: osam koraka po akordu, nežni arpeđo sa pauzama */
  var PATTERN = [0, 2, 1, 3, -1, 4, 2, 5];
  function schedule() {
    while (nextBar < ac.currentTime + 1.5) {
      var ch = CHORDS[bar % CHORDS.length];
      pad(ch.pad, nextBar, BAR);
      for (var s = 0; s < 8; s++) {
        var idx = PATTERN[(s + (bar % 2) * 3) % 8];
        if (idx < 0 || (bar % 4 === 3 && s > 5)) continue;
        bell(ch.bell[idx], nextBar + s * (BAR / 8) + (Math.random() * 0.02), 0.6 + Math.random() * 0.4);
      }
      if (bar % 4 === 3) bell(ch.bell[5] + 12, nextBar + BAR * 0.82, 0.5);  /* svetlucanje na kraju fraze */
      nextBar += BAR; bar++;
    }
  }
  function sparkle() {                     /* kratko „cin“ na dodir dok muzika svira */
    var t0 = ac.currentTime + 0.01, base = [86, 90, 93, 98][Math.floor(Math.random() * 4)];
    bell(base, t0, 0.45); bell(base + 4, t0 + 0.07, 0.3); bell(base + 7, t0 + 0.14, 0.22);
  }
  function start() {
    if (!ac) setup();
    if (ac.state === "suspended") ac.resume();
    if (playing) return;
    playing = true;
    nextBar = ac.currentTime + 0.05; bar = 0;
    master.gain.cancelScheduledValues(ac.currentTime);
    master.gain.setValueAtTime(master.gain.value, ac.currentTime);
    master.gain.linearRampToValueAtTime(0.9, ac.currentTime + 2.5);
    schedule(); timer = setInterval(schedule, 400);
    btn.classList.add("is-playing"); btn.setAttribute("aria-pressed", "true");
    btn.setAttribute("aria-label", "Isključite praznični zvuk");
  }
  function stop() {
    if (!playing) return;
    playing = false; clearInterval(timer);
    master.gain.cancelScheduledValues(ac.currentTime);
    master.gain.setValueAtTime(master.gain.value, ac.currentTime);
    master.gain.linearRampToValueAtTime(0, ac.currentTime + 0.8);
    setTimeout(function () { if (!playing && ac) ac.suspend(); }, 2600);
    btn.classList.remove("is-playing"); btn.setAttribute("aria-pressed", "false");
    btn.setAttribute("aria-label", "Uključite praznični zvuk");
  }

  /* ---------- dugme za zvuk ---------- */
  var btn = document.createElement("button");
  btn.type = "button"; btn.className = "xmas-btn";
  btn.setAttribute("aria-pressed", "false");
  btn.setAttribute("aria-label", "Uključite praznični zvuk");
  btn.innerHTML =
    '<svg class="x-on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>' +
    '<svg class="x-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/><path d="M3 3l18 18"/></svg>';
  document.body.appendChild(btn);
  var hint = document.createElement("div");
  hint.className = "xmas-hint"; hint.setAttribute("aria-hidden", "true");
  hint.textContent = "Dodirnite ekran za praznični zvuk";
  document.body.appendChild(hint);

  var muted = store("rtimXmasMute") === "1";
  btn.addEventListener("click", function (e) {
    e.stopPropagation();
    hideHint();
    if (playing) { stop(); muted = true; store("rtimXmasMute", "1"); }
    else { muted = false; store("rtimXmasMute", "0"); start(); }
  });

  /* prvi dodir bilo gde pokreće muziku (osim ako je posetilac ugasio zvuk) */
  function firstTouch() {
    hideHint();
    if (muted) return;
    if (!playing) start(); else sparkle();
  }
  /* poziv, WhatsApp, Viber, email i slanje forme: muzika se odmah gasi i ne pali se */
  var CONTACT = 'a[href^="tel:"],a[href^="viber:"],a[href^="mailto:"],a[href*="wa.me"],a[href*="whatsapp"],form button,form [type=submit]';
  function quiet() {
    if (!playing) return;
    playing = false; clearInterval(timer);
    master.gain.cancelScheduledValues(ac.currentTime);
    master.gain.setValueAtTime(0, ac.currentTime);
    ac.suspend();
    btn.classList.remove("is-playing"); btn.setAttribute("aria-pressed", "false");
    btn.setAttribute("aria-label", "Uključite praznični zvuk");
  }
  document.addEventListener("pointerdown", function (e) {
    var el = e.target.closest ? e.target : null;
    if (el && el.closest(".xmas-btn")) return;
    if (el && el.closest(CONTACT)) { hideHint(); quiet(); return; }
    firstTouch();
  }, true);
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest(CONTACT)) quiet();
  }, true);

  /* kad posetilac ode sa strane (poziv, drugi tab, zaključan telefon): pauza; po povratku nastavlja */
  var resumeLater = false;
  function onHide() { if (playing) { resumeLater = true; quiet(); } }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) onHide();
    else if (resumeLater && !muted) { resumeLater = false; start(); }
  });
  addEventListener("pagehide", onHide);
  addEventListener("blur", function () { if (document.hidden) onHide(); });
  document.addEventListener("keydown", function (e) {
    if (e.target.closest && e.target.closest(CONTACT)) { quiet(); return; }
    if (!playing && !muted && (e.key === "Enter" || e.key === " ")) start();
  });

  var hintTimer;
  function hideHint() { clearTimeout(hintTimer); hint.classList.remove("show"); }
  if (!muted) {
    /* na početnoj sačekati da se intro završi */
    var wait = document.documentElement.classList.contains("intro-on") ? 5200 : 1600;
    setTimeout(function () {
      if (playing) return;
      hint.classList.add("show");
      hintTimer = setTimeout(hideHint, 5000);
    }, wait);
  }
})();
