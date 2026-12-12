import React,{useEffect,useState} from 'react';
import {authClient} from './auth-client';
import {LogIn,LogOut,UserRound,X,Cloud,Link2,MessageCircle} from 'lucide-react';

const API_URL=import.meta.env.VITE_BHOME_API_URL||'https://br-holy-glade-bivgc85k-bhomeapi.compute.c-5.ap-southeast-1.aws.neon.tech';
const APP_RETURN=()=>window.location.origin+'/B-Home/';

export default function AuthPanel({onCloudState}){
 const [session,setSession]=useState(null);
 const [open,setOpen]=useState(false);
 const [mode,setMode]=useState('signin');
 const [email,setEmail]=useState('');
 const [password,setPassword]=useState('');
 const [displayName,setDisplayName]=useState('');
 const [busy,setBusy]=useState(false);
 const [discordBusy,setDiscordBusy]=useState(false);
 const [message,setMessage]=useState('');
 const [cloudStatus,setCloudStatus]=useState('Checking cloud profile…');

 async function syncCloud(){
  try{
   const token=(await authClient.token()).data?.token;
   if(!token)throw new Error('No access token');
   const response=await fetch(API_URL+'/api/state',{headers:{Authorization:'Bearer '+token}});
   if(!response.ok)throw new Error('Cloud profile unavailable');
   const state=await response.json();
   onCloudState?.(state);
   if(state.player?.discord_user_id&&state.wallet?.bcash_balance!=null)setCloudStatus('Barracks linked · ₱'+Number(state.wallet.bcash_balance).toLocaleString()+' bCash · cloud save active');
   else if(state.player?.discord_user_id)setCloudStatus('Discord connected · join Barracks to access bCash');
   else setCloudStatus('Cloud save active · connect Discord for Barracks bCash');
   return state;
  }catch{
   onCloudState?.(null);
   setCloudStatus('Signed in · cloud save unavailable');
   return null;
  }
 }

 async function attachDiscordIdentity(){
  const token=(await authClient.token()).data?.token;
  if(!token)throw new Error('Your B-Home session expired. Please sign in again.');
  const response=await fetch(API_URL+'/api/account/discord-session-link',{
   method:'POST',
   headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
   body:'{}'
  });
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.error||'Could not connect this Discord account.');
  await syncCloud();
  if(result.wallet==null&&result.walletMessage)setCloudStatus('Discord connected · '+result.walletMessage);
  else if(result.wallet!=null)setCloudStatus('Barracks linked · ₱'+Number(result.wallet).toLocaleString()+' bCash');
  return result;
 }

 async function restoreSession(){
  const {data}=await authClient.getSession();
  const current=data?.user?data:null;
  setSession(current);
  if(!current){onCloudState?.(null);setCloudStatus('Cloud save pending');return;}
  const state=await syncCloud();
  if(state?.player?.discord_user_id)return;
  try{await attachDiscordIdentity();}catch{/* Email/password sessions simply have no Discord provider yet. */}
 }

 useEffect(()=>{restoreSession().catch(()=>setCloudStatus('Cloud save setup in progress'));},[]);

 async function submit(e){
  e.preventDefault();setBusy(true);setMessage('');
  try{
   const result=mode==='signup'
    ?await authClient.signUp.email({email,password,name:displayName||email.split('@')[0]})
    :await authClient.signIn.email({email,password});
   if(result.error)throw new Error(result.error.message||'Unable to authenticate');
   const current=await authClient.getSession();
   const next=current.data?.user?current.data:null;
   setSession(next);
   if(next)await syncCloud();
   setOpen(false);setPassword('');
  }catch(error){setMessage(error.message||'Something went wrong.');}
  finally{setBusy(false);}
 }

 async function discordLogin(){
  setDiscordBusy(true);setMessage('');
  try{
   const result=await authClient.signIn.social({provider:'discord',callbackURL:APP_RETURN()});
   if(result?.error)throw new Error(result.error.message||'Discord sign-in is not configured yet.');
  }catch(error){
   setMessage(error.message||'Discord sign-in could not start.');
   setDiscordBusy(false);
  }
 }

 async function linkDiscord(){
  setDiscordBusy(true);setMessage('');
  try{
   const result=await authClient.linkSocial({provider:'discord',callbackURL:APP_RETURN()});
   if(result?.error)throw new Error(result.error.message||'Could not link Discord.');
  }catch(error){
   setCloudStatus(error.message||'Discord connection failed');
   setMessage(error.message||'Discord connection failed');
   setDiscordBusy(false);
  }
 }

 async function logout(){
  await authClient.signOut();
  setSession(null);onCloudState?.(null);setCloudStatus('Cloud save setup in progress');
 }

 return <div className="auth-area">
  {session?.user?<button className="auth-trigger signed-in" onClick={logout}><UserRound size={15}/>{session.user.name||'Homeowner'}<LogOut size={14}/></button>:<button className="auth-trigger" onClick={()=>setOpen(true)}><LogIn size={15}/> Sign in</button>}
  {session?.user&&<div className="cloud-status" title="Your home and garden are saved to your B-Home account."><Cloud size={13}/> {cloudStatus}</div>}
  {session?.user&&<button className="auth-trigger" disabled={discordBusy} onClick={linkDiscord}><MessageCircle size={14}/>{discordBusy?'Connecting…':'Connect Discord'}</button>}
  {open&&<div className="auth-backdrop" onClick={()=>setOpen(false)}><div className="auth-dialog" onClick={e=>e.stopPropagation()}>
   <button className="auth-close" onClick={()=>setOpen(false)}><X size={17}/></button>
   <div className="auth-emoji">🏡</div><h2>{mode==='signup'?'Create your home account':'Welcome back!'}</h2><p>Save your home and garden across devices.</p>
   <button className="auth-submit discord-auth-button" type="button" disabled={discordBusy} onClick={discordLogin}><MessageCircle size={17}/>{discordBusy?'Connecting to Discord…':'Continue with Discord'}</button>
   <div className="auth-divider"><span>OR USE EMAIL</span></div>
   <form onSubmit={submit}>
    {mode==='signup'&&<input value={displayName} onChange={e=>setDisplayName(e.target.value)} placeholder="Your display name"/>}
    <input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email address"/>
    <input type="password" minLength="8" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password (8+ characters)"/>
    {message&&<div className="auth-error">{message}</div>}
    <button className="auth-submit" disabled={busy}>{busy?'Please wait…':mode==='signup'?'Create account':'Sign in'}</button>
   </form>
   <div className="auth-switch">{mode==='signup'?'Already have an account?':'New to B-Home?'} <button onClick={()=>{setMode(mode==='signup'?'signin':'signup');setMessage('');}}>{mode==='signup'?'Sign in':'Create account'}</button></div>
   <div className="auth-note">Discord sign-in securely links your B-Home profile to your Discord identity. Join the Barracks server to use its bCash wallet.</div>
  </div></div>}
 </div>;
}
