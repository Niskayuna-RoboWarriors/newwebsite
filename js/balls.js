/* every ball in one match: 40 pollen, 8 red and 8 blue nectar. Push them around. */
(function () {
  var cv = document.getElementById('balls');
  if (!cv) return;
  var cx = cv.getContext('2d'), W, H, dpr, B = [], me = null, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var art = {}, idle = 0, run = false, seen = true;
  var seed = 6460, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  function paint(col, dark, r) {
    var c = document.createElement('canvas'), n = c.width = c.height = Math.ceil(r * 2 * dpr) + 2, g = c.getContext('2d');
    g.translate(n / 2, n / 2); g.scale(r * dpr, r * dpr);
    g.fillStyle = col; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.clip();
    for (var i = 0; i < 26; i++) {
      var z = 1 - 2 * (i + .5) / 26, a = i * 3.8832, q = Math.sqrt(1 - z * z), x = q * Math.cos(a), y = q * Math.sin(a);
      if (z < .05) continue;
      g.save(); g.translate(x, y); g.rotate(Math.atan2(y, x)); g.scale(Math.max(.15, z), 1);
      g.fillStyle = dark; g.beginPath(); g.arc(0, 0, .135, 0, 7); g.fill(); g.restore();
    }
    return c;
  }
  function shade(r) {
    var c = document.createElement('canvas'), n = c.width = c.height = Math.ceil(r * 2 * dpr) + 2, g = c.getContext('2d');
    g.translate(n / 2, n / 2); g.scale(r * dpr, r * dpr);
    var s = g.createRadialGradient(-.35, -.45, .1, 0, 0, 1);
    s.addColorStop(0, 'rgba(255,255,255,.42)'); s.addColorStop(.35, 'rgba(255,255,255,0)'); s.addColorStop(.75, 'rgba(40,15,0,.1)'); s.addColorStop(1, 'rgba(40,15,0,.42)');
    g.fillStyle = s; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill();
    return c;
  }
  function size() {
    dpr = Math.min(2, devicePixelRatio || 1);
    var w = cv.clientWidth, h = cv.clientHeight;
    if (w === W) return;
    W = w; H = h; cv.width = W * dpr; cv.height = H * dpr;
    var R = Math.sqrt(W * H * .30 / 56 / Math.PI) * .97; R = Math.min(R, 52);
    var big = R * 91 / 71;
    art = { p: paint('#ffd21f', '#a56f00', R), r: paint('#cf2a26', '#5b0c0b', big), b: paint('#2c62bd', '#0f2657', big), ps: shade(R), bs: shade(big) };
    B = [];
    for (var i = 0; i < 56; i++) {
      var k = i % 7 === 3 ? 'r' : i % 7 === 6 ? 'b' : 'p', r = k === 'p' ? R : big;
      B.push({ k: k, r: r, x: r + rnd() * (W - 2 * r), y: -r - rnd() * H * .7, vx: 0, vy: 0, a: rnd() * 6, w: 0 });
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
    B.forEach(function (b) {
      if (b.y < -b.r) return;
      cx.save(); cx.translate(b.x, b.y); cx.rotate(b.a); cx.drawImage(art[b.k], -b.r, -b.r, b.r * 2, b.r * 2); cx.restore();
      cx.drawImage(b.k === 'p' ? art.ps : art.bs, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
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
