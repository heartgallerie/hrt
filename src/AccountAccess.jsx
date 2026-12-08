import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

const API_BASE = "https://hrt.anziolangeveldtiscool.workers.dev";
const SESSION_KEY = "hrt_profile_session";

function AccessShell({eyebrow,title,description,children}) {
  return <div className="profile-page auth-page"><header className="site-header converter-header profile-header"><div className="converter-nav-left"><Link className="wordmark" to="/">hrt<span className="wordmark-heart">♡</span></Link><span className="header-note">account access</span></div></header><main className="auth-shell"><div className="auth-card"><p className="profile-eyebrow">{eyebrow}</p><h1>{title}<span>♡</span></h1><p className="auth-description">{description}</p>{children}</div></main></div>;
}

export function InvitationPage() {
  const {token=""}=useParams(),navigate=useNavigate();
  const [username,setUsername]=useState(""),[password,setPassword]=useState(""),[confirm,setConfirm]=useState("");
  const [message,setMessage]=useState("checking invitation…"),[valid,setValid]=useState(false),[busy,setBusy]=useState(false);
  useEffect(()=>{let active=true;fetch(API_BASE+"/api/invitations/validate?token="+encodeURIComponent(token),{credentials:"include",cache:"no-store"}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||"This invitation isn't available.");if(active){setUsername(d.username);setValid(true);setMessage("")}}).catch(e=>{if(active)setMessage(e.message)});return()=>{active=false}},[token]);
  async function submit(e){e.preventDefault();if(password!==confirm){setMessage("Your passwords don't match.");return}setBusy(true);setMessage("claiming account…");try{const r=await fetch(API_BASE+"/api/invitations/claim",{method:"POST",headers:{"content-type":"application/json"},credentials:"include",body:JSON.stringify({token,password})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Couldn't claim this account.");localStorage.setItem(SESSION_KEY,"true");navigate("/settings/profile/",{replace:true})}catch(e){setMessage(e.message||"Couldn't claim this account.");setBusy(false)}}
  return <AccessShell eyebrow="you've been invited" title="claim your account" description={valid?"Choose a password to claim your hrt profile.":"We'll check whether this invitation is still valid."}>
    {valid?<form onSubmit={submit}><label>username</label><input value={username} readOnly/><label htmlFor="invite-password">create password</label><input id="invite-password" type="password" autoComplete="new-password" minLength={12} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)} required/><label htmlFor="invite-confirm">confirm password</label><input id="invite-confirm" type="password" autoComplete="new-password" minLength={12} maxLength={128} value={confirm} onChange={e=>setConfirm(e.target.value)} required/><button className="profile-primary-button" type="submit" disabled={busy}>claim account <span>↗</span></button><p className="form-message" role="status">{message}</p></form>:<p className="form-message is-error" role="status">{message}</p>}
  </AccessShell>;
}

export function PasswordChangePage() {
  const navigate=useNavigate();
  const [password,setPassword]=useState(""),[confirm,setConfirm]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
  useEffect(()=>{if(localStorage.getItem(SESSION_KEY)!=="true")navigate("/login/?next=/password/change/",{replace:true})},[navigate]);
  async function submit(e){e.preventDefault();if(password!==confirm){setMessage("Your passwords don't match.");return}setBusy(true);setMessage("updating password…");try{const r=await fetch(API_BASE+"/api/auth/password/change",{method:"POST",headers:{"content-type":"application/json"},credentials:"include",body:JSON.stringify({password})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Couldn't update password.");navigate("/settings/profile/",{replace:true})}catch(e){setMessage(e.message||"Couldn't update password.");setBusy(false)}}
  return <AccessShell eyebrow="one more thing" title="change password" description="Your administrator issued a temporary password. Choose a new one before continuing.">
    <form onSubmit={submit}><label htmlFor="new-password">new password</label><input id="new-password" type="password" autoComplete="new-password" minLength={12} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)} required/><label htmlFor="confirm-new-password">confirm new password</label><input id="confirm-new-password" type="password" autoComplete="new-password" minLength={12} maxLength={128} value={confirm} onChange={e=>setConfirm(e.target.value)} required/><button className="profile-primary-button" type="submit" disabled={busy}>save new password <span>↗</span></button><p className="form-message" role="status">{message}</p></form>
  </AccessShell>;
}
