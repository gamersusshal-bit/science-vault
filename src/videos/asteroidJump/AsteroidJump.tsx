import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { Starfield } from "../../primitives/Starfield";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/asteroid-jump/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

// palette: green-black space, violet-grey rock, lime accent, orange suit trim
const LIME = "#c6ff4a";
const ORANGE = "#ff8a3d";
const PALE = "#f3f0ff";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const win = (t: number, a: number, b: number, c: number, d: number) => interpolate(t, [a, b, c, d], [0, 1, 1, 0], clamp);
const rnd = (i: number) => {
  const s = Math.sin(i * 91.7 + 13.3) * 43758.5453;
  return s - Math.floor(s);
};

const HOOK = line("hook");
const EARTH = line("earth");
const HERE = line("here");
const PULL = line("pull");
const STEP = line("step");
const LANDER = line("lander");
const PAYOFF = line("payoff");
const T_JUMP = at("hook", "jump");
const T_EJUMP = at("earth", "jump");
const T_WIDE = at("here", "wide");
const T_STEP = at("step", "step");
const T_BOUNCE = at("lander", "bounced");
const T_TIE = at("payoff", "tie");
const END = timeline.duration;

// scene changes (a fast vertical whip)
const toEarth = EARTH.start - 0.28;
const toSpace = HERE.start - 0.3;
const toStep = STEP.start - 0.3;
const toComet = LANDER.start - 0.3;
const toRope = PAYOFF.start - 0.32;
const WHIP = 0.34;

const R = 500; // the rock, in world units: one unit is about half a metre

// ---------- lumpy rock outlines ----------
const outline = (r: number, seed: number, flat = true) => {
  let d = "";
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * Math.PI * 2 - Math.PI / 2;
    const off = Math.min(1, Math.abs(Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2))) / 0.5);
    const k = flat ? off : 1;
    const n = 0.05 * Math.sin(a * 3 + seed) + 0.03 * Math.sin(a * 7 + seed * 2.1) + 0.013 * Math.sin(a * 19 + seed * 3.7) + 0.007 * Math.sin(a * 43 + seed);
    const rr = r * (1 + n * k);
    d += `${i ? "L" : "M"} ${(Math.cos(a) * rr).toFixed(1)} ${(Math.sin(a) * rr).toFixed(1)} `;
  }
  return d + "Z";
};
const ROCK = outline(R, 1.2);

const Rock: React.FC<{ id: string; d: string; r: number; tone?: string[] }> = ({ id, d, r, tone = ["#b9aecb", "#6f6488", "#241d38"] }) => (
  <g>
    <defs>
      <radialGradient id={`${id}g`} cx="0.32" cy="0.12" r="0.95">
        <stop offset="0" stopColor={tone[0]} />
        <stop offset="0.45" stopColor={tone[1]} />
        <stop offset="1" stopColor={tone[2]} />
      </radialGradient>
      <clipPath id={`${id}c`}><path d={d} /></clipPath>
    </defs>
    <path d={d} fill={`url(#${id}g)`} stroke={tone[0]} strokeWidth={4} strokeOpacity={0.6} />
    <g clipPath={`url(#${id}c)`}>
      {new Array(26).fill(0).map((_, i) => {
        const a = rnd(i) * Math.PI * 2;
        const q = r * Math.sqrt(rnd(i + 50)) * 0.92;
        const cr = r * (0.03 + rnd(i + 90) * 0.1);
        const x = Math.cos(a) * q;
        const y = Math.sin(a) * q;
        return (
          <g key={i}>
            <ellipse cx={x} cy={y} rx={cr} ry={cr * 0.8} fill="#1a142b" opacity={0.42} />
            <path d={`M ${x - cr} ${y + cr * 0.1} A ${cr} ${cr * 0.8} 0 0 0 ${x + cr} ${y + cr * 0.1}`} stroke={tone[0]} strokeWidth={r * 0.008} fill="none" opacity={0.5} />
          </g>
        );
      })}
      {new Array(70).fill(0).map((_, i) => {
        const a = rnd(i + 200) * Math.PI * 2;
        const q = r * Math.sqrt(rnd(i + 300)) * 0.97;
        const s = r * (0.008 + rnd(i + 400) * 0.022);
        return <path key={i} transform={`translate(${Math.cos(a) * q} ${Math.sin(a) * q}) rotate(${rnd(i + 9) * 360})`} d={`M ${-s} 0 L ${-s * 0.4} ${-s} L ${s * 0.7} ${-s * 0.7} L ${s} ${s * 0.3} L 0 ${s * 0.8} Z`} fill={i % 3 ? "#8d82a6" : "#3a3052"} opacity={0.8} />;
      })}
    </g>
  </g>
);

type Pose = { crouch: number; arms: number; walk: number; flail: number; air: number };
/** Astronaut, feet at (0,0), about 380 tall. arms: 0 down, 1 up. air: legs dangle. */
const Astronaut: React.FC<{ pose: Pose; t: number; rope?: boolean }> = ({ pose, t, rope }) => {
  const { crouch: c, arms, walk, flail, air } = pose;
  const hipY = -158 + 70 * c;
  const lean = 12 * c;
  const shY = hipY - 128 + 8 * c;
  const w = Math.sin(t * 7) * flail;
  const leg = (side: number) => {
    const fx = side * 34 + side * walk * 62 + (air ? side * 10 * air + w * 22 * side : 0);
    const fy = -14 - (side > 0 ? walk * 26 : 0) + air * 6 * side;
    const kx = side * (34 + 46 * c) + walk * 34 + air * 12;
    const ky = (hipY + fy) / 2 + 8 * c;
    return (
      <g key={side}>
        <path d={`M ${side * 24} ${hipY} L ${kx} ${ky} L ${fx} ${fy}`} stroke="#cfd3e6" strokeWidth={50} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d={`M ${side * 24} ${hipY} L ${kx} ${ky} L ${fx} ${fy}`} stroke="#f6f7ff" strokeWidth={36} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <circle cx={kx} cy={ky} r={17} fill={ORANGE} />
        <rect x={fx - 26} y={fy - 8} width={66} height={26} rx={12} fill="#4b4664" />
      </g>
    );
  };
  const arm = (side: number) => {
    const a = interpolate(arms, [0, 1], [0.35, 2.55]) + w * 0.35 * side + c * 0.5;
    const ex = side * (54 + Math.sin(a) * 62) + lean;
    const ey = shY + 22 + Math.cos(a) * 62;
    const a2 = a + 0.35 + w * 0.3;
    const hx = ex + side * Math.sin(a2) * 58;
    const hy = ey + Math.cos(a2) * 58;
    return (
      <g key={side}>
        <path d={`M ${side * 50 + lean} ${shY + 22} L ${ex} ${ey} L ${hx} ${hy}`} stroke="#cfd3e6" strokeWidth={42} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d={`M ${side * 50 + lean} ${shY + 22} L ${ex} ${ey} L ${hx} ${hy}`} stroke="#f6f7ff" strokeWidth={30} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <circle cx={hx} cy={hy} r={20} fill={ORANGE} />
      </g>
    );
  };
  return (
    <g>
      <rect x={-74 + lean} y={shY - 14} width={148} height={132} rx={26} fill="#8e89ab" />
      {leg(-1)}
      {leg(1)}
      <rect x={-58 + lean * 0.7} y={shY} width={116} height={148} rx={40} fill="#f6f7ff" stroke="#cfd3e6" strokeWidth={5} />
      <rect x={-30 + lean} y={shY + 46} width={60} height={42} rx={8} fill="#4b4664" />
      <circle cx={-12 + lean} cy={shY + 67} r={8} fill={LIME} />
      <circle cx={13 + lean} cy={shY + 67} r={8} fill={ORANGE} />
      <rect x={-58 + lean * 0.6} y={hipY - 14} width={116} height={18} rx={9} fill={ORANGE} />
      {rope && <circle cx={0} cy={hipY - 4} r={15} fill={LIME} />}
      {arm(-1)}
      {arm(1)}
      <circle cx={lean * 1.4} cy={shY - 50} r={64} fill="#f6f7ff" stroke="#cfd3e6" strokeWidth={5} />
      <rect x={-46 + lean * 1.4 + 6} y={shY - 88} width={88} height={70} rx={34} fill="#1d2b3f" />
      <path d={`M ${-26 + lean * 1.4} ${shY - 70} q 18 -14 40 -10`} stroke="#bfe9ff" strokeWidth={8} strokeLinecap="round" fill="none" opacity={0.9} />
    </g>
  );
};

const Peg: React.FC<{ coil: number }> = ({ coil }) => (
  <g>
    <path d="M -10 26 L 0 -74 L 10 26 Z" fill="#d8d6e8" stroke="#4b4664" strokeWidth={5} />
    <circle cx={0} cy={-78} r={15} fill="none" stroke={ORANGE} strokeWidth={9} />
    {[0, 1, 2].map((i) => (
      <ellipse key={i} cx={54 + i * 4} cy={8 - i * 13} rx={(50 - i * 5) * coil} ry={15 * coil} fill="none" stroke={LIME} strokeWidth={9} />
    ))}
  </g>
);

const Label: React.FC<{ color: string; opacity: number; children: React.ReactNode }> = ({ color, opacity, children }) =>
  opacity <= 0 ? null : (
    <div
      style={{
        position: "absolute", left: 540, top: 270, transform: "translate(-50%, -50%)", fontFamily: FONT, fontWeight: 700, fontSize: 54,
        letterSpacing: 3, color, opacity, whiteSpace: "nowrap", padding: "8px 28px", borderRadius: 14, background: "rgba(8,18,18,0.9)",
        border: `2px solid ${color}99`, fontVariantNumeric: "tabular-nums",
      }}
    >
      {children}
    </div>
  );

const dust = (t: number, t0: number, x: number, y: number, n = 14, reach = 260) => {
  const k = (t - t0) / 1.3;
  if (k < 0 || k > 1) return null;
  return new Array(n).fill(0).map((_, i) => {
    const a = -Math.PI * (0.05 + 0.9 * rnd(i + 3));
    const q = reach * (1 - (1 - k) ** 2) * (0.35 + rnd(i + 31));
    return <circle key={`${t0}${i}`} cx={x + Math.cos(a) * q} cy={y + Math.sin(a) * q * 0.55} r={9 + rnd(i) * 16 + k * 8} fill="#cfc4e0" opacity={(1 - k) * 0.75} />;
  });
};

export const AsteroidJump: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // which scene is showing, and the vertical whip between scenes
  const cuts = [toEarth, toSpace, toStep, toComet, toRope];
  const prog = cuts.reduce((s, c) => s + interpolate(t, [c, c + WHIP], [0, 1], { ...clamp, easing: ease }), 0);
  const shown = (i: number) => Math.abs(prog - i) < 0.999;
  // alternate direction: even cuts move down, odd cuts up, so "Earth" is below and space is above
  const pos = (i: number) => {
    const d = prog - i;
    const gap = Math.floor(Math.min(prog, 4.999)); // index of the cut in progress
    const dirUp = gap % 2 === 0 ? -1 : 1;
    return d * 1920 * dirUp;
  };

  // ---------- scene 0: the jump ----------
  const squat0 = interpolate(t, [0, 0.22, T_JUMP + 0.02], [0.75, 1, 0], clamp);
  const h0 = t < T_JUMP ? 0 : (t - T_JUMP) * 215;
  const cam0 = interpolate(t, [T_JUMP, HOOK.end + 0.3], [0, 250], { ...clamp, easing: Easing.inOut(Easing.quad) });

  // ---------- scene 1: the same jump on Earth, in real time ----------
  const eu = (t - T_EJUMP) / 0.5;
  const eu2 = (t - (T_EJUMP + 1.05)) / 0.5;
  const hop = (u: number) => (u > 0 && u < 1 ? 4 * u * (1 - u) * 110 : 0);
  const h1 = hop(eu) + hop(eu2);
  const sq1 = Math.max(win(t, T_EJUMP - 0.25, T_EJUMP - 0.08, T_EJUMP - 0.04, T_EJUMP + 0.04), win(t, T_EJUMP + 0.48, T_EJUMP + 0.56, T_EJUMP + 0.98, T_EJUMP + 1.08) * 0.8, win(t, T_EJUMP + 1.53, T_EJUMP + 1.6, T_EJUMP + 1.7, T_EJUMP + 1.9) * 0.8);

  // ---------- scene 2: four minutes up, then pull back to see Earth ----------
  const riseEnd = T_WIDE + 0.25;
  const up = interpolate(t, [toSpace, riseEnd], [0.16, 1.08], clamp) + Math.max(0, t - riseEnd) * 0.05;
  const s2 = interpolate(t, [toSpace, toSpace + 1.5, PULL.start - 0.15, PULL.start + 0.9], [1.0, 0.44, 0.44, 0.085], { ...clamp, easing: ease });
  const cy2 = interpolate(t, [toSpace, toSpace + 1.5, PULL.start - 0.15, PULL.start + 0.9], [-740, -750, -750, 2200], { ...clamp, easing: ease });
  const P2 = (x: number, y: number): [number, number] => [540 + x * s2, 900 + (y - cy2) * s2];
  const ast2 = P2(0, -R - up * 2 * R);
  const top2 = P2(0, -R);
  const mins = interpolate(t, [toSpace + 0.2, riseEnd], [0, 240], clamp);
  const mmss = `${Math.floor(mins / 60)}:${String(Math.floor(mins % 60)).padStart(2, "0")}`;
  const earthIn = interpolate(t, [PULL.start, PULL.start + 1.1], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const barely = win(t, PULL.start + 0.7, PULL.start + 1.0, PULL.end + 0.6, PULL.end + 0.9);

  // ---------- scene 3: one step ----------
  const st = t - (T_STEP - 0.25);
  const walk3 = t < T_STEP - 0.25 ? Math.max(0, Math.sin((t - toStep) * 5)) * 0.55 : interpolate(st, [0, 0.3], [0.5, 1], clamp);
  const x3 = interpolate(t, [toStep, T_STEP - 0.05], [250, 470], clamp) + Math.max(0, st - 0.2) * 190;
  const h3 = Math.max(0, st - 0.2) * 420;
  const rot3 = Math.max(0, st - 0.25) * 26;

  // ---------- scene 4: the lander that bounced ----------
  const lu = t - T_BOUNCE;
  const lx = lu < 0 ? 250 + (t - toComet) * 120 : 250 + (T_BOUNCE - toComet) * 120 + lu * 175;
  const bounceDur = toRope + 0.3 - T_BOUNCE;
  const q = Math.min(1, Math.max(0, lu / bounceDur));
  const ground4 = 1225;
  const ly = lu < 0 ? interpolate(t, [toComet, T_BOUNCE], [570, ground4], { ...clamp, easing: Easing.in(Easing.quad) }) : ground4 - 4 * q * (1 - q * 0.92) * 640;
  const lrot = lu < 0 ? -6 : -6 + lu * 34;
  const hrs = interpolate(q, [0.02, 0.86], [0, 110], clamp);
  const hmm = `${Math.floor(hrs / 60)} H ${String(Math.floor(hrs % 60)).padStart(2, "0")} MIN`;

  // ---------- scene 5: the rope; ends on frame 0 ----------
  const land = END - 0.75;
  const h5 = t < T_TIE + 0.25
    ? interpolate(t, [toRope, T_TIE + 0.25], [330, 640], { ...clamp, easing: Easing.out(Easing.quad) })
    : interpolate(t, [T_TIE + 0.25, land], [640, 0], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const taut = interpolate(t, [T_TIE, T_TIE + 0.25], [0, 1], clamp);
  const coil5 = interpolate(t, [T_TIE + 0.3, land], [0.15, 1], clamp);
  const ropeOff = interpolate(t, [land, land + 0.35], [1, 0], clamp);
  const sq5 = interpolate(t, [land - 0.02, land + 0.12, END], [0, 1, 0.75], clamp);

  const S = 1.5;
  const ground = 1230;
  const Surface = (dy: number, id: string) => (
    <g transform={`translate(540 ${ground + dy + R * S}) scale(${S})`}>
      <Rock id={id} d={ROCK} r={R} />
    </g>
  );
  const boulders = (dy: number) => (
    <g transform={`translate(0 ${dy})`}>
      <path d="M 90 1290 L 120 1225 L 190 1205 L 240 1250 L 250 1300 Z" fill="#8d82a6" stroke="#2c2444" strokeWidth={5} />
      <path d="M 905 1330 L 925 1270 L 985 1262 L 1020 1310 L 1015 1350 Z" fill="#6f6488" stroke="#2c2444" strokeWidth={5} />
    </g>
  );
  const ex = 640 + Math.sin(t * 2.2) * 24;

  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 30%, #0f3436 0%, #071a1d 50%, #030a0c 100%)", overflow: "hidden" }}>
      <AbsoluteFill>
        <Starfield seed="asteroid" count={200} drift={t < toEarth ? 10 : 22} />
      </AbsoluteFill>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="ajsky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2f9be8" />
            <stop offset="1" stopColor="#bfeaff" />
          </linearGradient>
          <radialGradient id="ajearth" cx="0.5" cy="0.0" r="0.5">
            <stop offset="0" stopColor="#7fd4ff" />
            <stop offset="0.5" stopColor="#2a86d8" />
            <stop offset="1" stopColor="#0e3a78" />
          </radialGradient>
          <filter id="ajglow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="9" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        {/* ===== scene 0 ===== */}
        {shown(0) && (
          <g transform={`translate(0 ${pos(0)})`}>
            <g transform={`translate(0 ${cam0})`}>
              {Surface(0, "r0")}
              {boulders(0)}
              <g transform="translate(800 1258)"><Peg coil={1} /></g>
              {dust(t, T_JUMP, 540, ground, 18, 340)}
              <line x1={540} x2={540} y1={ground - 10} y2={ground - h0 - 10} stroke={LIME} strokeWidth={7} strokeDasharray="4 20" strokeLinecap="round" opacity={0.9} />
              <g transform={`translate(540 ${ground + 6 - h0}) rotate(${Math.max(0, t - 1) * 5})`}>
                <Astronaut t={t} pose={{ crouch: squat0, arms: interpolate(t, [T_JUMP - 0.05, T_JUMP + 0.2], [0, 1], clamp), walk: 0, flail: interpolate(t, [1.2, 1.8], [0, 1], clamp), air: interpolate(t, [T_JUMP, T_JUMP + 0.3], [0, 1], clamp) }} />
              </g>
            </g>
          </g>
        )}

        {/* ===== scene 1: Earth ===== */}
        {shown(1) && (
          <g transform={`translate(0 ${pos(1)})`}>
            <rect y={-10} width={1080} height={1940} fill="url(#ajsky)" />
            <circle cx={860} cy={430} r={80} fill="#fff3b0" />
            {[0, 1, 2].map((i) => (
              <g key={i} transform={`translate(${130 + i * 330 + t * 22} ${470 + (i % 2) * 190}) scale(${1 + i * 0.2})`} fill="#fff" opacity={0.92}>
                <ellipse rx={90} ry={30} /><circle cx={-26} cy={-22} r={36} /><circle cx={24} cy={-30} r={46} />
              </g>
            ))}
            <path d="M 0 1120 Q 260 980 540 1090 T 1080 1040 L 1080 1930 L 0 1930 Z" fill="#4da86a" />
            <path d="M 0 1235 Q 540 1205 1080 1235 L 1080 1930 L 0 1930 Z" fill="#2f7d4d" />
            {new Array(30).fill(0).map((_, i) => <path key={i} d={`M ${i * 37} ${1262 + rnd(i) * 130} l 8 -30 l 8 30`} stroke="#7fd68c" strokeWidth={6} fill="none" strokeLinecap="round" />)}
            <ellipse cx={540} cy={1236} rx={120 - h1 * 0.4} ry={18} fill="#14452a" opacity={0.55} />
            {[T_EJUMP + 0.5, T_EJUMP + 1.55].map((t0) => {
              const k = (t - t0) / 0.4;
              return k > 0 && k < 1 ? <ellipse key={t0} cx={540} cy={1238} rx={110 + k * 260} ry={18 + k * 30} fill="none" stroke="#fff" strokeWidth={10 * (1 - k)} /> : null;
            })}
            <g transform={`translate(540 ${1236 - h1 + (Math.sin(frame * 2.1) * 5 * Math.max(0, 1 - Math.max(0, eu - 1) * 3)) * (eu > 1 ? 1 : 0)}) scale(1.12)`}>
              <Astronaut t={t} pose={{ crouch: sq1, arms: h1 / 110, walk: 0, flail: 0, air: 0 }} />
            </g>
          </g>
        )}

        {/* ===== scene 2: four minutes up ===== */}
        {shown(2) && (
          <g transform={`translate(0 ${pos(2)})`}>
            {/* Earth slides in as a giant */}
            {earthIn > 0 && (
              <g transform={`translate(0 ${(1 - earthIn) * 900})`}>
                <circle cx={540} cy={3030} r={2000} fill="#5cc3ff" opacity={0.25} />
                <circle cx={540} cy={3050} r={1975} fill="url(#ajearth)" />
                <path d="M 40 1230 Q 160 1150 320 1150 Q 420 1180 390 1250 Q 300 1330 180 1300 Z M 640 1120 Q 780 1100 930 1170 Q 980 1260 860 1290 Q 700 1260 640 1120 Z" fill="#5fb86d" opacity={0.95} />
                {[150, 345, 540, 735, 930].map((x, i) => {
                  const yb = 3050 - Math.sqrt(1975 ** 2 - (x - 540) ** 2) - 24;
                  const p = (t * 1.6 + i * 0.2) % 1;
                  return <path key={x} d={`M ${x} ${yb - 250 + p * 60} L ${x} ${yb - 70 + p * 60} m -38 -44 l 38 48 l 38 -48`} stroke="#8fe0ff" strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={barely * (0.6 + 0.4 * Math.sin(p * Math.PI))} />;
                })}
              </g>
            )}
            <g transform={`translate(540 ${900 - cy2 * s2}) scale(${s2})`}>
              <Rock id="r2" d={ROCK} r={R} />
            </g>
            {/* the ruler: one rock-width, stood on end */}
            {(() => {
              const o = win(t, toSpace + 1.2, toSpace + 1.5, HERE.end + 0.1, HERE.end + 0.35);
              const grow = interpolate(t, [toSpace + 1.2, toSpace + 2.0], [0, 1], { ...clamp, easing: ease });
              const wid = 2 * R * s2;
              const x0 = 540 - wid / 2;
              return o > 0 ? (
                <g opacity={o} stroke={ORANGE} strokeWidth={10} strokeLinecap="round" fill="none">
                  <path d={`M ${x0} ${top2[1] + wid / 2} L ${x0 + wid * grow} ${top2[1] + wid / 2}`} strokeDasharray="2 22" />
                  <path d={`M ${330} ${top2[1]} L ${330} ${top2[1] - wid * grow} M 300 ${top2[1]} h 60 M 300 ${top2[1] - wid * grow} h 60`} />
                  <path d={`M 360 ${top2[1] - wid * grow} L 780 ${top2[1] - wid * grow}`} strokeDasharray="2 24" opacity={0.7} />
                </g>
              ) : null;
            })()}
            <line x1={540} x2={ast2[0]} y1={top2[1]} y2={ast2[1]} stroke={LIME} strokeWidth={7} strokeDasharray="4 20" strokeLinecap="round" opacity={win(t, toSpace, toSpace + 0.1, PULL.start, PULL.start + 0.5)} />
            <g transform={`translate(${ast2[0]} ${ast2[1]}) scale(${interpolate(s2, [0.085, 0.44, 1], [0.26, 0.42, 0.85])}) rotate(${(t - toSpace) * 16} 0 -190)`}>
              <Astronaut t={t} pose={{ crouch: 0.1, arms: 0.75, walk: 0, flail: 1, air: 1 }} />
            </g>
            {barely > 0 && (
              <g opacity={barely}>
                <circle cx={540} cy={900 - cy2 * s2} r={92 + 8 * Math.sin(t * 6)} fill="none" stroke={ORANGE} strokeWidth={7} strokeDasharray="14 16" />
                <path d={`M 690 ${700 - cy2 * s2 + 160} l 0 34 m -10 -12 l 10 13 l 10 -13`} stroke={ORANGE} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </g>
            )}
          </g>
        )}

        {/* ===== scene 3: one step ===== */}
        {shown(3) && (
          <g transform={`translate(0 ${pos(3)})`}>
            {Surface(0, "r3")}
            {boulders(0)}
            {[300, 385, 470].map((x, i) => (t > toStep + 0.25 + i * 0.28 ? <ellipse key={x} cx={x - 30} cy={ground + 34 - i * 8} rx={34} ry={10} fill="#241d38" opacity={0.75} /> : null))}
            {dust(t, T_STEP - 0.05, 480, ground, 12, 220)}
            <path d={`M 480 ${ground - 20} L ${x3} ${ground - h3 - 20}`} stroke={ORANGE} strokeWidth={7} strokeDasharray="4 20" strokeLinecap="round" opacity={st > 0.25 ? 0.9 : 0} />
            <g transform={`translate(${x3} ${ground + 10 - h3}) rotate(${rot3} 0 -180)`}>
              <Astronaut t={t} pose={{ crouch: 0.05, arms: interpolate(st, [0.2, 0.6], [0.1, 0.8], clamp), walk: walk3, flail: interpolate(st, [0.3, 0.7], [0, 1], clamp), air: interpolate(st, [0.2, 0.5], [0, 1], clamp) }} />
            </g>
          </g>
        )}

        {/* ===== scene 4: the comet lander ===== */}
        {shown(4) && (
          <g transform={`translate(0 ${pos(4)})`}>
            {/* comet jets and dark ice */}
            {[0, 1, 2, 3].map((i) => <path key={i} d={`M ${180 + i * 250} 1330 Q ${150 + i * 260 + Math.sin(t * 2 + i) * 20} 900 ${60 + i * 320} 380`} stroke="#bff4ff" strokeWidth={60 + i * 12} opacity={0.035} fill="none" strokeLinecap="round" />)}
            <path d="M -20 1400 L 0 1290 L 120 1240 L 300 1252 L 520 1236 L 700 1262 L 860 1180 L 980 1020 L 1100 960 L 1100 1930 L -20 1930 Z" fill="#3d5560" stroke="#8fb4bd" strokeWidth={6} strokeLinejoin="round" />
            <path d="M 860 1180 L 980 1020 L 1100 960 L 1100 1930 L 900 1930 Z" fill="#263840" />
            {new Array(22).fill(0).map((_, i) => <path key={i} transform={`translate(${rnd(i) * 1080} ${1290 + rnd(i + 7) * 330}) scale(${0.6 + rnd(i + 2)})`} d="M -30 10 L -16 -20 L 18 -24 L 34 6 L 4 18 Z" fill={i % 2 ? "#54727e" : "#2b3e47"} />)}
            {dust(t, T_BOUNCE, lx - lu * 175, ground4, 18, 320)}
            {/* path travelled */}
            {lu > 0 && (
              <path
                d={new Array(30).fill(0).map((_, i) => {
                  const qq = (i / 29) * q;
                  return `${i ? "L" : "M"} ${250 + (T_BOUNCE - toComet) * 120 + qq * bounceDur * 175} ${ground4 - 60 - 4 * qq * (1 - qq * 0.92) * 640}`;
                }).join(" ")}
                stroke={LIME} strokeWidth={8} strokeDasharray="4 20" strokeLinecap="round" fill="none"
              />
            )}
            <g transform={`translate(${lx} ${ly}) rotate(${lrot} 0 -90) scale(1.25)`}>
              {[-1, 0, 1].map((k) => (
                <g key={k}>
                  <path d={`M ${k * 34} -70 L ${k * 108} -8`} stroke="#d9e4e8" strokeWidth={11} strokeLinecap="round" />
                  <ellipse cx={k * 110} cy={-4} rx={26} ry={9} fill="#d9e4e8" />
                </g>
              ))}
              <path d="M -78 -70 L -60 -176 L 60 -176 L 78 -70 Z" fill="#2a4f9e" stroke="#e8c15a" strokeWidth={8} />
              {[-30, 0, 30].map((x) => <line key={x} x1={x} x2={x * 1.2} y1={-172} y2={-74} stroke="#8fb0f0" strokeWidth={4} />)}
              <line x1={-70} x2={70} y1={-122} y2={-122} stroke="#8fb0f0" strokeWidth={4} />
              <line x1={30} x2={44} y1={-176} y2={-232} stroke="#d9e4e8" strokeWidth={7} />
              <circle cx={45} cy={-236} r={11} fill={Math.sin(t * 12) > 0 ? ORANGE : "#fff"} filter="url(#ajglow)" />
            </g>
          </g>
        )}

        {/* ===== scene 5: tie a rope, and back to frame 0 ===== */}
        {shown(5) && (
          <g transform={`translate(0 ${pos(5)})`}>
            {Surface(0, "r5")}
            {boulders(0)}
            <g transform="translate(800 1258)"><Peg coil={coil5} /></g>
            {dust(t, land, 540, ground, 12, 200)}
            {ropeOff > 0 && (
              <path
                d={`M 800 1180 Q ${ex + (1 - taut) * 260} ${ground - h5 * 0.5 + (1 - taut) * 160 + (h5 < 60 ? 60 : 0)} 548 ${ground - h5 - 150}`}
                stroke={LIME} strokeWidth={11} fill="none" strokeLinecap="round" opacity={ropeOff} filter="url(#ajglow)"
              />
            )}
            <g transform={`translate(540 ${ground + 6 - h5})`}>
              <Astronaut t={t} rope={ropeOff > 0.05} pose={{ crouch: sq5, arms: interpolate(t, [toRope, T_TIE + 0.3, land - 0.1, land + 0.1], [1, 0.75, 0.6, 0], clamp), walk: 0, flail: interpolate(t, [T_TIE + 0.2, land], [1, 0], clamp), air: interpolate(t, [land - 0.2, land], [1, 0], clamp) }} />
            </g>
          </g>
        )}
        <linearGradient id="ajfade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#030a0c" stopOpacity={0} />
          <stop offset="1" stopColor="#030a0c" stopOpacity={0.85} />
        </linearGradient>
        <rect y={1330} width={1080} height={590} fill="url(#ajfade)" />
      </svg>

      <Label color={LIME} opacity={win(t, 1.75, 1.95, HOOK.end - 0.1, HOOK.end + 0.1)}>STILL GOING UP</Label>
      <Label color={"#ffffff"} opacity={win(t, EARTH.start, EARTH.start + 0.2, EARTH.end, EARTH.end + 0.2)}>ON EARTH: 0.5 SECONDS</Label>
      <Label color={LIME} opacity={win(t, HERE.start, HERE.start + 0.2, HERE.end + 0.05, HERE.end + 0.25)}>{mmss} MIN, STILL RISING</Label>
      <Label color={ORANGE} opacity={win(t, PULL.start + 0.7, PULL.start + 0.95, PULL.end, PULL.end + 0.1)}>TINY ROCK, TINY PULL</Label>
      <Label color={ORANGE} opacity={win(t, STEP.start, STEP.start + 0.2, STEP.end + 0.1, STEP.end + 0.2)}>JUST ONE STEP</Label>
      <Label color={LIME} opacity={win(t, LANDER.start + 0.1, LANDER.start + 0.3, LANDER.end + 0.15, LANDER.end + 0.25)}>{lu < 0 ? "COMET, 2014" : hmm}</Label>
      <div
        style={{
          position: "absolute", left: 30, top: 1640, fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: PALE,
          padding: "6px 16px", borderRadius: 10, background: "rgba(8,18,18,0.8)",
          opacity: 0.75 * interpolate(t, [HOOK.end, HOOK.end + 0.4, PAYOFF.start, PAYOFF.start + 0.4], [0, 1, 1, 0], clamp),
        }}
      >
        {t > toComet + WHIP / 2 && t < toRope + WHIP / 2 ? "REAL EVENT, SIMPLIFIED" : "THOUGHT EXPERIMENT, NOT TO SCALE"}
      </div>

      <SeriesTag name="What If" n={11} accent={LIME} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={LIME} />
      <SeriesOutro name="What If" next={12} accent={LIME} />
      <Audio src={staticFile("asteroid-jump/narration.wav")} />
      <Audio src={staticFile("asteroid-jump/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
