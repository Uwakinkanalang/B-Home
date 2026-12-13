import React,{useEffect,useRef,useState} from 'react';
import {authClient} from './auth-client';
import {LogIn,LogOut,UserRound,X,Cloud,MessageCircle,ChevronDown,Settings,ShieldCheck,ArrowLeft} from 'lucide-react';

const API_URL=import.meta.env.VITE_BHOME_API_URL||'https://br-holy-glade-bivgc85k-bhomeapi.compute.c-5.ap-southeast-1.aws.neon.tech';
const AUTH_URL=import.meta.env.VITE_NEON_AUTH_URL||'https://ep-winter-haze-bi2ag5dp.neonauth.c-5.ap-southeast-1.aws.neon.tech/bhome/auth';
const APP_RETURN=()=>window.location.origin+'/B-Home/';

async function accessToken(){
 try{
  const result=await authClient.token();
  if(result?.data?.token)return result.data.token;
  if(result?.error)console.warn('Neon SDK token response:',result.error);
 }catch(error){console.warn('Neon SDK token request failed; trying the managed token endpoint.',error);}
 const response=await fetch((AUTH_URL.endsWith('/')?AUTH_URL.slice(0,-1):AUTH_URL)+'/token',{method:'GET',credentials:'include',headers:{Accept:'application/json'},cache:'no-store'});
 const payload=await response.json().catch(()=>({}));
 const token=payload?.token||payload?.data?.token;
 if(response.ok&&typeof token==='string'&&token.split('.').length===3)return token;
 const detail=payload?.message||payload?.error||'Neon did not return a JWT (HTTP '+response.status+').';
 throw new Error('Discord is signed in, but B-Home could not get a secure wallet access token. '+detail);
}

export default function AuthPanel({onCloudState}){
 const [session,setSession]=useState(null);
 const [open,setOpen]=useState(false);
 const [menuOpen,setMenuOpen]=useState(false);
 const [settingsOpen,setSettingsOpen]=useState(false);
 const [discordBusy,setDiscordBusy]=useState(false);
 const [message,setMessage]=useState('');
 const [cloudStatus,setCloudStatus]=useState('Checking cloud profile…');
 const menuRef=useRef(null);

 useEffect(()=>{
  let active=true;
  restoreSession().catch(error=>{
   if(!active)return;
   setCloudStatus(error.message||'Cloud save setup in progress');
   if(/access token|session|sign-in/i.test(error.message||''))setMessage(error.message);
  });
  return()=>{active=false;};
 },[]);

 useEffect(()=>{
  if(!menuOpen)return;
  const close=(event)=>{if(menuRef.current&&!menuRef.current.contains(event.target)){setMenuOpen(false);setSettingsOpen(false);}};
  const key=(event)=>{if(event.key==='Escape'){setMenuOpen(false);setSettingsOpen(false);}};
  document.addEventListener('mousedown',close);
  document.addEventListener('keydown',key);
  return()=>{document.removeEventListener('mousedown',close);document.removeEventListener('keydown',key);};
 },[menuOpen]);

 async function loadCloud(token){
  const response=await fetch(API_URL+'/api/state',{headers:{Authorization:'Bearer '+token},cache:'no-store'});
  const state=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(state.error||'Cloud profile unavailable (HTTP '+response.status+').');
  if(state.player?.discord_user_id&&state.wallet?.bcash_balance==null){
   const walletResponse=await fetch(API_URL+'/api/wallet',{headers:{Authorization:'Bearer '+token},cache:'no-store'});
   const walletData=await walletResponse.json().catch(()=>({}));
   if(walletResponse.ok&&walletData.linked&&walletData.wallet!=null)state.wallet={bcash_balance:Number(walletData.wallet),source:'barracks_bot',last_synced_at:new Date().toISOString()};
   else if(walletData.error)state.walletMessage=walletData.error;
  }
  onCloudState?.(state);
  if(state.wallet?.bcash_balance!=null)setCloudStatus('Barracks linked · ₱'+Number(state.wallet.bcash_balance).toLocaleString()+' bCash · cloud save active');
  else if(state.player?.discord_user_id)setCloudStatus(state.walletMessage||'Discord connected · bCash wallet is temporarily unavailable');
  else setCloudStatus('Cloud save active · linking Discord identity…');
  return state;
 }

 async function attachDiscordIdentity(token){
  const response=await fetch(API_URL+'/api/account/discord-session-link',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:'{}',cache:'no-store'});
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.error||'Could not connect this Discord account (HTTP '+response.status+').');
  if(result.wallet!=null)setCloudStatus('Barracks linked · ₱'+Number(result.wallet).toLocaleString()+' bCash');
  else if(result.walletMessage)setCloudStatus('Discord linked · '+result.walletMessage);
  return result;
 }

 async function restoreSession(){
  const result=await authClient.getSession();
  if(result?.error)throw new Error(result.error.message||'Could not restore your sign-in session.');
  const current=result?.data?.user?result.data:null;
  setSession(current);
  if(!current){onCloudState?.(null);setCloudStatus('Sign in with Discord to save your home');return;}
  const token=await accessToken();
  try{await attachDiscordIdentity(token);}
  catch(error){if(!/already linked|already connected/i.test(error.message||''))throw error;}
  await loadCloud(token);
 }

 async function discordLogin(){
  setDiscordBusy(true);setMessage('');
  try{
   const result=await authClient.signIn.social({provider:'discord',callbackURL:APP_RETURN(),errorCallbackURL:APP_RETURN()});
   if(result?.error)throw new Error(result.error.message||'Discord sign-in could not start.');
  }catch(error){setMessage(error.message||'Discord sign-in could not start.');setDiscordBusy(false);}
 }

 async function logout(){
  await authClient.signOut();
  setSession(null);setMenuOpen(false);setSettingsOpen(false);onCloudState?.(null);setCloudStatus('Sign in with Discord to save your home');
 }

 const user=session?.user;
 const displayName=user?.name||'Homeowner';
 const avatar=user?.image||user?.avatar_url||'';
 const initials=displayName.trim().split(/\\s+/).slice(0,2).map(part=>part[0]).join('').toUpperCase()||'H';

 return <div className="auth-area" ref={menuRef}>
  {user?<>
   <button className="account-trigger" type="button" aria-expanded={menuOpen} aria-label="Open account menu" onClick={()=>{setMenuOpen(v=>!v);setSettingsOpen(false);}}>
    {avatar?<img className="account-avatar" src={avatar} alt="" referrerPolicy="no-referrer"/>:<span className="account-avatar account-avatar-fallback">{initials}</span>}
    <span className="account-name">{displayName}</span><ChevronDown size={15} className={menuOpen?'account-chevron rotated':''}/>
   </button>
   {menuOpen&&<div className="account-menu">
    {!settingsOpen?<>
     <div className="account-menu-user">
      {avatar?<img className="account-menu-avatar" src={avatar} alt=""/>:<span className="account-menu-avatar account-avatar-fallback">{initials}</span>}
      <div><b>{displayName}</b><small>Signed in with Discord</small></div>
     </div>
     <div className="account-menu-divider"/>
     <button type="button" className="account-menu-item" onClick={()=>setSettingsOpen(true)}><Settings size={16}/> Account settings <ChevronDown size={14} className="menu-next"/></button>
     <div className="account-sync"><Cloud size={15}/><span><b>Cloud & wallet</b><small>{cloudStatus}</small></span></div>
     <button type="button" className="account-menu-item account-logout" onClick={logout}><LogOut size={16}/> Sign out</button>
    </>:<>
     <div className="account-menu-heading"><button type="button" onClick={()=>setSettingsOpen(false)} aria-label="Back"><ArrowLeft size={16}/></button><b>Account settings</b></div>
     <div className="account-settings-card"><ShieldCheck size={18}/><div><b>Discord account</b><small>{displayName}</small></div></div>
     <div className="account-settings-card"><Cloud size={18}/><div><b>Cloud save & bCash</b><small>{cloudStatus}</small></div></div>
     <p className="account-settings-note">Your home progress is connected to this Discord account.</p>
    </>}
   </div>}
  </>:<button className="auth-trigger" onClick={()=>setOpen(true)}><LogIn size={15}/> Sign in with Discord</button>}

  {open&&<div className="auth-backdrop" onClick={()=>setOpen(false)}><div className="auth-dialog" onClick={e=>e.stopPropagation()}>
   <button className="auth-close" onClick={()=>setOpen(false)}><X size={17}/></button>
   <div className="auth-emoji">🏡</div><h2>Welcome to B-Home!</h2><p>Sign in with Discord to save your home, garden, and character across devices.</p>
   <button className="auth-submit discord-auth-button" type="button" disabled={discordBusy} onClick={discordLogin}><MessageCircle size={17}/>{discordBusy?'Connecting to Discord…':'Continue with Discord'}</button>
   {message&&<div className="auth-error">{message}</div>}
   <div className="auth-note">Use your Discord account to access B-Home. Join the Barracks server to connect your bCash wallet.</div>
  </div></div>}
 </div>;
}
