import { useState } from "react";
import "./mote.css";

const modes = [
  { id: "trackpad", label: "Trackpad", icon: "⌖" },
  { id: "keyboard", label: "Keyboard", icon: "⌨" },
  { id: "remote", label: "Remote", icon: "▣" },
  { id: "media", label: "Media", icon: "♫" },
];

function Icon({ name, size = 20 }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
  const paths = {
    menu: <><path d="M4 7h16M4 12h16M4 17h16"/></>,
    monitor: <><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></>,
    keyboard: <><rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M9 10h.01M12 10h.01M15 10h.01M18 10h.01M7 14h10"/></>,
    volume: <><path d="M4 10v4h4l5 4V6l-5 4H4Z"/><path d="M17 9a5 5 0 0 1 0 6M19.5 6.5a9 9 0 0 1 0 11"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.6-1.4-2.4L5.3 15a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.7-1L9 7.3h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.6 1.4 2.4-1.4 1.1a8 8 0 0 1-.1 2Z"/></>,
    power: <><path d="M12 2v10"/><path d="M6.2 5.8a8 8 0 1 0 11.6 0"/></>,
    play: <path d="m9 6 10 6-10 6V6Z" fill="currentColor" stroke="none"/>,
    pause: <><path d="M8 6v12M16 6v12"/></>,
    back: <><path d="m14 6-6 6 6 6"/></>,
    next: <><path d="m10 6 6 6-6 6"/></>,
    skipBack: <><path d="M6 5v14M19 6l-9 6 9 6V6Z"/></>,
    skipNext: <><path d="M18 5v14M5 6l9 6-9 6V6Z"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    more: <><circle cx="5" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="19" cy="12" r="1" fill="currentColor"/></>,
    wifi: <><path d="M5 9a11 11 0 0 1 14 0M8 12a6.5 6.5 0 0 1 8 0M11 15a2 2 0 0 1 2 0"/><path d="M12 19h.01"/></>,
    close: <><path d="m6 6 12 12M18 6 6 18"/></>,
  };
  return <svg {...common}>{paths[name] || paths.more}</svg>;
}

export function MotePage() {
  const [mode, setMode] = useState("trackpad");
  const [connected, setConnected] = useState(true);
  const [showConnect, setShowConnect] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [volume, setVolume] = useState(62);
  const [pointer, setPointer] = useState({ x: 50, y: 45 });
  const [lastAction, setLastAction] = useState("Ready when you are");
  const [keyboardText, setKeyboardText] = useState("");
  const [clicking, setClicking] = useState(false);

  function movePointer(event) {
    const rect = event.currentTarget.getBoundingClientRect();
    setPointer({
      x: Math.max(8, Math.min(92, ((event.clientX - rect.left) / rect.width) * 100)),
      y: Math.max(8, Math.min(92, ((event.clientY - rect.top) / rect.height) * 100)),
    });
    setLastAction("Trackpad · moving pointer");
  }

  function action(label) {
    setLastAction(label);
    setClicking(true);
    window.setTimeout(() => setClicking(false), 180);
  }

  return (
    <main className="mote-app">
      <div className="mote-shell">
        <header className="mote-header">
          <a className="mote-brand" href="/mote/" aria-label="Mote home"><span className="mote-brand-mark">m</span><span>mote</span></a>
          <button className="mote-icon-button" type="button" aria-label="Settings" onClick={() => action("Settings coming soon")}><Icon name="settings"/></button>
        </header>


        <div className="mote-section-heading">
          <div><span className="mote-overline">REMOTE CONTROL</span><h1>At your fingertips.</h1></div>
          <span className="mote-live-dot" title="Prototype status"/>
        </div>

        <nav className="mote-mode-switch" aria-label="Remote mode">
          {modes.map(item => <button key={item.id} type="button" className={mode === item.id ? "active" : ""} onClick={() => setMode(item.id)}><span>{item.icon}</span>{item.label}</button>)}
        </nav>

        {mode === "trackpad" && <section className="mote-control-panel">
          <div className="mote-trackpad" onPointerMove={movePointer} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); action("Trackpad · click"); }} onDoubleClick={() => action("Trackpad · double click")} role="application" aria-label="Interactive trackpad preview">
            <div className="mote-trackpad-grid"/>
            <span className="mote-trackpad-hint">MOVE TO CONTROL YOUR CURSOR</span>
            <span className={"mote-cursor" + (clicking ? " pressed" : "")} style={{left: pointer.x + "%", top: pointer.y + "%"}}><svg viewBox="0 0 22 28"><path d="M2 2v20l5.4-5.2 4 8 3.1-1.5-4-7.8H18L2 2Z" fill="currentColor" stroke="#17171c" strokeWidth="1.2" strokeLinejoin="round"/></svg></span>
            <span className="mote-trackpad-corner">TAP TO CLICK</span>
          </div>
          <div className="mote-click-row">
            <button type="button" onClick={() => action("Left click")}><span/>Left click</button>
            <button type="button" onClick={() => action("Right click")}><span/>Right click</button>
          </div>
          <div className="mote-quick-keys">
            <button type="button" onClick={() => action("Back")}><Icon name="back" size={17}/>Back</button>
            <button type="button" onClick={() => action("Home")}><span className="mote-home-glyph">⌂</span>Home</button>
            <button type="button" onClick={() => action("Show desktop")}><Icon name="monitor" size={16}/>Desktop</button>
            <button type="button" onClick={() => setMode("keyboard")}><Icon name="keyboard" size={16}/>Keyboard</button>
          </div>
        </section>}

        {mode === "keyboard" && <section className="mote-control-panel mote-keyboard-panel">
          <div className="mote-input-preview"><span>TYPE ON YOUR PC</span><input value={keyboardText} onChange={e => {setKeyboardText(e.target.value);setLastAction("Keyboard · typing preview");}} placeholder="Start typing…" aria-label="Keyboard input preview"/><button type="button" onClick={() => {setKeyboardText("");action("Keyboard input cleared");}}><Icon name="close" size={16}/></button></div>
          <div className="mote-keyboard-shortcuts">
            {["Esc","Tab","Ctrl","Alt","⌘","↑","←","↓","→","Enter","Backspace","Space"].map(key => <button key={key} type="button" onClick={() => action("Key · " + key)}>{key}</button>)}
          </div>
          <p className="mote-prototype-note">This is a visual prototype. Keyboard input will work once the desktop companion is connected.</p>
        </section>}


        {mode === "remote" && <section className="mote-control-panel mote-tv-remote">
          <div className="mote-tv-remote-top">
            <button type="button" aria-label="Power" onClick={() => action("TV remote · Power")} className="mote-tv-power"><Icon name="power" size={20}/></button>
            <button type="button" onClick={() => action("TV remote · Input")} className="mote-tv-small-key">INPUT</button>
            <button type="button" onClick={() => action("TV remote · Menu")} className="mote-tv-small-key">MENU</button>
          </div>
          <div className="mote-tv-dpad">
            <button type="button" aria-label="Up" className="mote-tv-direction mote-tv-up" onClick={() => action("TV remote · Up")}>⌃</button>
            <button type="button" aria-label="Left" className="mote-tv-direction mote-tv-left" onClick={() => action("TV remote · Left")}>‹</button>
            <button type="button" aria-label="Select" className="mote-tv-ok" onClick={() => action("TV remote · OK")}>OK</button>
            <button type="button" aria-label="Right" className="mote-tv-direction mote-tv-right" onClick={() => action("TV remote · Right")}>›</button>
            <button type="button" aria-label="Down" className="mote-tv-direction mote-tv-down" onClick={() => action("TV remote · Down")}>⌄</button>
          </div>
          <div className="mote-tv-nav-row">
            <button type="button" onClick={() => action("TV remote · Back")}>↶<span>BACK</span></button>
            <button type="button" onClick={() => action("TV remote · Home")}>⌂<span>HOME</span></button>
            <button type="button" onClick={() => action("TV remote · Guide")}>▤<span>GUIDE</span></button>
          </div>
          <div className="mote-tv-rockers">
            <div className="mote-tv-rocker">
              <span>VOLUME</span>
              <button type="button" aria-label="Volume up" onClick={() => action("TV remote · Volume up")}>+</button>
              <button type="button" aria-label="Mute" onClick={() => action("TV remote · Mute")}> <Icon name="volume" size={17}/> </button>
              <button type="button" aria-label="Volume down" onClick={() => action("TV remote · Volume down")}>−</button>
            </div>
            <div className="mote-tv-rocker">
              <span>CHANNEL</span>
              <button type="button" aria-label="Channel up" onClick={() => action("TV remote · Channel up")}>+</button>
              <button type="button" aria-label="Channel list" onClick={() => action("TV remote · Channel list")}>☷</button>
              <button type="button" aria-label="Channel down" onClick={() => action("TV remote · Channel down")}>−</button>
            </div>
          </div>
          <div className="mote-tv-bottom-row">
            <button type="button" onClick={() => action("TV remote · Rewind")}>«</button>
            <button type="button" onClick={() => action("TV remote · Play/Pause")}>▶Ⅱ</button>
            <button type="button" onClick={() => action("TV remote · Stop")}>■</button>
            <button type="button" onClick={() => action("TV remote · Fast forward")}>»</button>
          </div>
          <p className="mote-prototype-note">TV-style controls · Actions are preview-only until your desktop is paired.</p>
        </section>}

        {mode === "media" && <section className="mote-control-panel mote-media-panel">
          <div className="mote-now-playing">
            <div className="mote-art-placeholder"><span>♫</span></div>
            <div><span className="mote-overline">NOW PLAYING ON DESKTOP</span><strong>Nothing playing yet</strong><small>Media controls are ready</small></div>
          </div>
          <div className="mote-progress"><span/><i/></div>
          <div className="mote-time-row"><span>0:00</span><span>0:00</span></div>
          <div className="mote-playback-controls">
            <button type="button" aria-label="Previous" onClick={() => action("Previous track")}><Icon name="skipBack" size={22}/></button>
            <button type="button" aria-label="Back 10 seconds" onClick={() => action("Back 10 seconds")}><Icon name="back" size={20}/></button>
            <button className="mote-play-button" type="button" aria-label={playing ? "Pause" : "Play"} onClick={() => {setPlaying(!playing);action(playing ? "Pause" : "Play");}}><Icon name={playing ? "pause" : "play"} size={23}/></button>
            <button type="button" aria-label="Forward 10 seconds" onClick={() => action("Forward 10 seconds")}><Icon name="next" size={20}/></button>
            <button type="button" aria-label="Next" onClick={() => action("Next track")}><Icon name="skipNext" size={22}/></button>
          </div>
          <div className="mote-volume-row"><Icon name="volume" size={18}/><input type="range" min="0" max="100" value={volume} onChange={e => {setVolume(Number(e.target.value));setLastAction("Volume · " + e.target.value + "%");}} aria-label="Volume"/><strong>{volume}%</strong></div>
        </section>}

        <div className="mote-status-line"><span className="mote-status-pulse"/>{lastAction}</div>

        <footer className="mote-footer">
          <button type="button" onClick={() => action("Devices")}><Icon name="monitor" size={18}/><span>Devices</span></button>
          <button type="button" className="selected" onClick={() => setMode("trackpad")}><span className="mote-footer-mark">m</span><span>Remote</span></button>
          <button type="button" onClick={() => action("More options")}><Icon name="more" size={19}/><span>More</span></button>
        </footer>
      </div>


      {showSidebar && <div className="mote-sidebar-backdrop" onMouseDown={e => {if(e.target === e.currentTarget)setShowSidebar(false);}}>
        <aside className="mote-sidebar" role="dialog" aria-modal="true" aria-label="Mote menu">
          <div className="mote-sidebar-header">
            <a className="mote-brand" href="/mote/" aria-label="Mote home"><span className="mote-brand-mark">m</span><span>mote</span></a>
            <button className="mote-icon-button" type="button" aria-label="Close menu" onClick={() => setShowSidebar(false)}><Icon name="close"/></button>
          </div>
          <span className="mote-overline mote-sidebar-label">CONNECTED DEVICE</span>
          <section className="mote-device-card mote-sidebar-device">
            <div className="mote-device-icon"><Icon name="monitor" size={23}/></div>
            <div className="mote-device-copy">
              <strong>desktop-pc</strong>
              <span className="mote-device-state"><i className={connected ? "is-connected" : ""}/>{connected ? "Connected · Preview mode" : "Not connected"}</span>
            </div>
          </section>
          <button className="mote-sidebar-action" type="button" onClick={() => {setShowSidebar(false);setShowConnect(true);}}><Icon name="wifi" size={18}/>{connected ? "Change device" : "Connect a device"}</button>
          <button className="mote-sidebar-action" type="button" onClick={() => {setShowSidebar(false);action("Device management coming soon");}}><Icon name="monitor" size={18}/>Manage devices</button>
          <div className="mote-sidebar-divider"/>
          <button className="mote-sidebar-action" type="button" onClick={() => {setShowSidebar(false);action("Settings coming soon");}}><Icon name="settings" size={18}/>Settings</button>
          <div className="mote-sidebar-bottom"><span>MOTE</span><small>Universal remote · Preview</small></div>
        </aside>
      </div>}

      {showConnect && <div className="mote-modal-backdrop" onMouseDown={e => {if(e.target === e.currentTarget)setShowConnect(false);}}>
        <section className="mote-connect-modal" role="dialog" aria-modal="true" aria-labelledby="mote-connect-title">
          <button className="mote-modal-close" type="button" onClick={() => setShowConnect(false)} aria-label="Close"><Icon name="close"/></button>
          <div className="mote-connect-symbol"><Icon name="monitor" size={28}/></div>
          <span className="mote-overline">DEVICE CONNECTION</span>
          <h2 id="mote-connect-title">Connect a desktop.</h2>
          <p>Pair your phone with the Mote companion running on your Windows PC.</p>
          <div className="mote-pair-code"><span>PAIRING CODE</span><strong>— — — — — —</strong><small>Pairing will be available when the desktop companion is built.</small></div>
          <button className="mote-primary-button" type="button" onClick={() => {setConnected(!connected);setShowConnect(false);action(connected ? "Disconnected" : "Connection preview enabled");}}>{connected ? "Disconnect preview" : "Preview connection"}</button>
        </section>
      </div>}
    </main>
  );
}
