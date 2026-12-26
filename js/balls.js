/* every ball in one match: 40 pollen, 8 red and 8 blue nectar. Push them around. */
(function () {
  var cv = document.getElementById('balls');
  if (!cv) return;
  var cx = cv.getContext('2d'), W, H, dpr, B = [], me = null, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var art = {}, idle = 0, run = false, seen = true;
  var seed = 6460, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  /* photographs of each ball in 60 positions, 6 degrees apart, with the light staying put */
  var STEP = Math.PI / 30, up = 0;
  ['p', 'r', 'b'].forEach(function (k) {
    var p = new Image();
    p.onload = function () { art[k] = p; if (++up === 3) { idle = 0; go(); draw(); } };
    p.src = 'img/balls/' + k + '.webp';
  });
  var words = cv.parentNode.querySelector('.say'), wall = null;
  function size() {
    dpr = Math.min(2, devicePixelRatio || 1);
    var w = cv.clientWidth, h = cv.clientHeight;
    if (w === W) return;
    W = w; H = h; cv.width = W * dpr; cv.height = H * dpr;
    /* the text is solid: balls stack below it and slide around it */
    var t = cv.getBoundingClientRect(), y = 0, x = 0;
    [].forEach.call(words.children, function (e) { var g = document.createRange(); g.selectNodeContents(e); var q = g.getBoundingClientRect(); y = Math.max(y, q.bottom - t.top); x = Math.max(x, q.right - t.left); });
    wall = { x: x + 18, y: y + 16 };
    var R = Math.sqrt(W * Math.max(120, H - wall.y) * .74 / 56 / Math.PI / 1.18); R = Math.min(R, 62);
    var big = R * 91 / 71;
    B = [];
    for (var i = 0; i < 56; i++) {
      var k = i % 7 === 3 ? 'r' : i % 7 === 6 ? 'b' : 'p', r = k === 'p' ? R : big;
      B.push({ k: k, r: r, x: W < 700 ? r + rnd() * (W - 2 * r) : Math.max(r, wall.x + r + rnd() * (W - wall.x - 2 * r)), y: W < 700 ? wall.y + r + rnd() * (H - wall.y) * .6 : -r - rnd() * H * 1.1, vx: 0, vy: 0, a: rnd() * 6, w: 0 });
    }
    if (still) for (i = 0; i < 700; i++) step();
    idle = 0; go();
  }
  function step() {
    var i, j, b, c, move = 0;
    for (i = 0; i < B.length; i++) {
      b = B[i]; b.vy += .38;
      if (me) { var dx = b.x - me.x, dy = b.y - me.y, d = Math.hypot(dx, dy) || 1, q = b.r + 46; if (d < q) { b.vx += dx / d * (q - d) * .09; b.vy += dy / d * (q - d) * .09; } }
      b.vx *= .994; b.vy *= .997; b.x += b.vx; b.y += b.vy;
    }
    for (var n = 0; n < 5; n++) {
      for (i = 0; i < B.length; i++) for (j = i + 1; j < B.length; j++) {
        b = B[i]; c = B[j];
        var ex = c.x - b.x, ey = c.y - b.y, m = b.r + c.r, s = ex * ex + ey * ey;
        if (s >= m * m || !s) continue;
        s = Math.sqrt(s); ex /= s; ey /= s; var o = (m - s) * .5;
        b.x -= ex * o; b.y -= ey * o; c.x += ex * o; c.y += ey * o;
        var v = (c.vx - b.vx) * ex + (c.vy - b.vy) * ey;
        if (v < 0) { v *= .62; b.vx += ex * v; b.vy += ey * v; c.vx -= ex * v; c.vy -= ey * v; }
      }
      for (i = 0; i < B.length; i++) {
        b = B[i];
        if (b.y - b.r < wall.y && b.x - b.r < wall.x) {
          var px = wall.x + b.r - b.x, py = wall.y + b.r - b.y;
          if (px < py) { b.x += px; if (b.vx < 0) b.vx *= -.3; } else { b.y += py; if (b.vy < 0) b.vy *= -.3; }
        }
        if (b.x < b.r) { b.x = b.r; if (b.vx < 0) b.vx *= -.3; }
        if (b.x > W - b.r) { b.x = W - b.r; if (b.vx > 0) b.vx *= -.3; }
        if (b.y > H - b.r) { b.y = H - b.r; if (b.vy > 0) b.vy *= -.28; b.vx *= .985; }
      }
    }
    for (i = 0; i < B.length; i++) { b = B[i]; b.w += (b.vx / b.r - b.w) * .3; b.a += b.w; move = Math.max(move, Math.abs(b.vx) + Math.abs(b.vy)); }
    idle = move < .55 && !me ? idle + 1 : 0;
  }
  function draw() {
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    if (up < 3) return;
    B.forEach(function (b) {
      var s = b.r * 1.32, g = cx.createRadialGradient(b.x + b.r * .1, b.y + b.r * .16, b.r * .7, b.x + b.r * .1, b.y + b.r * .16, s);
      g.addColorStop(0, 'rgba(66,34,0,.5)'); g.addColorStop(1, 'rgba(66,34,0,0)');
      cx.fillStyle = g; cx.fillRect(b.x - s * 1.2, b.y - s * 1.2, s * 2.5, s * 2.5);
    });
    B.forEach(function (b) {
      var n = Math.round(b.a / STEP), rest = b.a - n * STEP, S = art[b.k].width / 10, r = b.r * 1.015;
      n = ((n % 60) + 60) % 60;
      cx.save(); cx.translate(b.x, b.y); cx.rotate(rest);
      cx.drawImage(art[b.k], n % 10 * S, Math.floor(n / 10) * S, S, S, -r, -r, r * 2, r * 2); cx.restore();
    });
  }
  var then = 0;
  function loop(t) {
    /* same speed on slow and fast screens */
    var n = Math.max(1, Math.min(4, Math.round((t - then) / 16.7)));
    then = t;
    while (n--) step();
    draw();
    if (seen && idle < 90) requestAnimationFrame(loop); else run = false;
  }
  function go() { if (still) { draw(); return; } if (!run && seen) { run = true; requestAnimationFrame(loop); } }
  var pt = function (e) { var r = cv.getBoundingClientRect(); me = { x: e.clientX - r.left, y: e.clientY - r.top }; idle = 0; go(); };
  if (!still) {
    cv.addEventListener('pointermove', pt); cv.addEventListener('pointerdown', pt);
    ['pointerleave', 'pointerup', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function () { me = null; }); });
    new IntersectionObserver(function (e) { seen = e[0].isIntersecting; go(); }).observe(cv);
  }
  addEventListener('resize', size);
  size();
})();
