import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/leap-day-long/timeline.json";

/**
 * Weekly long video (1920x1080): "Why 10 Days Vanished in 1582, and Why Earth's Days Keep Growing".
 * Eight worlds side by side on one strip; the camera pans between them at each chapter:
 * 0 the torn October 1582 page + three fixes + the 372-day promise, 1 the orbit and the seasons drift,
 * 2 Caesar's quarters and the 11-minute overshoot, 3 Gregory's deleted days and the century rule,
 * 4 the leap second, 5 the Moon's tidal brake, 6 the rudist shell diary, 7 same orbit, more spins.
 * A FIXES 0/3 meter with the calendar's yearly error runs top right. All timing comes from the timeline.
 */

const timeline = timelineJson as { duration: number; lines: Line[] };
const L = (id: string) => timeline.lines.find((l) => l.id === id)!;
const S = (id: string) => L(id).start;
const E = (id: string) => L(id).end;
const W = (id: string, startsWith: string, nth = 0) => {
  const ws = L(id).words.filter((x) => x.text.toLowerCase().replace(/[^a-z0-9']/g, "").startsWith(startsWith));
  if (!ws[nth]) throw new Error(`word ${startsWith} not in ${id}`);
  return ws[nth].start;
};

// ---------- Palette: plum-brown night, coral + gold ----------
const BG = "#160d12";
const CREAM = "#fbf1e4";
const CORAL = "#ff6b5b";
const GOLD = "#ffc857";
const SKY = "#7cc6ff";
const LEAF = "#7ee081";
const ICE = "#bfe3ff";
const PLUM = "#2a1622";
const INK = "#0d070b";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, d = 0.5) => interpolate(t, [a, a + d], [0, 1], { ...clamp, easing: ease });
const win = (t: number, a: number, b: number, f = 0.35) =>
  b - a < 2 * f ? 0 : interpolate(t, [a, a + f, b - f, b], [0, 1, 1, 0], clamp);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// ---------- Beats ----------
const T_VANISH = W("hook", "vanished");
const T_PURPOSE = W("hook", "on");
const T_WHY = W("hook", "why");
const T_THREE = W("meter", "three");
const T_SMALLER = W("meter", "smaller");
const T_CLOCK = W("meter", "clock");
const T_P_YEAR = W("promise", "year");
const T_P_372 = W("promise", "three");
const T_P_SAME = W("promise", "same");
const T_P_MORE = W("promise", "more");

const T_LAP = S("lap");
const T_EQX = W("lap", "equinox");
const T_QUARTER = S("quarter");
const T_PLUS = W("quarter", "plus");
const T_FRACTION = W("fraction", "fraction");
const T_WHOLE = W("fraction", "whole");
const T_EARLY = W("drift", "early");
const T_LATER = W("drift", "every");
const T_LEAVE = S("centuries");
const T_SEVEN = W("centuries", "after");
const T_JUNE = W("centuries", "june");

const T_CAESAR = S("caesar");
const T_COLLECT = W("caesar", "collect");
const T_EVERY4 = W("caesar", "every");
const T_FOURQ = S("born");
const T_BORN = W("born", "leap");
const T_WAITS = W("waits", "waits");
const T_CATCHUP = W("waits", "catch");
const T_ISNT = W("overshoot", "isn't");
const T_ELEVEN = W("overshoot", "eleven");
const T_TOOMUCH = W("overshoot", "so");
const T_TWELVE = W("creep", "twelve");
const T_FIFTEEN = W("creep", "by");
const T_TENDAYS = W("creep", "ten");

const T_DELETED = W("gregory", "deleted");
const T_DAYAFTER = W("gregory", "day");
const T_FIFTEENTH = W("gregory", "fifteenth");
const T_FIX2 = W("rule", "two");
const T_CENTURY = W("rule", "century");
const T_UNLESS = W("rule", "unless");
const T_1900 = W("which", "nineteen");
const T_2000 = W("which", "two");
const T_DROPS = W("count", "three");
const T_UNDER = W("count", "under");
const T_BRITAIN = S("britain");
const T_ELEVEN_D = W("britain", "eleven");
const T_3000 = W("catch", "three");
const T_CATCH = W("catch", "catch");
const T_NOTSTEADY = W("catch", "isn't");

const T_ATOMIC = S("atomic");
const T_SPIN = W("atomic", "earth's");
const T_SLOWS = W("atomic", "slows");
const T_PHONE = S("phone");
const T_SUNRISE = W("phone", "sunrise");
const T_TOGETHER = W("phone", "together");
const T_EXTRA = W("second", "extra");
const T_2359 = W("second", "twentythree");
const T_SIXTY = W("second", "sixty");
const T_SINCE = S("since");
const T_27 = W("since", "twentyseven");
const T_LAST = W("since", "last");
const T_VOTED = W("vote", "voted");
const T_2035 = W("vote", "thirtyfive");
const T_GAP = W("vote", "gap");

const T_LOOK = W("q5", "look");
const T_TIDES = S("tides");
const T_SPINS = W("tides", "spins");
const T_BRAKE = W("tides", "brake");
const T_TRICK = S("bulge");
const T_AHEAD = W("bulge", "ahead");
const T_BACK = W("bulge", "moon");
const T_SLOWDOWN = W("bulge", "slows");
const T_FORWARD = W("bulge", "the", 1);
const T_WIDER = W("bulge", "wider");
const T_ECLIPSES = W("rate", "eclipses");
const T_RATE = W("rate", "almost");
const T_DRIFTS = W("moon", "drifts");
const T_NAILS = W("moon", "fingernails");

const T_RUDIST = W("clam", "rudist");
const T_LAYERS = W("clam", "daily");
const T_LASER = W("clam", "laser");
const T_COUNTED = W("clam", "counted");
const T_REEFS = S("reef");
const T_DINOS = W("reef", "dinosaurs");
const T_DIARY = W("reef", "this");
const T_SAMELONG = S("shorter");
const T_HALF = W("shorter", "half");
const T_FIT = W("shorter", "so");

const T_C_SAME = W("climax", "same");
const T_C_MORE = W("climax", "more");
const T_STRETCH = W("climax", "stretching");
const T_C_LEAP = W("climax", "and");
const T_KEEPUP = W("climax", "keep");
const T_PAY = S("payoff");
const T_HANDED = W("payoff", "we");
const T_OUTRO = S("outro");

const FIX_AT = [T_BORN, T_FIX2, T_SIXTY];
const CH = ["q1", "q2", "q3", "q4", "q5", "q6", "climax"].map(S);
const WORLD_STARTS = [0, ...CH];

// ---------- Shared drawing ----------
const Txt: React.FC<{
  x: number;
  y: number;
  o?: number;
  size?: number;
  color?: string;
  anchor?: "start" | "middle" | "end";
  weight?: number;
  spacing?: number;
  children: React.ReactNode;
}> = ({ x, y, o = 1, size = 36, color = CREAM, anchor = "middle", weight = 700, spacing = 3, children }) =>
  o <= 0.001 ? null : (
    <text
      x={x}
      y={y}
      opacity={Math.min(1, o)}
      fontFamily={FONT}
      fontWeight={weight}
      fontSize={size}
      letterSpacing={spacing}
      fill={color}
      textAnchor={anchor}
      dominantBaseline="middle"
      style={{ paintOrder: "stroke", stroke: "rgba(13,7,11,0.9)", strokeWidth: size / 6 }}
    >
      {children}
    </text>
  );

const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", left: 0, top: 0 }}>
    {children}
  </svg>
);

const SunDisc: React.FC<{ x: number; y: number; r?: number; glow?: number }> = ({ x, y, r = 50, glow = 1 }) => (
  <g>
    <circle cx={x} cy={y} r={r * 3} fill={GOLD} opacity={0.07 * glow} />
    <circle cx={x} cy={y} r={r * 1.8} fill={GOLD} opacity={0.15 * glow} />
    <circle cx={x} cy={y} r={r} fill="#ffe7a3" />
  </g>
);

/** Earth seen from above: ocean disc with a few rotating land blobs. `rot` in degrees. */
const Globe: React.FC<{ x: number; y: number; r: number; rot: number; id: string; night?: number }> = ({ x, y, r, rot, id, night = 0 }) => (
  <g>
    <defs>
      <clipPath id={`globe-${id}`}>
        <circle cx={x} cy={y} r={r} />
      </clipPath>
      <radialGradient id={`gsh-${id}`} cx="35%" cy="35%" r="75%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity={0.18} />
        <stop offset="70%" stopColor="#000000" stopOpacity={0} />
        <stop offset="100%" stopColor="#000000" stopOpacity={0.35 + 0.4 * night} />
      </radialGradient>
    </defs>
    <circle cx={x} cy={y} r={r} fill="#2c6fc0" />
    <g clipPath={`url(#globe-${id})`}>
      <g transform={`rotate(${rot} ${x} ${y})`}>
        {[
          [-0.35, -0.3, 0.32, 0.22, 20],
          [0.3, 0.05, 0.26, 0.38, -30],
          [-0.15, 0.45, 0.3, 0.16, 10],
          [0.45, -0.5, 0.18, 0.12, 40],
          [-0.6, 0.15, 0.14, 0.2, 0],
        ].map(([dx, dy, rx, ry, a], k) => (
          <ellipse key={k} cx={x + dx * r} cy={y + dy * r} rx={rx * r} ry={ry * r} fill="#5fbf6a" transform={`rotate(${a} ${x + dx * r} ${y + dy * r})`} />
        ))}
      </g>
    </g>
    <circle cx={x} cy={y} r={r} fill={`url(#gsh-${id})`} />
    <circle cx={x} cy={y} r={r} fill="none" stroke="rgba(190,225,255,0.6)" strokeWidth={3} />
  </g>
);

const Tick: React.FC<{ x: number; y: number; s: number; color?: string }> = ({ x, y, s, color = GOLD }) =>
  s <= 0 ? null : (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r={26} fill={color} />
      <path d="M -12 0 L -3 10 L 13 -9" stroke={INK} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );

const Cross: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) =>
  s <= 0 ? null : (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r={26} fill={CORAL} />
      <path d="M -10 -10 L 10 10 M 10 -10 L -10 10" stroke={INK} strokeWidth={6} strokeLinecap="round" />
    </g>
  );

/** A stylised wall calendar page. Days in `gone` are torn away (`tear` 0..1); later days slide back (`close`). */
const CalendarPage: React.FC<{
  x: number;
  y: number;
  w: number;
  title: string;
  firstCol: number;
  days: number;
  gone: [number, number];
  tear: number;
  close: number;
  strike?: number;
  t: number;
  glowGone?: number;
}> = ({ x, y, w, title, firstCol, days, gone, tear, close, strike = 0, t, glowGone = 0 }) => {
  const cw = w / 7;
  const ch = cw * 0.78;
  const head = cw * 1.25;
  const rows = 6;
  const h = head + cw * 0.5 + rows * ch + 20;
  const [g0, g1] = gone;
  const nGone = g1 - g0 + 1;
  const cell = (idx: number) => ({ cx: x + (idx % 7) * cw + cw / 2, cy: y + head + cw * 0.5 + Math.floor(idx / 7) * ch + ch / 2 });
  const names = ["S", "M", "T", "W", "T", "F", "S"];
  return (
    <g>
      <rect x={x - 14} y={y - 14} width={w + 28} height={h + 28} rx={22} fill="#fff8ee" stroke="#e8d6c0" strokeWidth={3} />
      {[0.25, 0.5, 0.75].map((k) => (
        <circle key={k} cx={x + w * k} cy={y - 14} r={11} fill={INK} stroke="#8d7766" strokeWidth={4} />
      ))}
      <rect x={x} y={y} width={w} height={head} rx={12} fill={CORAL} />
      <text x={x + w / 2} y={y + head / 2 + 2} fontFamily={FONT} fontWeight={700} fontSize={head * 0.48} letterSpacing={6} fill="#fff8ee" textAnchor="middle" dominantBaseline="middle">
        {title}
      </text>
      {names.map((n, i) => (
        <text key={i} x={x + i * cw + cw / 2} y={y + head + cw * 0.27} fontFamily={FONT} fontWeight={700} fontSize={cw * 0.28} fill="#9a8574" textAnchor="middle" dominantBaseline="middle">
          {n}
        </text>
      ))}
      {Array.from({ length: days }).map((_, k) => {
        const d = k + 1;
        const isGone = d >= g0 && d <= g1;
        const idx0 = firstCol + k;
        if (isGone) {
          const c = cell(idx0);
          const r = rnd(d * 3.1);
          const dx = (r - 0.5) * 900 * tear;
          const dy = -lerp(0, 700 + 300 * rnd(d), tear) + 600 * tear * tear;
          const rot = (r - 0.5) * 220 * tear;
          const o = 1 - ramp(tear, 0.55, 0.45);
          if (o <= 0) return null;
          const wob = tear === 0 ? Math.sin(t * 18 + d) * 2.5 * glowGone : 0;
          return (
            <g key={d} transform={`translate(${c.cx + dx + wob} ${c.cy + dy}) rotate(${rot})`} opacity={o}>
              <rect x={-cw / 2 + 4} y={-ch / 2 + 4} width={cw - 8} height={ch - 8} rx={8} fill={glowGone > 0 ? "#ffe0d9" : "#fff1e2"} stroke={glowGone > 0 ? CORAL : "#ead8c4"} strokeWidth={glowGone > 0 ? 3 : 2} />
              <text fontFamily={FONT} fontWeight={700} fontSize={cw * 0.38} fill={glowGone > 0 ? CORAL : "#3a2a22"} textAnchor="middle" dominantBaseline="middle">
                {d}
              </text>
              {strike > 0 && <line x1={-cw / 2 + 10} y1={ch / 2 - 10} x2={-cw / 2 + 10 + (cw - 20) * strike} y2={-ch / 2 + 10 + (ch - 20) * (1 - strike)} stroke={CORAL} strokeWidth={6} strokeLinecap="round" />}
            </g>
          );
        }
        const idx = d > g1 ? idx0 - nGone * close : idx0;
        const i0 = Math.floor(idx);
        const fr = idx - i0;
        const a = cell(i0);
        const b = cell(i0 + 1);
        const cx = lerp(a.cx, b.cx, fr);
        const cy = lerp(a.cy, b.cy, fr);
        const hl = (d === g0 - 1 || d === g1 + 1) && close > 0.95 && strike === 0;
        return (
          <g key={d} transform={`translate(${cx} ${cy})`}>
            <rect x={-cw / 2 + 4} y={-ch / 2 + 4} width={cw - 8} height={ch - 8} rx={8} fill={hl ? "#ffe6b0" : "#fff1e2"} stroke={hl ? GOLD : "#ead8c4"} strokeWidth={hl ? 4 : 2} />
            <text fontFamily={FONT} fontWeight={700} fontSize={cw * 0.38} fill="#3a2a22" textAnchor="middle" dominantBaseline="middle">
              {d}
            </text>
          </g>
        );
      })}
    </g>
  );
};

/** Fix badge icons. */
const FixIcon: React.FC<{ k: number; x: number; y: number; s: number; color?: string }> = ({ k, x, y, s, color = INK }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {k === 0 && (
      <g>
        <rect x={-22} y={-20} width={44} height={42} rx={6} fill="none" stroke={color} strokeWidth={5} />
        <line x1={-22} y1={-8} x2={22} y2={-8} stroke={color} strokeWidth={5} />
        <text y={10} fontFamily={FONT} fontWeight={700} fontSize={20} fill={color} textAnchor="middle" dominantBaseline="middle">
          29
        </text>
      </g>
    )}
    {k === 1 && (
      <g>
        <text y={2} fontFamily={FONT} fontWeight={700} fontSize={22} fill={color} textAnchor="middle" dominantBaseline="middle">
          100
        </text>
        <line x1={-24} y1={18} x2={24} y2={-16} stroke={color} strokeWidth={5} strokeLinecap="round" />
      </g>
    )}
    {k === 2 && (
      <g>
        <circle r={22} fill="none" stroke={color} strokeWidth={5} />
        <line x1={0} y1={0} x2={0} y2={-14} stroke={color} strokeWidth={5} strokeLinecap="round" />
        <line x1={0} y1={0} x2={10} y2={6} stroke={color} strokeWidth={5} strokeLinecap="round" />
      </g>
    )}
  </g>
);
const FIX_NAMES = ["LEAP DAY", "SKIP CENTURY YEARS", "LEAP SECOND"];

// ================= World 0: the torn page, three fixes, the promise =================
const World0: React.FC<{ t: number }> = ({ t }) => {
  const tear = ramp(t, T_VANISH - 0.05, 1.6);
  const close = ramp(t, T_VANISH + 1.2, 0.9);
  const shrink = ramp(t, T_THREE - 0.6, 0.9);
  const toPromise = ramp(t, T_P_YEAR - 0.6, 0.8);
  const calX = lerp(lerp(560, 120, shrink), -700, toPromise);
  const calW = lerp(800, 600, shrink);
  const cards = [0, 1, 2].map((k) => spring({ frame: Math.round((t - T_THREE - 0.25 * k) * 30), fps: 30, config: { damping: 13, stiffness: 150 } }));
  const clockHi = win(t, T_CLOCK - 0.2, S("promise") - 0.1, 0.3);
  const q = ramp(t, T_WHY - 0.1, 0.4) * (1 - shrink);
  // Promise: an orbit ring whose day ticks grow from 365 to 372.
  const days = Math.round(interpolate(t, [T_P_372, T_P_372 + 2.2], [365, 372], clamp));
  const ringIn = ramp(t, T_P_YEAR - 0.2, 0.8);
  const earthA = t * 0.9;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 40%, #3a1d2c 0%, ${BG} 65%, #0b0609 100%)` }}>
      <Svg>
        <g opacity={1 - toPromise}>
          <CalendarPage x={calX} y={lerp(110, 170, shrink)} w={calW} title="OCTOBER 1582" firstCol={1} days={31} gone={[5, 14]} tear={tear} close={close} t={t} glowGone={1} />
        </g>
        {/* the empty gap where the days were */}
        <Txt x={calX + calW / 2} y={lerp(70, 120, shrink)} size={44} color={CORAL} o={q}>
          10 DAYS · GONE
        </Txt>
        {/* the three fixes, each smaller than the last */}
        {[0, 1, 2].map((k) => {
          const s = Math.min(1.1, cards[k]) * (1 - toPromise);
          if (s <= 0.01) return null;
          const sz = [1, 0.8, 0.62][k];
          const cx = [1060, 1400, 1680][k];
          const cy = 420;
          const hi = k === 2 ? clockHi : win(t, T_SMALLER + 0.25 * k - 0.1, T_SMALLER + 0.25 * k + 0.7, 0.2);
          return (
            <g key={k} transform={`translate(${cx} ${cy}) scale(${s * sz})`}>
              <rect x={-150} y={-180} width={300} height={360} rx={28} fill={hi > 0.3 ? GOLD : PLUM} stroke={GOLD} strokeWidth={5} />
              <text y={-110} fontFamily={FONT} fontWeight={700} fontSize={40} fill={hi > 0.3 ? INK : GOLD} textAnchor="middle" dominantBaseline="middle">
                {`FIX ${k + 1}`}
              </text>
              <FixIcon k={k} x={0} y={0} s={2.2} color={hi > 0.3 ? INK : CREAM} />
              <text y={115} fontFamily={FONT} fontWeight={700} fontSize={k === 1 ? 26 : 32} fill={hi > 0.3 ? INK : CREAM} textAnchor="middle" dominantBaseline="middle">
                {k === 1 ? "SKIP CENTURIES" : FIX_NAMES[k]}
              </text>
            </g>
          );
        })}
        <Txt x={1680} y={640} size={34} color={GOLD} o={clockHi * (1 - toPromise)}>
          FIXES THE CLOCK
        </Txt>
        {/* promise */}
        <g opacity={ringIn}>
          <SunDisc x={760} y={440} r={46} />
          <ellipse cx={760} cy={440} rx={470} ry={260} fill="none" stroke="rgba(251,241,228,0.25)" strokeWidth={3} />
          {Array.from({ length: days }).map((_, k) => {
            const a = (k / days) * Math.PI * 2;
            const r1 = 1.0;
            const r2 = k % 30 === 0 ? 1.08 : 1.04;
            return (
              <line key={k} x1={760 + 470 * r1 * Math.cos(a)} y1={440 + 260 * r1 * Math.sin(a)} x2={760 + 470 * r2 * Math.cos(a)} y2={440 + 260 * r2 * Math.sin(a)} stroke={days > 365 ? CORAL : CREAM} strokeWidth={2} opacity={0.7} />
            );
          })}
          <circle cx={760 + 470 * Math.cos(earthA)} cy={440 + 260 * Math.sin(earthA)} r={26} fill={SKY} stroke="#fff" strokeWidth={3} />
          <Txt x={1500} y={300} size={40} color={CREAM} o={ramp(t, T_P_YEAR, 0.4)}>
            DAYS IN ONE YEAR
          </Txt>
          <text x={1500} y={420} fontFamily={FONT} fontWeight={700} fontSize={150} fill={days > 365 ? CORAL : CREAM} textAnchor="middle" dominantBaseline="middle" style={{ fontVariantNumeric: "tabular-nums" }}>
            {days}
          </text>
          <Txt x={1500} y={540} size={34} color={GOLD} o={ramp(t, T_P_372 + 0.6, 0.4)}>
            70 MILLION YEARS AGO
          </Txt>
          <Txt x={760} y={440 + 330} size={44} color={CREAM} o={ramp(t, T_P_SAME - 0.1, 0.4)}>
            SAME ORBIT
          </Txt>
          <Txt x={1500} y={640} size={52} color={CORAL} o={ramp(t, T_P_MORE - 0.1, 0.4)}>
            MORE DAYS
          </Txt>
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

// ================= World 1: what a year is; the drift =================
const OX = 620;
const OY = 420;
const ORX = 420;
const ORY = 240;
const World1: React.FC<{ t: number }> = ({ t }) => {
  const st = S("q1");
  // Earth's orbit angle: one lap every ~6 s while the year is explained; the equinox sits at angle 0 (right).
  const lapA = ((t - st) / 6) * Math.PI * 2;
  const ex = OX + ORX * Math.cos(lapA);
  const ey = OY + ORY * Math.sin(lapA);
  const eqx = ramp(t, T_EQX - 0.2, 0.4);
  const bar = ramp(t, T_QUARTER, 0.8);
  const plus = ramp(t, T_PLUS - 0.1, 0.4);
  const frac = win(t, T_FRACTION - 0.2, T_EARLY - 0.3, 0.3);
  const whole = ramp(t, T_WHOLE - 0.1, 0.3);
  // Drift: years tick by; the calendar's "new year" mark lands short of the finish line by a growing gap.
  const years = Math.floor(interpolate(t, [T_LATER, T_LEAVE], [1, 4], clamp));
  const driftOn = ramp(t, T_EARLY - 0.3, 0.5);
  const gapA = years * 0.18 * driftOn; // exaggerated
  const cent = ramp(t, T_SEVEN, E("centuries") - T_SEVEN - 0.4);
  const bigYears = Math.round(interpolate(t, [T_SEVEN, E("centuries") - 0.4], [0, 750], clamp));
  const bandOn = ramp(t, T_LEAVE - 0.4, 0.6);
  // Season band: SUMMER at June today; as the calendar drifts, June's pointer slides into WINTER.
  const juneX = lerp(1080 + 2.5 * 190, 1080 + 0.5 * 190, cent);
  const BAND_X = 1080;
  const BAND_W = 760;
  const seasons: [string, string][] = [
    ["WINTER", ICE],
    ["SPRING", LEAF],
    ["SUMMER", GOLD],
    ["AUTUMN", "#ff9a4d"],
  ];
  const bandShift = 0; // seasons stay; June moves
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 35% 40%, #2b1830 0%, ${BG} 70%)` }}>
      <Svg>
        {/* stars */}
        {Array.from({ length: 70 }).map((_, k) => (
          <circle key={k} cx={rnd(k) * 1920} cy={rnd(k + 99) * 840} r={1 + rnd(k + 7) * 1.6} fill="#fff" opacity={0.25 + 0.4 * rnd(k + 3)} />
        ))}
        <ellipse cx={OX} cy={OY} rx={ORX} ry={ORY} fill="none" stroke="rgba(251,241,228,0.35)" strokeWidth={3} strokeDasharray="6 10" />
        <SunDisc x={OX} y={OY} r={54} />
        {/* finish line at the spring equinox */}
        <g opacity={eqx}>
          <line x1={OX + ORX - 40} y1={OY} x2={OX + ORX + 40} y2={OY} stroke={GOLD} strokeWidth={8} />
          <path d={`M ${OX + ORX + 40} ${OY} l 0 -70 l 50 18 l -50 18`} fill={GOLD} />
          <Txt x={OX + ORX - 70} y={OY + 64} size={32} color={GOLD}>
            SPRING EQUINOX
          </Txt>
        </g>
        {/* the calendar's new year falls short: gap arc */}
        {gapA > 0.01 && (
          <g>
            <path
              d={`M ${OX + ORX * Math.cos(-gapA)} ${OY + ORY * Math.sin(-gapA)} A ${ORX} ${ORY} 0 0 1 ${OX + ORX} ${OY}`}
              fill="none"
              stroke={CORAL}
              strokeWidth={14}
              strokeLinecap="round"
              opacity={0.9 * (1 - cent)}
            />
            <Txt x={OX + ORX * Math.cos(-gapA) - 40} y={OY + ORY * Math.sin(-gapA) - 50} size={34} color={CORAL} o={1 - cent}>
              {`${years * 6} H SHORT`}
            </Txt>
            <Txt x={OX} y={OY + ORY + 70} size={30} color="rgba(251,241,228,0.7)" o={1 - cent}>
              {`YEAR ${years} · GAP EXAGGERATED`}
            </Txt>
          </g>
        )}
        <circle cx={ex} cy={ey} r={30} fill={SKY} stroke="#fff" strokeWidth={3} />
        <Txt x={ex} y={ey - 58} size={30} o={ramp(t, T_LAP - 0.2, 0.4) * (1 - driftOn)}>
          EARTH
        </Txt>
        {/* the year bar: 365 whole days, then a quarter */}
        <g opacity={bar * (1 - bandOn)}>
          <Txt x={1300} y={190} size={40} color={CREAM}>
            ONE TRIP AROUND
          </Txt>
          {Array.from({ length: 73 }).map((_, k) => (
            <rect key={k} x={1180 + k * 8.4} y={250} width={7} height={90} fill={CREAM} opacity={k / 73 < bar ? 0.85 : 0} />
          ))}
          <Txt x={1480} y={380} size={36} color={CREAM}>
            365 DAYS
          </Txt>
          <rect x={1800} y={250} width={40} height={90} fill={CORAL} opacity={plus} />
          <Txt x={1860} y={380} size={36} color={CORAL} anchor="end" o={plus}>
            + ~6 H
          </Txt>
          {/* whole days only */}
          <g opacity={frac}>
            {Array.from({ length: 7 }).map((_, k) => (
              <rect key={k} x={1180 + k * 86} y={460} width={76} height={76} rx={10} fill="#fff1e2" />
            ))}
            <rect x={1180 + 7 * 86} y={460} width={22} height={76} rx={6} fill={CORAL} opacity={0.9} />
            <Cross x={1180 + 7 * 86 + 11} y={580} s={whole} />
            <Txt x={1480} y={650} size={36} color={GOLD} o={whole}>
              A CALENDAR NEEDS WHOLE DAYS
            </Txt>
          </g>
        </g>
        {/* the season band, and June drifting */}
        <g opacity={bandOn}>
          <Txt x={1300} y={195} size={40}>
            WHERE JUNE LANDS
          </Txt>
          {seasons.map(([n, c], k) => (
            <g key={n}>
              <rect x={BAND_X + k * (BAND_W / 4) + bandShift} y={250} width={BAND_W / 4 - 6} height={110} rx={14} fill={c} opacity={0.85} />
              <text x={BAND_X + k * (BAND_W / 4) + BAND_W / 8} y={305} fontFamily={FONT} fontWeight={700} fontSize={32} fill={INK} textAnchor="middle" dominantBaseline="middle">
                {n}
              </text>
            </g>
          ))}
          <g transform={`translate(${juneX} 20)`}>
            <path d="M 0 356 l -22 34 l 44 0 Z" fill={CORAL} />
            <rect x={-70} y={392} width={140} height={56} rx={12} fill={CORAL} />
            <text x={0} y={421} fontFamily={FONT} fontWeight={700} fontSize={34} fill={INK} textAnchor="middle" dominantBaseline="middle">
              JUNE
            </text>
          </g>
          <Txt x={1460} y={560} size={36} color={CREAM} o={ramp(t, T_SEVEN, 0.4)}>
            {`YEARS WITHOUT LEAP DAYS: ${bigYears}`}
          </Txt>
          <Txt x={1460} y={650} size={48} color={ICE} o={ramp(t, T_JUNE + 0.3, 0.4)}>
            JUNE IN WINTER
          </Txt>
        </g>
        <Txt x={OX} y={790} size={32} color="rgba(251,241,228,0.75)" o={ramp(t, T_LAP, 0.5) * (1 - bandOn)}>
          ONE YEAR = ONE TRIP THROUGH THE SEASONS
        </Txt>
      </Svg>
    </AbsoluteFill>
  );
};

// ================= World 2: Caesar's quarters; the overshoot; spring creeps =================
const World2: React.FC<{ t: number }> = ({ t }) => {
  const collect = [0, 1, 2, 3].map((k) => ramp(t, T_COLLECT + 0.35 * k, 0.6));
  const merge = ramp(t, T_FOURQ, 0.8);
  const born = spring({ frame: Math.round((t - T_BORN) * 30), fps: 30, config: { damping: 10, stiffness: 160 } });
  const waitOn = ramp(t, T_WAITS - 0.4, 0.5);
  const phaseB = ramp(t, T_ISNT - 0.5, 0.6); // overshoot bars
  const phaseC = ramp(t, S("creep") - 0.3, 0.6); // spring creeps
  // Earth catching up during "waits"
  const catchK = ramp(t, T_WAITS, T_CATCHUP - T_WAITS + 0.4);
  const ea = lerp(-0.9, 0, catchK);
  const creepYears = Math.round(interpolate(t, [T_TWELVE - 0.2, T_TENDAYS], [0, 1257], clamp));
  const springDay = 21 - Math.round(interpolate(t, [T_TWELVE - 0.2, T_TENDAYS], [0, 10], clamp));
  const sixH = 6 * 60;
  const realH = 5 * 60 + 49;
  const BW = 1240;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, #2a1622 0%, ${BG} 75%)` }}>
      <Svg>
        {/* faint columns: an ancient hall */}
        {[180, 420, 1500, 1740].map((x, k) => (
          <g key={k} opacity={0.18}>
            <rect x={x - 40} y={60} width={80} height={760} fill="#d9c2a8" />
            <rect x={x - 60} y={50} width={120} height={24} fill="#d9c2a8" />
            <rect x={x - 60} y={810} width={120} height={24} fill="#d9c2a8" />
          </g>
        ))}
        <Txt x={760} y={190} size={36} color={GOLD} o={ramp(t, T_CAESAR, 0.5) * (1 - phaseB)}>
          JULIAN CALENDAR · JULIUS CAESAR
        </Txt>
        {/* four quarter-days from four years */}
        <g opacity={1 - phaseB}>
          {[0, 1, 2, 3].map((k) => {
            const fromX = 360 + k * 400;
            const fromY = 380;
            const toX = 960;
            const toY = 440;
            const p = collect[k];
            const x = lerp(fromX, toX, p * (1 - waitOn * 0));
            const y = lerp(fromY, toY, p);
            const a0 = k * 90 - 90;
            const r = 110;
            const rad = (d: number) => (d * Math.PI) / 180;
            const path = `M 0 0 L ${r * Math.cos(rad(a0))} ${r * Math.sin(rad(a0))} A ${r} ${r} 0 0 1 ${r * Math.cos(rad(a0 + 90))} ${r * Math.sin(rad(a0 + 90))} Z`;
            return (
              <g key={k} transform={`translate(${x} ${y})`} opacity={(1 - merge) * ramp(t, T_CAESAR + 0.6 + 0.2 * k, 0.4)}>
                <path d={path} fill={CORAL} stroke="#fff8ee" strokeWidth={4} />
                <Txt x={0} y={150} size={30} o={1 - p}>
                  {`YEAR ${k + 1}`}
                </Txt>
                <Txt x={0} y={-140} size={30} color={CORAL} o={1 - p}>
                  ¼ DAY
                </Txt>
              </g>
            );
          })}
          {/* the leap day tile */}
          <g transform={`translate(${lerp(960, 520, waitOn)} 430) scale(${Math.min(1.1, born) * merge})`}>
            <rect x={-130} y={-150} width={260} height={300} rx={24} fill="#fff8ee" />
            <rect x={-130} y={-150} width={260} height={84} rx={24} fill={CORAL} />
            <text y={-106} fontFamily={FONT} fontWeight={700} fontSize={44} fill="#fff8ee" textAnchor="middle" dominantBaseline="middle" letterSpacing={4}>
              FEB
            </text>
            <text y={40} fontFamily={FONT} fontWeight={700} fontSize={140} fill="#3a2a22" textAnchor="middle" dominantBaseline="middle">
              29
            </text>
          </g>
          <Txt x={lerp(960, 520, waitOn)} y={650} size={44} color={GOLD} o={ramp(t, T_BORN, 0.4)}>
            LEAP DAY
          </Txt>
          <Txt x={520} y={720} size={36} color={CREAM} o={waitOn}>
            THE CALENDAR WAITS…
          </Txt>
          {/* Earth finishes its lap */}
          <g opacity={waitOn}>
            <ellipse cx={1300} cy={430} rx={300} ry={190} fill="none" stroke="rgba(251,241,228,0.3)" strokeWidth={3} strokeDasharray="6 10" />
            <SunDisc x={1300} y={430} r={36} />
            <line x1={1570} y1={430} x2={1630} y2={430} stroke={GOLD} strokeWidth={7} />
            <circle cx={1300 + 300 * Math.cos(ea)} cy={430 + 190 * Math.sin(ea)} r={26} fill={SKY} stroke="#fff" strokeWidth={3} />
            <Txt x={1300} y={700} size={36} color={LEAF} o={ramp(t, T_CATCHUP, 0.4)}>
              …EARTH CATCHES UP
            </Txt>
            <Tick x={1660} y={380} s={ramp(t, T_CATCHUP, 0.3)} color={LEAF} />
          </g>
        </g>
        {/* the overshoot */}
        <g opacity={phaseB * (1 - phaseC)}>
          <Txt x={760} y={170} size={40}>
            EVERY YEAR
          </Txt>
          <Txt x={480} y={300} size={34} anchor="end" color={CORAL}>
            LEAP DAY ADDS
          </Txt>
          <rect x={520} y={262} width={BW * ramp(t, T_ISNT, 0.6)} height={76} rx={10} fill={CORAL} />
          <Txt x={520 + BW - 20} y={301} size={34} anchor="end" color={INK} o={ramp(t, T_ISNT + 0.5, 0.3)}>
            6 H
          </Txt>
          <Txt x={480} y={440} size={34} anchor="end" color={LEAF}>
            EARTH NEEDS
          </Txt>
          <rect x={520} y={402} width={BW * (realH / sixH) * ramp(t, T_ISNT + 0.4, 0.6)} height={76} rx={10} fill={LEAF} />
          <Txt x={520 + BW * (realH / sixH) - 20} y={441} size={34} anchor="end" color={INK} o={ramp(t, T_ISNT + 1, 0.3)}>
            5 H 49 M
          </Txt>
          {/* the sliver */}
          <g opacity={ramp(t, T_ELEVEN - 0.1, 0.3)}>
            <rect x={520 + BW * (realH / sixH)} y={250} width={BW * (1 - realH / sixH)} height={240} fill="none" stroke={GOLD} strokeWidth={5} strokeDasharray="10 8" />
            <Txt x={1280} y={560} size={52} color={GOLD}>
              11 MIN TOO MUCH
            </Txt>
          </g>
          <Txt x={960} y={680} size={38} color={CREAM} o={ramp(t, T_TOOMUCH, 0.4)}>
            NOW THE CALENDAR RUNS AHEAD OF THE SEASONS
          </Txt>
        </g>
        {/* spring creeps earlier on a March strip */}
        <g opacity={phaseC}>
          <Txt x={960} y={425} size={36} color={LEAF}>
            MARCH · FIRST DAY OF SPRING
          </Txt>
          {Array.from({ length: 31 }).map((_, k) => {
            const d = k + 1;
            const x = 130 + k * 54;
            const on = d === springDay;
            return (
              <g key={d}>
                <rect x={x} y={300} width={48} height={70} rx={8} fill={on ? LEAF : "#fff1e2"} opacity={on ? 1 : 0.85} />
                <text x={x + 24} y={336} fontFamily={FONT} fontWeight={700} fontSize={24} fill={INK} textAnchor="middle" dominantBaseline="middle">
                  {d}
                </text>
              </g>
            );
          })}
          {/* original spot */}
          <rect x={130 + 20 * 54 - 4} y={296} width={56} height={78} rx={10} fill="none" stroke={CREAM} strokeWidth={3} strokeDasharray="6 6" opacity={0.7} />
          <g transform={`translate(${130 + (springDay - 1) * 54 + 24} 0)`}>
            <path d="M 0 290 l -18 -30 l 36 0 Z" fill={LEAF} />
            <circle cx={0} cy={220} r={30} fill={LEAF} />
            {[0, 1, 2, 3, 4].map((k) => (
              <circle key={k} cx={22 * Math.cos(k * 1.256 + t)} cy={220 + 22 * Math.sin(k * 1.256 + t)} r={12} fill="#ffe7a3" />
            ))}
          </g>
          <Txt x={960} y={480} size={40} color={CREAM} o={ramp(t, T_TWELVE - 0.2, 0.4)}>
            {`YEARS OF +11 MIN: ${creepYears.toLocaleString("en-US")}`}
          </Txt>
          <Txt x={960} y={580} size={50} color={LEAF} o={ramp(t, T_TENDAYS - 0.1, 0.4)}>
            SPRING ~10 DAYS EARLY
          </Txt>
          <Txt x={960} y={660} size={34} color="rgba(251,241,228,0.75)" o={ramp(t, T_FIFTEEN, 0.4)}>
            BY THE 1500s
          </Txt>
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

// ================= World 3: Gregory; the century rule; Britain; the catch =================
const CENTS = [1600, 1700, 1800, 1900, 2000, 2100];
const World3: React.FC<{ t: number }> = ({ t }) => {
  const strike = ramp(t, T_DELETED, 0.9);
  const tear = ramp(t, T_DAYAFTER - 0.2, 1.4);
  const close = ramp(t, T_FIFTEENTH - 0.3, 0.8);
  const ruleOn = ramp(t, T_FIX2 - 0.4, 0.6);
  const brit = ramp(t, T_BRITAIN - 0.3, 0.6);
  const brTear = ramp(t, T_ELEVEN_D - 0.2, 1.4);
  const brClose = ramp(t, T_ELEVEN_D + 0.8, 0.7);
  const catchOn = ramp(t, T_3000 - 0.4, 0.6);
  const wobble = ramp(t, T_NOTSTEADY - 0.2, 0.5);
  const errK = ramp(t, T_UNDER - 0.2, 1.2);
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 30% 40%, #3b2030 0%, ${BG} 70%)` }}>
      <Svg>
        <g opacity={1 - brit}>
          <CalendarPage x={100} y={160} w={600} title="OCTOBER 1582" firstCol={1} days={31} gone={[5, 14]} tear={tear} close={close} strike={strike} t={t} />
        </g>
        <g opacity={brit * (1 - catchOn)}>
          <CalendarPage x={100} y={160} w={600} title="SEPTEMBER 1752" firstCol={2} days={30} gone={[3, 13]} tear={brTear} close={brClose} strike={ramp(t, T_BRITAIN + 0.6, 0.7)} t={t} />
          <Txt x={400} y={800} size={38} color={GOLD} o={ramp(t, T_BRITAIN, 0.4)}>
            BRITAIN · 1752 · 11 DAYS
          </Txt>
        </g>
        {/* Gregory's jump, big, while the right side is still free */}
        <g opacity={win(t, S("gregory") - 0.2, T_FIX2 - 0.1, 0.4)}>
          <Txt x={1300} y={200} size={40} color={CORAL}>
            1582 · POPE GREGORY XIII
          </Txt>
          <g transform="translate(1300 430)">
            <rect x={-500} y={-120} width={380} height={240} rx={26} fill="#fff8ee" />
            <text x={-310} y={-60} fontFamily={FONT} fontWeight={700} fontSize={36} fill={CORAL} textAnchor="middle" dominantBaseline="middle" letterSpacing={4}>OCTOBER</text>
            <text x={-310} y={40} fontFamily={FONT} fontWeight={700} fontSize={130} fill="#3a2a22" textAnchor="middle" dominantBaseline="middle">4</text>
            <path d="M -90 0 L 70 0" stroke={GOLD} strokeWidth={14} strokeLinecap="round" opacity={ramp(t, T_DAYAFTER, 0.4)} />
            <path d="M 50 -36 L 100 0 L 50 36 Z" fill={GOLD} opacity={ramp(t, T_DAYAFTER, 0.4)} />
            <g opacity={ramp(t, T_FIFTEENTH - 0.2, 0.4)} transform={`scale(${0.85 + 0.15 * ramp(t, T_FIFTEENTH - 0.2, 0.4)})`}>
              <rect x={130} y={-120} width={380} height={240} rx={26} fill="#fff8ee" stroke={GOLD} strokeWidth={6} />
              <text x={320} y={-60} fontFamily={FONT} fontWeight={700} fontSize={36} fill={CORAL} textAnchor="middle" dominantBaseline="middle" letterSpacing={4}>OCTOBER</text>
              <text x={320} y={40} fontFamily={FONT} fontWeight={700} fontSize={130} fill="#3a2a22" textAnchor="middle" dominantBaseline="middle">15</text>
            </g>
          </g>
          <Txt x={1300} y={660} size={40} color={GOLD} o={ramp(t, T_FIFTEENTH + 0.3, 0.4)}>
            THE VERY NEXT DAY
          </Txt>
        </g>
        <Txt x={400} y={800} size={38} color={CORAL} o={ramp(t, T_DELETED, 0.4) * (1 - brit)}>
          10 DAYS DELETED
        </Txt>
        {/* century rule */}
        <g opacity={ruleOn * (1 - catchOn)}>
          <Txt x={1300} y={195} size={40} color={GOLD}>
            FIX 2: CENTURY YEARS
          </Txt>
          {CENTS.map((y, k) => {
            const x = 900 + k * 152 + 76;
            const leap = y % 400 === 0;
            const lit = ramp(t, T_UNLESS + 0.15 * k, 0.3);
            const hi1900 = y === 1900 ? win(t, T_1900 - 0.1, T_DROPS, 0.2) : 0;
            const hi2000 = y === 2000 ? win(t, T_2000 - 0.1, T_DROPS, 0.2) : 0;
            const hi = Math.max(hi1900, hi2000);
            return (
              <g key={y} transform={`translate(${x} 340) scale(${1 + 0.15 * hi})`}>
                <rect x={-66} y={-70} width={132} height={150} rx={16} fill={PLUM} stroke={hi > 0.3 ? GOLD : "rgba(251,241,228,0.35)"} strokeWidth={hi > 0.3 ? 5 : 3} />
                <text y={-34} fontFamily={FONT} fontWeight={700} fontSize={36} fill={CREAM} textAnchor="middle" dominantBaseline="middle">
                  {y}
                </text>
                {leap ? <Tick x={0} y={30} s={lit} color={LEAF} /> : <Cross x={0} y={30} s={lit * ramp(t, T_CENTURY, 0.3)} />}
              </g>
            );
          })}
          <Txt x={1340} y={490} size={34} color={CREAM} o={ramp(t, T_UNLESS, 0.4)}>
            LEAP ONLY IF ÷ 400
          </Txt>
          {/* yearly error shrinks */}
          <g opacity={ramp(t, T_DROPS - 0.2, 0.5) * (1 - brit)}>
            <Txt x={1340} y={570} size={34} color={CREAM}>
              3 FEWER LEAP DAYS EVERY 400 YEARS
            </Txt>
            <rect x={1000} y={620} width={lerp(680, 28, errK)} height={56} rx={10} fill={GOLD} />
            <Txt x={1340} y={730} size={40} color={GOLD}>
              {errK < 0.5 ? "11 MIN / YEAR" : "< 30 S / YEAR"}
            </Txt>
          </g>
        </g>
        {/* the catch: calendar good for 3,000+ years, but the day itself wobbles */}
        <g opacity={catchOn}>
          <Txt x={560} y={170} size={44} color={GOLD}>
            1 DAY OFF IN 3,000+ YEARS
          </Txt>
          <Tick x={560} y={260} s={ramp(t, T_3000 + 0.4, 0.3)} />
          <Txt x={560} y={420} size={40} color={CREAM} o={ramp(t, T_CATCH - 0.1, 0.4)}>
            CALENDAR COUNTS DAYS…
          </Txt>
          <Globe x={1350} y={380} r={180} rot={t * 60 + wobble * 25 * Math.sin(t * 5.3) + wobble * 15 * Math.sin(t * 2.1)} id="w3" />
          <Txt x={1350} y={640} size={44} color={CORAL} o={wobble}>
            …BUT THE DAY ISN'T STEADY
          </Txt>
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

// ================= World 4: the leap second =================
const pad = (n: number) => String(n).padStart(2, "0");
const World4: React.FC<{ t: number }> = ({ t }) => {
  const phone = ramp(t, T_PHONE - 0.4, 0.5);
  const clockOn = ramp(t, T_EXTRA - 0.6, 0.5);
  const since = ramp(t, T_SINCE - 0.3, 0.5);
  const vote = ramp(t, T_VOTED - 0.3, 0.5);
  // digital clock: 23:59:5x counting up to the leap second
  let secs = 55 + Math.floor(Math.max(0, t - (T_EXTRA - 0.4)) / 0.9);
  if (t >= T_2359) secs = 59;
  if (t >= T_SIXTY) secs = 60;
  if (t >= T_SIXTY + 1.6) secs = 0;
  const hh = secs === 0 ? "00:00:" : "23:59:";
  const leapHit = spring({ frame: Math.round((t - T_SIXTY) * 30), fps: 30, config: { damping: 7, stiffness: 200, mass: 0.6 } });
  const isLeap = secs === 60;
  // atomic pendulum vs wobbly Earth
  const swing = Math.sin((t - T_ATOMIC) * Math.PI * 1.25) * 28;
  const earthRot = t * 50 + 18 * Math.sin(t * 1.7) + 10 * Math.sin(t * 3.9);
  const dots = Math.round(interpolate(t, [T_27 - 0.8, T_27 + 1.2], [0, 27], clamp));
  const gapGrow = ramp(t, T_GAP - 0.2, E("vote") - T_GAP + 0.6);
  const sunA = interpolate(t, [T_SUNRISE - 0.2, T_TOGETHER + 0.6], [Math.PI, Math.PI * 1.5], clamp);
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 30%, #241a33 0%, ${BG} 70%)` }}>
      <Svg>
        {/* atomic clock vs Earth */}
        <g opacity={1 - clockOn}>
          <g opacity={1 - phone}>
            <Txt x={520} y={140} size={40} color={SKY}>
              ATOMIC CLOCK
            </Txt>
            <rect x={380} y={190} width={280} height={420} rx={30} fill={PLUM} stroke={SKY} strokeWidth={4} />
            <g transform={`rotate(${swing} 520 220)`}>
              <line x1={520} y1={220} x2={520} y2={520} stroke={SKY} strokeWidth={6} />
              <circle cx={520} cy={520} r={34} fill={SKY} />
            </g>
            <Txt x={520} y={680} size={34} color={SKY} o={ramp(t, T_ATOMIC + 0.5, 0.4)}>
              PERFECTLY EVEN
            </Txt>
            <Txt x={1360} y={140} size={40} color={LEAF} o={ramp(t, T_SPIN - 0.1, 0.4)}>
              EARTH'S SPIN
            </Txt>
            <g opacity={ramp(t, T_SPIN - 0.2, 0.4)}>
              <Globe x={1360} y={400} r={200} rot={earthRot} id="w4" />
            </g>
            <Txt x={1360} y={680} size={34} color={CORAL} o={ramp(t, T_SLOWS - 0.2, 0.4)}>
              WOBBLES · SLOWS
            </Txt>
          </g>
          {/* phone time vs sun time */}
          <g opacity={phone}>
            <rect x={300} y={150} width={300} height={560} rx={44} fill="#120c14" stroke={CREAM} strokeWidth={6} />
            <text x={450} y={380} fontFamily={FONT} fontWeight={700} fontSize={72} fill={CREAM} textAnchor="middle" dominantBaseline="middle">
              12:00
            </text>
            <Txt x={450} y={760} size={34} color={SKY}>
              ATOMIC TIME
            </Txt>
            <path d="M 900 640 A 480 400 0 0 1 1860 640" fill="none" stroke="rgba(251,241,228,0.3)" strokeWidth={3} strokeDasharray="6 10" />
            <rect x={880} y={640} width={1000} height={20} fill="#3a2a22" />
            <SunDisc x={1380 + 480 * Math.cos(sunA)} y={640 + 400 * Math.sin(sunA)} r={44} />
            <Txt x={1380} y={720} size={34} color={GOLD} o={ramp(t, T_SUNRISE, 0.4)}>
              SUN TIME = EARTH'S SPIN
            </Txt>
            <Txt x={960} y={100} size={40} color={CREAM} o={ramp(t, T_TOGETHER - 0.2, 0.4)}>
              KEEP THEM WITHIN 1 SECOND
            </Txt>
          </g>
        </g>
        {/* the leap second */}
        <g opacity={clockOn}>
          <Txt x={960} y={120} size={40} color={GOLD} o={1 - since}>
            FIX 3: ONE EXTRA SECOND
          </Txt>
          <g opacity={1 - vote} transform={`translate(960 ${lerp(320, 220, since)}) scale(${lerp(1, 0.62, since) * (isLeap ? 1 + 0.15 * (1 - Math.min(1, leapHit)) + 0.05 : 1)})`}>
            <rect x={-520} y={-130} width={1040} height={260} rx={36} fill="#0b070a" stroke={isLeap ? CORAL : "rgba(251,241,228,0.4)"} strokeWidth={6} />
            <text y={6} fontFamily={FONT} fontWeight={700} fontSize={190} fill={isLeap ? CORAL : CREAM} textAnchor="middle" dominantBaseline="middle" style={{ fontVariantNumeric: "tabular-nums" }} letterSpacing={6}>
              {`${hh}${pad(secs)}`}
            </text>
          </g>
          <Txt x={960} y={560} size={44} color={CORAL} o={ramp(t, T_SIXTY, 0.3) * (1 - since)}>
            A MINUTE WITH 61 SECONDS
          </Txt>
          {/* 27 leap seconds, 1972 to 2016 */}
          <g opacity={since * (1 - vote)}>
            <line x1={260} y1={480} x2={1660} y2={480} stroke="rgba(251,241,228,0.5)" strokeWidth={4} />
            <Txt x={260} y={540} size={34}>
              1972
            </Txt>
            <Txt x={1660} y={540} size={34}>
              2016
            </Txt>
            {Array.from({ length: 27 }).map((_, k) => {
              const x = 260 + (k / 26) * 1400;
              const on = k < dots;
              return <circle key={k} cx={x} cy={480} r={on ? 16 : 0} fill={k === 26 && t > T_LAST ? GOLD : CORAL} stroke="#fff" strokeWidth={2} />;
            })}
            <Txt x={960} y={620} size={56} color={CORAL} o={ramp(t, T_27, 0.4)}>
              {`${dots} LEAP SECONDS`}
            </Txt>
            <Txt x={1660} y={410} size={34} color={GOLD} o={ramp(t, T_LAST, 0.4)}>
              LAST: 31 DEC 2016
            </Txt>
          </g>
          {/* the 2022 vote */}
          <g opacity={vote}>
            <g transform={`translate(560 520) rotate(-8) scale(${0.8 + 0.2 * ramp(t, T_2035 - 0.2, 0.3)})`} opacity={ramp(t, T_2035 - 0.2, 0.3)}>
              <rect x={-220} y={-80} width={440} height={160} rx={18} fill="none" stroke={CORAL} strokeWidth={8} />
              <text y={-20} fontFamily={FONT} fontWeight={700} fontSize={40} fill={CORAL} textAnchor="middle" dominantBaseline="middle" letterSpacing={4}>
                NO MORE BY
              </text>
              <text y={38} fontFamily={FONT} fontWeight={700} fontSize={64} fill={CORAL} textAnchor="middle" dominantBaseline="middle">
                2035
              </text>
            </g>
            <Txt x={560} y={720} size={34} color={CREAM} o={ramp(t, T_VOTED, 0.4)}>
              2022 VOTE · WORLD TIMEKEEPERS
            </Txt>
            <Txt x={1380} y={430} size={36} color={CREAM} o={ramp(t, T_GAP - 0.2, 0.4)}>
              ATOMIC vs EARTH GAP
            </Txt>
            <rect x={1100} y={480} width={560} height={60} rx={10} fill="rgba(251,241,228,0.12)" />
            <rect x={1100} y={480} width={lerp(90, 540, gapGrow)} height={60} rx={10} fill={GOLD} />
            <line x1={1200} y1={466} x2={1200} y2={554} stroke={CREAM} strokeWidth={4} strokeDasharray="6 5" />
            <Txt x={1200} y={590} size={30} color={CREAM} o={ramp(t, T_GAP, 0.4)}>
              OLD LIMIT
            </Txt>
            <Txt x={1380} y={660} size={40} color={GOLD} o={ramp(t, T_GAP + 0.4, 0.4)}>
              ALLOWED TO GROW
            </Txt>
          </g>
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

// ================= World 5: the Moon's tidal brake =================
const World5: React.FC<{ t: number }> = ({ t }) => {
  const EX = 700;
  const EY = 430;
  const ER = 150;
  const bulgeOn = ramp(t, T_TIDES + 0.3, 0.8);
  const lead = ramp(t, T_AHEAD - 0.4, 0.8) * 22; // degrees ahead of the Moon
  const moonD = lerp(760, 930, ramp(t, T_DRIFTS - 0.3, E("moon") - T_DRIFTS + 1.5));
  const moonA = -0.12 * Math.sin(t * 0.25);
  const MX = EX + moonD * Math.cos(moonA);
  const MY = EY + moonD * Math.sin(moonA);
  const moonDir = (Math.atan2(MY - EY, MX - EX) * 180) / Math.PI;
  const bulgeA = moonDir - lead; // spin is counter-clockwise on screen -> drawn as negative angle
  const pullBack = win(t, T_BACK - 0.2, T_FORWARD - 0.1, 0.25);
  const pullFwd = ramp(t, T_FORWARD - 0.2, 0.4) * (1 - ramp(t, S("rate") - 0.3, 0.4));
  const brakeTag = ramp(t, T_SLOWDOWN - 0.2, 0.4) * (1 - ramp(t, S("rate") - 0.3, 0.4));
  const rateOn = ramp(t, S("rate") - 0.3, 0.5);
  const spinRate = lerp(60, 40, ramp(t, T_BRAKE - 0.3, 2));
  const rad = (d: number) => (d * Math.PI) / 180;
  const bx = EX + (ER + 40) * Math.cos(rad(bulgeA));
  const by = EY + (ER + 40) * Math.sin(rad(bulgeA));
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 40% 45%, #1c1830 0%, ${BG} 70%)` }}>
      <Svg>
        {Array.from({ length: 80 }).map((_, k) => (
          <circle key={k} cx={rnd(k + 5) * 1920} cy={rnd(k + 55) * 840} r={1 + rnd(k + 9) * 1.5} fill="#fff" opacity={0.2 + 0.4 * rnd(k + 1)} />
        ))}
        {/* tidal bulge (ocean ellipse) */}
        <ellipse cx={EX} cy={EY} rx={ER + 52} ry={ER + 6} fill="#4f9be8" opacity={0.45 * bulgeOn} transform={`rotate(${bulgeA} ${EX} ${EY})`} />
        <Globe x={EX} y={EY} r={ER} rot={-t * spinRate} id="w5" />
        {/* spin arrow */}
        <path d={`M ${EX - ER - 26} ${EY + 40} A ${ER + 26} ${ER + 26} 0 0 0 ${EX - 40} ${EY + ER + 26}`} fill="none" stroke={CREAM} strokeWidth={5} opacity={0.7 * ramp(t, T_SPINS - 0.2, 0.4)} markerEnd="url(#arr5)" />
        <defs>
          <marker id="arr5" markerWidth="10" markerHeight="10" refX="5" refY="5" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 Z" fill={CREAM} />
          </marker>
          <marker id="arr5c" markerWidth="10" markerHeight="10" refX="5" refY="5" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 Z" fill={CORAL} />
          </marker>
          <marker id="arr5g" markerWidth="10" markerHeight="10" refX="5" refY="5" orient="auto">
            <path d="M 0 0 L 10 5 L 0 10 Z" fill={GOLD} />
          </marker>
        </defs>
        {/* Earth-Moon line */}
        <line x1={EX} y1={EY} x2={MX} y2={MY} stroke="rgba(251,241,228,0.25)" strokeWidth={2} strokeDasharray="4 10" />
        {/* Moon */}
        <circle cx={MX} cy={MY} r={46} fill="#d8d2c8" />
        <circle cx={MX - 12} cy={MY - 10} r={9} fill="#b7afa3" />
        <circle cx={MX + 14} cy={MY + 12} r={7} fill="#b7afa3" />
        <Txt x={MX} y={MY + 84} size={34} o={ramp(t, S("tides") - 0.5, 0.4) * (1 - rateOn)}>
          MOON
        </Txt>
        <Txt x={EX} y={EY + ER + 110} size={34} color={SKY} o={bulgeOn * (1 - rateOn)}>
          TIDAL BULGES
        </Txt>
        <Txt x={bx + 30} y={by - 70} size={34} color={GOLD} o={ramp(t, T_AHEAD, 0.4) * (1 - rateOn)}>
          DRAGGED AHEAD
        </Txt>
        {/* Moon pulls back on the bulge -> Earth slows */}
        <g opacity={pullBack + brakeTag * 0.6}>
          <line x1={bx} y1={by} x2={bx + 120 * Math.cos(rad(moonDir + 35))} y2={by + 120 * Math.sin(rad(moonDir + 35))} stroke={CORAL} strokeWidth={8} markerEnd="url(#arr5c)" />
        </g>
        <Txt x={EX} y={170} size={44} color={CORAL} o={brakeTag}>
          EARTH'S SPIN SLOWS
        </Txt>
        {/* bulge pulls Moon forward -> wider orbit */}
        <g opacity={pullFwd}>
          <line x1={MX} y1={MY} x2={MX + 10} y2={MY - 140} stroke={GOLD} strokeWidth={8} markerEnd="url(#arr5g)" />
          <path d={`M ${EX + moonD * 1.12 * Math.cos(-0.5)} ${EY + moonD * 1.12 * Math.sin(-0.5)} A ${moonD * 1.12} ${moonD * 1.12} 0 0 1 ${EX + moonD * 1.12 * Math.cos(0.12)} ${EY + moonD * 1.12 * Math.sin(0.12)}`} fill="none" stroke={GOLD} strokeWidth={4} strokeDasharray="8 8" opacity={ramp(t, T_WIDER - 0.2, 0.4)} />
          <Txt x={MX - 40} y={MY + 110} size={40} color={GOLD} o={ramp(t, T_WIDER - 0.2, 0.4)}>
            WIDER ORBIT
          </Txt>
        </g>
        {/* rate panel */}
        <g opacity={rateOn}>
          <rect x={1180} y={150} width={680} height={330} rx={24} fill="rgba(13,7,11,0.82)" stroke={GOLD} strokeWidth={3} />
          <Txt x={1520} y={200} size={34} color={GOLD}>
            ANCIENT ECLIPSE RECORDS
          </Txt>
          <rect x={1230} y={270} width={500} height={56} rx={8} fill={CREAM} opacity={0.85} />
          <rect x={1730} y={270} width={lerp(0, 70, ramp(t, T_RATE, 1))} height={56} rx={8} fill={CORAL} />
          <Txt x={1480} y={298} size={30} color={INK}>
            ONE DAY
          </Txt>
          <Txt x={1520} y={390} size={40} color={CORAL} o={ramp(t, T_RATE, 0.4)}>
            +1.8 MS PER CENTURY
          </Txt>
          <Txt x={1520} y={440} size={28} color="rgba(251,241,228,0.75)" o={ramp(t, T_RATE + 0.4, 0.4)}>
            (EXTRA SLIVER EXAGGERATED)
          </Txt>
        </g>
        <g opacity={ramp(t, T_DRIFTS - 0.3, 0.4)}>
          <line x1={EX + ER + 20} y1={EY + 230} x2={MX} y2={EY + 230} stroke={GOLD} strokeWidth={4} />
          <Txt x={(EX + MX) / 2 + 80} y={EY + 275} size={36} color={GOLD}>
            MOON DRIFTS AWAY · 3.8 CM A YEAR
          </Txt>
          <Txt x={(EX + MX) / 2 + 80} y={EY + 330} size={30} color={CREAM} o={ramp(t, T_NAILS - 0.1, 0.4)}>
            ABOUT AS FAST AS FINGERNAILS GROW
          </Txt>
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

// ================= World 6: the rudist shell diary =================
const World6: React.FC<{ t: number }> = ({ t }) => {
  const shellIn = ramp(t, T_RUDIST - 0.5, 0.8);
  const layers = Math.floor(interpolate(t, [T_LAYERS - 0.2, T_LASER], [0, 26], clamp));
  const laserOn = ramp(t, T_LASER - 0.2, 0.4);
  const scan = ((t - T_LASER) * 0.25) % 1;
  const count = Math.round(interpolate(t, [T_COUNTED - 0.6, T_COUNTED + 1.8], [0, 372], clamp));
  const reef = ramp(t, T_REEFS - 0.4, 0.6);
  const bars = ramp(t, T_SAMELONG - 0.4, 0.6);
  // shell geometry: a tall cone (point down), lid on top
  const SX = 560;
  const SY0 = 170;
  const SY1 = 720;
  const shellW = (y: number) => lerp(170, 26, (y - SY0) / (SY1 - SY0));
  const laserY = lerp(SY0 + 40, SY1 - 60, scan);
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${lerp(0, 1, reef) > 0.5 ? "#0f4a5a" : "#1b2533"} 0%, #0c2730 ${lerp(70, 40, reef)}%, ${BG} 100%)` }}>
      <Svg>
        {/* light rays + reef silhouettes */}
        <g opacity={0.25 + 0.5 * reef}>
          {Array.from({ length: 6 }).map((_, k) => (
            <path key={k} d={`M ${200 + k * 300 + 40 * Math.sin(t * 0.3 + k)} 0 L ${120 + k * 300} 840 L ${220 + k * 300} 840 Z`} fill="#bfefff" opacity={0.05} />
          ))}
          {Array.from({ length: 9 }).map((_, k) => {
            const x = 60 + k * 230 + (k % 2) * 40;
            const h = 120 + 90 * rnd(k + 20);
            return k === 2 ? null : <path key={k} d={`M ${x} 840 q 20 -${h} 50 -${h * 0.9} q 30 ${h * 0.4} 50 ${h * 0.9} Z`} fill="#0a1f24" />;
          })}
        </g>
        {/* the shell */}
        <g opacity={shellIn} transform={`translate(0 ${lerp(60, 0, shellIn)})`}>
          <path d={`M ${SX - 170} ${SY0} Q ${SX - 140} ${SY0 + 300} ${SX - 26} ${SY1} L ${SX + 26} ${SY1} Q ${SX + 140} ${SY0 + 300} ${SX + 170} ${SY0} Z`} fill="#d9c2a0" stroke="#8d6f4c" strokeWidth={5} />
          <ellipse cx={SX} cy={SY0} rx={176} ry={34} fill="#c8ac86" stroke="#8d6f4c" strokeWidth={5} />
          {/* daily growth layers */}
          {Array.from({ length: layers }).map((_, k) => {
            const y = SY0 + 30 + k * 20;
            if (y > SY1 - 20) return null;
            const w = shellW(y) - 10;
            return <line key={k} x1={SX - w} y1={y} x2={SX + w} y2={y} stroke="#8d6f4c" strokeWidth={2} opacity={0.8} />;
          })}
          {/* laser */}
          <g opacity={laserOn * (1 - bars)}>
            <line x1={SX + 600} y1={80} x2={SX + shellW(laserY) - 8} y2={laserY} stroke={CORAL} strokeWidth={4} />
            <circle cx={SX + shellW(laserY) - 8} cy={laserY} r={10} fill="#fff" stroke={CORAL} strokeWidth={4} />
          </g>
        </g>
        <Txt x={SX} y={790} size={38} color={GOLD} o={ramp(t, T_RUDIST, 0.4) * (1 - bars)}>
          RUDIST CLAM · 70 MILLION YEARS AGO
        </Txt>
        <Txt x={SX + 290} y={420} size={34} color={CREAM} anchor="start" o={win(t, T_LAYERS - 0.1, T_LASER, 0.3)}>
          ONE LAYER A DAY
        </Txt>
        {/* the chemical trace + day counter */}
        <g opacity={laserOn * (1 - reef)}>
          <rect x={1100} y={160} width={740} height={300} rx={20} fill="rgba(13,7,11,0.7)" stroke="rgba(251,241,228,0.3)" strokeWidth={3} />
          <path
            d={Array.from({ length: 180 })
              .map((_, k) => {
                const x = 1120 + k * 3.9;
                const y = 310 - 90 * Math.max(0, Math.sin(k * 0.55)) * (0.7 + 0.3 * rnd(k)) + 10;
                return `${k === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
              })
              .join(" ")}
            fill="none"
            stroke={CORAL}
            strokeWidth={4}
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1 - ramp(t, T_LASER, 3)}
          />
          <Txt x={1470} y={200} size={30} color="rgba(251,241,228,0.8)">
            DAY · NIGHT · DAY · NIGHT
          </Txt>
          <Txt x={1470} y={540} size={34} color={CREAM} o={ramp(t, T_COUNTED - 0.6, 0.4)}>
            DAYS IN ONE YEAR
          </Txt>
          <text x={1470} y={650} fontFamily={FONT} fontWeight={700} fontSize={150} fill={count >= 366 ? CORAL : CREAM} textAnchor="middle" dominantBaseline="middle" opacity={ramp(t, T_COUNTED - 0.6, 0.4)} style={{ fontVariantNumeric: "tabular-nums" }}>
            {count}
          </text>
        </g>
        {/* reef facts */}
        <g opacity={reef * (1 - bars)}>
          <Txt x={1400} y={250} size={40} color="#bfefff">
            REEF BUILDER · WARM SHALLOW SEAS
          </Txt>
          <Txt x={1400} y={350} size={40} color={CORAL} o={ramp(t, T_DINOS - 0.2, 0.4)}>
            GONE WITH THE DINOSAURS
          </Txt>
          <Txt x={1400} y={450} size={40} color={GOLD} o={ramp(t, T_DIARY - 0.1, 0.4)}>
            LIVED 9+ YEARS · A SHELL DIARY
          </Txt>
          <text x={1400} y={610} fontFamily={FONT} fontWeight={700} fontSize={120} fill={CORAL} textAnchor="middle" dominantBaseline="middle">
            372
          </text>
        </g>
        {/* same year, more (shorter) days */}
        <g opacity={bars}>
          <Txt x={1300} y={170} size={40} color={CREAM}>
            SAME LENGTH OF YEAR
          </Txt>
          {[
            { y: 270, n: 365, label: "TODAY · 365 DAYS × 24 H", c: CREAM },
            { y: 470, n: 372, label: "THEN · 372 DAYS × 23.5 H", c: CORAL },
          ].map((row, j) => (
            <g key={j}>
              <rect x={900} y={row.y} width={820} height={90} rx={10} fill="rgba(251,241,228,0.08)" />
              {Array.from({ length: Math.round(row.n / 6) }).map((_, k) => {
                const n = Math.round(row.n / 6);
                const w = 820 / n;
                const show = j === 0 || ramp(t, T_HALF - 0.3, 1.2) > k / n;
                return show ? <rect key={k} x={900 + k * w + 1} y={row.y + 4} width={w - 2} height={82} rx={2} fill={row.c} opacity={0.85} /> : null;
              })}
              <Txt x={1310} y={row.y + 130} size={34} color={row.c}>
                {row.label}
              </Txt>
            </g>
          ))}
          <Txt x={1310} y={720} size={44} color={GOLD} o={ramp(t, T_FIT - 0.2, 0.4)}>
            SHORTER DAYS → MORE OF THEM FIT
          </Txt>
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

// ================= World 7: same orbit, more spins; days handed back =================
const World7: React.FC<{ t: number }> = ({ t }) => {
  const st = S("climax");
  const orbA = (t - st) * 0.5;
  const EX = 960 + 520 * Math.cos(orbA);
  const EY = 440 + 250 * Math.sin(orbA);
  const moonR = lerp(70, 110, ramp(t, T_STRETCH, 5));
  const mA = (t - st) * 2.2;
  const pay = ramp(t, T_PAY - 0.4, 0.6);
  const back = ramp(t, T_HANDED - 0.1, 1.6);
  const badges = [0, 1, 2].map((k) => ramp(t, T_C_LEAP + 0.5 * k, 0.4));
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 40%, #3a1d2c 0%, ${BG} 65%, #0b0609 100%)` }}>
      <Svg>
        {Array.from({ length: 70 }).map((_, k) => (
          <circle key={k} cx={rnd(k + 31) * 1920} cy={rnd(k + 77) * 840} r={1 + rnd(k + 4) * 1.5} fill="#fff" opacity={0.2 + 0.4 * rnd(k + 8)} />
        ))}
        <g opacity={1 - pay}>
          <ellipse cx={960} cy={440} rx={520} ry={250} fill="none" stroke="rgba(251,241,228,0.35)" strokeWidth={3} strokeDasharray="6 10" />
          <SunDisc x={960} y={440} r={56} />
          <Globe x={EX} y={EY} r={40} rot={-(t - st) * 400} id="w7" />
          <circle cx={EX} cy={EY} r={moonR} fill="none" stroke="rgba(251,241,228,0.2)" strokeWidth={2} strokeDasharray="4 6" />
          <circle cx={EX + moonR * Math.cos(mA)} cy={EY + moonR * Math.sin(mA)} r={12} fill="#d8d2c8" />
          <Txt x={480} y={140} size={56} color={CREAM} o={ramp(t, T_C_SAME - 0.1, 0.4)}>
            SAME ORBIT
          </Txt>
          <Txt x={1440} y={140} size={56} color={CORAL} o={ramp(t, T_C_MORE - 0.1, 0.4)}>
            MORE SPINS
          </Txt>
          <Txt x={EX} y={EY - moonR - 40} size={30} color={GOLD} o={ramp(t, T_STRETCH, 0.4)}>
            MOON DRIFTING OUT
          </Txt>
          {[0, 1, 2].map((k) => {
            const x = 560 + k * 400;
            const lit = t >= T_KEEPUP - 0.4;
            return (
              <g key={k} opacity={badges[k]} transform={`translate(${x} 770)`}>
                <rect x={-180} y={-44} width={360} height={88} rx={44} fill={lit ? GOLD : PLUM} stroke={GOLD} strokeWidth={4} />
                <FixIcon k={k} x={-130} y={0} s={1} color={lit ? INK : CREAM} />
                <text x={20} y={2} fontFamily={FONT} fontWeight={700} fontSize={k === 1 ? 24 : 30} fill={lit ? INK : CREAM} textAnchor="middle" dominantBaseline="middle">
                  {k === 1 ? "DELETED DAYS" : FIX_NAMES[k]}
                </text>
              </g>
            );
          })}
        </g>
        {/* payoff: the torn days fly back into Earth */}
        <g opacity={pay}>
          <Globe x={1300} y={420} r={170} rot={t * 30} id="w7b" />
          {Array.from({ length: 10 }).map((_, k) => {
            const d = k + 5;
            const r = rnd(d * 3.1);
            const sx = 250 + (k % 5) * 130;
            const sy = 300 + Math.floor(k / 5) * 140;
            const p = ramp(back, 0.06 * k, 0.5);
            const x = lerp(sx, 1300, p);
            const y = lerp(sy, 420, p) - Math.sin(p * Math.PI) * 120;
            const s = lerp(1, 0.2, p);
            return (
              <g key={d} transform={`translate(${x} ${y}) rotate(${(r - 0.5) * 40 * (1 - p)}) scale(${s})`} opacity={1 - ramp(p, 0.85, 0.15)}>
                <rect x={-55} y={-48} width={110} height={96} rx={10} fill="#fff1e2" stroke={CORAL} strokeWidth={3} />
                <text fontFamily={FONT} fontWeight={700} fontSize={46} fill={CORAL} textAnchor="middle" dominantBaseline="middle">
                  {d}
                </text>
              </g>
            );
          })}
          <Txt x={560} y={140} size={44} color={CREAM} o={ramp(t, T_PAY, 0.4)}>
            10 DAYS DIDN'T VANISH
          </Txt>
          <Txt x={960} y={720} size={52} color={GOLD} o={ramp(t, T_HANDED + 0.3, 0.5)}>
            WE HANDED THEM BACK TO EARTH
          </Txt>
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

const WORLDS: React.FC<{ t: number }>[] = [World0, World1, World2, World3, World4, World5, World6, World7];

// ---------- HUD ----------
const QUESTIONS: [string, string, () => number][] = [
  ["q1", "WHAT IS A YEAR, REALLY?", () => S("lap") + 0.3],
  ["q2", "HOW DO YOU FIX A QUARTER DAY?", () => S("caesar") + 0.4],
  ["q3", "HOW DO YOU PULL SPRING BACK?", () => S("gregory") + 0.4],
  ["q4", "A MINUTE WITH 61 SECONDS?", () => S("atomic") + 0.3],
  ["q5", "WHAT IS BRAKING THE EARTH?", () => T_LOOK + 0.5],
  ["q6", "WHAT DID THAT DO TO A YEAR?", () => S("clam") + 0.4],
];

const Question: React.FC<{ t: number; id: string; n: number; text: string; until: number }> = ({ t, id, n, text, until }) => {
  const o = win(t, S(id) - 0.1, until, 0.4);
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 1080, background: `rgba(13,7,11,${0.55 * o})` }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 330, textAlign: "center", opacity: o, fontFamily: FONT }}>
        <div style={{ fontWeight: 700, fontSize: 34, letterSpacing: 8, color: CORAL }}>CHAPTER {n}</div>
        <div
          style={{
            fontWeight: 700,
            fontSize: 92,
            lineHeight: 1.05,
            letterSpacing: -2,
            color: "#fff",
            marginTop: 12,
            transform: `scale(${0.92 + 0.08 * o})`,
            textShadow: "0 8px 40px rgba(0,0,0,0.9)",
          }}
        >
          {text}
        </div>
      </div>
    </div>
  );
};

const Meter: React.FC<{ t: number }> = ({ t }) => {
  const { fps } = useVideoConfig();
  const n = FIX_AT.filter((x) => t >= x).length;
  const o = ramp(t, T_THREE, 0.5) * (1 - ramp(t, S("climax") - 0.6, 0.5));
  if (o <= 0) return null;
  const errText = t < T_EARLY ? "" : t < T_ELEVEN ? "~5 H 49 M" : t < T_UNDER ? "11 MIN" : "< 30 S";
  const errColor = t < T_ELEVEN ? CORAL : t < T_UNDER ? GOLD : LEAF;
  const errO = t < T_EARLY ? 0 : 1 - ramp(t, S("q4") - 0.6, 0.4);
  return (
    <div style={{ position: "absolute", right: 64, top: 40, opacity: o, fontFamily: FONT, display: "flex", flexDirection: "row-reverse", alignItems: "center", gap: 12 }}>
      <div
        style={{
          background: "rgba(13,7,11,0.78)",
          border: `3px solid rgba(255,200,87,0.6)`,
          borderRadius: 18,
          padding: "10px 18px",
          display: "flex",
          alignItems: "center",
          gap: 14,
        }}
      >
        <div style={{ fontWeight: 700, fontSize: 26, letterSpacing: 4, color: CREAM }}>FIXES</div>
        <div style={{ fontWeight: 700, fontSize: 40, color: GOLD, minWidth: 64 }}>{n}/3</div>
        {[0, 1, 2].map((i) => {
          const s = spring({ frame: Math.round((t - FIX_AT[i]) * fps), fps, config: { damping: 10, stiffness: 180 } });
          const done = t >= FIX_AT[i];
          return (
            <div
              key={i}
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: done ? GOLD : "rgba(255,255,255,0.08)",
                border: `2px solid ${done ? GOLD : "rgba(251,241,228,0.35)"}`,
                transform: `scale(${done ? 0.7 + 0.3 * Math.min(1.2, s) : 1})`,
              }}
            >
              <svg width={36} height={36} viewBox="-30 -30 60 60">
                <FixIcon k={i} x={0} y={0} s={0.85} color={done ? INK : "rgba(251,241,228,0.6)"} />
              </svg>
            </div>
          );
        })}
      </div>
      {errO > 0 && errText && (
        <div style={{ opacity: errO, background: "rgba(13,7,11,0.78)", border: "3px solid rgba(251,241,228,0.25)", borderRadius: 18, padding: "12px 16px", display: "flex", gap: 12, alignItems: "baseline" }}>
          <div style={{ fontWeight: 700, fontSize: 22, letterSpacing: 3, color: "rgba(251,241,228,0.8)" }}>ERROR / YEAR</div>
          <div style={{ fontWeight: 700, fontSize: 32, color: errColor }}>{errText}</div>
        </div>
      )}
    </div>
  );
};

export const LeapDayLong: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const camX = WORLD_STARTS.slice(1).reduce((acc, st) => acc + 1920 * ramp(t, st - 0.7, 1.3), 0);
  const camI = camX / 1920;
  const chapter = Math.min(6, Math.max(0, WORLD_STARTS.filter((st) => t >= st - 0.7).length - 1));
  const chapterNames = ["", "WHAT A YEAR IS", "CAESAR'S LEAP DAY", "THE VANISHED DAYS", "THE LEAP SECOND", "THE MOON'S BRAKE", "A YEAR OF 372 DAYS"];
  return (
    <AbsoluteFill style={{ backgroundColor: BG, overflow: "hidden" }}>
      <Audio src={staticFile("leap-day-long/narration.wav")} />
      <Audio src={staticFile("leap-day-long/bed.wav")} volume={0.6} />
      {WORLDS.map((Wd, i) => {
        if (Math.abs(camI - i) >= 1) return null;
        const st = WORLD_STARTS[i];
        const en = WORLD_STARTS[i + 1] ?? timeline.duration;
        const push = 1 + 0.04 * interpolate(t, [st, en], [0, 1], clamp);
        return (
          <AbsoluteFill key={i} style={{ transform: `translateX(${i * 1920 - camX}px)` }}>
            <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: "50% 45%" }}>
              <Wd t={t} />
            </AbsoluteFill>
          </AbsoluteFill>
        );
      })}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.45) 100%)", pointerEvents: "none" }} />
      {QUESTIONS.map(([id, text, until], i) => (
        <Question key={id} t={t} id={id} n={i + 1} text={text} until={until()} />
      ))}
      <div
        style={{
          position: "absolute",
          left: 64,
          top: 40,
          fontFamily: FONT,
          fontWeight: 700,
          fontSize: 24,
          letterSpacing: 4,
          color: "rgba(255,255,255,0.6)",
          opacity: t > S("q1") - 0.7 && t < S("climax") ? 1 : 0,
          textShadow: "0 2px 8px rgba(0,0,0,0.9)",
        }}
      >
        SIMPLIFIED · NOT TO SCALE
        {chapter > 0 && <div style={{ marginTop: 8, color: "rgba(251,241,228,0.85)" }}>{`${chapter} / 6 · ${chapterNames[chapter]}`}</div>}
      </div>
      <Meter t={t} />
      <SeriesOutro name="Why It Happens" next={21} accent={CORAL} seconds={3} top={790} />
      <Captions lines={timeline.lines} top={880} accent={CORAL} />
    </AbsoluteFill>
  );
};
