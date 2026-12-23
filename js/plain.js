// Runs without the 3D part, so there is always a way in.
(function () {
  var $ = function (s) { return document.querySelector(s); }, body = document.body, home = 'https://manikatlantis.github.io/';

  // Someone else's page is showing this site inside a frame: point to the real address instead.
  if (location.hostname === 'manikatlantis.github.io' && window.top !== window.self) {
    body.textContent = ''; var a = document.createElement('a'); a.href = home; a.target = '_blank'; a.rel = 'noopener'; a.className = 'noscript'; a.textContent = 'Open Manik Sharma’s website at manikatlantis.github.io'; body.appendChild(a); return;
  }

  // The email address is only put together in the browser.
  Array.prototype.forEach.call(document.querySelectorAll('[data-mail]'), function (el) { var m = ['maniksharma434343', 'gmail.com'].join('@'), l = document.createElement('a'); l.href = 'mailto:' + m; l.textContent = m; el.replaceWith(l); });

  // Did the 3D part start? It drops the "booting" class once it is ready.
  var go = $('#go'), plain = $('#plain'); if (!go) return;
  var booting = function () { return body.classList.contains('booting'); }, started = function () { return !!go.style.getPropertyValue('--load'); }, told = false;
  if (plain) plain.addEventListener('click', function () { if (!plain.onclick) location.href = plain.getAttribute('data-href'); });
  function stuck() {
    if (told || !booting()) return; told = true; var text = $('.lede'), label = go.querySelector('span'); if (text) text.textContent = 'The 3D world did not load. That is usually the connection, or an older browser. Reload to try again, or read everything in my résumé.';
    label.textContent = 'Reload the page'; go.disabled = false; go.addEventListener('click', function () { if (booting()) location.reload(); });
  }
  addEventListener('error', function () { setTimeout(function () { if (!started()) stuck(); }, 3000); }, true);
  setTimeout(function () { if (booting() && !started()) stuck(); }, 30000);
})();
