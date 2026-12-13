'use strict';
(async () => {
  const $ = id => document.getElementById(id);
  let mode = 'login'; // login | setup | signup
  let st;
  try { st = await fetch('/api/state').then(r => r.json()); } catch { st = null; }
  if (!st || typeof st.setupNeeded !== 'boolean') { // a static copy of the app with no JasNotes server
    $('title').textContent = 'No server here';
    $('sub').textContent = 'This copy of JasNotes has no server to sign in to. Your notes are saved in this browser.';
    $('form').hidden = true; $('toggle').hidden = true;
    return;
  }
  if (st.user) { location.replace('/'); return; }

  function setMode(m) {
    mode = m;
    const creating = m !== 'login';
    $('title').textContent = m === 'setup' ? 'Create your account' : m === 'signup' ? 'Create an account' : 'Sign in';
    $('sub').textContent = m === 'setup'
      ? 'First run: this becomes the owner account. Pick a strong password.'
      : 'Your notes are stored on your own server.';
    $('go').textContent = creating ? 'Create account' : 'Sign in';
    $('p2wrap').hidden = !creating;
    $('p').autocomplete = creating ? 'new-password' : 'current-password';
    $('toggle').hidden = !st.allowSignup || m === 'setup';
    $('toggle').textContent = m === 'signup' ? 'I already have an account' : 'Create an account';
    $('err').textContent = '';
  }
  /* Transitions.dev — Error state shake: the field to fix shakes, each swing smaller than the last; typing clears the red edge */
  function shake(input) {
    input.classList.add('t-input', 'is-error'); input.classList.remove('is-shaking'); void input.offsetWidth; input.classList.add('is-shaking');
    setTimeout(() => input.classList.remove('is-shaking'), 300);
    if (!input._clears) { input._clears = true; input.addEventListener('input', () => input.classList.remove('is-error')); }
    input.focus();
  }
  setMode(st.setupNeeded ? 'setup' : 'login');
  $('toggle').onclick = e => { e.preventDefault(); setMode(mode === 'signup' ? 'login' : 'signup'); };

  $('form').onsubmit = async e => {
    e.preventDefault();
    $('err').textContent = '';
    const username = $('u').value.trim(), password = $('p').value;
    if (mode !== 'login' && password !== $('p2').value) { $('err').textContent = 'Passwords don’t match'; shake($('p2')); return; }
    $('go').disabled = true;
    try {
      const url = mode === 'login' ? '/api/login' : mode === 'setup' ? '/api/setup' : '/api/signup';
      const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Something went wrong');
      location.replace('/');
    } catch (err) {
      $('err').textContent = err.message; shake($('p'));
    } finally { $('go').disabled = false; }
  };
})();
