import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { UnifiedHeader } from "./Account.jsx";

const API = "https://hrt.anziolangeveldtiscool.workers.dev";
const MODES = {
  easy: { label: "beginner", rows: 9, cols: 9, mines: 10 },
  medium: { label: "intermediate", rows: 16, cols: 16, mines: 40 },
  hard: { label: "expert", rows: 16, cols: 30, mines: 99 }
};
const emptyBoard = mode => Array.from({ length: mode.rows * mode.cols }, () => ({ mine: false, count: 0, revealed: false, flagged: false }));
const around = (index, rows, cols) => {
  const r = Math.floor(index / cols), c = index % cols, found = [];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    if (!dr && !dc) continue;
    const nr = r + dr, nc = c + dc;
    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) found.push(nr * cols + nc);
  }
  return found;
};
function makeBoard(mode, safeIndex) {
  const board = emptyBoard(mode), safe = new Set([safeIndex, ...around(safeIndex, mode.rows, mode.cols)]);
  const candidates = board.map((_, i) => i).filter(i => !safe.has(i));
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  candidates.slice(0, mode.mines).forEach(i => { board[i].mine = true; });
  board.forEach((cell, i) => { if (!cell.mine) cell.count = around(i, mode.rows, mode.cols).filter(n => board[n].mine).length; });
  return board;
}
function revealFrom(board, start, mode) {
  const next = board.map(cell => ({ ...cell }));
  if (next[start].flagged || next[start].revealed) return next;
  const queue = [start], seen = new Set();
  while (queue.length) {
    const i = queue.shift();
    if (seen.has(i) || next[i].flagged || next[i].revealed) continue;
    seen.add(i); next[i].revealed = true;
    if (!next[i].mine && next[i].count === 0) around(i, mode.rows, mode.cols).forEach(n => { if (!seen.has(n)) queue.push(n); });
  }
  return next;
}
function ClockIcon(){return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/></svg>}
function FlagIcon(){return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4m0 0c5-4 8 4 14 0v11c-6 4-9-4-14 0"/></svg>}\nfunction BombIcon(){return <svg className="mine-bomb-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.8 5.2 18 2m-2.8 3.2 3.1 1.1" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/><path d="M13.1 6.2a8 8 0 1 0 4.7 4.7" fill="currentColor"/><path d="m8.2 9.1 1.1 1.1m3.8-3.1.8 1.3" stroke="#fff" strokeWidth="1.3" strokeLinecap="round"/></svg>}
export function MinesweeperPage() {
  const [difficulty, setDifficulty] = useState("easy");
  const mode = MODES[difficulty];
  const [board, setBoard] = useState(() => emptyBoard(MODES.easy));
  const [started, setStarted] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [won, setWon] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [flags, setFlags] = useState(0);
  const [placingFlags, setPlacingFlags] = useState(false);
  const [account, setAccount] = useState(null);
  const [scores, setScores] = useState([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
  const [scoreMessage, setScoreMessage] = useState("");
  const [tab, setTab] = useState("easy");

  const loadLeaderboard = useCallback(async (selected = tab) => {
    setLeaderboardLoading(true);
    try {
      const response = await fetch(API + "/api/minesweeper/leaderboard?difficulty=" + selected, { credentials: "include", cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Couldn't load scores.");
      setScores(data.scores || []);
    } catch { setScores([]); }
    finally { setLeaderboardLoading(false); }
  }, [tab]);

  useEffect(() => {
    let active = true;
    fetch(API + "/api/auth/me", { credentials: "include", cache: "no-store" })
      .then(async r => { const d = await r.json(); if (active) setAccount(r.ok ? d.account : null); })
      .catch(() => { if (active) setAccount(null); });
    return () => { active = false; };
  }, []);
  useEffect(() => { loadLeaderboard(tab); }, [loadLeaderboard, tab]);
  useEffect(() => {
    if (!started || gameOver) return;
    const timer = window.setInterval(() => setSeconds(s => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [started, gameOver]);

  const reset = useCallback((nextDifficulty = difficulty) => {
    const nextMode = MODES[nextDifficulty];
    setDifficulty(nextDifficulty);
    setBoard(emptyBoard(nextMode));
    setStarted(false); setGameOver(false); setWon(false); setSeconds(0); setFlags(0);
    setPlacingFlags(false); setScoreMessage("");
  }, [difficulty]);

  const submitScore = useCallback(async time => {
    if (!account) { setScoreMessage("Sign in to save your score to the global leaderboard."); return; }
    try {
      const response = await fetch(API + "/api/minesweeper/score", {
        method: "POST", credentials: "include", headers: { "content-type": "application/json" },
        body: JSON.stringify({ difficulty, seconds: time })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Couldn't save your score.");
      setScoreMessage(data.updated ? "Your score was added to the leaderboard." : "Your existing best time is still faster.");
      setTab(difficulty);
      loadLeaderboard(difficulty);
    } catch (error) { setScoreMessage(error.message || "Couldn't save your score."); }
  }, [account, difficulty, loadLeaderboard]);

  const finish = useCallback((nextBoard, time) => {
    const cleared = nextBoard.every(cell => cell.mine || cell.revealed);
    if (cleared) {
      setGameOver(true); setWon(true); submitScore(time);
    }
  }, [submitScore]);

  function clickCell(index) {
    if (gameOver || board[index]?.revealed || board[index]?.flagged) return;
    let next = board;
    if (!started) {
      next = makeBoard(mode, index);
      setStarted(true);
    }
    if (placingFlags) {
      next = next.map((cell, i) => i === index ? { ...cell, flagged: !cell.flagged } : cell);
      setFlags(next.filter(cell => cell.flagged).length);
      setBoard(next);
      return;
    }
    next = revealFrom(next, index, mode);
    if (next[index].mine) {
      next = next.map(cell => cell.mine ? { ...cell, revealed: true } : cell);
      setBoard(next); setGameOver(true); setWon(false);
      return;
    }
    setBoard(next);
    finish(next, seconds);
  }

  function toggleFlag(index) {
    if (gameOver || board[index]?.revealed) return;
    let next = board;
    if (!started) { next = makeBoard(mode, index); setStarted(true); }
    next = next.map((cell, i) => i === index ? { ...cell, flagged: !cell.flagged } : cell);
    setFlags(next.filter(cell => cell.flagged).length);
    setBoard(next);
  }

  function chordCell(index) {
    const cell = board[index];
    if (gameOver || !cell?.revealed || !cell.count) return;
    const neighbors = around(index, mode.rows, mode.cols);
    const flaggedNeighbors = neighbors.filter(i => board[i].flagged).length;
    if (flaggedNeighbors !== cell.count) return;
    const targets = neighbors.filter(i => !board[i].flagged && !board[i].revealed);
    if (!targets.length) return;
    if (targets.some(i => board[i].mine)) {
      setBoard(board.map((item, i) => item.mine ? { ...item, revealed: true } : item));
      setGameOver(true); setWon(false);
      return;
    }
    let next = board;
    for (const target of targets) next = revealFrom(next, target, mode);
    setBoard(next);
    finish(next, seconds);
  }

  const timeLabel = useMemo(() => String(seconds).padStart(3, "0"), [seconds]);
  const numberLeft = Math.max(0, mode.mines - flags);
  return <div className="mines-page">
    <UnifiedHeader crumbs={[{ label: "explore", to: "/explore/" }, { label: "heartsweeper" }]} note="a tiny game by heartgallerie" />
    <main className="mines-shell">
      <div className="mines-breadcrumb"><Link to="/explore/">explore</Link><span>/</span><span>heartsweeper</span></div>
      <section className="mines-intro">
        <h1>heart<span>sweeper.</span></h1>
        <p>clear the board, avoid the mines, and try to make the leaderboard.</p>
      </section>
      <div className="mines-layout">
        <section className="mines-game-panel">
          <div className="mines-game-top">
            <div className="mines-counter"><FlagIcon/><strong>{String(numberLeft).padStart(3, "0")}</strong></div>
            <div className="mines-face" aria-label={gameOver ? won ? "Won" : "Lost" : "Playing"}>{gameOver ? won ? "✧" : "×" : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" /></svg>}</div>
            <div className="mines-counter"><ClockIcon/><strong>{timeLabel}</strong></div>
          </div>
          <div className="mines-controls">
            <div className="mines-difficulties">{Object.entries(MODES).map(([key, value]) => <button key={key} type="button" className={difficulty === key ? "active" : ""} onClick={() => reset(key)}>{value.label}</button>)}</div>
            <button className={"mines-flag-toggle " + (placingFlags ? "active" : "")} type="button" onClick={() => setPlacingFlags(v => !v)}><FlagIcon/> {placingFlags ? "flag mode on" : "flag mode"}</button>
          </div>
          {gameOver && <div className={"mines-result " + (won ? "won" : "lost")}><strong>{won ? "board cleared ♡" : "that's a mine."}</strong><span>{won ? "Finished in " + seconds + " seconds." : "No worries — give it another go."}</span></div>}
          <div className={"mines-board-wrap " + (difficulty === "hard" ? "wide" : "")}>
            <div className={"mines-board " + (difficulty === "hard" ? "expert" : "")} style={{ "--cols": mode.cols }} role="grid" aria-label={mode.label + " minesweeper board"}>
              {board.map((cell, index) => <button
                type="button" role="gridcell" key={index}
                className={"mine-cell" + (cell.revealed ? " revealed" : "") + (cell.count ? " number-" + cell.count : "") + (cell.flagged ? " flagged" : "") + (cell.mine && cell.revealed ? " mine exploded" : "")}
                aria-label={cell.revealed ? cell.mine ? "Mine" : cell.count ? cell.count + " nearby mines" : "Empty" : cell.flagged ? "Flagged cell" : "Hidden cell"}
                style={{ "--reveal-delay": `${Math.min(index % mode.cols, 14) * 22}ms` }}\n                onClick={() => clickCell(index)}
                onMouseDown={event => { if (event.buttons === 3) { event.preventDefault(); chordCell(index); } }}
                onDoubleClick={event => { event.preventDefault(); chordCell(index); }}
                onContextMenu={event => { event.preventDefault(); toggleFlag(index); }}
                disabled={gameOver}
              >{cell.revealed ? cell.mine ? <BombIcon/> : cell.count || "" : cell.flagged ? "⚑" : ""}</button>)}
            </div>
          </div>
          <div className="mines-game-bottom">
            <span>{account ? "signed in as @" + account.username : "playing as guest"}</span>
            <button type="button" onClick={() => reset()}>new game <span>↻</span></button>
          </div>
          {scoreMessage && <p className="mines-score-message" role="status">{scoreMessage}</p>}
        </section>
        <aside className="mines-leaderboard">
          <div className="mines-leaderboard-heading"><div><p className="eyebrow">THE GLOBAL BOARD</p><h2>leaderboard<span> ♡</span></h2></div><span className="mines-live-dot">LIVE</span></div>
          <div className="mines-leaderboard-tabs">{Object.entries(MODES).map(([key, value]) => <button type="button" key={key} className={tab === key ? "active" : ""} onClick={() => setTab(key)}>{value.label}</button>)}</div>
          {leaderboardLoading ? <div className="mines-empty">loading scores…</div> : scores.length ? <ol className="mines-score-list">{scores.map((score, i) => <li key={score.username}><span className="mines-rank">{String(i + 1).padStart(2, "0")}</span><span className="mines-player">@{score.username}</span><strong>{score.seconds}s</strong></li>)}</ol> : <div className="mines-empty">no scores yet. be the first.</div>}
          <p className="mines-board-note">Best time per account. Scores are shared across hrt.</p>
          {!account && <Link className="mines-signin-link" to="/login/?next=%2Fheartsweeper%2F">sign in to save your score <span>↗</span></Link>}
        </aside>
      </div>
      <p className="mines-help">left click to reveal · right click to flag · left + right click a number to chord</p>
    </main>
    <footer className="site-footer"><span>hrt.us.mw</span><span>♡</span></footer>
  </div>;
}
