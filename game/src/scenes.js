// Twinlight Atelier — scene definitions.
// Each level is one hand-composed harbour-town picture painted twice.
// The right panel applies a set of small, fair mutations (a colour, a count,
// a missing prop, a moved sign); every mutation carries the exact spot a
// player must click, in panel coordinates (600 x 520).

export const PANEL_W = 600;
export const PANEL_H = 520;

// The full pool of possible differences. x/y/r is the click target.
// `label` is shown in the found-list so a find reads as a discovery.
export const DIFF_POOL = [
  { id: "sun",       x: 492, y: 92,  r: 44, label: "The sun changed colour" },
  { id: "moon",      x: 96,  y: 74,  r: 34, label: "A crescent appeared" },
  { id: "birds",     x: 250, y: 84,  r: 52, label: "One bird left the flock" },
  { id: "cloud",     x: 150, y: 128, r: 56, label: "A cloud drifted away" },
  { id: "flag",      x: 318, y: 168, r: 34, label: "The tower flag swapped" },
  { id: "clock",     x: 318, y: 228, r: 34, label: "The clock tells another hour" },
  { id: "window",    x: 176, y: 300, r: 34, label: "A window went dark" },
  { id: "awning",    x: 452, y: 318, r: 52, label: "The awning stripes flipped" },
  { id: "sign",      x: 452, y: 272, r: 40, label: "The shop sign changed" },
  { id: "apples",    x: 66,  y: 356, r: 46, label: "Apples ripened on the tree" },
  { id: "cat",       x: 540, y: 404, r: 38, label: "The cat changed its coat" },
  { id: "lamp",      x: 240, y: 392, r: 36, label: "A lamp went out" },
  { id: "sail",      x: 150, y: 452, r: 52, label: "The sail took a stripe" },
  { id: "boat2",     x: 420, y: 462, r: 52, label: "A little boat vanished" },
  { id: "buoy",      x: 316, y: 486, r: 34, label: "The buoy changed its bands" },
  { id: "flowers",   x: 330, y: 410, r: 46, label: "The flowerbed bloomed blue" },
  { id: "chimney",   x: 214, y: 222, r: 36, label: "Chimney smoke curled away" },
  { id: "stars",     x: 400, y: 60,  r: 48, label: "Stars came out early" },
];

export const LEVELS = [
  {
    name: "Dawn Harbour", sub: "First light over the water",
    time: 150, diffs: ["sun", "birds", "window", "sail", "cat"],
    sky: ["#f7c873", "#f2a56b", "#d97b6c"], sea: ["#3e7d8c", "#27586b"],
    hill: "#7a5a78", roof: "#a34a4a", wall: "#f3e2c7", accent: "#e4572e",
    sun: "#ffd166", sunAlt: "#ff8fa3", night: 0,
  },
  {
    name: "Market Morning", sub: "Stripes, signs and apples",
    time: 150, diffs: ["cloud", "awning", "sign", "apples", "lamp", "buoy"],
    sky: ["#aee3f5", "#7fc8e8", "#5aa7d6"], sea: ["#2e8b9a", "#1d5f73"],
    hill: "#5d8a6a", roof: "#c25e3a", wall: "#fdf3d8", accent: "#2a9d8f",
    sun: "#fff3b0", sunAlt: "#ffb703", night: 0,
  },
  {
    name: "Golden Afternoon", sub: "The clock is lying somewhere",
    time: 140, diffs: ["flag", "clock", "chimney", "flowers", "boat2", "birds", "window"],
    sky: ["#f9d976", "#f39f5a", "#e76f51"], sea: ["#457b9d", "#264653"],
    hill: "#6d597a", roof: "#9d4edd", wall: "#ffe8d6", accent: "#e76f51",
    sun: "#ffe66d", sunAlt: "#f4845f", night: 0,
  },
  {
    name: "Violet Dusk", sub: "Lamps on, windows lit",
    time: 140, diffs: ["moon", "stars", "lamp", "cat", "sail", "sign", "apples", "cloud"],
    sky: ["#5a4a8a", "#7b5ea7", "#c97b84"], sea: ["#2b3a67", "#1b2440"],
    hill: "#3d3465", roof: "#5e548e", wall: "#e9defc", accent: "#ffb4a2",
    sun: "#f4a261", sunAlt: "#e9c46a", night: 0.55,
  },
  {
    name: "Lantern Night", sub: "Small lights, smaller lies",
    time: 130, diffs: ["stars", "moon", "window", "lamp", "flag", "buoy", "flowers", "boat2", "chimney"],
    sky: ["#1b2340", "#26315e", "#3a4470"], sea: ["#16233f", "#0d1626"],
    hill: "#232a4a", roof: "#3f4a7a", wall: "#cfd8f5", accent: "#ffd166",
    sun: "#e8e6df", sunAlt: "#ffd166", night: 1,
  },
  {
    name: "The Atelier Test", sub: "Everything, all at once",
    time: 150,
    diffs: ["sun", "birds", "clock", "awning", "apples", "cat", "sail", "buoy", "stars", "sign"],
    sky: ["#f6bd60", "#f28482", "#84a59d"], sea: ["#38618c", "#223f5e"],
    hill: "#5f6c7b", roof: "#b5654d", wall: "#f7ede2", accent: "#f28482",
    sun: "#ffd166", sunAlt: "#84a59d", night: 0.25,
  },
];

export function diffById(id) {
  return DIFF_POOL.find((d) => d.id === id);
}

// Deterministic jitter so each level's town sits slightly differently,
// identical in both panels.
export function seeded(seed) {
  let s = seed * 2654435761 % 4294967296;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}
