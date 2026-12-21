// Forked from Token Weather Usage (Eric Cologni, Apache-2.0, github.com/augiefra/claude-mods). Changes: no cost pill, shorter gauges, wrapping rows, quick-send pills row.
// Token Weather Usage: one line above the prompt.
//   Terminal, blocks split by a thin rule:
//   ☁ 440k ▃▄▂▇▆ ▲ +8.4k │ 5h ━━╍╍── 37% · 2h22 │ 7d ━━━╍── 60% · 2d23h │ cache 52 min │ ≈ $4.32 (+$0.84 · +2% 5h) │ 2 agents
//   Desktop app: the same blocks as tinted, outlined pills.
//
// Weather, context and recent turns: adapted from the Token Weather example,
//   Copyright 2026 Anthropic PBC, SPDX-License-Identifier: Apache-2.0 (claude-code-playground).
// 5-hour and 7-day limits: written for this mod after HolyGrail's usage-meter
//   (https://github.com/HolyGrail/claude-mods/tree/main/plugins/usage-meter), without copying its code.
// Prompt cache: written for this mod after Daniel San's prompt-cache-control
//   (https://github.com/davila7/claude-code-templates, MIT), without copying its code.
//
// The engine reads on(...) and $.noun.method(...) from the source: they stay spelled out,
// and the functions that take $ live at the top level.

// ---------- Language ----------

// Labels in English or French. "auto" follows LC_ALL, LC_MESSAGES or LANG, then the runtime's
// locale; English unless one of them starts with "fr". The desktop app often sets none of
// them, so the language option (/config) is the sure way to pick.
const TEXT = {
  en: {
    level: { light: "Light", moderate: "Moderate", heavy: "Heavy", full: "Full" },
    turnsLeft: (n) => `≈${n} turns left`,
    percent: (n) => `${n}%`,
    labels: { five_hour: "5h", seven_day: "7d", spend_limit: "$" },
    day: "d",
    minute: "m",
    contextAlt: (word, percent, window) => `${word} · ${percent} of ${window}`,
    turnsAlt: (n) => `Tokens added by the last ${n} prompts`,
    gaugeAlt: (label, value) => `${label}: ${value} used`,
    cache: "cache",
    expired: "expired",
    compacted: "compacted",
    missed: "missed",
    causes: { model: "model changed", lapsed: "lapsed", prefix: "start changed" },
    underMinute: "< 1 min",
    cost: (usd) => (usd >= 100 ? `≈ $${Math.round(usd)}` : `≈ $${usd.toFixed(2)}`),
    resetsAt: (time) => `Resets at ${time}`,
    lastPrompt: (usd) => `+$${usd.toFixed(2)}`,
    lastPrompt5h: (points) => `+${decimal(points)}% 5h`,
    toRewrite: (tokens) => `${tokens} to rewrite`,
    newThread: "new thread",
    // $2.32, $182 from 100 dollars, < $0.01 under a cent.
    money: (usd) => (usd < 0.01 ? "< $0.01" : `$${amount(usd)}`),
    atStake: (what) => `${what} at stake`,
    // The cache's tooltip in the app, one line per item.
    tips: {
      warm: (time, oneHour, observed) => `Cache warm until ${time} (${oneHour ? "1-hour" : "5-minute"} lifetime, ${observed ? "observed" : "assumed"}).`,
      lastRead: (share, tokens) => `Last message: ${share} read from the cache (${tokens}).`,
      costs: (read, rewrite) => `Reading the context: ${read} a message. If it expires: ${rewrite} to write it again.`,
      saved: (usd) => `This thread: ${usd} saved by the cache.`,
      soon: (time, tokens, costs) =>
        `The cache expires at ${time}. Send your next message before then, or it writes ${tokens} tokens again${costs ? ` (${costs.rewrite} instead of ${costs.read})` : ""}.`,
      expired: (tokens, cost) => `The next message writes the whole context (${tokens}) again at full price${cost ? `, ${cost}` : ""}.`,
      compact: "/compact before going on: the context written again will be smaller.",
      newThread: "A new thread avoids this rewrite; a compaction would read it all again.",
      missed: (share, cause, tokens, surcharge) =>
        `This message read only ${share} from the cache (${cause}): it wrote ${tokens} tokens again${surcharge ? `, ${surcharge} more than a message served by the cache` : ""}.`,
      compacted: "Compacted: the next message writes a new, smaller cache.",
    },
    agents: (n) => (n === 1 ? "1 agent" : `${n} agents`),
    icons: { five_hour: "5-hour limit", seven_day: "7-day limit", spend_limit: "Spend limit", reset: "Resets in", cache: "Prompt cache", cost: "Session cost", lastPrompt: "Last prompt", agents: "Agents running" },
  },
  fr: {
    level: { light: "Léger", moderate: "Modéré", heavy: "Chargé", full: "Plein" },
    turnsLeft: (n) => `≈${n} tours restants`,
    percent: (n) => `${n} %`,
    labels: { five_hour: "5h", seven_day: "7j", spend_limit: "$" },
    day: "j",
    minute: "",
    contextAlt: (word, percent, window) => `${word} · ${percent} de ${window}`,
    turnsAlt: (n) => `Tokens ajoutés par les ${n} derniers prompts`,
    gaugeAlt: (label, value) => `${label} : ${value} consommés`,
    cache: "cache",
    expired: "expiré",
    compacted: "compacté",
    missed: "raté",
    causes: { model: "modèle changé", lapsed: "délai dépassé", prefix: "début modifié" },
    underMinute: "< 1 min",
    cost: (usd) => (usd >= 100 ? `≈ ${Math.round(usd)} $` : `≈ ${usd.toFixed(2).replace(".", ",")} $`),
    resetsAt: (time) => `Remise à zéro à ${time}`,
    lastPrompt: (usd) => `+${usd.toFixed(2).replace(".", ",")} $`,
    lastPrompt5h: (points) => `+${decimal(points).replace(".", ",")} % 5h`,
    toRewrite: (tokens) => `${tokens} à réécrire`,
    newThread: "nouveau fil",
    money: (usd) => (usd < 0.01 ? "< 0,01 $" : `${amount(usd).replace(".", ",")} $`),
    atStake: (what) => `${what} en jeu`,
    tips: {
      warm: (time, oneHour, observed) => `Cache chaud jusqu'à ${time} (durée ${oneHour ? "1 h" : "5 min"} ${observed ? "constatée" : "supposée"}).`,
      lastRead: (share, tokens) => `Dernier message : ${share} lu depuis le cache (${tokens}).`,
      costs: (read, rewrite) => `Relire le contexte : ${read} par message. S'il expire : ${rewrite} pour le réécrire.`,
      saved: (usd) => `Ce fil : ${usd} économisés grâce au cache.`,
      soon: (time, tokens, costs) =>
        `Le cache expire à ${time}. Envoie ton prochain message avant, sinon il réécrira ${tokens} tokens${costs ? ` (${costs.rewrite} au lieu de ${costs.read})` : ""}.`,
      expired: (tokens, cost) => `Le prochain message réécrira tout le contexte (${tokens}) au prix fort${cost ? `, ${cost}` : ""}.`,
      compact: "/compact avant de reprendre : le contexte réécrit sera plus petit.",
      newThread: "Un nouveau fil évite cette réécriture ; une compaction relirait tout.",
      missed: (share, cause, tokens, surcharge) =>
        `Ce message n'a lu que ${share} depuis le cache (${cause}) : il a réécrit ${tokens} tokens${surcharge ? `, ${surcharge} de plus qu'un message servi par le cache` : ""}.`,
      compacted: "Compacté : le prochain message écrira un cache neuf, plus petit.",
    },
    agents: (n) => (n === 1 ? "1 agent" : `${n} agents`),
    icons: { five_hour: "Limite 5 h", seven_day: "Limite 7 jours", spend_limit: "Plafond de dépense", reset: "Remise à zéro dans", cache: "Cache de prompt", cost: "Coût du fil", lastPrompt: "Dernier prompt", agents: "Agents en cours" },
  },
};
let T = TEXT.en;

// 2.32, or 182 from 100 dollars (cents dropped).
function amount(usd) {
  return Math.round(usd * 100) >= 10_000 ? String(Math.round(usd)) : usd.toFixed(2);
}

// "≈ $2.32"; under a cent, "< $0.01" alone.
function approx(usd) {
  return usd < 0.01 ? T.money(usd) : `≈ ${T.money(usd)}`;
}

// ---------- Context weather (Token Weather) ----------

const HISTORY = 12;
const BARS = "▁▂▃▄▅▆▇█";
// Context levels, calm to hot. The icon is the terminal's (single-column, no emoji); the app draws
// a layers icon and a bar in the level's tint (LEVEL_HEX).
const FORECAST = [
  { upTo: 50, id: "light", icon: "◔", color: "green" },
  { upTo: 75, id: "moderate", icon: "◑", color: "yellow" },
  { upTo: 90, id: "heavy", icon: "◕", color: "orange" },
  { upTo: Infinity, id: "full", icon: "●", color: "red" },
];
const LEVEL_HEX = { green: "#2f9e6e", yellow: "#d4a72c", orange: "#e07a2e", red: "#d64545" };

// Turn bars: tokens added by each recent prompt; the current prompt takes the weather's tint
// (colors readable on light and dark backgrounds), earlier ones stay grey.
const TURN_BARS = 5;

// The context pill's icon in the app: stacked layers (everything Claude rereads), in the level's tint.
// It is the pill's hover target, so it stays even though the app has its own context ring.
const WEATHER_ICON_SIZE = 15;
// The context bar: used share solid; a faint stretch past it shows where the next message will
// likely land (the recent average per message); faint notches at each quarter.
const CTX_BAR = 56;

// Hover cards: the app shows no SVG <title> tooltip, so each pill carries a card of its own,
// hidden until the pointer is over the pill, drawn above the band, in the app theme's own
// background and outline colors (tested in the app against a fixed dark card: this one reads better).
const CARD = { back: "background", line: "subtle" };
// The card behind the "+N" pill: the hidden pills in a tidy row, opening below it and growing leftward
// (the pill sits at the right end of the row). It belongs to the pill's hover group, so it stays open
// while the pointer is on it.
// side: "right" (default) lines the card up with the pill's right edge, "left" with its left edge.
// open: shown without hover (opened by a click).
function menuCard(Box, items, side = "right", open = false) {
  return Box({
    position: "absolute",
    top: 1,
    [side]: 0,
    display: open ? "flex" : "none",
    hover: { display: "flex" },
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 1,
    rowGap: 1,
    paddingX: 1,
    paddingY: 1,
    borderStyle: "round",
    borderColor: CARD.line,
    backgroundColor: CARD.back,
    children: items,
  });
}

function hoverCard(Box, Text, tip, scope, minWidth, bottom, top) {
  const nl = String.fromCharCode(10);
  const width = (minWidth ?? TIP_WIDTH + 4) - 4;
  // Each paragraph wraps to the card width; the first line of one may open with a bold label ("Sends:").
  const rows = [];
  for (const para of String(tip).split(nl)) {
    wrapVisible(para, width).split(nl).forEach((line, k) => rows.push({ line, isHead: k === 0 }));
  }
  // Tooltip markup: ** bold, __ underline, ^^ Claude orange (figures and times, the theme key, so it follows the theme), !! amber, ## grey, ~~ the app orange. A span may run
  // across wrapped lines, so the on/off state is carried row to row and reset at each paragraph.
  const marks = ["**", "__", "^^", "!!", "##", "~~"];
  const state = { bold: false, underline: false, color: undefined };
  const colorOf = { "^^": "claude", "!!": "#f0b429", "##": "#a3a3a3", "~~": SUGGEST_COLOR };
  const lines = rows.map((row, i) => {
    if (row.isHead) { state.bold = false; state.underline = false; state.color = undefined; }
    const text = row.line;
    const hasMark = marks.some((m) => text.includes(m));
    if (!hasMark) {
      const colon = row.isHead ? text.indexOf(": ") : -1;
      if (colon >= 3 && colon <= 26) {
        return Text({ key: "t" + i, children: [Text({ bold: true, children: text.slice(0, colon + 1) }), text.slice(colon + 1)] });
      }
    }
    const children = [];
    let buf = "";
    const flush = () => {
      if (!buf) return;
      const styled = state.bold || state.underline || state.color;
      children.push(styled ? Text({ bold: state.bold, underline: state.underline, ...(state.color ? { color: state.color } : {}), children: buf }) : buf);
      buf = "";
    };
    for (let p = 0; p < text.length; p++) {
      const two = text.slice(p, p + 2);
      if (!marks.includes(two)) { buf += text[p]; continue; }
      flush();
      if (two === "**") state.bold = !state.bold;
      else if (two === "__") state.underline = !state.underline;
      else state.color = state.color === colorOf[two] ? undefined : colorOf[two];
      p++;
    }
    flush();
    return Text({ key: "t" + i, children: children.length ? children : text });
  });
  // No key: a keyed Box would scope its own hover, and a hidden one is never hovered.
  return Box({
    position: "absolute",
    // top set: the card opens downward (for pills on the first row, where there is no room above).
    ...(top !== undefined ? { top } : { bottom: bottom ?? 1 }),
    left: 0,
    display: "none",
    ...(minWidth ? { minWidth } : {}),
    hover: scope ? { scope, display: "flex" } : { display: "flex" },
    flexDirection: "column",
    paddingX: 1,
    paddingY: 0,
    borderStyle: "round",
    borderColor: CARD.line,
    backgroundColor: CARD.back,
    children: lines,
  });
}

function levelSvg(color) {
  const c = LEVEL_HEX[color] ?? LEVEL_HEX.green;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WEATHER_ICON_SIZE}" height="${WEATHER_ICON_SIZE}" viewBox="0 0 24 24"><path fill="${c}" stroke="${c}" stroke-width="1.5" stroke-linejoin="round" d="M12 3 2.5 8 12 13l9.5-5z"/><path fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M2.5 12.5 12 17.5l9.5-5M2.5 17 12 22l9.5-5"/></svg>`;
}

function contextBarSvg(cur, color) {
  const width = CTX_BAR;
  const { height } = GAUGE;
  const radius = height / 2;
  const c = LEVEL_HEX[color] ?? LEVEL_HEX.green;
  const used = Math.min(width, (bound(cur.percent) / 100) * width);
  const step = avgDelta();
  const next = step ? Math.min(width, used + (step / cur.window) * width) : used;
  let body = `<rect width="${width}" height="${height}" fill="${TRACK}"/>`;
  if (next > used + 0.5) body += `<rect x="${used.toFixed(1)}" width="${Math.max(1.5, next - used).toFixed(1)}" height="${height}" fill="${c}" fill-opacity="0.35"/>`;
  body += `<rect width="${used.toFixed(1)}" height="${height}" fill="${c}"/>`;
  for (const q of [0.25, 0.5, 0.75]) body += `<rect x="${(q * width - 0.5).toFixed(1)}" width="1" height="${height}" fill="rgba(127,127,127,0.45)"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><clipPath id="ctxclip"><rect width="${width}" height="${height}" rx="${radius}"/></clipPath></defs><g clip-path="url(#ctxclip)">${body}</g></svg>`;
}

// Average tokens a message added lately (messages that added nothing, such as a compaction, left out).
function avgDelta() {
  const d = turnDeltas().filter((x) => x > 0);
  return d.length ? d.reduce((a, b) => a + b, 0) / d.length : 0;
}

// Messages left before the window is full, at the recent pace. Null until there is a pace.
function turnsLeft(cur) {
  const step = avgDelta();
  if (!step) return null;
  return Math.max(0, Math.floor((cur.window - cur.tokens) / step));
}

// ▲ the last message added far more than usual; ▼ the context shrank (a compaction); ▬ steady.
function trendArrow() {
  if (readings.length < 3) return "";
  const n = readings.length;
  if (readings[n - 1].tokens < readings[n - 2].tokens) return "▼";
  const d = turnDeltas();
  const last = d[d.length - 1];
  const before = d.slice(0, -1).filter((x) => x > 0);
  if (!before.length) return "▬";
  const avg = before.reduce((a, b) => a + b, 0) / before.length;
  return last > 1.5 * avg ? "▲" : "▬";
}

function turnsText(n) {
  return T.turnsLeft(n > 99 ? "99+" : n);
}

// Context readings: { tokens, window, percent }, oldest first.
let readings = [];
// Each session's readings are kept in $.store, so the bars come back after a restart.
const TURNS_PREFIX = "turns:";
const TURNS_KEEP_MS = 8 * 24 * 3_600_000;
let turnsKey = null;

// ---------- Account limits ----------

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
// Length of each window; without one (spend cap), no elapsed-time marker.
const SPANS = { five_hour: 5 * HOUR, seven_day: 7 * DAY };
// Display order; an unknown window goes last.
const ORDER = ["five_hour", "seven_day", "spend_limit"];
// Pace = share used minus share of time elapsed, in points.
// Above 0: using faster than time; beyond 15, or at 90% used: alert.
const PACE_ALERT = 15;
const USED_ALERT = 90;
// Limits belong to the account: the latest reading, across sessions, lives in $.store.
const SHARED_KEY = "limits";
// Set once the first-load hint about the ringed icons has shown.
const HOVER_HINT_KEY = "hoverHintShown";

// Latest known reading: { at (ms), list: SessionRateLimit[] }.
let limits = { at: 0, list: [] };
let ticker = null;

// ---------- Prompt cache ----------

// The cache keeps the start of the conversation for 5 minutes, or 1 hour; each request that
// reads it starts the time again, counted from the request's start. Once it lapses, the next
// message writes the whole context again. Mods get the token counts, not the lifetime: it is
// inferred (Claude Code's rules, then what the traffic shows).
const TTL = { "5m": 5 * MINUTE, "1h": HOUR };
// Yellow under 10 minutes left.
const CACHE_SOON = 10 * MINUTE;
// From this context size, an expired cache suggests /compact before going on.
const COMPACT_AT = 100_000;
// Claude Code's default is near 400K on many native 1M-context models, but the setting and
// model can change. effectiveAdviceThresholds() uses the live context reading and environment.
const DEFAULT_LARGE_CONTEXT = 400_000;
// A request that read less than half its prompt from the cache, and wrote more than this, missed.
const MISS_SHARE = 50;
const MISS_WRITE = 1_000;
// From this share read from the cache, the pill shows the time left alone.
const GOOD_HIT = 90;
// Last main-loop request: { at, model, read, write, fresh, cause }.
let cache = null;
// True from a compaction of the main conversation until its next request: the cache that
// request writes is a new one, neither expired nor missed.
let compacted = false;
// Lifetime seen in the traffic ("5m" | "1h"), which beats the rules.
let seenTtl = null;
// What the cache saved this session, in dollars: each request's tokens read from the cache,
// at the input price minus the cache-read price.
let savedUsd = 0;

// Anthropic first-party list prices, USD per million tokens, as of 2026-09-25: input and cache
// read. Cache writes follow from input: 1.25× for the 5-minute lifetime, 2× for 1 hour.
// Update this table, and its date, when the prices change. A model missing here shows tokens only.
const PRICES = {
  "claude-fable-5-1": { input: 10, read: 0.25 },
  "claude-mythos-5-1": { input: 10, read: 0.25 },
  "claude-fable-5": { input: 10, read: 1 },
  "claude-opus-5-5": { input: 4, read: 0.2 },
  "claude-opus-5": { input: 5, read: 0.5 },
  "claude-opus-4-8": { input: 5, read: 0.5 },
  "claude-opus-4-7": { input: 5, read: 0.5 },
  "claude-opus-4-6": { input: 5, read: 0.5 },
  "claude-sonnet-5-5": { input: 2, read: 0.2 },
  "claude-sonnet-5": { input: 2, read: 0.2 },
  "claude-sonnet-4-6": { input: 3, read: 0.3 },
  "claude-haiku-4-5": { input: 1, read: 0.1 },
};
// Environment switches read at session start.
let cacheEnv = {};
let cacheTicker = null;
let cacheKey = "";

// Session cost in dollars, as /cost totals it; null where the host keeps no ledger.
let cost = null;
// What the last prompt added to it (its subagents included), and the total it started from.
let lastPrompt = null;
let promptBase = null;
// The same in points of the 5-hour limit (an account figure: other sessions running at the
// same time count in it), and the reading it started from.
let lastPrompt5h = null;
let promptBase5h = null;

// Subagents running now: { id, description, type }.
let agents = [];
let agentsKey = "";

// ---------- Layout ----------

const SEP = "│";
const TEXT_CELLS = 6;
const GAUGE = { width: 40, height: 9 };
const TONES = {
  calm: { svg: "#3fa66b", text: "green" },
  // The theme's "yellow" is bright yellow in the app, unreadable on the yellow pill: a deep amber.
  fast: { svg: "#d9962b", text: "#a8690a" },
  alert: { svg: "#d64545", text: "red" },
};
const TRACK = "rgba(127,127,127,0.2)";
// Hatching of the gap when using slower than time: grey stripes on the gauge's track.
// Desktop pills: a light tint and a strong outline per block, readable on light and dark themes.
const TINTS = {
  context: ["rgba(47,104,192,0.10)", "rgba(47,104,192,0.7)"],
  five_hour: ["rgba(63,166,107,0.13)", "rgba(63,166,107,0.7)"],
  seven_day: ["rgba(140,100,210,0.13)", "rgba(140,100,210,0.7)"],
  spend_limit: ["rgba(184,140,40,0.13)", "rgba(184,140,40,0.7)"],
  calm: ["rgba(27,161,196,0.11)", "rgba(27,161,196,0.7)"],
  fast: ["rgba(217,150,43,0.14)", "rgba(217,150,43,0.7)"],
  alert: ["rgba(214,69,69,0.12)", "rgba(214,69,69,0.7)"],
  cost: ["rgba(184,140,40,0.13)", "rgba(184,140,40,0.7)"],
  agents: ["rgba(196,80,127,0.11)", "rgba(196,80,127,0.7)"],
};
// Small outlined icons in the app, each in its pill's color (the alt text is required: a
// drawing without one is dropped). The clock before a reset time takes the pill's color too.
const ICON_SIZE = 16;
const SMALL_ICON = 14;
const ICONS = {
  // Gauge and speech bubble are drawn around y=11.5: half a unit down centres them like the others.
  gauge: (c) =>
    `<g transform="translate(0 0.5)"><path d="M3.6 18.5a9.5 9.5 0 1 1 16.8 0" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/><path d="M12 14.5l4.3-4.6" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="14.5" r="1.7" fill="${c}"/></g>`,
  calendar: (c) =>
    `<rect x="3" y="4.5" width="18" height="17" rx="3" fill="none" stroke="${c}" stroke-width="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/><text x="12" y="19.2" font-size="8.5" font-weight="700" font-family="-apple-system,Helvetica,Arial,sans-serif" text-anchor="middle" fill="${c}">7</text>`,
  // A clock turning back: the time left before the window starts over.
  clock: (c) =>
    `<path d="M4.2 13A8 8 0 1 0 6.6 6.2" fill="none" stroke="${c}" stroke-width="2.1" stroke-linecap="round"/><path d="M3.4 3.6v4.2h4.2" fill="none" stroke="${c}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 8v4.6l3 1.8" fill="none" stroke="${c}" stroke-width="2.1" stroke-linecap="round"/>`,
  bolt: (c) => `<path d="M13.2 2 4 13.6h7.2L10.4 22l9.2-11.6h-7.2z" fill="${c}" fill-opacity="0.18" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`,
  coin: (c) =>
    `<circle cx="12" cy="12" r="9.5" fill="${c}" fill-opacity="0.16" stroke="${c}" stroke-width="2"/><path d="M15 8.8c-.5-1-1.6-1.6-3-1.6-1.7 0-3 .9-3 2.2s1.3 1.8 3 2.1 3 .9 3 2.2-1.3 2.3-3 2.3c-1.4 0-2.5-.6-3.1-1.6M12 5.6v1.6M12 16.8v1.6" fill="none" stroke="${c}" stroke-width="1.9" stroke-linecap="round"/>`,
  // A speech bubble: what the last prompt cost.
  prompt: (c) =>
    `<g transform="translate(0 0.5)"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4H6.5A2.5 2.5 0 0 1 4 13.5z" fill="${c}" fill-opacity="0.14" stroke="${c}" stroke-width="2" stroke-linejoin="round"/><path d="M8.5 8.5h7M8.5 11.5h4.5" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/></g>`,
  // A small robot: subagents at work.
  agents: (c) =>
    `<rect x="4" y="7.5" width="16" height="12.5" rx="3.5" fill="${c}" fill-opacity="0.14" stroke="${c}" stroke-width="2"/><path d="M12 7.5V4M2 12.5v3M22 12.5v3" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="3.2" r="1.3" fill="${c}"/><circle cx="9" cy="13" r="1.5" fill="${c}"/><circle cx="15" cy="13" r="1.5" fill="${c}"/><path d="M9.5 16.8h5" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round"/>`,
};
// Icon color per block: deeper than the pill's tint, readable on light and dark backgrounds.
const ICON_COLORS = { five_hour: "#3a9a62", seven_day: "#8a5fd0", spend_limit: "#b8892a", calm: "#1b9cbe", fast: "#d9962b", alert: "#d64545", cost: "#b8892a", agents: "#c4507f" };
const LIMIT_ICONS = { five_hour: "gauge", seven_day: "calendar", spend_limit: "coin" };
// Columns the terminal may cover at the end of the band.
const RESERVED_COLUMNS = 2;

export function register(on, options) {
  const language = options?.language;
  sceneSetting = String(options?.scene ?? "blocks").toLowerCase();

  on("session.start", async ($, e, next) => {
    ticker?.cancel();
    cacheTicker?.cancel();
    T = TEXT[await languageOf($, language)];
    readings = [];
    limits = { at: 0, list: [] };
    cache = null;
    compacted = false;
    seenTtl = null;
    savedUsd = 0;
    lastPrompt = null;
    lastPrompt5h = null;
    cacheKey = "";
    cacheEnv = await cacheEnvOf($);
    turnsKey = TURNS_PREFIX + (await $.session.id());
    await restoreTurns($);
    // The scene picked from the context pill's menu, kept across sessions, wins over the scene option.
    try {
      const picked = await $.store.get(SCENE_KEY);
      if (SCENES.includes(picked)) sceneSetting = picked;
    } catch {
      // No store here: the scene option stands.
    }
    // Once ever, across sessions: the ringed icons open the details.
    try {
      if (!(await $.store.get(HOVER_HINT_KEY))) {
        await $.store.set(HOVER_HINT_KEY, true);
        $.ui.toast("Hover the ringed icons on the usage pills for details.");
      }
    } catch {
      // No store: no hint.
    }
    const usage = await $.session.usage();
    pushReading(usage.context);
    cost = usage.cost?.usd ?? null;
    promptBase = cost;
    promptBase5h = fiveHourOf(usage.rateLimits);
    agents = [];
    agentsKey = "";
    await refreshAgents($);
    // On start or reload the local reading may be stale (an idle session): the shared reading
    // wins, and the local one is published only when none exists yet.
    await adoptShared($);
    if (limits.list.length === 0 && usage.rateLimits.length > 0) await shareLimits($, usage.rateLimits);
    // Every minute: elapsed time moves on, and another session may have measured something newer.
    ticker = $.clock.every(MINUTE, async () => {
      await adoptShared($);
      $.ui.invalidate("ui.render");
    });
    // The cache countdown: a redraw only when its text changes.
    // and the agents running, which start and end between turns.
    cacheTicker = $.clock.every(10_000, async () => {
      const key = cacheText(cacheState(await $.clock.now()));
      const changed = await refreshAgents($);
      if (key !== cacheKey || changed) {
        cacheKey = key;
        $.ui.invalidate("ui.render");
      }
    });
    $.ui.invalidate("ui.render");
    return next(e);
  });

  on("session.end", async ($, e, next) => {
    // A real end (exit, or process stopped); /clear, /resume and disconnect keep the tickers.
    if (e.reason === "prompt_input_exit" || e.reason === "other") {
      ticker?.cancel();
      cacheTicker?.cancel();
    }
    return next(e);
  });

  // Each main-loop request: how much of its prompt the cache served (subagents have their own).
  on("turn.step", async function* ($, e, next) {
    if (e.agentId) return yield* next(e);
    const at = await $.clock.now();
    const result = yield* next(e);
    if (result?.usage) {
      recordRequest(at, result.usage, e.model);
      // The request may have started an agent.
      await refreshAgents($);
      $.ui.invalidate("ui.render");
    }
    return result;
  });

  // One context reading after each main turn (not subagents' turns).
  on("turn.complete", async ($, e, next) => {
    const result = await next(e);
    // A subagent's turn: it may have just finished.
    if (e.agentId) {
      if (await refreshAgents($)) $.ui.invalidate("ui.render");
      return result;
    }
    // After each answer: ask Haiku for three likely next replies, without holding the turn up.
    if (e.reason === "answer") refreshSuggestions($).catch(() => undefined);
    try {
      const usage = await $.session.usage();
      pushReading(usage.context);
      if (usage.cost) {
        cost = usage.cost.usd;
        if (promptBase !== null && cost >= promptBase) lastPrompt = cost - promptBase;
        promptBase = cost;
      }
      // A window that reset in between gives no share.
      const now5h = fiveHourOf(usage.rateLimits);
      if (now5h !== null) {
        lastPrompt5h = promptBase5h !== null && now5h >= promptBase5h ? Math.round((now5h - promptBase5h) * 10) / 10 : null;
        promptBase5h = now5h;
      }
      await saveTurns($);
      $.ui.invalidate("ui.render");
    } catch {
      // No reading this turn: the line keeps the previous one.
    }
    return result;
  });

  // A compaction of the main conversation: the context drops now, not at the end of the next
  // prompt. Its size comes from the compaction's result (or, missing, the live figures); the
  // next request writes a new cache, which is neither expired nor a miss.
  on("session.compact", async ($, e, next) => {
    const result = await next(e);
    if (e.agentId || e.trigger === "precompute" || !result || typeof result.skip === "string") return result;
    try {
      const last = readings[readings.length - 1];
      if (Number.isFinite(result.tokensAfter) && result.tokensAfter > 0 && last?.window > 0) {
        pushReading({ tokens: result.tokensAfter, window: last.window });
      } else {
        pushReading((await $.session.usage()).context);
      }
      compacted = true;
      await saveTurns($);
      $.ui.invalidate("ui.render");
    } catch {
      // No reading: the line catches up at the end of the next prompt.
    }
    return result;
  });

  on("session.measure", async ($, e, next) => {
    if (e.changed.includes("rateLimits") && e.rateLimits.length > 0) await shareLimits($, e.rateLimits);
    if (e.cost) cost = e.cost.usd;
    $.ui.invalidate("ui.render");
    return next(e);
  });

  on("ui.render", { component: "AbovePrompt" }, async ($, e, next) => {
    const props = e.props ?? e;
    if (props.hasSurvey) return next(e);
    const elements = $.ui.resolve(e);
    const now = await $.clock.now();
    await decideScene($, elements, e.surface, props.bodyColumns);
    const pills = drawPills($, elements, !!props.isWorking, props.bodyColumns);
    const hasUsage = readings.length > 0 || limits.list.length > 0;
    const line = hasUsage ? drawLine(elements, e.surface, props.bodyColumns, now, undefined, $, true) : null;
    // Mods placed after us draw below our rows; an empty drawing adds no blank line.
    const below = await next(e);
    const rows = [pills, line, isBlank(below) ? null : below].filter(Boolean);
    const scene = sceneBox(elements, props.bodyColumns);
    return elements.Box({ flexDirection: "column", rowGap: "xs", paddingTop: "xs", children: scene ? [scene, ...rows] : rows });
  });

  // A new prompt makes the old suggestions stale.
  on("prompt.submit", ($, e, next) => {
    suggestRun++;
    if (suggestions.length > 0) {
      suggestions = [];
      $.ui.invalidate("ui.render");
    }
    return next(e);
  });

  // This mod replaces the synced Token Weather Usage plugin: drop its row so the band shows ours once.
  on("ui.render", { component: "AbovePromptList" }, async ($, e, next) => {
    const props = e.props ?? e;
    const rows = (props.rows ?? []).filter((r) => !String(r.plugin).includes("token-weather-usage"));
    return next({ ...e, props: { ...e.props, rows } });
  });
}

// Quick-send pills: the weather word docked left, then one pill per prompt.
// handy always; handoff once the context passes HANDOFF_FROM_PERCENT (of the auto-compact point).
const HANDOFF_FROM_PERCENT = 50;
// The "new session" caption under the level word, from this share on.
const CAPTION_FROM_PERCENT = 75;
// Outline around the new-session link, in lightning yellow so it catches the eye.
const NEW_OUTLINE = "#e0b000";
// The weather label in lighter shades where the theme's blue and magenta are hard to read on dark.
const WEATHER_TEXT = LEVEL_HEX;
// What relay sends: Claude asks what to carry over, then starts a fresh session with only that.
const RELAY_PROMPT = "Start a new session with a handoff of this work. Do not ask me what to include; judge it from where this conversation went. First write a catch-up file for this session (what was covered, decisions and why, open items, files changed, test status) in the repo's docs, or in the scratchpad if the repo has no fitting place. If I named a task for the new session, give it a brief with the facts that task needs plus the file path. Otherwise give it only a 3 to 5 line overview of this session plus the file path. Start it fresh, not as a copy of this conversation.";
// Relay fills the prompt box instead of sending: the person presses Enter, so the turn is their own
// message and the app lets Claude start a session from it (a pill-submitted prompt counts as automated).
function fillRelay($) {
  $.prompt.fill({ text: RELAY_PROMPT, mode: "replace" }).catch((err) => $.ui.toast("could not fill the prompt: " + String((err && err.message) || err).slice(0, 160)));
}
// Fill a pill takes under the pointer: the same color, stronger.
const hoverFill = (fill) => fill.replace("0.16)", "0.34)");
// Ring around the handoff pill, in the weather's color: [fill, outline].
const SKY_RINGS = {
  green: ["rgba(47,158,110,0.16)", "rgba(47,158,110,0.9)"],
  orange: ["rgba(224,122,46,0.16)", "rgba(224,122,46,0.9)"],
  yellow: ["rgba(217,150,43,0.16)", "rgba(217,150,43,0.9)"],
  cyan: ["rgba(27,161,196,0.16)", "rgba(27,161,196,0.9)"],
  blue: ["rgba(47,104,192,0.16)", "rgba(47,104,192,0.9)"],
  magenta: ["rgba(140,100,210,0.16)", "rgba(140,100,210,0.9)"],
  red: ["rgba(214,69,69,0.16)", "rgba(214,69,69,0.9)"],
};
const FOLLOW_UPS = [
  { label: "next", prompt: "What's next?" },
  // Group pills: hovering or clicking one opens its options.
  { label: "explain", options: [
    { label: "tldr", prompt: "Give me a TL;DR of your last answer." },
    { label: "eli5", prompt: "Explain your last answer like I'm five." },
    { label: "elab", prompt: "Elaborate on your last answer." },
  ] },
  { label: "review", options: [
    { label: "opinion", prompt: "What's your opinion?" },
    { label: "recap", prompt: "Recap the whole session so far." },
  ] },
  { label: "improve", options: [
    { label: "refactor", prompt: "Look for ways to make the code we touched in this session simpler without changing what it does: duplication, dead code, deep nesting, unclear names, and helpers that already exist elsewhere in the repo. List each change with its file and why it helps, ranked by payoff, and say what tests cover it. Then ask me which ones to make." },
    { label: "audit", prompt: "Audit the work from this session for bugs, missed edge cases, security issues, and anything left unfinished or untested. For each finding give the file and line, how serious it is, and the fix. Rank them by severity. Don't change anything yet." },
    { label: "brainstorm", prompt: "Brainstorm 4 or 5 different approaches to what we're working on, including at least one unconventional one. Give each a one-line trade-off, then say which you'd pick and why. Don't build anything yet." },
    { label: "skill", prompt: "Turn what we just did into a reusable Claude Code skill: a SKILL.md with a clear name, a description that says when to use it, and the steps in order. Show it to me before you save it." },
  ] },
];
// Turns left shows only under this many, and in amber under TURNS_WARN.
const TURNS_SHOW = 30;
const TURNS_WARN = 10;
const TURNS_WARN_COLOR = "#f0b429";
// The group menu opened by a click ("explain", "review", "more"), or null. Hover opens them too.
let openMenu = null;

// The caption under the weather: a recommendation that firms up, and warms in color, as the context fills.
function contextNote(percent) {
  if (percent >= 90) return { text: "start a new session now", color: "#ff6b6b" };
  return { text: "new session recommended", color: "#f0883e" };
}

// Hover text for the weather: what carrying the context costs. Prices are API list prices, so on a
// subscription they are equivalents, not a bill.
function weatherTip(cur) {
  const nl = String.fromCharCode(10);
  const lines = [
    `**What it is:** everything Claude rereads on each message: the chat, files it opened, tool output, the system prompt. You are at ^^${short(cur.tokens)}^^ of ^^${short(cur.window)}^^ tokens (^^${Math.round(cur.percent)}%^^), the point where auto-compact starts${cur.full > cur.window ? ` (the model's full window is ^^${short(cur.full)}^^)` : ""}.`,
  ];
  const price = cache ? priceOf(cache.model) : null;
  const cost = price ? ` Each message now costs **^^${approx((cur.tokens * price.read) / 1e6)}^^** just to reread it (cache prices).` : "";
  lines.push(`**Why it matters:** the bigger it gets, the more each message costs and the more of your limits it uses.${cost} Very full sessions also get less sharp, and auto-compact summarizes older parts, which can drop details.`);
  const step = avgDelta();
  const left = turnsLeft(cur);
  if (step && left !== null) lines.push(`**Pace:** about ^^+${short(Math.round(step))}^^ per message lately, so ^^${left > 99 ? "99+" : left}^^ messages until auto-compact. ▲ means the last message added far more than usual.`);
  if (lastPrompt5h !== null && lastPrompt5h >= 0.1) lines.push(`**Last message:** about ^^${lastPrompt5h.toFixed(1)}^^ points of the 5-hour limit.`);
  lines.push(cur.percent >= 50
    ? "**What to do:** start a new session with a handoff (the **new** pill). It starts small again, so each message costs far less."
    : "**What to do:** nothing yet. Past about half, a new session with a handoff (the **new** pill) is cheaper than carrying on.");
  return lines.join(nl);
}

// Narrow windows: hide the least important pills, last to go first, until the first row fits. Widths are
// estimates in pixels (the app reports the band in character cells), kept a little generous.
const PX_PER_COLUMN = 8.4;
const PX_PER_CHAR = 7;
const PX_BUTTON_CHROME = 17;
const PX_GAP = 8;
const PX_ROW_PADDING = 16;
const PX_WEATHER = 220;
const PX_WEATHER_NOTE = 220;
const PX_NEW = 72;
// The first row's estimated width at the last draw: the scene keeps its bright part to the right of it.
let pillsPx = 0;
// The usage row's estimated width at the last draw (desktop).
let linePx = 0;
const PX_STAR = 14;
const PX_MORE = 52;
// Dropped in this order; the weather label, new and handy always stay.
const DROP_ORDER = ["improve", "review", "explain", "sug-2", "sug-1", "sug-0", "next"];

function hiddenPills(columns, hasWeather, percent, quick, suggested) {
  const hidden = new Set();
  if (!columns) return hidden;
  const pill = (label) => label.length * PX_PER_CHAR + PX_BUTTON_CHROME;
  const widths = new Map();
  quick.forEach((p) => widths.set(p.label, pill(pillText(p))));
  suggested.forEach((p, i) => widths.set("sug-" + i, pill(p.label)));
  const fixed = (hasWeather ? (percent >= CAPTION_FROM_PERCENT ? PX_WEATHER_NOTE : PX_WEATHER) : 0) + (percent >= HANDOFF_FROM_PERCENT ? PX_NEW : 0);
  const total = () => {
    let sum = fixed + PX_ROW_PADDING;
    let count = (hasWeather ? 1 : 0) + (percent >= HANDOFF_FROM_PERCENT ? 1 : 0);
    for (const [id, w] of widths) {
      if (hidden.has(id)) continue;
      sum += w;
      count++;
    }
    if (suggested.some((_, i) => !hidden.has("sug-" + i))) { sum += PX_STAR; count++; }
    if (hidden.size > 0) { sum += PX_MORE; count++; }
    return sum + PX_GAP * Math.max(0, count - 1);
  };
  const room = columns * PX_PER_COLUMN;
  for (const id of DROP_ORDER) {
    if (total() <= room) break;
    if (widths.has(id)) hidden.add(id);
  }
  pillsPx = total();
  return hidden;
}

function drawPills($, elements, isWorking, columns) {
  const { Box, Text, Button, Markdown } = elements;
  const cur = meter();
  const percent = cur ? cur.percent : 0;
  const list = [...FOLLOW_UPS, { label: "handy", prompt: "Use the handy skill: write the session handoff and a copy-paste continue block.", tip: "Handy: writes the session handoff and a copy-paste continue block (the handy skill)." }];
  const send = (prompt) => () => {
    // Any pill sent: the suggestions go at once and come back with the next answer.
    openMenu = null;
    clearSuggestions($);
    const fail = (err) => $.ui.toast("could not send the prompt: " + String((err && err.message) || err).slice(0, 160));
    // prompt.submit refuses a slash command: run it as the person typing it would.
    const slash = String(prompt).match(/^\/(\S+)\s*([\s\S]*)$/);
    if (slash) $.command.run({ command: slash[1], args: slash[2] }).catch(fail);
    else $.prompt.submit({ text: prompt, asUser: true }).catch(fail);
  };
  // A click on a group pill opens its menu, a second click closes it.
  const toggle = (id) => () => {
    openMenu = openMenu === id ? null : id;
    $.ui.invalidate("ui.render");
  };
  // The level word shows from Moderate on (the usage row already shows the size); turns left only
  // when few remain.
  const left = cur ? turnsLeft(cur) : null;
  const showLevel = !!cur && percent >= HANDOFF_FROM_PERCENT;
  const showTurns = left !== null && left < TURNS_SHOW;
  const shownSuggestions = suggestions.length > 0 && !isWorking ? suggestions : [];
  const hidden = hiddenPills(columns, showLevel || showTurns, percent, list, shownSuggestions);
  const children = [];
  if (cur && (showLevel || showTurns)) {
    const f = forecastFor(percent);
    // "Moderate 34% · ≈14 turns left ▲": the level in its tint, then the pace; under TURNS_WARN in amber.
    const arrow = trendArrow();
    const paceText = (showTurns ? (showLevel ? " · " : "") + turnsText(left) : "") + (arrow ? " " + arrow : "");
    const paceProps = left !== null && left < TURNS_WARN ? { color: TURNS_WARN_COLOR, bold: true } : { dimColor: true };
    const weatherText = Box({ key: "weather", flexDirection: "row", flexShrink: 0, children: [
      ...(showLevel ? [Text({ key: "lvl", color: WEATHER_TEXT[f.color] ?? f.color, bold: true, children: `${T.level[f.id]} ${T.percent(percent)}` })] : []),
      ...(paceText ? [Text({ key: "pace", ...paceProps, children: paceText })] : []),
    ] });
    // Past CAPTION_FROM_PERCENT a short caption sits under it, kept to the weather label's width so the pills do not move.
    let weatherPart = weatherText;
    if (percent >= CAPTION_FROM_PERCENT) {
      const note = contextNote(percent);
      const captionProps = { key: "weather-note", size: "caption", children: note.text };
      weatherPart = Box({ key: "weather-col", flexDirection: "column", flexShrink: 0, children: [weatherText, Text(note.color ? { ...captionProps, color: note.color } : { ...captionProps, dimColor: true })] });
    }
    // Hover the weather for what the context costs.
    children.push(Box({ key: "weather-wrap", flexShrink: 0, children: [weatherPart, hoverCard(Box, Text, weatherTip(cur), undefined, TIP_WIDTH + 4, undefined, 1)] }));
  }
  if (cur) {
    // Relay (new-session handoff) from HANDOFF_FROM_PERCENT: a normal button.
    if (percent >= HANDOFF_FROM_PERCENT) {
      const relayPress = () => fillRelay($);
      // "new ↗": the app's primary button, filled in its accent color and the size of the other pills.
      // (A mod can't color the edge of the desktop's native button; an outline around it never lined up.)
      const label = Button({ key: "pill-handoff", variant: "primary", onPress: relayPress, children: Text({ children: "new ↗" }) });
      children.push(Box({ key: "relay-wrap", flexShrink: 0, children: [label, hoverCard(Box, Text, "Start a new session with a handoff. It gets a short brief and a catch-up file.", undefined, TIP_WIDTH + 4, undefined, 1)] }));
    }
  }
  for (const p of list) {
    if (hidden.has(p.label)) continue;
    const button = Button({ key: "pill-" + p.label, variant: "secondary", onPress: p.options ? toggle(p.label) : send(p.prompt), children: Text({ children: pillText(p) }) });
    // A group opens its options on hover or click, as the "+N" pill does; a single pill shows what it sends.
    const extra = p.options
      ? menuCard(Box, p.options.map((o) => Button({ key: "opt-" + p.label + "-" + o.label, variant: "secondary", onPress: send(o.prompt), children: Text({ children: o.label }) })), "left", openMenu === p.label)
      : hoverCard(Box, Text, p.tip ?? p.prompt, undefined, TIP_WIDTH + 4, undefined, 1);
    children.push(Box({ key: "pill-wrap-" + p.label, flexShrink: 0, children: [button, extra] }));
  }
  // Haiku's suggested replies, after a divider, ringed in clay orange. Hover shows the full reply.
  // Hidden while a turn runs; Haiku writes new ones when the answer lands.
  if (shownSuggestions.some((_, i) => !hidden.has("sug-" + i))) {
    children.push(Text({ key: "sug-divider", color: SUGGEST_COLOR, bold: true, children: "✦" }));
    suggestions.forEach((s, i) => {
      if (hidden.has("sug-" + i)) return;
      // The recommended reply: a grey pill like the others, its label bold in the ✦'s clay orange.
      // (The primary button read as a selected tab; an outline laid over a button never matched its
      // height, so the label carries the color.) Its card says why, under the prompt.
      const label = s.recommended ? Text({ bold: true, color: SUGGEST_COLOR, children: s.label }) : Text({ children: s.label });
      const button = Button({ key: "sug-" + i, variant: "secondary", onPress: send(s.prompt), children: label });
      const tip = s.recommended ? s.prompt + String.fromCharCode(10) + "~~**Recommended**~~" + (s.why ? " · " + s.why : "") : s.prompt;
      children.push(Box({ key: "sug-wrap-" + i, flexShrink: 0, children: [button, hoverCard(Box, Text, tip, undefined, SUGGEST_CARD_WIDTH + 4, undefined, 1)] }));
    });
  }
  // Pills that did not fit: folded into one "+N" pill; hover it to open them.
  if (hidden.size > 0) {
    const items = [];
    for (const p of list) {
      if (!hidden.has(p.label)) continue;
      for (const o of p.options ?? [p]) items.push(Button({ key: "more-" + o.label, variant: "secondary", onPress: send(o.prompt), children: Text({ children: o.label }) }));
    }
    shownSuggestions.forEach((s, i) => {
      if (hidden.has("sug-" + i)) items.push(Button({ key: "more-sug-" + i, variant: "secondary", onPress: send(s.prompt), children: Text({ children: "✦ " + s.label }) }));
    });
    children.push(Box({ key: "more-wrap", flexShrink: 0, children: [Button({ key: "more-pill", variant: "secondary", onPress: toggle("more"), children: Text({ children: "+" + items.length + " ▾" }) }), menuCard(Box, items, "right", openMenu === "more")] }));
  }
  return Box({ key: "skill-pills", flexDirection: "row", alignItems: "center", columnGap: 1, paddingX: 1, children });
}

// A pill's label: "explain ▾" for a group.
function pillText(p) {
  return p.options ? p.label + " ▾" : p.label;
}

// Relay (new-session handoff): left of the context pill on the usage row, in the weather's color,
// once the context fills. Null before that.
function drawRelay($, elements) {
  const { Box, Text, Button } = elements;
  const cur = meter();
  if (!cur || cur.percent < HANDOFF_FROM_PERCENT) return null;
  const f = forecastFor(cur.percent);
  const ring = SKY_RINGS[f.color] ?? SKY_RINGS.cyan;
  const onPress = () => fillRelay($);
  // Built like the usage pills (round border, tint, no padding up or down), so it is their height.
  // The click is a chrome-free button inside it: no grey body, no link underline.
  return Box({
    key: "handoff-ring",
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    paddingX: 2,
    paddingY: 0,
    borderStyle: "round",
    borderColor: ring[1],
    backgroundColor: ring[0],
    children: [
      Button({ key: "pill-handoff", plain: true, onPress, children: Text({ bold: true, children: "relay" }) }),
      hoverCard(Box, Text, "Start a new session with a handoff." + String.fromCharCode(10) + "It gets a short brief and a catch-up file.", undefined, TIP_WIDTH + 4, 3),
    ],
  });
}

// A normal button with a colored outline and tint laid over it, exactly its size: the overlay is
// absolute, so it adds no height or width, and the pill stays the size of the grey ones.
function tintedPill(Box, key, ring, button, extra, matchRow) {
  const overlay = Box({ key: key + "-tint", position: "absolute", top: 0, left: 0, right: 0, bottom: 0, borderStyle: "single", borderColor: ring[1], backgroundColor: ring[0], hover: { scope: key, backgroundColor: hoverFill(ring[0]) } });
  // paddingY: the app draws the button a little taller than its layout line; the padding lets the overlay cover all of it.
  // matchRow: take the height of the row (the usage pills beside it) instead of padding.
  const size = matchRow ? { alignItems: "center", justifyContent: "center" } : { paddingY: "xs" };
  return Box({ key, flexShrink: 0, ...size, children: extra ? [button, overlay, extra] : [button, overlay] });
}

// ---------- Suggested replies (Haiku) ----------

const SUGGEST_COLOR = "#d97757";
const SUGGEST_RING = ["rgba(217,119,87,0.16)", "rgba(217,119,87,0.9)"];
const SUGGEST_CARD_WIDTH = 44;
const SUGGEST_COUNT = 3;
const SUGGEST_MESSAGES = 10;
const SUGGEST_CHARS = 1500;
const SUGGEST_LAST_CHARS = 5000;
const SUGGEST_LABEL_MAX = 7;
const SUGGEST_PROMPT = [
  "Suggest exactly 3 prompts I am most likely to send you next, based on the conversation above.",
  "If your last message asks a question or offers a choice, make the first prompt my most likely answer.",
  "Make the 3 different: one moves the work forward, one checks the result, one questions a risk or a loose end.",
  "Use the real file, branch, command or feature names from the conversation. Never suggest work already done.",
  "Output exactly 3 lines, each as: label | prompt",
  "The label is one lowercase word, at most 7 characters, naming the prompt (two very short words only if one will not do).",
  "The prompt is what I would type: first person, imperative, specific, under 120 characters.",
  "Then one more line: best | N | why, where N (1, 2 or 3) is the prompt I am most likely to send and why is a reason under 60 characters.",
  "No numbering, bullets, quotes or other text.",
].join(" ");

// Latest three replies; cleared when a prompt is sent. A counter drops answers that arrive late.
let suggestions = [];
let suggestRun = 0;

function clearSuggestions($) {
  suggestRun++;
  if (suggestions.length === 0) return;
  suggestions = [];
  $.ui.invalidate("ui.render");
}

function suggestionTranscript(messages) {
  const recent = messages.slice(-SUGGEST_MESSAGES);
  return recent
    .map((m, i) => {
      const chars = i === recent.length - 1 ? SUGGEST_LAST_CHARS : SUGGEST_CHARS;
      return `${m.role === "user" ? "Me" : "You"}: ${String(m.text).slice(-chars)}`;
    })
    .join("\n\n");
}

// "label | prompt" lines to { label, prompt }; lines without a bar are skipped. A "best | N | why"
// line marks the recommended one: it moves to the front (the last pill to fold away) with its reason.
function parseSuggestions(text) {
  const out = [];
  let best = null;
  for (const raw of String(text).split("\n")) {
    const line = raw.trim().replace(/^(\d+[.)]|[-*•])\s*/, "");
    const m = line.match(/^best\s*\|\s*(\d)\s*(?:\|\s*(.*))?$/i);
    if (m) {
      best = { index: Number(m[1]) - 1, why: (m[2] ?? "").trim().replace(/^["'`]|["'`]$/g, "") };
      continue;
    }
    const bar = line.indexOf("|");
    if (bar < 1 || out.length === SUGGEST_COUNT) continue;
    const label = line.slice(0, bar).trim().toLowerCase().replace(/^["'`]|["'`]$/g, "").slice(0, SUGGEST_LABEL_MAX);
    const prompt = line.slice(bar + 1).trim().replace(/^["'`]|["'`]$/g, "");
    if (label && prompt) out.push({ label, prompt });
  }
  if (best && best.index >= 0 && best.index < out.length) {
    const [pick] = out.splice(best.index, 1);
    out.unshift({ ...pick, recommended: true, why: best.why });
  }
  return out;
}

// Breaks a reply into card lines of about `width` characters.
// Wraps like wrapText, but counts only the visible characters: the tooltip markup (** __ ^^ !! ##)
// takes no room on screen.
function wrapVisible(text, width) {
  const marks = ["**", "__", "^^", "!!", "##", "~~"];
  const visible = (word) => marks.reduce((n, m) => n - 2 * (word.split(m).length - 1), word.length);
  const lines = [];
  let line = "";
  let lineLen = 0;
  for (const word of String(text).split(" ").filter(Boolean)) {
    const len = visible(word);
    if (line && lineLen + 1 + len > width) {
      lines.push(line);
      line = word;
      lineLen = len;
      continue;
    }
    line = line ? `${line} ${word}` : word;
    lineLen = line === word ? len : lineLen + 1 + len;
  }
  if (line) lines.push(line);
  return lines.join(String.fromCharCode(10));
}

function wrapText(text, width) {
  const lines = [];
  let line = "";
  for (const word of String(text).split(/\s+/)) {
    if (line && line.length + 1 + word.length > width) {
      lines.push(line);
      line = word;
      continue;
    }
    line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines.join("\n");
}

async function refreshSuggestions($) {
  const run = ++suggestRun;
  const messages = await $.session.messages();
  const reply = await $.model.complete({
    model: "haiku",
    system: "You predict what a developer will type next to their coding assistant.",
    prompt: `${suggestionTranscript(messages)}\n\n---\n${SUGGEST_PROMPT}`,
    maxTokens: 300,
    timeoutMs: 20_000,
  });
  if (run !== suggestRun || !reply.isAnswered) return;
  suggestions = parseSuggestions(reply.text);
  $.ui.invalidate("ui.render");
}

// "en" or "fr": the language option when it names one, otherwise the environment's locale.
async function languageOf($, choice) {
  if (choice === "en" || choice === "fr") return choice;
  let locale = "";
  try {
    locale = (await $.env.get("LC_ALL")) || (await $.env.get("LC_MESSAGES")) || (await $.env.get("LANG")) || "";
  } catch {
    locale = "";
  }
  if (!locale || locale === "C" || locale === "POSIX") {
    try {
      locale = Intl.DateTimeFormat().resolvedOptions().locale;
    } catch {
      locale = "";
    }
  }
  return /^fr/i.test(locale) ? "fr" : "en";
}

// ---------- Turns: readings kept per session ----------

// Restores this session's readings and cache, and deletes sessions idle for more than 8 days.
async function restoreTurns($) {
  const now = await $.clock.now();
  try {
    for (const key of await $.store.keys()) {
      if (!key.startsWith(TURNS_PREFIX)) continue;
      const saved = await $.store.get(key);
      if (key === turnsKey && saved && Array.isArray(saved.readings)) {
        readings = saved.readings.filter((r) => r && r.window > 0).slice(-HISTORY);
        if (saved.cache && Number.isFinite(saved.cache.at)) cache = saved.cache;
        compacted = saved.compacted === true;
        if (saved.seenTtl === "5m" || saved.seenTtl === "1h") seenTtl = saved.seenTtl;
        if (Number.isFinite(saved.saved) && saved.saved >= 0) savedUsd = saved.saved;
        if (Number.isFinite(saved.lastPrompt)) lastPrompt = saved.lastPrompt;
        if (Number.isFinite(saved.lastPrompt5h)) lastPrompt5h = saved.lastPrompt5h;
      } else if (!saved || !(now - saved.at < TURNS_KEEP_MS)) await $.store.delete(key);
    }
  } catch {
    // Unreadable store: the line starts from scratch.
  }
}

async function saveTurns($) {
  if (!turnsKey) return;
  try {
    await $.store.set(turnsKey, { at: await $.clock.now(), readings, cache, compacted, seenTtl, saved: savedUsd, lastPrompt, lastPrompt5h });
  } catch {
    // Not saved this turn: the bars come back on the next one.
  }
}

// ---------- Limits: shared reading ----------

// Keeps this session's reading and publishes it if it is the most recent known.
async function shareLimits($, list) {
  const at = await $.clock.now();
  limits = { at, list: sortLimits(list) };
  let stored = null;
  try {
    stored = await $.store.get(SHARED_KEY);
  } catch {
    stored = null;
  }
  if (!stored || !(stored.at > at)) await $.store.set(SHARED_KEY, limits);
}

// Takes another session's reading when it is newer than ours.
async function adoptShared($) {
  try {
    const stored = await $.store.get(SHARED_KEY);
    if (stored && Array.isArray(stored.list) && stored.at > limits.at) limits = { at: stored.at, list: sortLimits(stored.list) };
  } catch {
    // Unreadable store: keep the local reading.
  }
}

function sortLimits(list) {
  const rank = (kind) => (ORDER.includes(kind) ? ORDER.indexOf(kind) : ORDER.length);
  return [...list].sort((a, b) => rank(a.kind) - rank(b.kind));
}

// ---------- Limits: reading one window ----------

// What the line shows of a window: share used, time elapsed, tone, grey detail.
function gaugeOf(limit, now) {
  const used = Math.max(0, limit.percentUsed);
  const resetMs = limit.resetsAt ? Date.parse(limit.resetsAt) : NaN;
  const span = SPANS[limit.kind];
  const left = Number.isFinite(resetMs) ? Math.max(0, resetMs - now) : null;
  const elapsed = span && left !== null ? bound(((span - left) / span) * 100) : null;
  const pace = elapsed === null ? 0 : used - elapsed;
  const tone = used >= USED_ALERT || pace > PACE_ALERT ? "alert" : pace > 0 ? "fast" : "calm";
  // The time left; the 5-hour reset time goes to the clock's tooltip.
  const when = left !== null ? duration(left) : "";
  const resetAt = left !== null && limit.kind === "five_hour" ? clockTime(resetMs) : "";
  const ageMs = limits.at > 0 ? now - limits.at : 0;
  // Where the window ends at the current pace, in percent; only once a tenth of it has passed.
  const projected = elapsed !== null && elapsed >= 10 && used > 0 ? (used / elapsed) * 100 : null;
  return { ageMs, resetMs, left, spanMs: span, kind: limit.kind, label: T.labels[limit.kind] ?? limit.kind, used, elapsed, projected, tone, value: T.percent(Math.round(used)), when, resetAt };
}

// 3h02m, 42 min, 2d23h (3h02 and 2j23h in French).
function duration(ms) {
  const minutes = Math.round(ms / MINUTE);
  if (minutes < 60) return `${minutes} min`;
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  if (days > 0) return `${days}${T.day}${String(hours).padStart(2, "0")}h`;
  return `${hours}h${String(minutes % 60).padStart(2, "0")}${T.minute}`;
}

// 24-hour time in the machine's time zone; UTC when the runtime has no time zone data.
function clockTime(ms) {
  try {
    return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(ms);
  } catch {
    const d = new Date(ms);
    return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")} UTC`;
  }
}

// The 5-hour window's share used, or null without one.
function fiveHourOf(list) {
  const w = (list ?? []).find((l) => l.kind === "five_hour");
  return w && Number.isFinite(w.percentUsed) ? w.percentUsed : null;
}

// 6.5, 12, 0.4: one decimal under 10.
function decimal(x) {
  return x >= 10 ? String(Math.round(x)) : String(Math.round(x * 10) / 10);
}

function bound(percent) {
  return Math.min(100, Math.max(0, percent));
}

// ---------- Prompt cache: requests and lifetime ----------

// Names stay literal: the engine lists the variables a module reads.
async function cacheEnvOf($) {
  const read = async (get) => {
    try {
      return (await get()) || "";
    } catch {
      return "";
    }
  };
  return {
    off: isOn(await read(() => $.env.get("DISABLE_PROMPT_CACHING"))),
    force5m: isOn(await read(() => $.env.get("FORCE_PROMPT_CACHING_5M"))),
    ttl: await read(() => $.env.get("CLAUDE_CODE_PROMPT_CACHE_TTL")),
    enable1h: isOn(await read(() => $.env.get("ENABLE_PROMPT_CACHING_1H"))),
    autoCompactWindow: await read(() => $.env.get("CLAUDE_CODE_AUTO_COMPACT_WINDOW")),
    disable1m: isOn(await read(() => $.env.get("CLAUDE_CODE_DISABLE_1M_CONTEXT"))),
  };
}

function isOn(value) {
  return /^(1|true|yes|on)$/i.test(String(value).trim());
}

function promptOf(r) {
  return (r.read ?? 0) + (r.write ?? 0) + (r.fresh ?? 0);
}

function hitOf(r) {
  const total = promptOf(r);
  return total > 0 ? Math.round(((r.read ?? 0) / total) * 100) : 0;
}

// Accepts Claude Code values such as "400k", "1M", or a numeric token count.
function tokenCount(value) {
  const text = String(value ?? "").trim().toLowerCase().replace(/\s+/g, "");
  const match = text.match(/^(\d+(?:\.\d+)?)([km])?$/);
  if (!match) return null;
  const multiplier = match[2] === "m" ? 1_000_000 : match[2] === "k" ? 1_000 : 1;
  const count = Math.round(Number(match[1]) * multiplier);
  return Number.isFinite(count) && count > 0 ? count : null;
}

// The model's reported window is authoritative when it differs from the usual 1M/200K split.
// An explicit auto-compact setting wins for the compaction threshold. New-thread advice waits
// until roughly 80% of an explicitly enlarged setting, so /autocompact 1M remains useful.
function effectiveAdviceThresholds(window) {
  const configured = tokenCount(cacheEnv.autoCompactWindow);
  const observed = Number.isFinite(window) && window > 0 ? window : null;
  const compactAt = configured ?? (cacheEnv.disable1m ? 100_000 : observed >= 1_000_000 ? 400_000 : 100_000);
  let largeAt;
  if (configured && configured > DEFAULT_LARGE_CONTEXT) largeAt = Math.floor(configured * 0.8);
  else if (cacheEnv.disable1m || (observed && observed < 1_000_000)) largeAt = Math.floor((observed ?? 200_000) * 0.8);
  else largeAt = DEFAULT_LARGE_CONTEXT;
  return { compactAt, largeAt: Math.max(compactAt, largeAt) };
}

// Where Claude Code auto-compacts: the context meter fills toward this, not the model's full window.
// An explicit setting wins; a 1M-context model defaults to about 400K; a smaller window compacts near its end.
function autoCompactLimit(window) {
  const configured = tokenCount(cacheEnv.autoCompactWindow);
  if (configured) return Math.min(configured, window);
  if (cacheEnv.disable1m || window < 1_000_000) return window;
  return DEFAULT_LARGE_CONTEXT;
}

// The latest reading as the meter shows it: tokens against the auto-compact point (window), with the
// model's full window kept as full. Null before the first reading.
function meter() {
  const r = readings[readings.length - 1];
  if (!r) return null;
  const limit = autoCompactLimit(r.window);
  return { tokens: r.tokens, window: limit, full: r.window, percent: Math.round((r.tokens / limit) * 100) };
}

// Notes a main-loop request, names the cause when it missed the cache, learns the lifetime, and
// adds what the tokens read from the cache saved. The model comes from the usage, else the request.
function recordRequest(at, usage, model) {
  const cur = {
    at,
    model: usage.model || model || "",
    read: usage.cache_read_input_tokens ?? 0,
    write: usage.cache_creation_input_tokens ?? 0,
    fresh: usage.input_tokens ?? 0,
    cause: null,
  };
  const prev = cache;
  const afterCompact = compacted;
  compacted = false;
  // After a compaction the request writes a new cache: read nothing, yet nothing missed.
  if (afterCompact) cur.rebuilt = true;
  if (prev && !afterCompact) {
    const gap = at - prev.at;
    const missed = hitOf(cur) < MISS_SHARE && cur.write > MISS_WRITE;
    // A hit more than 5 minutes after the previous request proves the 1-hour lifetime;
    // a miss within the hour, same model, prompt not shrunk, says 5 minutes.
    if (!missed && cur.read > 0 && gap > TTL["5m"]) seenTtl = "1h";
    else if (missed && gap > TTL["5m"] && gap < TTL["1h"] && cur.model === prev.model && promptOf(cur) >= promptOf(prev)) seenTtl = "5m";
    if (missed) cur.cause = cur.model !== prev.model ? "model" : gap >= ttlMs() ? "lapsed" : "prefix";
  }
  const price = priceOf(cur.model);
  if (price) savedUsd += (cur.read * (price.input - price.read)) / 1e6;
  cache = cur;
}

// List prices of a model id: lowercase, without a "[1m]"-style suffix, a trailing date or a
// provider prefix ("anthropic.", "us.anthropic.", ".../"); null when the table lacks it.
function priceOf(model) {
  let id = String(model ?? "").trim().toLowerCase();
  id = id.replace(/\[[^\]]*\]$/, "").replace(/-20\d{6}$/, "");
  id = id.slice(Math.max(id.lastIndexOf("."), id.lastIndexOf("/")) + 1);
  return Object.prototype.hasOwnProperty.call(PRICES, id) ? PRICES[id] : null;
}

// Price of a cache write, per million tokens, for the lifetime in use.
function writePrice(price, ttl) {
  return (ttl === TTL["1h"] ? 2 : 1.25) * price.input;
}

// Claude Code's rules for the main conversation, after what the traffic showed.
function ttlMs() {
  if (seenTtl) return TTL[seenTtl];
  if (cacheEnv.force5m) return TTL["5m"];
  if (cacheEnv.ttl === "5m" || cacheEnv.ttl === "1h") return TTL[cacheEnv.ttl];
  if (cacheEnv.enable1h) return TTL["1h"];
  // A Claude subscription within its plan usage gets 1 hour; usage credits or an API key, 5 minutes.
  const plan = limits.list.filter((l) => l.kind === "five_hour" || l.kind === "seven_day");
  return plan.length > 0 && plan.every((l) => l.percentUsed < 100) ? TTL["1h"] : TTL["5m"];
}

// What the cache block shows: { tone, value, detail, urgent, stake, advice, tip }; null when
// caching is off. detail follows the value (in yellow when urgent), stake comes after it, dim;
// advice is for the terminal only (the app puts it in tip, the bolt's tooltip).
function cacheState(now) {
  if (cacheEnv.off) return null;
  if (compacted) return { tone: "none", value: T.compacted, detail: "", tip: T.tips.compacted };
  if (!cache) return { tone: "none", value: "—", detail: "" };
  const left = cache.at + ttlMs() - now;
  const tokens = readings.length > 0 ? readings[readings.length - 1].tokens : promptOf(cache);
  const ttl = ttlMs();
  // In dollars, at list prices, for the context the next message reads: from the cache, and
  // written again once it lapsed. Null for a model missing from PRICES: tokens only.
  const price = priceOf(cache.model);
  const costs = price ? { read: (tokens * price.read) / 1e6, rewrite: (tokens * writePrice(price, ttl)) / 1e6 } : null;
  // Expired: say what the next message writes again, and use the live context/settings to choose
  // between a new thread and /compact. In the app the way out goes to the tooltip; the terminal,
  // without one, keeps it on the line.
  if (left <= 0) {
    const thresholds = effectiveAdviceThresholds(readings.length > 0 ? readings[readings.length - 1].window : null);
    const rewrite = T.toRewrite(short(tokens));
    const detail = tokens < thresholds.compactAt ? "" : costs ? `${rewrite} ${approx(costs.rewrite)}` : rewrite;
    const advice = tokens >= thresholds.largeAt ? T.newThread : tokens >= thresholds.compactAt ? "/compact" : "";
    const tip = [T.tips.expired(short(tokens), costs && approx(costs.rewrite))];
    if (tokens >= thresholds.largeAt) tip.push(T.tips.newThread);
    else if (tokens >= thresholds.compactAt) tip.push(T.tips.compact);
    return { tone: "alert", value: T.expired, detail, advice, tip: tip.join("\n") };
  }
  const share = hitOf(cache);
  // A miss: what writing the cache again cost above a message served by it.
  if (cache.cause) {
    const cause = T.causes[cache.cause];
    const surcharge = price ? ((cache.write ?? 0) * (writePrice(price, ttl) - price.read)) / 1e6 : null;
    const extra = surcharge !== null && surcharge >= 0.01 ? ` · +${T.money(surcharge)}` : "";
    const tip = T.tips.missed(T.percent(share), cause, short(cache.write ?? 0), surcharge !== null && approx(surcharge));
    return { tone: "fast", value: T.percent(share), detail: `${T.missed} · ${cause}${extra}`, tip };
  }
  const time = left < MINUTE ? T.underMinute : duration(left);
  const soon = left < CACHE_SOON;
  const expiry = clockTime(cache.at + ttl);
  // A cache that served the message (90% or more), or one just rebuilt after a compaction,
  // shows its time alone; below, the share first.
  const shown = share >= GOOD_HIT || cache.rebuilt ? { value: time, detail: "" } : { value: T.percent(share), detail: time };
  // Under 10 minutes: what letting it lapse would cost.
  if (soon) {
    const stake = T.atStake(costs ? T.money(costs.rewrite) : short(tokens));
    const tip = T.tips.soon(expiry, short(tokens), costs && { read: approx(costs.read), rewrite: approx(costs.rewrite) });
    return { tone: "fast", ...shown, urgent: true, stake, tip };
  }
  const tip = [T.tips.warm(expiry, ttl === TTL["1h"], seenTtl !== null), T.tips.lastRead(T.percent(share), short(cache.read ?? 0))];
  if (costs) {
    tip.push(T.tips.costs(approx(costs.read), approx(costs.rewrite)));
    if (savedUsd >= 0.01) tip.push(T.tips.saved(approx(savedUsd)));
  }
  return { tone: "calm", ...shown, urgent: false, tip: tip.join("\n") };
}

// ---------- Agents ----------

// Reads the subagents running now; true when the list changed.
async function refreshAgents($) {
  let list = [];
  try {
    list = await $.agent.list();
  } catch {
    return false;
  }
  const running = (list ?? []).filter((a) => a && a.status === "running").map((a) => ({ id: a.id, type: a.type ?? "", description: a.description ?? "" }));
  const key = running.map((a) => a.id).join(",");
  if (key === agentsKey) return false;
  agentsKey = key;
  agents = running;
  return true;
}

// The cache block as the terminal writes it: "cache 8 min · $2.32 at stake".
function cacheText(state) {
  return state ? [`${T.cache} ${state.value}`, state.detail, state.stake, state.advice].filter(Boolean).join(" · ") : "";
}

// ---------- Blocks ----------

function icon(Svg, key, name, color, alt, size = ICON_SIZE) {
  const source = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24">${ICONS[name](color)}</svg>`;
  return Svg({ key, source, alt, width: size, height: size });
}

// Reset time for a tooltip: 12-hour with AM/PM in English; the weekly limit adds the weekday.
function resetTime(ms, kind) {
  try {
    const en = T === TEXT.en;
    const opts = en ? { hour: "numeric", minute: "2-digit", hour12: true } : { hour: "2-digit", minute: "2-digit", hourCycle: "h23" };
    if (kind !== "five_hour") opts.weekday = "short";
    return new Intl.DateTimeFormat(en ? "en-US" : "en-GB", opts).format(ms);
  } catch {
    return clockTime(ms);
  }
}

const TIP_WIDTH = 44;

// What the stripes mean, the pace, the reset time, and how old the reading is.
function gaugeTip(g) {
  const lines = [];
  if (Number.isFinite(g.resetMs)) lines.push(T.resetsAt("__^^" + resetTime(g.resetMs, g.kind) + "^^__"));
  if (g.elapsed !== null) {
    const used = Math.round(g.used);
    const gone = Math.round(g.elapsed);
    if (g.elapsed > g.used + 0.5) {
      lines.push("**Under pace:** time is ahead of your use, so you have margin.");
      lines.push(`**^^${used}% used^^**, ^^${gone}%^^ of the window gone.`);
    }
    else if (g.used > g.elapsed + 0.5) {
      lines.push("**!!Coloured stripes:!!** you are using it faster than time passes.");
      lines.push(`**^^${used}% used^^**, ^^${gone}%^^ of the window gone.`);
    }
    // Pace: only once a tenth of the window has passed, so early readings do not swing it.
    const spent = g.spanMs - g.left;
    if (g.elapsed >= 10 && spent > 0 && g.used > 0) {
      const rate = g.used / spent;
      const msToFull = (100 - g.used) / rate;
      if (msToFull < g.left) lines.push(`**At this pace** you would run out in **^^${duration(msToFull)}^^**, before the reset.`);
      else lines.push(`**At this pace** you would end near **^^${Math.min(100, Math.round(g.used + rate * g.left))}%^^** at the reset.`);
      lines.push("The thin tick on the bar marks that end point (red at the end: you would run out).");
    }
  }
  if (g.ageMs > STALE_MS) lines.push(`**Last reading** ^^${ageText(g.ageMs)}^^ ago. It updates with your next message.`);
  return lines.join(String.fromCharCode(10));
}

// A limit reading older than this shows as the last known value.
const STALE_MS = 15 * MINUTE;

function ageText(ms) {
  const minutes = Math.round(ms / MINUTE);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return hours < 24 ? `${hours}h` : `${Math.floor(hours / 24)}d`;
}

function gaugeBlock({ Box, Text, Svg }, mode, g, barWidth = GAUGE.width) {
  // The bar carries the color; the text stays in the theme's color, readable everywhere.
  const color = ICON_COLORS[g.kind] ?? ICON_COLORS.spend_limit;
  const parts = [];
  if (mode === "svg") parts.push(icon(Svg, "k", LIMIT_ICONS[g.kind] ?? "coin", color, T.icons[g.kind] ?? g.label));
  parts.push(Text({ key: "l", children: g.label }));
  if (mode === "svg" && Svg && barWidth > 0) parts.push(Svg({ key: "g", source: svgGauge(g, barWidth), alt: T.gaugeAlt(g.label, g.value), width: barWidth, height: GAUGE.height }));
  if (mode === "text") parts.push(textGauge(Box, Text, g));
  // An old reading shows dim with a ~: it is the last known value, not a live one.
  const isStale = g.ageMs > STALE_MS;
  if (isStale) parts.push(Text({ key: "v", dimColor: true, children: `~${g.value}` }));
  else parts.push(Text(g.tone === "alert" ? { key: "v", bold: true, color: TONES.alert.text, children: g.value } : { key: "v", bold: true, children: g.value }));
  // Terminal too narrow: the detail goes with the bar, leaving the label and the percentage.
  if (g.when && mode === "svg") {
    parts.push(icon(Svg, "i", "clock", color, T.icons.reset, SMALL_ICON), Text({ key: "d", dimColor: true, children: g.when }));
  }
  else if (g.when && mode === "text") parts.push(Text({ key: "d", dimColor: true, children: `· ${g.when}` }));
  // The 5-hour reset time goes to the hover card.
  return { key: "gauge-" + g.label, tint: TINTS[g.kind] ?? TINTS.spend_limit, parts, tip: gaugeTip(g) };
}

function cacheBlock({ Text, Svg }, mode, state) {
  const parts = [];
  if (mode === "svg") {
    const color = ICON_COLORS[state.tone] ?? ICON_COLORS.calm;
    parts.push(icon(Svg, "i", "bolt", color, T.icons.cache));
  }
  // In the app the bolt says "cache"; the terminal keeps the word.
  if (mode !== "svg") parts.push(Text({ key: "l", children: T.cache }));
  // A miss in yellow, an expired cache in red; while the time runs short, the time carries the color.
  const valueColor =
    state.tone === "alert" ? TONES.alert.text : state.tone === "fast" && (!state.urgent || !state.detail) ? TONES.fast.text : undefined;
  parts.push(Text(state.tone === "none" ? { key: "v", dimColor: true, children: state.value } : { key: "v", bold: true, ...(valueColor ? { color: valueColor } : {}), children: state.value }));
  // After the value: the urgent detail in yellow, then the rest dim (the stake, and in the
  // terminal the advice the app keeps for the tooltip).
  if (mode !== "none") {
    const lead = state.urgent ? state.detail : "";
    const rest = [state.urgent ? "" : state.detail, state.stake, mode === "text" ? state.advice : ""].filter(Boolean).join(" · ");
    if (lead) parts.push(Text({ key: "d", bold: true, color: TONES.fast.text, children: mode === "svg" ? lead : `· ${lead}` }));
    if (rest) parts.push(Text({ key: "e", dimColor: true, children: mode === "svg" && !lead ? rest : `· ${rest}` }));
  }
  const tint = TINTS[state.tone] ?? TINTS.calm;
  // Hover the pill for the expiry time, the share read, the costs and the advice.
  return { key: "cache", tint, parts, tip: state.tip ?? "" };
}

// ---------- Limits: gauges ----------

// Character bar: solid up to the share used; the gap with elapsed time in thick dashes ╍,
// in the bar's color when using faster than time, grey otherwise.
function textGauge(Box, Text, g) {
  const used = Math.round((g.used / 100) * TEXT_CELLS);
  const time = g.elapsed === null ? used : Math.round((g.elapsed / 100) * TEXT_CELLS);
  const color = TONES[g.tone].text;
  const cell = (i) => {
    const key = "c" + i;
    if (i < Math.min(used, time)) return Text({ key, color, children: "━" });
    if (i < used) return Text({ key, color, children: "╍" });
    if (i < time) return Text({ key, dimColor: true, children: "╍" });
    return Text({ key, dimColor: true, children: "─" });
  };
  // Cells side by side, without the block's spacing between them.
  return Box({ key: "bar", flexDirection: "row", children: Array.from({ length: TEXT_CELLS }, (_, i) => cell(i)) });
}

const PROJECTION_TICK = "rgba(160,160,160,0.95)";

// Drawn gauge: solid bar up to the share used; when use runs ahead of time, the stretch past
// the elapsed time is hatched in the bar's color. Margin (time ahead of use) stays plain track.
function svgGauge(g, width = GAUGE.width) {
  const { height } = GAUGE;
  const radius = height / 2;
  const used = (bound(g.used) / 100) * width;
  const time = g.elapsed === null ? used : (g.elapsed / 100) * width;
  const color = TONES[g.tone].svg;
  const id = "tw" + String(g.label).replace(/[^a-z0-9]/gi, "");
  const stripes = (name, back, backOpacity, line) =>
    `<pattern id="${name}" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">` +
    `<rect width="4" height="4" fill="${back}" fill-opacity="${backOpacity}"/><rect width="1.6" height="4" fill="${line}"/></pattern>`;
  const defs =
    `<defs>${stripes(id + "a", color, 0.35, color)}` +
    `<clipPath id="${id}t"><rect width="${width}" height="${height}" rx="${radius}"/></clipPath>` +
    `<clipPath id="${id}b"><rect width="${used.toFixed(1)}" height="${height}" rx="${radius}"/></clipPath></defs>`;
  let body = `<rect width="${width}" height="${height}" fill="${TRACK}"/>`;
  body += `<g clip-path="url(#${id}b)"><rect width="${Math.min(used, time).toFixed(1)}" height="${height}" fill="${color}"/>`;
  if (used > time) body += `<rect x="${time.toFixed(1)}" width="${(used - time).toFixed(1)}" height="${height}" fill="url(#${id}a)"/>`;
  body += `</g>`;
  // Projection tick: where this window ends at the current pace. Past 100% it pins to the end in red.
  if (g.projected !== null && g.projected > g.used + 2) {
    const over = g.projected >= 100;
    const x = Math.min(width - 2, (g.projected / 100) * width - 1);
    body += `<rect x="${x.toFixed(1)}" width="2" height="${height}" fill="${over ? TONES.alert.svg : PROJECTION_TICK}"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${defs}<g clip-path="url(#${id}t)">${body}</g></svg>`;
}

// ---------- Line ----------

// Narrowest bar worth drawing; below it the pill shows the numbers only.
const GAUGE_MIN = 16;
// Border and side padding of a usage pill, and a margin for the estimate.
const PX_PILL_CHROME = 20;
const PX_SAFETY = 56;
const textPx = (text) => String(text).length * PX_PER_CHAR;

// Width of each limit bar so that the usage row fits the band: the room left after the
// other parts of the row (estimates in pixels, kept a little generous), shared by the bars.
function gaugeWidthFor(columns, gauges, showCache) {
  if (gauges.length === 0) return GAUGE.width;
  let other = PX_ROW_PADDING + PX_SAFETY;
  let count = 0;
  if (readings.length > 0) {
    const cur = meter();
    other += PX_PILL_CHROME + WEATHER_ICON_SIZE + CTX_BAR + 2 * PX_GAP + textPx(`${short(cur.tokens)} / ${short(cur.window)}`);
    count++;
  }
  for (const g of gauges) {
    other += PX_PILL_CHROME + ICON_SIZE + 3 * PX_GAP + textPx(g.label) + textPx(`~${g.value}`);
    if (g.when) other += PX_GAP + SMALL_ICON + textPx(g.when);
    count++;
  }
  if (showCache) { other += 230; count++; }
  if (agents.length > 0) { other += PX_PILL_CHROME + ICON_SIZE + PX_GAP + textPx(T.agents(agents.length)); count++; }
  other += PX_GAP * Math.max(0, count - 1);
  const each = Math.floor((columns * PX_PER_COLUMN - other) / gauges.length);
  const bar = each < GAUGE_MIN ? 0 : Math.min(GAUGE.width, each);
  // The usage row's estimated width: the scene keeps clear of it.
  linePx = other + gauges.length * bar;
  return bar;
}

function drawLine(elements, surface, bodyColumns, now, lead, $, withMenu = false) {
  const { Box, Text, Svg } = elements;
  const desktop = surface === "desktop" && !!Svg;
  const columns = bodyColumns ?? 80;
  // A window that already reset starts again at 0%, with no reset time until the next reading.
  // (Hiding it left the other limit pill alone, stretched across the band.)
  const gauges = limits.list
    .map((limit) => (Date.parse(limit.resetsAt ?? "") <= now ? { ...limit, percentUsed: 0, resetsAt: null } : limit))
    .map((limit) => gaugeOf(limit, now));
  const cacheNow = cacheState(now);
  // Drawn bars in the app; in the terminal, characters when the line fits, otherwise no bar or detail.
  let mode = "svg";
  if (!desktop) mode = textWidth(gauges, cacheNow) <= columns - RESERVED_COLUMNS ? "text" : "none";

  // In the app the bars shrink to fit the band; without a known width they keep their full size.
  const showCache = !!cacheNow && (cacheNow.tone === "alert" || cacheNow.tone === "fast");
  const barWidth = desktop && bodyColumns ? gaugeWidthFor(bodyColumns, gauges, showCache) : GAUGE.width;

  const blocks = [];
  if (readings.length > 0) {
    const cur = meter();
    const f = forecastFor(cur.percent);
    const title = T.contextAlt(T.level[f.id], T.percent(cur.percent), short(cur.window));
    const icon = desktop
      ? Svg({ key: "icon", source: levelSvg(f.color), alt: title, width: WEATHER_ICON_SIZE, height: WEATHER_ICON_SIZE })
      : Text({ key: "icon", color: LEVEL_HEX[f.color], bold: true, children: f.icon });
    const parts = [icon];
    if (desktop) parts.push(Svg({ key: "ctxbar", source: contextBarSvg(cur, f.color), alt: title, width: CTX_BAR, height: GAUGE.height }));
    const tokens = Text({ key: "tokens", bold: true, children: `${short(cur.tokens)} / ${short(cur.window)}` });
    parts.push(desktop && elements.Button && withMenu ? sceneMenu($, elements, tokens) : tokens);
    // A single reading draws no trend: the bars wait for the second turn.
    if (readings.length >= 2) {
      // In the app the per-turn chart lives in the hover card ("Last N turns"); the terminal keeps it inline.
      if (!desktop) parts.push(Box({ key: "spark", flexDirection: "row", children: chartText(Text, LEVEL_HEX[f.color]) }));
    }
    const recent = turnDeltas();
    const tipLines = [title];
    if (recent.length > 0) tipLines.push(`**Last ${recent.length} turns:** ${recent.map((d) => `^^+${short(d)}^^`).join("  ")}`);
    if (desktop && avgDelta()) tipLines.push("The faint end of the bar: where the next message will likely put you.");
    blocks.push({ key: "context", tint: TINTS.context, parts, tip: tipLines.join("\n") });
  }
  // While the scene menu is open it takes the row: the other pills step aside so nothing wraps.
  // They stay in the tree, hidden, so the row keeps its shape under the pointer.
  const menuOpen = desktop && withMenu && openMenu === "scene";
  const firstHidden = blocks.length;
  for (const g of gauges) blocks.push(gaugeBlock(elements, mode, g, barWidth));
  // The cache pill only shows when it matters: lapsing soon, missed or expired (with the cost to rewrite).
  if (showCache) blocks.push(cacheBlock(elements, mode, cacheNow));
  // Agents last, shown only while some run: the blocks before them stay in place.
  if (agents.length > 0) {
    const parts = [];
    if (desktop) parts.push(icon(Svg, "i", "agents", ICON_COLORS.agents, T.icons.agents));
    parts.push(Text({ key: "v", bold: true, children: T.agents(agents.length) }));
    // The hover card lists what each one is doing.
    blocks.push({ key: "agents", tint: TINTS.agents, parts, tip: agents.map((a) => `${a.type} · ${a.description}`).join("\n") });
  }

  if (menuOpen) for (let i = firstHidden; i < blocks.length; i++) blocks[i].hidden = true;
  const row = (b) => ({ key: b.key, flexDirection: "row", columnGap: 1, alignItems: "center", children: b.parts });
  if (desktop) {
    // Pills: tinted, outlined, side by side. The app rounds a Box only through its border, and
    // a border brings a padding that made the band taller than the prompt box: paddingY, set
    // after it, takes the vertical part back.
    // A pill never shrinks: squeezed, the app broke "24 %" over two lines.
    // The card shows only while the pointer is on the pill's icon (its first part): the icon sits in
    // its own keyed Box, a hover scope that holds the card, as each reply pill holds its own. A pointer
    // passing over the bar on its way up to the reply pills opens nothing. (A named scope on an
    // unkeyed Box showed no card at all.)
    const withTip = (b) => {
      if (!b.tip) return b.parts;
      const [first, ...rest] = b.parts;
      // A faint round ring around the icon says it can be hovered; under the pointer it turns solid
      // and fills. No padding up or down, so the pill keeps its height.
      const faint = b.tint[1].replace(/[\d.]+\)$/, "0.4)");
      return [
        Box({
          key: "tip-" + b.key,
          flexShrink: 0,
          paddingX: 0,
          paddingY: 0,
          borderStyle: "round",
          borderColor: faint,
          hover: { borderColor: b.tint[1], backgroundColor: b.tint[0] },
          children: [first, hoverCard(Box, Text, b.tip, undefined, TIP_WIDTH + 4, 3)],
        }),
        ...rest,
      ];
    };
    const pills = blocks.map((b) =>
      Box({
        ...row(b),
        children: withTip(b),
        // Each pill keeps its own width: a growing pill stretched across the band when it was alone.
        flexGrow: 0,
        justifyContent: "center",
        flexShrink: 0,
        paddingX: "xs",
        paddingY: 0,
        borderStyle: "round",
        borderColor: b.tint[1],
        backgroundColor: b.tint[0],
        ...(b.hidden ? { display: "none" } : {}),
      }),
    );
    // stretch: the relay box (lead) takes the height of the usage pills beside it.
    return Box({ flexDirection: "row", alignItems: "center", columnGap: 1, paddingX: 1, children: lead ? [lead, ...pills] : pills });
  }
  const children = [];
  blocks.forEach((b, i) => {
    if (i > 0) children.push(Box({ key: "sep-" + i, paddingX: 1, children: [Text({ dimColor: true, children: SEP })] }));
    children.push(Box(row(b)));
  });
  return Box({ flexDirection: "row", alignItems: "center", paddingX: 1, children });
}

// Width of the terminal line in characters, with the bars and details.
function textWidth(gauges, cacheNow) {
  let width = 0;
  let blocks = 0;
  if (readings.length > 0) {
    const cur = meter();
    width += 2 + short(cur.tokens).length;
    if (readings.length >= 2) width += 1 + turnDeltas().length + 1 + trendWord().length;
    blocks++;
  }
  for (const g of gauges) width += g.label.length + 1 + TEXT_CELLS + 1 + g.value.length + (g.when ? 3 + g.when.length : 0);
  blocks += gauges.length;
  if (cacheNow) {
    width += cacheText(cacheNow).length;
    blocks++;
  }
  if (agents.length > 0) {
    width += T.agents(agents.length).length;
    blocks++;
  }
  return width + 3 * Math.max(0, blocks - 1) + 2;
}

// True for a tree with nothing to show: nothing, empty text, or nested empty boxes and texts.
function isBlank(node) {
  if (node == null || node === false || node === "") return true;
  if (Array.isArray(node)) return node.every(isBlank);
  if (typeof node === "string") return node.trim() === "";
  // An element carries its children beside its props, not inside them.
  if (typeof node === "object" && (node.type === "Box" || node.type === "Text")) return isBlank(node.children ?? node.props?.children);
  return false;
}

// "+1,07 $ · +2 % 5h": what the last prompt cost, in dollars and in points of the 5-hour limit.
function lastPromptText() {
  const parts = [];
  if (lastPrompt !== null && lastPrompt >= 0.005) parts.push(T.lastPrompt(lastPrompt));
  if (lastPrompt5h !== null && lastPrompt5h >= 0.1) parts.push(T.lastPrompt5h(lastPrompt5h));
  return parts.join(" · ");
}


// ---------- Weather: readings and drawing (Token Weather) ----------

function pushReading(context) {
  if (!context || !context.window) return;
  const tokens = context.tokens ?? 0;
  const percent = Math.round(context.percent ?? (tokens / context.window) * 100);
  // The start reading is 0 before the first answer: drop it as soon as a real one arrives.
  readings = readings.filter((r) => r.tokens > 0);
  // A reopened session reads the same context again: no duplicate reading, so no false empty bar.
  const last = readings[readings.length - 1];
  if (last && last.tokens === tokens && tokens > 0) return;
  readings.push({ tokens, window: context.window, percent });
  if (readings.length > HISTORY) readings = readings.slice(-HISTORY);
}

function forecastFor(percent) {
  return FORECAST.find((band) => percent < band.upTo) ?? FORECAST[FORECAST.length - 1];
}

// Tokens added by each recent prompt (at most TURN_BARS), oldest first.
// A compaction lowers the context: that prompt counts as 0.
function turnDeltas() {
  const deltas = [];
  for (let i = 1; i < readings.length; i++) deltas.push(Math.max(0, readings[i].tokens - readings[i - 1].tokens));
  return deltas.slice(-TURN_BARS);
}

// Height relative to the heaviest prompt shown: the prompt that cost the most fills the height.
function barLevels() {
  const deltas = turnDeltas();
  const top = Math.max(...deltas, 1);
  return deltas.map((d) => d / top);
}

// Terminal: one character per prompt, earlier ones grey, the current one in the weather's tint.
function chartText(Text, color) {
  const glyphs = barLevels().map((level) => BARS[Math.round(level * (BARS.length - 1))]);
  const last = glyphs.pop();
  const parts = [];
  if (glyphs.length > 0) parts.push(Text({ key: "past", dimColor: true, children: glyphs.join("") }));
  parts.push(Text({ key: "now", color, children: last }));
  return parts;
}

function trendWord() {
  if (readings.length < 2) return "";
  const delta = readings[readings.length - 1].tokens - readings[readings.length - 2].tokens;
  if (delta > 0) return `▲ +${short(delta)}`;
  if (delta < 0) return `▼ −${short(-delta)}`;
  return "=";
}

// 1M, 1.2M, 107k, 98.3k, 950: one decimal only when it matters.
function short(n) {
  if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)}M`;
  if (n >= 100_000) return `${Math.round(n / 1_000)}k`;
  if (n >= 1_000) return `${+(n / 1_000).toFixed(1)}k`;
  return String(n);
}

// ---------- Blocks scene ----------
// Desktop only: a falling-block pile drawn behind the band that grows as the context nears the
// auto-compact point. Pieces are generic four-cell shapes with random colors. Off with
// the scene option set to off. The pile is bright only to the right of the pills; under them it stays faint.
const SCENE_HEIGHT = 64;
const SCENE_CELL = 8;
// Our rows sit inside the band's own bottom padding; the scene drops into it (in cells, negative is down)
// so the pile stands on the band's edge rather than floating above it.
const SCENE_DROP = -0.5;
const SCENE_COLORS = ["#e8364b", "#f08a2c", "#f7c934", "#5cc94a", "#3fc7e6", "#3d6be0", "#c43fb0", "#8a4be0"];
// Clear of the usage row (context pill plus two 40 px gauges), whatever the pills measure.
const SCENE_MIN_CLEAR = 430;
// The scene's bright part never gets narrower than this, whatever the rows are estimated to take.
const SCENE_MIN_ROOM = 150;
let sceneOn = false;
// The scene: the plugin option, or what the context pill's menu last picked (kept in the store across sessions).
const SCENES = ["blocks", "volcano", "basic", "off"];
const SCENE_KEY = "scene";
let sceneSetting = "blocks";

async function decideScene($, { Svg }, surface, columns) {
  sceneOn = surface === "desktop" && !!Svg && !!meter() && !!columns && sceneSetting !== "off";
}

function sceneBox({ Box, Svg }, columns) {
  const cur = meter();
  if (!sceneOn || !cur) return null;
  const width = Math.round(columns * PX_PER_COLUMN);
  const draw = { volcano: volcanoSvg, basic: basicSvg }[sceneSetting] ?? blocksSvg;
  // Bright only right of both rows (the usage row's gauges have see-through fills, so art under them muddies the text).
  // The row widths are generous estimates: on a narrow band they can claim the whole width, so the
  // scene always keeps at least SCENE_MIN_ROOM px at the right end.
  const clear = Math.min(Math.max(pillsPx, linePx, SCENE_MIN_CLEAR) + 20, width - SCENE_MIN_ROOM);
  const source = draw(cur.percent, width, SCENE_HEIGHT, clear);
  // The app takes at most 131072 characters of markup: a very wide window skips the scene.
  if (source.length > 130000) return null;
  // First in the band and drawn absolute, so the rows paint over it; anchored to the band's floor.
  return Box({ key: "scene", position: "absolute", left: 0, bottom: SCENE_DROP, children: [Svg({ key: "scene-svg", source, alt: `Context ${cur.percent}%`, width, height: SCENE_HEIGHT, isInteractive: true })] });
}

const piecePoints = (percent) => {
  const pts = [[0, 0], [25, 40], [56, 100], [80, 165], [95, 215], [100, 235]];
  const p = Math.max(0, Math.min(100, percent));
  for (let i = 1; i < pts.length; i++) {
    if (p <= pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + ((y1 - y0) * (p - x0)) / (x1 - x0); }
  }
  return pts[pts.length - 1][1];
};

// The rim of a block: its color at 70%.
const shade = (hex) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.7).toString(16).padStart(2, "0")).join("");

function blocksSvg(percent, W, H, clearX) {
  const C = SCENE_CELL, cols = Math.floor(W / C), rows = Math.floor((H - 2) / C), x0 = (W - cols * C) / 2;
  const final = percent >= 90;
  // Same seed every draw: the pile keeps its shape and only grows.
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const BASE = [[[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [1, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]], [[1, 0], [2, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [0, 1]], [[0, 0], [1, 0], [2, 0], [2, 1]]];
  const turn = (sh) => { const r = sh.map(([x, y]) => [y, -x]); const mx = Math.min(...r.map((c) => c[0])), my = Math.min(...r.map((c) => c[1])); return r.map(([x, y]) => [x - mx, y - my]); };
  const SHAPES = [];
  for (const b of BASE) { let sh = b; for (let i = 0; i < 4; i++) { SHAPES.push(sh); sh = turn(sh); } }
  const height = new Array(cols).fill(0);
  const byColor = SCENE_COLORS.map(() => []);
  const count = Math.round(piecePoints(percent) * cols / 112), most = Math.round(piecePoints(100) * cols / 112);
  const owner = new Map();
  for (let k = 0; k < count; k++) {
    // Later pieces land messier, so the top edge turns jagged as the pile nears the ceiling.
    const press = Math.max(0, Math.min(1, (k / most - 0.4) / 0.6));
    const sh = SHAPES[Math.floor(rnd() * SHAPES.length)], wd = Math.max(...sh.map((c) => c[0])) + 1;
    const ci = Math.floor(rnd() * SCENE_COLORS.length);
    const land = (x) => Math.max(...sh.map(([dx, dy]) => height[x + dx] - dy));
    // The lowest of a few right-leaning spots, so the pile stays fairly flat and tallest at the right.
    let x = 0, best = Infinity;
    const tries = Math.max(2, Math.round(7 - 5 * press));
    for (let t = 0; t < tries; t++) {
      const cx = Math.floor((cols - wd) * Math.pow(rnd(), 0.6));
      const cost = land(cx) + (1 - cx / cols) * 3.2 + rnd() * (0.6 + 3.5 * press);
      if (cost < best) { best = cost; x = cx; }
    }
    const r = land(x);
    if (r + Math.max(...sh.map((c) => c[1])) >= rows - (final ? 0 : 1)) continue;
    for (const [dx, dy] of sh) { owner.set((x + dx) + "," + (r + dy), ci); height[x + dx] = Math.max(height[x + dx], r + dy + 1); }
  }
  // The top cell of each column shivers apart from the rest of the pile: the pressure building.
  const isTop = (cx, cy) => cy === height[cx] - 1;
  const topByColor = SCENE_COLORS.map(() => []);
  for (const [key, ci] of owner) {
    const [cx, cy] = key.split(",").map(Number);
    (isTop(cx, cy) ? topByColor : byColor)[ci].push([cx, cy]);
  }
  // Each color is three paths: a dark rim, the face and a light bevel.
  const cellsSvg = (list, color) => {
    if (list.length === 0) return "";
    let rim = "", face = "", hi = "";
    for (const [cx, cy] of list) {
      const X = +(x0 + cx * C).toFixed(1), Y = H - (cy + 1) * C;
      rim += `M${X + 0.4} ${Y + 0.4}h${C - 0.8}v${C - 0.8}h${-(C - 0.8)}z`;
      face += `M${X + 1.6} ${Y + 1.6}h${C - 3.2}v${C - 3.2}h${-(C - 3.2)}z`;
      hi += `M${X + 1.8} ${Y + C - 2.4}V${Y + 1.8}H${X + C - 2.4}`;
    }
    return `<path d="${rim}" fill="${shade(color)}"/><path d="${face}" fill="${color}"/><path d="${hi}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width=".8"/>`;
  };
  let pile = SCENE_COLORS.map((color, i) => cellsSvg(byColor[i], color)).join("");
  // Pressure: how hard the top edge glows and how fast it shivers, from 0 (calm) to 1 (about to top out).
  const heat = Math.max(0, Math.min(1, (percent - 35) / 60));
  const edge = percent >= 90 ? "#ff4a3c" : percent >= 75 ? "#ff9a3c" : "#ffd36b";
  const beat = (1.8 - 1.3 * heat).toFixed(2) + "s";
  const shiver = (0.4 + 0.9 * heat).toFixed(2);
  const tops = SCENE_COLORS.map((color, i) => cellsSvg(topByColor[i], color)).join("");
  pile += heat > 0
    ? `<g>${tops}<animateTransform attributeName="transform" type="translate" values="0 0;0 -${shiver};0 0;0 -${(shiver / 2).toFixed(2)};0 0" dur="${beat}" repeatCount="indefinite"/></g>`
    : tops;
  // The jagged skyline, traced in a glow that pulses faster as the pile climbs.
  if (heat > 0) {
    let line = "", open = false;
    for (let cx = 0; cx < cols; cx++) {
      const X = +(x0 + cx * C).toFixed(1), Y = H - height[cx] * C;
      if (height[cx] === 0) { open = false; continue; }
      line += open ? `V${Y}H${X + C}` : `M${X} ${Y}H${X + C}`;
      open = true;
    }
    const lo = (0.15 + 0.35 * heat).toFixed(2), hi = (0.45 + 0.55 * heat).toFixed(2);
    pile += `<path d="${line}" fill="none" stroke="${edge}" stroke-width="3" stroke-linejoin="round" filter="url(#glow)" opacity="${lo}"><animate attributeName="opacity" values="${lo};${hi};${lo}" dur="${beat}" repeatCount="indefinite"/></path>`;
    pile += `<path d="${line}" fill="none" stroke="${edge}" stroke-width=".9" opacity="${hi}"/>`;
  }
  // From 75%: sparks pop off the highest columns.
  if (percent >= 75) {
    const peaks = [...height.keys()].filter((cx) => height[cx] > 0 && (x0 + cx * C) > clearX).sort((a, b) => height[b] - height[a]).slice(0, percent >= 90 ? 9 : 5);
    peaks.forEach((cx, i) => {
      const X = +(x0 + cx * C + C / 2).toFixed(1), Y = H - height[cx] * C, d = (0.7 + (i % 4) * 0.3).toFixed(1);
      pile += `<circle cx="${X}" cy="${Y}" r="1.1" fill="${edge}" opacity="0"><animate attributeName="cy" values="${Y};${Y - 6 - (i % 3) * 3}" dur="${d}s" begin="${(i * 0.23).toFixed(2)}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;0" dur="${d}s" begin="${(i * 0.23).toFixed(2)}s" repeatCount="indefinite"/></circle>`;
    });
  }
  // From 80%: a piece falling over the right end, with a glow trail above it. (Animated: the Svg is
  // drawn interactive, which is what lets SMIL play in the desktop app.)
  if (percent >= 80) {
    const fx = cols - 9, top = Math.max(height[fx], height[fx + 1], height[fx + 2]);
    const fy = Math.min(rows - 2, top + 3);
    const trailH = H - (fy + 1) * C;
    pile += `<rect x="${x0 + fx * C}" y="0" width="${3 * C}" height="${trailH}" fill="url(#trail)"/>`;
    pile += `<g>${cellsSvg([[fx, fy], [fx + 1, fy], [fx + 2, fy], [fx + 1, fy + 1]], "#3fc7e6")}<animateTransform attributeName="transform" type="translate" values="0 -${(rows - fy) * C};0 0" dur="${percent >= 90 ? 1.4 : 2.6}s" repeatCount="indefinite"/></g>`;
  }
  if (final) pile += `<rect width="${W}" height="${H - (rows - 1) * C}" fill="#ff3b4e" fill-opacity=".28"><animate attributeName="fill-opacity" values=".12;.34;.12" dur="1s" repeatCount="indefinite"/></rect>`;
  const a = (clearX / W).toFixed(3), b = Math.min(1, (clearX + 60) / W).toFixed(3);
  // The pile shows only in the open space right of the rows; under them nothing, so the text stays clean.
  const ramp = (from, to) => `<stop offset="0" stop-color="#fff" stop-opacity="${from}"/><stop offset="${a}" stop-color="#fff" stop-opacity="${from}"/><stop offset="${b}" stop-color="#fff" stop-opacity="${to}"/><stop offset="1" stop-color="#fff" stop-opacity="${to}"/>`;
  const mask = (id, grad) => `<mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#${grad})"/></mask>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
    // Hover, from CAPTION_FROM_PERCENT: a light sweep glides across the blocks (CSS :hover works because the
    // Svg is drawn interactive). Below that the pile stays still.
    (percent >= CAPTION_FROM_PERCENT ? `<style>.sweep{opacity:0}svg:hover .sweep{opacity:1;animation:sweep 1.3s linear infinite}@keyframes sweep{from{transform:translateX(-140px)}to{transform:translateX(${W}px)}}</style>` : "") + `<defs>` +
    `<g id="pile">${pile}</g>` +
    `<linearGradient id="fc" x1="0" y1="0" x2="1" y2="0">${ramp(0, 1)}</linearGradient>` +
    mask("mc", "fc") +
    `<filter id="solid"><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0"/></filter>` +
    `<mask id="shape" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><use href="#pile" filter="url(#solid)"/></mask>` +
    `<linearGradient id="shine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
    `<filter id="glow" x="-5%" y="-50%" width="110%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter>` +
    `<linearGradient id="trail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".18"/></linearGradient>` +
    `</defs><g mask="url(#mc)"><use href="#pile"/></g>` +
    (percent >= CAPTION_FROM_PERCENT ? `<g mask="url(#shape)"><rect class="sweep" x="0" y="0" width="120" height="${H}" fill="url(#shine)"/></g>` : "") + `</svg>`;
}

// ---------- Volcano scene ----------
// A volcano at the right end, its crater sealed by a black plug. From 15% the plug cracks and glows;
// at 50% it blows and lava rivers start down the flanks; past 80% lava pools at the foot and spreads
// left; at 90% it erupts. Drawn as in the prototype (900 x 78) scaled to the band's height.
function volcanoSvg(percent, BW, BH, clearX) {
  // Draw at the prototype's height, then scale: H is fixed, W keeps the band's aspect.
  const H = 78, k = BH / H, W = Math.round(BW / k), p = percent;
  clearX = clearX / k;
  const curve = (pts, q) => { for (let i = 1; i < pts.length; i++) if (q <= pts[i][0]) { const [a, va] = pts[i - 1], [b, vb] = pts[i]; return va + (vb - va) * (q - a) / (b - a); } return pts[pts.length - 1][1]; };
  const art = (() => {
      const L = (p >= 90 ? 3 : p >= 75 ? 2 : p >= 50 ? 1 : 0), vx = W - 110, peak = 14, heat = Math.max(0, Math.min(1, (p - 20) / 75));
      let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      // Catmull-Rom through points, as a smooth path
      const smooth = (pts, close) => { let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`; const n = pts.length;
        for (let i = 0; i < (close ? n : n - 1); i++) { const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
          const a = close || i > 0 ? p0 : p1, b = close || i < n - 2 ? p3 : p2;
          d += `C${(p1[0] + (p2[0] - a[0]) / 6).toFixed(1)} ${(p1[1] + (p2[1] - a[1]) / 6).toFixed(1)} ${(p2[0] - (b[0] - p1[0]) / 6).toFixed(1)} ${(p2[1] - (b[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`; }
        return d + (close ? "Z" : ""); };
      // Mountain outline: rugged flanks, a broken crater rim
      const half = (y) => 24 + (y - peak) / (H - peak) * 100;
      const left = [], right = [];
      for (let i = 0; i <= 8; i++) { const y = H - i * (H - peak) / 8; const j = i === 8 ? 0 : (rnd() - .5) * 7; left.push([vx - half(y) + j, y]); right.unshift([vx + half(y) + (i === 8 ? 0 : (rnd() - .5) * 7), y]); }
      const rim = [[vx - 24, peak], [vx - 19, peak - 3], [vx - 13, peak + 1], [vx - 7, peak - 1], [vx - 1, peak + 3], [vx + 6, peak], [vx + 12, peak + 2], [vx + 18, peak - 2], [vx + 24, peak]];
      const body = `M${left.map((q) => q.join(" ")).join(" L")} L${rim.map((q) => q.join(" ")).join(" L")} L${right.map((q) => q.join(" ")).join(" L")}Z`;
      const rimLine = `M${rim.map((q) => q.join(" ")).join(" L")}`;
      let s = `<defs>${sceneMask(W, H, clearX)}
        <linearGradient id="rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1817"/><stop offset=".3" stop-color="#2c1d18"/><stop offset=".7" stop-color="#3a1e15"/><stop offset="1" stop-color="#150a08"/></linearGradient>
        <radialGradient id="pool" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#fff2a8"/><stop offset=".35" stop-color="#ffb02e"/><stop offset=".8" stop-color="#e8400f"/><stop offset="1" stop-color="#8a1a06"/></radialGradient>
        <radialGradient id="halo" cx="${vx / W * 100}%" cy="${peak / H * 100}%" r="35%"><stop offset="0" stop-color="#ff6a1f" stop-opacity="${((.2 + heat * .55) * curve([[0, 0], [15, 0], [50, 1], [100, 1]], p)).toFixed(3)}"/><stop offset="1" stop-color="#ff3a0f" stop-opacity="0"/></radialGradient>
        <linearGradient id="lava" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset=".3" stop-color="#ff9a1f"/><stop offset=".75" stop-color="#d8340c"/><stop offset="1" stop-color="#4a0c04"/></linearGradient>
        <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2"/></filter>
        <filter id="hot" x="-20%" y="-80%" width="140%" height="260%"><feGaussianBlur stdDeviation="1.4"/></filter></defs>`;
      s += `<rect width="${W}" height="${H}" fill="url(#halo)"/><g mask="url(#m)">`;
      // The volcano is always there, but asleep in the dark: barely visible at a new session, it comes
      // into view as its own glow lights it up (fully by 50%)
      const seen = 1, open = p >= 50, crack = Math.max(0, Math.min(1, (p - 15) / 35));
      {
      s += `<g opacity="${seen.toFixed(3)}">`;
      // Mountain and its molten crater
      s += `<path d="${body}" fill="url(#rock)"/>`;
      if (open) s += `<path d="${smooth([[vx - 18, peak + 1], [vx - 6, peak - 1 - heat * 2], [vx + 8, peak - heat * 2], [vx + 18, peak], [vx + 8, peak + 4], [vx - 8, peak + 4]], true)}" fill="url(#pool)" opacity="${.5 + heat * .5}"/>`;
      if (open) s += `<path d="${rimLine}" fill="none" stroke="#ff7a1f" stroke-width="3" filter="url(#hot)" opacity="${.35 + heat * .65}"><animate attributeName="opacity" values="${.35 + heat * .4};${.6 + heat * .4};${.35 + heat * .4}" dur="${2.4 - heat * 1.4}s" repeatCount="indefinite"/></path>`;
      if (open) s += `<path d="${rimLine}" fill="none" stroke="#ffc46b" stroke-width=".9" opacity="${.4 + heat * .6}"/>`;
      // Before 50%: the crater is sealed by a black plug of cooled rock. From 15% glowing cracks spread across it.
      if (!open) {
        const capPts = [[vx - 26, peak + 3], [vx - 20, peak - 3], [vx - 10, peak - 6], [vx + 2, peak - 7], [vx + 13, peak - 5], [vx + 22, peak - 2], [vx + 26, peak + 3]];
        s += `<path d="${smooth(capPts, false)} L${vx + 30} ${peak + 8} L${vx - 30} ${peak + 8}Z" fill="#0c0a0a" stroke="#34302e" stroke-width=".8"/>`;
        if (crack > 0) {
          const cr = ["M" + vx + " " + (peak - 6) + " l-3 5 l2 4 l-4 6 l1 7 l-3 8", "M" + (vx + 2) + " " + (peak - 4) + " l5 4 l1 5 l6 5 l2 8", "M" + (vx - 12) + " " + (peak - 3) + " l-2 6 l-5 5 l0 6", "M" + (vx + 14) + " " + (peak - 3) + " l4 7 l-1 6 l5 6", "M" + (vx - 4) + " " + (peak + 2) + " l-8 3 l-4 7 l-6 4"];
          const n = Math.ceil(crack * cr.length), len = 20 + crack * 30;
          cr.slice(0, n).forEach((d, i) => {
            s += `<path d="${d}" fill="none" stroke="#ff6a1f" stroke-width="2.2" filter="url(#hot)" stroke-dasharray="${len} 200" opacity="${.3 + crack * .7}"><animate attributeName="opacity" values="${.3 + crack * .5};${.6 + crack * .4};${.3 + crack * .5}" dur="${2.2 - crack}s" begin="${i * .3}s" repeatCount="indefinite"/></path>`;
            s += `<path d="${d}" fill="none" stroke="#ffd36b" stroke-width=".7" stroke-dasharray="${len} 200" opacity="${.5 + crack * .5}"/>`;
          });
        }
      }
      // Just past 50%: the plug has blown, black chunks still flying off the top
      if (open && p < 75) for (let i = 0; i < 7; i++) { const dx = (i - 3) * 16 + (rnd() - .5) * 8, up = 10 + rnd() * 14, t = (1.6 + rnd() * .8).toFixed(2), r = 1.6 + rnd() * 1.6;
        s += `<path d="M${-r} 0 L0 ${-r} L${r} ${-r * .3} L${r * .6} ${r} L${-r * .8} ${r * .6}Z" fill="#141110" stroke="#ff7a1f" stroke-width=".5"><animateMotion path="M${vx} ${peak} Q${vx + dx / 2} ${peak - up * 2} ${vx + dx} ${peak + 20}" dur="${t}s" begin="${-i * .3}s" repeatCount="indefinite" rotate="auto"/></path>`; }
      // Smoke: soft puffs that billow up and drift right, more and darker as heat grows
      const puffs = Math.round(4 + heat * 18);
      for (let i = 0; i < puffs; i++) {
        const d = 3.5 + rnd() * 3, bg = (-rnd() * d).toFixed(2), r0 = 3 + rnd() * 3, r1 = r0 + 6 + heat * 10, sx = vx + (rnd() - .5) * 16, ex = sx - 10 - rnd() * (25 + heat * 30), shade = L >= 2 ? "#857b76" : "#9a908a";
        s += `<circle cx="${sx}" cy="${peak}" r="${r0}" fill="${shade}" opacity="0" filter="url(#soft)"><animate attributeName="cy" values="${peak};${2 + rnd() * 6}" dur="${d}s" begin="${bg}s" repeatCount="indefinite"/><animate attributeName="cx" values="${sx};${(sx + ex) / 2 - 4};${ex}" dur="${d}s" begin="${bg}s" repeatCount="indefinite"/><animate attributeName="r" values="${r0};${r1}" dur="${d}s" begin="${bg}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;${.55 + heat * .4};0" dur="${d}s" begin="${bg}s" repeatCount="indefinite"/></circle>`;
      }
      // Lava rivers: wandering ribbons that widen and pool as they run down the slope
      const river = (startX, side, len, wiggle) => {
        const n = 12, ctr = [];
        let frac = Math.abs(startX - vx) / 24, wob = rnd() * 6;
        for (let i = 0; i <= n; i++) {
          const t = i / n * len, y = peak + 3 + t * (H - peak - 3);
          frac = Math.min(.92, frac + .02 + (rnd() - .35) * .06);
          wob += .9 + rnd() * .6;
          ctr.push([vx + side * half(y) * frac + Math.sin(wob) * wiggle * (0.4 + t), y]);
        }
        const L1 = [], R1 = [];
        ctr.forEach(([x, y], i) => { const w = 1.4 + i * .28 + rnd() * .9; L1.push([x - w, y]); R1.unshift([x + w, y]); });
        const tip = ctr[ctr.length - 1];
        const shape = smooth([...L1, [tip[0], tip[1] + 2.5], ...R1], true);
        return `<path d="${shape}" fill="#e2450f" filter="url(#hot)" opacity=".7"/><path d="${shape}" fill="url(#lava)"/><path d="${smooth(ctr, false)}" fill="none" stroke="#fff0a0" stroke-width=".9" opacity=".85" stroke-linecap="round"/>`;
      };
      const flows = [[], [[vx + 6, 1, .35, 2]], [[vx - 8, -1, 1, 3], [vx + 10, 1, .75, 3.5], [vx - 2, -1, .5, 2]], [[vx - 10, -1, .95, 4], [vx + 12, 1, 1, 4.5], [vx - 3, -1, .7, 3], [vx + 4, 1, .8, 3.5]]][L];
      flows.forEach(([x, sd, ln, wg]) => (s += river(x, sd, ln, wg)));
      // Eruption: lava bombs in arcs
      if (L === 3) for (let i = 0; i < 14; i++) { const dx = (rnd() - .5) * 120, up = 20 + rnd() * 26, t = (1 + rnd()).toFixed(2); s += `<circle r="${1.2 + rnd() * 1.4}" fill="${i % 2 ? "#ffe27a" : "#ff6a1f"}"><animate attributeName="cx" values="${vx};${vx + dx / 2};${vx + dx}" dur="${t}s" repeatCount="indefinite"/><animate attributeName="cy" values="${peak};${peak - up};${peak + 30}" keyTimes="0;.45;1" keySplines=".2 .6 .4 1;.6 0 .8 .4" calcMode="spline" dur="${t}s" repeatCount="indefinite"/></circle>`; }
      s += `</g>`;
      }
      // Floor: only once the rivers reach the base does lava pool there, then spread left from the foot
      const reach = curve([[0, 0], [74, 0], [80, 90], [90, 220], [100, W * .62]], p);
      if (reach > 0) {
        const foot = vx - half(H) * .6, front = foot - reach, depth = curve([[74, 3], [80, 6], [90, 11], [100, 20]], p);
        const top = []; for (let x = front; x <= vx + half(H) * .8; x += 18) { const t = (x - front) / Math.max(1, vx - front); top.push([x, H - depth * Math.min(1, .25 + t * 1.2) + (rnd() - .5) * (1.5 + heat * 2.5)]); }
        top.unshift([front - 6, H]);
        s += `<path d="${smooth(top, false)} L${vx + half(H) * .8} ${H} Z" fill="url(#lava)"><animate attributeName="opacity" values=".88;1;.88" dur="${2.6 - heat * 1.4}s" repeatCount="indefinite"/></path>`;
        s += `<path d="${smooth(top.slice(1), false)}" fill="none" stroke="#ffe27a" stroke-width="1" opacity=".7"/>`;
        let crust = ""; for (let k = 0; k < Math.round(reach / 30); k++) { const cx = front + 10 + rnd() * (reach - 10), cy = H - depth * .4 + rnd() * depth * .3, w = 5 + rnd() * 10; crust += `<path d="${smooth([[cx, cy], [cx + w * .5, cy - 1 - rnd() * 1.5], [cx + w, cy], [cx + w * .6, cy + 1.5], [cx + w * .1, cy + 1]], true)}" fill="#2a0d06" opacity=".75"/>`; }
        s += crust;
      }
      return s + `</g>`;
})();
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${BW}" height="${BH}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMaxYMax meet">${art}</svg>`;
}

// The faint-under-the-pills mask, as the block scene uses: bright only right of clearX.
function sceneMask(W, H, clearX) {
  const a = Math.min(1, clearX / W).toFixed(3), b = Math.min(1, (clearX + 60) / W).toFixed(3);
  return `<linearGradient id="mg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".06"/><stop offset="${a}" stop-color="#fff" stop-opacity=".06"/><stop offset="${b}" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="1"/></linearGradient><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#mg)"/></mask>`;
}

// ---------- Basic scene ----------
// A plain tinted level that rises from the band's floor: its height is the share of the
// auto-compact point used, so it fills a little every turn. Its color blends green, amber, orange, red, with a crisp
// top line so the level reads at a glance. Faint enough to sit under the pills, so it spans the band.
function basicSvg(percent, W, H, clearX) {
  const p = Math.max(0, Math.min(100, percent));
  // A new session shows nothing; from 3% a green sliver, its color sliding through amber and orange to red.
  if (p < 3) return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"/>`;
  const color = blendStops([[0, "#3fa66b"], [50, "#e0b000"], [75, "#f0883e"], [90, "#e5484d"], [100, "#e5484d"]], p);
  const y = +(H - (H * p) / 100).toFixed(1);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>` +
    `<linearGradient id="lvl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".38"/><stop offset="1" stop-color="${color}" stop-opacity=".12"/></linearGradient></defs>` +
    `<rect x="0" y="${y}" width="${W}" height="${H - y}" fill="url(#lvl)"/><rect x="0" y="${y}" width="${W}" height="1.5" fill="${color}"/></svg>`;
}

// The color at p between [percent, "#rrggbb"] stops, mixed channel by channel.
function blendStops(stops, p) {
  let i = 1;
  while (i < stops.length - 1 && p > stops[i][0]) i++;
  const [a, ca] = stops[i - 1], [b, cb] = stops[i];
  const t = Math.max(0, Math.min(1, (p - a) / (b - a)));
  return "#" + [1, 3, 5].map((k) => Math.round(parseInt(ca.slice(k, k + 2), 16) * (1 - t) + parseInt(cb.slice(k, k + 2), 16) * t).toString(16).padStart(2, "0")).join("");
}

// ---------- Scene menu ----------
// A click on the context pill's numbers opens a small menu above it: blocks, volcano, basic, off.
// A second click, or a pick, closes it. The pick is kept in the store for later sessions.
let sceneToggledAt = 0;
const SCENE_LABELS = { blocks: "blocks", volcano: "volcano", basic: "basic", off: "off" };

function sceneMenu($, { Box, Text, Button }, tokens) {
  const open = openMenu === "scene";
  const toggle = () => {
    // One click can reach the handler twice (the row redraws between press and release): a second
    // call within 400 ms is the same click and would shut the menu it just opened.
    const t = Date.now();
    if (t - sceneToggledAt < 400) return;
    sceneToggledAt = t;
    openMenu = open ? null : "scene";
    $.ui.invalidate("ui.render");
  };
  const pick = (name) => () => {
    sceneSetting = name;
    openMenu = null;
    $.store.set(SCENE_KEY, name).catch(() => {});
    $.ui.invalidate("ui.render");
  };
  const items = SCENES.map((name) => Button({
    key: "scene-" + name,
    variant: "secondary",
    onPress: pick(name),
    children: Text(name === sceneSetting ? { bold: true, color: SUGGEST_COLOR, children: "✓ " + SCENE_LABELS[name] } : { children: SCENE_LABELS[name] }),
  }));
  // Opens inline, in the row itself, right after the numbers: a floating card drew see-through over
  // the pills above it. Shown only on a click, not on hover. The choices are always in the tree,
  // hidden while closed, so a click changes what shows, never the shape of the row.
  const pill = Button({ key: "scene-pill", plain: true, onPress: toggle, label: "Context scene", children: tokens });
  const choices = Box({ key: "scene-choices", display: open ? "flex" : "none", flexDirection: "row", columnGap: 1, alignItems: "center", children: [Text({ key: "scene-title", dimColor: true, children: "scene:" }), ...items] });
  return Box({ key: "scene-wrap", flexShrink: 0, flexDirection: "row", columnGap: 1, alignItems: "center", children: [pill, choices] });
}
