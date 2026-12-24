import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import "./loveless.css";

const tracks = [
  { id: "drums", name: "DRUMS", type: "DRUM MACHINE", color: "#f5a36b", clips: [{ start: 0, width: 4, label: "drum loop" }, { start: 4, width: 4, label: "drum loop" }, { start: 8, width: 4, label: "drum loop" }] },
  { id: "bass", name: "SUB / 808", type: "BASS", color: "#F28CB8", clips: [{ start: 0, width: 4, label: "808 pattern" }, { start: 4, width: 4, label: "808 pattern" }, { start: 8, width: 4, label: "808 pattern" }] },
  { id: "keys", name: "SOFT KEYS", type: "INSTRUMENT", color: "#8fd5c2", clips: [{ start: 0, width: 8, label: "chords · Fm" }] },
  { id: "vocal", name: "VOCAL CHOP", type: "AUDIO", color: "#f18cae", clips: [{ start: 4, width: 4, label: "vocal texture" }] },
];

function Mark({ name, size = 18 }) {
  const paths = {
    play: <path d="m8 5 11 7-11 7V5Z" fill="currentColor" stroke="none" />,
    pause: <><path d="M8 5v14M16 5v14" /></>,
    back: <><path d="m14 5-7 7 7 7" /><path d="M7 12h13" /></>,
    forward: <><path d="m10 5 7 7-7 7" /><path d="M17 12H4" /></>,
    stop: <rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor" stroke="none" />,
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    sliders: <><path d="M4 7h16M4 17h16" /><circle cx="9" cy="7" r="2" fill="#17151c" /><circle cx="15" cy="17" r="2" fill="#17151c" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    volume: <><path d="M4 10v4h4l5 4V6l-5 4H4Z" /><path d="M17 9a5 5 0 0 1 0 6" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.grid}</svg>;
}

function Landing({ onDemo }) {
  return <main className="loveless-landing">
    <nav className="loveless-nav">
      <Link to="/loveless/" className="loveless-wordmark"><span className="loveless-mark">ᥫ᭡</span> loveless</Link>
      <span className="loveless-nav-note">A CREATIVE AUDIO ENVIRONMENT</span>
      <button className="loveless-nav-demo" onClick={onDemo}>OPEN DEMO <Mark name="arrow" size={15}/></button>
    </nav>
    <section className="loveless-hero">
      <div className="loveless-hero-copy">
        <span className="loveless-kicker"><i/> INTRODUCING A NEW WAY TO MAKE SOUND</span>
        <h1>make something<br/><em>that stays.</em></h1>
        <p>loveless is a new kind of digital audio workstation. a space for ideas, unfinished loops, late nights and whatever comes after.</p>
        <div className="loveless-hero-actions"><button onClick={onDemo} className="loveless-primary">try the demo <Mark name="arrow" size={17}/></button><span>NO ACCOUNT. JUST MAKE SOMETHING.</span></div>
      </div>
      <div className="loveless-visual" aria-label="Abstract Loveless studio preview">
        <div className="loveless-visual-top"><span>SESSION_001</span><span>120 BPM · F MINOR</span></div>
        <div className="loveless-visual-orb"><div/><i/><b/></div>
        <div className="loveless-visual-wave">{Array.from({length:54},(_,i)=><i key={i} style={{height:(12+Math.abs(Math.sin(i*.73)*58+Math.cos(i*.21)*25))+"%"}}/>)}</div>
        <div className="loveless-visual-bottom"><span>01:24.08</span><span>AN IDEA IN PROGRESS</span></div>
      </div>
      <div className="loveless-side-index"><span>01</span><i/> THE STUDIO</div>
    </section>
    <section className="loveless-features">
      <div><span>01 / ARRANGE</span><h2>ideas, in motion.</h2><p>Build arrangements with a timeline that stays out of your way.</p></div>
      <div><span>02 / SHAPE</span><h2>find your sound.</h2><p>Layer instruments, samples and textures into something of your own.</p></div>
      <div><span>03 / CREATE</span><h2>start anywhere.</h2><p>No blank-page pressure. Open the demo project and start exploring.</p></div>
    </section>
    <footer className="loveless-landing-footer"><span>LOVELESS — DIGITAL AUDIO WORKSTATION</span><span>AN EXPERIMENT BY HEARTGALLERIE</span></footer>
  </main>;
}

function Studio({ onBack }) {
  const [playing, setPlaying] = useState(false);
  const [playheadMoving, setPlayheadMoving] = useState(false);
  const [position, setPosition] = useState(18);
  const [isDraggingPlayhead, setIsDraggingPlayhead] = useState(false);
  const arrangementRef = useRef(null);
  const [selected, setSelected] = useState("keys");
  const [muted, setMuted] = useState([]);
  const [solo, setSolo] = useState([]);
  const [panel, setPanel] = useState("arrangement");
  const [showBrowser, setShowBrowser] = useState(true);
  const [tempo, setTempo] = useState(120);
  const [volume, setVolume] = useState(78);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setPosition(p => p >= 100 ? 0 : p + .22), 100);
    return () => window.clearInterval(timer);
  }, [playing]);

  useEffect(() => {
    setPlayheadMoving(true);
    const timer = window.setTimeout(() => setPlayheadMoving(false), 700);
    return () => window.clearTimeout(timer);
  }, [position]);

  function toggleList(list, setList, id) { setList(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]); }
  function seekAtClientX(clientX) {
    const arrangement = arrangementRef.current;
    if (!arrangement) return;
    const bounds = arrangement.getBoundingClientRect();
    const timelineX = clientX - bounds.left + arrangement.scrollLeft - 220;
    setPosition(Math.max(0, Math.min(100, timelineX / 780 * 100)));
  }
  function startPlayheadDrag(event) {
    event.preventDefault();
    event.stopPropagation();
    setIsDraggingPlayhead(true);
    event.currentTarget.setPointerCapture(event.pointerId);
    seekAtClientX(event.clientX);
  }
  function movePlayheadDrag(event) {
    if (isDraggingPlayhead) seekAtClientX(event.clientX);
  }
  function endPlayheadDrag(event) {
    setIsDraggingPlayhead(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  return <main className="loveless-studio">
    <header className="loveless-studio-topbar">
      <div className="loveless-studio-brand"><button onClick={onBack} aria-label="Back to Loveless"><span className="loveless-mark">ᥫ᭡</span></button><span>loveless</span><i>/</i><small>studio</small></div>
      <div className="loveless-project-name"><strong>blue hour</strong><span>DEMO PROJECT <i/> SAVED LOCALLY</span></div>
      <div className="loveless-top-actions"><button className="loveless-demo-tag">DEMO MODE</button><button className="loveless-export" onClick={() => alert("Export is part of the full Loveless concept.")}>EXPORT <Mark name="arrow" size={14}/></button></div>
    </header>
    <div className="loveless-studio-workspace">
      <aside className={"loveless-browser "+(!showBrowser?"is-hidden":"")}>
        <div className="loveless-panel-heading"><span>LIBRARY</span><button onClick={() => setShowBrowser(false)} aria-label="Close library"><Mark name="close" size={15}/></button></div>
        <div className="loveless-library-search">⌕ <span>Search sounds…</span></div>
        <div className="loveless-library-group"><span>PROJECT</span><button className="is-current">▦ <span>Blue hour</span></button><button>♫ <span>Recent sounds</span></button></div>
        <div className="loveless-library-group"><span>SOUNDS</span><button>◌ <span>Drum kits</span></button><button>⌁ <span>Instruments</span></button><button>▤ <span>Samples</span></button><button>✳ <span>Presets</span></button></div>
        <div className="loveless-library-bottom"><span className="loveless-library-art">l.</span><div><strong>loveless</strong><small>sound library</small></div></div>
      </aside>
      <section className="loveless-editor">
        <div className="loveless-editor-toolbar">
          <div className="loveless-view-tabs"><button className={panel==="arrangement"?"active":""} onClick={() => setPanel("arrangement")}><Mark name="grid" size={14}/> ARRANGEMENT</button><button className={panel==="mixer"?"active":""} onClick={() => setPanel("mixer")}><Mark name="sliders" size={14}/> MIXER</button></div>
          <div className="loveless-editor-tools"><span>♩ {tempo} BPM</span><button onClick={() => setShowBrowser(v => !v)}>LIBRARY</button><button onClick={() => setPanel("mixer")}>MIXER</button></div>
        </div>
        <div className="loveless-transport">
          <div className="loveless-transport-controls"><button aria-label="Return to start" onClick={() => {setPosition(0);setPlaying(false)}}><Mark name="back"/></button><button className="loveless-transport-play" aria-label={playing?"Pause":"Play"} onClick={() => setPlaying(v=>!v)}><Mark name={playing?"pause":"play"}/></button><button aria-label="Stop" onClick={() => {setPlaying(false);setPosition(0)}}><Mark name="stop" size={15}/></button><button aria-label="Skip forward" onClick={() => setPosition(p=>Math.min(100,p+8))}><Mark name="forward"/></button></div>
          <div className="loveless-time-display"><strong>00:{String(Math.floor(position*0.72)).padStart(2,"0")}</strong><span>/ 02:24</span></div>
          <div className="loveless-transport-meta"><span><i/> 4/4</span><span>F MINOR</span><span>120 TICKS</span></div>
        </div>
        {panel==="arrangement" ? <div
          className={"loveless-arrangement" + (isDraggingPlayhead ? " is-dragging-playhead" : "")}
          ref={arrangementRef}
          onClick={event => {
            if (event.target.closest(".loveless-track-info, .loveless-add-track, .loveless-playhead")) return;
            seekAtClientX(event.clientX);
          }}
        >
          <div className="loveless-timeline-ruler"><div className="loveless-ruler-label">TRACKS</div><div className="loveless-ruler-bars">{Array.from({length:13},(_,i)=><span key={i}>{String(i+1).padStart(2,"0")}</span>)}</div></div>
          {tracks.map(track=><div className={"loveless-track-row "+(selected===track.id?"is-selected":"")} key={track.id} onClick={() => setSelected(track.id)}>
            <div className="loveless-track-info"><i style={{background:track.color}}/><div><strong>{track.name}</strong><small>{track.type}</small></div><button className={muted.includes(track.id)?"active":""} onClick={e=>{e.stopPropagation();toggleList(muted,setMuted,track.id)}}>M</button><button className={solo.includes(track.id)?"active":""} onClick={e=>{e.stopPropagation();toggleList(solo,setSolo,track.id)}}>S</button></div>
            <div className="loveless-track-lane">{Array.from({length:12},(_,i)=><i className="loveless-grid-line" key={i}/>)}{track.clips.map((clip,i)=><button key={i} className={"loveless-clip "+(muted.includes(track.id)?"is-muted":"")} style={{left:(clip.start/12*100)+"%",width:(clip.width/12*100)+"%", "--clip-color":track.color}} onClick={e=>{e.stopPropagation();setSelected(track.id)}}><span>{clip.label}</span><div className="loveless-clip-wave">{Array.from({length:34},(_,j)=><i key={j} style={{height:(15+Math.abs(Math.sin(j*.8+i)*72))+"%"}}/>)}</div></button>)}</div>
          </div>)}
          <div
            className={"loveless-playhead " + (playheadMoving && !isDraggingPlayhead ? "is-moving " : "") + (isDraggingPlayhead ? "is-dragging" : "")}
            style={{left:(220 + position * 7.8) + "px"}}
            role="slider" aria-label="Timeline playhead" aria-valuemin={0} aria-valuemax={100}
            aria-valuenow={Math.round(position)} tabIndex={0}
            onPointerDown={startPlayheadDrag} onPointerMove={movePlayheadDrag}
            onPointerUp={endPlayheadDrag} onPointerCancel={endPlayheadDrag}
            onKeyDown={event => {
              if (event.key === "ArrowLeft") { event.preventDefault(); setPosition(p => Math.max(0, p - 1)); }
              if (event.key === "ArrowRight") { event.preventDefault(); setPosition(p => Math.min(100, p + 1)); }
            }}
          ><i className="loveless-playhead-line"/></div>
          <div className="loveless-add-track"><button onClick={() => alert("Track creation is part of the full Loveless concept.")}><Mark name="plus" size={15}/> ADD TRACK</button></div>
        </div> : <div className="loveless-mixer">{tracks.map((track,i)=><div className="loveless-mixer-channel" key={track.id}><span className="loveless-mixer-color" style={{background:track.color}}/><strong>{track.name}</strong><div className="loveless-meter"><i style={{height:(38+i*12)+"%"}}/></div><input type="range" min="0" max="100" defaultValue={82-i*8} aria-label={track.name+" volume"}/><span className="loveless-mixer-db">-{i*1.8+2}.0 dB</span></div>)}</div>}
        <div className="loveless-bottom-panel"><div><span>SELECTED TRACK</span><strong>{tracks.find(t=>t.id===selected)?.name||"—"}</strong></div><div><span>OUTPUT</span><strong>MASTER <Mark name="volume" size={13}/></strong></div><label>MASTER <input type="range" min="0" max="100" value={volume} onChange={e=>setVolume(Number(e.target.value))}/><b>{volume}%</b></label></div>
      </section>
    </div>
    <footer className="loveless-studio-footer"><span>LOVELESS <i/> BUILD 0.1.0 — PREVIEW</span><span>BLUE HOUR / 4 TRACKS / {tempo} BPM</span><button onClick={onBack}>EXIT DEMO <Mark name="arrow" size={13}/></button></footer>
  </main>;
}

export function LovelessPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const demo = location.pathname.replace(/\/$/, "").endsWith("/demo");
  const openDemo = () => navigate("/loveless/demo/");
  return demo ? <Studio onBack={() => navigate("/loveless/")}/> : <Landing onDemo={openDemo}/>;
}
