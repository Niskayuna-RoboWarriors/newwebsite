/* Put the team's address between the quotes and the "Email us" links show up on every page. */
var EMAIL = '';

if (EMAIL) document.querySelectorAll('[data-mail]').forEach(function (a) {
  a.href = 'mailto:' + EMAIL;
  a.hidden = false;
});

/* the menu bar takes on the colour of the section behind it */
(function () {
  var bar = document.querySelector('.top'), list = [].slice.call(document.querySelectorAll('main > *, main section, footer')), now = '';
  function tint() {
    var y = bar.offsetHeight / 2, c = '';
    list.forEach(function (e) {
      var r = e.getBoundingClientRect();
      if (r.top <= y && r.bottom > y) { var b = getComputedStyle(e).backgroundColor.match(/[\d.]+/g); if (b && (b.length < 4 || +b[3] > 0)) c = b.slice(0, 3).join(' '); }
    });
    if (!c) c = scrollY < 60 ? '248 192 26' : '233 234 230';
    if (c === now) return;
    now = c; var p = c.split(' ');
    bar.style.setProperty('--bar', c);
    bar.classList.toggle('on-dark', p[0] * .3 + p[1] * .59 + p[2] * .11 < 110);
  }
  addEventListener('scroll', tint, { passive: true }); addEventListener('resize', tint); tint();
})();

/* old links that still end in .html show the short address */
if (/^http/.test(location.protocol) && /\.html$/.test(location.pathname)) history.replaceState(null, '', location.pathname.replace(/(index)?\.html$/, '') + location.search + location.hash);
