import React,{useEffect,useState} from 'react';
import {authClient} from './auth-client';
import {LogIn,LogOut,UserRound,X,Cloud,MessageCircle,RefreshCw} from 'lucide-react';

const API_URL=import.meta.env.VITE_BHOME_API_URL||'https://br-holy-glade-bivgc85k-bhomeapi.compute.c-5.ap-southeast-1.aws.neon.tech';
const APP_RETURN=()=>window.location.origin+'/B-Home/';

async function accessToken(){
 const result=await authClient.token();
 if(result?.error)throw new Error(result.error.message||'Neon could not issue an access token.');
 const token=result?.data?.token;
 if(!token)throw new Error('Discord sign-in is active, but Neon did not provide the access token needed to load your B-Home wallet. Please sign out and sign in again.');
 return token;
}

export default function AuthPanel({onCloudState}){
 const [session,setSession]=useState(null);
 const [open,setOpen]=useState(false);
 const [discordBusy,setDiscordBusy]=useState(false);
 const [message,setMessage]=useState('');
 const [cloudStatus,setCloudStatus]=useState('Checking cloud profile…');

 async function loadCloud(token){
  const response=await fetch(API_URL+'/api/state',{headers:{Authorization:'Bearer '+token},cache:'no-store'});
  const state=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(state.error||'Cloud profile unavailable (HTTP '+response.status+').');

  // The state endpoint normally includes bCash. Ask the dedicated wallet endpoint
  // as a fallback so the balance still appears if the profile response is stale.
  if(state.player?.discord_user_id&&state.wallet?.bcash_balance==null){
   const walletResponse=await fetch(API_URL+'/api/wallet',{headers:{Authorization:'Bearer '+token},cache:'no-store'});
   const walletData=await walletResponse.json().catch(()=>({}));
   if(walletResponse.ok&&walletData.linked&&walletData.wallet!=null){
    state.wallet={bcash_balance:Number(walletData.wallet),source:'barracks_bot',last_synced_at:new Date().toISOString()};
   }else if(walletData.error){
    state.walletMessage=walletData.error;
   }
  }
  onCloudState?.(state);
  if(state.wallet?.bcash_balance!=null){
   setCloudStatus('Barracks linked · ₱'+Number(state.wallet.bcash_balance).toLocaleString()+' bCash · cloud save active');
  }else if(state.player?.discord_user_id){
   setCloudStatus(state.walletMessage||'Discord connected · bCash wallet is temporarily unavailable');
  }else{
   setCloudStatus('Cloud save active · linking Discord identity…');
  }
  return state;
 }

 async function attachDiscordIdentity(token){
  const response=await fetch(API_URL+'/api/account/discord-session-link',{
   method:'POST',
   headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
   body:'{}',
   cache:'no-store'
  });
  const result=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(result.error||'Could not connect this Discord account (HTTP '+response.status+').');
  if(result.wallet!=null){
   setCloudStatus('Barracks linked · ₱'+Number(result.wallet).toLocaleString()+' bCash');
  }else if(result.walletMessage){
   setCloudStatus('Discord linked · '+result.walletMessage);
  }
  return result;
 }

 async function restoreSession(){
  const result=await authClient.getSession();
  if(result?.error)throw new Error(result.error.message||'Could not restore your sign-in session.');
  const current=result?.data?.user?result.data:null;
  setSession(current);
  if(!current){
   onCloudState?.(null);
   setCloudStatus('Sign in with Discord to save your home');
   return;
  }
  const token=await accessToken();
  try{
   await attachDiscordIdentity(token);
  }catch(error){
   // A previously linked account may already be connected; still load its saved state.
   if(!/already linked|already connected/i.test(error.message||''))throw error;
  }
  await loadCloud(token);
 }

 useEffect(()=>{
  let active=true;
  restoreSession().catch(error=>{
   if(!active)return;
   setCloudStatus(error.message||'Cloud save setup in progress');
   if(/access token|session|sign-in/i.test(error.message||''))setMessage(error.message);
  });
  return()=>{active=false;};
 },[]);

 async function discordLogin(){
  setDiscordBusy(true);setMessage('');
  try{
   const result=await authClient.signIn.social({provider:'discord',callbackURL:APP_RETURN()});
   if(result?.error)throw new Error(result.error.message||'Discord sign-in could not start.');
  }catch(error){
   setMessage(error.message||'Discord sign-in could not start.');
   setDiscordBusy(false);
  }
 }

 async function linkDiscord(){
  setDiscordBusy(true);setMessage('');
  try{
   const token=await accessToken();
   await attachDiscordIdentity(token);
   await loadCloud(token);
  }catch(error){
   setCloudStatus(error.message||'Discord connection failed');
   setMessage(error.message||'Discord connection failed');
  }finally{setDiscordBusy(false);}
 }

 async function refreshWallet(){
  setDiscordBusy(true);setMessage('');
  try{
   const token=await accessToken();
   await loadCloud(token);
  }catch(error){
   setCloudStatus(error.message||'Could not refresh bCash');
   setMessage(error.message||'Could not refresh bCash');
  }finally{setDiscordBusy(false);}
 }

 async function logout(){
  await authClient.signOut();
  setSession(null);onCloudState?.(null);setCloudStatus('Sign in with Discord to save your home');
 }

 return <div className="auth-area">
  {session?.user?<button className="auth-trigger signed-in" onClick={logout}><UserRound size={15}/>{session.user.name||'Homeowner'}<LogOut size={14}/></button>:<button className="auth-trigger" onClick={()=>setOpen(true)}><LogIn size={15}/> Sign in with Discord</button>}
  {session?.user&&<div className="cloud-status" title="Your home and bCash balance are loaded from your Barracks account."><Cloud size={13}/> {cloudStatus}</div>}
  {session?.user&&<div className="auth-wallet-actions">
   <button className="auth-trigger" disabled={discordBusy} onClick={linkDiscord}><MessageCircle size={14}/>{discordBusy?'Connecting…':'Connect Discord'}</button>
   <button className="auth-trigger" disabled={discordBusy} onClick={refreshWallet} title="Refresh your bCash balance"><RefreshCw size={14}/>Refresh bCash</button>
  </div>}
  {open&&<div className="auth-backdrop" onClick={()=>setOpen(false)}><div className="auth-dialog" onClick={e=>e.stopPropagation()}>
   <button className="auth-close" onClick={()=>setOpen(false)}><X size={17}/></button>
   <div className="auth-emoji">🏡</div><h2>Welcome to B-Home!</h2><p>Sign in with Discord to save your home, garden, and character across devices.</p>
   <button className="auth-submit discord-auth-button" type="button" disabled={discordBusy} onClick={discordLogin}><MessageCircle size={17}/>{discordBusy?'Connecting to Discord…':'Continue with Discord'}</button>
   {message&&<div className="auth-error">{message}</div>}
   <div className="auth-note">Use your Discord account to access B-Home. Join the Barracks server to connect your bCash wallet.</div>
  </div></div>}
 </div>;
}
