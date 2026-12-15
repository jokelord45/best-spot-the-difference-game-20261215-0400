// Twinlight Atelier — painting the twin pictures.
// One painter, called twice: the left panel plain, the right panel with a
// set of mutation ids applied. Everything is drawn in code; no assets.

import { PANEL_W, PANEL_H, seeded } from "./scenes.js";

function circle(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function rr(c, x, y, w, h, r, fill) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function poly(c, pts, fill) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); }
}
function line(c, x1, y1, x2, y2, stroke, w) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = stroke; c.lineWidth = w || 2; c.lineCap = "round"; c.stroke();
}

function paintSky(c, L, mut, rnd) {
  const g = c.createLinearGradient(0, 0, 0, 400);
  g.addColorStop(0, L.sky[0]); g.addColorStop(0.55, L.sky[1]); g.addColorStop(1, L.sky[2]);
  c.fillStyle = g; c.fillRect(0, 0, PANEL_W, PANEL_H);

  // Stars (night levels, or the "stars" mutation brings them early)
  const starAlpha = mut.has("stars") ? 0.95 : (L.diffs.includes("stars") ? L.night * 0.22 : L.night);
  if (starAlpha > 0.05) {
    const sr = seeded(99);
    for (let i = 0; i < 90; i++) {
      const x = sr() * PANEL_W, y = sr() * 230, r = 0.8 + sr() * 1.6;
      c.globalAlpha = starAlpha * (0.35 + sr() * 0.65);
      circle(c, x, y, r, "#ffffff");
    }
    c.globalAlpha = 1;
  }

  // Sun (or pale moon-disc at night) — colour is a possible difference
  const sunCol = mut.has("sun") ? L.sunAlt : L.sun;
  const glow = c.createRadialGradient(492, 92, 8, 492, 92, 110);
  glow.addColorStop(0, sunCol + "cc"); glow.addColorStop(1, sunCol + "00");
  c.fillStyle = glow; c.fillRect(370, 0, 230, 220);
  circle(c, 492, 92, 36, sunCol);
  circle(c, 492, 92, 36, null);
  c.strokeStyle = "rgba(255,255,255,.55)"; c.lineWidth = 3;
  c.beginPath(); c.arc(492, 92, 43, 0, Math.PI * 2); c.stroke();

  // Crescent — present at dusk/night, or added by mutation
  if (mut.has("moon") || (L.night > 0.4 && !L.diffs.includes("moon"))) {
    circle(c, 96, 74, 24, "#f6f1d3");
    circle(c, 108, 66, 21, L.sky[0]);
  }

  // Clouds
  const cloud = (x, y, s, a) => {
    c.globalAlpha = a; c.fillStyle = "#ffffff";
    for (const [dx, dy, r] of [[0, 0, 26], [-30, 6, 19], [30, 7, 20], [-8, -12, 20], [14, -9, 16]])
      circle(c, x + dx * s, y + dy * s, r * s, "#ffffff");
    c.globalAlpha = 1;
  };
  if (!mut.has("cloud")) cloud(150, 128, 1.15, 0.92);
  cloud(392, 140, 0.8, 0.75);
  cloud(70, 196, 0.62, 0.6);

  // Birds — one leaves the flock in the mutated panel
  const birds = [[206, 96], [238, 78], [268, 92], [296, 72], [226, 66]];
  const shown = mut.has("birds") ? birds.slice(0, 3) : birds;
  c.strokeStyle = "rgba(35,30,55,.85)"; c.lineWidth = 2.6; c.lineCap = "round";
  for (const [x, y] of shown) {
    c.beginPath();
    c.moveTo(x - 11, y); c.quadraticCurveTo(x - 4, y - 8, x, y);
    c.quadraticCurveTo(x + 4, y - 8, x + 11, y);
    c.stroke();
  }
  void rnd;
}

function paintHills(c, L) {
  poly(c, [[0, 330], [90, 262], [190, 318], [300, 272], [420, 326], [520, 282], [600, 330], [600, 420], [0, 420]], L.hill);
  c.globalAlpha = 0.35;
  poly(c, [[0, 360], [140, 306], [300, 352], [470, 312], [600, 356], [600, 420], [0, 420]], "#000000");
  c.globalAlpha = 1;
}

function house(c, L, x, y, w, h, roofCol) {
  rr(c, x, y, w, h, 4, L.wall);
  poly(c, [[x - 10, y + 4], [x + w / 2, y - 42], [x + w + 10, y + 4]], roofCol);
  c.globalAlpha = 0.16; c.fillStyle = "#000"; c.fillRect(x + w - 14, y, 14, h); c.globalAlpha = 1;
}
function windowPane(c, x, y, lit) {
  rr(c, x - 13, y - 16, 26, 32, 3, lit ? "#ffd166" : "#33415c");
  line(c, x, y - 16, x, y + 16, "rgba(60,45,40,.8)", 2.4);
  line(c, x - 13, y, x + 13, y, "rgba(60,45,40,.8)", 2.4);
  c.strokeStyle = "rgba(60,45,40,.9)"; c.lineWidth = 2.6;
  c.beginPath(); c.roundRect(x - 13, y - 16, 26, 32, 3); c.stroke();
}

function paintTown(c, L, mut, t) {
  // Left house with the possibly-dark window and the smoking chimney
  house(c, L, 92, 262, 118, 128, L.roof);
  rr(c, 202, 226, 20, 44, 3, "#8a5a4a"); // chimney stack
  if (!mut.has("chimney")) {
    c.fillStyle = "rgba(255,255,255,.8)";
    const bob = Math.sin(t / 900) * 2;
    circle(c, 214, 210 + bob, 10, "rgba(255,255,255,.75)");
    circle(c, 226, 192 + bob, 14, "rgba(255,255,255,.6)");
    circle(c, 242, 172 + bob, 18, "rgba(255,255,255,.45)");
  }
  windowPane(c, 126, 300, true);
  windowPane(c, 176, 300, !mut.has("window"));
  windowPane(c, 150, 348, L.night > 0.3);
  rr(c, 196, 330, 0, 0, 0, null);
  rr(c, 108, 338, 30, 52, 12, "#6b4a3a"); // door
  circle(c, 131, 366, 3, "#ffd166");

  // Clock tower in the middle
  rr(c, 284, 196, 68, 194, 5, L.wall);
  poly(c, [[276, 200], [318, 146], [360, 200]], L.roof);
  line(c, 318, 146, 318, 118, "#4a3a3a", 3.4);
  const flagCol = mut.has("flag") ? "#2a9d8f" : "#e4572e";
  const wave = Math.sin(t / 280) * 3;
  poly(c, [[318, 118], [348, 126 + wave], [318, 136]], flagCol);
  // clock face — hands move in the mutated panel
  circle(c, 318, 228, 25, "#fff8e7");
  c.strokeStyle = "#4a3a3a"; c.lineWidth = 3.4;
  c.beginPath(); c.arc(318, 228, 25, 0, Math.PI * 2); c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    line(c, 318 + Math.sin(a) * 19, 228 - Math.cos(a) * 19,
            318 + Math.sin(a) * 23, 228 - Math.cos(a) * 23, "#4a3a3a", 2);
  }
  const hour = mut.has("clock") ? 9.4 : 6.1;
  const ha = hour * Math.PI / 6, ma = (mut.has("clock") ? 0.42 : 0.08) * Math.PI * 2;
  line(c, 318, 228, 318 + Math.sin(ha) * 13, 228 - Math.cos(ha) * 13, "#2b2b3a", 4);
  line(c, 318, 228, 318 + Math.sin(ma) * 19, 228 - Math.cos(ma) * 19, "#2b2b3a", 2.6);
  circle(c, 318, 228, 3.4, "#e4572e");
  windowPane(c, 318, 300, true);
  rr(c, 303, 340, 30, 50, 13, "#5a4238");

  // Right shop: sign + striped awning
  house(c, L, 388, 252, 132, 138, L.accent);
  const signText = mut.has("sign") ? "TEA" : "PIE";
  rr(c, 408, 256, 88, 34, 6, "#3d2c4e");
  c.fillStyle = "#ffd166"; c.font = "bold 24px Georgia, serif";
  c.textAlign = "center"; c.textBaseline = "middle";
  c.fillText(signText, 452, 274);
  // awning stripes — order flips when mutated
  const cols = mut.has("awning") ? ["#f7ede2", L.accent] : [L.accent, "#f7ede2"];
  for (let i = 0; i < 8; i++) {
    c.fillStyle = cols[i % 2];
    c.beginPath();
    c.moveTo(392 + i * 16, 306); c.lineTo(408 + i * 16, 306);
    c.lineTo(412 + i * 16, 332); c.lineTo(388 + i * 16, 332);
    c.closePath(); c.fill();
    circle(c, 400 + i * 16, 332, 8, cols[i % 2]);
  }
  rr(c, 410, 342, 84, 48, 4, L.night > 0.3 ? "#ffd166" : "#bfe3ea");
  c.strokeStyle = "rgba(60,45,40,.85)"; c.lineWidth = 3;
  c.beginPath(); c.roundRect(410, 342, 84, 48, 4); c.stroke();
  line(c, 452, 342, 452, 390, "rgba(60,45,40,.7)", 2.4);
  // crates by the shop
  rr(c, 524, 360, 30, 30, 3, "#a9744f"); rr(c, 532, 334, 26, 26, 3, "#bc8659");
  line(c, 524, 375, 554, 375, "rgba(80,50,30,.6)", 2.4);
}

function paintQuay(c, L, mut, t) {
  // quay strip
  c.fillStyle = "#8d7d8f"; c.fillRect(0, 388, PANEL_W, 34);
  c.fillStyle = "rgba(0,0,0,.18)"; c.fillRect(0, 388, PANEL_W, 5);
  for (let x = 8; x < PANEL_W; x += 46) line(c, x, 396, x, 418, "rgba(0,0,0,.14)", 2);

  // Apple tree, left
  line(c, 66, 392, 66, 330, "#5a4238", 11);
  line(c, 66, 352, 40, 322, "#5a4238", 6); line(c, 66, 346, 94, 318, "#5a4238", 6);
  for (const [x, y, r] of [[66, 316, 42], [34, 340, 28], [98, 340, 28], [66, 288, 30]])
    circle(c, x, y, r, "#3f7d4e");
  for (const [x, y, r] of [[52, 306, 26], [84, 326, 24]])
    circle(c, x, y, r, "#4c945e");
  const appleCol = mut.has("apples") ? "#e63946" : "#7fb069";
  for (const [x, y] of [[44, 322], [72, 300], [92, 338], [58, 348], [82, 318], [38, 348]])
    circle(c, x, y, 6, appleCol);

  // Lamp post — lit or out
  line(c, 240, 420, 240, 356, "#2f2a3a", 5);
  line(c, 240, 356, 240, 348, "#2f2a3a", 5);
  const lampOn = !mut.has("lamp");
  if (lampOn) {
    const g = c.createRadialGradient(240, 380, 4, 240, 380, 58);
    g.addColorStop(0, "rgba(255,209,102,.85)"); g.addColorStop(1, "rgba(255,209,102,0)");
    c.fillStyle = g; c.fillRect(178, 318, 124, 124);
  }
  rr(c, 228, 366, 24, 28, 5, lampOn ? "#ffd166" : "#4a4a5e");
  poly(c, [[224, 368], [240, 354], [256, 368]], "#2f2a3a");

  // Flowerbed — blooms change colour
  rr(c, 282, 400, 96, 20, 9, "#5a4238");
  const bloom = mut.has("flowers") ? "#6a8eae" : "#ef6f9c";
  const fr = seeded(7);
  for (let i = 0; i < 14; i++) {
    const x = 292 + fr() * 76, y = 398 + fr() * 12;
    line(c, x, 414, x, y + 4, "#3f7d4e", 2.2);
    circle(c, x, y, 5.5, bloom); circle(c, x, y, 2.2, "#fff3b0");
  }

  // The cat — sits on the quay, or up on the crates when mutated
  const catX = mut.has("cat") ? 540 : 540;
  const catY = mut.has("cat") ? 404 : 404;
  drawCat(c, catX, catY, mut.has("cat") ? "#e9c46a" : "#3a3a4a", t);
}

function drawCat(c, x, y, col, t) {
  const tail = Math.sin(t / 500) * 6;
  c.strokeStyle = col; c.lineWidth = 5; c.lineCap = "round";
  c.beginPath(); c.moveTo(x + 14, y + 8);
  c.quadraticCurveTo(x + 30, y + 2, x + 28, y - 16 + tail); c.stroke();
  circle(c, x, y + 2, 15, col);              // body
  circle(c, x - 4, y - 16, 11, col);          // head
  poly(c, [[x - 14, y - 22], [x - 12, y - 34], [x - 4, y - 25]], col);
  poly(c, [[x + 2, y - 25], [x + 6, y - 35], [x + 9, y - 22]], col);
  circle(c, x - 8, y - 17, 2, "#ffd166"); circle(c, x, y - 17, 2, "#ffd166");
}

function paintSea(c, L, mut, t) {
  const g = c.createLinearGradient(0, 420, 0, PANEL_H);
  g.addColorStop(0, L.sea[0]); g.addColorStop(1, L.sea[1]);
  c.fillStyle = g; c.fillRect(0, 420, PANEL_W, PANEL_H - 420);
  // sun glitter path
  c.globalAlpha = 0.35; c.fillStyle = L.sun;
  const gr = seeded(31);
  for (let i = 0; i < 26; i++) {
    const y = 428 + gr() * 84, w = 14 + gr() * 42;
    c.fillRect(492 - w / 2 + (gr() - 0.5) * 60, y, w, 3);
  }
  c.globalAlpha = 1;
  // wavelets
  c.strokeStyle = "rgba(255,255,255,.4)"; c.lineWidth = 2.2; c.lineCap = "round";
  const wr = seeded(53);
  for (let i = 0; i < 22; i++) {
    const x = wr() * 560 + 10, y = 434 + wr() * 74;
    const ph = Math.sin(t / 700 + i) * 3;
    c.beginPath(); c.moveTo(x + ph, y);
    c.quadraticCurveTo(x + 12 + ph, y - 5, x + 24 + ph, y); c.stroke();
  }

  // Big sailboat, left — sail gains a stripe when mutated
  const bob = Math.sin(t / 800) * 2.5;
  line(c, 150, 470 + bob, 150, 402 + bob, "#4a3a3a", 4);
  poly(c, [[156, 408 + bob], [156, 462 + bob], [198, 462 + bob]], "#fff8e7");
  if (mut.has("sail")) {
    c.save();
    c.beginPath(); c.moveTo(156, 408 + bob); c.lineTo(156, 462 + bob); c.lineTo(198, 462 + bob);
    c.closePath(); c.clip();
    c.fillStyle = "#e4572e"; c.fillRect(150, 428 + bob, 56, 13);
    c.restore();
  }
  poly(c, [[144, 416 + bob], [144, 462 + bob], [112, 462 + bob]], "#f2d8a7");
  poly(c, [[104, 464 + bob], [202, 464 + bob], [186, 486 + bob], [120, 486 + bob]], "#8a4b3a");
  line(c, 104, 464 + bob, 202, 464 + bob, "#ffd166", 3.4);

  // Little boat, right — vanishes when mutated
  if (!mut.has("boat2")) {
    const b2 = Math.sin(t / 800 + 2) * 2.5;
    line(c, 420, 478 + b2, 420, 430 + b2, "#4a3a3a", 3.4);
    poly(c, [[425, 436 + b2], [425, 472 + b2], [456, 472 + b2]], "#ffe8d6");
    poly(c, [[376, 474 + b2], [464, 474 + b2], [450, 492 + b2], [390, 492 + b2]], "#38618c");
  }

  // Buoy — bands swap when mutated
  const bb = Math.sin(t / 600) * 2;
  const bands = mut.has("buoy") ? ["#2a9d8f", "#f7ede2", "#2a9d8f"] : ["#e63946", "#f7ede2", "#e63946"];
  poly(c, [[302, 502 + bb], [330, 502 + bb], [324, 472 + bb], [308, 472 + bb]], bands[0]);
  c.fillStyle = bands[1]; c.fillRect(305, 484 + bb, 22, 9);
  circle(c, 316, 468 + bb, 6, bands[2]);
}

// Paint one panel at the current transform origin.
export function paintPanel(c, level, mutatedIds, t) {
  const mut = new Set(mutatedIds);
  c.save();
  c.beginPath(); c.roundRect(0, 0, PANEL_W, PANEL_H, 12); c.clip();
  paintSky(c, level, mut, seeded(3));
  paintHills(c, level);
  paintTown(c, level, mut, t);
  paintSea(c, level, mut, t);
  paintQuay(c, level, mut, t);
  // gentle vignette so both panels feel like one printed picture
  const v = c.createRadialGradient(300, 250, 240, 300, 260, 480);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(20,10,40,.22)");
  c.fillStyle = v; c.fillRect(0, 0, PANEL_W, PANEL_H);
  c.restore();
  c.strokeStyle = "rgba(255,248,231,.85)"; c.lineWidth = 3;
  c.beginPath(); c.roundRect(1.5, 1.5, PANEL_W - 3, PANEL_H - 3, 12); c.stroke();
}
