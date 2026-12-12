import React,{useEffect,useState} from 'react';
import {authClient} from './auth-client';
import {LogIn,LogOut,UserRound,X} from 'lucide-react';

export default function AuthPanel(){
  const [session,setSession]=useState(null);
  const [open,setOpen]=useState(false);
  const [mode,setMode]=useState('signin');
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [displayName,setDisplayName]=useState('');
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  useEffect(()=>{authClient.getSession().then(({data})=>setSession(data?.user?data:null)).catch(()=>{});},[]);
  async function submit(e){
    e.preventDefault();setBusy(true);setMessage('');
    try{
      const result=mode==='signup'
        ? await authClient.signUp.email({email,password,name:displayName||email.split('@')[0]})
        : await authClient.signIn.email({email,password});
      if(result.error) throw new Error(result.error.message||'Unable to authenticate');
      const current=await authClient.getSession();setSession(current.data?.user?current.data:null);setOpen(false);setPassword('');
    }catch(err){setMessage(err.message||'Something went wrong.');}
    finally{setBusy(false);}
  }
  async function logout(){await authClient.signOut();setSession(null);}
  return <div className="auth-area">
    {session?.user?<button className="auth-trigger signed-in" onClick={logout}><UserRound size={15}/>{session.user.name||'Homeowner'}<LogOut size={14}/></button>:<button className="auth-trigger" onClick={()=>setOpen(true)}><LogIn size={15}/> Sign in</button>}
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
