import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/charge-crawl/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

// palette: charcoal-green night, neon green accent (charge), cyan ions, amber current, silver metal, red warning
const GREEN = "#5cff9d";
const CYAN = "#4fd8ff";
const AMBER = "#ffb547";
const RED = "#ff4d5e";
const SILVER = "#d9dee8";
const INK = "#f1fff6";
const DIMINK = "rgba(241,255,246,0.7)";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const HOOK = line("hook");
const METER = line("meter");
const PLATING = line("plating");
const HOLD = line("hold");
const TAPER = line("taper");
const FILL = line("fill");
const PAYOFF = line("payoff");
const T_RACES = wordStart("hook", "races");
const T_EIGHTY = wordStart("hook", "eighty");
const T_CRAWLS = wordStart("hook", "crawls");
const T_WATCH = wordStart("meter", "watch");
const T_HUNDRED1 = wordStart("meter", "hundred");
const T_LITHIUM = wordStart("meter", "lithium");
const T_CARBON = wordStart("meter", "carbon");
const T_SHOVING = wordStart("plating", "shoving");
const T_TOP = wordStart("plating", "top");
const T_MISS = wordStart("plating", "miss");
const T_METAL = wordStart("plating", "metal");
const T_STOPS = wordStart("hold", "stops");
const T_HOLDS = wordStart("hold", "holds");
const T_STEADY = wordStart("hold", "steady");
const T_TRICK = wordStart("taper", "trick");
const T_FILLW = wordStart("taper", "fill");
const T_SHRINKS = wordStart("taper", "shrinks");
const T_SLIP = wordStart("fill", "slip");
const T_GAP = wordStart("fill", "gap");
const T_HUNDRED2 = wordStart("fill", "hundred");
const T_CAREFUL = wordStart("payoff", "careful");

const rnd = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

// ---------- the story's numbers ----------
// battery percent shown on the phone
const pctAt = (t: number) =>
  interpolate(
    t,
    [0, T_RACES, T_EIGHTY + 0.5, T_CRAWLS, HOOK.end + 0.2, T_WATCH, T_WATCH + 0.35, T_CARBON + 0.6, T_SHOVING, T_METAL + 0.4, HOLD.start, HOLD.start + 0.5, HOLD.end, TAPER.end, T_SLIP, T_HUNDRED2],
    [0, 0, 80, 80, 81, 81, 0, 55, 55, 96, 96, 80, 84, 93, 93, 100],
    { ...clamp, easing: ease },
  );
// charging current, 0..1
const currentAt = (t: number) =>
  interpolate(
    t,
    [0, T_RACES - 0.1, T_RACES + 0.1, T_EIGHTY + 0.4, T_CRAWLS, T_CRAWLS + 0.4, T_WATCH, T_WATCH + 0.4, T_CARBON + 0.6, T_SHOVING, T_SHOVING + 0.2, PLATING.end, HOLD.start + 0.5, T_STOPS, T_HOLDS, T_TRICK, T_SHRINKS + 0.8, T_SLIP, T_HUNDRED2, T_HUNDRED2 + 0.3],
    [0.2, 0.2, 1, 1, 1, 0.25, 0.25, 1, 1, 1, 1, 1, 1, 1, 1, 0.95, 0.35, 0.3, 0.1, 0],
    clamp,
  );
const plateAt = (t: number) => interpolate(t, [T_TOP, T_METAL + 0.5, HOLD.start, HOLD.start + 0.5], [0, 1, 1, 0], clamp);
const redMode = (t: number) => interpolate(t, [T_SHOVING - 0.2, T_SHOVING + 0.1, HOLD.start, HOLD.start + 0.4], [0, 1, 1, 0], clamp);

// ---------- battery panel geometry ----------
const PANEL = { x: 60, y: 905, w: 880, h: 470 };
const ROWS = 5;
const COLS = 10;
const SLOT_W = 50;
const LAYER_X0 = 320; // carbon layers start here (inside panel coords)
const rowY = (r: number) => 95 + r * 76; // centre of the gap row r
const slotX = (c: number) => LAYER_X0 + 30 + c * SLOT_W;
// fill order: column by column from the left, rows shuffled
const ORDER: { r: number; c: number }[] = (() => {
  const out: { r: number; c: number }[] = [];
  for (let c = 0; c < COLS; c++) {
    const rows = [0, 1, 2, 3, 4].sort((a, b) => rnd(c * 7 + a) - rnd(c * 7 + b));
    rows.forEach((r) => out.push({ r, c }));
  }
  return out;
})();

const Label: React.FC<{ x: number; y: number; color: string; o: number; size?: number; children: React.ReactNode }> = ({ x, y, color, o, size = 36, children }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      transform: "translate(-50%, -50%)",
      fontFamily: FONT,
      fontWeight: 700,
      fontSize: size,
      letterSpacing: 3,
      color,
      opacity: o,
      whiteSpace: "nowrap",
      textShadow: "0 3px 14px rgba(0,0,0,0.95), 0 0 4px rgba(0,0,0,0.9)",
    }}
  >
    {children}
  </div>
);

export const ChargeCrawl: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const pct = pctAt(t);
  const cur = currentAt(t);
  const plate = plateAt(t);
  const red = redMode(t);
  const filled = Math.round((ORDER.length * Math.min(pct, 100)) / 100);
  const hit = interpolate(t, [T_HUNDRED2, T_HUNDRED2 + 0.1, T_HUNDRED2 + 0.7], [0, 1, 0], clamp);
  const done = t > T_HUNDRED2 ? 1 : 0;
  const voltIn = interpolate(t, [T_HOLDS - 0.2, T_HOLDS + 0.2], [0, 1], clamp);
  const voltLock = interpolate(t, [T_STEADY - 0.1, T_STEADY + 0.2], [0, 1], clamp);
  const voltage = interpolate(t, [0, T_EIGHTY + 0.4, T_WATCH, T_WATCH + 0.4, T_CARBON + 0.6, T_SHOVING, PLATING.end, HOLD.start + 0.5, T_HOLDS], [0.45, 0.97, 0.97, 0.45, 0.8, 0.8, 1.08, 0.97, 1], clamp);
  const endA = interpolate(t, [PAYOFF.start - 0.1, PAYOFF.start + 0.4], [0, 1], clamp);
  const endB = interpolate(t, [T_CAREFUL - 0.15, T_CAREFUL + 0.35], [0, 1], clamp);
  const zoom = interpolate(t, [T_TRICK, T_SHRINKS + 0.5, T_HUNDRED2, T_HUNDRED2 + 0.6, PAYOFF.start], [1, 1.03, 1.05, 1.0, 1.0], { ...clamp, easing: ease });
  const replay = interpolate(t, [T_WATCH, T_WATCH + 0.2, T_LITHIUM, T_LITHIUM + 0.3], [0, 1, 1, 0], clamp);
  const rewind = interpolate(t, [HOLD.start - 0.1, HOLD.start + 0.2, T_STOPS + 0.3, T_STOPS + 0.6], [0, 1, 1, 0], clamp);

  // ---------- flying ions: a stream from the left, density follows the current ----------
  const ions: React.ReactNode[] = [];
  const N = 46;
  for (let i = 0; i < N; i++) {
    const speed = 0.9 + rnd(i) * 0.5;
    const period = 1.1 / speed;
    const ph = ((t + rnd(i + 3) * period) % period) / period; // 0..1 along the path
    const gate = rnd(i + 50); // ions only show if gate < current
    if (gate > cur * (1 + 0.6 * red)) continue;
    const r = Math.floor(rnd(i + 9) * ROWS);
    const x0 = 40;
    const y0 = 60 + rnd(i + 21) * 350;
    // target: front of its row, or (red mode) the face of the carbon
    const x1 = LAYER_X0 - 10;
    const y1 = rowY(r);
    const x = x0 + (x1 - x0) * ph;
    const y = y0 + (y1 - y0) * Math.pow(ph, 1.5);
    ions.push(<circle key={`i${i}`} cx={x} cy={y} r={13} fill={CYAN} opacity={0.85 * Math.min(1, ph * 4) * (1 - Math.max(0, ph - 0.9) * 10)} />);
  }

  // slots
  const slots: React.ReactNode[] = [];
  ORDER.forEach((o, k) => {
    const x = slotX(o.c);
    const y = rowY(o.r);
    const isFilled = k < filled;
    const isNext = !isFilled && k < filled + 3;
    const lastGap = t > T_TRICK && k >= ORDER.length - 6 && !isFilled;
    const glow = lastGap ? 0.5 + 0.5 * Math.sin(t * 8 + k) : isNext && t > T_TRICK ? 0.6 : 0;
    slots.push(
      <g key={`s${k}`}>
        <rect x={x - 22} y={y - 18} width={44} height={36} rx={10} fill="none" stroke={glow > 0 ? AMBER : "rgba(255,255,255,0.18)"} strokeWidth={glow > 0 ? 5 + 4 * glow : 3} />
        {glow > 0 && <rect x={x - 26} y={y - 22} width={52} height={44} rx={12} fill={AMBER} opacity={0.18 * glow} />}
        {isFilled && <circle cx={x} cy={y} r={14 + (k >= ORDER.length - 6 ? 4 * Math.max(0, 1 - Math.abs(k - filled + 1) * 0.5) : 0) + (t > T_HUNDRED2 ? 3 * Math.max(0, Math.sin(t * 5 + k * 0.7)) : 0)} fill={done ? GREEN : CYAN} />}
        {isFilled && <circle cx={x - 4} cy={y - 4} r={5} fill="#e6fbff" />}
      </g>,
    );
  });

  // carbon layers
  const layers: React.ReactNode[] = [];
  for (let r = 0; r <= ROWS; r++) {
    const y = rowY(r) - 38;
    const hexes: React.ReactNode[] = [];
    for (let c = 0; c < 20; c++) hexes.push(<circle key={c} cx={LAYER_X0 + 10 + c * 26} cy={y} r={7} fill="#5c6b66" />);
    layers.push(
      <g key={`l${r}`}>
        <rect x={LAYER_X0} y={y - 9} width={530} height={18} rx={9} fill="#3a4743" />
        {hexes}
      </g>,
    );
  }

  // plated metal on the carbon face (red mode)
  const metal: React.ReactNode[] = [];
  for (let i = 0; i < 30; i++) {
    const y = 40 + i * 13;
    const len = plate * (50 + 130 * rnd(i + 70));
    const w = 10 + 10 * rnd(i + 5);
    metal.push(<path key={`p${i}`} d={`M ${LAYER_X0 - 2} ${y - w} L ${LAYER_X0 - 2 - len} ${y - 6 + 12 * rnd(i)} L ${LAYER_X0 - 2} ${y + w} Z`} fill={SILVER} stroke="#8d96a8" strokeWidth={2} opacity={0.95} />);
    if (i % 3 === 0) metal.push(<circle key={`q${i}`} cx={LAYER_X0 - 2 - len * 0.6} cy={y} r={9 * plate} fill={SILVER} />);
  }
  if (plate > 0.01) metal.push(<rect key="face" x={LAYER_X0 - 14} y={20} width={14} height={PANEL.h - 40} fill={SILVER} opacity={plate} />);

  const pctShown = Math.floor(pct);
  const phoneX = 110;
  const phoneY = 260;
  const barH = 380;

  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 40% 25%, #1c2e28 0%, #121d1a 55%, #0a110f 100%)", overflow: "hidden" }}>
      <Audio src={staticFile("charge-crawl/narration.wav")} />
      <Audio src={staticFile("charge-crawl/bed.wav")} volume={0.6} />

      {/* red tint for the "what if" */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 60%, rgba(255,40,60,0.22) 0%, rgba(255,40,60,0) 70%)", opacity: red }} />

      {/* ---------- phone ---------- */}
      <div style={{ position: "absolute", left: phoneX, top: phoneY, width: 330, height: 600, borderRadius: 54, background: "#0d1513", border: "8px solid #33433e", boxShadow: `0 0 ${40 + 60 * hit}px rgba(92,255,157,${0.15 + 0.5 * hit})` }}>
        <div style={{ position: "absolute", left: 125, top: 18, width: 64, height: 14, borderRadius: 7, background: "#33433e" }} />
        {/* big battery bar */}
        <div style={{ position: "absolute", left: 95, top: 180, width: 124, height: barH, borderRadius: 22, border: "6px solid #46605a", overflow: "hidden" }}>
          <div
            style={{
              position: "absolute",
              left: 0,
              bottom: 0,
              width: "100%",
              height: `${pct}%`,
              background: red > 0.5 ? `linear-gradient(0deg, ${GREEN}, ${RED})` : `linear-gradient(0deg, #2fd27a, ${GREEN})`,
            }}
          />
          {/* 80% line */}
          <div style={{ position: "absolute", left: 0, bottom: "80%", width: "100%", height: 4, background: "rgba(255,255,255,0.7)" }} />
        </div>
        <div style={{ position: "absolute", left: 230, top: 180 + barH * 0.2 - 22, fontFamily: FONT, fontWeight: 700, fontSize: 30, color: DIMINK }}>80</div>
        <div style={{ position: "absolute", left: 0, top: barH + 40 + 50, width: "100%", textAlign: "center" }} />
      </div>
      {/* percent readout under the phone */}
      <div style={{ position: "absolute", left: phoneX, top: phoneY + 60, width: 330, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 88 + 20 * hit, color: done ? GREEN : INK, textShadow: "0 4px 20px rgba(0,0,0,0.9)", lineHeight: 1 }}>
        {pctShown}%
      </div>

      {/* ---------- right column: charging speed + voltage ---------- */}
      <div style={{ position: "absolute", left: 500, top: 300, width: 440 }}>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 36, letterSpacing: 3, color: AMBER, textShadow: "0 3px 12px rgba(0,0,0,0.9)" }}>CHARGING SPEED</div>
        <div style={{ marginTop: 14, width: 420, height: 60, borderRadius: 30, background: "rgba(255,255,255,0.08)", border: "4px solid rgba(255,181,71,0.5)", overflow: "hidden" }}>
          <div style={{ width: `${cur * 100}%`, height: "100%", background: `linear-gradient(90deg, #b86f12, ${AMBER})` }} />
        </div>
        <div style={{ marginTop: 10, fontFamily: FONT, fontWeight: 700, fontSize: 38, letterSpacing: 2, color: cur > 0.6 ? AMBER : DIMINK, textShadow: "0 3px 12px rgba(0,0,0,0.9)" }}>
          {cur > 0.85 ? "FULL SPEED" : cur > 0.4 ? "SLOWING" : cur > 0.02 ? "TRICKLE" : "DONE"}
        </div>
      </div>
      <div style={{ position: "absolute", left: 500, top: 540, width: 440, opacity: voltIn }}>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 36, letterSpacing: 3, color: GREEN, textShadow: "0 3px 12px rgba(0,0,0,0.9)" }}>VOLTAGE</div>
        <div style={{ position: "relative", marginTop: 14, width: 420, height: 60, borderRadius: 30, background: "rgba(255,255,255,0.08)", border: `4px solid ${voltLock > 0.5 ? GREEN : "rgba(92,255,157,0.4)"}`, overflow: "hidden" }}>
          <div style={{ width: `${Math.min(100, voltage * 88)}%`, height: "100%", background: `linear-gradient(90deg, #1f8a52, ${GREEN})` }} />
        </div>
        <div style={{ marginTop: 10, fontFamily: FONT, fontWeight: 700, fontSize: 38, letterSpacing: 2, color: GREEN, opacity: voltLock, textShadow: "0 3px 12px rgba(0,0,0,0.9)" }}>HELD STEADY</div>
      </div>

      {/* hook question in the right column */}
      <div style={{ position: "absolute", left: 500, top: 560, width: 440, fontFamily: FONT, fontWeight: 700, opacity: interpolate(t, [T_CRAWLS - 0.1, T_CRAWLS + 0.2, METER.start, METER.start + 0.3], [0, 1, 1, 0], clamp) }}>
        <div style={{ fontSize: 64, color: INK, lineHeight: 1.05, textShadow: "0 4px 20px rgba(0,0,0,0.9)" }}>THEN IT</div>
        <div style={{ fontSize: 80, color: AMBER, lineHeight: 1.05, textShadow: "0 4px 20px rgba(0,0,0,0.9)" }}>CRAWLS?</div>
      </div>
      <div style={{ position: "absolute", left: 500, top: 560, width: 440, fontFamily: FONT, fontWeight: 700, opacity: interpolate(t, [0, 0.1, T_CRAWLS - 0.3, T_CRAWLS - 0.05], [1, 1, 1, 0], clamp) }}>
        <div style={{ fontSize: 64, color: GREEN, lineHeight: 1.05, textShadow: "0 4px 20px rgba(0,0,0,0.9)" }}>RACING</div>
        <div style={{ fontSize: 64, color: INK, lineHeight: 1.05, textShadow: "0 4px 20px rgba(0,0,0,0.9)" }}>TO 80%...</div>
      </div>
      <div style={{ position: "absolute", left: 500, top: 560, width: 440, fontFamily: FONT, fontWeight: 700, opacity: interpolate(t, [T_HUNDRED1 - 0.2, T_HUNDRED1 + 0.1, T_SHOVING - 0.3, T_SHOVING], [0, 1, 1, 0], clamp) }}>
        <div style={{ fontSize: 50, color: DIMINK, lineHeight: 1.1, textShadow: "0 4px 20px rgba(0,0,0,0.9)" }}>GOAL</div>
        <div style={{ fontSize: 80, color: GREEN, lineHeight: 1.05, textShadow: "0 4px 20px rgba(0,0,0,0.9)" }}>100%</div>
      </div>
      <div style={{ position: "absolute", left: 500, top: 560, width: 440, fontFamily: FONT, fontWeight: 700, opacity: red * (1 - voltIn) }}>
        <div style={{ fontSize: 46, color: RED, lineHeight: 1.1, textShadow: "0 4px 20px rgba(0,0,0,0.9)" }}>WHAT IF IT</div>
        <div style={{ fontSize: 46, color: RED, lineHeight: 1.1, textShadow: "0 4px 20px rgba(0,0,0,0.9)" }}>NEVER SLOWED?</div>
      </div>

      {/* replay / rewind tags */}
      <Label x={275} y={240} color={CYAN} o={replay} size={34}>
        ↺ REPLAY
      </Label>
      <Label x={275} y={240} color={CYAN} o={rewind} size={34}>
        ↺ REWIND TO 80%
      </Label>

      {/* ---------- inside the battery ---------- */}
      <div style={{ position: "absolute", left: PANEL.x, top: PANEL.y, width: PANEL.w, height: PANEL.h, transform: `scale(${zoom})`, transformOrigin: "50% 75%", boxShadow: `0 0 ${80 * hit}px rgba(92,255,157,${0.9 * hit})`, borderRadius: 34, background: "linear-gradient(180deg, #0f1a17 0%, #0b1412 100%)", border: `4px solid ${red > 0.5 ? RED : "rgba(92,255,157,0.45)"}`, overflow: "hidden" }}>
        <svg width={PANEL.w} height={PANEL.h} style={{ position: "absolute", left: 0, top: 0 }}>
          {/* electrolyte side */}
          <rect x={0} y={0} width={LAYER_X0 - 20} height={PANEL.h} fill="rgba(79,216,255,0.05)" />
          {layers}
          {slots}
          {ions}
          {metal}
        </svg>
      </div>
      <Label x={PANEL.x + 175} y={PANEL.y - 36} color={CYAN} o={1} size={30}>
        INSIDE THE BATTERY
      </Label>
      <Label x={PANEL.x + 650} y={PANEL.y - 36} color={DIMINK} o={1} size={28}>
        SIMPLIFIED
      </Label>
      <Label x={PANEL.x + 175} y={PANEL.y + PANEL.h - 40} color={CYAN} o={interpolate(t, [T_LITHIUM - 0.1, T_LITHIUM + 0.3], [0, 1], clamp) * (1 - red) * interpolate(t, [T_SHRINKS - 0.4, T_SHRINKS - 0.1, T_SLIP - 0.2, T_SLIP + 0.1], [1, 0, 0, 1], clamp)} size={34}>
        LITHIUM IONS
      </Label>
      <Label x={PANEL.x + 640} y={PANEL.y + PANEL.h - 32} color={DIMINK} o={interpolate(t, [T_CARBON - 0.1, T_CARBON + 0.3], [0, 1], clamp) * (1 - red) * interpolate(t, [T_FILLW - 0.3, T_FILLW], [1, 0], clamp)} size={30}>
        LAYERS OF CARBON
      </Label>
      <Label x={PANEL.x + 190} y={PANEL.y + PANEL.h - 40} color={RED} o={interpolate(t, [T_METAL - 0.2, T_METAL + 0.2], [0, 1], clamp) * plate} size={38}>
        ✕ PILED UP AS METAL
      </Label>
      <Label x={PANEL.x + 640} y={PANEL.y + PANEL.h - 32} color={AMBER} o={interpolate(t, [T_FILLW, T_FILLW + 0.3, T_SLIP - 0.3, T_SLIP], [0, 1, 1, 0], clamp)} size={32}>
        FEWER GAPS LEFT
      </Label>
      <Label x={PANEL.x + 640} y={PANEL.y + PANEL.h - 32} color={AMBER} o={interpolate(t, [T_GAP - 0.2, T_GAP + 0.1, T_HUNDRED2 - 0.1, T_HUNDRED2 + 0.1], [0, 1, 1, 0], clamp)} size={32}>
        LAST GAPS, GENTLY
      </Label>
      <Label x={PANEL.x + 640} y={PANEL.y + PANEL.h - 32} color={GREEN} o={done * (1 - endA)} size={34}>
        ✓ FULL
      </Label>
      <Label x={PANEL.x + 175} y={PANEL.y + PANEL.h - 40} color={AMBER} o={interpolate(t, [T_SHRINKS - 0.1, T_SHRINKS + 0.3, T_SLIP - 0.2, T_SLIP + 0.1], [0, 1, 1, 0], clamp)} size={32}>
        FEWER IONS FLOW
      </Label>

      {/* payoff */}
      <div style={{ position: "absolute", top: 600, left: 60, width: 960, padding: "26px 0", borderRadius: 30, background: `rgba(8,16,13,${0.82 * endA})`, textAlign: "center", fontFamily: FONT }}>
        <div style={{ fontWeight: 700, fontSize: 64, letterSpacing: 2, color: INK, opacity: endA, transform: `translateY(${20 * (1 - endA)}px)`, textShadow: "0 4px 24px rgba(0,0,0,0.95)" }}>IT ISN'T SLOWING DOWN.</div>
        <div style={{ fontWeight: 700, fontSize: 86, lineHeight: 1.05, color: GREEN, opacity: endB, transform: `scale(${0.8 + 0.2 * endB})`, textShadow: "0 6px 30px rgba(0,0,0,0.95)" }}>IT'S BEING CAREFUL.</div>
      </div>

      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.45) 100%)", pointerEvents: "none" }} />
      <SeriesTag name="How It Works" n={17} accent={GREEN} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={GREEN} />
      <SeriesOutro name="How It Works" next={18} accent={GREEN} />
    </AbsoluteFill>
  );
};
