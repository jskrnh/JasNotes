// Applies the saved light/dark theme before the page paints (avoids a white flash).
(function () {
  var t = 'auto';
  try { t = (JSON.parse(localStorage.getItem('jn-prefs') || '{}').theme) || 'auto'; } catch (e) {}
  var dark = t === 'dark' || (t === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  var m = document.querySelector('meta[name="theme-color"]');
  if (m) m.content = dark ? '#18191c' : '#f6f5f1';
})();
