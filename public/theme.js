// Applies the saved light/dark theme before the page paints (avoids a white flash).
(function () {
  var t = 'auto';
  try { t = (JSON.parse(localStorage.getItem('jn-prefs') || '{}').theme) || 'auto'; } catch (e) {}
  var dark = t === 'dark' || t === 'oled' || (t === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  if (t === 'oled') document.documentElement.dataset.oled = '';
  var m = document.querySelector('meta[name="theme-color"]');
  if (m) m.content = t === 'oled' ? '#000000' : dark ? '#18191c' : '#f6f5f1';
  // First visit to the app itself: show the welcome page once.
  try {
    var app = location.pathname === '/' || location.pathname === '/index.html';
    if (!app) localStorage.setItem('jn-seen', '1');
    else if (!localStorage.getItem('jn-seen') && !localStorage.getItem('jn-prefs') && !location.hash && !/[?&]s=/.test(location.search)) location.replace('/welcome.html'); // shared links open straight away
  } catch (e) {}
})();
