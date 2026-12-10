import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { UnifiedHeader } from "./Account.jsx";

const API = "https://hrt.anziolangeveldtiscool.workers.dev";
const FOLDER_KEY = "hrt_stash_folders_v1";
const DB_NAME = "hrt-stash-local";
const STORE = "tracks";

function readFolders(){try{const value=JSON.parse(localStorage.getItem(FOLDER_KEY)||"[]");return Array.isArray(value)?value:[]}catch{return []}}
function writeFolders(value){localStorage.setItem(FOLDER_KEY,JSON.stringify(value))}
function makeSlug(value){return String(value||"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,48)||"folder"}
function openStashDb(){return new Promise((resolve,reject)=>{const request=indexedDB.open(DB_NAME,1);request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(STORE))request.result.createObjectStore(STORE,{keyPath:"id"})};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)})}
async function getTracks(folderId){const db=await openStashDb();return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readonly"),request=tx.objectStore(STORE).getAll();request.onsuccess=()=>resolve(request.result.filter(item=>item.folder_id===folderId).sort((a,b)=>b.created_at-a.created_at));request.onerror=()=>reject(request.error);tx.oncomplete=()=>db.close()})}
async function putTrack(track){const db=await openStashDb();return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).put(track);tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>{db.close();reject(tx.error)}})}
async function removeTrack(id){const db=await openStashDb();return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite");tx.objectStore(STORE).delete(id);tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>{db.close();reject(tx.error)}})}
async function removeFolderTracks(folderId){const db=await openStashDb();return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,"readwrite"),store=tx.objectStore(STORE),request=store.getAll();request.onsuccess=()=>request.result.filter(item=>item.folder_id===folderId).forEach(item=>store.delete(item.id));tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>{db.close();reject(tx.error)}})}
function formatSize(bytes){if(bytes<1024*1024)return (bytes/1024).toFixed(0)+" KB";return (bytes/(1024*1024)).toFixed(1)+" MB"}

export function StashPage(){
 const username=useParams().username||"heartgallerie",location=useLocation(),navigate=useNavigate();
 const [access,setAccess]=useState("checking"),[folders,setFolders]=useState(()=>readFolders()),[folderName,setFolderName]=useState(""),[tracks,setTracks]=useState([]),[message,setMessage]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false),[refresh,setRefresh]=useState(0);
 const folderSlug=decodeURIComponent(location.pathname.split("/stash/")[1]||"").replace(/\/+$/,"");
 const activeFolder=useMemo(()=>folders.find(folder=>folder.slug===folderSlug),[folders,folderSlug]);

 useEffect(()=>{let active=true;if(String(username||"").toLowerCase()!=="heartgallerie"){setAccess("denied");return()=>{active=false}}fetch(API+"/api/auth/me",{credentials:"include",cache:"no-store"}).then(async response=>{const result=await response.json();if(!response.ok||result.account?.role!=="owner"||String(result.account?.username||"").toLowerCase()!=="heartgallerie")throw new Error("Owner access required");if(active)setAccess("allowed")}).catch(()=>{if(active)setAccess("denied")});return()=>{active=false}},[username]);
 useEffect(()=>{writeFolders(folders)},[folders]);
 useEffect(()=>{let active=true,urls=[];if(access!=="allowed"||!activeFolder){setTracks([]);return()=>{active=false}}getTracks(activeFolder.id).then(items=>{if(!active)return;setTracks(items.map(item=>{const url=URL.createObjectURL(item.blob);urls.push(url);return {...item,url}}))}).catch(err=>{if(active)setError(err.message||"Couldn't read local audio files.")});return()=>{active=false;urls.forEach(url=>URL.revokeObjectURL(url))}},[access,activeFolder,refresh]);

 function createFolder(event){event.preventDefault();const name=folderName.trim();if(!name)return;const base=makeSlug(name);let slug=base,index=2;while(folders.some(folder=>folder.slug===slug))slug=base+"-"+index++;const folder={id:crypto.randomUUID(),name,slug,created_at:Date.now()};setFolders(current=>[...current,folder]);setFolderName("");setMessage("Folder created.");navigate("/@heartgallerie/stash/"+encodeURIComponent(slug)+"/")}
 async function uploadFiles(event){const files=Array.from(event.target.files||[]);event.target.value="";if(!files.length||!activeFolder)return;setBusy(true);setError("");setMessage("");try{let saved=0;for(const file of files){if(!file.type.startsWith("audio/"))continue;await putTrack({id:crypto.randomUUID(),folder_id:activeFolder.id,name:file.name,type:file.type,size:file.size,created_at:Date.now(),blob:file});saved++}setRefresh(value=>value+1);setMessage(saved?saved+" audio file"+(saved===1?"":"s")+" saved in this browser.":"No supported audio files were selected.")}catch(err){setError(err.name==="QuotaExceededError"?"This browser is out of storage space.":"Couldn't save these files locally.")}finally{setBusy(false)}}
 async function deleteFolder(){if(!activeFolder||!window.confirm("Delete “"+activeFolder.name+"” and all audio inside it?"))return;setBusy(true);try{await removeFolderTracks(activeFolder.id);setFolders(current=>current.filter(folder=>folder.id!==activeFolder.id));navigate("/@heartgallerie/stash/");setMessage("Folder deleted.")}catch{setError("Couldn't delete this folder.")}finally{setBusy(false)}}
 async function deleteAudio(track){if(!window.confirm("Delete “"+track.name+"” from this browser?"))return;try{await removeTrack(track.id);setRefresh(value=>value+1);setMessage("Audio deleted.")}catch{setError("Couldn't delete this audio file.")}}

 if(access==="checking")return <><UnifiedHeader crumbs={[{label:"heartgallerie",to:"/@heartgallerie"},{label:"stash"}]}/><main className="stash-access-denied"><p>checking owner access…</p></main></>;
 if(access!=="allowed")return <><UnifiedHeader crumbs={[{label:"heartgallerie",to:"/@heartgallerie"},{label:"stash"}]}/><main className="stash-access-denied"><h1>private stash ♡</h1><p>This page is only available to the owner account.</p></main></>;

 return <div className="stash-page">
  <UnifiedHeader crumbs={[{label:"heartgallerie",to:"/@heartgallerie"},{label:"stash",to:"/@heartgallerie/stash/"},...(activeFolder?[{label:activeFolder.name}]:[])]}/>
  <main className="stash-shell">
   <header className="stash-heading"><div><p className="eyebrow">PERSONAL LIBRARY / OWNER ONLY</p><h1>stash<span> ♡</span></h1><p>your own little corner for audio and project bits.</p><span className="stash-local-note"><i/> stored locally in this browser</span></div></header>
   {!folderSlug?<>
    <form className="stash-create-form" onSubmit={createFolder}><input aria-label="Folder name" placeholder="new folder name…" value={folderName} onChange={event=>setFolderName(event.target.value)} maxLength={60}/><button className="stash-action-button" type="submit" disabled={!folderName.trim()}>＋ create folder</button></form>
    {folders.length?<section className="stash-folder-grid" aria-label="Stash folders">{folders.map(folder=><Link className="stash-folder-card" to={"/@heartgallerie/stash/"+encodeURIComponent(folder.slug)+"/"} key={folder.id}><span className="stash-folder-icon">▤</span><span className="stash-folder-copy"><strong>{folder.name}</strong><small>/{folder.slug}</small></span><span className="stash-folder-arrow">↗</span></Link>)}</section>:<div className="stash-empty"><strong>nothing in here yet.</strong><p>Create a folder to start organising your audio.</p></div>}
   </>:activeFolder?<>
    <Link className="stash-back" to="/@heartgallerie/stash/">← all folders</Link>
    <div className="stash-folder-toolbar"><h2>▤ {activeFolder.name}</h2><div><label className="stash-action-button" style={{cursor:busy?"wait":"pointer"}}>＋ add audio<input type="file" accept="audio/*" multiple hidden disabled={busy} onChange={uploadFiles}/></label> <button className="stash-action-button" type="button" disabled={busy} onClick={deleteFolder}>delete folder</button></div></div>
    {tracks.length?<section className="stash-track-list" aria-label="Audio files">{tracks.map(track=><article className="stash-track-card" key={track.id}><div className="stash-track-main"><strong className="stash-track-title">{track.name}</strong><span className="stash-track-meta">{formatSize(track.size)} · {track.type||"audio file"}</span><audio controls preload="none" src={track.url}/></div><div className="stash-track-actions"><a href={track.url} download={track.name} aria-label={"Download "+track.name}>↓</a><button type="button" aria-label={"Delete "+track.name} onClick={()=>deleteAudio(track)}>×</button></div></article>)}</section>:<div className="stash-empty"><strong>this folder is empty.</strong><p>Add audio files to keep them here in this browser.</p></div>}
   </>:<div className="stash-empty"><strong>folder not found.</strong><p>This folder may have been deleted or its local data was cleared.</p><Link className="stash-back" to="/@heartgallerie/stash/">← back to stash</Link></div>}
   {(message||error)&&<p className={"stash-message"+(error?" error":"")} role="status">{error||message}</p>}
  </main>
 </div>;
}
