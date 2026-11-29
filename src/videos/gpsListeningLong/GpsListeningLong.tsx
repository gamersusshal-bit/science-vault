import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/gps-listening-long/timeline.json";

/**
 * Weekly long video (1920x1080): "How GPS Really Finds You: Four Clocks, Einstein and Your Phone".
 * Seven worlds laid side by side on one strip; the camera pans from world to world at each chapter:
 * 0 orbit cold open, 1 one satellite's broadcast, 2 the ring map (why four), 3 relativity clocks,
 * 4 the city (multipath, atmosphere, assisted GPS), 5 the globe of systems and the world's clock,
 * 6 the finale back in orbit. All timing comes from the narration timeline.
 */

const timeline = timelineJson as { duration: number; lines: Line[] };
const L = (id: string) => timeline.lines.find((l) => l.id === id)!;
const S = (id: string) => L(id).start;
const E = (id: string) => L(id).end;
const W = (id: string, startsWith: string) => {
  const w = L(id).words.find((x) => x.text.toLowerCase().replace(/[^a-z0-9']/g, "").startsWith(startsWith));
  if (!w) throw new Error(`word ${startsWith} not in ${id}`);
  return w.start;
};

// ---------- Palette: violet night, lime accent ----------
const LIME = "#c6ff4f";
const SIG = "#8fd3ff";
const RED = "#ff5a6e";
const GOLD = "#ffc94d";
const VIOLET = "#9b7bff";
const PINK = "#ff8fd0";
const INK = "#0b0820";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, d = 0.5) => interpolate(t, [a, a + d], [0, 1], { ...clamp, easing: ease });
const win = (t: number, a: number, b: number, f = 0.35) =>
  b - a < 2 * f ? 0 : interpolate(t, [a, a + f, b - f, b], [0, 1, 1, 0], clamp);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
type P = { x: number; y: number };
const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);
const along = (a: P, b: P, k: number): P => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k) });

// ---------- Beats ----------
const T_FOUND = W("hook", "found");
const T_NEVER = W("hook", "never");
const T_METER = S("meter");
const T_WHOLE = W("meter", "whole");
const T_FIVE = W("meter", "five");
const T_PROMISE = S("promise");
const T_EIN = W("promise", "einstein");
const T_BANK = W("promise", "bank");
const T_MOBILE = W("promise", "mobile");
const T_POWER = W("promise", "power");

const CH = ["q1", "q2", "q3", "q4", "q5", "climax"].map(S);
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
}> = ({ x, y, o = 1, size = 36, color = "#fff", anchor = "middle", weight = 700, spacing = 3, children }) =>
  o <= 0 ? null : (
    <text
      x={x}
      y={y}
      opacity={o}
      fontFamily={FONT}
      fontWeight={weight}
      fontSize={size}
      letterSpacing={spacing}
      fill={color}
      textAnchor={anchor}
      dominantBaseline="middle"
      style={{ paintOrder: "stroke", stroke: "rgba(6,4,20,0.85)", strokeWidth: size / 7 }}
    >
      {children}
    </text>
  );

const Sat: React.FC<{ x: number; y: number; s?: number; color?: string; glow?: number; label?: string }> = ({
  x,
  y,
  s = 1,
  color = LIME,
  glow = 0,
  label,
}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {glow > 0 && <circle r={70} fill={color} opacity={0.18 * glow} />}
    <rect x={-70} y={-12} width={44} height={24} rx={3} fill="#3a4cc0" stroke="#9fb0ff" strokeWidth={2} />
    <rect x={26} y={-12} width={44} height={24} rx={3} fill="#3a4cc0" stroke="#9fb0ff" strokeWidth={2} />
    <line x1={-26} y1={0} x2={26} y2={0} stroke="#cfd6ff" strokeWidth={3} />
    <rect x={-20} y={-22} width={40} height={44} rx={6} fill="#e9e6ff" stroke={color} strokeWidth={3} />
    <circle cx={0} cy={0} r={11} fill={INK} stroke={color} strokeWidth={2.5} />
    <line x1={0} y1={0} x2={0} y2={-8} stroke={color} strokeWidth={2.5} />
    <line x1={0} y1={0} x2={6} y2={3} stroke={color} strokeWidth={2.5} />
    {label && (
      <text y={50} fontFamily={FONT} fontWeight={700} fontSize={26} letterSpacing={3} fill={color} textAnchor="middle">
        {label}
      </text>
    )}
  </g>
);

const Phone: React.FC<{ x: number; y: number; s?: number; lit?: number }> = ({ x, y, s = 1, lit = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {lit > 0 && <circle r={60} fill={LIME} opacity={0.25 * lit} />}
    <rect x={-20} y={-36} width={40} height={72} rx={8} fill="#15122e" stroke="#fff" strokeWidth={3} />
    <rect x={-14} y={-28} width={28} height={52} rx={3} fill={lit > 0.5 ? "#2a3d1a" : "#24204a"} />
    <circle cx={0} cy={-4} r={6} fill={LIME} opacity={0.4 + 0.6 * lit} />
  </g>
);

const Pin: React.FC<{ x: number; y: number; s?: number; color?: string }> = ({ x, y, s = 1, color = LIME }) =>
  s <= 0 ? null : (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M 0 0 C -10 -18 -26 -30 -26 -48 A 26 26 0 1 1 26 -48 C 26 -30 10 -18 0 0 Z" fill={color} stroke={INK} strokeWidth={3} />
      <circle cx={0} cy={-48} r={10} fill={INK} />
    </g>
  );

/** Pulses travelling from a to b, one every `period` seconds, from `from` until `until`. */
const Pulses: React.FC<{ a: P; b: P; t: number; from: number; until?: number; period?: number; trip?: number; color?: string; r?: number }> = ({
  a,
  b,
  t,
  from,
  until = 1e9,
  period = 1.1,
  trip = 1.0,
  color = SIG,
  r = 9,
}) => {
  if (t < from) return null;
  const out: React.ReactNode[] = [];
  for (let i = 0; i < 400; i++) {
    const st = from + i * period;
    if (st > t || st > until) break;
    const k = (t - st) / trip;
    if (k > 1) continue;
    const p = along(a, b, k);
    out.push(<circle key={i} cx={p.x} cy={p.y} r={r} fill={color} opacity={1 - 0.3 * k} />);
  }
  return <g>{out}</g>;
};

const Chip: React.FC<{ x: number; y: number; o: number; color?: string; children: React.ReactNode; size?: number }> = ({
  x,
  y,
  o,
  color = LIME,
  children,
  size = 34,
}) =>
  o <= 0 ? null : (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        opacity: o,
        transform: `translateX(${(1 - o) * -30}px)`,
        fontFamily: FONT,
        fontWeight: 700,
        fontSize: size,
        letterSpacing: 4,
        color: INK,
        background: color,
        padding: "8px 22px",
        borderRadius: 30,
        whiteSpace: "nowrap",
        boxShadow: "0 6px 20px rgba(0,0,0,0.5)",
      }}
    >
      {children}
    </div>
  );

/** Chapter question card: big text at the top of a world as its question line is spoken. */
const Question: React.FC<{ t: number; id: string; n: number; text: React.ReactNode; until: number }> = ({ t, id, n, text, until }) => {
  const o = win(t, S(id) - 0.1, until, 0.4);
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 300, textAlign: "center", opacity: o, fontFamily: FONT }}>
      <div style={{ fontWeight: 700, fontSize: 34, letterSpacing: 8, color: LIME }}>CHAPTER {n}</div>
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
  );
};

const Stars: React.FC<{ seed: number; n?: number; o?: number }> = ({ seed, n = 90, o = 1 }) => (
  <g opacity={o}>
    {Array.from({ length: n }, (_, i) => {
      const a = Math.sin(seed * 91.7 + i * 12.9898) * 43758.5453;
      const b = Math.sin(seed * 37.1 + i * 78.233) * 12345.678;
      const x = (a - Math.floor(a)) * 1920;
      const y = (b - Math.floor(b)) * 1080;
      return <circle key={i} cx={x} cy={y} r={i % 7 === 0 ? 2.2 : 1.2} fill="#fff" opacity={0.25 + ((i * 37) % 60) / 100} />;
    })}
  </g>
);

const fmtKm = (m: number) =>
  m >= 1000 ? `${Math.round(m / 1000).toLocaleString("en-US")} KM` : `${m >= 20 ? Math.round(m / 10) * 10 : Math.round(m)} M`;

/** Log meter: whole planet (12,742 km) down to the 5 m target. */
const ErrorMeter: React.FC<{ x: number; y: number; o: number; meters: number; target: number; t: number }> = ({ x, y, o, meters, target }) => {
  if (o <= 0) return null;
  const k = (Math.log10(12742000) - Math.log10(Math.max(5, meters))) / (Math.log10(12742000) - Math.log10(5));
  const done = meters <= 5.5;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: 640, opacity: o, fontFamily: FONT }}>
      <div style={{ fontWeight: 700, fontSize: 30, letterSpacing: 6, color: "rgba(255,255,255,0.75)" }}>HOW WRONG IS YOUR DOT?</div>
      <div style={{ fontWeight: 700, fontSize: 92, color: done ? LIME : RED, letterSpacing: -2, fontVariantNumeric: "tabular-nums", lineHeight: 1.05 }}>
        {done ? "≈ 5 M" : fmtKm(meters)}
      </div>
      <div style={{ position: "relative", height: 26, borderRadius: 13, background: "rgba(255,255,255,0.12)", marginTop: 8 }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${100 * (1 - k)}%`, borderRadius: 13, background: done ? LIME : RED }} />
        <div style={{ position: "absolute", right: -4, top: -12, width: 8, height: 50, background: LIME, opacity: target }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 10, fontWeight: 700, fontSize: 26, letterSpacing: 3 }}>
        <span style={{ color: "rgba(255,255,255,0.7)" }}>WHOLE PLANET</span>
        <span style={{ color: LIME, opacity: target }}>TARGET ≈ 5 M</span>
      </div>
    </div>
  );
};

// =====================================================================
// World 0: cold open in orbit
// =====================================================================
const SATS0: P[] = [
  { x: 760, y: 150 },
  { x: 1120, y: 110 },
  { x: 1450, y: 200 },
  { x: 1740, y: 330 },
];
const PH0: P = { x: 1180, y: 690 };

const EarthCurve: React.FC<{ cx: number; cy: number; r: number; t: number }> = ({ cx, cy, r, t }) => (
  <g>
    <defs>
      <radialGradient id="earthG" cx="50%" cy="0%" r="80%">
        <stop offset="0%" stopColor="#2a3a8a" />
        <stop offset="45%" stopColor="#141a4a" />
        <stop offset="100%" stopColor="#070820" />
      </radialGradient>
    </defs>
    <circle cx={cx} cy={cy} r={r + 40} fill="#6d7dff" opacity={0.12} />
    <circle cx={cx} cy={cy} r={r + 14} fill="#8fa0ff" opacity={0.16} />
    <circle cx={cx} cy={cy} r={r} fill="url(#earthG)" />
    {Array.from({ length: 70 }, (_, i) => {
      const a = -Math.PI / 2 + (((i * 0.6180339) % 1) - 0.5) * 1.1;
      const rr = r - 18 - ((i * 53) % 140);
      const x = cx + rr * Math.cos(a);
      const y = cy + rr * Math.sin(a);
      return <circle key={i} cx={x} cy={y} r={2 + (i % 3)} fill={GOLD} opacity={0.35 + 0.35 * Math.sin(t * 2 + i)} />;
    })}
  </g>
);

const World0: React.FC<{ t: number }> = ({ t }) => {
  const drift = (i: number) => ({ x: SATS0[i].x + 14 * Math.sin(t * 0.3 + i), y: SATS0[i].y + 6 * Math.cos(t * 0.25 + i) });
  const found = ramp(t, T_FOUND, 0.4);
  const circleR = lerp(1300, 900, ramp(t, T_WHOLE, 0.8)) - 60 * Math.sin(Math.max(0, t - T_FIVE) * 3) * ramp(t, T_FIVE, 0.3);
  const hookO = win(t, -1, T_METER + 0.2, 0.3);
  return (
    <svg width={1920} height={1080}>
      <Stars seed={1} />
      <EarthCurve cx={1100} cy={2400} r={1712} t={t} />
      {/* Error circle around the phone */}
      <circle cx={PH0.x} cy={PH0.y} r={circleR} fill={RED} opacity={0.07 * ramp(t, T_METER - 0.3, 0.6)} />
      <circle
        cx={PH0.x}
        cy={PH0.y}
        r={circleR}
        fill="none"
        stroke={RED}
        strokeWidth={5}
        strokeDasharray="18 14"
        opacity={ramp(t, T_METER - 0.3, 0.6)}
      />
      {SATS0.map((_, i) => {
        const p = drift(i);
        return (
          <g key={i}>
            <line x1={p.x} y1={p.y} x2={PH0.x} y2={PH0.y} stroke={SIG} strokeWidth={2} strokeDasharray="4 10" opacity={0.5} />
            <Pulses a={p} b={PH0} t={t} from={0.1 + i * 0.22} period={1.0} trip={0.9} />
            <Sat x={p.x} y={p.y} s={1.05} glow={found} />
          </g>
        );
      })}
      <circle cx={PH0.x} cy={PH0.y} r={30 + 120 * found} fill="none" stroke={LIME} strokeWidth={4} opacity={found * (1 - ramp(t, T_FOUND + 0.4, 0.8))} />
      <Phone x={PH0.x} y={PH0.y + 30} s={1.1} lit={found} />
      <Pin x={PH0.x} y={PH0.y - 20} s={spring({ frame: Math.round((t - T_FOUND) * 30), fps: 30, config: { damping: 11 } }) * (t > T_FOUND ? 1 : 0)} />
      {/* Hook title */}
      {hookO > 0 && (
        <g opacity={hookO}>
          <Txt x={420} y={420} size={90} anchor="middle" spacing={-1}>
            FOUR CLOCKS.
          </Txt>
          <Txt x={420} y={520} size={90} anchor="middle" spacing={-1} color={LIME}>
            ONE PHONE.
          </Txt>
          <Txt x={420} y={620} size={50} anchor="middle" o={ramp(t, T_NEVER, 0.4)} color={SIG}>
            ZERO WORDS SENT
          </Txt>
        </g>
      )}
      <Txt x={PH0.x} y={PH0.y - 330} o={win(t, T_WHOLE, T_PROMISE + 0.5)} size={36} color={RED}>
        YOU ARE SOMEWHERE IN HERE
      </Txt>
    </svg>
  );
};

const World0Html: React.FC<{ t: number }> = ({ t }) => (
  <>
    <ErrorMeter x={80} y={70} o={win(t, T_METER, S("q1") - 0.3)} meters={12742000} target={ramp(t, T_FIVE, 0.4)} t={t} />
    <Chip x={80} y={360} o={ramp(t, T_EIN, 0.4) * win(t, T_PROMISE, S("q1"))} color={VIOLET}>
      EINSTEIN
    </Chip>
    <Chip x={80} y={440} o={ramp(t, T_BANK, 0.4) * win(t, T_PROMISE, S("q1"))} color={GOLD}>
      YOUR BANK
    </Chip>
    <Chip x={80} y={520} o={ramp(t, T_MOBILE, 0.4) * win(t, T_PROMISE, S("q1"))} color={SIG}>
      MOBILE NETWORK
    </Chip>
    <Chip x={80} y={600} o={ramp(t, T_POWER, 0.4) * win(t, T_PROMISE, S("q1"))} color={PINK}>
      POWER GRID
    </Chip>
  </>
);

// =====================================================================
// World 1: one satellite, one broadcast
// =====================================================================
const SAT1: P = { x: 330, y: 190 };
const PH1: P = { x: 1500, y: 720 };
const D1 = dist(SAT1, PH1);

const World1: React.FC<{ t: number }> = ({ t }) => {
  const orbitO = win(t, S("orbit") - 0.2, E("orbit") + 0.6);
  const bc = W("broadcast", "broadcasts");
  const travel = S("travel");
  const travelK = interpolate(t, [travel, W("travel", "arrive") + 0.3], [0, 1], clamp);
  const sphere = S("sphere");
  const ringK = ramp(t, sphere, 1.2);
  const showLoopPackets = t >= bc && t < travel - 0.2;
  const pk = (k: number) => along(SAT1, PH1, k);
  return (
    <svg width={1920} height={1080}>
      <defs>
        <linearGradient id="sky1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0b0820" />
          <stop offset="100%" stopColor="#2a1660" />
        </linearGradient>
      </defs>
      <rect width={1920} height={1080} fill="url(#sky1)" />
      <Stars seed={2} n={60} o={0.7} />
      {/* ground */}
      <path d="M 0 790 Q 960 740 1920 790 L 1920 1080 L 0 1080 Z" fill="#120e2c" stroke="#5a4bb0" strokeWidth={3} />
      {/* orbit arc */}
      <path d={`M -100 360 Q 600 20 2000 120`} stroke="rgba(198,255,79,0.25)" strokeWidth={3} strokeDasharray="10 12" fill="none" />
      {/* beam */}
      <line x1={SAT1.x} y1={SAT1.y} x2={PH1.x} y2={PH1.y} stroke={SIG} strokeWidth={3} strokeDasharray="6 10" opacity={0.6 * ramp(t, bc - 0.5, 0.5)} />
      {/* range shell */}
      {ringK > 0 && (
        <g>
          <circle cx={SAT1.x} cy={SAT1.y} r={D1} fill="none" stroke={LIME} strokeWidth={6} strokeDasharray={`${ringK * 7200} 9000`} />
          <circle cx={SAT1.x} cy={SAT1.y} r={D1} fill={LIME} opacity={0.04 * ringK} />
          {[0.12, 0.3, 0.52, 0.7].map((a, i) => {
            const ang = a * Math.PI;
            const x = SAT1.x + D1 * Math.cos(ang - 0.2);
            const y = SAT1.y + D1 * Math.sin(ang - 0.2);
            return y < 860 && x < 1880 ? <Txt key={i} x={x} y={y} size={48} color={LIME} o={ramp(t, sphere + 0.8 + i * 0.25, 0.3)}>?</Txt> : null;
          })}
          <Txt x={1110} y={470} size={40} color={LIME} o={ramp(t, W("sphere", "shell"), 0.4)}>
            YOU ARE SOMEWHERE ON THIS SHELL
          </Txt>
        </g>
      )}
      {/* loop packets */}
      {showLoopPackets &&
        [0, 1, 2].map((i) => {
          const k = (((t - bc) / 2.4 + i / 3) % 1 + 1) % 1;
          const p = pk(k);
          return (
            <g key={i} transform={`translate(${p.x} ${p.y})`}>
              <rect x={-92} y={-30} width={184} height={60} rx={12} fill={INK} stroke={SIG} strokeWidth={3} />
              <text y={-6} fontFamily={FONT} fontWeight={700} fontSize={20} fill={SIG} textAnchor="middle" letterSpacing={2}>
                TIME 12:00:00.000
              </text>
              <text y={18} fontFamily={FONT} fontWeight={700} fontSize={20} fill={LIME} textAnchor="middle" letterSpacing={2}>
                I AM HERE
              </text>
            </g>
          );
        })}
      {/* the one slow packet of the "travel" line */}
      {t >= travel - 0.2 && t < E("travel") + 0.6 && (
        <g transform={`translate(${pk(travelK).x} ${pk(travelK).y})`}>
          <rect x={-92} y={-30} width={184} height={60} rx={12} fill={INK} stroke={GOLD} strokeWidth={4} />
          <text y={-6} fontFamily={FONT} fontWeight={700} fontSize={20} fill={GOLD} textAnchor="middle" letterSpacing={2}>
            SENT 12:00:00.000
          </text>
          <text y={18} fontFamily={FONT} fontWeight={700} fontSize={20} fill={LIME} textAnchor="middle" letterSpacing={2}>
            I AM HERE
          </text>
        </g>
      )}
      <Sat x={SAT1.x} y={SAT1.y} s={1.7} glow={ramp(t, bc, 0.4)} />
      <Phone x={PH1.x} y={PH1.y} s={1.4} lit={travelK >= 1 ? 1 : 0} />
      {/* orbit inset: globe with orbit, twice a day */}
      {orbitO > 0 && (
        <g opacity={orbitO} transform="translate(1540 330)">
          <circle r={170} fill="rgba(11,8,32,0.85)" stroke="rgba(255,255,255,0.2)" strokeWidth={2} />
          <circle r={58} fill="#25307a" stroke="#8fa0ff" strokeWidth={2} />
          <ellipse rx={140} ry={60} fill="none" stroke={LIME} strokeWidth={2.5} strokeDasharray="6 6" transform="rotate(-25)" />
          <ellipse rx={140} ry={60} fill="none" stroke={LIME} strokeWidth={2.5} strokeDasharray="6 6" transform="rotate(35)" opacity={0.6} />
          {[0, 1].map((j) => {
            const a = (t - S("orbit")) * 1.6 + j * Math.PI;
            const rot = j ? 35 : -25;
            const x0 = 140 * Math.cos(a);
            const y0 = 60 * Math.sin(a);
            const r = (rot * Math.PI) / 180;
            return <circle key={j} cx={x0 * Math.cos(r) - y0 * Math.sin(r)} cy={x0 * Math.sin(r) + y0 * Math.cos(r)} r={9} fill={LIME} />;
          })}
          <Txt x={0} y={-200} size={32} color="#fff" o={ramp(t, W("orbit", "two"), 0.4)}>
            24+ SATELLITES
          </Txt>
          <Txt x={0} y={210} size={30} color={LIME} o={ramp(t, W("orbit", "twice"), 0.4)}>
            TWICE A DAY
          </Txt>
          <Txt x={0} y={252} size={30} color={SIG} o={ramp(t, W("orbit", "twenty"), 0.4)}>
            ≈ 20,200 KM UP
          </Txt>
        </g>
      )}
      {/* satellite clock */}
      <Txt x={90} y={95} anchor="start" size={30} color={GOLD} o={ramp(t, W("broadcast", "atomic"), 0.4) * (1 - ramp(t, sphere, 0.5))}>
        {`ATOMIC CLOCK ${(12 + ((t * 1000) % 1000) / 1e6).toFixed(6).replace("12.", "12:00:00.")}`}
      </Txt>
      {/* "two things" */}
      <Txt x={960} y={150} size={44} color={SIG} o={win(t, W("broadcast", "time"), S("nomap") + 0.2)}>
        THE EXACT TIME
      </Txt>
      <Txt x={960} y={210} size={44} color={LIME} o={win(t, W("broadcast", "where"), S("nomap") + 0.2)}>
        + WHERE IT IS
      </Txt>
    </svg>
  );
};

const NoMapCard: React.FC<{ x: number; o: number; slash: number; label: string; icon: React.ReactNode }> = ({ x, o, slash, label, icon }) =>
  o <= 0 ? null : (
    <g opacity={o} transform={`translate(${x} 330)`}>
      <rect x={-110} y={-90} width={220} height={180} rx={20} fill="rgba(11,8,32,0.9)" stroke="#fff" strokeWidth={3} />
      {icon}
      <line x1={-90} y1={70} x2={90} y2={-70} stroke={RED} strokeWidth={10} strokeLinecap="round" strokeDasharray={`${slash * 230} 300`} />
      <Txt x={0} y={130} size={32} color="#fff">
        {label}
      </Txt>
    </g>
  );

const World1Overlay: React.FC<{ t: number }> = ({ t }) => {
  const nm = S("nomap");
  const o = win(t, nm - 0.1, W("nomap", "just") + 0.3);
  const travel = S("travel");
  const travelK = interpolate(t, [travel, W("travel", "arrive") + 0.3], [0, 1], clamp);
  const dO = win(t, W("distance", "compares") - 0.2, S("sphere") + 0.3);
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
      <NoMapCard
        x={700}
        o={o}
        slash={ramp(t, W("nomap", "maps"), 0.3)}
        label="MAPS"
        icon={<path d="M -60 -50 L -20 -60 L 20 -45 L 60 -55 L 60 45 L 20 55 L -20 40 L -60 50 Z" fill="none" stroke={SIG} strokeWidth={5} />}
      />
      <NoMapCard
        x={960}
        o={o}
        slash={ramp(t, W("nomap", "pictures"), 0.3)}
        label="PICTURES"
        icon={
          <g>
            <rect x={-60} y={-45} width={120} height={90} rx={8} fill="none" stroke={SIG} strokeWidth={5} />
            <path d="M -50 35 L -15 -5 L 10 20 L 25 5 L 50 35" fill="none" stroke={SIG} strokeWidth={5} />
          </g>
        }
      />
      <NoMapCard
        x={1220}
        o={o}
        slash={ramp(t, W("nomap", "nothing"), 0.3)}
        label="YOU"
        icon={
          <g>
            <circle cx={0} cy={-25} r={22} fill="none" stroke={SIG} strokeWidth={5} />
            <path d="M -45 50 Q 0 -10 45 50" fill="none" stroke={SIG} strokeWidth={5} />
          </g>
        }
      />
      {/* stopwatch for the slow packet */}
      {t > travel - 0.2 && t < E("distance") + 0.3 && (
        <g>
          <rect x={760} y={60} width={400} height={120} rx={20} fill="rgba(11,8,32,0.9)" stroke={GOLD} strokeWidth={3} />
          <Txt x={960} y={92} size={26} color="rgba(255,255,255,0.75)">
            TRAVEL TIME
          </Txt>
          <Txt x={960} y={142} size={56} color={GOLD}>
            {`${(0.067 * travelK).toFixed(3)} S`}
          </Txt>
          <Txt x={960} y={215} size={34} color="#fff" o={ramp(t, W("travel", "fifteenth"), 0.4)}>
            ≈ 1/15 OF A SECOND · SLOWED DOWN
          </Txt>
        </g>
      )}
      {dO > 0 && (
        <g opacity={dO}>
          <rect x={1080} y={300} width={760} height={300} rx={22} fill="rgba(11,8,32,0.92)" stroke={LIME} strokeWidth={3} />
          <Txt x={1120} y={350} anchor="start" size={34} color={GOLD}>
            SENT 12:00:00.000
          </Txt>
          <Txt x={1120} y={405} anchor="start" size={34} color={SIG} o={ramp(t, W("distance", "own"), 0.3)}>
            HEARD 12:00:00.067
          </Txt>
          <Txt x={1120} y={470} anchor="start" size={34} color="#fff" o={ramp(t, W("distance", "delay"), 0.3)}>
            0.067 S × SPEED OF LIGHT
          </Txt>
          <Txt x={1120} y={540} anchor="start" size={52} color={LIME} o={ramp(t, W("distance", "distance"), 0.3)}>
            = 20,200 KM AWAY
          </Txt>
        </g>
      )}
    </svg>
  );
};

// =====================================================================
// World 2: the ring map, why four
// =====================================================================
const PH2: P = { x: 960, y: 520 };
const SATS2: P[] = [
  { x: 260, y: 330 },
  { x: 1660, y: 300 },
  { x: 1640, y: 760 },
  { x: 290, y: 770 },
];
const R2 = SATS2.map((s) => dist(s, PH2));
// Reflection of the phone across the line through satellites A and B: the "other" crossing point.
const MIRROR = (() => {
  const [a, b] = SATS2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const k = ((PH2.x - a.x) * dx + (PH2.y - a.y) * dy) / (dx * dx + dy * dy);
  const f = { x: a.x + k * dx, y: a.y + k * dy };
  return { x: 2 * f.x - PH2.x, y: 2 * f.y - PH2.y };
})();
const BIAS2 = 120;

const World2: React.FC<{ t: number }> = ({ t }) => {
  const cross = S("cross");
  const tSecond = W("cross", "second");
  const tThird = W("cross", "third");
  const quartz = S("quartz");
  const miss = S("miss");
  const snapT = W("snap", "snap");
  const ringO = [ramp(t, cross, 0.6), ramp(t, tSecond, 0.6), ramp(t, tThird, 0.6), ramp(t, W("unknown", "four"), 0.6)];
  const bias = BIAS2 * ramp(t, miss - 0.2, 1.6) * (1 - ramp(t, snapT, 1.1));
  const shown = (i: number) => ringO[i] > 0 || (i === 3 && t > miss);
  const ring3 = Math.max(ringO[3], ramp(t, miss, 0.6));
  const found = ramp(t, snapT + 1.0, 0.4);
  const twoPts = win(t, tSecond + 0.6, quartz, 0.3);
  return (
    <svg width={1920} height={1080}>
      <rect width={1920} height={1080} fill="#0e0a26" />
      {Array.from({ length: 25 }, (_, i) => (
        <line key={`v${i}`} x1={i * 80} y1={0} x2={i * 80} y2={1080} stroke="rgba(155,123,255,0.12)" strokeWidth={2} />
      ))}
      {Array.from({ length: 14 }, (_, i) => (
        <line key={`h${i}`} x1={0} y1={i * 80} x2={1920} y2={i * 80} stroke="rgba(155,123,255,0.12)" strokeWidth={2} />
      ))}
      {SATS2.map((s, i) => {
        const o = i === 3 ? ring3 : ringO[i];
        if (!shown(i) || o <= 0) return null;
        const col = bias > 4 ? RED : LIME;
        return (
          <g key={i}>
            <circle cx={s.x} cy={s.y} r={R2[i] + bias} fill="none" stroke={col} strokeWidth={5} opacity={o * 0.9} strokeDasharray={bias > 4 ? "16 10" : undefined} />
          </g>
        );
      })}
      {/* "ring" of two shells: shown as the edge-on ellipse through the two crossing points */}
      {twoPts > 0 && (
        <g opacity={twoPts}>
          <ellipse
            cx={(PH2.x + MIRROR.x) / 2}
            cy={(PH2.y + MIRROR.y) / 2}
            rx={60}
            ry={dist(PH2, MIRROR) / 2}
            fill="none"
            stroke={GOLD}
            strokeWidth={4}
            strokeDasharray="8 8"
            opacity={1 - ramp(t, tThird, 0.5)}
          />
          <circle cx={MIRROR.x} cy={MIRROR.y} r={16} fill={GOLD} opacity={ramp(t, tThird + 0.4, 0.4)} />
          <circle cx={PH2.x} cy={PH2.y} r={16} fill={GOLD} opacity={ramp(t, tThird + 0.4, 0.4)} />
          <Txt x={MIRROR.x + 30} y={MIRROR.y} anchor="start" size={34} color={GOLD} o={ramp(t, W("cross", "space"), 0.4)}>
            ✕ OUT IN SPACE
          </Txt>
          <Txt x={(PH2.x + MIRROR.x) / 2 + 80} y={(PH2.y + MIRROR.y) / 2} anchor="start" size={32} color={GOLD} o={1 - ramp(t, tThird, 0.5)}>
            A RING (EDGE ON)
          </Txt>
        </g>
      )}
      {/* miss: the tangle where the swollen rings fail to meet */}
      {bias > 4 && (
        <g>
          <circle cx={PH2.x} cy={PH2.y} r={bias * 0.9} fill={RED} opacity={0.12} />
          <Txt x={PH2.x} y={PH2.y - bias - 40} size={40} color={RED} o={ramp(t, W("miss", "miss"), 0.4)}>
            THE RINGS DON&apos;T MEET
          </Txt>
        </g>
      )}
      {SATS2.map((s, i) => {
        const o = i === 3 ? ring3 : ringO[i];
        const vis = Math.max(o, i < 3 ? ramp(t, S("q2") + 0.5, 0.5) * 0.5 : 0);
        return vis > 0 ? (
          <g key={i} opacity={Math.max(vis, o)}>
            <line x1={s.x} y1={s.y} x2={PH2.x} y2={PH2.y} stroke={SIG} strokeWidth={2} strokeDasharray="4 10" opacity={0.6 * o} />
            {o > 0.5 && <Pulses a={s} b={PH2} t={t} from={S("q2") + i * 0.3} period={1.0} trip={0.95} r={10} />}
            {o > 0.5 &&
              [0, 1].map((j) => {
                const k = (((t + j * 1.2 + i * 0.4) / 2.4) % 1 + 1) % 1;
                return <circle key={j} cx={s.x} cy={s.y} r={30 + 160 * k} fill="none" stroke={i === 3 ? GOLD : LIME} strokeWidth={3} opacity={0.5 * (1 - k)} />;
              })}
            <Sat x={s.x} y={s.y} s={0.95} color={i === 3 ? GOLD : LIME} label={`SAT ${i + 1}`} />
          </g>
        ) : null;
      })}
      <Phone x={PH2.x} y={PH2.y + 50} s={1.0} lit={found} />
      <circle cx={PH2.x} cy={PH2.y} r={20 + 140 * found} fill="none" stroke={LIME} strokeWidth={5} opacity={found * (1 - ramp(t, snapT + 1.4, 0.8))} />
      <Pin x={PH2.x} y={PH2.y} s={spring({ frame: Math.round((t - snapT - 1.0) * 30), fps: 30, config: { damping: 11 } }) * (t > snapT + 1.0 ? 1 : 0)} />
      <Txt x={PH2.x + 150} y={PH2.y + 10} anchor="start" size={40} color={LIME} o={ramp(t, W("snap", "found"), 0.4)}>
        CLOCK FIXED · FOUND YOU
      </Txt>
    </svg>
  );
};

const World2Overlay: React.FC<{ t: number }> = ({ t }) => {
  const catchO = win(t, S("catch") + 0.9, S("quartz") + 0.3);
  const qO = win(t, S("quartz") - 0.1, S("miss") + 1.2);
  const uO = win(t, S("unknown") - 0.1, E("snap") + 0.6);
  const boxes = ["X", "Y", "Z", "CLOCK"];
  const boxT = [W("unknown", "three"), W("unknown", "three") + 0.25, W("unknown", "three") + 0.5, W("unknown", "time")];
  return (
    <>
      {catchO > 0 && (
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 120,
            textAlign: "center",
            opacity: catchO,
            fontFamily: FONT,
            fontWeight: 700,
            fontSize: 100,
            color: RED,
            transform: `rotate(-3deg) scale(${0.9 + 0.1 * catchO})`,
            textShadow: "0 6px 30px rgba(0,0,0,0.9)",
          }}
        >
          THE CATCH
        </div>
      )}
      {qO > 0 && (
        <div style={{ position: "absolute", left: 560, top: 70, width: 800, opacity: qO, fontFamily: FONT, background: "rgba(11,8,32,0.92)", border: `3px solid ${RED}`, borderRadius: 22, padding: "18px 30px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: 34, letterSpacing: 3 }}>
            <span style={{ color: LIME }}>SATELLITE · ATOMIC</span>
            <span style={{ color: RED }}>PHONE · QUARTZ</span>
          </div>
          <div style={{ fontWeight: 700, fontSize: 54, color: "#fff", marginTop: 10, opacity: ramp(t, W("quartz", "millionth"), 0.4) }}>
            OFF BY 0.000 001 S
          </div>
          <div style={{ fontWeight: 700, fontSize: 54, color: RED, opacity: ramp(t, W("quartz", "three"), 0.4) }}>= EVERY RING 300 M WRONG</div>
        </div>
      )}
      {uO > 0 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 640, display: "flex", justifyContent: "center", gap: 26, opacity: uO }}>
          {boxes.map((b, i) => {
            const o = ramp(t, boxT[i], 0.35);
            const solved = ramp(t, W("snap", "snap"), 0.8);
            return (
              <div
                key={b}
                style={{
                  width: 250,
                  height: 110,
                  whiteSpace: "nowrap",
                  borderRadius: 18,
                  border: `4px solid ${i === 3 ? GOLD : LIME}`,
                  background: solved > 0.5 ? (i === 3 ? GOLD : LIME) : "rgba(11,8,32,0.92)",
                  color: solved > 0.5 ? INK : i === 3 ? GOLD : LIME,
                  opacity: o,
                  transform: `translateY(${(1 - o) * 30}px)`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontFamily: FONT,
                  fontWeight: 700,
                  fontSize: 46,
                  letterSpacing: 2,
                }}
              >
                {solved > 0.5 ? "✓ " : "? "}
                {b}
              </div>
            );
          })}
        </div>
      )}
      <Chip x={760} y={560} o={win(t, W("unknown", "four"), S("snap") + 0.2)} color={GOLD}>
        4 UNKNOWNS · 4 SATELLITES
      </Chip>
    </>
  );
};

// =====================================================================
// World 3: relativity
// =====================================================================
const World3: React.FC<{ t: number }> = ({ t }) => {
  const g = S("gravity");
  const sp = S("speed");
  const net = S("net");
  const drift = S("drift");
  const tune = S("tune");
  const rel = S("relativity");
  const orbitA = (t - S("q3")) * (0.35 + 0.5 * ramp(t, sp, 0.6));
  const satP = { x: 960 + 640 * Math.cos(-Math.PI / 2 + Math.sin(orbitA) * 0.9), y: 1200 + 640 * Math.sin(-Math.PI / 2 + Math.sin(orbitA) * 0.9) };
  const barsO = win(t, g, drift + 0.3);
  const H = 4.2;
  const gH = 45 * H * ramp(t, W("gravity", "forty"), 0.8);
  const sH = 7 * H * ramp(t, W("speed", "seven"), 0.6);
  const nH = 38 * H * ramp(t, W("net", "thirty"), 0.8);
  const driftK = interpolate(t, [drift, E("drift")], [0, 1], clamp) * (1 - ramp(t, W("tune", "orbit"), 1.0));
  const dO = win(t, drift - 0.1, rel + 0.2);
  return (
    <svg width={1920} height={1080}>
      <rect width={1920} height={1080} fill="#090620" />
      <Stars seed={3} />
      {/* curved space grid around Earth: weaker gravity higher up */}
      {Array.from({ length: 9 }, (_, i) => {
        const y = 140 + i * 80;
        const sag = 140 * Math.pow((i + 1) / 9, 3);
        return <path key={i} d={`M 0 ${y} Q 960 ${y + sag * 2} 1920 ${y}`} stroke="rgba(155,123,255,0.18)" strokeWidth={2} fill="none" />;
      })}
      <circle cx={960} cy={1200} r={470} fill="#1b2370" stroke="#8fa0ff" strokeWidth={3} />
      <circle cx={960} cy={1200} r={640} fill="none" stroke="rgba(198,255,79,0.35)" strokeWidth={3} strokeDasharray="10 12" />
      <Txt x={1540} y={170} size={30} color={VIOLET} o={ramp(t, W("gravity", "weaker"), 0.4) * (1 - ramp(t, drift, 0.5))} anchor="end">
        GRAVITY WEAKER UP HERE →
      </Txt>
      {/* speed trails */}
      {ramp(t, sp, 0.6) > 0 &&
        [1, 2, 3, 4].map((k) => (
          <circle key={k} cx={satP.x - k * 22 * Math.sign(Math.cos(orbitA))} cy={satP.y + k * 3} r={8 - k} fill={SIG} opacity={0.5 * ramp(t, sp, 0.6) * (1 - k / 5)} />
        ))}
      <Sat x={satP.x} y={satP.y} s={1.1} color={GOLD} />
      <Txt x={satP.x} y={satP.y + 70} size={30} color={SIG} o={win(t, W("speed", "almost"), E("speed") + 0.3)}>
        ≈ 3.9 KM / S
      </Txt>
      {/* bars */}
      {barsO > 0 && (
        <g opacity={barsO}>
          <line x1={640} y1={520} x2={1280} y2={520} stroke="#fff" strokeWidth={3} />
          <rect x={690} y={520 - gH} width={130} height={gH} rx={8} fill={LIME} />
          <Txt x={755} y={520 - gH - 34} size={40} color={LIME} o={gH > 1 ? 1 : 0}>
            +45
          </Txt>
          <Txt x={755} y={560} size={26} color={LIME} o={gH > 1 ? 1 : 0}>
            GRAVITY
          </Txt>
          <rect x={895} y={520} width={130} height={sH} rx={8} fill={RED} />
          <Txt x={960} y={520 + sH + 34} size={40} color={RED} o={sH > 1 ? 1 : 0}>
            −7
          </Txt>
          <Txt x={960} y={600} size={26} color={RED} o={sH > 1 ? 1 : 0}>
            SPEED
          </Txt>
          <rect x={1100} y={520 - nH} width={130} height={nH} rx={8} fill={GOLD} />
          <Txt x={1165} y={520 - nH - 34} size={40} color={GOLD} o={nH > 1 ? 1 : 0}>
            +38
          </Txt>
          <Txt x={1165} y={560} size={26} color={GOLD} o={nH > 1 ? 1 : 0}>
            NET
          </Txt>
          <Txt x={960} y={90} size={34} color="rgba(255,255,255,0.8)">
            MILLIONTHS OF A SECOND GAINED PER DAY
          </Txt>
        </g>
      )}
      {/* drift: the error ring around a pin over one simulated day */}
      {dO > 0 && (
        <g opacity={dO}>
          <circle cx={960} cy={430} r={20 + 250 * driftK} fill={RED} opacity={0.1} />
          <circle cx={960} cy={430} r={20 + 250 * driftK} fill="none" stroke={RED} strokeWidth={5} strokeDasharray="16 10" />
          <Pin x={960} y={440} s={1.1} color={driftK < 0.05 && t > tune ? LIME : GOLD} />
          <Txt x={960} y={120} size={60} color={driftK > 0.02 ? RED : LIME}>
            {driftK > 0.02 ? `${(11.4 * driftK).toFixed(1)} KM OFF` : "ON TIME"}
          </Txt>
          <rect x={660} y={720} width={600} height={22} rx={11} fill="rgba(255,255,255,0.15)" />
          <rect x={660} y={720} width={600 * interpolate(t, [drift, E("drift")], [0, 1], clamp)} height={22} rx={11} fill={RED} />
          <Txt x={960} y={780} size={28} color="rgba(255,255,255,0.8)">
            ONE DAY WITHOUT THE FIX · NOT TO SCALE
          </Txt>
        </g>
      )}
    </svg>
  );
};

const World3Overlay: React.FC<{ t: number }> = ({ t }) => {
  const clocksO = win(t, S("gravity") - 0.3, S("drift") + 0.2);
  const gain = 38 * interpolate(t, [S("gravity"), S("drift")], [0, 1], clamp);
  const tuneO = win(t, S("tune") - 0.1, S("relativity") + 0.1);
  const relO = win(t, S("relativity") - 0.1, S("q4") + 0.2);
  const dial = ramp(t, W("tune", "slightly"), 1.0);
  return (
    <>
      {clocksO > 0 && (
        <>
          <div style={{ position: "absolute", left: 80, top: 230, width: 420, opacity: clocksO, fontFamily: FONT, background: "rgba(11,8,32,0.9)", border: "3px solid #fff", borderRadius: 20, padding: "16px 24px" }}>
            <div style={{ fontWeight: 700, fontSize: 30, letterSpacing: 4, color: "rgba(255,255,255,0.75)" }}>GROUND CLOCK</div>
            <div style={{ fontWeight: 700, fontSize: 64, color: "#fff", fontVariantNumeric: "tabular-nums" }}>+0.0 µS</div>
          </div>
          <div style={{ position: "absolute", left: 1420, top: 230, width: 420, opacity: clocksO, fontFamily: FONT, background: "rgba(11,8,32,0.9)", border: `3px solid ${GOLD}`, borderRadius: 20, padding: "16px 24px" }}>
            <div style={{ fontWeight: 700, fontSize: 30, letterSpacing: 4, color: GOLD }}>ORBIT CLOCK</div>
            <div style={{ fontWeight: 700, fontSize: 64, color: GOLD, fontVariantNumeric: "tabular-nums" }}>{`+${gain.toFixed(1)} µS`}</div>
          </div>
        </>
      )}
      {tuneO > 0 && (
        <div style={{ position: "absolute", left: 1240, top: 230, width: 620, opacity: tuneO, fontFamily: FONT, background: "rgba(11,8,32,0.92)", border: `3px solid ${LIME}`, borderRadius: 20, padding: "18px 26px" }}>
          <div style={{ fontWeight: 700, fontSize: 30, letterSpacing: 4, color: LIME }}>TUNED BEFORE LAUNCH</div>
          <div style={{ fontWeight: 700, fontSize: 50, color: "#fff", fontVariantNumeric: "tabular-nums", marginTop: 6 }}>
            {dial < 0.5 ? "10.23 MHZ" : "10.22999999543 MHZ"}
          </div>
          <div style={{ height: 14, borderRadius: 7, background: "rgba(255,255,255,0.15)", marginTop: 12, position: "relative" }}>
            <div style={{ position: "absolute", left: `${lerp(70, 52, dial)}%`, top: -8, width: 10, height: 30, background: LIME, borderRadius: 4 }} />
          </div>
          <div style={{ fontWeight: 700, fontSize: 28, letterSpacing: 3, color: "rgba(255,255,255,0.75)", marginTop: 10, opacity: dial }}>A TINY BIT SLOW ON PURPOSE</div>
        </div>
      )}
      {relO > 0 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 250, textAlign: "center", opacity: relO, fontFamily: FONT, fontWeight: 700, fontSize: 96, lineHeight: 1.05, color: "#fff", textShadow: "0 8px 40px rgba(0,0,0,0.95)", transform: `scale(${0.9 + 0.1 * relO})` }}>
          EVERY MAP CHECK
          <br />
          <span style={{ color: VIOLET }}>USES RELATIVITY</span>
        </div>
      )}
    </>
  );
};

// =====================================================================
// World 4: the city
// =====================================================================
const PH4: P = { x: 980, y: 770 };
const SAT4: P = { x: 1700, y: 110 };
const SAT4B: P = { x: 260, y: 120 };
const BOUNCE: P = { x: 760, y: 430 };
const BUILDINGS = [
  { x: 40, w: 200, top: 520 },
  { x: 260, w: 150, top: 400 },
  { x: 560, w: 200, top: 300 },
  { x: 1150, w: 210, top: 285 },
  { x: 1400, w: 170, top: 470 },
  { x: 1600, w: 260, top: 560 },
];

const World4: React.FC<{ t: number }> = ({ t }) => {
  const bounce = S("bounce");
  const air = S("air");
  const dual = S("dual");
  const slow = S("slow");
  const assist = S("assist");
  const cityO = 1 - 0.55 * ramp(t, slow - 0.2, 0.6);
  const bO = win(t, bounce, slow, 0.4);
  const k1 = ((t - bounce) / 1.6) % 1;
  const p1 = k1 < 0.55 ? along(SAT4, BOUNCE, k1 / 0.55) : along(BOUNCE, PH4, (k1 - 0.55) / 0.45);
  const ionoO = ramp(t, W("air", "air"), 0.6);
  const openR = 42;
  return (
    <svg width={1920} height={1080}>
      <defs>
        <linearGradient id="sky4" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#120a35" />
          <stop offset="100%" stopColor="#3b1d6e" />
        </linearGradient>
      </defs>
      <rect width={1920} height={1080} fill="url(#sky4)" />
      <Stars seed={4} n={40} o={0.6} />
      {/* ionosphere band */}
      <g opacity={ionoO * cityO}>
        <path d={`M 0 ${200 + 10 * Math.sin(t)} Q 480 ${170} 960 ${200} T 1920 ${195 + 10 * Math.cos(t)} L 1920 260 Q 1440 290 960 262 T 0 262 Z`} fill={VIOLET} opacity={0.22} />
        <Txt x={1880} y={232} size={28} anchor="end" color={VIOLET}>
          UPPER ATMOSPHERE · SLOWS SIGNALS
        </Txt>
      </g>
      <g opacity={cityO}>
        {BUILDINGS.map((b, i) => (
          <g key={i}>
            <rect x={b.x} y={b.top} width={b.w} height={800 - b.top} fill={i === 2 ? "#2b3a7a" : "#1c1846"} stroke="#6f62d0" strokeWidth={3} />
            {Array.from({ length: Math.floor((800 - b.top) / 46) }, (_, r) =>
              Array.from({ length: Math.floor(b.w / 40) }, (_, c) => (
                <rect key={`${r}-${c}`} x={b.x + 12 + c * 40} y={b.top + 14 + r * 46} width={22} height={26} fill={GOLD} opacity={((r * 7 + c * 3 + i) % 5 === 0 ? 0.55 : 0.12)} />
              )),
            )}
          </g>
        ))}
        <rect x={0} y={800} width={1920} height={60} fill="#0d0a22" />
        {Array.from({ length: 6 }, (_, i) => {
          const dir = i % 2 ? -1 : 1;
          const x = ((((t * (dir > 0 ? 160 : 130) * dir + i * 400) % 2400) + 2400) % 2400) - 240;
          return (
            <g key={i} transform={`translate(${x} ${i % 2 ? 842 : 822})`}>
              <rect x={-60} y={-16} width={120} height={30} rx={10} fill={[SIG, PINK, GOLD, VIOLET, LIME, RED][i]} opacity={0.85} />
              <circle cx={dir * 56} cy={0} r={6} fill="#fff" />
            </g>
          );
        })}
        <Pulses a={SAT4} b={BOUNCE} t={t} from={S("q4")} period={0.9} trip={0.6} color={GOLD} r={8} />
        <Pulses a={BOUNCE} b={PH4} t={t} from={S("q4") + 0.6} period={0.9} trip={0.5} color={GOLD} r={8} />
        {/* open sky: phone accurate to about 5 m */}
        <circle cx={PH4.x} cy={PH4.y} r={openR} fill="none" stroke={LIME} strokeWidth={4} opacity={win(t, S("open"), bounce + 0.6)} />
        {/* direct path blocked */}
        <line x1={SAT4.x} y1={SAT4.y} x2={1300} y2={410} stroke={RED} strokeWidth={4} strokeDasharray="8 10" opacity={bO} />
        <Txt x={1330} y={380} size={44} color={RED} o={bO}>
          ✕
        </Txt>
        {/* bounced path */}
        <polyline points={`${SAT4.x},${SAT4.y} ${BOUNCE.x},${BOUNCE.y} ${PH4.x},${PH4.y}`} fill="none" stroke={GOLD} strokeWidth={5} strokeDasharray="12 10" opacity={bO} />
        {bO > 0 && t > bounce && <circle cx={p1.x} cy={p1.y} r={11} fill={GOLD} opacity={bO} />}
        <Txt x={BOUNCE.x - 20} y={BOUNCE.y - 40} anchor="end" size={32} color={GOLD} o={ramp(t, W("bounce", "glass"), 0.4) * bO}>
          BOUNCE
        </Txt>
        <Txt x={1300} y={680} size={34} color={GOLD} o={ramp(t, W("bounce", "long"), 0.4) * bO}>
          LONG WAY = LOOKS FARTHER
        </Txt>
        {/* second, blocked satellite */}
        <line x1={SAT4B.x} y1={SAT4B.y} x2={410} y2={400} stroke={RED} strokeWidth={4} strokeDasharray="8 10" opacity={win(t, air, dual + 0.3)} />
        <Txt x={430} y={390} size={44} color={RED} o={win(t, W("air", "block"), dual + 0.3)}>
          ✕
        </Txt>
        <Sat x={SAT4.x} y={SAT4.y} s={1.0} />
        <Sat x={SAT4B.x} y={SAT4B.y} s={1.0} color={RED} />
        <Phone x={PH4.x} y={PH4.y} s={1.0} lit={1} />
      </g>
      <Txt x={PH4.x} y={PH4.y - 80} size={36} color={LIME} o={win(t, S("open"), bounce + 0.4)}>
        OPEN SKY · ≈ 5 M
      </Txt>
      {/* dual frequency waves */}
      {win(t, dual - 0.1, slow) > 0 && (
        <g opacity={win(t, dual - 0.1, slow)}>
          <rect x={520} y={60} width={880} height={130} rx={18} fill="rgba(11,8,32,0.9)" stroke={SIG} strokeWidth={3} />
          {[0, 1].map((j) => {
            const pts: string[] = [];
            for (let x = 0; x <= 760; x += 8) {
              const f = j ? 0.055 : 0.035;
              const lag = j ? 0.9 : 0.4;
              pts.push(`${x ? "L" : "M"} ${580 + x} ${125 + 28 * Math.sin(x * f - t * 6 + lag * ramp(t, W("dual", "atmosphere"), 0.8) * 3)}`);
            }
            return <path key={j} d={pts.join(" ")} stroke={j ? SIG : LIME} strokeWidth={5} fill="none" />;
          })}
          <Txt x={960} y={232} size={34} color="#fff" o={ramp(t, W("dual", "comparing"), 0.4)}>
            COMPARE TWO FREQUENCIES → CORRECT THE DELAY
          </Txt>
        </g>
      )}
    </svg>
  );
};

const World4Overlay: React.FC<{ t: number }> = ({ t }) => {
  const bounce = S("bounce");
  const mapO = win(t, bounce, S("dual") + 0.2);
  const jump = ramp(t, W("bounce", "farther"), 0.5);
  const slowO = win(t, S("slow") - 0.1, S("q5") + 0.2);
  const almanacK = interpolate(t, [W("slow", "collecting"), E("slow") + 0.3], [0, 1], clamp);
  const assistK = ramp(t, W("assist", "ahead"), 0.5);
  const mm = 12.5 * almanacK;
  return (
    <>
      {mapO > 0 && (
        <div style={{ position: "absolute", left: 70, top: 90, width: 400, height: 260, opacity: mapO, background: "#1a1638", border: "3px solid #fff", borderRadius: 18, overflow: "hidden" }}>
          <svg width={400} height={260}>
            {[60, 150, 240, 330].map((x) => (
              <rect key={x} x={x} y={0} width={30} height={260} fill="#34305c" />
            ))}
            {[70, 170].map((y) => (
              <rect key={y} x={0} y={y} width={400} height={30} fill="#34305c" />
            ))}
            <circle cx={165} cy={185} r={14} fill="#fff" opacity={0.5} />
            <circle cx={lerp(165, 255, jump)} cy={lerp(185, 140, jump)} r={14} fill={SIG} stroke="#fff" strokeWidth={4} />
            <circle cx={lerp(165, 255, jump)} cy={lerp(185, 140, jump)} r={34} fill={SIG} opacity={0.25} />
          </svg>
          <div style={{ position: "absolute", left: 12, bottom: 8, fontFamily: FONT, fontWeight: 700, fontSize: 26, letterSpacing: 3, color: jump > 0.5 ? RED : "#fff" }}>
            {jump > 0.5 ? "DOT JUMPED" : "YOUR DOT"}
          </div>
        </div>
      )}
      {slowO > 0 && (
        <div style={{ position: "absolute", left: 460, top: 120, width: 1000, opacity: slowO, fontFamily: FONT, background: "rgba(11,8,32,0.94)", border: `3px solid ${GOLD}`, borderRadius: 22, padding: "22px 34px" }}>
          <div style={{ fontWeight: 700, fontSize: 30, letterSpacing: 4, color: GOLD }}>SATELLITE DATA · 50 BITS PER SECOND</div>
          <div style={{ fontWeight: 700, fontSize: 34, letterSpacing: 6, color: "rgba(255,255,255,0.8)", marginTop: 6, whiteSpace: "nowrap", overflow: "hidden" }}>
            {Array.from({ length: 34 }, (_, i) => ((Math.floor(t * 8) + i * 7) % 3 === 0 ? "1" : "0")).join(" ")}
          </div>
          <div style={{ marginTop: 18, fontWeight: 700, fontSize: 32, color: "#fff", display: "flex", justifyContent: "space-between" }}>
            <span>FULL ALMANAC</span>
            <span style={{ color: GOLD, fontVariantNumeric: "tabular-nums" }}>{`${Math.floor(mm)}:${String(Math.round((mm % 1) * 60) % 60).padStart(2, "0")} / 12:30 MIN`}</span>
          </div>
          <div style={{ height: 26, borderRadius: 13, background: "rgba(255,255,255,0.12)", marginTop: 8 }}>
            <div style={{ height: 26, width: `${100 * almanacK}%`, borderRadius: 13, background: GOLD }} />
          </div>
          <div style={{ marginTop: 18, fontWeight: 700, fontSize: 32, color: "#fff", display: "flex", justifyContent: "space-between", opacity: ramp(t, S("assist"), 0.4) }}>
            <span>ASSISTED GPS</span>
            <span style={{ color: LIME }}>{assistK > 0.9 ? "SECONDS" : "…"}</span>
          </div>
          <div style={{ height: 26, borderRadius: 13, background: "rgba(255,255,255,0.12)", marginTop: 8, opacity: ramp(t, S("assist"), 0.4) }}>
            <div style={{ height: 26, width: `${100 * assistK}%`, borderRadius: 13, background: LIME }} />
          </div>
          <div style={{ marginTop: 12, fontWeight: 700, fontSize: 24, letterSpacing: 3, color: "rgba(255,255,255,0.6)" }}>TIMER SPED UP</div>
        </div>
      )}
    </>
  );
};

// =====================================================================
// World 5: the globe of systems and the world's clock
// =====================================================================
const SYSTEMS = [
  { name: "GPS · USA", c: LIME, tilt: -20, word: ["q5", "gps"] },
  { name: "GALILEO · EUROPE", c: SIG, tilt: 25, word: ["systems", "galileo"] },
  { name: "GLONASS · RUSSIA", c: RED, tilt: 60, word: ["systems", "glonass"] },
  { name: "BEIDOU · CHINA", c: GOLD, tilt: -55, word: ["systems", "beidou"] },
] as const;

const World5: React.FC<{ t: number }> = ({ t }) => {
  const strange = S("strange");
  const shift = ramp(t, strange, 1.2);
  const gx = lerp(620, 330, shift);
  const gy = lerp(450, 420, shift);
  const gr = lerp(260, 170, shift);
  const navic = ramp(t, W("systems", "navic"), 0.5);
  const qzss = ramp(t, W("systems", "japan"), 0.5);
  const india = { x: gx + gr * 0.42, y: gy - gr * 0.18 };
  const japan = { x: gx + gr * 0.78, y: gy - gr * 0.38 };
  return (
    <svg width={1920} height={1080}>
      <rect width={1920} height={1080} fill="#08061c" />
      <Stars seed={5} />
      <circle cx={gx} cy={gy} r={gr + 16} fill="#6d7dff" opacity={0.14} />
      <circle cx={gx} cy={gy} r={gr} fill="#1b2370" stroke="#8fa0ff" strokeWidth={3} />
      {[-0.6, -0.3, 0, 0.3, 0.6].map((k) => (
        <ellipse key={k} cx={gx} cy={gy + k * gr} rx={gr * Math.sqrt(1 - k * k)} ry={gr * 0.12} fill="none" stroke="rgba(143,160,255,0.3)" strokeWidth={1.5} />
      ))}
      {[0.3, 0.65, 1].map((k) => (
        <ellipse key={k} cx={gx} cy={gy} rx={gr * k} ry={gr} fill="none" stroke="rgba(143,160,255,0.3)" strokeWidth={1.5} />
      ))}
      {SYSTEMS.map((s, i) => {
        const o = ramp(t, W(s.word[0], s.word[1]), 0.6);
        if (o <= 0) return null;
        const rx = gr * (1.75 + i * 0.12);
        const ry = gr * 0.5;
        const a = t * (0.6 + i * 0.1) + i;
        const r = (s.tilt * Math.PI) / 180;
        const pts = [0, 1, 2].map((j) => {
          const x0 = rx * Math.cos(a + (j * 2 * Math.PI) / 3);
          const y0 = ry * Math.sin(a + (j * 2 * Math.PI) / 3);
          return { x: gx + x0 * Math.cos(r) - y0 * Math.sin(r), y: gy + x0 * Math.sin(r) + y0 * Math.cos(r) };
        });
        return (
          <g key={s.name} opacity={o}>
            <ellipse cx={gx} cy={gy} rx={rx} ry={ry} fill="none" stroke={s.c} strokeWidth={3} strokeDasharray="10 8" transform={`rotate(${s.tilt} ${gx} ${gy})`} />
            {pts.map((p, j) => (
              <circle key={j} cx={p.x} cy={p.y} r={9} fill={s.c} />
            ))}
          </g>
        );
      })}
      {/* regional systems */}
      <g opacity={navic}>
        <circle cx={india.x} cy={india.y} r={10} fill={PINK} />
        <path d={`M ${india.x - 120} ${india.y - 150} Q ${india.x} ${india.y - 230} ${india.x + 120} ${india.y - 150}`} stroke={PINK} strokeWidth={4} fill="none" strokeDasharray="8 8" />
        <circle cx={india.x + 60 * Math.sin(t)} cy={india.y - 205 + 10 * Math.cos(t)} r={9} fill={PINK} />
      </g>
      <g opacity={qzss}>
        <circle cx={japan.x} cy={japan.y} r={10} fill={VIOLET} />
        <path d={`M ${japan.x} ${japan.y - 40} C ${japan.x + 120} ${japan.y - 200} ${japan.x - 120} ${japan.y - 200} ${japan.x} ${japan.y - 40}`} stroke={VIOLET} strokeWidth={4} fill="none" strokeDasharray="8 8" />
      </g>
    </svg>
  );
};

const NodeIcon: React.FC<{ kind: "tower" | "pylon" | "bank"; color: string }> = ({ kind, color }) => {
  if (kind === "tower")
    return (
      <g stroke={color} strokeWidth={6} fill="none" strokeLinecap="round">
        <path d="M 0 -50 L -30 50 M 0 -50 L 30 50 M -18 10 L 18 10" />
        <path d="M -34 -60 Q -48 -40 -34 -20 M 34 -60 Q 48 -40 34 -20" />
      </g>
    );
  if (kind === "pylon")
    return (
      <g stroke={color} strokeWidth={6} fill="none" strokeLinecap="round">
        <path d="M 0 -60 L -34 55 M 0 -60 L 34 55 M -50 -30 L 50 -30 M -40 0 L 40 0 M -24 25 L 24 25" />
      </g>
    );
  return (
    <g stroke={color} strokeWidth={6} fill="none" strokeLinejoin="round">
      <path d="M -55 -20 L 0 -55 L 55 -20 Z M -55 50 L 55 50 M -38 -10 L -38 40 M -13 -10 L -13 40 M 13 -10 L 13 40 M 38 -10 L 38 40" />
    </g>
  );
};

const World5Overlay: React.FC<{ t: number }> = ({ t }) => {
  const strange = S("strange");
  const legendO = win(t, S("q5") + 0.3, strange + 0.4);
  const clockO = ramp(t, W("strange", "gps"), 0.6) * (1 - ramp(t, S("climax") - 0.6, 0.5));
  const uses = S("uses");
  const nodes = [
    { kind: "tower" as const, label: "MOBILE TOWERS", c: SIG, at: W("uses", "mobile"), x: 900 },
    { kind: "pylon" as const, label: "POWER GRID", c: PINK, at: W("uses", "power"), x: 1250 },
    { kind: "bank" as const, label: "BANKS", c: GOLD, at: W("uses", "banks"), x: 1600 },
  ];
  const tap = S("tap");
  const tapK = ramp(t, tap + 0.2, 0.6);
  const stampK = ramp(t, W("tap", "stamped"), 0.4);
  const ns = String(Math.floor(((Math.sin(t * 977.3) + 1) / 2) * 1e9)).padStart(9, "0");
  return (
    <>
      {legendO > 0 && (
        <div style={{ position: "absolute", left: 1160, top: 160, opacity: legendO, fontFamily: FONT, fontWeight: 700 }}>
          <div style={{ fontSize: 30, letterSpacing: 5, color: "rgba(255,255,255,0.7)", marginBottom: 14 }}>GLOBAL SYSTEMS</div>
          {SYSTEMS.map((s) => (
            <div key={s.name} style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 12, opacity: ramp(t, W(s.word[0], s.word[1]), 0.4) }}>
              <div style={{ width: 30, height: 30, borderRadius: 15, background: s.c }} />
              <span style={{ fontSize: 44, color: "#fff" }}>{s.name}</span>
            </div>
          ))}
          <div style={{ fontSize: 30, letterSpacing: 5, color: "rgba(255,255,255,0.7)", margin: "18px 0 12px", opacity: ramp(t, W("systems", "india"), 0.4) }}>REGIONAL</div>
          {[
            ["NAVIC · INDIA", PINK, W("systems", "navic")],
            ["QZSS · JAPAN", VIOLET, W("systems", "japan")],
          ].map(([n, c, at]) => (
            <div key={n as string} style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 12, opacity: ramp(t, at as number, 0.4) }}>
              <div style={{ width: 30, height: 30, borderRadius: 15, background: c as string }} />
              <span style={{ fontSize: 44, color: "#fff" }}>{n as string}</span>
            </div>
          ))}
        </div>
      )}
      {clockO > 0 && (
        <div style={{ position: "absolute", left: 640, top: 90, width: 1200, opacity: clockO, fontFamily: FONT, fontWeight: 700, textAlign: "center" }}>
          <div style={{ fontSize: 34, letterSpacing: 8, color: LIME }}>THE WORLD&apos;S CLOCK</div>
          <div style={{ fontSize: 104, color: "#fff", fontVariantNumeric: "tabular-nums", letterSpacing: -2 }}>
            12:00:00.<span style={{ color: LIME }}>{ns.slice(0, 7)}</span>
          </div>
          <div style={{ fontSize: 38, color: SIG, opacity: ramp(t, W("hundred", "hundred"), 0.4) }}>TO WITHIN 100 BILLIONTHS OF A SECOND</div>
          <div style={{ fontSize: 32, color: "rgba(255,255,255,0.75)", marginTop: 6, opacity: ramp(t, W("hundred", "without"), 0.4) }}>NO ATOMIC CLOCK OF YOUR OWN</div>
        </div>
      )}
      {t > uses - 0.2 && clockO > 0 && (
        <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, opacity: clockO * (1 - ramp(t, tap, 0.5)) }}>
          {nodes.map((n) => {
            const o = ramp(t, n.at, 0.5);
            return (
              <g key={n.label} opacity={o}>
                <line x1={1240} y1={430} x2={n.x} y2={600} stroke={n.c} strokeWidth={4} strokeDasharray="8 8" />
                <Pulses a={{ x: 1240, y: 430 }} b={{ x: n.x, y: 600 }} t={t} from={n.at} period={0.8} trip={0.7} color={n.c} r={7} />
                <g transform={`translate(${n.x} 690)`}>
                  <circle r={80} fill="rgba(11,8,32,0.9)" stroke={n.c} strokeWidth={4} />
                  <NodeIcon kind={n.kind} color={n.c} />
                </g>
                <Txt x={n.x} y={810} size={30} color={n.c}>
                  {n.label}
                </Txt>
              </g>
            );
          })}
        </svg>
      )}
      {t > tap - 0.2 && clockO > 0 && (
        <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, opacity: ramp(t, tap - 0.2, 0.5) * clockO }}>
          {/* terminal */}
          <g transform="translate(1000 600)">
            <rect x={-90} y={-120} width={180} height={250} rx={24} fill="#1c1846" stroke="#fff" strokeWidth={4} />
            <rect x={-62} y={-92} width={124} height={80} rx={8} fill={stampK > 0.5 ? "#2a3d1a" : "#24204a"} />
            <Txt x={0} y={-52} size={30} color={LIME} o={stampK}>
              ✓
            </Txt>
            {[0, 1, 2].map((r) =>
              [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={-56 + c * 42} y={10 + r * 34} width={30} height={22} rx={5} fill="#3a3470" />),
            )}
          </g>
          {/* card */}
          <g transform={`translate(${lerp(760, 940, tapK)} ${lerp(520, 470, tapK)}) rotate(${lerp(-18, -8, tapK)})`}>
            <rect x={-130} y={-80} width={260} height={160} rx={18} fill={VIOLET} stroke="#fff" strokeWidth={4} />
            <rect x={-100} y={-40} width={48} height={36} rx={6} fill={GOLD} />
            <rect x={-100} y={30} width={170} height={14} rx={7} fill="rgba(255,255,255,0.6)" />
          </g>
          {tapK > 0.9 &&
            [1, 2, 3].map((k) => (
              <path key={k} d={`M ${960 + k * 26} ${420 - k * 18} q 20 30 0 60`} stroke={LIME} strokeWidth={5} fill="none" opacity={0.5 + 0.5 * Math.sin(t * 8 - k)} />
            ))}
          {/* receipt */}
          <g opacity={stampK} transform={`translate(1360 ${lerp(640, 560, stampK)})`}>
            <rect x={-190} y={-130} width={380} height={260} rx={14} fill="#f4f1ff" />
            <text x={-160} y={-80} fontFamily={FONT} fontWeight={700} fontSize={28} fill={INK} letterSpacing={2}>
              PAYMENT RECORD
            </text>
            <text x={-160} y={-30} fontFamily={FONT} fontWeight={700} fontSize={26} fill="#555">
              TIME STAMP
            </text>
            <text x={-160} y={10} fontFamily={FONT} fontWeight={700} fontSize={34} fill={INK}>
              18:00:00.000 000
            </text>
            <g transform="translate(110 70) scale(0.55)">
              <Sat x={0} y={0} color={VIOLET} />
            </g>
            <text x={-160} y={80} fontFamily={FONT} fontWeight={700} fontSize={24} fill="#6a4fd8" letterSpacing={2}>
              CLOCK SET BY GPS
            </text>
          </g>
          <Txt x={1000} y={300} size={30} color="rgba(255,255,255,0.7)" o={stampK}>
            EXAMPLE
          </Txt>
        </svg>
      )}
    </>
  );
};

// =====================================================================
// World 6: finale back in orbit
// =====================================================================
const SATS6: P[] = [
  { x: 860, y: 130 },
  { x: 1200, y: 90 },
  { x: 1510, y: 170 },
  { x: 1770, y: 330 },
];
const PH6: P = { x: 1150, y: 700 };

const World6: React.FC<{ t: number }> = ({ t }) => {
  const c = S("climax");
  const listen = W("climax", "listens");
  const meet = W("climax", "meet");
  const ringsO = ramp(t, W("climax", "each"), 0.6);
  const bias = 150 * (1 - interpolate(t, [listen, meet], [0, 1], { ...clamp, easing: Easing.in(Easing.cubic) }));
  const hit = ramp(t, meet, 0.25);
  const flash = hit * (1 - ramp(t, meet + 0.3, 0.9));
  const errR = interpolate(t, [c, meet], [900, 12], { ...clamp, easing: Easing.in(Easing.quad) });
  return (
    <svg width={1920} height={1080}>
      <Stars seed={6} />
      <EarthCurve cx={1150} cy={2300} r={1600} t={t} />
      <circle cx={PH6.x} cy={PH6.y} r={errR} fill={RED} opacity={0.07 * (1 - hit)} />
      <circle cx={PH6.x} cy={PH6.y} r={errR} fill="none" stroke={hit > 0.5 ? LIME : RED} strokeWidth={5} strokeDasharray="18 14" />
      {SATS6.map((s, i) => {
        const r = dist(s, PH6) + bias;
        return (
          <g key={i}>
            <circle cx={s.x} cy={s.y} r={r} fill="none" stroke={hit > 0.5 ? LIME : SIG} strokeWidth={4} opacity={ringsO * 0.7} />
            <line x1={s.x} y1={s.y} x2={PH6.x} y2={PH6.y} stroke={SIG} strokeWidth={2} strokeDasharray="4 10" opacity={0.5} />
            <Pulses a={s} b={PH6} t={t} from={c + 0.2 + i * 0.25} period={1.1} trip={1.0} />
            <Sat x={s.x} y={s.y} s={1.05} glow={hit} label="TUNED" color={LIME} />
          </g>
        );
      })}
      <circle cx={PH6.x} cy={PH6.y} r={30 + 260 * flash} fill={LIME} opacity={0.35 * flash} />
      <Phone x={PH6.x} y={PH6.y + 34} s={1.15} lit={hit} />
      <Pin x={PH6.x} y={PH6.y - 16} s={spring({ frame: Math.round((t - meet) * 30), fps: 30, config: { damping: 10 } }) * (t > meet ? 1.2 : 0)} />
    </svg>
  );
};

const World6Overlay: React.FC<{ t: number }> = ({ t }) => {
  const c = S("climax");
  const meet = W("climax", "meet");
  const errM = Math.pow(10, interpolate(t, [c, meet], [Math.log10(12742000), Math.log10(5)], { ...clamp, easing: Easing.in(Easing.quad) }));
  const pay = S("payoff");
  const payO = ramp(t, pay, 0.5);
  return (
    <>
      <ErrorMeter x={80} y={70} o={win(t, c, pay + 0.3)} meters={errM} target={1} t={t} />
      {payO > 0 && (
        <div style={{ position: "absolute", left: 80, top: 160, fontFamily: FONT, fontWeight: 700, opacity: payO, textShadow: "0 8px 40px rgba(0,0,0,0.95)" }}>
          <div style={{ fontSize: 96, lineHeight: 1.05, color: "#fff" }}>FOUR CLOCKS</div>
          <div style={{ fontSize: 96, lineHeight: 1.05, color: LIME }}>FOUND YOU.</div>
          <div style={{ fontSize: 56, color: SIG, marginTop: 18, opacity: ramp(t, W("payoff", "never"), 0.4) }}>YOU NEVER SAID A WORD.</div>
        </div>
      )}
    </>
  );
};

// =====================================================================
// Composition
// =====================================================================
const WORLDS: React.FC<{ t: number }>[] = [World0, World1, World2, World3, World4, World5, World6];
const OVERLAYS: (React.FC<{ t: number }> | null)[] = [World0Html, World1Overlay, World2Overlay, World3Overlay, World4Overlay, World5Overlay, World6Overlay];
const QUESTIONS: [string, React.ReactNode, () => number][] = [
  ["q1", <>WHAT ARE THEY<br />ACTUALLY SENDING?</>, () => S("orbit") + 0.2],
  ["q2", <>WHY DOES IT<br />NEED <span style={{ color: LIME }}>FOUR</span>?</>, () => S("cross") + 0.2],
  ["q3", <>THE CLOCKS IN THE SKY<br />HAVE A <span style={{ color: VIOLET }}>PROBLEM</span></>, () => S("gravity") + 0.3],
  ["q4", <>WHY DOES YOUR<br />DOT <span style={{ color: RED }}>JUMP</span>?</>, () => S("open") + 0.2],
  ["q5", <>IT&apos;S NOT<br />THE ONLY ONE UP THERE</>, () => W("systems", "galileo")],
];

export const GpsListeningLong: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const camX = WORLD_STARTS.slice(1).reduce((acc, st) => acc + 1920 * ramp(t, st - 0.7, 1.3), 0);
  const camI = camX / 1920;
  const chapter = Math.min(5, Math.max(0, WORLD_STARTS.filter((st) => t >= st - 0.7).length - 1));
  const chapterNames = ["", "WHAT THEY SEND", "WHY FOUR", "EINSTEIN", "THE CITY", "THE WORLD'S CLOCK"];
  return (
    <AbsoluteFill style={{ backgroundColor: INK, overflow: "hidden" }}>
      <Audio src={staticFile("gps-listening-long/narration.wav")} />
      <Audio src={staticFile("gps-listening-long/bed.wav")} volume={0.6} />
      {WORLDS.map((Wd, i) => {
        if (Math.abs(camI - i) >= 1) return null;
        const st = WORLD_STARTS[i];
        const en = WORLD_STARTS[i + 1] ?? timeline.duration;
        const push = 1 + 0.04 * interpolate(t, [st, en], [0, 1], clamp);
        const Ov = OVERLAYS[i];
        return (
          <AbsoluteFill key={i} style={{ transform: `translateX(${i * 1920 - camX}px)` }}>
            <AbsoluteFill style={{ transform: `scale(${push})`, transformOrigin: "50% 45%" }}>
              <Wd t={t} />
            </AbsoluteFill>
            {Ov && <Ov t={t} />}
          </AbsoluteFill>
        );
      })}
      {QUESTIONS.map(([id, text, until], i) => (
        <Question key={id} t={t} id={id} n={i + 1} text={text} until={until()} />
      ))}
      {chapter > 0 && t < S("climax") - 0.7 && (
        <div style={{ position: "absolute", right: 70, top: 40, fontFamily: FONT, fontWeight: 700, fontSize: 26, letterSpacing: 5, color: "rgba(255,255,255,0.65)" }}>
          {`${chapter} / 5 · ${chapterNames[chapter]}`}
        </div>
      )}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 62%, rgba(0,0,0,0.5) 100%)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", left: 70, top: 40, fontFamily: FONT, fontWeight: 700, fontSize: 24, letterSpacing: 4, color: "rgba(255,255,255,0.5)", opacity: t > S("q1") - 0.7 && t < S("climax") ? 1 : 0 }}>
        SIMPLIFIED · NOT TO SCALE
      </div>
      <SeriesOutro name="How It Works" next={9} accent={LIME} seconds={3} top={790} />
      <Captions lines={timeline.lines} top={880} accent={LIME} />
    </AbsoluteFill>
  );
};
