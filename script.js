/* ScribblPad landing — vanilla JS only */
(function () {
  'use strict';

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- nav state ---------- */
  var nav = document.getElementById('nav');
  function onScroll() {
    if (window.scrollY > 12) nav.classList.add('is-stuck');
    else nav.classList.remove('is-stuck');
  }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------- reveal on scroll ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    reveals.forEach(function (el, i) {
      el.style.transitionDelay = Math.min(i * 45, 240) + 'ms';
      io.observe(el);
    });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- hero network canvas ---------- */
  var canvas = document.getElementById('net');
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext('2d');
    var nodes = [], w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), raf = null;

    function resize() {
      var rect = canvas.parentElement.getBoundingClientRect();
      w = rect.width; h = rect.height;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.max(28, Math.min(70, Math.round(w / 22)));
      nodes = [];
      for (var i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.22,
          vy: (Math.random() - 0.5) * 0.22,
          r: Math.random() * 1.6 + 0.7
        });
      }
    }

    function frame() {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < nodes.length; i++) {
        var a = nodes[i];
        a.x += a.vx; a.y += a.vy;
        if (a.x < 0 || a.x > w) a.vx *= -1;
        if (a.y < 0 || a.y > h) a.vy *= -1;
        for (var j = i + 1; j < nodes.length; j++) {
          var b = nodes[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
          if (d2 < 18000) {
            var alpha = (1 - d2 / 18000) * 0.32;
            ctx.strokeStyle = 'rgba(255,159,28,' + alpha.toFixed(3) + ')';
            ctx.lineWidth = 0.7;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        ctx.fillStyle = 'rgba(255,214,10,0.9)';
        ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
      }
      raf = window.requestAnimationFrame(frame);
    }

    resize();
    if (!reduce) { frame(); }
    else {
      /* one static frame */
      frame(); window.cancelAnimationFrame(raf);
    }
    window.addEventListener('resize', function () {
      window.cancelAnimationFrame(raf);
      resize();
      if (!reduce) frame();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { window.cancelAnimationFrame(raf); }
      else if (!reduce) { frame(); }
    });
  }

  /* ---------- workload tabs ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('.panel'));
  function activate(tab) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    panels.forEach(function (p) {
      var on = p.id === tab.getAttribute('aria-controls');
      p.classList.toggle('is-active', on);
      if (on) p.removeAttribute('hidden'); else p.setAttribute('hidden', '');
    });
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { activate(tab); });
    tab.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
      if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
      if (next) { e.preventDefault(); next.focus(); activate(next); }
    });
  });

  /* ---------- cost calculator ---------- */
  var tokens = document.getElementById('tokens');
  var price = document.getElementById('price');
  var hw = document.getElementById('hw');
  var tokensOut = document.getElementById('tokens-out');
  var priceOut = document.getElementById('price-out');
  var hwOut = document.getElementById('hw-out');
  var cloudCost = document.getElementById('cloud-cost');
  var cloudYear = document.getElementById('cloud-year');
  var breakeven = document.getElementById('breakeven');
  var note = document.getElementById('calc-note');

  function money(n) {
    if (n >= 1000000) return '$' + (n / 1000000).toFixed(n >= 10000000 ? 0 : 1) + 'M';
    if (n >= 1000) return '$' + (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'k';
    return '$' + Math.round(n);
  }
  function tokensLabel(m) {
    if (m >= 1000) return (m / 1000).toFixed(m % 1000 === 0 ? 0 : 1) + 'B';
    return m + 'M';
  }

  function calc() {
    var m = Number(tokens.value);            /* millions of tokens per month */
    var p = Number(price.value) / 100;       /* dollars per 1M tokens */
    var h = Number(hw.value);                /* hardware cost */
    var monthly = m * p;

    tokensOut.textContent = tokensLabel(m) + ' tokens';
    priceOut.textContent = '$' + p.toFixed(2);
    hwOut.textContent = '$' + h.toLocaleString('en-US');

    cloudCost.textContent = money(monthly);
    cloudYear.textContent = money(monthly * 12);

    var months = monthly > 0 ? h / monthly : Infinity;
    if (!isFinite(months) || months > 600) {
      breakeven.textContent = 'Over 50 years';
    } else if (months < 1) {
      breakeven.textContent = 'Under a month';
    } else {
      breakeven.textContent = Math.round(months) + (Math.round(months) === 1 ? ' month' : ' months');
    }

    if (months > 36) {
      note.textContent = 'At this volume the cloud is cheaper on arithmetic alone. Local pays back when privacy, latency or an offline site decides it.';
    } else if (months > 12) {
      note.textContent = 'Break-even inside three years, before counting what privacy or latency is worth to you.';
    } else {
      note.textContent = 'At this volume the box pays for itself in about a year. Every month after that is a bill you are not paying.';
    }
  }
  [tokens, price, hw].forEach(function (el) { if (el) el.addEventListener('input', calc); });
  if (tokens && price && hw) calc();

  /* ---------- contact form -> Google Form (direct POST) ---------- */
  var FORM_ACTION = 'https://docs.google.com/forms/d/e/1FAIpQLScr1efhRJKlxf0eaCnf0CbL4pWTjW9f9tqxUvo8Tg7ylUJhpg/formResponse';
  var ENTRY_NAME = 'entry.424968640';
  var ENTRY_REQ = 'entry.562598605';

  var form = document.getElementById('contact-form');
  var noteEl = document.getElementById('form-note');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = document.getElementById('name').value.trim();
      var email = document.getElementById('email').value.trim();
      var msg = document.getElementById('msg').value.trim();

      if (!name || !email || !msg) {
        noteEl.style.color = '#ff8b8b';
        noteEl.textContent = 'Name, email and a line about the workload, please.';
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        noteEl.style.color = '#ff8b8b';
        noteEl.textContent = 'That email does not look right.';
        return;
      }

      var btn = form.querySelector('button[type=submit]');
      var label = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Sending…';
      noteEl.style.color = '';
      noteEl.textContent = '';

      // Post the real form into a hidden target: this is the reliable way to
      // submit to a Google Form from a static page. A cross-origin fetch in
      // no-cors mode always "succeeds" even when Google rejects the entry.
      var sink = document.getElementById('gf-sink');
      if (!sink) {
        sink = document.createElement('iframe');
        sink.id = 'gf-sink';
        sink.name = 'gf-sink';
        sink.style.display = 'none';
        sink.setAttribute('aria-hidden', 'true');
        sink.setAttribute('title', 'Form submission');
        document.body.appendChild(sink);
      }

      function hidden(fieldName, value) {
        var input = form.querySelector('input[type=hidden][name="' + fieldName + '"]');
        if (!input) {
          input = document.createElement('input');
          input.type = 'hidden';
          input.name = fieldName;
          form.appendChild(input);
        }
        input.value = value;
      }
      hidden(ENTRY_NAME, name);
      hidden(ENTRY_REQ, msg);
      hidden('emailAddress', email);
      hidden('fvv', '1');
      hidden('pageHistory', '0');

      form.setAttribute('action', FORM_ACTION);
      form.setAttribute('method', 'post');
      form.setAttribute('target', 'gf-sink');

      var settled = false;
      var timer = setTimeout(function () {
        if (settled) return;
        settled = true;
        noteEl.style.color = '#ff8b8b';
        noteEl.textContent = 'That did not go through. Write to gopi@scribbler.live instead.';
        btn.disabled = false;
        btn.textContent = label;
      }, 12000);

      sink.onload = function () {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        form.reset();
        noteEl.style.color = '';
        noteEl.textContent = 'Thanks. We will come back to you at the email you left. If you do not hear within a day, write to gopi@scribbler.live.';
        btn.disabled = false;
        btn.textContent = label;
      };

      form.submit();
    });
  }

  /* ---------- year ---------- */
  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
