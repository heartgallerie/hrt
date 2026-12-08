import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";

const API_BASE = "https://hrt.anziolangeveldtiscool.workers.dev";
const SESSION_KEY = "hrt_profile_session";

function AccessShell({eyebrow,title,description,children,className=""}) {
  return <div className={`profile-page auth-page ${className}`}><header className="site-header converter-header profile-header"><div className="converter-nav-left"><Link className="wordmark" to="/" aria-label="hrt home">hrt<svg className="wordmark-heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg></Link><span className="header-note">invitation</span></div></header><main className="auth-shell"><div className="auth-card"><div className="profile-eyebrow invite-brand-eyebrow" aria-label="hrt">hrt<svg className="wordmark-heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg></div><h1>{title}<span>♡</span></h1><p className="auth-description">{description}</p>{children}</div></main></div>;
}

export function InvitationPage() {
  const {token=""}=useParams(),navigate=useNavigate(),[searchParams]=useSearchParams();
  const invitedUsername=(searchParams.get("username")||"someone").trim().replace(/^@/,"").slice(0,24);
  const valid=token==="a8f29c" && /^[a-zA-Z0-9_]{1,24}$/.test(invitedUsername);
  const [password,setPassword]=useState(""),[confirm,setConfirm]=useState(""),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[showPassword,setShowPassword]=useState(false),[showConfirm,setShowConfirm]=useState(false);
  function submit(e){
    e.preventDefault();
    if(password.length<8){setMessage("Your password needs at least 8 characters.");return}
    if(password!==confirm){setMessage("Those passwords don't match. Try again.");return}
    setBusy(true);
    // Design preview only: no account or password is stored.
    navigate("/",{replace:true});
  }
  const eye=(visible)=><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.4-6 9.5-6 9.5 6 9.5 6-3.4 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="2.7"/>{visible&&<path d="m4 4 16 16"/>}</svg>;
  return <AccessShell className="invite-access" eyebrow={valid?"hrt":"invitation unavailable"} title={valid?<><svg className="invite-title-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg><span className="invite-title-text">you've been invited</span></>:"this invite isn't valid"} description={valid?"There's a place waiting for you on hrt. Claim your account by choosing a password.":"This is a test invitation link and it doesn't look valid."}>
    {valid?<form className="invite-claim-form" onSubmit={submit}>
      <div className="invite-recipient"><span>YOUR INVITATION IS FOR</span><strong>@{invitedUsername}</strong><small>invited by me @heartgallerie</small></div>
      <label htmlFor="invite-password">create a password</label>
      <div className="invite-password-wrap"><input id="invite-password" type={showPassword?"text":"password"} autoComplete="new-password" minLength={8} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)} placeholder="at least 8 characters" required/><button className="invite-eye-button" type="button" aria-label={showPassword?"hide password":"show password"} aria-pressed={showPassword} onClick={()=>setShowPassword(v=>!v)}>{eye(showPassword)}</button></div>
      <label htmlFor="invite-confirm">confirm your password</label>
      <div className="invite-password-wrap"><input id="invite-confirm" type={showConfirm?"text":"password"} autoComplete="new-password" minLength={8} maxLength={128} value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="type it again" required/><button className="invite-eye-button" type="button" aria-label={showConfirm?"hide password":"show password"} aria-pressed={showConfirm} onClick={()=>setShowConfirm(v=>!v)}>{eye(showConfirm)}</button></div>
      <button className="profile-primary-button" type="submit" disabled={busy}>accept invitation <span>↗</span></button>
      {message&&<p className="form-message is-error" role="status">{message}</p>}
      <p className="invite-footnote">By accepting this invitation, you'll be able to create your account using this username.</p>
    </form>:<div className="invite-invalid"><p>This test invitation is only available at <strong>/invite/a8f29c</strong>.</p><Link className="profile-primary-button" to="/">back to hrt <span>↗</span></Link></div>}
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
