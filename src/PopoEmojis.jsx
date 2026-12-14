import { useMemo, useRef, useState } from "react";

export const POPO_EMOJIS = [
  ["adore","Adore"],["after_boom","After boom"],["ah","Ah"],["bad_smelly","Bad smelly"],
  ["baffle","Baffle"],["beated","Beated"],["boss","Boss"],["byebye","Bye bye"],
  ["confident","Confident"],["confuse","Confused"],["extreme_sexy_girl","Extreme sexy girl"],
  ["feel_good","Feel good"],["hell_boy","Hell boy"],["hungry","Hungry"],["ops","Oops"],
  ["sad","Sad"],["sexy_girl","Sexy girl"],["spiderman","Spiderman"],
  ["still_dreaming","Still dreaming"],["surrender","Surrender"],["sweet_kiss","Sweet kiss"],
  ["tire","Tired"],["too_sad","Too sad"],["what","What"]
].map(([name,label])=>({name,label,src:"/emojis/popo/"+name+".png"}));

const EMOJI_BY_NAME = new Map(POPO_EMOJIS.map(item=>[item.name,item]));
EMOJI_BY_NAME.set("sob",EMOJI_BY_NAME.get("too_sad"));
const POPO_COMMANDS=[...POPO_EMOJIS,{...EMOJI_BY_NAME.get("too_sad"),name:"sob",label:"Too sad (sob alias)"}];

export function PopoText({value=""}) {
  const text=String(value??"");
  const pattern=/(:[a-z0-9_]+:)/gi;
  const parts=[];
  let last=0,match,index=0;
  while((match=pattern.exec(text))){
    const item=EMOJI_BY_NAME.get(match[1].slice(1,-1).toLowerCase());
    if(!item)continue;
    if(match.index>last)parts.push(text.slice(last,match.index));
    parts.push(<img className="popo-inline-emoji" src={item.src} alt={match[1]} title={match[1]} draggable="false" key={"emoji-"+match.index}/>);
    last=pattern.lastIndex;
    index++;
  }
  if(!index)return text;
  if(last<text.length)parts.push(text.slice(last));
  return <>{parts}</>;
}

export function PopoInput({as="input",value="",onChange,className="",placeholder="",maxLength,rows=3,id, ...rest}) {
  const ref=useRef(null);
  const [active,setActive]=useState(0);
  const [focused,setFocused]=useState(false);
  const source=String(value??"");
  const cursor=ref.current?.selectionStart??source.length;
  const before=source.slice(0,cursor);
  const match=before.match(/:([a-z0-9_]*)$/i);
  const query=match?.[1]??null;
  const suggestions=useMemo(()=>query===null?[]:POPO_COMMANDS.filter(item=>item.name.startsWith(query.toLowerCase())).slice(0,7),[query]);
  const show=focused&&query!==null&&suggestions.length>0;
  function update(next){onChange?.({target:{value:next}})}
  function insert(item){
    const start=cursor-(query.length+1);
    const next=source.slice(0,start)+":"+item.name+":"+source.slice(cursor);
    update(next);
    setFocused(false);
    requestAnimationFrame(()=>{const el=ref.current;if(el){const pos=start+item.name.length+2;el.focus();el.setSelectionRange(pos,pos)}});
  }
  function handleKeyDown(event){
    if(show&&event.key==="ArrowDown"){event.preventDefault();setActive(v=>(v+1)%suggestions.length);return}
    if(show&&event.key==="ArrowUp"){event.preventDefault();setActive(v=>(v-1+suggestions.length)%suggestions.length);return}
    if(show&&event.key==="Enter"){event.preventDefault();insert(suggestions[active]||suggestions[0]);return}
    if(event.key==="Escape")setFocused(false);
    rest.onKeyDown?.(event);
  }
  const shared={...rest,id,ref,value:source,className:"popo-input-wrap-control "+className,placeholder,maxLength,onChange:e=>{update(e.target.value);setActive(0)},onFocus:e=>{setFocused(true);rest.onFocus?.(e)},onBlur:e=>{window.setTimeout(()=>setFocused(false),120);rest.onBlur?.(e)},onKeyDown:handleKeyDown,"aria-autocomplete":"list"};
  return <span className="popo-input-wrap">
    {as==="textarea"?<textarea {...shared} rows={rows}/>:<input {...shared}/>}
    {show&&<span className="popo-autocomplete" role="listbox" aria-label="POPO emoji suggestions">
      {suggestions.map((item,index)=><button type="button" role="option" aria-selected={index===active} className={index===active?"active":""} key={item.name} onMouseDown={e=>e.preventDefault()} onClick={()=>insert(item)}>
        <img src={item.src} alt=""/><span>:{item.name}:</span><small>{item.label}</small>
      </button>)}
    </span>}
  </span>;
}
