import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { Starfield } from "../../primitives/Starfield";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/leap-day/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

// palette: deep navy space, teal accent (the gap / calendar), gold sun, four season colours
const TEAL = "#46e0c8";
const GOLD = "#ffcf5a";
const RED = "#ff5d6c";
const INK = "#f2f7ff";
const DIM = "rgba(242,247,255,0.7)";
const SEASONS = [
  { name: "WINTER", color: "#8fc8ff" },
  { name: "SPRING", color: "#7fe07a" },
  { name: "SUMMER", color: "#ffb23e" },
  { name: "AUTUMN", color: "#e8743a" },
];
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const HOOK = line("hook");
const METER = line("meter");
const GROW = line("grow");
const DRIFT = line("drift");
const FIX = line("fix");
const LEAP = line("leap");
const PAYOFF = line("payoff");
const T_NEW = wordStart("hook", "new");
const T_FINISHED = wordStart("hook", "finished");
const T_SIX = wordStart("meter", "six");
const T_WATCH = wordStart("meter", "watch");
const T_JUNE1 = wordStart("meter", "june");
const T_SUMMER1 = wordStart("meter", "summer");
const T_IGNORE = wordStart("grow", "ignore");
const T_GROWS = wordStart("grow", "grows");
const T_CENT = wordStart("drift", "centuries");
const T_SLIDES = wordStart("drift", "slides");
const T_SPRING = wordStart("drift", "spring");
const T_WINTER = wordStart("drift", "winter");
const T_WHY = wordStart("fix", "why");
const T_EVERY = wordStart("fix", "every");
const T_ADDS = wordStart("fix", "adds");
const T_FEB = wordStart("leap", "february");
const T_WAITS = wordStart("leap", "waits");
const T_CATCH = wordStart("leap", "catches");
const T_STAYS = wordStart("leap", "stays");
const T_WAITING = wordStart("payoff", "waiting");

// ---------- orbit geometry ----------
const CX = 540;
const CY = 700;
const RX = 440;
const RY = 245;
const TH0 = Math.PI / 2; // finish line: front of the orbit (bottom of the oval)
const pos = (a: number) => ({ x: CX + RX * Math.cos(a), y: CY + RY * Math.sin(a) });
const GAP1 = 0.32; // one year's shortfall, drawn hugely enlarged

// ---------- story state ----------
// Each phase sets: earth angle, the gap behind the finish line (radians), year count, where June sits on the season band
type S = { earth: number; gap: number; year: number; june: number; blur: number; leap: number };

const state = (t: number): S => {
  // phase A: hook, Earth races round and stops short of the finish line at "New Year"
  if (t < T_IGNORE) {
    const f = interpolate(t, [0, T_NEW + 0.25], [0.45, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
    return { earth: TH0 + 2 * Math.PI * f - GAP1 * interpolate(t, [0, T_NEW + 0.25], [0, 1], clamp), gap: GAP1, year: 1, june: 0, blur: 0, leap: 0 };
  }
  // phase B: laps continue, the gap grows every year
  if (t < T_CENT) {
    const y = interpolate(t, [T_IGNORE, T_CENT - 0.1], [1, 6], { ...clamp, easing: Easing.in(Easing.quad) });
    const gap = GAP1 + (y - 1) * 0.2;
    const yi = Math.floor(y);
    const g = GAP1 + (yi - 1) * 0.2;
    return { earth: TH0 + 2 * Math.PI * y - gap, gap: g, year: yi, june: (g - GAP1) / (2 * Math.PI), blur: 0, leap: 0 };
  }
  // phase C: centuries pass, the gap swings round half the orbit, June slides into winter
  if (t < FIX.start) {
    const k = interpolate(t, [T_CENT, T_WINTER + 0.3], [0, 1], { ...clamp, easing: ease });
    const gap0 = GAP1 + 5 * 0.2;
    const gap = gap0 + (Math.PI - gap0) * k;
    return { earth: TH0 - gap, gap, year: Math.round(6 + 744 * k), june: (gap - GAP1) / (2 * Math.PI) + (0.5 - (Math.PI - GAP1) / (2 * Math.PI)) * k, blur: interpolate(t, [T_CENT, T_CENT + 0.3, T_WINTER, T_WINTER + 0.4], [0, 1, 1, 0], clamp), leap: 0 };
  }
  // phase D: rewind; four leftover quarter-days add up to one day
  if (t < T_FEB) {
    const r = interpolate(t, [T_WHY, T_WHY + 0.9], [0, 1], { ...clamp, easing: ease });
    const gap = Math.PI + (GAP1 - Math.PI) * r;
    return { earth: TH0 - gap, gap, year: Math.round(750 - 749 * r), june: 0.5 - 0.5 * r, blur: 0, leap: 0 };
  }
  // phase E: February 29th, Earth catches up; with leap days June stays in summer
  const c = interpolate(t, [T_CATCH - 0.3, T_CATCH + 0.5], [0, 1], { ...clamp, easing: ease });
  const run = interpolate(t, [T_STAYS - 0.5, PAYOFF.start + 0.5], [0, 1], clamp);
  const laps = interpolate(t, [T_CATCH + 0.5, timeline.duration], [0, 4.5], clamp);
  return {
    earth: TH0 - GAP1 * (1 - c) + 2 * Math.PI * laps,
    gap: GAP1 * (1 - c),
    year: Math.round(1 + 749 * run),
    june: 0.01 * Math.sin(t * 6) * run,
    blur: 0,
    leap: 1,
  };
};

const arcPath = (a0: number, a1: number) => {
  const steps = 40;
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    const p = pos(a);
    d += `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)} `;
  }
  return d;
};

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

const MONTHS = ["DEC 31", "JAN 1"];

export const LeapDay: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const s = state(t);
  const e = pos(s.earth);
  const fin = pos(TH0);

  // calendar page
  const flip = interpolate(t, [T_NEW - 0.15, T_NEW + 0.1], [0, 1], clamp);
  let calText = flip < 0.5 ? MONTHS[0] : MONTHS[1];
  let calColor = INK;
  if (t >= T_IGNORE && t < T_CENT) {
    const y = interpolate(t, [T_IGNORE, T_CENT - 0.1], [1, 6], { ...clamp, easing: Easing.in(Easing.quad) });
    calText = y % 1 < 0.75 && y % 1 > 0.05 ? "DEC 31" : "JAN 1";
  }
  if (t >= T_CENT && t < T_EVERY) calText = "JAN 1";
  const febOn = interpolate(t, [T_FEB - 0.1, T_FEB + 0.2], [0, 1], clamp);
  if (t >= T_EVERY && t < T_FEB) calText = "FEB 28";
  if (t >= T_FEB) {
    calText = "FEB 29";
    calColor = TEAL;
  }
  const growY = interpolate(t, [T_IGNORE, T_CENT - 0.1], [1, 6], { ...clamp, easing: Easing.in(Easing.quad) });
  const yearFlash = t > T_IGNORE && t < T_CENT ? Math.max(0, 1 - ((growY % 1) / 0.25)) : 0;
  const calPulse = yearFlash * 0.8 + interpolate(t, [T_NEW, T_NEW + 0.1, T_NEW + 0.6], [0, 1, 0], clamp) + interpolate(t, [T_FEB, T_FEB + 0.1, T_FEB + 0.9], [0, 1.3, 0], clamp);
  const febBig = interpolate(t, [T_FEB - 0.1, T_FEB + 0.3, T_CATCH, T_CATCH + 0.5], [1, 1.35, 1.35, 1], { ...clamp, easing: ease });

  // the gap arc (from Earth's new-year position forward to the finish line)
  const gapOn = interpolate(t, [T_FINISHED - 0.3, T_FINISHED], [0, 1], clamp) * (s.gap > 0.02 ? 1 : 0);
  const gapColor = s.gap > 1.2 ? RED : TEAL;
  const gapArc = arcPath(TH0 - s.gap, TH0);
  const newYearPos = pos(TH0 - s.gap);

  // season band
  const bandOn = interpolate(t, [T_WATCH - 0.2, T_JUNE1], [0, 1], clamp);
  const BAND = { x: 70, y: 1135, w: 860, h: 96 };
  const seg = BAND.w / 4;
  // June sits at the middle of SUMMER (index 2) at june=0; june=0.5 means half a year back, middle of WINTER (index 0)
  const juneX = BAND.x + seg * 2.5 - s.june * 4 * seg;
  const juneIdx = Math.max(0, Math.min(3, Math.floor((juneX - BAND.x) / seg)));
  const juneSeason = SEASONS[juneIdx];
  const winterness = interpolate(s.june, [0.3, 0.48], [0, 1], clamp);

  // the "four quarter days make one day" chips
  const chipsOn = interpolate(t, [T_EVERY - 0.2, T_EVERY + 0.2, T_FEB + 0.2, T_FEB + 0.5], [0, 1, 1, 0], clamp);
  const merge = interpolate(t, [T_ADDS - 0.2, T_ADDS + 0.5], [0, 1], { ...clamp, easing: ease });

  const endA = interpolate(t, [PAYOFF.start - 0.1, PAYOFF.start + 0.4], [0, 1], clamp);
  const endB = interpolate(t, [T_WAITING - 0.15, T_WAITING + 0.35], [0, 1], clamp);
  const crossFlash = interpolate(t, [T_CATCH + 0.4, T_CATCH + 0.55, T_CATCH + 1.2], [0, 1, 0], clamp);
  const hookQ = interpolate(t, [T_FINISHED - 0.2, T_FINISHED + 0.1, METER.start + 0.2, METER.start + 0.5], [0, 1, 1, 0], clamp);

  // motion trail when years fly by
  const trail: React.ReactNode[] = [];
  if (s.blur > 0.01) {
    for (let i = 0; i < 18; i++) {
      const a = t * 9 + (i / 18) * 2 * Math.PI;
      const p = pos(a);
      trail.push(<circle key={i} cx={p.x} cy={p.y} r={14} fill="#4aa3ff" opacity={0.35 * s.blur * (0.4 + 0.6 * ((i % 6) / 6))} />);
    }
  }

  const snow: React.ReactNode[] = [];
  if (winterness > 0.01) {
    for (let i = 0; i < 26; i++) {
      const x = 60 + ((i * 137) % 900);
      const y = 900 + ((t * (40 + (i % 5) * 12) + i * 53) % 340);
      snow.push(<circle key={i} cx={x} cy={y} r={4 + (i % 3) * 2} fill="#e8f4ff" opacity={0.75 * winterness} />);
    }
  }

  const sunPulse = 1 + 0.03 * Math.sin(t * 3);

  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 38%, #142347 0%, #0a1330 50%, #050914 100%)", overflow: "hidden" }}>
      <Audio src={staticFile("leap-day/narration.wav")} />
      <Audio src={staticFile("leap-day/bed.wav")} volume={0.6} />
      <Starfield seed="leap" count={200} drift={4} />
      {/* winter chill over the whole scene when June lands in winter */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 70%, rgba(143,200,255,0.25) 0%, rgba(143,200,255,0) 70%)", opacity: winterness }} />

      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          <radialGradient id="sun" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff6c8" />
            <stop offset="55%" stopColor={GOLD} />
            <stop offset="100%" stopColor="#ff9a2e" />
          </radialGradient>
          <radialGradient id="sunglow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(255,207,90,0.55)" />
            <stop offset="100%" stopColor="rgba(255,207,90,0)" />
          </radialGradient>
          <radialGradient id="earth" cx="35%" cy="35%" r="70%">
            <stop offset="0%" stopColor="#8fd3ff" />
            <stop offset="60%" stopColor="#2b7fe0" />
            <stop offset="100%" stopColor="#123a7a" />
          </radialGradient>
        </defs>
        {/* orbit */}
        <ellipse cx={CX} cy={CY} rx={RX} ry={RY} fill="none" stroke="rgba(242,247,255,0.28)" strokeWidth={4} strokeDasharray="10 12" />
        {/* sun */}
        <circle cx={CX} cy={CY} r={170 * sunPulse} fill="url(#sunglow)" />
        <circle cx={CX} cy={CY} r={92} fill="url(#sun)" />
        {trail}
        {/* finish line */}
        <line x1={fin.x} y1={fin.y - 46} x2={fin.x} y2={fin.y + 46} stroke={crossFlash > 0.05 ? INK : TEAL} strokeWidth={8} strokeLinecap="round" />
        <circle cx={fin.x} cy={fin.y} r={20 + 60 * crossFlash} fill="none" stroke={TEAL} strokeWidth={6} opacity={crossFlash} />
        {/* gap arc */}
        <path d={gapArc} fill="none" stroke={gapColor} strokeWidth={18} strokeLinecap="round" opacity={0.85 * gapOn} />
        {/* new-year marker where the calendar says the year ended */}
        {gapOn > 0.05 && <circle cx={newYearPos.x} cy={newYearPos.y} r={12} fill={gapColor} opacity={gapOn} />}
        {/* earth */}
        <circle cx={e.x} cy={e.y} r={52} fill="rgba(74,163,255,0.25)" />
        <circle cx={e.x} cy={e.y} r={40} fill="url(#earth)" />
        <path d={`M ${e.x - 14} ${e.y - 10} q 10 -10 20 0 q -6 12 -18 8 Z`} fill="#5fd17a" opacity={0.9} />
        {snow}
      </svg>

      {/* labels on the orbit */}
      <Label x={fin.x} y={fin.y - 80} color={TEAL} o={interpolate(t, [0.1, 0.4], [0, 1], clamp)} size={34}>
        ONE FULL LAP
      </Label>
      <Label x={CX} y={CY + 4} color="#5a3a00" o={1} size={34}>
        SUN
      </Label>
      <Label x={Math.min(900, e.x + 140)} y={e.y - 40} color={gapColor} o={hookQ} size={40}>
        NOT YET!
      </Label>
      <Label x={280} y={CY + RY + 10} color={TEAL} o={interpolate(t, [T_SIX - 0.2, T_SIX + 0.2, T_IGNORE, T_IGNORE + 0.3], [0, 1, 1, 0], clamp)} size={44}>
        +6 HOURS
      </Label>
      <Label x={250} y={CY + RY + 10} color={gapColor} o={interpolate(t, [T_GROWS - 0.3, T_GROWS, T_CENT + 0.3, T_CENT + 0.6], [0, 1, 1, 0], clamp)} size={40}>
        GAP GROWS
      </Label>
      <Label x={360} y={CY - RY - 52} color={RED} o={interpolate(t, [T_SLIDES, T_SLIDES + 0.4, FIX.start, FIX.start + 0.3], [0, 1, 1, 0], clamp)} size={38}>
        NEW YEAR, WAY TOO EARLY
      </Label>
      <Label x={360} y={CY - RY - 52} color={TEAL} o={interpolate(t, [T_WHY, T_WHY + 0.3, T_EVERY - 0.2, T_EVERY], [0, 1, 1, 0], clamp)} size={38}>
        ↺ REWIND
      </Label>
      <Label x={360} y={CY - RY - 52} color={TEAL} o={interpolate(t, [T_CATCH + 0.3, T_CATCH + 0.6, PAYOFF.start - 0.2, PAYOFF.start], [0, 1, 1, 0], clamp)} size={38}>
        ✓ CAUGHT UP
      </Label>
      <Label x={950} y={1300} color={DIM} o={interpolate(t, [0.2, 0.6, PAYOFF.start, PAYOFF.start + 0.3], [0, 1, 1, 0], clamp)} size={26}>
        SIMPLIFIED
      </Label>

      {/* year counter (top left) */}
      <div style={{ position: "absolute", left: 70, top: 250, fontFamily: FONT, fontWeight: 700, opacity: interpolate(t, [T_IGNORE - 0.2, T_IGNORE + 0.2], [0, 1], clamp) * (1 - endA) }}>
        <div style={{ fontSize: 34, letterSpacing: 4, color: DIM, textShadow: "0 3px 12px rgba(0,0,0,0.9)" }}>{s.leap ? "WITH LEAP DAYS" : "NO LEAP DAYS"}</div>
        <div style={{ fontSize: 76, color: INK, lineHeight: 1.05, textShadow: "0 4px 18px rgba(0,0,0,0.9)" }}>YEAR {s.year}</div>
      </div>

      {/* calendar page (top right) */}
      <div
        style={{
          position: "absolute",
          left: 690,
          top: 240,
          width: 300,
          height: 190,
          borderRadius: 26,
          background: "#f6f2ea",
          boxShadow: `0 0 ${20 + 60 * calPulse}px rgba(70,224,200,${0.25 + 0.5 * Math.min(1, calPulse)}), 0 10px 30px rgba(0,0,0,0.6)`,
          transform: `scale(${(t >= T_FEB ? febBig : 1) * (1 + 0.08 * Math.min(1, calPulse))})`,
          transformOrigin: "70% 30%",
          overflow: "hidden",
          opacity: 1 - endA,
        }}
      >
        <div style={{ height: 50, background: t >= T_FEB ? TEAL : "#e05a5a", fontFamily: FONT, fontWeight: 700, fontSize: 30, letterSpacing: 4, color: "#0b1020", textAlign: "center", lineHeight: "50px" }}>
          {t >= T_FEB ? "LEAP DAY" : "CALENDAR"}
        </div>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 76, color: t >= T_FEB ? "#0c6f62" : "#141a2e", textAlign: "center", lineHeight: "136px", transform: `rotateX(${flip > 0 && flip < 1 ? 90 * Math.sin(Math.PI * flip) : 0}deg)` }}>
          {calText}
        </div>
      </div>
      <div style={{ position: "absolute", left: 690, top: 445, width: 300, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 38, color: TEAL, opacity: interpolate(t, [T_NEW, T_NEW + 0.2, T_IGNORE - 0.3, T_IGNORE], [0, 1, 1, 0], clamp), textShadow: "0 3px 12px rgba(0,0,0,0.9)" }}>
        NEW YEAR!
      </div>

      {/* quarter-day chips merge into one day */}
      <div style={{ position: "absolute", left: 70, top: 410, width: 560, height: 120, opacity: chipsOn }}>
        {[0, 1, 2, 3].map((i) => {
          const x0 = i * 130;
          const x1 = 150 + i * 4;
          const x = x0 + (x1 - x0) * merge;
          return (
            <div key={i} style={{ position: "absolute", left: x, top: 0, width: 120 - 0 * merge, height: 70, borderRadius: 16, background: TEAL, opacity: i > 0 ? 1 - merge : 1, fontFamily: FONT, fontWeight: 700, fontSize: 34, color: "#06201c", textAlign: "center", lineHeight: "70px", zIndex: i === 0 ? 2 : 1 }}>
              {i === 0 && merge > 0.6 ? "1 DAY" : "+6H"}
            </div>
          );
        })}
        <div style={{ position: "absolute", left: 40, top: 80, width: 360, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 40, color: INK, opacity: merge, textShadow: "0 3px 12px rgba(0,0,0,0.9)" }}>
          EVERY 4TH YEAR
        </div>
      </div>

      {/* season band */}
      <div style={{ position: "absolute", left: 0, top: 0, opacity: bandOn * (1 - endA * 0.6) }}>
        <div style={{ position: "absolute", left: BAND.x, top: BAND.y, width: BAND.w, height: BAND.h, borderRadius: 24, overflow: "hidden", display: "flex", border: "4px solid rgba(255,255,255,0.35)" }}>
          {SEASONS.map((se) => (
            <div key={se.name} style={{ width: seg, height: "100%", background: se.color, opacity: 0.85, fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 2, color: "#13151f", textAlign: "center", lineHeight: `${BAND.h}px` }}>
              {se.name}
            </div>
          ))}
        </div>
        {/* June pin */}
        <div style={{ position: "absolute", left: juneX - 80, top: BAND.y - 100, width: 160, textAlign: "center" }}>
          <div style={{ display: "inline-block", padding: "6px 18px", borderRadius: 18, background: winterness > 0.5 ? "#e8f4ff" : INK, fontFamily: FONT, fontWeight: 700, fontSize: 40, color: "#0b1020", boxShadow: `0 0 24px ${juneSeason.color}` }}>JUNE</div>
          <div style={{ margin: "0 auto", width: 0, height: 0, borderLeft: "16px solid transparent", borderRight: "16px solid transparent", borderTop: `22px solid ${INK}` }} />
        </div>
        <div style={{ position: "absolute", left: BAND.x, top: BAND.y + BAND.h + 14, width: BAND.w, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: DIM, textShadow: "0 3px 12px rgba(0,0,0,0.9)", opacity: 1 - endA }}>
          WHERE JUNE FALLS · GOAL: STAY IN SUMMER
        </div>
      </div>

      {/* hook question */}
      <div style={{ position: "absolute", left: 70, top: 260, width: 560, fontFamily: FONT, fontWeight: 700, opacity: hookQ }}>
        <div style={{ fontSize: 54, color: INK, lineHeight: 1.05, textShadow: "0 4px 20px rgba(0,0,0,0.9)" }}>BUT EARTH</div>
        <div style={{ fontSize: 54, color: TEAL, lineHeight: 1.05, textShadow: "0 4px 20px rgba(0,0,0,0.9)" }}>ISN'T DONE?</div>
      </div>

      {/* payoff */}
      <div style={{ position: "absolute", top: 250, left: 60, width: 960, padding: "24px 0", borderRadius: 30, background: `rgba(6,12,30,${0.82 * endA})`, textAlign: "center", fontFamily: FONT }}>
        <div style={{ fontWeight: 700, fontSize: 64, letterSpacing: 2, color: INK, opacity: endA, transform: `translateY(${20 * (1 - endA)}px)`, textShadow: "0 4px 24px rgba(0,0,0,0.95)" }}>LEAP DAY ISN'T EXTRA.</div>
        <div style={{ fontWeight: 700, fontSize: 78, lineHeight: 1.05, color: TEAL, opacity: endB, transform: `scale(${0.8 + 0.2 * endB})`, textShadow: "0 6px 30px rgba(0,0,0,0.95)" }}>IT'S WAITING FOR EARTH.</div>
      </div>

      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.45) 100%)", pointerEvents: "none" }} />
      <SeriesTag name="Why It Happens" n={16} accent={TEAL} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={TEAL} />
      <SeriesOutro name="Why It Happens" next={17} accent={TEAL} />
    </AbsoluteFill>
  );
};
