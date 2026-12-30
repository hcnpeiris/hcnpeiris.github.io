(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function store(key, val) {
    try {
      if (val === undefined) return localStorage.getItem(key);
      if (val === null) localStorage.removeItem(key); else localStorage.setItem(key, val);
    } catch (e) { return null; }
  }

  /* ---------- nav ---------- */
  var menuBtn = $('#menuBtn'), links = $('#navLinks');
  menuBtn.addEventListener('click', function () {
    var open = links.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  $$('a', links).forEach(function (a) {
    a.addEventListener('click', function () { links.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); });
  });

  /* ---------- reveal on scroll ---------- */
  if ('IntersectionObserver' in window && !reduceMotion) {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    $$('.reveal').forEach(function (el) { ro.observe(el); });
  } else {
    $$('.reveal').forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- patch alerts feed ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtDate(iso) {
    var d = new Date(iso + 'T00:00:00Z');
    if (isNaN(d)) return iso;
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  }
  fetch('/data/kev.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) {
      $('#feedMeta').textContent = 'updated ' + fmtDate(String(data.released).slice(0, 10));
      $('#feedList').innerHTML = data.items.slice(0, 4).map(function (it) {
        var nvd = 'https://nvd.nist.gov/vuln/detail/' + encodeURIComponent(it.cve);
        return '<li>' +
          '<a class="cve" href="' + nvd + '" target="_blank" rel="noopener">' + esc(it.cve) + ' ↗</a>' +
          '<div class="prod">' + esc(it.vendor) + ' ' + esc(it.product) + '</div>' +
          '<div class="row">' +
          '<span class="pill red">added ' + esc(fmtDate(it.added)) + '</span>' +
          (it.due ? '<span class="pill grey">CISA due ' + esc(fmtDate(it.due)) + '</span>' : '') +
          (it.ransomware ? '<span class="pill red">ransomware</span>' : '') +
          '</div></li>';
      }).join('');
    })
    .catch(function () {
      $('#feedMeta').textContent = 'CISA KEV';
      $('#feedList').innerHTML = '<li><span class="sum">Live feed unavailable right now. See the ' +
        '<a class="cve" href="https://www.cisa.gov/known-exploited-vulnerabilities-catalog" target="_blank" rel="noopener">CISA catalog ↗</a></span></li>';
    });

  /* ---------- PDPA countdown ---------- */
  var target = Date.parse('2027-01-01T00:00:00+05:30');
  var cdEls = { d: $('[data-cd="d"]'), h: $('[data-cd="h"]'), m: $('[data-cd="m"]') };
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function tick() {
    var diff = target - Date.now();
    if (diff <= 0) {
      $('#cdLabel').textContent = 'PDPA obligations are now in force';
      $('.countdown').classList.add('done');
      return false;
    }
    var s = Math.floor(diff / 1000);
    cdEls.d.textContent = Math.floor(s / 86400);
    cdEls.h.textContent = pad(Math.floor(s % 86400 / 3600));
    cdEls.m.textContent = pad(Math.floor(s % 3600 / 60));
    return true;
  }
  if (tick()) { var cdTimer = setInterval(function () { if (!tick()) clearInterval(cdTimer); }, 1000); }

  /* ---------- contact intents ---------- */
  var intentLabels = {
    pentest: 'Pentest', recover: 'Hacked account / website', patch: 'Server support / urgent patch',
    lk: 'PDPA / website check', intel: 'Threat intelligence (free)'
  };
  var placeholders = {
    pentest: 'What should be tested (web app, API)? Any deadline, like SOC 2?',
    recover: 'What was hacked, when did you notice, and what can you still access? Please don\'t send passwords.',
    patch: 'How many servers, what runs on them, and is there an urgent bug to patch?',
    lk: 'Your website address and what personal data you collect.',
    intel: 'Your company or name, and what you want to be warned about.',
    other: 'Tell me about your app or the problem…'
  };
  var intentInput = $('#intentInput'), subjectInput = $('#subjectInput'), msg = $('#f-msg');
  function setIntent(v) {
    $$('.intent').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.v === v ? 'true' : 'false'); });
    intentInput.value = intentLabels[v] || '';
    subjectInput.value = 'New enquiry: ' + (intentLabels[v] || 'general') + ' — hcnpeiris.github.io';
    msg.placeholder = placeholders[v] || placeholders.other;
  }
  $$('.intent').forEach(function (b) { b.addEventListener('click', function () { setIntent(b.dataset.v); }); });
  $$('a[data-intent]').forEach(function (a) { a.addEventListener('click', function () { setIntent(a.dataset.intent); }); });
})();
