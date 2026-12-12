import React,{useEffect,useState} from 'react';
import {authClient} from './auth-client';
import {LogIn,LogOut,UserRound,X,Cloud} from 'lucide-react';

const API_URL = import.meta.env.VITE_BHOME_API_URL || 'https://br-holy-glade-bivgc85k-bhomeapi.compute.c-5.ap-southeast-1.aws.neon.tech';

export default function AuthPanel({onCloudState}){
  const [session,setSession]=useState(null);
  const [open,setOpen]=useState(false);
  const [mode,setMode]=useState('signin');
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [displayName,setDisplayName]=useState('');
  const [busy,setBusy]=useState(false);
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
      setCloudStatus('Account connected · '+state.player.display_name+' · home and garden sync active');
    }catch{
      onCloudState?.(null);
      setCloudStatus('Signed in · cloud save unavailable');
    }
  }

  useEffect(()=>{
    authClient.getSession().then(async({data})=>{
      const current=data?.user?data:null;
      setSession(current);
      if(current) await connectCloud();
      else setCloudStatus('Cloud save pending');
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
  async function logout(){
    await authClient.signOut();
    setSession(null);
    onCloudState?.(null);
    setCloudStatus('Cloud save setup in progress');
  }
  return <div className="auth-area">
    {session?.user?<button className="auth-trigger signed-in" onClick={logout}><UserRound size={15}/>{session.user.name||'Homeowner'}<LogOut size={14}/></button>:<button className="auth-trigger" onClick={()=>setOpen(true)}><LogIn size={15}/> Sign in</button>}
    {session?.user&&<span className="cloud-status" title="Your home layout, character appearance, seeds, crops and garden plots sync to your account.">{cloudStatus.includes('connected')?<Cloud size={13}/>:<Cloud size={13}/>} {cloudStatus}</span>}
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
      <div className="auth-note">Discord sign-in will be enabled after the B-Home Discord OAuth application is connected.</div>
    </div></div>}
  </div>;
}
