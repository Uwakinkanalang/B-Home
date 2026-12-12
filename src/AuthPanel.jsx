import React,{useEffect,useState} from 'react';
import {authClient} from './auth-client';
import {LogIn,LogOut,UserRound,X,Cloud,Link2} from 'lucide-react';

const API_URL = import.meta.env.VITE_BHOME_API_URL || 'https://br-holy-glade-bivgc85k-bhomeapi.compute.c-5.ap-southeast-1.aws.neon.tech';

function randomToken(bytes=32){
  const values=new Uint8Array(bytes);
  crypto.getRandomValues(values);
  return Array.from(values,x=>x.toString(16).padStart(2,'0')).join('');
}
function base64Url(bytes){
  let binary='';
  bytes.forEach(value=>binary+=String.fromCharCode(value));
  return btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}

export default function AuthPanel({onCloudState}){
  const [session,setSession]=useState(null);
  const [open,setOpen]=useState(false);
  const [mode,setMode]=useState('signin');
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [displayName,setDisplayName]=useState('');
  const [busy,setBusy]=useState(false);
  const [linkBusy,setLinkBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [cloudStatus,setCloudStatus]=useState('Checking cloud profile…');

  async function connectCloud(){
    try{
      const tokenResult=await authClient.token();
      const token=tokenResult.data?.token;
      if(!token) throw new Error('No access token');
      const response=await fetch(API_URL+'/api/state',{headers:{Authorization:'Bearer '+token}});
      if(!response.ok) throw new Error(response.status===401?'Session expired':'Cloud profile unavailable');
      const state=await response.json();
      onCloudState?.(state);
      if(state.player?.discord_user_id&&state.wallet?.bcash_balance!=null){
        setCloudStatus('Barracks linked · ₱'+Number(state.wallet.bcash_balance).toLocaleString()+' bCash · cloud save active');
      }else if(state.player?.discord_user_id){
        setCloudStatus('Discord linked · wallet service unavailable · cloud save active');
      }else{
        setCloudStatus('Account connected · '+state.player.display_name+' · connect Discord for bCash');
      }
      return state;
    }catch{
      onCloudState?.(null);
      setCloudStatus('Signed in · cloud save unavailable');
      return null;
    }
  }

  async function finishDiscordLink(currentSession){
    const params=new URLSearchParams(window.location.search);
    const code=params.get('code');
    if(!code)return;
    const returnedState=params.get('state');
    const expectedState=sessionStorage.getItem('bhome.discord.state');
    const verifier=sessionStorage.getItem('bhome.discord.verifier');
    const issuer=params.get('iss');
    window.history.replaceState({},document.title,window.location.pathname+window.location.hash);
    sessionStorage.removeItem('bhome.discord.state');
    sessionStorage.removeItem('bhome.discord.verifier');
    if(!currentSession?.user)throw new Error('Sign in to B-Home first, then connect Discord.');
    if(!returnedState||!expectedState||returnedState!==expectedState||!verifier||issuer!=='https://discord.com'){
      throw new Error('Discord sign-in verification failed. Please try again.');
    }
    const configToken=(await authClient.token()).data?.token;
    if(!configToken)throw new Error('Your B-Home session expired. Please sign in again.');
    const configResponse=await fetch(API_URL+'/api/account/discord-config',{headers:{Authorization:'Bearer '+configToken}});
    const config=await configResponse.json();
    if(!configResponse.ok)throw new Error(config.error||'Discord linking is not configured.');
    const form=new URLSearchParams({
      client_id:config.clientId,
      grant_type:'authorization_code',
      code,
      redirect_uri:config.redirectUri,
      code_verifier:verifier
    });
    const tokenResponse=await fetch('https://discord.com/api/oauth2/token',{
      method:'POST',
      headers:{'Content-Type':'application/x-www-form-urlencoded'},
      body:form.toString()
    });
    const tokenData=await tokenResponse.json();
    if(!tokenResponse.ok||!tokenData.access_token)throw new Error(tokenData.error_description||tokenData.error||'Discord authorization could not be completed.');
    const sessionToken=(await authClient.token()).data?.token;
    if(!sessionToken)throw new Error('Your B-Home session expired. Please sign in again.');
    const linkResponse=await fetch(API_URL+'/api/account/link-discord',{
      method:'POST',
      headers:{Authorization:'Bearer '+sessionToken,'Content-Type':'application/json'},
      body:JSON.stringify({accessToken:tokenData.access_token})
    });
    const linked=await linkResponse.json();
    if(!linkResponse.ok)throw new Error(linked.error||'Could not link your Barracks account.');
    setCloudStatus('Barracks linked · '+linked.discordName+' · ₱'+Number(linked.wallet).toLocaleString()+' bCash');
    await connectCloud();
  }

  useEffect(()=>{
    authClient.getSession().then(async({data})=>{
      const current=data?.user?data:null;
      setSession(current);
      if(current) await connectCloud();
      else setCloudStatus('Cloud save pending');
      if(new URLSearchParams(window.location.search).has('code')){
        setLinkBusy(true);
        try{await finishDiscordLink(current);}
        catch(error){setCloudStatus(error.message||'Discord linking failed');}
        finally{setLinkBusy(false);}
      }
    }).catch(()=>setCloudStatus('Cloud save setup in progress'));
  },[]);

  async function submit(e){
    e.preventDefault();setBusy(true);setMessage('');
    try{
      const result=mode==='signup'
        ? await authClient.signUp.email({email,password,name:displayName||email.split('@')[0]})
        : await authClient.signIn.email({email,password});
      if(result.error) throw new Error(result.error.message||'Unable to authenticate');
      const current=await authClient.getSession();
      const next=current.data?.user?current.data:null;
      setSession(next);
      if(next) await connectCloud();
      setOpen(false);setPassword('');
    }catch(err){setMessage(err.message||'Something went wrong.');}
    finally{setBusy(false);}
  }

  async function linkDiscord(){
    setLinkBusy(true);setMessage('');
    try{
      if(!session?.user)throw new Error('Sign in to B-Home before connecting Discord.');
      const configToken=(await authClient.token()).data?.token;
      if(!configToken)throw new Error('Your B-Home session expired. Please sign in again.');
      const response=await fetch(API_URL+'/api/account/discord-config',{headers:{Authorization:'Bearer '+configToken}});
      const config=await response.json();
      if(!response.ok)throw new Error(config.error||'Discord linking is not configured yet.');
      const verifier=randomToken(48);
      const state=randomToken(24);
      const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier));
      const challenge=base64Url(new Uint8Array(digest));
      sessionStorage.setItem('bhome.discord.state',state);
      sessionStorage.setItem('bhome.discord.verifier',verifier);
      const params=new URLSearchParams({
        client_id:config.clientId,
        response_type:'code',
        redirect_uri:config.redirectUri,
        scope:'identify',
        state,
        code_challenge:challenge,
        code_challenge_method:'S256'
      });
      window.location.assign('https://discord.com/oauth2/authorize?'+params.toString());
    }catch(error){setCloudStatus(error.message||'Could not start Discord linking');setLinkBusy(false);}
  }

  async function logout(){
    await authClient.signOut();
    setSession(null);
    onCloudState?.(null);
    setCloudStatus('Cloud save setup in progress');
  }

  return <div className="auth-area">
    {session?.user?<button className="auth-trigger signed-in" onClick={logout}><UserRound size={15}/>{session.user.name||'Homeowner'}<LogOut size={14}/></button>:<button className="auth-trigger" onClick={()=>setOpen(true)}><LogIn size={15}/> Sign in</button>}
    {session?.user&&<div className="cloud-status" title="Your home, garden and linked Barracks wallet are saved to your account."><Cloud size={13}/> {cloudStatus}</div>}
    {session?.user&&<button className="auth-trigger" disabled={linkBusy} onClick={linkDiscord}><Link2 size={14}/>{linkBusy?'Connecting…':'Connect Barracks Discord'}</button>}
    {open&&<div className="auth-backdrop" onClick={()=>setOpen(false)}><div className="auth-dialog" onClick={e=>e.stopPropagation()}>
      <button className="auth-close" onClick={()=>setOpen(false)}><X size={17}/></button>
      <div className="auth-emoji">🏡</div><h2>{mode==='signup'?'Create your home account':'Welcome back!'}</h2><p>Save your home and garden across devices.</p>
      <form onSubmit={submit}>
        {mode==='signup'&&<input value={displayName} onChange={e=>setDisplayName(e.target.value)} placeholder="Your display name"/>}
        <input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email address"/>
        <input type="password" minLength="8" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password (8+ characters)"/>
        {message&&<div className="auth-error">{message}</div>}
        <button className="auth-submit" disabled={busy}>{busy?'Please wait…':mode==='signup'?'Create account':'Sign in'}</button>
      </form>
      <div className="auth-switch">{mode==='signup'?'Already have an account?':'New to B-Home?'} <button onClick={()=>{setMode(mode==='signup'?'signin':'signup');setMessage('');}}>{mode==='signup'?'Sign in':'Create account'}</button></div>
      <div className="auth-note">Connect Discord after signing in to use your Barracks bCash. The Discord redirect address must be registered in the app settings.</div>
    </div></div>}
  </div>;
}
