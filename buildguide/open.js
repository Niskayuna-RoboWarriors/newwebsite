/* Everything in this folder is locked with AES-256. The password opens the key, and the key opens the guide. */
(function () {
  var form = document.querySelector('.gate form'), word = document.getElementById('word'), button = form.querySelector('button'), note = form.querySelector('output');
  var KEEP = 'guide6460', turn = /[?&]turn\b/.test(location.search), C = window.crypto && crypto.subtle;
  function bytes(s) { return Uint8Array.from(atob(s), function (c) { return c.charCodeAt(0); }); }
  function text(b) { return btoa(String.fromCharCode.apply(null, new Uint8Array(b))); }
  function load(name) { return fetch(name).then(function (r) { if (!r.ok) throw new Error('load'); return r.arrayBuffer(); }); }
  function unlock(key, b) { return C.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12)); }
  function busy(on, t) { button.disabled = on; note.textContent = t || ''; }

  function show(raw) {
    return C.importKey('raw', raw, 'AES-GCM', false, ['decrypt']).then(function (key) {
      return load(turn ? 'turn.bin' : 'guide.bin').then(function (b) { return unlock(key, b); }).then(function (b) {
        try { sessionStorage[KEEP] = text(raw); } catch (e) {}
        /* the pictures are opened one at a time, as the reader gets to them */
        window.PIC = function (name) {
          return load(name.replace('files/', '').replace('.webp', '.bin')).then(function (p) { return unlock(key, p); }).then(function (p) { return URL.createObjectURL(new Blob([p], { type: 'image/webp' })); });
        };
        var page = new TextDecoder().decode(b); document.open(); document.write(page); document.close();
      });
    });
  }
  function open(password) {
    return fetch('key.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('load'); return r.json(); }).then(function (k) {
      return C.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey'])
        .then(function (p) { return C.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(k.salt), iterations: k.rounds }, p, { name: 'AES-GCM', length: 256 }, false, ['decrypt']); })
        .then(function (p) { return unlock(p, bytes(k.key).buffer).catch(function () { throw new Error('wrong'); }); });
    });
  }
  function failed(e) {
    busy(false, e.message === 'wrong' ? 'That password did not work. Try again.' : 'The guide did not load. Check your connection and try again.');
    word.focus(); if (e.message === 'wrong') word.select();
  }
  if (!C) { busy(true, 'Open this page over https to use it.'); return; }
  form.onsubmit = function (e) { e.preventDefault(); busy(true, 'Opening the guide…'); open(word.value.trim()).then(show).catch(failed); };
  var kept; try { kept = sessionStorage[KEEP]; } catch (e) {}
  if (kept) { busy(true, 'Opening the guide…'); show(bytes(kept)).catch(function () { try { delete sessionStorage[KEEP]; } catch (e) {} busy(false); }); }
})();
