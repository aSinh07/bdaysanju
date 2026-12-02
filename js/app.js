(function () {
  "use strict";

  var C = window.ALBUM || {};
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var HEART = "M16 28S3 20 3 11a6.5 6.5 0 0 1 13-1 6.5 6.5 0 0 1 13 1c0 9-13 17-13 17z";
  var heartSvg = function (cls) { return '<svg class="' + (cls || "") + '" viewBox="0 0 32 32"><path d="' + HEART + '"/></svg>'; };
  var esc = function (s) { var d = document.createElement("div"); d.textContent = s == null ? "" : String(s); return d.innerHTML; };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  /* ---------------- subtle interactive sound effects (Web Audio) ---------------- */
  var actx = null;
  var sfxEnabled = C.soundEffects !== false;
  function getCtx() {
    if (!sfxEnabled) return null;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!actx) actx = new AC();
      if (actx.state === "suspended") actx.resume();
      return actx;
    } catch (e) { return null; }
  }
  var sfx = {
    twang: function () {
      var ctx = getCtx(); if (!ctx) return;
      var t = ctx.currentTime;
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "triangle";
      o.frequency.setValueAtTime(190, t);
      o.frequency.exponentialRampToValueAtTime(115, t + 0.24);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + 0.3);
    },
    sparkle: function () {
      var ctx = getCtx(); if (!ctx) return;
      var t = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach(function (freq, i) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(freq, t + i * 0.065);
        g.gain.setValueAtTime(0.0001, t + i * 0.065);
        g.gain.linearRampToValueAtTime(0.08, t + i * 0.065 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0008, t + i * 0.065 + 0.65);
        o.connect(g); g.connect(ctx.destination);
        o.start(t + i * 0.065); o.stop(t + i * 0.065 + 0.7);
      });
    },
    pageTurn: function () {
      var ctx = getCtx(); if (!ctx) return;
      var dur = 0.24, len = Math.floor(ctx.sampleRate * dur);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        var env = Math.sin(Math.PI * (i / len));
        data[i] = (Math.random() * 2 - 1) * env * 0.22;
      }
      var src = ctx.createBufferSource(); src.buffer = buf;
      var filt = ctx.createBiquadFilter(); filt.type = "bandpass";
      filt.frequency.setValueAtTime(1250, ctx.currentTime);
      filt.frequency.exponentialRampToValueAtTime(650, ctx.currentTime + dur);
      filt.Q.value = 1.2;
      var g = ctx.createGain(); g.gain.value = 0.24;
      src.connect(filt); filt.connect(g); g.connect(ctx.destination);
      src.start();
    },
    chime: function (pitch) {
      var ctx = getCtx(); if (!ctx) return;
      var t = ctx.currentTime;
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(pitch || 698.46, t);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.45);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + 0.48);
    },
    celebrate: function () {
      var ctx = getCtx(); if (!ctx) return;
      var t = ctx.currentTime;
      [349.23, 440, 523.25, 659.25, 698.46, 880].forEach(function (f, i) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(f, t + i * 0.08);
        g.gain.setValueAtTime(0.001, t + i * 0.08);
        g.gain.linearRampToValueAtTime(0.09, t + i * 0.08 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0008, t + i * 0.08 + 0.9);
        o.connect(g); g.connect(ctx.destination);
        o.start(t + i * 0.08); o.stop(t + i * 0.08 + 0.95);
      });
    }
  };

  /* ---------------- photos (config + added in browser) ---------------- */
  var added = [];
  function allPhotos() {
    var base = (C.photos || []).map(function (p) { return { src: p.file, caption: p.caption || "" }; });
    if (added.length && C.samplePhotos) return added.slice();
    return base.concat(added);
  }

  var db = null;
  function openDB() {
    return new Promise(function (res) {
      try {
        var r = indexedDB.open("birthday-album", 1);
        r.onupgradeneeded = function () { r.result.createObjectStore("photos", { keyPath: "id" }); };
        r.onsuccess = function () { db = r.result; res(); };
        r.onerror = function () { res(); };
      } catch (e) { res(); }
    });
  }
  function loadAdded() {
    return new Promise(function (res) {
      if (!db) return res();
      try {
        var q = db.transaction("photos").objectStore("photos").getAll();
        q.onsuccess = function () { added = (q.result || []).sort(function (a, b) { return a.id - b.id; }); res(); };
        q.onerror = function () { res(); };
      } catch (e) { res(); }
    });
  }
  function saveAdded(p) { try { db && db.transaction("photos", "readwrite").objectStore("photos").put(p); } catch (e) {} }
  function deleteAdded(id) { try { db && db.transaction("photos", "readwrite").objectStore("photos").delete(id); } catch (e) {} }

  function fileToSrc(file) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onerror = rej;
      fr.onload = function () {
        var data = fr.result;
        if (file.type === "image/gif" || file.type === "image/svg+xml") return res(data);
        var img = new Image();
        img.onload = function () {
          var max = 1600, w = img.naturalWidth, h = img.naturalHeight, s = Math.min(1, max / Math.max(w, h));
          var cv = document.createElement("canvas");
          cv.width = Math.round(w * s); cv.height = Math.round(h * s);
          cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
          res(cv.toDataURL("image/jpeg", .88));
        };
        img.onerror = function () { res(data); };
        img.src = data;
      };
      fr.readAsDataURL(file);
    });
  }
  function prettyName(name) {
    var n = name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
    if (/^(img|dsc|pxl|photo|image|whatsapp)/i.test(n) || /^\d+$/.test(n)) return "";
    return n.charAt(0).toUpperCase() + n.slice(1);
  }
  function addFiles(list) {
    var files = Array.prototype.filter.call(list, function (f) { return /^image\//.test(f.type); });
    if (!files.length) { toast("Those weren't photos. Try .jpg, .png, .webp or .gif"); return; }
    toast("Adding " + files.length + " photo" + (files.length > 1 ? "s" : "") + "…");
    var base = Date.now();
    Promise.all(files.map(function (f, i) {
      return fileToSrc(f).then(function (src) {
        var p = { id: base + i, src: src, caption: prettyName(f.name) };
        added.push(p); saveAdded(p);
      });
    })).then(function () {
      renderPhotos();
      toast(files.length + " photo" + (files.length > 1 ? "s" : "") + " added to the album");
      burstAt(innerWidth / 2, innerHeight / 2, 24);
    });
  }

  /* ---------------- text from config ---------------- */
  function applyText() {
    $("#intro-hint").textContent = C.introHint || "Tap to shoot the arrow";
    $("#fp-title").textContent = C.firstPageTitle || "Happy Birthday Babe!";
    $("#fp-note").textContent = C.firstPageNote || "";
    $("#fp-date").textContent = C.birthdayDate || "";
    if (!C.birthdayDate) $("#fp-date").hidden = true;
    $("#cover-date").textContent = C.birthdayDate || "";
    if (!C.birthdayDate) $("#cover-date").hidden = true;
    var t = $("#cover-title"), line = C.coverLine || "Happy Birthday Babe!", i = 0;
    t.setAttribute("aria-label", line);
    t.innerHTML = line.split(" ").map(function (word) {
      return '<span style="display:inline-block;white-space:nowrap" aria-hidden="true">' + word.split("").map(function (ch) {
        return '<span class="ch" style="--i:' + (i++) + '">' + esc(ch) + "</span>";
      }).join("") + "</span>";
    }).join(" ") + ' <span class="ch heart-ch" style="--i:' + (i + 2) + '" aria-hidden="true">♥</span>';
    $("#cover-sub").textContent = C.coverSub || "";
    $("#cover-names").textContent = (C.partner || "") + (C.partner && C.birthdayPerson ? " & " : "") + (C.birthdayPerson || "");
    if (C.age) { var b = $("#age-badge"); b.hidden = false; b.innerHTML = esc(C.age) + "<small>years</small>"; }
    $("#signature").textContent = C.letterSignature || "";
    var vt = $("#vinyl-title");
    if (vt && C.songTitle) vt.textContent = C.songTitle;
    document.title = (C.coverLine || "Happy Birthday Babe!") + " ♥";
  }

  /* ---------------- render photo-driven parts ---------------- */
  function renderPhotos() {
    var ph = allPhotos();
    var first = ph[0] || { src: "", caption: "" };
    $("#cover-img").src = first.src;
    $("#cover-cap").textContent = first.caption || "you & me";
    $("#locket-img").src = first.src;
    $("#fp-img").src = first.src;
    $("#fp-cap").textContent = first.caption || "you & me";
    var fpNum = $(".fp-num");
    if (fpNum && ph.length) fpNum.textContent = "page 1 of " + ph.length;
    renderTimeline(ph);
    buildBook(ph);
    renderWall(ph);
  }

  function polaroid(p, cls, withTape) {
    return '<figure class="polaroid ' + (cls || "") + '">' +
      (withTape ? '<span class="tape-mini"></span>' : "") +
      '<img src="' + esc(p.src) + '" alt="' + esc(p.caption) + '" loading="lazy">' +
      '<figcaption class="hand">' + esc(p.caption || "\u00a0") + "</figcaption></figure>";
  }

  function renderTimeline(ph) {
    var ol = $("#timeline");
    var items = C.story || [];
    if (!items.length) { $("#story").hidden = true; return; }
    ol.innerHTML = items.map(function (s) {
      var p = ph[(s.photo || 1) - 1] || ph[0] || { src: "", caption: "" };
      return '<li class="tl-item reveal"><div class="tl-photo">' + polaroid({ src: p.src, caption: p.caption }) + "</div>" +
        '<div class="tl-text"><p class="when">' + esc(s.when) + "</p><h3>" + esc(s.title) + "</h3><p>" + esc(s.text) + "</p></div></li>";
    }).join("");
    observeReveals();
  }

  /* ---------------- 21-page flip book + scrubber + auto-play ---------------- */
  var book = $("#book"), dotsWrap = $("#page-dots"), autoBtn = $("#btn-autoplay");
  var leaves = [], cur = 0, single = false, busy = false, totalPhotoCount = 0, autoTimer = null;
  var doodles = [
    '<svg class="doodle" style="top:2.5%;right:3%" viewBox="0 0 64 64"><path d="M32 56S6 40 6 22a13 13 0 0 1 26-3 13 13 0 0 1 26 3c0 18-26 34-26 34z" fill="#e2425f" opacity=".85"/></svg>',
    '<svg class="doodle" style="bottom:3%;left:3%" viewBox="0 0 64 64"><path d="M32 4l8 18 20 2-15 13 5 20-18-11-18 11 5-20L4 24l20-2z" fill="#ffc857"/></svg>',
    '<svg class="doodle" style="top:2.5%;left:3%" viewBox="0 0 64 64" fill="none" stroke="#e2425f" stroke-width="3" stroke-linecap="round"><path d="M8 40c10-20 30-24 46-10"/><path d="M46 22l8 8-10 4"/></svg>',
    '<svg class="doodle" style="bottom:3%;right:3%" viewBox="0 0 64 64"><g fill="#f6b8c6"><circle cx="32" cy="16" r="10"/><circle cx="48" cy="30" r="10"/><circle cx="41" cy="48" r="10"/><circle cx="23" cy="48" r="10"/><circle cx="16" cy="30" r="10"/></g><circle cx="32" cy="33" r="8" fill="#ffc857"/></svg>'
  ];
  function photoPage(p, n, total) {
    var l = (n % 4) + 1;
    return '<div class="page l' + l + '">' + doodles[n % doodles.length] + polaroid(p, "", true) +
      '<span class="pnum">' + n + ' / ' + total + "</span></div>";
  }
  function buildBook(ph) {
    stopAutoplay();
    single = window.innerWidth < 720;
    totalPhotoCount = ph.length;
    var who = C.birthdayPerson || "you";
    var faces = [];
    faces.push({
      cover: true,
      html: '<div class="cf-frame">' + heartSvg() + "<h3>Our little book</h3><p>" +
        esc((C.partner || "") + (C.partner ? " & " : "") + who) +
        '</p><p class="tap">' + ph.length + ' pages • tap to open</p></div>'
    });
    faces.push({
      html: '<div class="page text-page"><div>' + heartSvg("big-heart") + "<h3>For " + esc(who) +
        "</h3><p>every page is a day I'm grateful for</p></div></div>"
    });
    ph.forEach(function (p, i) { faces.push({ html: photoPage(p, i + 1, ph.length), idx: i }); });
    faces.push({
      html: '<div class="page text-page"><div>' + heartSvg("big-heart") +
        "<h3>To be continued…</h3><p>so many pages left to fill, together ♥</p></div></div>"
    });

    var pairs = [];
    if (single) {
      faces.forEach(function (f) { pairs.push([f, { html: "" }]); });
    } else {
      if (faces.length % 2) faces.push({ html: "" });
      for (var i = 0; i < faces.length; i += 2) pairs.push([faces[i], faces[i + 1]]);
    }

    book.classList.toggle("single", single);
    book.innerHTML = pairs.map(function (pr, i) {
      return '<div class="leaf" data-i="' + i + '">' +
        '<div class="face front' + (pr[0].cover ? " cover-face" : "") + '"' + (pr[0].idx != null ? ' data-photo="' + pr[0].idx + '"' : "") + ">" + pr[0].html + "</div>" +
        '<div class="face back"' + (pr[1].idx != null ? ' data-photo="' + pr[1].idx + '"' : "") + ">" + pr[1].html + "</div></div>";
    }).join("");
    leaves = $$(".leaf", book);
    cur = Math.min(cur, leaves.length - (single ? 1 : 0));
    leaves.forEach(function (l, i) { l.classList.toggle("flipped", i < cur); });

    if (dotsWrap) {
      var dotCount = single ? leaves.length : leaves.length + 1;
      dotsWrap.innerHTML = "";
      for (var d = 0; d < dotCount; d++) {
        var btn = document.createElement("button");
        btn.className = "page-dot";
        btn.dataset.step = d;
        btn.setAttribute("aria-label", d === 0 ? "Cover" : (d >= dotCount - 1 ? "Ending" : "Spread " + d));
        btn.title = btn.getAttribute("aria-label");
        dotsWrap.appendChild(btn);
      }
    }
    layoutBook();
  }
  function spreadLabel() {
    var n = leaves.length;
    if (cur === 0) return "Cover";
    if (single) {
      if (cur === 1) return "Dedication";
      if (cur >= n - 1) return "The End ♥";
      return "Page " + (cur - 1) + " of " + totalPhotoCount;
    }
    if (cur >= n) return "The End ♥";
    if (cur === 1) return "Page 1 of " + totalPhotoCount;
    var leftP = (cur - 1) * 2;
    var rightP = Math.min(totalPhotoCount, leftP + 1);
    return leftP === rightP ? ("Page " + leftP + " of " + totalPhotoCount) : ("Pages " + leftP + "–" + rightP + " of " + totalPhotoCount);
  }
  function layoutBook() {
    var n = leaves.length;
    leaves.forEach(function (l, i) { l.style.zIndex = i < cur ? i + 1 : n - i + 1; });
    book.classList.toggle("closed", cur === 0);
    book.classList.toggle("ended", cur === n);
    $("#prev").disabled = cur === 0;
    $("#next").disabled = cur >= n - (single ? 1 : 0);
    $("#next").textContent = cur === 0 ? "Open the book" : "Next page";
    $("#page-count").textContent = spreadLabel();
    if (dotsWrap) {
      $$(".page-dot", dotsWrap).forEach(function (dot, i) { dot.classList.toggle("active", i === cur); });
    }
  }
  function jumpTo(target) {
    if (busy) return;
    stopAutoplay();
    var maxCur = leaves.length - (single ? 1 : 0);
    target = Math.max(0, Math.min(maxCur, target));
    if (target === cur) return;
    cur = target;
    sfx.pageTurn();
    leaves.forEach(function (l, i) { l.classList.toggle("flipped", i < cur); });
    layoutBook();
  }
  function turn(dir, fromAuto) {
    if (busy) return;
    if (!fromAuto) stopAutoplay();
    if (dir > 0 && cur >= leaves.length - (single ? 1 : 0)) { stopAutoplay(); return; }
    if (dir < 0 && cur <= 0) return;
    busy = true;
    var leaf = dir > 0 ? leaves[cur] : leaves[cur - 1];
    leaf.style.zIndex = 500;
    leaf.classList.add("turning");
    leaf.classList.toggle("flipped", dir > 0);
    cur += dir;
    sfx.pageTurn();
    if (dir > 0 && cur === 1) sprinkleHearts(book, 12);
    setTimeout(function () { leaf.classList.remove("turning"); layoutBook(); busy = false; }, reduceMotion ? 30 : 620);
    $("#prev").disabled = cur === 0;
  }
  function stopAutoplay() {
    if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
    if (autoBtn) { autoBtn.classList.remove("active"); autoBtn.textContent = "▶ Auto-play"; }
  }
  function toggleAutoplay() {
    if (autoTimer) { stopAutoplay(); return; }
    var maxCur = leaves.length - (single ? 1 : 0);
    if (cur >= maxCur) {
      cur = 0;
      leaves.forEach(function (l) { l.classList.remove("flipped"); });
      layoutBook();
    }
    autoBtn.classList.add("active");
    autoBtn.textContent = "❚❚ Pause";
    turn(1, true);
    autoTimer = setInterval(function () {
      if (cur >= leaves.length - (single ? 1 : 0)) { stopAutoplay(); toast("Finished our 21-page book ♥"); return; }
      turn(1, true);
    }, 4400);
  }
  if (autoBtn) autoBtn.addEventListener("click", toggleAutoplay);
  if (dotsWrap) {
    dotsWrap.addEventListener("click", function (e) {
      var dot = e.target.closest(".page-dot");
      if (dot) jumpTo(+dot.dataset.step);
    });
  }
  book.addEventListener("click", function (e) {
    if (swiped) return;
    var face = e.target.closest(".face");
    if (!face) return;
    var leaf = face.parentNode, i = +leaf.dataset.i;
    if (e.target.closest(".polaroid") && face.dataset.photo != null) {
      if (single ? (i === cur) : ((i === cur || i === cur - 1) && i > 0)) {
        stopAutoplay();
        openLightbox(+face.dataset.photo);
        return;
      }
    }
    if (i === cur) turn(1); else if (i === cur - 1) turn(-1);
  });
  $("#next").addEventListener("click", function () { turn(1); });
  $("#prev").addEventListener("click", function () { turn(-1); });
  var sx = null, swiped = false;
  book.addEventListener("pointerdown", function (e) { sx = e.clientX; swiped = false; });
  book.addEventListener("pointerup", function (e) {
    if (sx == null) return;
    var dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 45) { swiped = true; turn(dx < 0 ? 1 : -1); setTimeout(function () { swiped = false; }, 50); }
  });
  var lastSingle = null;
  window.addEventListener("resize", function () {
    var s = window.innerWidth < 720;
    if (s !== lastSingle && lastSingle !== null) { cur = 0; renderPhotos(); }
    lastSingle = s;
    scheduleHeartsResize();
  });
  lastSingle = window.innerWidth < 720;

  /* ---------------- full 21-photo memory wall ---------------- */
  var wall = $("#wall"), topZ = 10;
  function renderWall(ph) {
    var list = ph.slice();
    wall.innerHTML = "";
    var W = wall.clientWidth || 1080;
    var isMob = W < 600;
    var pw = isMob ? 148 : 204;
    var phh = Math.round(pw * 0.7725 + (isMob ? 42 : 52));
    var cols = Math.max(2, Math.min(5, Math.floor((W - 24) / (pw * 0.94))));
    var rows = Math.ceil(list.length / cols);
    var H = Math.max(isMob ? 560 : 680, Math.round(rows * (phh * 0.88) + phh * 0.38 + 44));
    wall.style.height = H + "px";
    var cw = (W - pw - 36) / Math.max(1, cols - 1);
    var rh = (H - phh - 36) / Math.max(1, rows - 1);
    list.forEach(function (p, i) {
      var c = i % cols, r = Math.floor(i / cols);
      var jitterX = ((i * 37 % 21) - 10) * (isMob ? 0.9 : 1.3);
      var jitterY = ((i * 53 % 19) - 9) * (isMob ? 0.9 : 1.2);
      var x = 18 + c * cw + jitterX;
      var y = 18 + (rows === 1 ? (H - phh) / 2 - 18 : r * rh) + jitterY;
      var el = document.createElement("div");
      el.className = "pin";
      el.style.left = Math.max(10, Math.min(W - pw - 10, x)) + "px";
      el.style.top = Math.max(10, Math.min(H - phh - 10, y)) + "px";
      el.style.zIndex = i + 1;
      el.style.animationDelay = (Math.min(i, 24) * 55) + "ms";
      el.style.setProperty("--r", (((i * 29 % 13) - 6) * 0.9).toFixed(1) + "deg");
      el.dataset.idx = i;
      el.innerHTML = '<span class="tack"></span>' + polaroid(p);
      wall.appendChild(el);
    });
    topZ = list.length + 1;
  }
  (function dragWall() {
    var d = null;
    wall.addEventListener("pointerdown", function (e) {
      var pin = e.target.closest(".pin"); if (!pin) return;
      pin.setPointerCapture(e.pointerId);
      d = { pin: pin, x: e.clientX, y: e.clientY, l: pin.offsetLeft, t: pin.offsetTop, moved: false };
      pin.style.zIndex = ++topZ;
    });
    wall.addEventListener("pointermove", function (e) {
      if (!d) return;
      var dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.moved && Math.hypot(dx, dy) > 6) { d.moved = true; d.pin.classList.add("dragging"); }
      if (!d.moved) return;
      var maxL = wall.clientWidth - d.pin.offsetWidth, maxT = wall.clientHeight - d.pin.offsetHeight;
      d.pin.style.left = Math.max(-20, Math.min(maxL + 20, d.l + dx)) + "px";
      d.pin.style.top = Math.max(-20, Math.min(maxT + 20, d.t + dy)) + "px";
    });
    var end = function () {
      if (!d) return;
      if (!d.moved) openLightbox(+d.pin.dataset.idx);
      d.pin.classList.remove("dragging"); d = null;
    };
    wall.addEventListener("pointerup", end);
    wall.addEventListener("pointercancel", end);
  })();

  /* ---------------- gold-foil scratch-off birthday vouchers ---------------- */
  (function scratchVouchers() {
    var list = C.vouchers || [];
    var sec = $("#scratch-section");
    if (!list.length || !sec) { if (sec) sec.hidden = true; return; }
    var foil = $("#scratch-foil"), fctx = foil.getContext("2d");
    var idx = 0, drawing = false, cleared = false, moves = 0;

    function paintFoil() {
      var w = foil.offsetWidth || 520, h = foil.offsetHeight || 262;
      foil.width = w; foil.height = h;
      foil.classList.remove("cleared");
      cleared = false; moves = 0;
      fctx.globalCompositeOperation = "source-over";

      var grad = fctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, "#f5d78e");
      grad.addColorStop(0.28, "#d9a54c");
      grad.addColorStop(0.55, "#fae3a4");
      grad.addColorStop(0.82, "#c68e35");
      grad.addColorStop(1, "#f0cb78");
      fctx.fillStyle = grad;
      fctx.fillRect(0, 0, w, h);

      // Subtle diagonal shimmer texture
      fctx.strokeStyle = "rgba(255,255,255,0.2)";
      fctx.lineWidth = 2;
      for (var x = -h; x < w + h; x += 22) {
        fctx.beginPath(); fctx.moveTo(x, 0); fctx.lineTo(x + h, h); fctx.stroke();
      }
      // Subtle sparkle dots
      fctx.fillStyle = "rgba(255,255,255,0.35)";
      for (var i = 0; i < 45; i++) {
        fctx.beginPath();
        fctx.arc(((i * 97) % w), ((i * 61) % h), 1.6 + (i % 3), 0, Math.PI * 2);
        fctx.fill();
      }
      // Gold-embossed prompt text
      fctx.fillStyle = "rgba(92, 54, 14, 0.85)";
      fctx.textAlign = "center";
      fctx.font = "700 28px 'Caveat', cursive, sans-serif";
      fctx.fillText("✨ Scratch here, Babe! ✨", w / 2, h / 2 - 4);
      fctx.font = "600 15px 'Nunito', sans-serif";
      fctx.fillText("Voucher " + (idx + 1) + " of " + list.length + " · rub to reveal", w / 2, h / 2 + 24);
    }

    function loadVoucher(i) {
      idx = (i + list.length) % list.length;
      var v = list[idx];
      $("#voucher-num").textContent = "voucher " + (idx + 1) + " of " + list.length;
      $("#voucher-icon").textContent = v.icon || "🎁";
      $("#voucher-title").textContent = v.title || "";
      $("#voucher-desc").textContent = v.desc || "";
      $("#voucher-foot").textContent = v.foot || "";
      paintFoil();
    }

    function finishReveal() {
      if (cleared) return;
      cleared = true;
      foil.classList.add("cleared");
      sfx.sparkle();
      var r = foil.getBoundingClientRect();
      burstAt(r.left + r.width / 2, r.top + r.height / 2, 22);
      toast("Surprise unlocked! ♥");
    }

    function scratchAt(clientX, clientY) {
      if (cleared) return;
      var r = foil.getBoundingClientRect();
      var x = (clientX - r.left) * (foil.width / r.width);
      var y = (clientY - r.top) * (foil.height / r.height);
      fctx.globalCompositeOperation = "destination-out";
      fctx.beginPath();
      fctx.arc(x, y, 28, 0, Math.PI * 2);
      fctx.fill();
      moves++;
      if (moves % 12 === 0) {
        try {
          var img = fctx.getImageData(0, 0, foil.width, foil.height).data;
          var transparent = 0, total = 0;
          for (var p = 3; p < img.length; p += 64) {
            total++;
            if (img[p] < 128) transparent++;
          }
          if (transparent / total > 0.42) finishReveal();
        } catch (e) {}
      }
    }

    foil.addEventListener("pointerdown", function (e) {
      drawing = true;
      foil.setPointerCapture(e.pointerId);
      scratchAt(e.clientX, e.clientY);
    });
    foil.addEventListener("pointermove", function (e) { if (drawing) scratchAt(e.clientX, e.clientY); });
    foil.addEventListener("pointerup", function () { drawing = false; });
    foil.addEventListener("pointercancel", function () { drawing = false; });

    $("#voucher-reveal").addEventListener("click", finishReveal);
    $("#voucher-next").addEventListener("click", function () {
      sfx.chime(659.25);
      loadVoucher(idx + 1);
    });
    loadVoucher(0);
  })();

  /* ---------------- night-sky wish lanterns ---------------- */
  (function wishLanterns() {
    var stars = $("#sky-stars"), layer = $("#lantern-layer"), form = $("#lantern-form"), inp = $("#lantern-input");
    if (!stars || !layer) return;
    for (var i = 0; i < 42; i++) {
      var st = document.createElement("i");
      var sz = 1.5 + (i % 3);
      st.style.width = sz + "px"; st.style.height = sz + "px";
      st.style.left = ((i * 23.7) % 98) + "%";
      st.style.top = ((i * 17.3) % 78) + "%";
      st.style.animationDelay = ((i * 0.27) % 3.2).toFixed(2) + "s";
      stars.appendChild(st);
    }
    var releasedCount = 0;
    function release(text) {
      var msg = (text || "").trim() || "Happy Birthday, Sanju ♥";
      var el = document.createElement("div");
      el.className = "lantern";
      el.style.left = (12 + Math.random() * 72) + "%";
      el.style.setProperty("--dur", (11 + Math.random() * 5).toFixed(1) + "s");
      el.style.setProperty("--sway", ((Math.random() * 56) - 28).toFixed(0) + "px");
      el.innerHTML = '<span class="lantern-body"></span><span class="lantern-tag">' + esc(msg) + "</span>";
      layer.appendChild(el);
      releasedCount++;
      $("#sky-caption").textContent = releasedCount === 1
        ? "Your wish is floating into the stars ✨"
        : releasedCount + " glowing wishes drifting through the night sky ✨";
      sfx.chime(587.33 + (releasedCount % 5) * 60);
      setTimeout(function () { el.remove(); }, 16500);
    }
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      release(inp.value);
      inp.value = "";
    });
    $$(".chip", $("#wish-chips")).forEach(function (ch) {
      ch.addEventListener("click", function () { release(this.textContent); });
    });
    // Float 2 gentle ambient lanterns automatically once the section scrolls into view
    var seeded = false;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting && !seeded) {
          seeded = true;
          release("Happy Birthday Babe ♥");
          setTimeout(function () { release("Forever Aman & Sanju"); }, 2200);
        }
      });
    }, { threshold: 0.3 });
    io.observe($("#lantern-sky"));
  })();

  /* ---------------- lightbox ---------------- */
  var lb = $("#lightbox"), lbIdx = 0;
  function openLightbox(i) {
    var ph = allPhotos(); if (!ph.length) return;
    lbIdx = (i + ph.length) % ph.length;
    $("#lb-img").src = ph[lbIdx].src;
    $("#lb-cap").textContent = ph[lbIdx].caption || "";
    var cnt = $("#lb-count");
    if (cnt) cnt.textContent = (lbIdx + 1) + " / " + ph.length;
    $("#lb-remove").hidden = ph[lbIdx].id == null;
    lb.hidden = false;
    $("#lb-close").focus();
  }
  function closeLightbox() { lb.hidden = true; }
  $("#lb-remove").addEventListener("click", function () {
    var p = allPhotos()[lbIdx]; if (!p || p.id == null) return;
    added = added.filter(function (x) { return x.id !== p.id; });
    deleteAdded(p.id); closeLightbox(); renderPhotos(); toast("Photo removed");
  });
  $("#lb-close").addEventListener("click", closeLightbox);
  $("#lb-prev").addEventListener("click", function () { openLightbox(lbIdx - 1); });
  $("#lb-next").addEventListener("click", function () { openLightbox(lbIdx + 1); });
  lb.addEventListener("click", function (e) { if (e.target === lb) closeLightbox(); });
  document.addEventListener("keydown", function (e) {
    if (!lb.hidden) {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") openLightbox(lbIdx - 1);
      if (e.key === "ArrowRight") openLightbox(lbIdx + 1);
      return;
    }
    var r = $("#album").getBoundingClientRect();
    if (r.top < innerHeight * .6 && r.bottom > innerHeight * .4) {
      if (e.key === "ArrowRight") turn(1);
      if (e.key === "ArrowLeft") turn(-1);
    }
  });

  /* ---------------- reasons jar ---------------- */
  (function jar() {
    var body = $("#jar-body"), cols = ["#ffc857", "#f6b8c6", "#a8dcc7", "#c7b8e8", "#fff", "#ff9fb0"];
    for (var i = 0; i < 22; i++) {
      var b = document.createElement("i");
      b.style.left = (8 + Math.random() * 74) + "%";
      b.style.bottom = (2 + Math.floor(i / 5) * 11 + Math.random() * 6) + "%";
      b.style.background = cols[i % cols.length];
      b.style.transform = "rotate(" + (Math.random() * 80 - 40) + "deg)";
      body.appendChild(b);
    }
    var reasons = (C.reasons || []).slice(), k = 0;
    for (var j = reasons.length - 1; j > 0; j--) { var r = Math.floor(Math.random() * (j + 1)); var t = reasons[j]; reasons[j] = reasons[r]; reasons[r] = t; }
    var stack = $("#note-stack"), ncols = ["#ffc857", "#f6b8c6", "#a8dcc7", "#c7b8e8"];
    $("#jar").addEventListener("click", function () {
      if (!reasons.length) return;
      var jarEl = this; jarEl.classList.remove("shake"); void jarEl.offsetWidth; jarEl.classList.add("shake");
      sfx.chime(587.33 + (k % 5) * 65);
      var n = document.createElement("div");
      n.className = "note";
      n.style.background = ncols[k % ncols.length];
      n.style.rotate = (Math.random() * 10 - 5).toFixed(1) + "deg";
      n.style.marginTop = Math.min(k, 4) * 6 + "px";
      n.innerHTML = '<span class="num">reason no. ' + (k + 1) + "</span>" + esc(reasons[k % reasons.length]);
      stack.appendChild(n);
      while (stack.children.length > 4) stack.removeChild(stack.firstChild);
      var rc = jarEl.getBoundingClientRect();
      burstAt(rc.left + rc.width / 2, rc.top + 30, 8);
      k++;
      if (k === reasons.length) toast("And a million more reasons that didn't fit in the jar");
    });
  })();

  /* ---------------- cake ---------------- */
  (function cake() {
    var n = parseInt(C.age, 10); n = (n > 0 && n <= 7) ? n : 5;
    var wrap = $("#candles"), left = n;
    for (var i = 0; i < n; i++) {
      var c = document.createElement("button");
      c.className = "candle"; c.setAttribute("aria-label", "Blow out candle " + (i + 1));
      c.innerHTML = '<span class="flame"></span>';
      c.addEventListener("click", function () {
        if (this.classList.contains("out")) return;
        this.classList.add("out");
        var s = document.createElement("span"); s.className = "smoke"; this.appendChild(s);
        left--;
        sfx.chime(523.25 + (n - left) * 75);
        if (!left) {
          var note = $("#cake-note");
          note.textContent = "Wish made. Now it has to come true. ♥";
          note.classList.add("done");
          sfx.celebrate();
          confetti(160);
          setTimeout(function () {
            $$(".candle").forEach(function (x) { x.classList.remove("out"); $$(".smoke", x).forEach(function (s) { s.remove(); }); });
            left = n;
          }, 9000);
        }
      });
      wrap.appendChild(c);
    }
  })();

  /* ---------------- wax-sealed envelope + typewriter love letter ---------------- */
  (function letter() {
    var box = $("#letter"), lines = C.letter || [], started = false;
    var envStage = $("#envelope-stage"), envCard = $("#env-card"), paper = $("#letter-paper");

    function type() {
      if (started) return; started = true;
      if (reduceMotion) {
        box.innerHTML = lines.map(function (l) { return "<p>" + esc(l) + "</p>"; }).join("");
        $("#signature").classList.add("show");
        return;
      }
      var li = 0, ci = 0, p = null, caret = document.createElement("span");
      caret.className = "caret";
      (function step() {
        if (li >= lines.length) { caret.remove(); $("#signature").classList.add("show"); return; }
        if (!p) { p = document.createElement("p"); box.appendChild(p); p.appendChild(caret); }
        var line = lines[li];
        if (ci < line.length) {
          caret.insertAdjacentText("beforebegin", line[ci++]);
          setTimeout(step, line[ci - 1] === "," || line[ci - 1] === "." ? 210 : 32);
        } else {
          li++; ci = 0; p = null; setTimeout(step, 360);
        }
      })();
    }

    var openedEnv = false;
    function openEnvelope() {
      if (openedEnv) return;
      openedEnv = true;
      envCard.classList.add("opening");
      sfx.sparkle();
      var r = envCard.getBoundingClientRect();
      burstAt(r.left + r.width / 2, r.top + r.height / 2, 18);
      setTimeout(function () {
        envStage.hidden = true;
        paper.hidden = false;
        paper.classList.add("unfolded");
        type();
      }, reduceMotion ? 20 : 750);
    }
    envCard.addEventListener("click", openEnvelope);
    envCard.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openEnvelope(); }
    });
  })();

  /* ---------------- reveals ---------------- */
  var revealIO = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); revealIO.unobserve(e.target); } });
  }, { threshold: .15 });
  function observeReveals() { $$(".reveal:not(.in)").forEach(function (el) { revealIO.observe(el); }); }

  /* ---------------- floating hearts background ---------------- */
  var cv = $("#hearts-bg"), cx = cv.getContext("2d"), hearts = [], hcols = [], dpr = Math.min(2, window.devicePixelRatio || 1);
  function readCols() {
    var cs = getComputedStyle(document.body);
    hcols = ["--accent", "--soft", "--accent-2", "--mint"].map(function (v) { return cs.getPropertyValue(v).trim(); });
  }
  function sizeCanvas() { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; }
  var rt = null; function scheduleHeartsResize() { clearTimeout(rt); rt = setTimeout(sizeCanvas, 150); }
  function newHeart(initial) {
    return {
      x: Math.random() * innerWidth, y: initial ? Math.random() * innerHeight : innerHeight + 30,
      s: 6 + Math.random() * 14, v: .25 + Math.random() * .6, w: Math.random() * Math.PI * 2,
      c: hcols[Math.floor(Math.random() * hcols.length)], a: .18 + Math.random() * .35
    };
  }
  function drawHeart(x, y, s, col, a, rot) {
    cx.save(); cx.translate(x * dpr, y * dpr); cx.rotate(rot || 0); cx.scale(s * dpr / 16, s * dpr / 16);
    cx.globalAlpha = a; cx.fillStyle = col;
    cx.beginPath(); cx.moveTo(0, 6);
    cx.bezierCurveTo(-14, -4, -8, -16, 0, -8);
    cx.bezierCurveTo(8, -16, 14, -4, 0, 6);
    cx.fill(); cx.restore();
  }
  function heartsLoop() {
    cx.clearRect(0, 0, cv.width, cv.height);
    hearts.forEach(function (h, i) {
      h.y -= h.v; h.w += .015;
      var x = h.x + Math.sin(h.w) * 18;
      drawHeart(x, h.y, h.s, h.c, h.a, Math.sin(h.w) * .3);
      if (h.y < -30) hearts[i] = newHeart(false);
    });
    requestAnimationFrame(heartsLoop);
  }
  function startHearts() {
    readCols(); sizeCanvas();
    var count = innerWidth < 600 ? 14 : 26;
    for (var i = 0; i < count; i++) hearts.push(newHeart(true));
    if (!reduceMotion) heartsLoop();
  }

  /* ---------------- bursts, trail, confetti ---------------- */
  function burstAt(x, y, n) {
    if (reduceMotion) return;
    readCols();
    for (var i = 0; i < n; i++) {
      var el = document.createElement("div");
      el.className = "burst-heart";
      el.innerHTML = '<svg viewBox="0 0 32 32" style="fill:' + hcols[i % hcols.length] + '"><path d="' + HEART + '"/></svg>';
      el.style.left = x - 9 + "px"; el.style.top = y - 9 + "px";
      document.body.appendChild(el);
      var ang = Math.random() * Math.PI * 2, dist = 40 + Math.random() * 90, sc = .6 + Math.random() * 1.2;
      el.animate([
        { transform: "translate(0,0) scale(.2)", opacity: 1 },
        { transform: "translate(" + Math.cos(ang) * dist + "px," + (Math.sin(ang) * dist - 40) + "px) scale(" + sc + ") rotate(" + (Math.random() * 60 - 30) + "deg)", opacity: 0 }
      ], { duration: 900 + Math.random() * 500, easing: "cubic-bezier(.2,.8,.3,1)" }).onfinish = function () { this.effect.target.remove(); };
    }
  }
  function sprinkleHearts(el, n) { var r = el.getBoundingClientRect(); burstAt(r.left + r.width / 2, r.top + r.height / 2, n); }
  document.addEventListener("click", function (e) {
    if (!document.body.classList.contains("opened")) return;
    if (e.target.closest("button, a, label, input, .pin, .lightbox, .leaf, .scratch-foil, .env-card")) return;
    burstAt(e.clientX, e.clientY, 7);
  });
  var lastTrail = 0;
  if (window.matchMedia("(pointer: fine)").matches && !reduceMotion) {
    document.addEventListener("pointermove", function (e) {
      var now = performance.now(); if (now - lastTrail < 70 || !document.body.classList.contains("opened")) return; lastTrail = now;
      var el = document.createElement("div");
      el.className = "burst-heart";
      el.innerHTML = '<svg viewBox="0 0 32 32" style="fill:' + (hcols[0] || "#e2425f") + '"><path d="' + HEART + '"/></svg>';
      el.style.left = e.clientX - 9 + "px"; el.style.top = e.clientY - 9 + "px";
      document.body.appendChild(el);
      el.animate([{ transform: "scale(.5)", opacity: .7 }, { transform: "translateY(24px) scale(.1)", opacity: 0 }], { duration: 700 }).onfinish = function () { el.remove(); };
    });
  }
  function confetti(n) {
    if (reduceMotion) return;
    readCols();
    var shapes = ["50%", "2px", "50% 50% 0 50%"];
    for (var i = 0; i < n; i++) {
      var el = document.createElement("div"), s = 6 + Math.random() * 8;
      el.className = "confetti";
      el.style.left = Math.random() * 100 + "vw";
      el.style.width = s + "px"; el.style.height = s * (Math.random() > .5 ? 1 : 1.8) + "px";
      el.style.background = hcols[i % hcols.length];
      el.style.borderRadius = shapes[i % 3];
      document.body.appendChild(el);
      el.animate([
        { transform: "translate(0,0) rotate(0)", opacity: 1 },
        { transform: "translate(" + (Math.random() * 200 - 100) + "px," + (innerHeight + 60) + "px) rotate(" + (Math.random() * 900) + "deg)", opacity: .9 }
      ], { duration: 2400 + Math.random() * 2200, delay: Math.random() * 700, easing: "cubic-bezier(.25,.6,.45,1)" }).onfinish = function () { this.effect.target.remove(); };
    }
  }

  /* ---------------- toast ---------------- */
  var tt = null;
  function toast(msg) {
    var t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(tt); tt = setTimeout(function () { t.classList.remove("show"); }, 3200);
  }

  /* ---------------- theme ---------------- */
  var themes = ["rose", "midnight", "garden"], names = { rose: "Rose", midnight: "Midnight", garden: "Garden" };
  function setTheme(t) {
    document.body.dataset.theme = t; store.set("album-theme", t);
    readCols(); hearts.forEach(function (h) { h.c = hcols[Math.floor(Math.random() * hcols.length)]; });
  }
  $("#btn-theme").addEventListener("click", function () {
    var i = (themes.indexOf(document.body.dataset.theme) + 1) % themes.length;
    setTheme(themes[i]); toast(names[themes[i]] + " theme");
    var r = this.getBoundingClientRect(); burstAt(r.left + 22, r.top, 10);
  });

  /* ---------------- music + synced mini vinyl player ---------------- */
  var audio = $("#audio"), musicOk = !!C.music, fadeTimer = null;
  var btnMusic = $("#btn-music"), vinylPill = $("#vinyl-pill"), vinylStatus = $("#vinyl-status");
  if (C.music) { audio.src = C.music; audio.volume = 0.0; audio.addEventListener("error", function () { musicOk = false; }); }
  function syncMusicUI(playing) {
    btnMusic.classList.toggle("playing", playing);
    if (vinylPill) vinylPill.classList.toggle("playing", playing);
    if (vinylStatus) vinylStatus.textContent = playing ? "now playing ♥" : "tap to play";
  }
  function fadeAudioTo(target) {
    clearInterval(fadeTimer);
    fadeTimer = setInterval(function () {
      var diff = target - audio.volume;
      if (Math.abs(diff) < 0.04) { audio.volume = target; clearInterval(fadeTimer); }
      else audio.volume = Math.max(0, Math.min(1, audio.volume + (diff > 0 ? 0.04 : -0.04)));
    }, 60);
  }
  function playMusic(quiet) {
    if (!musicOk) { if (!quiet) toast("To add a song, put an .mp3 or .wav in the music folder and name it in js/config.js"); return; }
    var p = audio.play();
    if (p && p.then) {
      p.then(function () {
        syncMusicUI(true);
        fadeAudioTo(0.75);
      }).catch(function () {});
    }
  }
  function toggleMusic() {
    if (!audio.paused) {
      audio.pause();
      syncMusicUI(false);
      sfxEnabled = false;
      toast("Sound paused");
    } else {
      sfxEnabled = C.soundEffects !== false;
      playMusic(false);
      toast("Playing soundtrack ♥");
    }
  }
  btnMusic.addEventListener("click", toggleMusic);
  if (vinylPill) vinylPill.addEventListener("click", toggleMusic);

  /* ---------------- add photos (button + drag & drop) ---------------- */
  $("#file-input").addEventListener("change", function () { if (this.files.length) addFiles(this.files); this.value = ""; });
  var dh = $("#drop-hint"), dragDepth = 0;
  window.addEventListener("dragenter", function (e) { if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types, "Files") > -1) { dragDepth++; dh.hidden = false; } });
  window.addEventListener("dragleave", function () { if (--dragDepth <= 0) { dragDepth = 0; dh.hidden = true; } });
  window.addEventListener("dragover", function (e) { e.preventDefault(); });
  window.addEventListener("drop", function (e) { e.preventDefault(); dragDepth = 0; dh.hidden = true; if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files); });

  /* ---------------- intro: bow, arrow, heart locket ---------------- */
  var intro = $("#intro"), scene = $("#scene"), shot = false;
  function center(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r }; }
  function shoot() {
    if (shot) return; shot = true;
    var arrow = $("#arrow"), lk = $("#locket");
    var ar = arrow.getBoundingClientRect(), hc = center(lk);
    scene.style.setProperty("--fly", Math.round(hc.x - ar.right + hc.r.width * .12) + "px");
    intro.classList.add("shot");
    scene.classList.add("shoot");
    sfx.twang();
    playMusic(true);
    var t = reduceMotion ? 0 : 1;
    setTimeout(function () {
      scene.classList.add("hit");
      sfx.sparkle();
      burstAt(hc.x, hc.y, 22);
    }, 430 * t);
    setTimeout(function () {
      scene.classList.add("open");
      burstAt(hc.x, hc.y, 14);
    }, 900 * t);
    setTimeout(function () {
      intro.classList.add("opened-heart");
      $("#first-page").setAttribute("aria-hidden", "false");
      confetti(110);
      setTimeout(function () { $("#fp-open").focus({ preventScroll: true }); }, 900);
    }, 2300 * t);
  }
  function enterSite() {
    intro.classList.add("gone");
    document.body.classList.remove("locked");
    document.body.classList.add("opened");
    window.scrollTo(0, 0);
    confetti(80);
  }
  scene.addEventListener("click", shoot);
  scene.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); shoot(); } });
  intro.addEventListener("click", function (e) { if (!shot && !e.target.closest(".first-page")) shoot(); });
  $("#fp-open").addEventListener("click", enterSite);

  /* ---------------- start ---------------- */
  var savedTheme = store.get("album-theme");
  document.body.dataset.theme = themes.indexOf(savedTheme) > -1 ? savedTheme : (themes.indexOf(C.theme) > -1 ? C.theme : "rose");
  document.body.classList.add("locked");
  applyText();
  startHearts();
  renderPhotos();
  openDB().then(loadAdded).then(function () { if (added.length) renderPhotos(); });
  if (/[?&]open\b/.test(location.search)) { shoot(); }
})();
