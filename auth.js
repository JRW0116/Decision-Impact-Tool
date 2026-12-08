import {showApp} from './app.js';
import {getUser,login,logout,handleAuthCallback,acceptInvite,updateUser,requestPasswordRecovery,getSettings,oauthLogin,onAuthChange} from '@netlify/identity';
const $=id=>document.getElementById(id),dialog=$('auth-dialog'),form=$('auth-form');
const tool=!!$('diagnostic-workspace');
let mode='login',inviteToken=null,busy=false,workspace=null,currentUser=null,page=0;
const status=message=>{$('auth-message').textContent=message;};
function show(next){
 mode=next;status('');form.reset();$('auth-submit').hidden=false;$('auth-submit').disabled=false;
 $('auth-email-row').hidden=!['login','forgot'].includes(mode);$('auth-password-row').hidden=mode==='forgot';$('auth-confirm-row').hidden=!['invite','reset'].includes(mode);
 $('auth-password').minLength=['invite','reset'].includes(mode)?8:1;$('auth-password').required=mode!=='forgot';$('auth-email').required=['login','forgot'].includes(mode);$('auth-confirm').required=['invite','reset'].includes(mode);
 $('auth-password').autocomplete=mode==='login'?'current-password':'new-password';
 $('auth-title').textContent={login:'Sign in',forgot:'Reset your password',invite:'Set your password',reset:'Choose a new password'}[mode];
 $('auth-submit').textContent={login:'Sign in',forgot:'Send reset email',invite:'Set password',reset:'Save new password'}[mode];
 $('auth-description').textContent={login:'Sign in to use the diagnostic and access saved assessments.',forgot:'Enter your account email to request a password-reset link.',invite:'Choose a password with at least 8 characters.',reset:'Choose a new password with at least 8 characters.'}[mode];
 $('auth-forgot').hidden=mode!=='login';$('auth-back').hidden=mode!=='forgot';$('auth-providers').hidden=mode!=='login';
 if(!dialog.open)dialog.showModal();
 $(['login','forgot'].includes(mode)?'auth-email':'auth-password').focus();
}
async function sync(user){await showApp(user);}
$('auth-open').onclick=()=>show('login');$('launch-login')?.addEventListener('click',()=>show('login'));
$('auth-close').onclick=()=>dialog.close();$('auth-forgot').onclick=()=>show('forgot');$('auth-back').onclick=()=>show('login');
$('auth-out').onclick=async()=>{try{await logout();location.replace('/');}catch{show('login');status('Sign out could not finish. Please try again.');}};
form.onsubmit=async event=>{
 event.preventDefault();if(busy||!form.reportValidity())return;const password=$('auth-password').value;
 if(['invite','reset'].includes(mode)&&password!==$('auth-confirm').value){status('The passwords do not match.');return;}
 busy=true;$('auth-submit').disabled=true;status('Working…');
 try{if(mode==='forgot'){await requestPasswordRecovery($('auth-email').value.trim());status('If an account exists for this email, a reset link will arrive shortly. Check your inbox and spam folder.');}
 else{let user;if(mode==='invite'){if(!inviteToken)throw Error('Open a fresh invitation email.');user=await acceptInvite(inviteToken,password);inviteToken=null;}else if(mode==='reset')user=await updateUser({password});else user=await login($('auth-email').value.trim(),password);form.reset();dialog.close();await sync(user);}}
 catch(e){status(e.message||'This request could not be completed. Please try again.');}
 finally{busy=false;$('auth-submit').disabled=false;$('auth-password').value='';$('auth-confirm').value='';}
};
{
 try{const cb=await handleAuthCallback();if(cb?.type==='invite'){inviteToken=cb.token;show('invite');}else if(cb?.type==='recovery')show('reset');else await sync(cb?.user||await getUser());}
 catch{history.replaceState(null,'',location.pathname+location.search);show('forgot');status('This link could not be verified. Request a fresh password-reset email or invitation.');}
 try{const settings=await getSettings();for(const [provider,enabled]of Object.entries(settings.providers||{})){if(!enabled||!['google','github','gitlab','bitbucket','facebook'].includes(provider))continue;const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent='Sign in with '+provider;b.onclick=()=>oauthLogin(provider);$('auth-providers').append(b);}}catch{}
}
