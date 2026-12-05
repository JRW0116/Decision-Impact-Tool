import {login, logout, getUser, handleAuthCallback, acceptInvite, updateUser} from '@netlify/identity';
const $ = (id) => document.getElementById(id);
const form = $('decision-form');
let inviteToken;
const message = (text) => { $('auth-message').textContent = text; };
async function api(options = {}) {
  const response = await fetch('/.netlify/functions/decisions', {...options, headers:{'Content-Type':'application/json'}, cache:'no-store'});
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return response.json();
}
async function loadRecords() {
  const {records, admin} = await api();
  const container = $('records'); container.replaceChildren();
  if (!records.length) { container.textContent = 'No decisions saved yet.'; return; }
  for (const row of records) {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'secondary';
    button.style.margin = '0 .5rem .5rem 0';
    button.textContent = `${new Date(row.created_at).toLocaleString()}${admin ? ` — ${row.owner_email}` : ''}`;
    button.addEventListener('click', () => {
      for (const name of ['discovered','implemented','sources','people','functions','meetings','repealed']) form.elements[name].value = row.inputs[name] || '';
      form.dispatchEvent(new Event('input', {bubbles:true})); window.scrollTo({top:0,behavior:'smooth'});
    });
    container.append(button);
  }
}
async function showApp() {
  const user = await getUser();
  $('auth').hidden = !!user; $('app').hidden = !user;
  if (!user) return;
  $('signed-in').textContent = `Signed in as ${user.email || 'user'}`;
  try { await loadRecords(); } catch { $('records').textContent = 'Unable to load saved decisions. Please try again.'; }
}
$('login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  try { await login($('auth-email').value, $('auth-password').value); $('auth-password').value = ''; await showApp(); }
  catch { message('Sign in failed. Check your email and password and try again.'); }
});
$('invite-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  try { await acceptInvite(inviteToken, $('invite-password').value); inviteToken = undefined; $('invite-password').value = ''; await showApp(); }
  catch { message('Could not accept this invitation. It may have expired.'); }
});
$('recovery-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    await updateUser({password: $('recovery-password').value});
    $('recovery-password').value = '';
    $('recovery-form').hidden = true;
    await showApp();
  } catch { message('Could not update the password. Request a new reset link and try again.'); }
});
$('logout').addEventListener('click', async () => { await logout(); form.reset(); $('records').replaceChildren(); await showApp(); });
$('save').addEventListener('click', async () => {
  if (!form.reportValidity() || $('error').textContent) return;
  const data = Object.fromEntries(['discovered','implemented','sources','people','functions','meetings','repealed'].map(key => [key, form.elements[key].value]));
  data.timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  try { await api({method:'POST',body:JSON.stringify(data)}); await loadRecords(); $('save-status').textContent = 'Decision saved.'; }
  catch { $('save-status').textContent = 'Could not save the decision. Please try again.'; }
});
try {
  const callback = await handleAuthCallback();
  if (callback?.type === 'invite' && callback.token) {
    inviteToken = callback.token; $('login-form').hidden = true; $('invite-form').hidden = false;
    $('auth-title').textContent = 'Accept invitation'; message('Choose a password to finish setting up your account.');
  } else if (callback?.type === 'recovery') {
    $('login-form').hidden = true; $('recovery-form').hidden = false;
    $('auth-title').textContent = 'Set a new password'; message('Choose a new password to complete your reset.');
  } else await showApp();
} catch { message('The sign-in link could not be processed. Please try again.'); }
