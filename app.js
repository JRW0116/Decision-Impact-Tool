import {logout,getUser,onAuthChange} from "@netlify/identity";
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
  const container = $('records'); $('records-title').textContent=admin?'All decisions':'My saved decisions';container.replaceChildren();
  if (!records.length) { container.textContent = 'No decisions saved yet.'; return; }
  for (const row of records) {
    const button = document.createElement('button'); button.type = 'button'; button.className = 'secondary';
    button.className='saved-record';
    button.textContent = `${new Date(row.created_at).toLocaleString()}${admin ? ` — ${row.owner_email}` : ''}`;
    button.addEventListener('click', () => {if(!confirm('Open this saved entry? Current inputs will be replaced. Save them first to keep them.'))return;
      for (const name of ['discovered','implemented','sources','people','functions','meetings','repealed']) form.elements[name].value = row.inputs[name] || '';
      form.dispatchEvent(new Event('input', {bubbles:true})); window.scrollTo({top:0,behavior:'smooth'});
    });
    container.append(button);
  }
}
export async function showApp(user){$('auth').hidden=!!user;$('app').hidden=!user;$('auth-open').hidden=!!user;$('logout').hidden=!user;$('signed-in').textContent=user?user.email+(user.roles?.includes('admin')?' · Admin':''):'';if(user){try{await loadRecords();}catch{$('records').textContent='Unable to load saved entries. Please try again.';}}}
$('logout').onclick=async()=>{await logout();location.reload();};
$('refresh-records').onclick=async()=>{try{await loadRecords();$('save-status').textContent='Saved entries refreshed.';}catch{$('save-status').textContent='Unable to load saved entries.';}};
onAuthChange((event,user)=>{if(!user){$('app').hidden=true;showApp(null);}});
$('save').addEventListener('click', async () => {
  if (!form.reportValidity() || $('error').textContent) return;
  const data = Object.fromEntries(['discovered','implemented','sources','people','functions','meetings','repealed'].map(key => [key, form.elements[key].value]));
  data.timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  try { await api({method:'POST',body:JSON.stringify(data)}); await loadRecords(); $('save-status').textContent = 'Decision saved.'; }
  catch { $('save-status').textContent = 'Could not save the decision. Please try again.'; }
});
