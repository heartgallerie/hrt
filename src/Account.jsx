import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams, useParams, useLocation } from "react-router-dom";
import { ColorArea, ColorPicker, ColorSlider, ColorSwatch, Label } from "@heroui/react";
import { AVATAR_FRAME_BASE, AVATAR_FRAMES } from "./avatarFrames";
import { PopoInput, PopoText } from "./PopoEmojis.jsx";

const API_BASE = "https://hrt.anziolangeveldtiscool.workers.dev";
const PROFILE_KEY = "hrt_profile_heartgallerie";
const SESSION_KEY = "hrt_profile_session";
const DB_NAME = "hrt-profile-local";
const STORE = "images";
const FIELDS = ["display_name","bio","note","note_color","note_style","note_media","avatar","banner","avatar_frame","pronouns","location","occupation","layout","meta_style","socials"];
const defaults = {display_name:"heartgallerie",bio:"a little corner of the internet ♡",note:"",note_color:"#000000",note_style:"classic",note_media:"",banner_fade:false,avatar:"",banner:"",avatar_frame:"",pronouns:"",location:"",occupation:"",layout:"classic",meta_style:"classic",avatar_shape:"circle",show_owner_badge:true,show_verified_badge:true,show_hellokitty_badge:true,socials:"",updated_at:""};
export const isLoggedIn = () => localStorage.getItem(SESSION_KEY) === "true";
function loadProfile(){try{const saved=JSON.parse(localStorage.getItem(PROFILE_KEY)||"{}");if(saved.note_color==="#ffffff")saved.note_color="#000000";return {...defaults,...saved}}catch{return {...defaults}}}
function saveProfile(p){localStorage.setItem(PROFILE_KEY,JSON.stringify(p))}
function openImageDb(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE)};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
async function imageRequest(mode,key,value){const db=await openImageDb();return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,mode),store=tx.objectStore(STORE),req=mode==="readonly"?store.get(key):value===null?store.delete(key):store.put(value,key);req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);tx.oncomplete=()=>db.close();tx.onerror=()=>reject(tx.error)})}
function useImage(key){const [url,setUrl]=useState("");useEffect(()=>{let active=true,created="";if(typeof key==="string"&&/^https?:\/\//i.test(key)){setUrl(key);return()=>{active=false;setUrl("")}}if(key)imageRequest("readonly",key).then(blob=>{if(blob){created=URL.createObjectURL(blob);if(active)setUrl(created)}}).catch(()=>{});return()=>{active=false;if(created)URL.revokeObjectURL(created);setUrl("")}},[key]);return url}
function parseLines(value){return String(value||"").split("\n").map(x=>x.trim()).filter(Boolean).map(line=>{const i=line.indexOf("|");return i<0?null:[line.slice(0,i).trim(),line.slice(i+1).trim()]}).filter(x=>x&&x[0]&&x[1])}
function safeUrl(value){try{const raw=String(value||"").trim();if(!raw)return "";const u=new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)?raw:"https://"+raw);return ["http:","https:"].includes(u.protocol)?u.href:""}catch{return ""}}
const SOCIAL_NETWORKS=[
 ["instagram","Instagram","#E1306C"],["spotify","Spotify","#1DB954"],["soundcloud","SoundCloud","#FF5500"],["apple","Apple Music","#FC3C44"],["youtube","YouTube","#FF0033"],["tiktok","TikTok","#111111"],["x","X","#111111"],["discord","Discord","#5865F2"],["roblox","Roblox","#335FFF"],["playstation","PlayStation","#003791"],["steam","Steam","#171A21"],["xbox","Xbox","#107C10"],["epicgames","Epic Games / Fortnite","#2F2D2E"],["twitch","Twitch","#9146FF"],["kick","Kick","#53FC18"],["nintendo","Nintendo","#E60012"],["riotgames","Riot Games","#D13639"],["bandlab","BandLab","#E2231A"],["website","Website","#64748b"]
];
function socialUrlFromHandle(network,handle){
 const value=String(handle||"").trim().replace(/^@/,"");
 if(!value)return "";
 const path=encodeURIComponent(value);
 const bases={instagram:"https://www.instagram.com/",spotify:"https://open.spotify.com/user/",soundcloud:"https://soundcloud.com/",youtube:"https://www.youtube.com/@",tiktok:"https://www.tiktok.com/@",x:"https://x.com/",bandlab:"https://www.bandlab.com/",steam:"https://steamcommunity.com/id/",xbox:"https://www.xbox.com/play/user/",playstation:"https://psnprofiles.com/",epicgames:"https://fortnitetracker.com/profile/all/",twitch:"https://www.twitch.tv/",kick:"https://kick.com/"}; 
 if(network==="roblox")return "https://www.roblox.com/search/users?keyword="+path;
 return bases[network]?bases[network]+path:"";
}
function SocialPlatformSelect({value,onChange}){
 const [open,setOpen]=useState(false);
 const selected=SOCIAL_NETWORKS.find(([key])=>key===value)||SOCIAL_NETWORKS[SOCIAL_NETWORKS.length-1];
 return <div className="profile-social-platform-select">
  <button type="button" className={"profile-social-platform-trigger platform-"+selected[0]} aria-expanded={open} onClick={()=>setOpen(v=>!v)}>
   <span className={"profile-social-platform-icon "+selected[0]}><SocialPlatformIcon network={selected[0]}/></span><span>{selected[1]}</span><span className="profile-social-platform-chevron" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
  </button>
  {open&&<><button type="button" className="profile-social-platform-dismiss" aria-label="Close platform menu" onClick={()=>setOpen(false)}/><div className="profile-social-platform-menu" role="listbox" aria-label="Choose social platform">
   {SOCIAL_NETWORKS.map(([key,label])=><button type="button" role="option" aria-selected={key===value} className={"platform-"+key+(key===value?" selected":"")} key={key} onClick={()=>{onChange(key);setOpen(false)}}>
    <span className={"profile-social-platform-icon "+key}><SocialPlatformIcon network={key}/></span><span>{label}</span>{key===value&&<span className="profile-social-platform-check" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5 12 4 4L19 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/></svg></span>}
   </button>)}
  </div></>}
 </div>;
}
function inferSocialNetwork(value){try{const host=new URL(value).hostname.replace(/^www\\./,"");if(host.includes("instagram."))return "instagram";if(host.includes("spotify."))return "spotify";if(host.includes("soundcloud."))return "soundcloud";if(host.includes("music.apple."))return "apple";if(host.includes("youtube.")||host==="youtu.be")return "youtube";if(host.includes("tiktok."))return "tiktok";if(host==="x.com"||host.includes("twitter."))return "x";if(host.includes("discord."))return "discord";if(host.includes("roblox.com"))return "roblox";if(host.includes("playstation.com")||host.includes("psnprofiles.com"))return "playstation";if(host.includes("steamcommunity.com")||host==="steampowered.com")return "steam";if(host.includes("xbox.com"))return "xbox";if(host.includes("epicgames.com")||host.includes("fortnitetracker.com"))return "epicgames";if(host.includes("twitch.tv"))return "twitch";if(host.includes("kick.com"))return "kick";if(host.includes("nintendo.com"))return "nintendo";if(host.includes("riotgames.com")||host.includes("leagueoflegends.com")||host.includes("valorant.com"))return "riotgames";if(host.includes("bandlab.com"))return "bandlab"}catch{}return "website"}
function parseSocialEntries(value){return String(value||"").split("\n").map(line=>line.trim()).filter(Boolean).map(line=>{const parts=line.split("|").map(part=>part.trim());if(parts.length>=4)return {network:SOCIAL_NETWORKS.some(([key])=>key===parts[0])?parts[0]:"website",title:parts[1],handle:parts[2],url:parts.slice(3).join("|")};if(parts.length>=2)return {network:inferSocialNetwork(parts.slice(1).join("|")),title:parts[0],handle:"",url:parts.slice(1).join("|")};return null}).filter(item=>item&&item.title)}
function serializeSocialEntries(entries){return entries.filter(item=>item.title.trim()).map(item=>[item.network,item.title.trim(),item.handle.trim(),item.url.trim()].join(" | ")).join("\n")}
function socialLogoName(network){return network==="apple"?"applemusic":network}
function SocialPlatformIcon({network}){return network==="website"?<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 13.5 8.5 15a4 4 0 0 1-5.7-5.7l3-3a4 4 0 0 1 5.7 0"/><path d="m14 10.5 1.5-1.5a4 4 0 0 1 5.7 5.7l-3 3a4 4 0 0 1-5.7 0"/><path d="m8.5 15 7-7"/></svg>:<img src={"https://cdn.simpleicons.org/"+socialLogoName(network)+"/FFFFFF"} alt="" onError={event=>{event.currentTarget.style.display="none"}}/>}

function ProfileBioMention({username,label}){
 const [preview,setPreview]=useState(null),[open,setOpen]=useState(false);
 const requestStarted=useRef(false),active=useRef(false),previewRef=useRef(null),touchRef=useRef(false),wrapRef=useRef(null);
 const avatar=useImage(preview?.avatar||"");
 useEffect(()=>{
  if(!open||typeof window==="undefined"||!window.matchMedia("(hover: none), (pointer: coarse)").matches)return;
  function closeOnOutsideTap(event){
   if(event.target instanceof Element&&event.target.closest(".profile-mention-preview"))return;
   active.current=false;touchRef.current=false;setOpen(false);
  }
  document.addEventListener("pointerdown",closeOnOutsideTap);
  return ()=>document.removeEventListener("pointerdown",closeOnOutsideTap);
 },[open]);
 useEffect(()=>{
  let cancelled=false;
  (async()=>{
   try{
    const response=await fetch(API_BASE+"/api/profile?username="+encodeURIComponent(username),{credentials:"include"});
    if(!response.ok)throw new Error("Profile not found");
    const data=await response.json(),account=data?.profile?.profile;
    if(!account)throw new Error("Profile not found");
    if(!cancelled){previewRef.current=account;setPreview(account)}
   }catch{if(!cancelled)previewRef.current=false}
  })();
  return ()=>{cancelled=true};
 },[username]);
 async function showPreview(){
  active.current=true;
  if(previewRef.current){setOpen(true);return}
  if(requestStarted.current)return;
  requestStarted.current=true;
  try{
   const response=await fetch(API_BASE+"/api/profile?username="+encodeURIComponent(username),{credentials:"include"});
   if(!response.ok)throw new Error("Profile not found");
   const data=await response.json(),account=data?.profile?.profile;
   if(!account)throw new Error("Profile not found");
   previewRef.current=account;setPreview(account);if(active.current)setOpen(true);
  }catch{previewRef.current=false;setOpen(false)}
 }
 function handleMentionClick(event){
  const isTouch=typeof window!=="undefined"&&window.matchMedia("(hover: none), (pointer: coarse)").matches;
  if(isTouch){
   event.preventDefault();
   touchRef.current=true;
   showPreview();
  }
 }
 function hidePreview(){if(touchRef.current)return;active.current=false;setOpen(false)}
 const mention=preview?<Link className="profile-bio-mention" to={"/@"+username} onClick={handleMentionClick}>@{label}</Link>:<span className="profile-bio-mention-pending">@{label}</span>;
 return <span ref={wrapRef} className="profile-mention-wrap" onPointerEnter={event=>{if(event.pointerType!=="touch")showPreview()}} onPointerLeave={hidePreview} onFocus={showPreview} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))hidePreview()}}>
  {mention}
  {open&&preview&&<Link className="profile-mention-preview" to={"/@"+username} aria-label={"View @"+username+" profile"}>
   <span className="profile-mention-preview-identity">
    <span className="profile-mention-preview-avatar">{avatar?<img src={avatar} alt=""/>:<span>{(preview.display_name||username).slice(0,1).toUpperCase()}</span>}</span>
    <span className="profile-mention-preview-copy"><span className="profile-mention-preview-name"><strong>{preview.display_name||username}</strong>
    <span className="profile-mention-preview-badges" aria-label="Profile badges">
     {preview.show_owner_badge!==false&&<span className="profile-mention-preview-badge profile-mention-owner" title="Owner"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7.5 7.4 11l4.6-7 4.6 7L21 7.5l-2 11H5l-2-11Z" fill="#f6bd3c" stroke="#ffd978" strokeWidth="1.1" strokeLinejoin="round"/><path d="M5.2 21h13.6" stroke="#e7a52c" strokeWidth="1.8" strokeLinecap="round"/><circle cx="3" cy="7" r="1.7" fill="#ffe7a0"/><circle cx="12" cy="4" r="1.7" fill="#ffe7a0"/><circle cx="21" cy="7" r="1.7" fill="#ffe7a0"/></svg></span>}
     {preview.show_verified_badge!==false&&<span className="profile-mention-preview-badge profile-mention-verified" title="Verified profile"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8.5-5.2-8.5-11.3A4.7 4.7 0 0 1 12 6.8a4.7 4.7 0 0 1 8.5 2.9C20.5 15.8 12 21 12 21Z" fill="#ef334f"/><path d="m8.4 12.2 2.2 2.2 5-5" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/></svg></span>}
     {preview.show_hellokitty_badge!==false&&<img className="profile-mention-preview-badge profile-mention-hellokitty" src="https://raw.githubusercontent.com/heartgallerie/memento/web-prototype/custom-emojis/hello-kitty-fbnujaer33.png" alt="Hello Kitty" title="Hello Kitty"/>}
    </span></span><small>@{username}</small></span>
   </span>
  </Link>}
 </span>;
}
function renderBioMentions(value){
 const text=String(value||"");
 const pattern=/(^|[\s([{])@([a-z0-9_]{1,24})(?![a-z0-9_])/gi;
 const parts=[];
 let last=0,match;
 while((match=pattern.exec(text))){
  const start=match.index,prefix=match[1]||"",mentionStart=start+prefix.length;
  if(start>last)parts.push(<PopoText value={text.slice(last,start)} key={"text-"+last}/>);
  if(prefix)parts.push(prefix);
  const mentioned=match[2].toLowerCase();
  parts.push(<ProfileBioMention username={mentioned} label={match[2]} key={mentionStart}/>);
  last=pattern.lastIndex;
 }
 if(!parts.length)return <PopoText value={text}/>;
 if(last<text.length)parts.push(<PopoText value={text.slice(last)} key={"text-"+last}/>);
 return parts;
}
function MenuIcon({name}) {
 const paths={
  profile:<><circle cx="12" cy="8" r="3.5"/><path d="M4.5 20c.5-4 3.2-6 7.5-6s7 2 7.5 6"/></>,
  copy:<><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></>,
  edit:<><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></>,
  settings:<><path d="M12 3.2 14 3.7l.7 2.1 1.8 1.1 2.2-.4 1.3 2.2-1.4 1.8v2l1.4 1.8-1.3 2.2-2.2-.4-1.8 1.1-.7 2.1-2 .5-2-.5-.7-2.1-1.8-1.1-2.2.4-1.3-2.2 1.4-1.8v-2L4 8.7l1.3-2.2 2.2.4 1.8-1.1.7-2.1Z"/><circle cx="12" cy="12" r="3"/></>,
  admin:<><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></>,
  logout:<><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></>,
  login:<><path d="M14 17l5-5-5-5"/><path d="M19 12H7"/><path d="M12 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6"/></>
 };
 return <svg className="profile-menu-icon" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]||paths.profile}</svg>
}
function ThemeToggle(){
 const [theme,setTheme]=useState(()=>localStorage.getItem("hrt-theme")||"red");
 useEffect(()=>{document.documentElement.dataset.theme=theme;localStorage.setItem("hrt-theme",theme);const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=theme==="red"?"#fff7f8":"#100d0e"},[theme]);
 function changeTheme(nextTheme,event){
  if(nextTheme===theme)return;
  const root=document.documentElement;
  const rect=event.currentTarget.getBoundingClientRect();
  const x=rect.left+rect.width/2,y=rect.top+rect.height/2;
  const radius=Math.ceil(Math.max(Math.hypot(x,y),Math.hypot(window.innerWidth-x,y),Math.hypot(x,window.innerHeight-y),Math.hypot(window.innerWidth-x,window.innerHeight-y)));
  root.style.setProperty("--theme-wipe-x",x+"px");
  root.style.setProperty("--theme-wipe-y",y+"px");
  root.style.setProperty("--theme-wipe-radius",radius+"px");
  const reduceMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mobileOrTouch=window.matchMedia("(max-width: 700px), (pointer: coarse)").matches;
  // View-transition clip-path snapshots are costly on mobile GPUs; switch instantly there.
  if(!document.startViewTransition||reduceMotion||mobileOrTouch){setTheme(nextTheme);return}
  document.startViewTransition(()=>setTheme(nextTheme));
 }
 return <div className="header-theme-control sidebar-theme-control" role="group" aria-label="Colour theme">
  <button type="button" className={theme==="dark"?"is-active":""} aria-label="Dark theme" title="Dark theme" aria-pressed={theme==="dark"} onClick={event=>changeTheme("dark",event)}><svg viewBox="0 0 24 24"><path d="M19.2 15.1A8.2 8.2 0 0 1 8.9 4.8 8.4 8.4 0 1 0 19.2 15.1Z"/></svg></button>
  <button type="button" className={theme==="red"?"is-active":""} aria-label="Heart theme" title="Heart theme" aria-pressed={theme==="red"} onClick={event=>changeTheme("red",event)}><svg viewBox="0 0 24 24"><path d="M20.3 5.9a5 5 0 0 0-7.1 0L12 7.1l-1.2-1.2a5 5 0 0 0-7.1 7.1l1.2 1.2L12 21l7.1-6.8 1.2-1.2a5 5 0 0 0 0-7.1Z"/></svg></button>
 </div>
}
function ProfileDropdown(){
 const [open,setOpen]=useState(false),[accountUsername,setAccountUsername]=useState(""),[menuAvatarKey,setMenuAvatarKey]=useState(""),[menuFrameKey,setMenuFrameKey]=useState(""),[isAdmin,setIsAdmin]=useState(false),[settingsOpen,setSettingsOpen]=useState(false),[settingsSection,setSettingsSection]=useState("account");
 const { username: routeUsername } = useParams();
 const loggedIn=isLoggedIn(),avatar=useImage(menuAvatarKey),menuFrame=useImage(menuFrameKey),navigate=useNavigate();
 const [savedAccounts,setSavedAccounts]=useState(()=>{try{const v=JSON.parse(localStorage.getItem("hrt_saved_accounts_v1")||"[]");return Array.isArray(v)?v:[]}catch{return []}}),[switchingAccount,setSwitchingAccount]=useState(false),[switchMessage,setSwitchMessage]=useState("");
 useEffect(()=>{if(open){try{const v=JSON.parse(localStorage.getItem("hrt_saved_accounts_v1")||"[]");if(Array.isArray(v))setSavedAccounts(v)}catch{}}},[open]);
 const currentUsername=(loggedIn&&accountUsername)||routeUsername||window.location.pathname.match(/^\/@([^/]+)/)?.[1]||"heartgallerie";
 
 useEffect(()=>{let active=true;if(!loggedIn){setAccountUsername("");setMenuAvatarKey("");setMenuFrameKey("");setIsAdmin(false);return}fetch(API_BASE+"/api/auth/me",{credentials:"include",cache:"no-store"}).then(async response=>{const data=await response.json();if(!response.ok||!data.account)throw new Error("Not signed in");if(!active)return;setAccountUsername(data.account.username);setIsAdmin(data.account.role==="owner");return fetch(API_BASE+"/api/profile?username="+encodeURIComponent(data.account.username),{credentials:"include",cache:"no-store"})}).then(async response=>{if(!response?.ok)return null;return response.json()}).then(data=>{if(active){setMenuAvatarKey(data?.profile?.profile?.avatar||"");setMenuFrameKey(data?.profile?.profile?.avatar_frame||"")}}).catch(()=>{if(active){setAccountUsername("");setMenuAvatarKey("");setMenuFrameKey("");setIsAdmin(false)}});return()=>{active=false}},[loggedIn]);
 useEffect(()=>{if(!open)return;function close(e){if(e.key==="Escape")setOpen(false)}window.addEventListener("keydown",close);return()=>window.removeEventListener("keydown",close)},[open]);


 async function switchSavedAccount(username){
  if(username===currentUsername)return;
  const password=window.prompt("Enter the password for @"+username+":");if(password===null)return;
  setSwitchingAccount(true);setSwitchMessage("Signing in…");
  try{const response=await fetch(API_BASE+"/api/auth/login",{method:"POST",headers:{"content-type":"application/json"},credentials:"include",body:JSON.stringify({username,password})});const data=await response.json();if(!response.ok||!data.account)throw new Error(data.error||"Couldn't switch accounts.");localStorage.setItem(SESSION_KEY,"true");setSwitchMessage("Switched account.");setOpen(false);navigate(data.account.must_change_password?"/password/change/":"/settings/")}catch(error){setSwitchMessage(error.message||"Couldn't switch accounts.")}finally{setSwitchingAccount(false)}
 }
 async function addSavedAccount(){
  const username=window.prompt("Username for the account to add:");if(!username)return;
  const password=window.prompt("Password for @"+username.replace(/^@/,"")+":");if(password===null)return;
  setSwitchingAccount(true);setSwitchMessage("Signing in…");
  try{const response=await fetch(API_BASE+"/api/auth/login",{method:"POST",headers:{"content-type":"application/json"},credentials:"include",body:JSON.stringify({username:username.trim().replace(/^@/,""),password})});const data=await response.json();if(!response.ok||!data.account)throw new Error(data.error||"Couldn't add that account.");localStorage.setItem(SESSION_KEY,"true");const next=[...new Set([...savedAccounts,data.account.username])];localStorage.setItem("hrt_saved_accounts_v1",JSON.stringify(next));setSavedAccounts(next);setOpen(false);navigate(data.account.must_change_password?"/password/change/":"/settings/")}catch(error){setSwitchMessage(error.message||"Couldn't add account.")}finally{setSwitchingAccount(false)}
 }
 async function logout(){try{await fetch(API_BASE + "/api/auth/logout",{method:"POST",credentials:"include"})}finally{localStorage.removeItem(SESSION_KEY);setOpen(false);navigate("/@"+currentUsername)}}
 return <div className="profile-menu">

  <button type="button" className="profile-menu-trigger" aria-label="Account menu" aria-expanded={open} onClick={()=>setOpen(v=>!v)}><span className="profile-menu-trigger-avatar">{loggedIn&&avatar?<img src={avatar} alt=""/>:<MenuIcon name="profile"/>}</span></button>
  {open&&<><button className="profile-menu-backdrop" aria-label="Close menu" onClick={()=>setOpen(false)}/><nav className="profile-menu-panel" aria-label="Account menu">
   <Link className="profile-menu-head" to={loggedIn?"/@"+currentUsername:"/login/"} onClick={()=>setOpen(false)}>
    <div className="profile-menu-head-avatar">{loggedIn&&avatar?<img src={avatar} alt=""/>:<MenuIcon name="profile"/>}</div>
    <div className="profile-menu-head-copy"><span>{loggedIn?"signed in as":"welcome to hrt"}</span><strong>{loggedIn?"@"+(accountUsername||"…"):"guest"}</strong></div>
    <svg className="profile-menu-head-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>
   </Link>
   <div className="profile-menu-divider"/>
   <div className="profile-menu-links">
    {loggedIn&&<button type="button" onClick={()=>{setSettingsSection("profile");setSettingsOpen(true);setOpen(false)}}><MenuIcon name="edit"/><span>Edit profile</span></button>}
    {loggedIn&&<button type="button" onClick={()=>{setSettingsSection("account");setSettingsOpen(true);setOpen(false)}}><MenuIcon name="settings"/><span>Settings</span></button>}
    {isAdmin&&<Link to="/admin/" onClick={()=>setOpen(false)}><MenuIcon name="admin"/><span>Admin dashboard</span></Link>}
   </div>
   {loggedIn&&<><div className="profile-menu-account-switcher">{savedAccounts.filter(name=>name!==currentUsername).map(name=><button type="button" key={name} disabled={switchingAccount} onClick={()=>switchSavedAccount(name)}><span className="profile-menu-switcher-avatar"><MenuIcon name="profile"/></span><span>@{name}</span><small>switch</small></button>)}{switchMessage&&<small className="profile-menu-switcher-message">{switchMessage}</small>}</div><div className="profile-menu-divider"/></>}
   {loggedIn?<button type="button" className="profile-menu-logout" onClick={logout}><MenuIcon name="logout"/><span>Log out</span></button>:<Link to="/login/" onClick={()=>setOpen(false)}><MenuIcon name="login"/><span>Sign in</span></Link>}
  </nav></>}
   {settingsOpen&&<AccountSettingsPage initialSection={settingsSection} onClose={()=>setSettingsOpen(false)}/>}

 </div>
}
function ProfileSkeleton(){
 return <section className="profile-view profile-skeleton" aria-label="Loading profile" aria-busy="true">
  <div className="skeleton-banner"/>
  <div className="skeleton-main">
   <div className="skeleton-heading"><span className="skeleton-avatar"/><span className="skeleton-edit"/></div>
   <div className="skeleton-line skeleton-name"/><div className="skeleton-line skeleton-handle"/><div className="skeleton-line skeleton-bio"/>
   <div className="skeleton-line skeleton-bio-short"/>
   <div className="skeleton-tabs"><i/><i/></div>
   <div className="skeleton-socials"><i/><i/><i/><i/></div>
  </div>
 </section>
}
function SidebarIcon({name}) {
 const paths={
  home:<><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z"/></>,
  explore:<><circle cx="12" cy="12" r="9"/><path d="m15.8 8.2-2.5 5.1-5.1 2.5 2.5-5.1Z"/></>,
  tools:<><rect x="4" y="4" width="6" height="6" rx="1.3"/><rect x="14" y="4" width="6" height="6" rx="1.3"/><rect x="4" y="14" width="6" height="6" rx="1.3"/><rect x="14" y="14" width="6" height="6" rx="1.3"/></>,
  music:<><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></>,
  socials:<><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.7 6.6-4.4m-6.6 7.4 6.6 4.4"/></>,
  audio:<><path d="M3 10v4m4-7v10m4-13v16m4-13v10m4-7v4"/></>,
  link:<><path d="M10 13a5 5 0 0 0 7.1 0l3-3A5 5 0 0 0 13 2.9l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.1 0l-3 3A5 5 0 0 0 11 21.1l1.7-1.7"/></>,
  files:<><path d="M14 2H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8m-8 4h8"/></>,
  folder:<><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/></>,
  shop:<><path d="M4 8h16l-1.2 12H5.2L4 8Z"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/></>,
  events:<><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h3m-3 3h6"/></>,
  settings:<><path d="M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.61-.22l-2.39.96a7.2 7.2 0 0 0-1.63-.95l-.36-2.54A.5.5 0 0 0 13.87 2h-3.74a.5.5 0 0 0-.5.42L9.27 4.96a7.2 7.2 0 0 0-1.63.95l-2.39-.96a.5.5 0 0 0-.61.22L2.72 8.49a.5.5 0 0 0 .12.64l2.03 1.58a7.7 7.7 0 0 0 0 1.88l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32a.5.5 0 0 0 .61.22l2.39-.96c.5.4 1.05.72 1.63.95l.36 2.54a.5.5 0 0 0 .5.42h3.74a.5.5 0 0 0 .5-.42l.36-2.54c.58-.23 1.13-.55 1.63-.95l2.39.96a.5.5 0 0 0 .61-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58Z"/><circle cx="12" cy="12" r="3.2"/></>,
  login:<><path d="M10 17l5-5-5-5m5 5H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></>,
  logout:<><path d="M10 17l5-5-5-5m5 5H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></>,
  admin:<><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></>
 };
 return <svg className="site-sidebar-icon" viewBox="0 0 24 24" aria-hidden="true">{paths[name]||paths.home}</svg>;
}
function ShopCartButton(){
 const [open,setOpen]=useState(false);
 useEffect(()=>{if(!open)return;function close(e){if(e.key==="Escape")setOpen(false)}window.addEventListener("keydown",close);return()=>window.removeEventListener("keydown",close)},[open]);
 return <div className="shop-header-cart">
  <button type="button" className="shop-header-cart-trigger" aria-label="Shopping cart" aria-expanded={open} onClick={()=>setOpen(value=>!value)}>
   <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 3.5h2l2.2 12a2 2 0 0 0 2 1.6h8.7a2 2 0 0 0 1.9-1.5L21 8H5.2"/><circle cx="9.5" cy="20" r="1.25"/><circle cx="18" cy="20" r="1.25"/></svg>
  </button>
  {open&&<><button type="button" className="shop-header-cart-backdrop" aria-label="Close shopping cart" onClick={()=>setOpen(false)}/><section className="shop-header-cart-panel" aria-label="Shopping cart">
   <div className="shop-header-cart-heading"><strong>your cart</strong><button type="button" aria-label="Close shopping cart" onClick={()=>setOpen(false)}>×</button></div>
   <div className="shop-header-cart-empty"><span aria-hidden="true">♡</span><strong>your cart is empty.</strong><p>when the first drop arrives, your picks will show up here.</p></div>
  </section></>}
 </div>;
}
export function UnifiedHeader({label,crumbs=[],home=false,note,children,headerUsername,showCart=false,loginPage=false}){
 const desktopProfileSidebar=()=>Boolean(headerUsername)&&window.matchMedia("(min-width: 761px)").matches;
 const [sidebarOpen,setSidebarOpen]=useState(()=>typeof window!=="undefined"&&desktopProfileSidebar()),[sidebarMounted,setSidebarMounted]=useState(()=>typeof window!=="undefined"&&desktopProfileSidebar());
 const location=useLocation();
 const navigate=useNavigate();
 const [sidebarAvatarKey,setSidebarAvatarKey]=useState("");
 const [sidebarDisplayName,setSidebarDisplayName]=useState("");
 const [sidebarAccountUsername,setSidebarAccountUsername]=useState("");
 const [sidebarIsAdmin,setSidebarIsAdmin]=useState(false);
 const [toolsExpanded,setToolsExpanded]=useState(()=>["/convert/","/go/","/file/"].some(path=>window.location.pathname.startsWith(path)));
 const sidebarAvatar=useImage(sidebarAvatarKey);
 useEffect(()=>{let active=true;if(!isLoggedIn()){setSidebarIsAdmin(false);setSidebarAccountUsername("");setSidebarAvatarKey("");setSidebarDisplayName("");return()=>{active=false}}setSidebarAvatarKey("");setSidebarDisplayName("");fetch(API_BASE+"/api/auth/me",{credentials:"include",cache:"no-store"}).then(r=>r.ok?r.json():null).then(async data=>{if(!active)return;const account=data?.account;const accountUsername=account?.username||"";setSidebarIsAdmin(account?.role==="owner");setSidebarAccountUsername(accountUsername);if(accountUsername){const response=await fetch(API_BASE+"/api/profile?username="+encodeURIComponent(accountUsername),{credentials:"include",cache:"no-store"});const profileData=response.ok?await response.json():null;if(active){const profile=profileData?.profile?.profile||{};setSidebarAvatarKey(profile.avatar||"");setSidebarDisplayName(profile.display_name||accountUsername)}}else{setSidebarAvatarKey("");setSidebarDisplayName("")}}).catch(()=>{if(active){setSidebarIsAdmin(false);setSidebarAccountUsername("");setSidebarAvatarKey("");setSidebarDisplayName("")}});return()=>{active=false}},[headerUsername]);
 useEffect(()=>{
  const syncSidebar=()=>{const shouldOpen=desktopProfileSidebar();setSidebarOpen(shouldOpen);setSidebarMounted(shouldOpen)};
  syncSidebar();
  window.addEventListener("resize",syncSidebar);
  return()=>window.removeEventListener("resize",syncSidebar);
 },[location.pathname,headerUsername]);
 useEffect(()=>{if(sidebarOpen){setSidebarMounted(true);return}if(!sidebarMounted)return;const duration=390;const timer=window.setTimeout(()=>setSidebarMounted(false),duration);return()=>window.clearTimeout(timer)},[sidebarOpen,sidebarMounted]);
 useEffect(()=>{if(!sidebarOpen)return;function close(e){if(e.key==="Escape")setSidebarOpen(false)}window.addEventListener("keydown",close);document.body.classList.add("site-sidebar-open");return()=>{window.removeEventListener("keydown",close);document.body.classList.remove("site-sidebar-open")}},[sidebarOpen]);
 async function logoutFromSidebar(){try{await fetch(API_BASE+"/api/auth/logout",{method:"POST",credentials:"include"})}finally{localStorage.removeItem(SESSION_KEY);setSidebarOpen(false);navigate(headerUsername?"/@"+headerUsername.replace(/^@/,""):"/login/")}}
 return <header className={"site-header converter-header profile-header"+(home?" home-header":"")+(headerUsername?" profile-sidebar-unique":" site-sidebar-shared")+(showCart?" shop-header":"")+(loginPage?" auth-login-header":"")}><div className="converter-nav-left">
  <button type="button" className="site-sidebar-trigger" aria-label="Open navigation" aria-expanded={sidebarOpen} onClick={()=>setSidebarOpen(true)}><svg className="site-sidebar-trigger-hamburger" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg><svg className="site-sidebar-trigger-panel" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4" width="17" height="16" rx="2"/><path d="M9 4v16"/></svg></button>
 </div><Link className={"wordmark"+(headerUsername?" has-header-username":"")} to="/" aria-label="hrt home"><span className="wordmark-main"><span className="profile-brand-text">hrt</span><svg className="wordmark-heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg><img className="profile-brand-image profile-brand-image-light" src="/assets/hrt-logo-light.svg" alt="hrt"/><img className="profile-brand-image profile-brand-image-dark" src="/assets/hrt-logo-dark.svg" alt="hrt"/></span>{headerUsername&&<small className="profile-header-username">@{headerUsername.replace(/^@/,"")}</small>}</Link>{showCart&&<><span className="shop-header-section-label" aria-label="Shop section">| SHOP</span><ShopCartButton/></>}<div className="profile-header-actions">{note&&<span className="header-note">{note}</span>}{children}{showCart?<ProfileDropdown/>:!headerUsername&&!loginPage&&<ProfileDropdown/>}<ThemeToggle/></div>
 {headerUsername&&<div className="profile-fixed-brand-controls"><Link className="site-sidebar-top-brand" to="/" aria-label="hrt home"><span className="wordmark-main"><span className="profile-brand-text">hrt</span><svg className="wordmark-heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg><img className="profile-brand-image profile-brand-image-light" src="/assets/hrt-logo-light.svg" alt="hrt"/><img className="profile-brand-image profile-brand-image-dark" src="/assets/hrt-logo-dark.svg" alt="hrt"/></span></Link><ThemeToggle/></div>}
 {sidebarMounted&&<><button type="button" className={`site-sidebar-backdrop ${sidebarOpen?"is-open":""}`} aria-label="Close navigation" onClick={()=>setSidebarOpen(false)}/><aside className={`site-sidebar ${sidebarOpen?"is-open":"is-closing"}`} role="dialog" aria-modal="true" aria-label="Site navigation" onMouseLeave={()=>setToolsExpanded(false)}>
  <div className="site-sidebar-brand-row"><Link className="site-sidebar-top-brand" to="/" onClick={()=>setSidebarOpen(false)} aria-label="hrt home"><span className="wordmark-main"><span className="profile-brand-text">hrt</span><svg className="wordmark-heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg></span></Link></div>
  <nav className="site-sidebar-links">
   <Link to="/" onClick={()=>setSidebarOpen(false)}><SidebarIcon name="home"/><span>Home</span></Link>
   <Link to="/explore/" onClick={()=>setSidebarOpen(false)}><SidebarIcon name="explore"/><span>Explore</span></Link>
   <button type="button" className={`site-sidebar-tools-toggle ${toolsExpanded?"is-expanded":""}`} aria-expanded={toolsExpanded} onClick={()=>setToolsExpanded(value=>!value)}><SidebarIcon name="tools"/><span>Tools</span><svg className="site-sidebar-tools-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg></button>
   <div className={`site-sidebar-tools-submenu ${toolsExpanded?"is-expanded":""}`} aria-hidden={!toolsExpanded}>
    <Link tabIndex={toolsExpanded?0:-1} to="/convert/" onClick={()=>setSidebarOpen(false)}><SidebarIcon name="audio"/><span>heart.mp3</span></Link>
    <Link tabIndex={toolsExpanded?0:-1} to="/go/" onClick={()=>setSidebarOpen(false)}><SidebarIcon name="link"/><span>heart go</span></Link>
    <Link tabIndex={toolsExpanded?0:-1} to="/file/" onClick={()=>setSidebarOpen(false)}><SidebarIcon name="files"/><span>file share</span></Link>
   </div>
   <Link to="/music/" onClick={()=>setSidebarOpen(false)}><SidebarIcon name="music"/><span>Music</span></Link>
   <Link to="/socials/" onClick={()=>setSidebarOpen(false)}><SidebarIcon name="socials"/><span>Socials</span></Link>
   <Link to="/shop/" onClick={()=>setSidebarOpen(false)}><SidebarIcon name="shop"/><span>Shop</span></Link>
   <Link to="/events/" onClick={()=>setSidebarOpen(false)}><SidebarIcon name="events"/><span>Events</span></Link>
   {isLoggedIn()&&<Link to="/@heartgallerie/stash/" onClick={()=>setSidebarOpen(false)}><SidebarIcon name="folder"/><span>stash</span></Link>}
  </nav>
  <div className="site-sidebar-bottom">
   {sidebarIsAdmin&&<Link className="site-sidebar-admin-link" to="/admin/" onClick={()=>setSidebarOpen(false)}><SidebarIcon name="admin"/><span>Admin dashboard</span></Link>}
   {!isLoggedIn()&&<Link className="site-sidebar-bottom-settings" to="/login/" onClick={()=>setSidebarOpen(false)}><SidebarIcon name="login"/><span>Sign in</span></Link>}
   {sidebarAccountUsername&&<><div className="site-sidebar-account-row"><Link className="site-sidebar-account" to={"/@"+sidebarAccountUsername.replace(/^@/,"")} onClick={()=>setSidebarOpen(false)} aria-label={"Signed in as @"+sidebarAccountUsername.replace(/^@/,"")}><span className="site-sidebar-account-avatar">{sidebarAvatar?<img src={sidebarAvatar} alt=""/>:<span>{(sidebarDisplayName||sidebarAccountUsername).slice(0,1).toUpperCase()}</span>}</span><span className="site-sidebar-account-copy"><span className="site-sidebar-account-label">SIGNED IN AS</span><span className="site-sidebar-account-name">@{sidebarAccountUsername.replace(/^@/,"")}</span></span></Link>{isLoggedIn()&&<button type="button" className="site-sidebar-account-settings" onClick={()=>{setSidebarOpen(false);navigate("/settings/")}} aria-label="Open settings" title="Settings"><SidebarIcon name="settings"/></button>}</div>{isLoggedIn()&&<button type="button" className="site-sidebar-logout" onClick={logoutFromSidebar}><SidebarIcon name="logout"/><span>Log out</span></button>}</>}
  </div>
 </aside></>}
 </header>
}
function AccountHeader({label,children,username,loginPage=false}){return <UnifiedHeader label={label} headerUsername={username} loginPage={loginPage}>{children}</UnifiedHeader>}
function AccountFooter(){return <footer className="site-footer profile-footer"><span>made with ♡ on hrt</span><span>© hrt</span></footer>}

export function LoginPage(){
 const [username,setUsername]=useState("heartgallerie"),[password,setPassword]=useState(""),[visible,setVisible]=useState(false),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[banned,setBanned]=useState(false);
 const [params]=useSearchParams(),navigate=useNavigate();
 const [fieldErrors,setFieldErrors]=useState({username:"",password:""});
 async function submit(e){e.preventDefault();const errors={username:username.trim()?"":"Please enter your username.",password:password?"":"Please enter your password."};setFieldErrors(errors);if(errors.username||errors.password){setMessage("");return}setBusy(true);setMessage("checking…");setBanned(false);try{const response=await fetch(API_BASE + "/api/auth/login",{method:"POST",headers:{"content-type":"application/json"},credentials:"include",body:JSON.stringify({username:username.trim().replace(/^@/,""),password})});const data=await response.json();if(response.status===403&&data.code==="ACCOUNT_BANNED"){localStorage.removeItem(SESSION_KEY);setBanned(true);setBusy(false);return}if(!response.ok)throw new Error(data.error||"Couldn't log in.");localStorage.setItem(SESSION_KEY,"true");if(data.account?.must_change_password){navigate("/password/change/",{replace:true});return}const next=params.get("next");navigate(next&&next.startsWith("/")&&!next.startsWith("//")?next:"/settings/profile/",{replace:true})}catch(error){setMessage(error.message||"Couldn't log in.");setBusy(false)}}
 if(banned)return <div className="profile-page auth-page account-banned-page"><AccountHeader label="account"><Link className="profile-header-link" to="/">back to hrt</Link></AccountHeader><main className="auth-shell"><section className="auth-card ban-screen"><div className="ban-screen-icon"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 5 40 11v11c0 10.5-6.5 17.5-16 21C14.5 39.5 8 32.5 8 22V11L24 5Z"/><path d="m17 17 14 14M31 17 17 31"/></svg></div><p className="ban-screen-eyebrow">ACCOUNT RESTRICTED</p><h1>this account has been banned</h1><p className="ban-screen-copy">This account has been banned by an administrator. You cannot sign in while the ban is active.</p><div className="ban-screen-details"><span>ACCOUNT</span><strong>@{username.trim().replace(/^@/,"")}</strong><span>STATUS</span><strong className="ban-status-label">Banned</strong></div><Link className="profile-primary-button" to="/">Return to hrt</Link></section></main></div>;
 return <div className="profile-page auth-page"><AccountHeader label="account" loginPage><Link className="profile-header-link auth-back-home" to="/">back to Home</Link></AccountHeader><main className="auth-shell"><div className="auth-card auth-login-card"><div className="auth-brand-logo" aria-label="hrt"><span className="profile-brand-text">hrt</span><svg className="wordmark-heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg></div><h1>log in</h1><p className="auth-description">Sign in to manage your hrt profile.</p><form onSubmit={submit} noValidate><div className="auth-input-wrap"><svg className="auth-input-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M4.5 20c.5-4 3.2-6 7.5-6s7 2 7.5 6"/></svg><input id="login-username" autoComplete="username" placeholder="username" aria-label="username" aria-invalid={!!fieldErrors.username} value={username} onChange={e=>{setUsername(e.target.value);setFieldErrors(v=>({...v,username:""}))}}/></div>{fieldErrors.username&&<p className="auth-field-error" role="alert">{fieldErrors.username}</p>}<div className="password-field auth-input-wrap"><svg className="auth-input-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg><input id="login-password" type={visible?"text":"password"} autoComplete="current-password" placeholder="password" aria-label="password" aria-invalid={!!fieldErrors.password} value={password} onChange={e=>{setPassword(e.target.value);setFieldErrors(v=>({...v,password:""}))}}/><button className="password-toggle auth-eye-toggle" type="button" aria-label={visible?"Hide password":"Show password"} aria-pressed={visible} onClick={()=>setVisible(v=>!v)}><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{visible?<><path d="M2.5 12s3.4-7 9.5-7 9.5 7 9.5 7-3.4 7-9.5 7-9.5-7-9.5-7Z"/><circle cx="12" cy="12" r="3"/></>:<><path d="M3 3l18 18"/><path d="M10.6 5.2A9.8 9.8 0 0 1 12 5c6.1 0 9.5 7 9.5 7a15 15 0 0 1-3.1 3.9M6.2 6.2C3.8 7.8 2.5 12 2.5 12s3.4 7 9.5 7c1.2 0 2.3-.3 3.3-.7"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></>}</svg></button></div>{fieldErrors.password&&<p className="auth-field-error" role="alert">{fieldErrors.password}</p>}<button className="profile-primary-button" type="submit" disabled={busy}>log in</button><p className={"form-message "+(message.startsWith("Incorrect")?"is-error":"")} role="status">{message}</p></form><p className="auth-invite-note">Don’t have an account? <span>hrt is currently invite-only.</span><br/>Account creation is limited to invited members.</p></div><div className="auth-contact-info"><span className="auth-contact-info-icon" aria-hidden="true">i</span><p>To request an account or if you’ve forgotten your password, contact me through <Link className="auth-contact-mention" to="/@heartgallerie">@heartgallerie</Link>.</p></div></main></div>
}
function animatedImageDuration(buffer){
 const bytes=new Uint8Array(buffer);
 const isPng=bytes.length>8&&bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71;
 if(isPng){
  let offset=8,total=0,frames=0;
  while(offset+12<=bytes.length){
   const length=((bytes[offset]<<24)|(bytes[offset+1]<<16)|(bytes[offset+2]<<8)|bytes[offset+3])>>>0;
   const type=String.fromCharCode(...bytes.subarray(offset+4,offset+8));
   const data=offset+8;
   if(type==="fcTL"&&length>=26){
    const numerator=(bytes[data+20]<<8)|bytes[data+21];
    const denominator=((bytes[data+22]<<8)|bytes[data+23])||100;
    total+=(numerator/denominator)*1000;
    frames++;
   }
   offset+=length+12;
   if(type==="IEND")break;
  }
  return total>0?Math.max(100,total):frames?1800:1800;
 }
 const isGif=bytes.length>6&&String.fromCharCode(...bytes.subarray(0,6)).startsWith("GIF");
 if(isGif){
  let i=13,total=0,frames=0;
  const packed=bytes[10]||0;
  if(packed&128)i+=3*(1<<((packed&7)+1));
  while(i<bytes.length){
   const marker=bytes[i++];
   if(marker===0x3b)break;
   if(marker===0x21){
    const label=bytes[i++];
    if(label===0xf9&&bytes[i]===4){const delay=bytes[i+2]|(bytes[i+3]<<8);total+=(delay||10)*10;i+=6;}
    else{while(i<bytes.length){const n=bytes[i++];if(!n)break;i+=n;}}
   }else if(marker===0x2c){
    const flags=bytes[i+8];i+=9;
    if(flags&128)i+=3*(1<<((flags&7)+1));
    i++;
    while(i<bytes.length){const n=bytes[i++];if(!n)break;i+=n;}
    frames++;
   }else break;
  }
  return total>0?Math.max(100,total):frames?frames*100:1800;
 }
 if(bytes.length>16&&String.fromCharCode(...bytes.subarray(0,4))==="RIFF"&&String.fromCharCode(...bytes.subarray(8,12))==="WEBP"){
  let offset=12,total=0;
  while(offset+8<=bytes.length){
   const type=String.fromCharCode(...bytes.subarray(offset,offset+4));
   const length=(bytes[offset+4]|(bytes[offset+5]<<8)|(bytes[offset+6]<<16)|(bytes[offset+7]<<24))>>>0;
   if(type==="ANMF"&&length>=16)total+=bytes[offset+8+12]|(bytes[offset+8+13]<<8)|(bytes[offset+8+14]<<16);
   offset+=8+length+(length&1);
  }
  if(total>0)return Math.max(100,total);
 }
 return 1800;
}
function AnimatedAvatarFrame({src,continuous=false}){
 const canvasRef=useRef(null),queuedRef=useRef(false);
 const [asset,setAsset]=useState(null),[playSrc,setPlaySrc]=useState(""),[playing,setPlaying]=useState(!continuous),[replay,setReplay]=useState(0),[loaded,setLoaded]=useState(false),[duration,setDuration]=useState(1800);
 useEffect(()=>{
  let cancelled=false;
  setAsset(null);setPlaySrc("");setLoaded(false);setPlaying(!continuous);setReplay(0);queuedRef.current=false;
  fetch(src).then(response=>{if(!response.ok)throw new Error("Could not load avatar frame");return response.blob()}).then(async blob=>{
   const data=await blob.arrayBuffer();
   if(!cancelled){setDuration(animatedImageDuration(data));setAsset(blob)}
  }).catch(()=>{});
  return()=>{cancelled=true};
 },[src,continuous]);
 useEffect(()=>{
  if(!asset||!playing||continuous)return;
  const url=URL.createObjectURL(asset);
  setPlaySrc(url);
  return()=>URL.revokeObjectURL(url);
 },[asset,playing,replay,continuous]);
 useEffect(()=>{
  if(!playing||!loaded||continuous)return;
  const timer=setTimeout(()=>{
   if(queuedRef.current){queuedRef.current=false;setLoaded(false);setReplay(v=>v+1)}
   else{setPlaying(false);setLoaded(false)}
  },duration+200);
  return()=>clearTimeout(timer);
 },[playing,loaded,duration,replay,continuous]);
 function handleLoad(image){
  const canvas=canvasRef.current;
  if(image&&canvas&&image.naturalWidth){
   canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
   try{canvas.getContext("2d")?.drawImage(image,0,0)}catch{}
  }
  setLoaded(true);
 }
 function enter(){
  if(continuous)return;
  if(playing){queuedRef.current=true;return}
  setLoaded(false);setReplay(v=>v+1);setPlaying(true);
 }
 if(continuous)return <span className="profile-avatar-frame profile-avatar-frame-continuous"><img src={src} alt="" draggable="false"/></span>;
 return <span className="profile-avatar-frame" data-playing={playing?"true":"false"} onMouseEnter={enter}>
  <canvas ref={canvasRef} aria-hidden="true"/>
  {playing&&playSrc&&<img key={replay} src={playSrc} onLoad={e=>handleLoad(e.currentTarget)} alt="" draggable="false"/>}
 </span>
}
function ProfileGlyph({type}){
 const paths={contact:<><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-5.5A7.5 7.5 0 1 1 20 11.5Z"/></>,socials:<><path d="M10 13a5 5 0 0 0 7.1 0l3-3a5 5 0 0 0-7.1-7.1l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.1 0l-3 3A5 5 0 0 0 11 21.1l1.7-1.7"/></>,edit:<><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/></>,about:<><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></>,media:<><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></>,details:<><circle cx="12" cy="12" r="9"/><path d="M12 16v-4m0-4h.01"/></>,occupation:<><rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18m-11 0v2h4v-2"/></>,location:<><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,heart:<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>};
 return <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[type]||paths.about}</svg>
}
function ProfileStatusBubble({note,media,color}){
 if(!note?.trim()&&!media)return null;
 const trimmedNote=note?.trim()||"";
 const emojiOnly=!!trimmedNote&&/[\p{Extended_Pictographic}\p{Regional_Indicator}]/u.test(trimmedNote)&&/^[\p{Emoji}\p{Emoji_Component}\p{Emoji_Modifier}\uFE0E\uFE0F\u200D\u20E3\u{E0020}-\u{E007F}\s]+$/u.test(trimmedNote);
 const noteLines=trimmedNote;
 return <div className={"profile-status-bubble"+(media?" has-media":"")+(emojiOnly?" emoji-only":"")} style={{"--note-bubble-color":color||"#ffffff",transform:"translateX(6px)"}} role="note"><div className="profile-status-content">{trimmedNote&&<span className={"profile-status-text"+(emojiOnly?" profile-status-emoji-only":"")}>{noteLines}</span>}{media&&<img className="profile-status-media" src={media} alt="Profile status media"/>}</div></div>
}
export function PublicProfilePage(){
 const params=useParams(),location=useLocation();
 const routeUsername=params.username||(params.slug?.startsWith("@")?params.slug.slice(1):null)||location.pathname.match(/^\/@([^/]+)/)?.[1]||"heartgallerie";
 const username = String(routeUsername).replace(/^@/, "").toLowerCase();
 const swipeStart=useRef(null);
 const [profile,setProfile]=useState(defaults),[loaded,setLoaded]=useState(false),[error,setError]=useState(""),[banned,setBanned]=useState(false),[tab,setTab]=useState("Socials");
 const [isOwnProfile,setIsOwnProfile]=useState(false),[avatarLightbox,setAvatarLightbox]=useState(false),[contactOpen,setContactOpen]=useState(false),[profileLinkCopied,setProfileLinkCopied]=useState(false);
 useEffect(()=>{let active=true;setIsOwnProfile(false);if(!isLoggedIn())return()=>{active=false};fetch(API_BASE+"/api/auth/me",{credentials:"include",cache:"no-store"}).then(async response=>{const data=await response.json();if(!response.ok||!data.account)throw new Error("Not signed in");if(active)setIsOwnProfile(String(data.account.username||"").toLowerCase()===username)}).catch(()=>{if(active)setIsOwnProfile(false)});return()=>{active=false}},[username]);
 useEffect(()=>{const previousTitle=document.title;document.title="@"+username+" ♡";return()=>{document.title=previousTitle}},[username]);
 useEffect(()=>{const previousTheme=document.documentElement.dataset.theme;const savedTheme=localStorage.getItem("hrt-theme");const profileTheme=savedTheme==="dark"||savedTheme==="red"?savedTheme:(previousTheme==="dark"?"dark":"red");document.documentElement.dataset.theme=profileTheme;const meta=document.querySelector('meta[name="theme-color"]');const previousMeta=meta?.content;if(meta)meta.content=profileTheme==="red"?"#fff7f8":"#100d0e";let active=true;fetch(API_BASE + "/api/profile?username="+encodeURIComponent(username),{credentials:"include"}).then(async response=>{const data=await response.json();if(response.status===403&&data.code==="ACCOUNT_BANNED"){if(active)setBanned(true);return}if(!response.ok)throw new Error(data.error||"Couldn't load profile.");if(active)setProfile(data.profile.profile)}).catch(e=>{if(active)setError(e.message)}).finally(()=>{if(active)setLoaded(true)});return()=>{active=false;if(previousTheme)document.documentElement.dataset.theme=previousTheme;else delete document.documentElement.dataset.theme;if(meta&&previousMeta)meta.content=previousMeta}},[username]);
 const avatar=useImage(profile.avatar),banner=useImage(profile.banner),frame=useImage(profile.avatar_frame),noteMedia=useImage(profile.note_media);
 const logged=isLoggedIn(),socials=parseSocialEntries(profile.socials).filter(item=>safeUrl(item.url));
 const mediaCount=[avatar,banner,noteMedia].filter(Boolean).length;
 
 return <div className="profile-page memento-profile-page"><AccountHeader label="profile" username={username}/><style>{`.profile-guestbook-placeholder{min-height:150px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;color:var(--text-muted,#a99ca1)}.profile-guestbook-heart{font-size:25px;color:#ef536b}.profile-guestbook-placeholder strong{color:var(--text-primary,#f4e9ed);font-size:14px}.profile-guestbook-placeholder p{margin:0;font-size:12px}.profile-guestbook-placeholder small{font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:#ef7183}.profile-handle-display{display:block;margin-bottom:4px!important}.profile-bio{margin-top:0!important;margin-bottom:0!important}.profile-meta{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;margin-top:10px!important;color:var(--text-muted,#a99ca1);font-size:12px;line-height:1.5}.profile-meta span{display:inline-flex;align-items:center;gap:6px;min-width:0}.profile-meta svg{width:14px;height:14px;flex:none;opacity:.8}.profile-badge-wrap{position:relative;display:inline-flex;align-items:center;vertical-align:middle;outline:none}.profile-tooltip-icon{width:13px;height:13px;line-height:1;flex:none;display:block}.profile-verified-badge{filter:drop-shadow(0 0 3px rgba(255,65,101,.62)) drop-shadow(0 0 7px rgba(239,51,79,.38));}.profile-owner-crown{width:17px;height:17px;margin-left:2px;vertical-align:-2px;filter:drop-shadow(0 0 3px rgba(255,190,55,.55)) drop-shadow(0 0 6px rgba(255,174,35,.3));}.profile-hellokitty-badge{width:18px;height:18px;object-fit:contain;margin-left:2px;vertical-align:-3px;filter:drop-shadow(0 0 3px rgba(255,145,195,.72)) drop-shadow(0 0 7px rgba(255,105,180,.48));}.profile-hellokitty-tooltip-icon{width:14px;height:14px;flex:0 0 14px;object-fit:contain;border-radius:2px;}.profile-hellokitty-wrap .profile-badge-tooltip{min-width:max-content;}.profile-hellokitty-wrap .profile-badge-tooltip span{white-space:nowrap;}.profile-badge-toggles{display:flex;flex-wrap:wrap;gap:12px 20px;}.profile-badge-toggles label{display:inline-flex;align-items:center;gap:8px;font-size:13px;}.profile-badge-toggles input{accent-color:#ef536b;}.profile-badge-tooltip{position:absolute;left:50%;bottom:calc(100% + 9px);z-index:50;display:inline-flex;align-items:center;gap:5px;white-space:nowrap;padding:6px 9px;border:1px solid rgba(255,112,137,.28);border-radius:8px;background:rgba(30,16,20,.88);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#fff;font-size:10px;font-weight:600;line-height:1;letter-spacing:.01em;box-shadow:0 5px 18px #0005;opacity:0;visibility:hidden;transform:translate(-50%,4px);transition:opacity .16s ease,transform .16s ease,visibility .16s}.profile-badge-wrap:hover .profile-badge-tooltip,.profile-badge-wrap:focus-visible .profile-badge-tooltip{opacity:1;visibility:visible;transform:translate(-50%,0)}.profile-badge-wrap:focus-visible{border-radius:50%;box-shadow:0 0 0 2px rgba(255,100,124,.35)}`}</style><main className="profile-shell memento-profile-shell">{!loaded?<ProfileSkeleton/>:banned?<section className="auth-card ban-screen profile-ban-screen"><div className="ban-screen-icon"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 5 40 11v11c0 10.5-6.5 17.5-16 21C14.5 39.5 8 32.5 8 22V11L24 5Z"/><path d="m17 17 14 14M31 17 17 31"/></svg></div><p className="ban-screen-eyebrow">ACCOUNT RESTRICTED</p><h1>this account has been banned</h1><p className="ban-screen-copy">This account has been banned by an administrator. You cannot view this profile while the ban is active.</p><div className="ban-screen-details"><span>ACCOUNT</span><strong>@{username}</strong><span>STATUS</span><strong className="ban-status-label">Banned</strong></div><Link className="profile-primary-button" to="/">Return to hrt</Link></section>:error?<div className="profile-error">{error}</div>:<section className={"profile-view profile-layout-wide"+" profile-avatar-shape-"+(["circle","square","rounded"].includes(profile.avatar_shape)?profile.avatar_shape:"circle")+" "+(!banner?"profile-has-no-banner":"")} aria-label="Public profile">{banner&&<div className={"profile-banner "+(profile.banner_fade?"profile-banner-fade":"")} style={{backgroundImage:"url("+JSON.stringify(banner)+")"}}/>}<div className={"profile-main "+(!banner?"profile-no-banner":"")}><div className="profile-heading-row"><div className="profile-avatar-stack"><ProfileStatusBubble note={profile.note} media={noteMedia} color={profile.note_color||"#000000"}/><button type="button" className="profile-avatar profile-avatar-open" onClick={()=>avatar&&setAvatarLightbox(true)} aria-label="Open profile picture" disabled={!avatar}>{avatar?<img src={avatar} alt="Profile picture"/>:(profile.display_name||"heartgallerie").trim().slice(0,1).toUpperCase()}</button>{frame&&(profile.avatar_shape||"circle")==="circle"&&<AnimatedAvatarFrame src={frame}/>}</div><div className="profile-heading-actions"><button type="button" className="profile-contact-button profile-copy-link-button" onClick={async()=>{try{await navigator.clipboard.writeText(window.location.href);setProfileLinkCopied(true);window.setTimeout(()=>setProfileLinkCopied(false),1600)}catch{setProfileLinkCopied(false)}}} aria-label="Copy profile link" title={profileLinkCopied?"Copied!":"Copy profile link"}><svg viewBox="0 0 24 24" aria-hidden="true">{profileLinkCopied?<><path d="m5 12 4 4L19 6"/></>:<><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></>}</svg></button>{isOwnProfile&&<Link className="profile-contact-button profile-edit-profile-button profile-action-expand" to="/settings/profile/"><ProfileGlyph type="edit"/><span>Edit profile</span></Link>}<button type="button" className="profile-contact-button profile-action-expand" onClick={()=>setContactOpen(true)}><ProfileGlyph type="contact"/><span>Contact</span></button></div></div><div className="profile-fields"><strong className="profile-name-display"><PopoText value={profile.display_name||"heartgallerie"}/>{profile.show_owner_badge!==false&&(<span className="profile-badge-wrap profile-owner-wrap" tabIndex={0} aria-label="Owner"><span className="profile-badge-tooltip" role="tooltip"><svg className="profile-tooltip-icon profile-owner-crown" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="owner-crown-tooltip-gold" x1="4" y1="3" x2="20" y2="21" gradientUnits="userSpaceOnUse"><stop stopColor="#fff0a6"/><stop offset=".48" stopColor="#f6bd3c"/><stop offset="1" stopColor="#c98216"/></linearGradient></defs><path d="M3 7.5 7.4 11l4.6-7 4.6 7L21 7.5l-2 11H5l-2-11Z" fill="url(#owner-crown-tooltip-gold)" stroke="#ffd978" strokeWidth="1.1" strokeLinejoin="round"/><path d="M5.2 21h13.6" stroke="#e7a52c" strokeWidth="1.8" strokeLinecap="round"/><circle cx="3" cy="7" r="1.7" fill="#ffe7a0"/><circle cx="12" cy="4" r="1.7" fill="#ffe7a0"/><circle cx="21" cy="7" r="1.7" fill="#ffe7a0"/></svg><span>Owner</span></span><svg className="profile-owner-crown" viewBox="0 0 24 24" role="img" aria-label="Owner"><defs><linearGradient id="profile-owner-gold" x1="4" y1="3" x2="20" y2="21" gradientUnits="userSpaceOnUse"><stop stopColor="#fff0a6"/><stop offset=".48" stopColor="#f6bd3c"/><stop offset="1" stopColor="#c98216"/></linearGradient></defs><path d="M3 7.5 7.4 11l4.6-7 4.6 7L21 7.5l-2 11H5l-2-11Z" fill="url(#profile-owner-gold)" stroke="#ffd978" strokeWidth="1.1" strokeLinejoin="round"/><path d="M5.2 21h13.6" stroke="#e7a52c" strokeWidth="1.8" strokeLinecap="round"/><circle cx="3" cy="7" r="1.7" fill="#ffe7a0"/><circle cx="12" cy="4" r="1.7" fill="#ffe7a0"/><circle cx="21" cy="7" r="1.7" fill="#ffe7a0"/></svg></span>)}{profile.show_verified_badge!==false&&(<span className="profile-badge-wrap profile-verified-wrap" tabIndex={0} aria-label="Verified profile"><span className="profile-badge-tooltip" role="tooltip"><svg className="profile-tooltip-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8.5-5.2-8.5-11.3A4.7 4.7 0 0 1 12 6.8a4.7 4.7 0 0 1 8.5 2.9C20.5 15.8 12 21 12 21Z" fill="#ef334f" stroke="#ff8298" strokeWidth="1.1"/><path d="m8.4 12.2 2.2 2.2 5-5" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/></svg><span>Verified profile</span></span><svg className="profile-verified-badge" viewBox="0 0 24 24" role="img" aria-label="Verified profile"><defs><linearGradient id="profile-verified-gradient" x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse"><stop stopColor="#ff647c"/><stop offset=".52" stopColor="#ef334f"/><stop offset="1" stopColor="#b91c3b"/></linearGradient></defs><path d="M12 21s-8.5-5.2-8.5-11.3A4.7 4.7 0 0 1 12 6.8a4.7 4.7 0 0 1 8.5 2.9C20.5 15.8 12 21 12 21Z" fill="url(#profile-verified-gradient)" stroke="rgba(255,125,145,.58)" strokeWidth="1.25" strokeLinejoin="round"/><path d="m8.4 12.2 2.2 2.2 5-5" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"/></svg></span>)}{profile.show_hellokitty_badge!==false&&(<span className="profile-badge-wrap profile-hellokitty-wrap" tabIndex={0} aria-label="Hello Kitty"><span className="profile-badge-tooltip" role="tooltip"><img className="profile-tooltip-icon profile-hellokitty-tooltip-icon" src="https://raw.githubusercontent.com/heartgallerie/memento/web-prototype/custom-emojis/hello-kitty-fbnujaer33.png" alt="" /><span>Hello Kitty</span></span><img className="profile-hellokitty-badge" src="https://raw.githubusercontent.com/heartgallerie/memento/web-prototype/custom-emojis/hello-kitty-fbnujaer33.png" alt="Hello Kitty" /></span>)}</strong><span className="profile-handle-display">@{username}{profile.pronouns&&<span className="profile-pronouns"> · {profile.pronouns}</span>}</span><p className="profile-bio">{renderBioMentions(profile.bio)}</p>{(profile.location||profile.occupation)&&<div className={"profile-meta"+(profile.meta_style==="pills"?" profile-meta-pills":"")}>{profile.occupation&&<span><ProfileGlyph type="occupation"/>{profile.occupation}</span>}{profile.location&&<span><ProfileGlyph type="location"/>{profile.location}</span>}</div>}</div><div className="profile-tabs" role="tablist" aria-label="Profile sections">{["Socials","Guestbook"].map((name)=><button key={name} type="button" role="tab" aria-selected={tab===name} className={tab===name?"active":""} aria-label={name} onClick={()=>setTab(name)}><ProfileGlyph type={name==="Guestbook"?"heart":"socials"}/>{tab===name&&<span className="profile-tab-label">{name}</span>}</button>)}</div><div className="profile-tab-transition" role="tabpanel" onTouchStart={event=>{const touch=event.touches[0];swipeStart.current={x:touch.clientX,y:touch.clientY}}} onTouchEnd={event=>{if(!swipeStart.current)return;const touch=event.changedTouches[0];const dx=touch.clientX-swipeStart.current.x;const dy=touch.clientY-swipeStart.current.y;swipeStart.current=null;if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.2)setTab(dx<0?"Guestbook":"Socials")}}>{tab==="Socials"?<div className="profile-socials-grid profile-social-cards">{socials.length?socials.map((social,i)=><a className={"profile-social-card "+social.network+"-card"} href={safeUrl(social.url)} target="_blank" rel="noopener noreferrer" key={i}><span className="profile-social-brand-row"><span className="profile-social-logo"><SocialPlatformIcon network={social.network}/></span><span className="profile-social-card-arrow" aria-hidden="true"><ProfileGlyph type="socials"/></span></span><span className="profile-social-card-copy"><strong>{social.title}</strong>{social.handle&&<b>{social.handle}</b>}</span></a>):<p className="profile-empty-state">No social links added yet.</p>}</div>:<div className="profile-guestbook-placeholder"><span className="profile-guestbook-heart">♡</span><strong>guestbook</strong><p> a little space for messages from visitors.</p><small>coming soon</small></div>}</div></div></section>}</main>{contactOpen&&<div className="profile-contact-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setContactOpen(false)}}><section className="profile-contact-modal" role="dialog" aria-modal="true" aria-labelledby="profile-contact-title"><button type="button" className="profile-contact-close" onClick={()=>setContactOpen(false)} aria-label="Close contact popup">×</button><p className="profile-contact-eyebrow">GET IN TOUCH</p><h2 id="profile-contact-title">contact @{username}</h2><p className="profile-contact-description">Find {profile.display_name||"this user"} around the internet.</p><div className="profile-contact-links">{socials.length?socials.map((social,i)=><a className="profile-contact-link" href={safeUrl(social.url)} target="_blank" rel="noopener noreferrer" key={i}><span>{social.title}{social.handle?" · "+social.handle:""}</span><span className="profile-contact-link-icon" aria-hidden="true"><ProfileGlyph type="socials"/></span></a>):<p className="profile-contact-empty">No contact links have been added yet.</p>}</div></section></div>}{avatarLightbox&&<div className="profile-avatar-lightbox" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setAvatarLightbox(false)}}><button type="button" className="profile-avatar-lightbox-close" onClick={()=>setAvatarLightbox(false)} aria-label="Close profile picture">×</button><img src={avatar} alt={(profile.display_name||username)+" profile picture"}/></div>}</div>
}
const textFields=[["display_name","display name","text","heartgallerie"],["bio","bio","textarea","A little about you…"],["pronouns","pronouns","text","he/him"],["location","location","text","Cape Town"],["occupation","what you do","text","musician, artist…"],["socials","social links","textarea","SoundCloud | https://soundcloud.com/heartgallerie"]];
const fileFields=[["avatar-file","avatar","profile picture"],["banner-file","banner","profile banner"],["frame-file","avatar_frame","avatar frame image"],["note-media-file","note_media","note image"]];
function ImageCropDialog({file,field,onCancel,onApply}){
 const [zoom,setZoom]=useState(1),[image,setImage]=useState(null),[error,setError]=useState(""),[position,setPosition]=useState({x:.5,y:.5});
 const drag=useRef(null),canvasRef=useRef(null);
 const imageUrl=useMemo(()=>URL.createObjectURL(file),[file]);
 useEffect(()=>()=>URL.revokeObjectURL(imageUrl),[imageUrl]);
 const aspect=field==="avatar"?1:3.2;
 function cropDimensions(){
  if(!image)return null;
  const width=Math.min(image.naturalWidth,image.naturalHeight*aspect)/zoom;
  return {width,height:width/aspect};
 }
 useEffect(()=>{
  if(!image||!canvasRef.current)return;
  const crop=cropDimensions();
  const sx=(image.naturalWidth-crop.width)*position.x;
  const sy=(image.naturalHeight-crop.height)*position.y;
  const canvas=canvasRef.current,ctx=canvas.getContext("2d");
  canvas.width=field==="avatar"?900:1800;
  canvas.height=Math.round(canvas.width/aspect);
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(image,sx,sy,crop.width,crop.height,0,0,canvas.width,canvas.height);
 },[image,zoom,position,field,aspect]);
 function moveImage(e){
  if(!drag.current||!image)return;
  const crop=cropDimensions();
  const excessX=Math.max(0,image.naturalWidth-crop.width),excessY=Math.max(0,image.naturalHeight-crop.height);
  const dx=(e.clientX-drag.current.x)*crop.width/Math.max(1,drag.current.frame.clientWidth);
  const dy=(e.clientY-drag.current.y)*crop.height/Math.max(1,drag.current.frame.clientHeight);
  const next={
   x:Math.max(0,Math.min(1,drag.current.position.x-dx/Math.max(1,excessX))),
   y:Math.max(0,Math.min(1,drag.current.position.y-dy/Math.max(1,excessY)))
  };
  drag.current={...drag.current,x:e.clientX,y:e.clientY,position:next};
  setPosition(next);
 }
 function apply(){
  if(!image)return;
  const crop=cropDimensions();
  const sx=(image.naturalWidth-crop.width)*position.x,sy=(image.naturalHeight-crop.height)*position.y;
  const canvas=document.createElement("canvas");
  canvas.width=field==="avatar"?900:1800;canvas.height=Math.round(canvas.width/aspect);
  const ctx=canvas.getContext("2d");
  if(!ctx){setError("Your browser couldn't prepare this crop.");return}
  ctx.drawImage(image,sx,sy,crop.width,crop.height,0,0,canvas.width,canvas.height);
  canvas.toBlob(blob=>{if(!blob){setError("Couldn't create the cropped image.");return}onApply(new File([blob],file.name.replace(/\\.[^.]+$/,"")+(field==="avatar"?"-avatar":"-banner")+".jpg",{type:"image/jpeg",lastModified:Date.now()}))},"image/jpeg",.92);
 }
 return <div className="image-crop-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)onCancel()}}>
  <section className="image-crop-dialog" role="dialog" aria-modal="true" aria-labelledby="image-crop-title">
   <header><div><span>IMAGE POSITION</span><h2 id="image-crop-title">crop {field==="avatar"?"profile picture":"banner"}</h2></div><button type="button" onClick={onCancel} aria-label="Close cropper">×</button></header>
   <p className="image-crop-hint">Drag to reposition. Use the slider to zoom.</p>
   <div className={"image-crop-frame "+(field==="avatar"?"is-avatar":"is-banner")} onPointerDown={e=>{if(!image)return;e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);drag.current={x:e.clientX,y:e.clientY,position:{...position},frame:e.currentTarget}}} onPointerMove={moveImage} onPointerUp={e=>{drag.current=null;if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId)}} onPointerCancel={()=>{drag.current=null}} onLostPointerCapture={()=>{drag.current=null}}>
    <canvas ref={canvasRef} aria-label="Crop preview"/>
    {!image&&<img src={imageUrl} alt="" draggable="false" onLoad={e=>setImage(e.currentTarget)}/>}
   </div>
   <label className="image-crop-zoom">zoom <input type="range" min="1" max="3" step=".01" value={zoom} onChange={e=>setZoom(Number(e.target.value))}/><span>{zoom.toFixed(1)}×</span></label>
   {error&&<p className="image-crop-error">{error}</p>}
   <footer><button type="button" className="image-crop-cancel" onClick={onCancel}>cancel</button><button type="button" className="profile-primary-button" disabled={!image} onClick={apply}>use this crop</button></footer>
  </section>
 </div>
}
export function AccountSettingsPage({initialSection="account",onClose}){
 const navigate=useNavigate(),[section,setSection]=useState(initialSection);
 const [account,setAccount]=useState(null),[loading,setLoading]=useState(true),[savedAccounts,setSavedAccounts]=useState([]),[accountMessage,setAccountMessage]=useState(""),[busy,setBusy]=useState(false),[settingsChanged,setSettingsChanged]=useState(false);
 const storageKey="hrt_saved_accounts_v1";
 useEffect(()=>{
  let active=true;
  try{const saved=JSON.parse(localStorage.getItem(storageKey)||"[]");if(Array.isArray(saved))setSavedAccounts(saved.filter(x=>typeof x==="string"))}catch{}
  if(!isLoggedIn()){navigate("/login/?next=/settings/",{replace:true});return}
  fetch(API_BASE+"/api/auth/me",{credentials:"include",cache:"no-store"})
   .then(async response=>{const data=await response.json();if(!response.ok||!data.account)throw new Error("Please sign in again.");if(active){setAccount(data.account);setSavedAccounts(previous=>{const next=[...new Set([...previous,data.account.username])];localStorage.setItem(storageKey,JSON.stringify(next));return next})}})
   .catch(()=>{localStorage.removeItem(SESSION_KEY);if(active)navigate("/login/?next=/settings/",{replace:true})})
   .finally(()=>{if(active)setLoading(false)});
  return()=>{active=false};
 },[navigate]);
 function persistAccounts(next){setSavedAccounts(next);localStorage.setItem(storageKey,JSON.stringify(next))}
 async function authenticateAndSwitch(username,password){
  setBusy(true);setAccountMessage("Signing in…");
  try{
   const response=await fetch(API_BASE+"/api/auth/login",{method:"POST",headers:{"content-type":"application/json"},credentials:"include",body:JSON.stringify({username:username.trim().replace(/^@/,""),password})});
   const data=await response.json();
   if(!response.ok||!data.account)throw new Error(data.error||"Couldn't sign in to that account.");
   localStorage.setItem(SESSION_KEY,"true");
   const next=[...new Set([...savedAccounts,data.account.username])];persistAccounts(next);
   setAccount(data.account);setAccountMessage("Switched to @"+data.account.username+".");
   if(data.account.must_change_password)navigate("/password/change/");
   else navigate("/settings/");
  }catch(error){setAccountMessage(error.message||"Couldn't sign in.")}finally{setBusy(false)}
 }
 async function addAccount(){
  const username=window.prompt("Username for the account to add:");
  if(!username)return;
  const password=window.prompt("Password for @"+username.replace(/^@/,"")+":");
  if(password===null)return;
  await authenticateAndSwitch(username,password);
 }
 async function switchAccount(username){
  if(username===account?.username)return;
  const password=window.prompt("Enter the password for @"+username+":");
  if(password===null)return;
  await authenticateAndSwitch(username,password);
 }
 async function logout(){try{await fetch(API_BASE+"/api/auth/logout",{method:"POST",credentials:"include"})}finally{localStorage.removeItem(SESSION_KEY);navigate("/@"+(account?.username||"heartgallerie"))}}
 function closeSettings(){if(settingsChanged&&onClose){window.location.reload();return}if(onClose)onClose();else navigate(-1)}
  useEffect(()=>{function closeOnEscape(event){if(event.key==="Escape")closeSettings()}window.addEventListener("keydown",closeOnEscape);return()=>window.removeEventListener("keydown",closeOnEscape)},[onClose,navigate]);
  return <div className="settings-overlay-page account-settings-page" onMouseDown={event=>{if(event.target===event.currentTarget)closeSettings()}}>
   <section className="settings-hub-modal" role="dialog" aria-modal="true" aria-label="Settings">
    <button type="button" className="settings-hub-floating-close" onClick={closeSettings} aria-label="Close settings">×</button>
    <div className="settings-hub-layout">
     <nav className="settings-hub-tabs" aria-label="Settings sections">
      <div className="settings-hub-brand" aria-label="hrt"><span>hrt</span><b>♡</b></div>
      <span className="settings-hub-nav-label">Settings</span>
      <button type="button" className={section==="account"?"active":""} onClick={()=>setSection("account")}><MenuIcon name="settings"/><span><strong>Account</strong></span></button>
      <button type="button" className={section==="profile"?"active":""} onClick={()=>setSection("profile")}><MenuIcon name="profile"/><span><strong>Profile</strong></span></button>
     </nav>
     <div className="settings-hub-content">
    {section==="account"&&<main className="account-settings-shell account-settings-redesign">
    <div className="account-settings-heading"><p>YOUR ACCOUNT</p><h1>Account</h1><span>Manage sign-in, security and your hrt profile.</span></div>
    <section className="account-settings-card account-settings-identity">
     <div className="account-settings-avatar"><MenuIcon name="profile"/></div>
     <div className="account-settings-identity-copy"><small>ACTIVE ACCOUNT</small><strong>{loading?"loading…":"@"+(account?.username||"")}</strong><span>{account?.role==="owner"?"Owner account":"Member account"}</span></div>
     <Link to={"/@"+(account?.username||"heartgallerie")}>View profile <span>↗</span></Link>
    </section>
    <section className="account-settings-group">
     <p className="account-settings-eyebrow">PROFILE</p>
     <button type="button" className="account-settings-item" onClick={()=>setSection("profile")}><span className="account-settings-item-icon"><MenuIcon name="edit"/></span><span><strong>Edit profile</strong><small>Avatar, banner, bio, socials and profile appearance.</small></span><b>›</b></button>
    </section>
    <section className="account-settings-group">
     <p className="account-settings-eyebrow">ACCOUNT DETAILS</p>
     <div className="account-settings-item account-settings-static"><span className="account-settings-item-icon"><MenuIcon name="profile"/></span><span><strong>Email address</strong><small>Email linking and verification are not available yet.</small></span><b className="account-settings-soon">SOON</b></div>
     <div className="account-settings-item account-settings-static"><span className="account-settings-item-icon"><MenuIcon name="edit"/></span><span><strong>Username</strong><small>@{account?.username||"username"} · Username changes are currently disabled.</small></span><b className="account-settings-soon">LOCKED</b></div>
    </section>
    <section className="account-settings-group">
     <p className="account-settings-eyebrow">PASSWORD & SECURITY</p>
     <Link className="account-settings-item" to="/password/change/"><span className="account-settings-item-icon"><MenuIcon name="settings"/></span><span><strong>Change password</strong><small>Update the password you use to sign in.</small></span><b>›</b></Link>
    </section>
    <section className="account-settings-group account-switcher-group">
     <p className="account-settings-eyebrow">ACCOUNT SWITCHER</p>
     <div className="account-switcher-list">
      {savedAccounts.map(username=><div className={"account-switcher-row"+(username===account?.username?" is-current":"")} key={username}><span className="account-switcher-avatar"><MenuIcon name="profile"/></span><span className="account-switcher-name"><strong>@{username}</strong><small>{username===account?.username?"Currently signed in":"Saved on this device"}</small></span>{username===account?.username?<b className="account-switcher-current">CURRENT</b>:<button type="button" disabled={busy} onClick={()=>switchAccount(username)}>Switch</button>}</div>)}
     </div>
     <button className="account-switcher-add" type="button" disabled={busy} onClick={addAccount}><span>＋</span> Add an account</button>
     <p className="account-switcher-note">Only usernames are saved here. Passwords are never stored; you’ll enter the password whenever you switch accounts. This list is local to this browser.</p>
     {accountMessage&&<p className="account-settings-feedback" role="status">{accountMessage}</p>}
    </section>
    <section className="account-settings-group account-danger-group">
     <p className="account-settings-eyebrow">DANGER ZONE</p>
     <div className="account-settings-item account-settings-static"><span className="account-settings-item-icon"><MenuIcon name="logout"/></span><span><strong>Delete account</strong><small>Permanent account deletion is not available yet.</small></span><b className="account-settings-soon">UNAVAILABLE</b></div>
    </section>
    <div className="account-settings-footer"><button type="button" onClick={logout}>Log out <MenuIcon name="logout"/></button></div>
   </main>}
   {section==="profile"&&<SettingsPage embedded onSaved={()=>setSettingsChanged(true)}/>}
     </div>
    </div>
   </section>
  </div>

}

export function SettingsPage({embedded=false,onSaved}){
 const navigate=useNavigate(),[profile,setProfile]=useState(defaults),[accountUsername,setAccountUsername]=useState(""),[files,setFiles]=useState({}),[previews,setPreviews]=useState({}),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[frameSearch,setFrameSearch]=useState(""),[cropRequest,setCropRequest]=useState(null),[socialModal,setSocialModal]=useState(null);
 const savedAvatar=useImage(profile.avatar),savedBanner=useImage(profile.banner),savedFrame=useImage(profile.avatar_frame),savedNoteMedia=useImage(profile.note_media);
 useEffect(()=>{let active=true;if(!isLoggedIn()){navigate("/login/?next=/settings/profile/",{replace:true});return}fetch(API_BASE + "/api/auth/me",{credentials:"include",cache:"no-store"}).then(async response=>{const data=await response.json();if(!response.ok||!data.account)throw new Error("Please log in again.");if(active){setProfile({...data.account.profile,layout:"wide"});setAccountUsername(data.account.username)}}).catch(()=>{localStorage.removeItem(SESSION_KEY);if(active)navigate("/login/?next=/settings/profile/",{replace:true})});return()=>{active=false}},[navigate]);
 useEffect(()=>()=>Object.values(previews).forEach(URL.revokeObjectURL),[previews]);
 function change(field,value){setProfile(p=>({...p,[field]:value}))}
 function choose(field,file){if(!file)return;if(!["image/jpeg","image/png","image/webp","image/gif"].includes(file.type)){setMessage("Use a JPG, PNG, WebP or GIF image.");return}if(file.size>5*1024*1024){setMessage("That image is larger than 5 MB.");return}if(["avatar","banner"].includes(field)&&file.type!=="image/gif"){setCropRequest({field,file});setMessage("");return}applyImage(field,file)}
  function applyImage(field,file){setFiles(p=>({...p,[field]:file}));if(["avatar","banner","avatar_frame","note_media"].includes(field)){const url=URL.createObjectURL(file);setPreviews(p=>{if(p[field])URL.revokeObjectURL(p[field]);return {...p,[field]:url}})}setCropRequest(null);setMessage("")}
  function removeNoteImage(){setFiles(p=>{const next={...p};delete next.note_media;return next});setPreviews(p=>{if(p.note_media)URL.revokeObjectURL(p.note_media);const next={...p};delete next.note_media;return next});change("note_media","");setMessage("")}
 function selectFrame(value){setFiles(p=>{const next={...p};delete next.avatar_frame;return next});setPreviews(p=>{if(p.avatar_frame)URL.revokeObjectURL(p.avatar_frame);const next={...p};delete next.avatar_frame;return next});change("avatar_frame",value)}
 const previewAvatar=previews.avatar||savedAvatar,previewBanner=previews.banner||savedBanner,previewFrame=previews.avatar_frame||savedFrame,previewNoteMedia=previews.note_media||savedNoteMedia;
 async function submit(e){e.preventDefault();setBusy(true);setMessage("saving your profile…");try{const next={...profile,layout:"wide"};for(const [field,file] of Object.entries(files)){const form=new FormData();form.append("file",file);form.append("kind",field);const upload=await fetch(API_BASE + "/api/media",{method:"POST",body:form,credentials:"include"});const uploaded=await upload.json();if(!upload.ok)throw new Error(uploaded.error||"Couldn't upload image.");next[field]=uploaded.url}const response=await fetch(API_BASE + "/api/profile",{method:"PATCH",headers:{"content-type":"application/json"},credentials:"include",body:JSON.stringify({profile:next})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Couldn't save profile.");setProfile(data.account.profile);setFiles({});setMessage("saved!");if(embedded)onSaved?.();else navigate("/@"+accountUsername)}catch(err){setMessage(err.message||"Couldn't save your profile.")}finally{setBusy(false)}}
 async function logout(){try{await fetch(API_BASE + "/api/auth/logout",{method:"POST",credentials:"include"})}finally{localStorage.removeItem(SESSION_KEY);navigate("/@"+accountUsername)}}
 return (
  <div className={embedded?"settings-profile-embedded":"settings-overlay-page"}>
    {!embedded&&<div className="settings-profile-backdrop" aria-hidden="true"><PublicProfilePage/></div>}
    <div className={"profile-page settings-page settings-modal-layer"+(embedded?" is-embedded":"")}>
      {!embedded&&<AccountHeader label="profile settings">
        <Link className="profile-header-link" to={"/@"+accountUsername}>view profile ↗</Link>
        <button className="profile-header-link profile-logout" type="button" onClick={logout}>log out</button>
      </AccountHeader>}
      <main className="settings-shell">
        <div className="settings-heading">
          <h1>edit profile</h1>
        </div>
        <form className="profile-editor" onSubmit={submit}>
          <section className="editor-section editor-preview-section">
            <div className="editor-section-heading">
              <span>preview</span>
              <div><h2>your profile</h2><p>Changes appear here as you edit.</p></div>
            </div>
            <div className="editor-profile-preview memento-profile-page">
              <div className={"profile-view profile-layout-wide"+" profile-avatar-shape-"+(["circle","square","rounded"].includes(profile.avatar_shape)?profile.avatar_shape:"circle")+" "+(!previewBanner?"profile-has-no-banner":"")}>
                <div className="preview-banner-wrap">
                  <div className={"profile-banner "+(profile.banner_fade?"profile-banner-fade":"")} style={previewBanner?{backgroundImage:"url("+JSON.stringify(previewBanner)+")"}:undefined}/>
                  <label className="preview-pencil preview-banner-pencil" title="Change banner" aria-label="Change banner"><ProfileGlyph type="edit"/><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={e=>{choose("banner",e.target.files?.[0]);e.target.value="";}}/></label>
                </div>
                <div className={"profile-main "+(!previewBanner?"profile-no-banner":"")}>
                  <div className="profile-heading-row">
                    <div className="profile-avatar-stack">
                      <ProfileStatusBubble note={profile.note} media={previewNoteMedia} color={profile.note_color||"#000000"}/><div className="profile-avatar">
                        {previewAvatar?<img src={previewAvatar} alt="Profile picture preview"/>:(profile.display_name||"heartgallerie").trim().slice(0,1).toUpperCase()}
                      </div>
                      {previewFrame&&(profile.avatar_shape||"circle")==="circle"&&<AnimatedAvatarFrame src={previewFrame} continuous/>}
                      <label className="preview-pencil preview-avatar-pencil" title="Change profile picture" aria-label="Change profile picture"><ProfileGlyph type="edit"/><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={e=>{choose("avatar",e.target.files?.[0]);e.target.value="";}}/></label>
                    </div>
                  </div>
                  <div className="profile-fields">
                    <div className="profile-name-row">
                      <strong className="profile-name-display">
                        <PopoText value={profile.display_name||"heartgallerie"}/>
                        {profile.show_owner_badge!==false&&<svg className="profile-owner-crown" viewBox="0 0 24 24" role="img" aria-label="Owner"><path d="M3 7.5 7.4 11l4.6-7 4.6 7L21 7.5l-2 11H5l-2-11Z" fill="#f6bd3c" stroke="#ffd978" strokeWidth="1.1" strokeLinejoin="round"/><path d="M5.2 21h13.6" stroke="#e7a52c" strokeWidth="1.8" strokeLinecap="round"/></svg>}
                        {profile.show_verified_badge!==false&&<svg className="profile-verified-badge" viewBox="0 0 24 24" aria-label="Verified profile"><path d="M12 21s-8.5-5.2-8.5-11.3A4.7 4.7 0 0 1 12 6.8a4.7 4.7 0 0 1 8.5 2.9C20.5 15.8 12 21 12 21Z" fill="#ef334f"/><path d="m8.4 12.2 2.2 2.2 5-5" fill="none" stroke="#fff" strokeWidth="1.9"/></svg>}
                        {profile.show_hellokitty_badge!==false&&<img className="profile-hellokitty-badge" src="https://raw.githubusercontent.com/heartgallerie/memento/web-prototype/custom-emojis/hello-kitty-fbnujaer33.png" alt="Hello Kitty"/>}
                      </strong>
                      <button type="button" className="preview-pencil preview-name-pencil" title="Edit display name" aria-label="Edit display name" onClick={()=>document.getElementById("profile-display-name-input")?.focus()}><ProfileGlyph type="edit"/></button>
                    </div>
                    <span className="profile-handle-display">@{accountUsername||"…"}</span><p className="profile-bio"><PopoText value={profile.bio}/></p>{(profile.location||profile.occupation)&&<div className={"profile-meta"+(profile.meta_style==="pills"?" profile-meta-pills":"")}>{profile.occupation&&<span><ProfileGlyph type="occupation"/>{profile.occupation}</span>}{profile.location&&<span><ProfileGlyph type="location"/>{profile.location}</span>}</div>}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="editor-section">
            <div className="editor-section-heading"><span>01</span><div><h2>the basics</h2><p>Your name and the details people see first.</p></div></div>
            {textFields.slice(0,5).map(([field,label,type,placeholder])=><label key={field}>{label}<PopoInput as={type==="textarea"?"textarea":"input"} rows={3} id={field==="display_name"?"profile-display-name-input":undefined} value={profile[field]||""} maxLength={field==="bio"?1200:100} placeholder={placeholder} onChange={e=>change(field,e.target.value)}/></label>)}
          </section>

          <section className="editor-section">
            <div className="editor-section-heading"><span>02</span><div><h2>appearance</h2><p>Your profile picture, banner and layout.</p></div></div>
            <details className="editor-advanced">
              <summary><span><strong>Advanced</strong><small>Profile picture shape, banner fade and badges</small></span><b>＋</b></summary>
              <div className="editor-advanced-content">
                <label>occupation & location display<select value={profile.meta_style||"classic"} onChange={e=>change("meta_style",e.target.value)}><option value="classic">classic</option><option value="pills">pills</option></select><small>Choose how your occupation and location appear beneath your bio.</small></label>
                <div className="avatar-shape-control">
                  <span className="avatar-shape-label">profile picture shape</span>
                  <div className="avatar-shape-options" role="group" aria-label="Profile picture shape">
                    {[[ "circle","Circle" ],[ "square","Square" ],[ "rounded","Rounded square" ]].map(([value,label])=><button type="button" key={value} className={(profile.avatar_shape||"circle")===value?"selected":""} aria-pressed={(profile.avatar_shape||"circle")===value} onClick={()=>change("avatar_shape",value)}><span className={"avatar-shape-swatch avatar-shape-swatch-"+value}/><span>{label}</span></button>)}
                  </div>
                  <small>Avatar frames are available with the circular shape only.</small>
                </div>
                <label>banner bottom effect<select value={profile.banner_fade?"fade":"none"} onChange={e=>change("banner_fade",e.target.value==="fade")}><option value="none">no fade (current)</option><option value="fade">fade into page</option></select><small>Blend the bottom edge of your banner into the page.</small></label>
                <div className="profile-badge-toggles">
                  <p>badges</p>
                  <label><input type="checkbox" checked={profile.show_owner_badge!==false} onChange={e=>change("show_owner_badge",e.target.checked)}/> Owner</label>
                  <label><input type="checkbox" checked={profile.show_verified_badge!==false} onChange={e=>change("show_verified_badge",e.target.checked)}/> Verified profile</label>
                  <label><input type="checkbox" checked={profile.show_hellokitty_badge!==false} onChange={e=>change("show_hellokitty_badge",e.target.checked)}/> Hello Kitty</label>
                </div>
              </div>
            </details>
            <label>upload a custom avatar frame<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={e=>choose("avatar_frame",e.target.files?.[0])}/><small>Optional transparent image · max 5 MB</small></label>
            <div className="avatar-frame-picker">
              <div className="avatar-frame-picker-heading"><strong>memento frame collection</strong><span>{AVATAR_FRAMES.length} frames</span></div>
              <PopoInput className="avatar-frame-search" type="search" value={frameSearch} placeholder="search frames…" onChange={e=>setFrameSearch(e.target.value)}/>
              <div className="avatar-frame-grid">
                <button type="button" className={!profile.avatar_frame?"selected":""} onClick={()=>selectFrame("")}><span className="avatar-frame-none">×</span><small>no frame</small></button>
                {AVATAR_FRAMES.filter(name=>name.replace(/\.png$/i,"").replace(/_/g," ").includes(frameSearch.trim().toLowerCase())).map(name=>{const src=AVATAR_FRAME_BASE+name;return <button type="button" key={name} className={profile.avatar_frame===src?"selected":""} aria-pressed={profile.avatar_frame===src} onClick={()=>selectFrame(src)}><img src={src} alt="" loading="lazy"/><small>{name.replace(/\.png$/i,"").replace(/_/g," ")}</small></button>})}
              </div>
            </div>
            <label className="profile-layout-locked">profile layout<select value="wide" disabled aria-disabled="true"><option value="wide">wide</option><option value="classic" disabled>classic</option><option value="minimal" disabled>minimal</option></select><small>Wide layout is now the standard for every profile.</small></label>
          </section>

          <section className="editor-section">
            <div className="editor-section-heading"><span>03</span><div><h2>note</h2><p>A little thought beside your picture.</p></div></div>
            <label>note bubble<textarea rows="2" maxLength={80} value={profile.note} onChange={e=>change("note",e.target.value)}/><small>Up to 80 characters.</small></label>
            <div className="profile-color-field"><span>note bubble colour</span><ColorPicker className="bubble-color-picker" value={profile.note_color||"#000000"} onChange={color=>change("note_color",color.toString("hex"))}><ColorPicker.Trigger><ColorSwatch/><Label>{(profile.note_color||"#000000").toUpperCase()}</Label></ColorPicker.Trigger><ColorPicker.Popover><ColorArea colorSpace="hsb" xChannel="saturation" yChannel="brightness"><ColorArea.Thumb/></ColorArea><ColorSlider channel="hue" colorSpace="hsb"><ColorSlider.Track><ColorSlider.Thumb/></ColorSlider.Track></ColorSlider></ColorPicker.Popover></ColorPicker></div>
            <div className="note-image-editor">
               <div className="note-image-editor-heading"><strong>note image</strong><small>Optional · JPG, PNG, WebP or GIF · max 5 MB</small></div>
               {previewNoteMedia?<div className="note-image-current"><img src={previewNoteMedia} alt="Current note image preview"/><div><span>{previews.note_media?"new image selected":"currently on your profile"}</span><button type="button" className="note-image-remove" onClick={removeNoteImage}>remove image</button></div></div>:<p className="note-image-empty">No image added to your note.</p>}
               <label className="note-image-choose">{previewNoteMedia?"replace image":"choose image"}<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={e=>{choose("note_media",e.target.files?.[0]);e.target.value="";}}/></label>
             </div>
          </section>

          <section className="editor-section">
            <div className="editor-section-heading"><span>04</span><div><h2>elsewhere & extras</h2><p>Links and little facts for visitors to discover.</p></div></div>
            {textFields.slice(5).filter(([field])=>field!=="socials").map(([field,label,type,placeholder])=><label key={field}>{label}<small>One per line: label | answer</small><textarea rows="4" value={profile[field]||""} placeholder={placeholder} onChange={e=>change(field,e.target.value)}/></label>)}
            <div className="profile-social-editor">
              <div className="profile-social-editor-heading"><div><strong>social links</strong><small>Add, edit or remove the links shown as branded cards on your profile.</small></div><button type="button" onClick={()=>setSocialModal({mode:"add",index:-1,draft:{network:"instagram",title:"",handle:"",url:""},autoTitle:true})}>＋ add link</button></div>
              <div className="profile-social-manage-grid">
                {parseSocialEntries(profile.socials).map((social,index)=><div className={"profile-social-manage-card "+social.network+"-card"} key={index}>
                  <span className="profile-social-brand-row"><span className="profile-social-logo"><SocialPlatformIcon network={social.network}/></span><button type="button" className="profile-social-edit-pencil" aria-label={"Edit "+social.title} title={"Edit "+social.title} onClick={()=>setSocialModal({mode:"edit",index,draft:{...social},autoTitle:false})}><ProfileGlyph type="edit"/></button></span>
                  <span className="profile-social-card-copy"><strong>{social.title}</strong>{social.handle&&<b>{social.handle}</b>}</span>
                </div>)}
              </div>
              {!parseSocialEntries(profile.socials).length&&<p className="profile-social-editor-empty">No social links yet. Add one to show a branded card on your profile.</p>}
            </div>
          </section>
          <div className="editor-save-row"><p className="form-message" role="status">{message}</p><button className="profile-primary-button" type="submit" disabled={busy}>save changes</button></div>
        </form>
      </main>
      {!embedded&&<AccountFooter/>}
      {socialModal&&<div className="profile-social-modal-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setSocialModal(null)}}><section className="profile-social-modal" role="dialog" aria-modal="true" aria-labelledby="profile-social-modal-title">
        <button type="button" className="profile-social-modal-close" aria-label="Close" onClick={()=>setSocialModal(null)}>×</button>
        <p className="profile-social-modal-eyebrow">{socialModal.mode==="add"?"NEW SOCIAL LINK":"EDIT SOCIAL LINK"}</p><h2 id="profile-social-modal-title">{socialModal.mode==="add"?"add a social link":"edit social link"}</h2>
        <div className="profile-social-editor-fields">
          <label>platform<SocialPlatformSelect value={socialModal.draft.network} onChange={network=>setSocialModal(current=>{const previous=SOCIAL_NETWORKS.find(([key])=>key===current.draft.network)?.[1]||"";const nextLabel=SOCIAL_NETWORKS.find(([key])=>key===network)?.[1]||"";return {...current,draft:{...current.draft,network,title:(!current.draft.title||current.draft.title===previous)?nextLabel:current.draft.title,url:socialUrlFromHandle(network,current.draft.handle)||current.draft.url}}})}/></label>
          <label>display name<input value={socialModal.draft.title} maxLength={60} placeholder="e.g. heartgallerie" onChange={event=>setSocialModal(current=>({...current,draft:{...current.draft,title:event.target.value}}))}/></label>
          <label>handle <span>(optional)</span><input value={socialModal.draft.handle} maxLength={80} placeholder="@username" onChange={event=>setSocialModal(current=>({...current,draft:{...current.draft,handle:event.target.value,url:socialUrlFromHandle(current.draft.network,event.target.value)||current.draft.url}}))}/></label>
          <label className="profile-social-editor-url">URL<input type="url" value={socialModal.draft.url} placeholder="https://…" onChange={event=>setSocialModal(current=>({...current,draft:{...current.draft,url:event.target.value}}))}/></label>
        </div>
        <div className="profile-social-modal-actions">
          {socialModal.mode==="edit"&&<button type="button" className="profile-social-remove" onClick={()=>{change("socials",serializeSocialEntries(parseSocialEntries(profile.socials).filter((_,index)=>index!==socialModal.index)));setSocialModal(null)}}>remove link</button>}
          <span/>
          <button type="button" className="profile-social-modal-cancel" onClick={()=>setSocialModal(null)}>cancel</button>
          <button type="button" className="profile-primary-button" onClick={()=>{const entries=parseSocialEntries(profile.socials);if(socialModal.mode==="add")entries.push(socialModal.draft);else entries[socialModal.index]=socialModal.draft;change("socials",serializeSocialEntries(entries));setSocialModal(null)}}>save link</button>
        </div>
      </section></div>}
      {cropRequest&&<ImageCropDialog file={cropRequest.file} field={cropRequest.field} onCancel={()=>setCropRequest(null)} onApply={file=>applyImage(cropRequest.field,file)}/>}
    </div>
  </div>
 );

}