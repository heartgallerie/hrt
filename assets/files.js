(()=>{
  const DB_NAME="hrt-file-share-demo", STORE="shares", SHARE_ID="hrt-demo", SHARE_PATH="/file/s/hrt-demo/";
  const LIMIT=100*1024*1024, STORAGE_LIMIT=1024*1024*1024;
  const $=id=>document.getElementById(id);
  const formatSize=n=>{if(!n)return "0 B";const units=["B","KB","MB","GB"];let i=0,v=n;while(v>=1024&&i<units.length-1){v/=1024;i++}return (i?v.toFixed(v>=10?1:2):v)+" "+units[i]};
  const openDB=()=>new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,1);req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE,{keyPath:"id"})};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)});
  const getShare=async()=>{const db=await openDB();return new Promise((resolve,reject)=>{const r=db.transaction(STORE).objectStore(STORE).get(SHARE_ID);r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>reject(r.error)})};
  const putShare=async value=>{const db=await openDB();return new Promise((resolve,reject)=>{const r=db.transaction(STORE,"readwrite").objectStore(STORE).put(value);r.onsuccess=()=>resolve();r.onerror=()=>reject(r.error)})};
  const deleteShare=async()=>{const db=await openDB();return new Promise((resolve,reject)=>{const r=db.transaction(STORE,"readwrite").objectStore(STORE).delete(SHARE_ID);r.onsuccess=()=>resolve();r.onerror=()=>reject(r.error)})};
  let selectedFile=null,expiry=3;
  const input=$("file-input"),drop=$("drop-zone"),create=$("create-share");
  function chooseFile(file){if(!file)return;if(file.size>LIMIT){$("upload-feedback").textContent="That file is over the 100 MB demo limit.";return}selectedFile=file;$("selected-file").hidden=false;$("selected-file-name").textContent=file.name;$("selected-file-size").textContent=formatSize(file.size);drop.hidden=true;create.disabled=false;$("upload-feedback").textContent="Ready when you are."}
  function clearSelection(){selectedFile=null;input.value="";$("selected-file").hidden=true;drop.hidden=false;create.disabled=true;$("upload-feedback").textContent="Choose a file to get started."}
  input.addEventListener("change",()=>chooseFile(input.files[0]));
  $("remove-file").addEventListener("click",clearSelection);
  drop.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();input.click()}});
  ["dragenter","dragover"].forEach(type=>drop.addEventListener(type,e=>{e.preventDefault();drop.classList.add("is-dragging")}));
  ["dragleave","drop"].forEach(type=>drop.addEventListener(type,e=>{e.preventDefault();drop.classList.remove("is-dragging")}));
  drop.addEventListener("drop",e=>chooseFile(e.dataTransfer.files[0]));
  document.querySelectorAll("[data-expiry]").forEach(btn=>btn.addEventListener("click",()=>{expiry=Number(btn.dataset.expiry);document.querySelectorAll("[data-expiry]").forEach(b=>{const active=b===btn;b.classList.toggle("is-selected",active);b.setAttribute("aria-pressed",String(active))})}));
  $("password-enabled").addEventListener("change",e=>$("password-field").hidden=!e.target.checked);
  $("email-enabled").addEventListener("change",e=>$("email-field").hidden=!e.target.checked);
  const expiryLabel=share=>new Date(share.expiresAt).toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"});
  function addActivity(title,detail){const wrap=$("activity-content");const empty=wrap.querySelector(".activity-empty");if(empty)empty.remove();const item=document.createElement("div");item.className="activity-item";const dot=document.createElement("i");dot.className="activity-dot";const body=document.createElement("div");const strong=document.createElement("strong");strong.textContent=title;const span=document.createElement("span");span.textContent=detail;body.append(strong,span);item.append(dot,body);wrap.prepend(item)}
  async function refresh(){
    const share=await getShare().catch(()=>null),active=share&&share.expiresAt>Date.now()&&!share.revoked;
    $("storage-used").textContent=active?formatSize(share.file.size):"0 B";
    $("storage-bar").style.width=active?Math.min(100,share.file.size/STORAGE_LIMIT*100)+"%":"0%";
    $("storage-percent").textContent=active?(share.file.size/STORAGE_LIMIT*100).toFixed(2)+"%":"0%";
    $("active-shares").textContent=active?"1":"0";$("download-count").textContent=share?.downloads||0;
    if(active){$("share-panel").hidden=false;$("share-url").textContent=location.origin+SHARE_PATH;$("share-details").innerHTML="";
      const rows=[["FILE",share.file.name],["EXPIRES",expiryLabel(share)],["DOWNLOADS",String(share.downloads||0)],["PROTECTION",share.password?"Password protected":"No password"]];
      rows.forEach(([label,value])=>{const d=document.createElement("div");d.className="share-detail";const s=document.createElement("span");s.textContent=label;const b=document.createElement("strong");b.textContent=value;d.append(s,b);$("share-details").append(d)});
    }else{$("share-panel").hidden=true}
    if(share?.lastDownloadAt&&share.notifyEmail){const wrap=$("activity-content");if(!wrap.querySelector("[data-download-event]")){const item=document.createElement("div");item.className="activity-item";item.dataset.downloadEvent="true";item.innerHTML='<i class="activity-dot"></i><div><strong>Download notification (demo)</strong><span></span></div>';item.querySelector("span").textContent="A download was recorded for "+share.notifyEmail+". No email was sent.";wrap.prepend(item)}}
  }
  create.addEventListener("click",async()=>{
    if(!selectedFile)return;
    const passwordOn=$("password-enabled").checked,password=$("share-password").value;
    if(passwordOn&&!password){$("upload-feedback").textContent="Add a password or switch password protection off.";return}
    const emailOn=$("email-enabled").checked,email=$("notify-email").value.trim();
    if(emailOn&&(!email||!$("notify-email").checkValidity())){$("upload-feedback").textContent="Enter a valid email address for notifications.";return}
    create.disabled=true;$("upload-feedback").textContent="Preparing your share…";
    const share={id:SHARE_ID,file:selectedFile,expiresAt:Date.now()+expiry*86400000,createdAt:Date.now(),downloads:0,deleteAfter:$("delete-after").checked,password:passwordOn?password:"",notifyEmail:emailOn?email:"",lastDownloadAt:null};
    try{await putShare(share);$("upload-feedback").textContent="Your share link is ready.";addActivity("Share created",selectedFile.name+" · expires in "+expiry+" days");await refresh();$("share-panel").scrollIntoView({behavior:"smooth",block:"nearest"})}
    catch(err){$("upload-feedback").textContent="Could not save this file in this browser. Try a smaller file.";create.disabled=false}
  });
  $("copy-link").addEventListener("click",async()=>{const url=location.origin+SHARE_PATH;try{await navigator.clipboard.writeText(url);$("share-feedback").textContent="Link copied to clipboard."}catch{$("share-feedback").textContent=url+" — select and copy this link."}});
  $("revoke-share").addEventListener("click",async()=>{if(!confirm("Revoke this link and delete the stored file?"))return;await deleteShare();$("share-feedback").textContent="Link revoked and file deleted.";addActivity("Share revoked","The demo file was removed from this browser.");await refresh();clearSelection()});
  window.addEventListener("storage",refresh);window.addEventListener("pageshow",refresh);window.addEventListener("focus",refresh);
  refresh();
})();