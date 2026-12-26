(function () {
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small = matchMedia('(max-width: 820px)').matches;

  /* turn the robot by dragging */
  var spin = document.getElementById('spin');
  if (spin) {
    var N = 40, pics = [], at = 0, asked = false;
    var cv = document.createElement('canvas');
    cv.width = cv.height = 960;
    var cx = cv.getContext('2d');
    var put = function () {
      var i = ((Math.round(at) % N) + N) % N, p = pics[i];
      spin.setAttribute('aria-valuenow', i * 9);
      if (p && p.complete && p.naturalWidth) {
        cx.clearRect(0, 0, 960, 960);
        cx.drawImage(p, 0, 0, 960, 960);
        if (!cv.parentNode) { spin.innerHTML = ''; spin.appendChild(cv); }
      }
    };
    var fetchAll = function () {
      if (asked) return;
      asked = true;
      for (var i = 0; i < N; i++) {
        var p = new Image();
        p.onload = put;
        p.src = 'img/spin/' + (i < 10 ? '0' : '') + i + '.webp';
        pics.push(p);
      }
    };
    if (document.readyState === 'complete') fetchAll(); else addEventListener('load', fetchAll);
    var from = null;
    spin.addEventListener('pointerdown', function (e) { from = [e.clientX, at]; spin.setPointerCapture(e.pointerId); fetchAll(); });
    spin.addEventListener('pointermove', function (e) {
      if (from) { at = from[1] - (e.clientX - from[0]) / spin.clientWidth * N * .8; put(); }
    });
    ['pointerup', 'pointercancel'].forEach(function (n) { spin.addEventListener(n, function () { from = null; }); });
    spin.addEventListener('keydown', function (e) {
      var d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (d) { at += d; put(); e.preventDefault(); }
    });
  }

  /* the long scroll */
  var film = document.querySelector('.film');
  if (film && !still) roll(film, FILM);

  function roll(film, D) {
    var hold = film.querySelector('.hold'), stage = film.querySelector('.stage'), reel = film.querySelector('.reel');
    var cv = stage.querySelector('canvas'), cx = cv.getContext('2d'), svg = stage.querySelector('svg');
    var steps = [].slice.call(film.querySelectorAll('.step'));
    var skip = small ? 2 : 1, dir = 'img/film/' + (small ? 's/' : 'l/'), size = small ? 720 : 1080;
    var shots = [], want = 0, now = 0, shown = -1, chap = -1, NS = 'http://www.w3.org/2000/svg';
    cv.width = cv.height = size;
    film.classList.add('live');
    var len = function () { return innerHeight * (small ? .027 : .031) * D.n; };
    var fit = function () { film.style.height = len() + innerHeight + 'px'; };
    var wide = innerWidth;
    fit();
    addEventListener('resize', function () { if (innerWidth !== wide) { wide = innerWidth; fit(); shown = -1; } });

    D.chapters.forEach(function (c, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.style.flexGrow = c.n;
      b.setAttribute('aria-label', steps[i].querySelector('h2').textContent);
      b.onclick = function () {
        scrollTo({ top: film.offsetTop + (c.f + c.n * .45) / D.n * len(), behavior: 'smooth' });
      };
      reel.appendChild(b);
    });

    /* names with a thin line to the part */
    var tags = D.labels.map(function (l) {
      var c = D.chapters.filter(function (c) { return c.id === l.ch; })[0], g = document.createElementNS(NS, 'g');
      g.innerHTML = '<line class="u"/><line/><circle r="4"/><text></text>';
      g.lastChild.textContent = l.t;
      g.style.opacity = 0;
      svg.appendChild(g);
      var m = l.p[Math.floor(c.n * .6)];
      return { c: c, p: l.p, g: g, side: m[0] < .47 ? 0 : 1, y: m[1] };
    });
    D.chapters.forEach(function (c) {
      [0, 1].forEach(function (s) {
        var t = tags.filter(function (t) { return t.c === c && t.side === s; }).sort(function (a, b) { return a.y - b.y; });
        var last = -1;
        t.forEach(function (o) { o.ty = Math.max(.07, o.y - .13, last + .085); last = o.ty; });
      });
    });

    /* centre lines of the joints, and what each joint reads right now */
    var lines = {}, reads = {};
    Object.keys(D.axes).forEach(function (k) {
      lines[k] = document.createElementNS(NS, 'path');
      svg.insertBefore(lines[k], svg.firstChild);
    });
    Object.keys(D.meters).forEach(function (k) {
      var m = D.meters[k], d = document.createElement('div'), j = D.chapters.map(function (c) { return c.id; }).indexOf(k);
      d.className = 'meter';
      d.setAttribute('aria-hidden', 'true');
      d.innerHTML = '<b></b><i></i><span><em></em><em></em></span>';
      d.querySelectorAll('em')[0].textContent = m.a + (m.u === '°' ? '' : ' ') + m.u;
      d.querySelectorAll('em')[1].textContent = m.b + (m.u === '°' ? '' : ' ') + m.u;
      hold.appendChild(d);
      reads[k] = { el: d, m: m, slot: steps[j].querySelector('.range'), was: '' };
    });

    var load = [], busy = 0;
    [16, 8, 4, 2, 1].forEach(function (k) {
      for (var f = 0; f < D.n; f += k * skip) if (load.indexOf(f) < 0) load.push(f);
    });
    var pull = function () {
      while (busy < 6 && load.length) {
        /* after the coarse pass, take what is closest to the reader first */
        var i = 0;
        if (load.length < D.n / skip * .85) for (var j = 1; j < load.length; j++) if (Math.abs(load[j] - now) < Math.abs(load[i] - now)) i = j;
        (function (f) {
          var p = new Image();
          busy++;
          p.onload = function () { shots[f] = p; busy--; if (Math.abs(f - now) < 20) shown = -1; pull(); };
          p.onerror = function () { busy--; pull(); };
          p.src = dir + ('00' + f).slice(-3) + '.webp';
        })(load.splice(i, 1)[0]);
      }
    };

    var near = function (f) {
      for (var d = 0; d < D.n; d++) { if (shots[f - d]) return f - d; if (shots[f + d]) return f + d; }
      return -1;
    };
    var draw = function () {
      var f = Math.max(0, Math.min(D.n - 1, Math.round(now))), k = near(f);
      if (k >= 0 && k !== shown) { cx.drawImage(shots[k], 0, 0, size, size); shown = k; }
      var c = 0;
      while (c < D.chapters.length - 1 && f >= D.chapters[c + 1].f) c++;
      if (c !== chap) {
        steps.forEach(function (s, i) { s.classList.toggle('on', i === c); });
        [].forEach.call(reel.children, function (b, i) { b.classList.toggle('on', i === c); });
        chap = c;
      }
      var W = stage.clientWidth, here = D.chapters[c], q = f - here.f, v = q / here.n;
      Object.keys(lines).forEach(function (k) {
        var on = k === here.id && v > .06 && v < .96, a = on && D.axes[k][q];
        lines[k].style.opacity = on ? 1 : 0;
        if (on) lines[k].setAttribute('d', 'M' + a[0] * W + ' ' + a[1] * W + 'L' + a[2] * W + ' ' + a[3] * W);
      });
      Object.keys(reads).forEach(function (k) {
        var r = reads[k], on = k === here.id;
        r.el.classList.toggle('on', on);
        if (!on) return;
        var n = r.m.v[q], s = (r.m.u === 'mm' && r.m.b < 50 ? Math.abs(n).toFixed(1) : Math.round(n) || 0) + (r.m.u === '°' ? '°' : ' mm');
        if (s !== r.was) { r.el.firstChild.textContent = r.was = s; r.el.children[1].style.setProperty('--at', (n - r.m.a) / (r.m.b - r.m.a)); }
        r.el.style.top = r.slot.getBoundingClientRect().top - hold.getBoundingClientRect().top + 'px';
      });
      tags.forEach(function (t) {
        var i = f - t.c.f, u = i / t.c.n, on = u > .3 && u < .95;
        t.g.style.opacity = on ? 1 : 0;
        if (!on) return;
        var a = t.p[i], x = a[0] * W, y = a[1] * W, tx = (t.side ? .985 : .015) * W, ty = t.ty * W, e = t.g.children;
        var wd = e[3].getComputedTextLength(), end = t.side ? tx - wd - 6 : tx + wd + 6;
        var under = t.side ? x > end : x < end;
        [e[0], e[1]].forEach(function (l) {
          l.setAttribute('x1', x); l.setAttribute('y1', y);
          l.setAttribute('x2', under ? x : end); l.setAttribute('y2', under ? ty + (y > ty ? 7 : -7) : ty);
        });
        e[2].setAttribute('cx', x); e[2].setAttribute('cy', y);
        e[3].setAttribute('x', tx); e[3].setAttribute('y', ty + 5);
        e[3].setAttribute('text-anchor', t.side ? 'end' : 'start');
      });
    };

    var going = false, started = false;
    var tick = function () {
      want = Math.max(0, Math.min(D.n - 1, (scrollY - film.offsetTop) / len() * D.n));
      now += (want - now) * .22;
      if (Math.abs(want - now) < .05) now = want;
      draw();
      if (now !== want || shown < 0) requestAnimationFrame(tick); else going = false;
    };
    var wake = function () {
      var r = film.getBoundingClientRect();
      if (!started && r.top < innerHeight * 2.5) { started = true; pull(); }
      if (!going && r.top < innerHeight && r.bottom > 0) { going = true; requestAnimationFrame(tick); }
    };
    addEventListener('scroll', wake, { passive: true });
    addEventListener('resize', wake);
    wake();
    draw();
  }

  /* shooting distance */
  var dist = document.getElementById('dist');
  if (dist) {
    var T = [[.75, 80, 18, 2625], [.9, 77, 16, 2675], [1, 75, 15, 2650], [1.2, 70, 12, 2650], [1.4, 66, 10, 2650], [1.6, 62, 8, 3100]];
    var arc = document.getElementById('arc'), bot = document.getElementById('bot'), ball = document.getElementById('ball');
    var aim = function () {
      var x = +dist.value, i = 0;
      while (i < T.length - 2 && x > T[i + 1][0]) i++;
      var u = (x - T[i][0]) / (T[i + 1][0] - T[i][0]);
      var v = [1, 2, 3].map(function (k) { return T[i][k] + (T[i + 1][k] - T[i][k]) * u; });
      document.getElementById('o-d').textContent = x.toFixed(2) + ' m';
      document.getElementById('o-a').textContent = Math.round(v[0]) + '°';
      document.getElementById('o-f').textContent = Math.round(v[1]) + '°';
      document.getElementById('o-w').textContent = Math.round(v[2] / 50) * 50;
      dist.setAttribute('aria-valuetext', x.toFixed(2) + ' metres');
      var th = v[0] * Math.PI / 180, up = 1.51 - .42, q = 9.81 * x * x / (2 * Math.pow(Math.cos(th), 2) * (x * Math.tan(th) - up)), s = '';
      for (var k = 0; k <= 40; k++) {
        var d = x * k / 40, h = .42 + d * Math.tan(th) - 9.81 * d * d / (2 * q * Math.pow(Math.cos(th), 2));
        s += (k ? 'L' : 'M') + ((2.05 - x + d) * 200).toFixed(1) + ' ' + ((2.45 - h) * 200).toFixed(1);
        if (k === 24) { ball.setAttribute('cx', (2.05 - x + d) * 200); ball.setAttribute('cy', (2.45 - h) * 200); }
      }
      arc.setAttribute('d', s);
      bot.setAttribute('transform', 'translate(' + (2.05 - x) * 200 + ' 0)');
    };
    dist.addEventListener('input', aim);
    aim();
  }

  /* laser drawings trace themselves once */
  if (!still && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        var p = e.target.querySelector('path');
        p.setAttribute('pathLength', 1);
        p.animate([{ strokeDasharray: '1 1', strokeDashoffset: 1 }, { strokeDasharray: '1 1', strokeDashoffset: 0 }], { duration: 2600, easing: 'ease-in-out' })
          .onfinish = function () { p.removeAttribute('pathLength'); };
      });
    }, { threshold: .35 });
    document.querySelectorAll('.cut svg').forEach(function (s) { io.observe(s); });
  }
})();
