(function () {
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = matchMedia('(max-width: 720px)').matches;
  var mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var frozen = calm; /* true while videos are paused */

  /* header turns light once the page is scrolled; mobile menu */
  var top = $('.top'), burger = $('.burger');
  function solid() { top.classList.toggle('solid', scrollY > 40 && !document.body.classList.contains('menu-open')); }
  function menu(open) {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    solid();
  }
  addEventListener('scroll', solid, { passive: true });
  burger.addEventListener('click', function () { menu(!document.body.classList.contains('menu-open')); });
  $$('.nav a').forEach(function (a) { a.addEventListener('click', function () { menu(false); }); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') menu(false); });
  solid();

  /* fade in while scrolling */
  var seen = new IntersectionObserver(function (list) {
    list.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); seen.unobserve(x.target); } });
  }, { threshold: 0.08 });
  $$('.reveal').forEach(function (el) { seen.observe(el); });

  /* ---------------- videos: load only when needed, play only on screen */
  function load(v) { if (!v.getAttribute('src')) v.src = (small && v.dataset.small) || v.dataset.src; }
  function play(v) {
    if (frozen) return;
    load(v);
    var p = v.play();
    if (p) p.catch(function () {});
  }
  var updaters = []; /* each one re-applies play/pause for its own videos */
  function refresh() { updaters.forEach(function (f) { f(); }); }

  var shown = new Set(); /* video areas currently on screen */
  function watch(el, change) {
    var on = false;
    new IntersectionObserver(function (l) {
      on = l[l.length - 1].isIntersecting;
      if (on) shown.add(el); else shown.delete(el);
      var pauseBtn = $('.pause');
      if (pauseBtn) pauseBtn.classList.toggle('away', !shown.size);
      change(on);
    }, { rootMargin: '80px' }).observe(el);
    updaters.push(function () { change(on); });
  }

  $$('video.lazy').forEach(function (v) { watch(v, function (on) { if (on) play(v); else v.pause(); }); });

  /* hero: cross-fading clips */
  var screen = $('.screen');
  if (screen) {
    var clips = $$('video', screen), at = 0, timer;
    clips[0].classList.add('on');
    watch(screen, function (on) {
      clearInterval(timer);
      if (!on || frozen) { clips.forEach(function (v) { v.pause(); }); return; }
      play(clips[at]);
      if (clips.length > 1) timer = setInterval(function () {
        var old = clips[at];
        at = (at + 1) % clips.length;
        clips[at].classList.add('on');
        old.classList.remove('on');
        play(clips[at]);
        setTimeout(function () { if (!old.classList.contains('on')) old.pause(); }, 1700);
      }, 7000);
    });
  }

  /* tour accordion: the picture follows the open item */
  $$('.showcase').forEach(function (box) {
    var rows = $$('.row', box), media = $$('.stage video', box), open = 0, on = false;
    function sync() {
      media.forEach(function (v, i) {
        v.classList.toggle('on', i === open);
        if (i === open && on) play(v); else v.pause();
      });
    }
    rows.forEach(function (row, i) {
      $('button', row).addEventListener('click', function () {
        var opening = !row.classList.contains('open');
        rows.forEach(function (r) { r.classList.remove('open'); $('button', r).setAttribute('aria-expanded', false); });
        if (opening) { row.classList.add('open'); $('button', row).setAttribute('aria-expanded', true); open = i; sync(); }
      });
    });
    watch($('.stage', box), function (v) { on = v; sync(); });
  });

  /* photo cards play their clip on hover (mouse) */
  if (mouse) {
    $$('.shot, .card').forEach(function (card) {
      var v = $('video.peek', card);
      if (!v) return;
      function start() { if (!frozen) { play(v); card.classList.add('playing'); } }
      function stop() { v.pause(); card.classList.remove('playing'); }
      card.addEventListener('pointerenter', start);
      card.addEventListener('pointerleave', stop);
      card.addEventListener('focus', start);
      card.addEventListener('blur', stop);
    });
  }

  /* one button pauses all movement */
  if ($('video')) {
    var btn = document.createElement('button');
    btn.className = 'pause';
    btn.type = 'button';
    var label = function () {
      btn.textContent = frozen ? '▶' : '❚❚';
      btn.setAttribute('aria-label', frozen ? 'Play videos' : 'Pause videos');
      document.documentElement.classList.toggle('frozen', frozen);
    };
    btn.addEventListener('click', function () {
      frozen = !frozen;
      label();
      if (frozen) $$('video').forEach(function (v) { v.pause(); });
      refresh();
    });
    document.body.appendChild(btn);
    label();
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });

  /* photo lightbox */
  var box = $('dialog.lightbox');
  if (box) {
    $$('.gallery button').forEach(function (b) {
      b.addEventListener('click', function () {
        var img = $('img', b), big = $('img', box);
        big.src = img.src.replace(/w=\d+/, 'w=1800'); big.alt = img.alt;
        box.showModal();
      });
    });
    box.addEventListener('click', function (e) { if (e.target.tagName !== 'IMG') box.close(); });
  }

  /* forms: demo only, nothing is sent */
  var toast = $('.toast'), hide;
  $$('form.sheet').forEach(function (f) {
    var steps = $$('.fields', f), dots = $$('.steps i', f), back = $('.back', f), go = $('.send', f), n = 0;
    function draw() {
      steps.forEach(function (s, i) { s.hidden = i !== n; });
      dots.forEach(function (d, i) { d.classList.toggle('on', i <= n); });
      back.hidden = !n;
      go.textContent = n === steps.length - 1 ? f.dataset.send : 'Next step';
    }
    back.addEventListener('click', function () { n--; draw(); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = $$('input,select,textarea', steps[n]).filter(function (i) { return !i.checkValidity(); })[0];
      if (bad) return bad.reportValidity();
      if (n < steps.length - 1) { n++; draw(); return; }
      toast.classList.add('show');
      clearTimeout(hide);
      hide = setTimeout(function () { toast.classList.remove('show'); }, 5000);
    });
    draw();
  });
})();
