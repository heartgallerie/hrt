import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { YOLKS_EMOJIS } from "./YolksEmojis.jsx";

export const POPO_EMOJIS = [
  ["adore","Adore"],["after_boom","After boom"],["ah","Ah"],["bad_smelly","Bad smelly"],
  ["baffle","Baffle"],["beated","Beated"],["boss","Boss"],["byebye","Bye bye"],
  ["confident","Confident"],["confuse","Confused"],["extreme_sexy_girl","Extreme sexy girl"],
  ["feel_good","Feel good"],["hell_boy","Hell boy"],["hungry","Hungry"],["ops","Oops"],
  ["sad","Sad"],["sexy_girl","Sexy girl"],["spiderman","Spiderman"],
  ["still_dreaming","Still dreaming"],["surrender","Surrender"],["sweet_kiss","Sweet kiss"],
  ["tire","Tired"],["too_sad","Too sad"],["what","What"]
].map(([name,label])=>({name,label,src:"/popo-emojis/"+name+".png"}));

const EMOJI_BY_NAME = new Map([...POPO_EMOJIS,...YOLKS_EMOJIS].map(item=>[item.name,item]));
EMOJI_BY_NAME.set("sob",EMOJI_BY_NAME.get("too_sad"));
const POPO_COMMANDS=[...POPO_EMOJIS,...YOLKS_EMOJIS,{...EMOJI_BY_NAME.get("too_sad"),name:"sob",label:"Too sad (sob alias)"}];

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
  const visualRef=useRef(null);
  const [active,setActive]=useState(0);
  const [focused,setFocused]=useState(false);
  const [mirrorStyle,setMirrorStyle]=useState({});
  const source=String(value??"");
  const cursor=ref.current?.selectionStart??source.length;
  const before=source.slice(0,cursor);
  const match=before.match(/:([a-z0-9_]*)$/i);
  const query=match?.[1]??null;
  const suggestions=useMemo(()=>!query?[]:POPO_COMMANDS.filter(item=>item.name.startsWith(query.toLowerCase())).slice(0,5),[query]);
  const show=focused&&query!==null&&query.length>0&&suggestions.length>0;
  const hasEmoji=/:([a-z0-9_]+):/i.test(source);

  useLayoutEffect(()=>{
    const el=ref.current;
    if(!el)return;
    const style=window.getComputedStyle(el);
    setMirrorStyle({
      padding:style.padding,
      borderWidth:style.borderWidth,
      borderStyle:"solid",
      borderColor:"transparent",
      borderRadius:style.borderRadius,
      fontFamily:style.fontFamily,
      fontSize:style.fontSize,
      fontWeight:style.fontWeight,
      fontStyle:style.fontStyle,
      lineHeight:style.lineHeight,
      letterSpacing:style.letterSpacing,
      textAlign:style.textAlign,
      textTransform:style.textTransform,
      textIndent:style.textIndent,
      boxSizing:"border-box"
    });
  },[as,className]);

  function update(next){onChange?.({target:{value:next}})}
  function syncScroll(event){
    if(visualRef.current){
      visualRef.current.scrollLeft=event.currentTarget.scrollLeft;
      visualRef.current.scrollTop=event.currentTarget.scrollTop;
    }
  }
  function insert(item){
    const start=cursor-(query.length+1);
    const next=source.slice(0,start)+":"+item.name+":"+source.slice(cursor);
    update(next);
    setFocused(false);
    requestAnimationFrame(()=>{
      const el=ref.current;
      if(el){
        const pos=start+item.name.length+2;
        el.focus();
        el.setSelectionRange(pos,pos);
      }
    });
  }
  function handleKeyDown(event){
    if(show&&event.key==="ArrowDown"){event.preventDefault();setActive(v=>(v+1)%suggestions.length);return}
    if(show&&event.key==="ArrowUp"){event.preventDefault();setActive(v=>(v-1+suggestions.length)%suggestions.length);return}
    if(show&&(event.key==="Enter"||event.key==="Tab")){
      event.preventDefault();
      insert(suggestions[active]||suggestions[0]);
      return;
    }
    if(event.key==="Escape")setFocused(false);
    rest.onKeyDown?.(event);
  }
  const shared={
    ...rest,id,ref,value:source,
    className:"popo-input-wrap-control "+(hasEmoji?"popo-input-has-emoji ":"")+className,
    placeholder,maxLength,
    onChange:e=>{update(e.target.value);setActive(0)},
    onScroll:syncScroll,
    onFocus:e=>{setFocused(true);rest.onFocus?.(e)},
    onBlur:e=>{window.setTimeout(()=>setFocused(false),120);rest.onBlur?.(e)},
    onKeyDown:handleKeyDown,
    "aria-autocomplete":"list"
  };
  return <span className="popo-input-wrap">
    {hasEmoji&&<span ref={visualRef} className={"popo-input-visual "+(as==="textarea"?"is-textarea":"")} style={mirrorStyle} aria-hidden="true"><PopoText value={source}/></span>}
    {as==="textarea"?<textarea {...shared} rows={rows}/>:<input {...shared}/>}
    {show&&<span className="popo-autocomplete" role="listbox" aria-label="POPO emoji suggestions">
      {suggestions.map((item,index)=><button type="button" role="option" aria-selected={index===active} className={index===active?"active":""} key={item.name} onMouseDown={e=>e.preventDefault()} onClick={()=>insert(item)}>
        <img src={item.src} alt=""/><span>:{item.name}:</span>
      </button>)}
    </span>}
  </span>;
}
