// Twinlight Atelier — spot the difference.
// Two paintings of the same harbour town; the right one quietly lies.
// Click a difference in either panel. Find them all before the light goes.

import { LEVELS, PANEL_W, PANEL_H, diffById } from "./scenes.js";
import { paintPanel } from "./render.js";
import { sfx, setMuted, isMuted } from "./audio.js";

const W = 1280, H = 800;
const LEFT = { x: 24, y: 104 }, RIGHT = { x: 656, y: 104 };
const canvas = document.getElementById("game");
const c = canvas.getContext("2d");

const params = new URLSearchParams(location.search);
const SHOT = params.get("shot");

const game = {
  state: "menu",          // menu | play | paused | done | over | campaign
  level: 0,
  found: new Map(),       // diffId -> timestamp found (for the pop)
  timeLeft: 0, score: 0, levelScore: 0, combo: 0, bestCombo: 0,
  mistakes: 0, hints: 3, hintId: null, hintUntil: 0,
  misses: [],             // {side,x,y,until}
  message: "", messageUntil: 0,
  cursor: null,           // keyboard magnifier {side,x,y}
  lastTickSecond: -1,
  totalScore: 0, cleared: new Set(),
};

function level() { return LEVELS[game.level]; }
function remaining() { return level().diffs.filter((id) => !game.found.has(id)); }

function startLevel(i, keepTotal) {
  game.level = i;
  game.found = new Map();
  game.timeLeft = level().time;
  game.levelScore = 0; game.combo = 0; game.mistakes = 0;
  game.hints = 3; game.hintId = null; game.misses = [];
  game.state = "play"; game.lastTickSecond = -1;
  if (!keepTotal) { game.totalScore = 0; game.cleared = new Set(); }
  say(`${level().name} — find ${level().diffs.length} differences`, 2600);
}
function say(text, ms) { game.message = text; game.messageUntil = performance.now() + (ms || 2000); }

function markAt(side, px, py, now) {
  if (game.state !== "play") return;
  for (const id of remaining()) {
    const d = diffById(id);
    if (Math.hypot(px - d.x, py - d.y) <= d.r) {
      game.found.set(id, now);
      game.combo++; game.bestCombo = Math.max(game.bestCombo, game.combo);
      const pts = 100 + (game.combo - 1) * 25;
      game.levelScore += pts;
      if (game.hintId === id) game.hintId = null;
      sfx.find(game.combo);
      say(`${d.label}  +${pts}${game.combo > 1 ? `  · combo ×${game.combo}` : ""}`, 2200);
      if (remaining().length === 0) finishLevel();
      return;
    }
  }
  // a miss: time is the price of guessing
  game.combo = 0; game.mistakes++;
  game.timeLeft = Math.max(0, game.timeLeft - 5);
  game.misses.push({ side, x: px, y: py, until: now + 700 });
  sfx.miss();
  say("Nothing different there — 5 seconds gone", 1600);
}

function finishLevel() {
  const bonus = Math.round(game.timeLeft) * 5;
  game.levelScore += bonus;
  game.totalScore += game.levelScore;
  game.cleared.add(game.level);
  game.state = game.level === LEVELS.length - 1 ? "campaign" : "done";
  game.timeBonus = bonus;
  sfx.win();
}

function useHint(now) {
  if (game.state !== "play" || game.hints <= 0 || remaining().length === 0) return;
  const pool = remaining();
  game.hintId = pool[Math.floor(Math.random() * pool.length)];
  game.hintUntil = now + 2600;
  game.hints--;
  game.levelScore = Math.max(0, game.levelScore - 150);
  sfx.hint();
  say("The atelier lamp leans toward one lie… (−150)", 2000);
}

// ---------- input ----------
function canvasPos(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * W / r.width, y: (ev.clientY - r.top) * H / r.height };
}
const buttons = []; // rebuilt each frame: {x,y,w,h,label,action,disabled}
function button(x, y, w, h, label, action, opts) {
  buttons.push({ x, y, w, h, label, action, disabled: !!(opts && opts.disabled) });
  const o = opts || {};
  c.beginPath(); c.roundRect(x, y, w, h, 10);
  c.fillStyle = o.disabled ? "rgba(255,248,231,.14)" : (o.primary ? "#e4572e" : "rgba(255,248,231,.92)");
  c.fill();
  c.fillStyle = o.disabled ? "rgba(255,248,231,.45)" : (o.primary ? "#fff8e7" : "#2b2140");
  c.font = `bold ${o.font || 19}px Georgia, serif`;
  c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText(label, x + w / 2, y + h / 2 + 1);
}

canvas.addEventListener("pointerdown", (ev) => {
  const p = canvasPos(ev), now = performance.now();
  for (const b of buttons) {
    if (!b.disabled && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      sfx.click(); b.action(); return;
    }
  }
  if (game.state !== "play") return;
  for (const [side, o] of [["left", LEFT], ["right", RIGHT]]) {
    const px = p.x - o.x, py = p.y - o.y;
    if (px >= 0 && px <= PANEL_W && py >= 0 && py <= PANEL_H) { markAt(side, px, py, now); return; }
  }
});

window.addEventListener("keydown", (ev) => {
  const now = performance.now();
  const k = ev.key.toLowerCase();
  if (k === "m") { setMuted(!isMuted()); say(isMuted() ? "Sound off" : "Sound on", 1200); return; }
  if (game.state === "play") {
    if (k === "h") useHint(now);
    if (k === "p" || k === "escape") game.state = "paused";
    if (k.startsWith("arrow")) {
      ev.preventDefault();
      if (!game.cursor) game.cursor = { side: "right", x: 300, y: 260 };
      const step = ev.shiftKey ? 42 : 16;
      if (k === "arrowleft") game.cursor.x = Math.max(8, game.cursor.x - step);
      if (k === "arrowright") game.cursor.x = Math.min(PANEL_W - 8, game.cursor.x + step);
      if (k === "arrowup") game.cursor.y = Math.max(8, game.cursor.y - step);
      if (k === "arrowdown") game.cursor.y = Math.min(PANEL_H - 8, game.cursor.y + step);
    }
    if (k === "tab") {
      ev.preventDefault();
      if (!game.cursor) game.cursor = { side: "right", x: 300, y: 260 };
      game.cursor.side = game.cursor.side === "right" ? "left" : "right";
    }
    if ((k === "enter" || k === " ") && game.cursor) {
      ev.preventDefault();
      markAt(game.cursor.side, game.cursor.x, game.cursor.y, now);
    }
  } else if (game.state === "paused" && (k === "p" || k === "escape" || k === "enter")) {
    game.state = "play";
  }
});

// ---------- drawing ----------
function text(str, x, y, font, fill, align) {
  c.font = font; c.fillStyle = fill;
  c.textAlign = align || "left"; c.textBaseline = "middle";
  c.fillText(str, x, y);
}

function drawHeader(now) {
  text("TWINLIGHT ATELIER", 24, 34, "bold 30px Georgia, serif", "#fff8e7");
  text("spot the difference", 26, 66, "italic 18px Georgia, serif", "#cbb8e8");
  const L = level();
  text(`${game.level + 1} · ${L.name}`, 640, 32, "bold 26px Georgia, serif", "#ffd166", "center");
  text(L.sub, 640, 62, "italic 17px Georgia, serif", "#cbb8e8", "center");
  text(`Score ${game.totalScore + game.levelScore}`, 1256, 32, "bold 24px Georgia, serif", "#fff8e7", "right");
  if (game.combo > 1 && game.state === "play")
    text(`combo ×${game.combo}`, 1256, 62, "bold 18px Georgia, serif", "#ffb4a2", "right");
  // timer bar
  const frac = Math.max(0, game.timeLeft / L.time);
  c.beginPath(); c.roundRect(24, 84, W - 48, 10, 5);
  c.fillStyle = "rgba(255,248,231,.16)"; c.fill();
  c.beginPath(); c.roundRect(24, 84, (W - 48) * frac, 10, 5);
  c.fillStyle = frac < 0.18 ? "#e63946" : frac < 0.4 ? "#f4845f" : "#2a9d8f"; c.fill();
  const secs = Math.ceil(game.timeLeft);
  c.beginPath(); c.roundRect(596, 76, 88, 26, 13);
  c.fillStyle = "#14101f"; c.fill();
  c.strokeStyle = "rgba(255,248,231,.5)"; c.lineWidth = 1.6; c.stroke();
  text(`${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`,
       640, 90, "bold 17px Georgia, serif", "#ffd166", "center");
  void now;
}

function drawMarkers(origin, now) {
  for (const [id, at] of game.found) {
    const d = diffById(id);
    const pop = Math.min(1, (now - at) / 320);
    const r = 30 * (0.6 + 0.4 * pop) + Math.sin(pop * Math.PI) * 7;
    c.beginPath(); c.arc(origin.x + d.x, origin.y + d.y, r, 0, Math.PI * 2);
    c.strokeStyle = "#ffd166"; c.lineWidth = 4.5; c.stroke();
    c.beginPath(); c.arc(origin.x + d.x, origin.y + d.y, r + 6, 0, Math.PI * 2);
    c.strokeStyle = "rgba(228,87,46,.9)"; c.lineWidth = 2.4; c.stroke();
    // tick badge
    c.beginPath(); c.arc(origin.x + d.x + r * 0.72, origin.y + d.y - r * 0.72, 11, 0, Math.PI * 2);
    c.fillStyle = "#2a9d8f"; c.fill();
    c.strokeStyle = "#fff8e7"; c.lineWidth = 2.6; c.lineCap = "round";
    c.beginPath();
    c.moveTo(origin.x + d.x + r * 0.72 - 5, origin.y + d.y - r * 0.72);
    c.lineTo(origin.x + d.x + r * 0.72 - 1.5, origin.y + d.y - r * 0.72 + 4);
    c.lineTo(origin.x + d.x + r * 0.72 + 5.5, origin.y + d.y - r * 0.72 - 4.5);
    c.stroke();
  }
}

function drawFooter(now) {
  const left = remaining().length, total = level().diffs.length;
  // the counter the whole game hangs on
  text(`${left}`, 70, 692, "bold 64px Georgia, serif", left === 0 ? "#2a9d8f" : "#ffd166", "center");
  text(left === 1 ? "difference\nstill hiding" : "differences\nstill hiding",
       118, 692, "17px Georgia, serif", "#e9defc");
  // pips
  for (let i = 0; i < total; i++) {
    const x = 300 + i * 34, y = 668;
    c.beginPath(); c.arc(x, y, 12, 0, Math.PI * 2);
    c.fillStyle = i < game.found.size ? "#2a9d8f" : "rgba(255,248,231,.18)"; c.fill();
    if (i < game.found.size) text("✓", x, y + 1, "bold 15px Georgia, serif", "#fff8e7", "center");
  }
  text(`found ${game.found.size} of ${total}`, 300, 700, "16px Georgia, serif", "#cbb8e8");
  // last discoveries
  const labels = [...game.found.keys()].slice(-3).map((id) => "✓ " + diffById(id).label);
  labels.forEach((s, i) => text(s, 560, 656 + i * 26, "16px Georgia, serif", "#a8d8c8"));
  if (now < game.messageUntil)
    text(game.message, 640, 762, "italic 19px Georgia, serif", "#fff8e7", "center");
  else
    text("Click a difference in either painting · H hint · arrows + Enter magnifier · P pause · M mute",
         640, 762, "15px Georgia, serif", "rgba(203,184,232,.75)", "center");

  button(928, 644, 150, 48, `💡 Hint ×${game.hints}`, () => useHint(performance.now()),
         { disabled: game.hints <= 0 || game.state !== "play" });
  button(1092, 644, 76, 48, "❚❚", () => { if (game.state === "play") game.state = "paused"; });
  button(928, 704, 150, 44, "↺ Restart", () => startLevel(game.level, true));
  button(1092, 704, 76, 44, "Menu", () => { game.state = "menu"; });
}

function overlayPanel(title, lines) {
  c.fillStyle = "rgba(16,12,28,.72)"; c.fillRect(0, 0, W, H);
  c.beginPath(); c.roundRect(340, 190, 600, 400, 18);
  c.fillStyle = "#241b3d"; c.fill();
  c.strokeStyle = "#ffd166"; c.lineWidth = 2.5; c.stroke();
  text(title, 640, 252, "bold 42px Georgia, serif", "#ffd166", "center");
  lines.forEach((s, i) =>
    text(s, 640, 316 + i * 36, "21px Georgia, serif", "#e9defc", "center"));
}

function drawMenu() {
  // menu paints a living diptych behind the choices
  c.save(); c.translate(LEFT.x, LEFT.y); paintPanel(c, LEVELS[3], [], 1200); c.restore();
  c.save(); c.translate(RIGHT.x, RIGHT.y); paintPanel(c, LEVELS[3], LEVELS[3].diffs, 1200); c.restore();
  c.fillStyle = "rgba(16,12,28,.62)"; c.fillRect(0, 0, W, H);
  text("TWINLIGHT ATELIER", 640, 150, "bold 58px Georgia, serif", "#fff8e7", "center");
  text("Two paintings of one harbour town. The right one quietly lies.",
       640, 202, "italic 22px Georgia, serif", "#e9defc", "center");
  text("Click every difference before the light goes. Guessing costs 5 seconds.",
       640, 234, "19px Georgia, serif", "#cbb8e8", "center");
  LEVELS.forEach((L, i) => {
    const x = 190 + (i % 3) * 310, y = 290 + Math.floor(i / 3) * 150;
    const done = game.cleared.has(i);
    button(x, y, 280, 124, "", () => startLevel(i, i !== 0));
    c.beginPath(); c.roundRect(x, y, 280, 124, 10);
    c.fillStyle = "rgba(36,27,61,.94)"; c.fill();
    c.strokeStyle = done ? "#2a9d8f" : "#ffd166"; c.lineWidth = 2; c.stroke();
    text(`${i + 1}. ${L.name}${done ? "  ✓" : ""}`, x + 140, y + 34,
         "bold 23px Georgia, serif", "#fff8e7", "center");
    text(L.sub, x + 140, y + 66, "italic 16px Georgia, serif", "#cbb8e8", "center");
    text(`${L.diffs.length} differences · ${Math.floor(L.time / 60)}:${String(L.time % 60).padStart(2, "0")}`,
         x + 140, y + 96, "17px Georgia, serif", "#ffd166", "center");
  });
  text("H hint · arrows + Enter magnifier · P pause · M mute",
       640, 646, "16px Georgia, serif", "rgba(233,222,252,.8)", "center");
}

function draw(now) {
  buttons.length = 0;
  const bg = c.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#241b3d"); bg.addColorStop(1, "#14101f");
  c.fillStyle = bg; c.fillRect(0, 0, W, H);

  if (game.state === "menu") { drawMenu(); return; }

  drawHeader(now);
  const t = SHOT ? 1600 : now;
  c.save(); c.translate(LEFT.x, LEFT.y); paintPanel(c, level(), [], t); c.restore();
  c.save(); c.translate(RIGHT.x, RIGHT.y); paintPanel(c, level(), level().diffs, t); c.restore();
  text("THE ORIGINAL", LEFT.x + PANEL_W / 2, LEFT.y + PANEL_H + 18,
       "bold 15px Georgia, serif", "rgba(233,222,252,.75)", "center");
  text("THE TWIN — IT LIES", RIGHT.x + PANEL_W / 2, RIGHT.y + PANEL_H + 18,
       "bold 15px Georgia, serif", "#ffb4a2", "center");
  drawMarkers(LEFT, now); drawMarkers(RIGHT, now);

  // hint pulse on both panels
  if (game.hintId && now < game.hintUntil) {
    const d = diffById(game.hintId);
    const pulse = 34 + Math.sin(now / 160) * 12;
    for (const o of [LEFT, RIGHT]) {
      c.beginPath(); c.arc(o.x + d.x, o.y + d.y, pulse, 0, Math.PI * 2);
      c.strokeStyle = "rgba(255,209,102,.95)"; c.lineWidth = 4;
      c.setLineDash([10, 8]); c.stroke(); c.setLineDash([]);
    }
  }
  // miss crosses
  game.misses = game.misses.filter((m) => now < m.until);
  for (const m of game.misses) {
    const o = m.side === "left" ? LEFT : RIGHT;
    c.strokeStyle = "#e63946"; c.lineWidth = 5; c.lineCap = "round";
    c.beginPath();
    c.moveTo(o.x + m.x - 14, o.y + m.y - 14); c.lineTo(o.x + m.x + 14, o.y + m.y + 14);
    c.moveTo(o.x + m.x + 14, o.y + m.y - 14); c.lineTo(o.x + m.x - 14, o.y + m.y + 14);
    c.stroke();
  }
  // keyboard magnifier
  if (game.cursor && game.state === "play") {
    const o = game.cursor.side === "left" ? LEFT : RIGHT;
    c.beginPath(); c.arc(o.x + game.cursor.x, o.y + game.cursor.y, 26, 0, Math.PI * 2);
    c.strokeStyle = "#fff8e7"; c.lineWidth = 3; c.stroke();
    c.beginPath(); c.arc(o.x + game.cursor.x, o.y + game.cursor.y, 3, 0, Math.PI * 2);
    c.fillStyle = "#ffd166"; c.fill();
  }

  drawFooter(now);

  if (game.state === "paused") {
    overlayPanel("Paused", ["The paintings wait.", "P or Enter to keep hunting."]);
    button(540, 470, 200, 56, "Keep hunting", () => { game.state = "play"; }, { primary: true });
  } else if (game.state === "done") {
    overlayPanel("Every lie found!", [
      `${level().name} cleared · mistakes ${game.mistakes} · best combo ×${Math.max(game.bestCombo, 1)}`,
      `Time bonus +${game.timeBonus} · level score ${game.levelScore}`,
      `Total ${game.totalScore}`,
    ]);
    button(420, 470, 200, 56, "Next painting →", () => startLevel(game.level + 1, true), { primary: true });
    button(660, 470, 200, 56, "Menu", () => { game.state = "menu"; });
  } else if (game.state === "campaign") {
    overlayPanel("Master of Twinlight!", [
      "All six paintings, every lie caught.",
      `Final score ${game.totalScore} · best combo ×${Math.max(game.bestCombo, 1)}`,
    ]);
    button(420, 470, 200, 56, "Play again", () => startLevel(0, false), { primary: true });
    button(660, 470, 200, 56, "Menu", () => { game.state = "menu"; });
  } else if (game.state === "over") {
    // reveal the ones that got away
    for (const id of remaining()) {
      const d = diffById(id);
      for (const o of [LEFT, RIGHT]) {
        c.beginPath(); c.arc(o.x + d.x, o.y + d.y, 34, 0, Math.PI * 2);
        c.strokeStyle = "#e63946"; c.lineWidth = 4; c.setLineDash([8, 7]); c.stroke(); c.setLineDash([]);
      }
    }
    overlayPanel("The light went.", [
      `${remaining().length} difference${remaining().length === 1 ? "" : "s"} stayed hidden (ringed in red).`,
      `Found ${game.found.size} of ${level().diffs.length} · score ${game.levelScore}`,
    ]);
    button(420, 470, 200, 56, "Try again", () => startLevel(game.level, true), { primary: true });
    button(660, 470, 200, 56, "Menu", () => { game.state = "menu"; });
  }
}

// ---------- loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (game.state === "play" && !SHOT) {
    game.timeLeft -= dt;
    const sec = Math.ceil(game.timeLeft);
    if (sec <= 10 && sec !== game.lastTickSecond && sec > 0) { game.lastTickSecond = sec; sfx.tick(); }
    if (game.timeLeft <= 0) {
      game.timeLeft = 0; game.state = "over"; sfx.lose();
    }
  }
  draw(now);
  requestAnimationFrame(frame);
}

// ---------- screenshot staging (real states, posed) ----------
function stageShot() {
  const now = performance.now();
  if (SHOT === "cover") {
    startLevel(0, false);
    game.found.set("sun", now - 900); game.found.set("sail", now - 900);
    game.levelScore = 225; game.combo = 2; game.timeLeft = 104;
    say("The sail took a stripe  +125  · combo ×2", 999999);
  } else if (SHOT === "play") {
    startLevel(3, true);
    game.found.set("moon", now - 900); game.found.set("lamp", now - 900);
    game.found.set("cat", now - 900);
    game.levelScore = 375; game.combo = 3; game.timeLeft = 88;
    say("The cat changed its coat  +150  · combo ×3", 999999);
  } else if (SHOT === "hint") {
    startLevel(1, true);
    game.found.set("apples", now - 900); game.found.set("buoy", now - 900);
    game.levelScore = 225; game.hints = 2; game.timeLeft = 121;
    game.hintId = "awning"; game.hintUntil = now + 999999;
    say("The atelier lamp leans toward one lie… (−150)", 999999);
  } else if (SHOT === "win") {
    startLevel(2, true);
    for (const id of level().diffs) game.found.set(id, now - 900);
    game.mistakes = 1; game.bestCombo = 5; game.timeLeft = 63;
    game.levelScore = 1075; finishLevel();
  }
}
if (SHOT) stageShot();
requestAnimationFrame(frame);
