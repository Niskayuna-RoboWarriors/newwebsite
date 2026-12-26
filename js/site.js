/* Put the team's address between the quotes and the "Email us" links show up on every page. */
var EMAIL = '';

if (EMAIL) document.querySelectorAll('[data-mail]').forEach(function (a) {
  a.href = 'mailto:' + EMAIL;
  a.hidden = false;
});
