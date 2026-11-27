(function () {
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var make = function (tag, cls, html) {
    var el = document.createElement(tag);
    el.className = cls;
    if (html) el.innerHTML = html;
    return el;
  };
  var clamp = function (n) { return Math.max(0, Math.min(1, n)); };
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = matchMedia('(max-width: 720px)').matches;
  var mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var frozen = calm; /* true while background videos are paused */
  var root = document.documentElement;
  var intro = $('.intro') && !root.classList.contains('seen') && !calm;

  /* ---------------- header + mobile menu */
  var top = $('.top'), burger = $('.burger');
  function menu(open) {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
  }
  burger.addEventListener('click', function () { menu(!document.body.classList.contains('menu-open')); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') menu(false); });

  /* ---------------- headings rise word by word */
  function splitWords(el) {
    var n = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 1) return walk(child);
        if (child.nodeType !== 3 || !child.textContent.trim()) return;
        var bits = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach(function (word) {
          if (!word) return;
          if (/^\s+$/.test(word)) return bits.appendChild(document.createTextNode(' '));
          var outer = make('span', 'w'), inner = make('span', '');
          inner.textContent = word;
          inner.style.setProperty('--i', n++);
          outer.appendChild(inner);
          bits.appendChild(outer);
        });
        node.replaceChild(bits, child);
      });
    })(el);
    el.classList.add('words');
  }

  /* ---------------- reveal on scroll (with stagger inside grids) */
  $$('.tours,.services,.posts,.motion').forEach(function (grid) {
    $$('.reveal', grid).forEach(function (el, i) { el.style.transitionDelay = (i % 4) * 0.12 + 's'; });
  });
  $$('.split .collage').forEach(function (el) { el.classList.add('from-left'); });
  $$('.split .light.reveal, .split form.reveal ~ .reveal').forEach(function (el) { el.classList.add('from-right'); });

  var seen = new IntersectionObserver(function (list) {
    list.forEach(function (x) {
      if (!x.isIntersecting) return;
      var el = x.target;
      el.classList.add(el.classList.contains('words') && !el.classList.contains('reveal') ? 'go' : 'in');
      seen.unobserve(el);
      setTimeout(function () { el.style.transitionDelay = ''; }, 1400);
    });
  }, { threshold: 0.08 });
  if (!calm) {
    $$('main h1, main h2:not(.side), .phead h1').forEach(function (h) {
      if (h.closest('.prose')) return;
      splitWords(h);
      if (intro && h.closest('.hero')) setTimeout(function () { h.classList.add('go'); }, 1700);
      else seen.observe(h);
    });
  }
  $$('.reveal').forEach(function (el) { seen.observe(el); });

  /* ---------------- counting numbers */
  var counter = new IntersectionObserver(function (list) {
    list.forEach(function (x) {
      if (!x.isIntersecting) return;
      var el = x.target, text = el.textContent, start = performance.now();
      counter.unobserve(el);
      if (calm) return;
      setTimeout(function () { el.textContent = text; }, 2200); /* real value even if frames are throttled */
      (function tick(now) {
        var p = clamp((now - start) / 1600), e = 1 - Math.pow(1 - p, 3);
        el.textContent = text.replace(/\d+/g, function (n) { return Math.round(n * e); });
        if (p < 1) requestAnimationFrame(tick);
      })(start);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach(function (el) { counter.observe(el); });

  /* ---------------- videos load and play only while on screen */
  var visible = new Set();
  function load(v) { if (!v.getAttribute('src')) v.src = (small && v.dataset.small) || v.dataset.src; }
  function play(v) {
    if (frozen) return;
    load(v);
    var p = v.play();
    if (p) p.catch(function () {});
  }
  var vids = new IntersectionObserver(function (list) {
    list.forEach(function (x) {
      if (x.isIntersecting) { visible.add(x.target); play(x.target); }
      else { visible.delete(x.target); x.target.pause(); }
    });
  }, { rootMargin: '80px' });
  $$('video.lazy').forEach(function (v) { vids.observe(v); });

  /* ---------------- hero video slideshow */
  var hero = $('.hero'), heroApi;
  if (hero) {
    var clips = $$('video', hero), tabs = $$('.switch button', hero), at = 0, timer, onScreen = true;
    var show = function (i) {
      at = (i + clips.length) % clips.length;
      clips.forEach(function (v, n) {
        v.classList.toggle('on', n === at);
        if (n !== at) setTimeout(function () { if (!v.classList.contains('on')) v.pause(); }, 1500);
      });
      tabs.forEach(function (t) { t.classList.remove('on'); });
      void hero.offsetWidth; /* restart the progress bar */
      tabs[at].classList.add('on');
      clearTimeout(timer);
      if (!frozen && onScreen) {
        clips[at].currentTime = 0;
        play(clips[at]);
        timer = setTimeout(function () { show(at + 1); }, 8000);
      }
    };
    tabs.forEach(function (t, i) { t.addEventListener('click', function () { show(i); }); });
    new IntersectionObserver(function (list) {
      var now = list[0].isIntersecting;
      if (now === onScreen) return;
      onScreen = now;
      if (now) show(at); else { clearTimeout(timer); clips[at].pause(); }
    }).observe(hero);
    heroApi = { resume: function () { show(at); }, stop: function () { clearTimeout(timer); clips[at].pause(); } };
    show(0);
  }

  /* ---------------- one button pauses every background video */
  var motionBtn = make('button', 'pause');
  motionBtn.type = 'button';
  function label() {
    motionBtn.textContent = frozen ? '▶' : '❚❚';
    motionBtn.setAttribute('aria-label', frozen ? 'Play background videos' : 'Pause background videos');
    root.classList.toggle('frozen', frozen);
  }
  motionBtn.addEventListener('click', function () {
    frozen = !frozen;
    label();
    if (frozen) { $$('video').forEach(function (v) { v.pause(); }); if (heroApi) heroApi.stop(); }
    else { visible.forEach(play); if (heroApi) heroApi.resume(); }
  });
  if ($('video')) { document.body.appendChild(motionBtn); label(); }
  /* browsers pause videos in hidden tabs: start them again on return */
  document.addEventListener('visibilitychange', function () {
    if (document.hidden || frozen || $('dialog.cinema[open]')) return;
    visible.forEach(play);
    if (heroApi) heroApi.resume();
  });

  /* ---------------- full screen video player */
  var list = $$('[data-play]').map(function (b) { return { src: b.dataset.play, title: b.dataset.title }; });
  if (list.length) {
    var cinema = make('dialog', 'cinema',
      '<video controls playsinline></video><div class="bar"><button type="button" data-go="-1" aria-label="Previous video">←</button>' +
      '<b></b><button type="button" data-go="1" aria-label="Next video">→</button></div><button type="button" class="x" aria-label="Close">×</button>');
    document.body.appendChild(cinema);
    var screen = $('video', cinema), current = 0;
    var roll = function (i) {
      current = (i + list.length) % list.length;
      screen.src = list[current].src;
      $('b', cinema).textContent = list[current].title;
      screen.play().catch(function () {});
    };
    var open = function (i) {
      cinema.showModal();
      visible.forEach(function (v) { v.pause(); });
      if (heroApi) heroApi.stop();
      roll(i);
    };
    $$('[data-play]').forEach(function (b, i) { b.addEventListener('click', function () { open(i); }); });
    $$('[data-film]').forEach(function (b) { b.addEventListener('click', function () { open(0); }); });
    screen.addEventListener('ended', function () { roll(current + 1); });
    cinema.addEventListener('click', function (e) {
      if (e.target.dataset.go) roll(current + Number(e.target.dataset.go));
      else if (e.target === cinema || e.target.classList.contains('x')) cinema.close();
    });
    cinema.addEventListener('close', function () {
      screen.pause(); screen.removeAttribute('src'); screen.load();
      visible.forEach(play);
      if (heroApi) heroApi.resume();
    });
  }

  /* ---------------- tour cards: video preview + 3D tilt */
  $$('.card').forEach(function (card) {
    var v = $('video.peek', card);
    if (!v) return;
    var start = function () { if (!frozen) { play(v); card.classList.add('playing'); } };
    var stop = function () { v.pause(); card.classList.remove('playing'); };
    if (mouse) {
      card.addEventListener('pointerenter', start);
      card.addEventListener('focus', start);
      card.addEventListener('blur', stop);
      card.addEventListener('pointerleave', function () { stop(); card.style.transform = ''; });
      if (!calm) card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.transform = 'perspective(900px) rotateX(' + (0.5 - y) * 8 + 'deg) rotateY(' + (x - 0.5) * 8 + 'deg) translateY(-6px)';
        card.style.setProperty('--mx', x * 100 + '%');
        card.style.setProperty('--my', y * 100 + '%');
      });
    } else {
      new IntersectionObserver(function (l) { l[0].isIntersecting ? start() : stop(); }, { threshold: 0.7 }).observe(card);
    }
  });

  /* ---------------- cursor ring + magnetic buttons */
  if (mouse && !calm) {
    var ring = make('div', 'cursor');
    document.body.appendChild(ring);
    var tx = -100, ty = -100, cx = tx, cy = ty, moving = false;
    var glide = function () {
      cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2;
      ring.style.translate = cx + 'px ' + cy + 'px';
      moving = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.3;
      if (moving) requestAnimationFrame(glide);
    };
    addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY;
      var hit = e.target.closest ? e.target.closest('a,button,summary') : null;
      ring.classList.add('on');
      ring.classList.toggle('big', !!hit);
      if (!moving) { moving = true; requestAnimationFrame(glide); }
    }, { passive: true });
    document.addEventListener('pointerleave', function () { ring.classList.remove('on'); });
    $$('.btn').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.translate = (e.clientX - r.left - r.width / 2) * 0.18 + 'px ' + (e.clientY - r.top - r.height / 2) * 0.3 + 'px';
      });
      b.addEventListener('pointerleave', function () { b.style.translate = ''; });
    });
  }

  /* ---------------- everything tied to scrolling */
  var progress = make('div', 'progress');
  var up = make('button', 'up', '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="21" pathLength="100"/></svg><span>↑</span>');
  up.type = 'button';
  up.setAttribute('aria-label', 'Back to top');
  up.addEventListener('click', function () { scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); });
  document.body.appendChild(progress);
  document.body.appendChild(up);

  var heroText = hero && $('.wrap', hero), expand = $('.expand'), strips = $$('.hscroll'), days = $('.days');
  var marquees = $('.marquees'), phead = $('.phead video');
  var drift = $$('.collage figure:nth-child(2), .badge, .faq-img img');
  var lastY = scrollY, queued = false;

  function pinStrips() {
    strips.forEach(function (s) {
      var track = $('.track', s), pin = !calm && innerWidth > 1040 && innerHeight >= 620;
      s.classList.toggle('pinned', pin);
      track.style.transform = '';
      s.style.height = '';
      if (!pin) return;
      s.max = Math.max(0, track.scrollWidth - root.clientWidth);
      s.style.height = innerHeight + s.max + 'px';
    });
  }

  function frame() {
    queued = false;
    var y = scrollY, h = innerHeight, total = root.scrollHeight - h, done = total > 0 ? clamp(y / total) : 0;
    top.classList.toggle('solid', y > 40);
    progress.style.scale = done + ' 1';
    up.classList.toggle('show', y > h);
    up.style.setProperty('--done', done * 100);
    if (calm) return;
    if (heroText && y < h * 1.2) {
      heroText.style.translate = '0 ' + y * 0.22 + 'px';
      heroText.style.opacity = 1 - clamp(y / (h * 0.85));
      $$('video', hero).forEach(function (v) { v.style.scale = 1 + y * 0.00022; });
    }
    if (phead && y < h) phead.style.translate = '0 ' + y * 0.3 + 'px';
    if (expand) {
      var r = expand.getBoundingClientRect(), p = clamp(-r.top / (r.height - h) / 0.7);
      expand.style.setProperty('--p', p.toFixed(4));
    }
    strips.forEach(function (s) {
      if (!s.classList.contains('pinned')) return;
      var r = s.getBoundingClientRect(), p = s.max ? clamp(-r.top / s.max) : 0;
      $('.track', s).style.transform = 'translateX(' + -p * s.max + 'px)';
      s.style.setProperty('--h', p);
    });
    if (days) {
      var d = days.getBoundingClientRect(), mark = h * 0.65;
      days.style.setProperty('--fill', clamp((mark - d.top) / d.height));
      $$('li', days).forEach(function (li) { li.classList.toggle('lit', li.getBoundingClientRect().top < mark); });
    }
    drift.forEach(function (el, i) {
      var box = el.parentNode.getBoundingClientRect();
      if (box.bottom < 0 || box.top > h) return;
      var off = box.top + box.height / 2 - h / 2;
      el.style.translate = '0 ' + off * (el.classList.contains('badge') ? 0.16 : small ? 0.03 : 0.08) + 'px';
    });
    if (marquees) marquees.style.setProperty('--skew', Math.max(-8, Math.min(8, (y - lastY) * 0.12)) + 'deg');
    if (y !== lastY) { lastY = y; clearTimeout(frame.rest); frame.rest = setTimeout(function () { if (marquees) marquees.style.setProperty('--skew', '0deg'); }, 120); }
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', function () { pinStrips(); queue(); });
  addEventListener('load', function () { pinStrips(); queue(); });
  if (document.fonts) document.fonts.ready.then(function () { pinStrips(); queue(); });
  pinStrips();
  frame();

  /* ---------------- tour filter */
  $$('.chips button').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.chips button').forEach(function (o) { o.classList.toggle('on', o === b); });
      var range = b.dataset.range.split('-').map(Number), n = 0;
      $$('.chips ~ .tours .card').forEach(function (c) {
        var d = Number(c.dataset.days);
        c.hidden = d < range[0] || d > range[1];
        c.classList.add('in');
        if (!c.hidden && !calm && c.animate) {
          c.animate([{ opacity: 0, transform: 'translateY(40px) scale(.94)' }, { opacity: 1, transform: 'none' }],
            { duration: 600, delay: n++ * 90, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' });
        }
      });
      pinStrips(); queue();
    });
  });

  /* ---------------- photo lightbox */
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

  /* ---------------- reviews slide by themselves until touched */
  var rail = $('.rail');
  if (rail) {
    var auto, busy = false, near = false;
    var slide = function (dir) {
      var step = rail.firstElementChild.offsetWidth + 22, end = rail.scrollWidth - rail.clientWidth - 5;
      if (dir > 0 && rail.scrollLeft >= end) rail.scrollTo({ left: 0, behavior: 'smooth' });
      else rail.scrollBy({ left: dir * step, behavior: 'smooth' });
    };
    var quit = function () { clearInterval(auto); auto = null; busy = true; };
    $$('.arrows button').forEach(function (b) { b.addEventListener('click', function () { quit(); slide(Number(b.dataset.dir)); }); });
    $$('.review button', rail).forEach(function (b) {
      var text = $('p', b.closest('.review'));
      b.hidden = text.scrollHeight <= text.clientHeight + 2; /* short reviews need no toggle */
      b.addEventListener('click', function () {
        quit();
        var open = b.closest('.review').classList.toggle('open');
        b.textContent = open ? 'Show less' : 'Read more';
      });
    });
    ['pointerdown', 'wheel', 'focusin'].forEach(function (n) { rail.addEventListener(n, quit, { passive: true }); });
    rail.addEventListener('pointerenter', function () { near = true; });
    rail.addEventListener('pointerleave', function () { near = false; });
    new IntersectionObserver(function (l) {
      clearInterval(auto);
      if (l[0].isIntersecting && !busy && !calm) auto = setInterval(function () { if (!near && !frozen) slide(1); }, 4500);
    }, { threshold: 0.4 }).observe(rail);
  }

  /* ---------------- forms: demo only, nothing is sent */
  var toast = $('.toast'), hide;
  $$('form.sheet').forEach(function (f) {
    var steps = $$('.fields', f), dots = $$('.steps i', f), back = $('.back', f), go = $('.formnav .btn', f), n = 0;
    function draw() {
      steps.forEach(function (s, i) { s.hidden = i !== n; });
      dots.forEach(function (d, i) { d.classList.toggle('on', i <= n); });
      back.style.visibility = n ? 'visible' : 'hidden';
      go.textContent = n === steps.length - 1 ? 'Send enquiry' : 'Next step';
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
