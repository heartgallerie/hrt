(()=>{
  const DB_NAME="hrt-file-share-demo",STORE="shares",SHARE_ID="hrt-demo";
  const $=id=>document.getElementById(id);
  const formatSize=n=>{if(!n)return "0 B";const units=["B","KB","MB","GB"];let i=0,v=n;while(v>=1024&&i<units.length-1){v/=1024;i++}return (i?v.toFixed(v>=10?1:2):v)+" "+units[i]};
  const openDB=()=>new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE,{keyPath:"id"})};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});
  const getShare=async()=>{const db=await openDB();return new Promise((resolve,reject)=>{const r=db.transaction(STORE).objectStore(STORE).get(SHARE_ID);r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>reject(r.error)})};
  const putShare=async value=>{const db=await openDB();return new Promise((resolve,reject)=>{const r=db.transaction(STORE,"readwrite").objectStore(STORE).put(value);r.onsuccess=()=>resolve();r.onerror=()=>reject(r.error)})};
  const deleteShare=async()=>{const db=await openDB();return new Promise((resolve,reject)=>{const r=db.transaction(STORE,"readwrite").objectStore(STORE).delete(SHARE_ID);r.onsuccess=()=>resolve();r.onerror=()=>reject(r.error)})};
  let current=null,unlocked=false;
  function unavailable(title,message){$("receiver-title").textContent=title;$("receiver-subtitle").textContent=message;$("receiver-file").hidden=true;$("download-file").hidden=true;$("password-form").hidden=true;$("receiver-expiry").textContent=""}
  async function load(){try{current=await getShare()}catch{unavailable("couldn't open this share.","This browser could not access the demo file store.");return}
    if(!current){unavailable("this link is empty.","There isn't a file attached to this demo link yet.");return}
    if(current.expiresAt<=Date.now()){await deleteShare();unavailable("this link has expired.","The temporary share has reached its expiry date.");return}
    if(current.revoked){unavailable("this link was revoked.","The person who shared this file has removed access.");return}
    $("receiver-title").textContent="your file is waiting.";
    $("receiver-subtitle").textContent="someone shared a file with you.";
    $("receiver-file").hidden=false;$("receiver-name").textContent=current.file.name;$("receiver-size").textContent=formatSize(current.file.size);
    $("receiver-expiry").textContent="Available until "+new Date(current.expiresAt).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"});
    if(current.password){$("password-form").hidden=false;$("download-file").hidden=true}else{unlocked=true;$("download-file").hidden=false}
  }
  $("password-form").addEventListener("submit",e=>{e.preventDefault();if($("receiver-password").value===current?.password){unlocked=true;$("password-form").hidden=true;$("download-file").hidden=false;$("password-feedback").textContent="Access granted."}else{$("password-feedback").textContent="That password doesn't match. Try again."}});
  $("download-file").addEventListener("click",async()=>{
    if(!current||!unlocked)return;
    const url=URL.createObjectURL(current.file);const a=document.createElement("a");a.href=url;a.download=current.file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
    current.downloads=(current.downloads||0)+1;current.lastDownloadAt=Date.now();
    const deleteAfter=current.deleteAfter,notify=!!current.notifyEmail;
    if(deleteAfter){current.file=null;current.revoked=true;await putShare(current);unavailable("download started.","This one-time link has now been used and revoked.");}
    else{await putShare(current);$("receiver-subtitle").textContent="download started — enjoy your file.";$("receiver-expiry").textContent="Downloads recorded: "+current.downloads;}
    if(notify){$("receiver-expiry").textContent+=" · download notification simulated for the sender."}
  });
  load();
})();