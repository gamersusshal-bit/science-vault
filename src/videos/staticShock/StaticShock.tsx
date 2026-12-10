import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/static-shock/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string, nth = 0) => line(id).words.filter((x) => norm(x.text).startsWith(w))[nth].start;

// palette: winter night navy, electric cyan charge, brass knob, crimson carpet; summer = warm olive
const CYAN = "#5ee7ff";
const BRASS = "#f0bf5a";
const CREAM = "#eef4ff";
const DIM = "rgba(238,244,255,0.72)";
const RED = "#ff5470";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const HOOK = line("hook");
const REWIND = line("rewind");
const SUMMER = line("summer");
const STEPS = line("steps");
const TWIST = line("twist");
const BREAKS = line("breaks");
const PAYOFF = line("payoff");
const T_DROP = wordStart("hook", "doorknob");
const T_EVERY = wordStart("rewind", "every");
const T_CROSS = wordStart("rewind", "cross");
const T_LEAK = wordStart("summer", "leaks");
const T_NOSPARK = wordStart("summer", "spark");
const T_SCRAPE = wordStart("steps", "scrape");
const T_DRY = wordStart("steps", "dry");
const T_AIRQ = wordStart("twist", "air");
const T_JUMP = wordStart("twist", "jump");
const T_PUSH = wordStart("breaks", "push");
const T_BREAK = wordStart("breaks", "breaks");
const T_LEAP = wordStart("breaks", "leap");
const T_FLASH = wordStart("breaks", "flash");
const T_YOU = wordStart("payoff", "you");

// world geometry
const FLOOR = 1300;
const KNOB = { x: 812, y: 1005, r: 26 };
const DOOR_X = 720;
const X_START = 250;
const X_DOOR = 560;
const LINE_LEVEL = 0.8;

const rnd = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// person x position over time
const personX = (t: number) => {
  if (t < REWIND.start) return X_DOOR;
  if (t < T_EVERY) return interpolate(t, [REWIND.start, REWIND.start + 0.45], [X_DOOR, X_START], { ...clamp, easing: ease });
  if (t < SUMMER.start) return interpolate(t, [T_EVERY, REWIND.end], [X_START, 450], clamp);
  if (t < STEPS.start - 0.3) return interpolate(t, [SUMMER.start, T_NOSPARK - 0.35], [450, X_DOOR], clamp);
  if (t < STEPS.start) return interpolate(t, [STEPS.start - 0.3, STEPS.start], [X_DOOR, X_START], { ...clamp, easing: ease });
  return interpolate(t, [STEPS.start, TWIST.start - 0.2], [X_START, X_DOOR], clamp);
};
const walking = (t: number) =>
  (t > T_EVERY && t < SUMMER.start) || (t > SUMMER.start && t < T_NOSPARK - 0.35) || (t > STEPS.start && t < TWIST.start - 0.2);

// finger gap to the knob (world px) when reaching; reach 0..1
const reachAt = (t: number) => {
  if (t < REWIND.start) return interpolate(t, [REWIND.start - 0.4, REWIND.start], [1, 0], clamp);
  if (t < STEPS.start - 0.3) return interpolate(t, [T_NOSPARK - 0.4, T_NOSPARK - 0.1, STEPS.start - 0.5, STEPS.start - 0.3], [0, 1, 1, 0], clamp);
  return interpolate(t, [TWIST.start - 0.4, TWIST.start], [0, 1], clamp);
};
const gapAt = (t: number) => {
  if (t < REWIND.start) return interpolate(t, [0, T_DROP, T_DROP + 0.25, 2.2], [70, 10, 34, 40], clamp);
  if (t < STEPS.start) return interpolate(t, [T_NOSPARK - 0.3, T_NOSPARK], [40, 0], clamp);
  return interpolate(t, [T_PUSH - 0.3, T_BREAK], [80, 22], { ...clamp, easing: ease });
};

// charge 0..1
const chargeAt = (t: number) => {
  if (t < REWIND.start) return interpolate(t, [T_DROP, T_DROP + 0.12], [0.93, 0], clamp);
  if (t < SUMMER.start) {
    // stepwise climb, one notch per stride
    const k = Math.max(0, (t - T_EVERY) / 0.42);
    const steps = Math.floor(k) + Math.min(1, (k % 1) * 4);
    return Math.min(0.55, steps * 0.065);
  }
  if (t < STEPS.start - 0.3) return interpolate(t, [SUMMER.start + 0.2, T_LEAK + 0.8], [0.55, 0.06], { ...clamp, easing: ease });
  if (t < STEPS.start) return 0;
  if (t < T_FLASH) {
    const k = Math.max(0, (t - STEPS.start) / 0.42);
    const steps = Math.floor(k) + Math.min(1, (k % 1) * 4);
    const base = Math.min(0.79, steps * 0.075);
    return base + interpolate(t, [T_PUSH, T_BREAK], [0, 0.16], clamp);
  }
  return interpolate(t, [T_FLASH, T_FLASH + 0.1], [0.95, 0], clamp);
};

const summerAt = (t: number) => interpolate(t, [SUMMER.start - 0.2, SUMMER.start + 0.3, STEPS.start - 0.4, STEPS.start], [0, 1, 1, 0], clamp);

const camAt = (t: number) => {
  const gx = KNOB.x - KNOB.r - 40;
  const s0 = interpolate(t, [0, 1.2, 3.2, TWIST.start, TWIST.start + 1.0, T_FLASH + 0.3, PAYOFF.start + 0.2], [2.0, 1.8, 1, 1, 3.1, 3.1, 1], { ...clamp, easing: ease });
  const drift = interpolate(t, [TWIST.start + 1.0, T_FLASH], [0, 0.5], clamp) * interpolate(t, [T_FLASH, T_FLASH + 0.3], [1, 0], clamp);
  const s = s0 + drift + interpolate(t, [PAYOFF.start + 0.2, timeline.duration], [0, 0.15], clamp);
  const fx = interpolate(s0, [1, 3.1], [540, gx], clamp);
  const fy = interpolate(s0, [1, 3.1], [960, KNOB.y], clamp) + interpolate(t, [PAYOFF.start + 0.2, timeline.duration], [0, 60], clamp);
  return { s, fx, fy };
};

const Label: React.FC<{ x: number; y: number; color: string; o: number; size?: number; children: React.ReactNode }> = ({ x, y, color, o, size = 38, children }) =>
  o <= 0.001 ? null : (
    <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", fontFamily: FONT, fontWeight: 700, fontSize: size, letterSpacing: 3, color, opacity: o, whiteSpace: "nowrap", textShadow: "0 3px 14px rgba(0,0,0,0.95), 0 0 4px rgba(0,0,0,0.9)" }}>
      {children}
    </div>
  );

const bolt = (x1: number, y1: number, x2: number, y2: number, seed: number, jag: number) => {
  const n = 7;
  const pts = [`M ${x1} ${y1}`];
  for (let i = 1; i < n; i++) {
    const f = i / n;
    const off = (rnd(seed * 13 + i) - 0.5) * jag;
    pts.push(`L ${x1 + (x2 - x1) * f} ${y1 + (y2 - y1) * f + off}`);
  }
  pts.push(`L ${x2} ${y2}`);
  return pts.join(" ");
};

export const StaticShock: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const sm = summerAt(t);
  const q = chargeAt(t);
  const px = personX(t);
  const walk = walking(t);
  const phase = (px - X_START) / 38;
  const swing = walk ? Math.sin(phase) : 0;
  const bob = walk ? Math.abs(Math.sin(phase)) * 8 : 0;
  const reach = reachAt(t);
  const gap = gapAt(t);
  const cam = camAt(t);

  // flashes
  const flash1 = interpolate(t, [T_DROP - 0.02, T_DROP + 0.05, T_DROP + 0.4], [0, 1, 0], clamp);
  const flash2 = interpolate(t, [T_FLASH - 0.02, T_FLASH + 0.06, T_FLASH + 0.7], [0, 1, 0], clamp);
  const shake = flash2 * 14 * Math.sin(t * 90) + flash1 * 8 * Math.sin(t * 80);

  // body geometry
  const headY = 790 - bob;
  const shoulder = { x: px + 18, y: 930 - bob };
  const handHang = { x: px + 30 + swing * 26, y: 1110 - bob };
  const handReach = { x: KNOB.x - KNOB.r - gap - 6, y: KNOB.y };
  const hand = { x: handHang.x + (handReach.x - handHang.x) * reach, y: handHang.y + (handReach.y - handHang.y) * reach };
  const legL = { x: px - 20 + swing * 46, y: FLOOR - 10 };
  const legR = { x: px + 20 - swing * 46, y: FLOOR - 10 };

  // charge dots on the body
  const nDots = Math.round(q * 70);
  const dots: React.ReactNode[] = [];
  for (let i = 0; i < nDots; i++) {
    const a = rnd(i * 3 + 1);
    const b = rnd(i * 7 + 2);
    let x: number;
    let y: number;
    if (i % 5 === 0) {
      x = px + (a - 0.5) * 70;
      y = headY + (b - 0.5) * 70;
    } else if (i % 7 === 3) {
      const crowd = interpolate(t, [TWIST.start, T_BREAK], [0, 1], clamp) * (t < T_FLASH ? 1 : 0);
      const f = a + (1 - a) * crowd * 0.85;
      x = shoulder.x + (hand.x - shoulder.x) * f;
      y = shoulder.y + (hand.y - shoulder.y) * f;
    } else {
      x = px + (a - 0.5) * 92;
      y = 880 - bob + b * 250;
    }
    const jit = Math.sin(t * 9 + i) * 2.5;
    dots.push(<circle key={i} cx={x + jit} cy={y - jit} r={6} fill={CYAN} opacity={0.75 + 0.25 * Math.sin(t * 6 + i * 1.3)} style={{ filter: `drop-shadow(0 0 6px ${CYAN})` }} />);
  }

  // electrons hopping from carpet into the shoes while walking in winter
  const hops: React.ReactNode[] = [];
  if (walk && sm < 0.5) {
    for (let i = 0; i < 6; i++) {
      const life = (t * 2.4 + i / 6) % 1;
      const foot = i % 2 ? legL : legR;
      hops.push(<circle key={i} cx={foot.x + (rnd(i) - 0.5) * 40} cy={FLOOR + 30 - life * 70} r={6} fill={CYAN} opacity={1 - life} />);
    }
  }

  // leaking charge in summer: dots drift off the body to the droplets
  const leaks: React.ReactNode[] = [];
  if (sm > 0.2 && t < STEPS.start - 0.3) {
    for (let i = 0; i < 14; i++) {
      const life = (t * 0.9 + i / 14) % 1;
      const sx = px + (rnd(i * 5) - 0.5) * 90;
      const sy = 900 + rnd(i * 9) * 220;
      const ang = rnd(i * 11) * Math.PI * 2;
      leaks.push(<circle key={i} cx={sx + Math.cos(ang) * life * 240} cy={sy + Math.sin(ang) * life * 160 - life * 60} r={5} fill={CYAN} opacity={(1 - life) * sm * interpolate(q, [0.06, 0.2], [0.2, 1], clamp)} />);
    }
  }

  // water droplets (summer) / snow (winter window)
  const drops: React.ReactNode[] = [];
  if (sm > 0.01) {
    for (let i = 0; i < 26; i++) {
      const x = 160 + rnd(i * 17) * 860;
      const y = 420 + ((rnd(i * 23) * 820 + t * 22) % 820);
      drops.push(<path key={i} d={`M ${x} ${y - 12} Q ${x + 9} ${y + 2} ${x} ${y + 8} Q ${x - 9} ${y + 2} ${x} ${y - 12} Z`} fill="#8fd3ff" opacity={0.55 * sm} />);
    }
  }
  const snow: React.ReactNode[] = [];
  for (let i = 0; i < 18; i++) {
    const x = 340 + rnd(i * 31) * 210;
    const y = 470 + ((rnd(i * 41) * 220 + t * 40) % 220);
    snow.push(<circle key={i} cx={x} cy={y} r={3 + rnd(i) * 3} fill="#ffffff" opacity={0.85 * (1 - sm)} />);
  }

  // air molecules in the gap (visible when zoomed)
  const gx0 = hand.x + 6;
  const gx1 = KNOB.x - KNOB.r + 2;
  const zoomed = interpolate(cam.s, [1.8, 2.6], [0, 1], clamp);
  const broken = interpolate(t, [T_BREAK - 0.05, T_BREAK + 0.25], [0, 1], clamp);
  const mols: React.ReactNode[] = [];
  if (zoomed > 0.01 && t < T_FLASH + 0.4) {
    for (let i = 0; i < 18; i++) {
      const mx = gx0 + 8 + rnd(i * 3) * Math.max(4, gx1 - gx0 - 16);
      const my = KNOB.y - 34 + rnd(i * 5) * 68;
      const strain = interpolate(t, [T_PUSH, T_BREAK], [0, 1], clamp);
      const jx = Math.sin(t * (20 + 30 * strain) + i) * (1 + 4 * strain) + Math.sin(t * 1.7 + i * 2.3) * 6;
      mols.push(
        <g key={i} opacity={zoomed}>
          <circle cx={mx + jx} cy={my + Math.cos(t * 1.3 + i) * 5} r={4} fill={broken > 0.5 ? "#ffe9a8" : "#9aa7c7"} opacity={0.9} />
          {broken > 0.01 && <circle cx={mx + jx + 4 + broken * 8} cy={my - broken * 7} r={2.4} fill={CYAN} opacity={broken} />}
        </g>,
      );
    }
  }

  // field lines across the gap
  const field = interpolate(t, [T_AIRQ, T_PUSH, T_BREAK], [0, 0.3, 1], clamp) * (t < T_FLASH ? 1 : 0);
  const fieldLines: React.ReactNode[] = [];
  if (field > 0.01) {
    const n = 3 + Math.round(field * 6);
    for (let i = 0; i < n; i++) {
      const dy = (i - (n - 1) / 2) * (30 / n) * 2.2;
      fieldLines.push(<path key={i} d={`M ${gx0} ${KNOB.y + dy * 0.5} Q ${(gx0 + gx1) / 2} ${KNOB.y + dy} ${gx1} ${KNOB.y + dy * 0.6}`} stroke={field > 0.85 ? "#ffd166" : CYAN} strokeWidth={2} strokeDasharray="5 5" strokeDashoffset={-t * 40} fill="none" opacity={0.4 + 0.6 * field} />);
    }
  }

  // electron stream across the gap
  const stream: React.ReactNode[] = [];
  const streamOn = interpolate(t, [T_LEAP - 0.1, T_LEAP + 0.2, T_FLASH, T_FLASH + 0.2], [0, 1, 1, 0], clamp);
  if (streamOn > 0.01) {
    for (let i = 0; i < 18; i++) {
      const f = (t * 3 + i / 18) % 1;
      stream.push(<circle key={i} cx={gx0 + (gx1 - gx0) * f} cy={KNOB.y + Math.sin(i * 2.1 + t * 8) * 10} r={3.5} fill={CYAN} opacity={streamOn} />);
    }
  }

  const boltOn1 = interpolate(t, [T_DROP - 0.03, T_DROP, T_DROP + 0.25], [0, 1, 0], clamp);
  const boltOn2 = interpolate(t, [T_FLASH - 0.03, T_FLASH, T_FLASH + 0.45], [0, 1, 0], clamp);
  const noSpark = interpolate(t, [T_NOSPARK - 0.05, T_NOSPARK + 0.2, STEPS.start - 0.45, STEPS.start - 0.3], [0, 1, 1, 0], clamp);

  const wallTop = interpolate(sm, [0, 1], [0, 1]);
  const bgTop = `rgb(${Math.round(12 + 40 * wallTop)},${Math.round(20 + 34 * wallTop)},${Math.round(48 - 22 * wallTop)})`;
  const bgBot = `rgb(${Math.round(20 + 50 * wallTop)},${Math.round(34 + 34 * wallTop)},${Math.round(74 - 40 * wallTop)})`;

  const endA = interpolate(t, [PAYOFF.start, PAYOFF.start + 0.4], [0, 1], clamp);
  const endB = interpolate(t, [T_YOU - 0.35, T_YOU + 0.05], [0, 1], clamp);
  const bodyGlow = Math.min(1, q * 1.1) + endB * 0.6;

  // magnifier (carpet -> shoe) during the "steps" line
  const magO = interpolate(t, [STEPS.start + 0.1, STEPS.start + 0.5, T_DRY + 0.2, T_DRY + 0.6], [0, 1, 1, 0], clamp);
  const MAG = { x: 770, y: 470, r: 180 };

  const meterOver = q >= LINE_LEVEL - 0.005;

  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${bgTop}, ${bgBot})` }}>
      <Audio src={staticFile("static-shock/narration.wav")} />
      <Audio src={staticFile("static-shock/bed.wav")} volume={0.6} />

      <AbsoluteFill style={{ transform: `translate(${shake}px, ${shake * 0.4}px)` }}>
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <g transform={`translate(540 960) scale(${cam.s}) translate(${-cam.fx} ${-cam.fy})`}>
            {/* wall panels */}
            {[0, 1, 2, 3, 4].map((i) => (
              <rect key={i} x={-200 + i * 300} y={300} width={4} height={FLOOR - 300} fill="rgba(255,255,255,0.05)" />
            ))}
            {/* window */}
            <g opacity={t < REWIND.start ? interpolate(cam.s, [1.25, 1.6], [1, 0], clamp) : 1}>
            <rect x={330} y={440} width={240} height={280} rx={10} fill={sm > 0.5 ? "#7fc8ff" : "#0a1636"} stroke="#c9d6f2" strokeWidth={10} />
            {sm > 0.01 && <circle cx={500} cy={510} r={44} fill="#ffe27a" opacity={sm} />}
            {sm > 0.01 && <rect x={335} y={640} width={230} height={75} fill="#5fbf5a" opacity={sm} />}
            {snow}
            <rect x={340} y={640} width={220} height={12} fill="#ffffff" opacity={0.8 * (1 - sm)} />
            <line x1={450} y1={440} x2={450} y2={720} stroke="#c9d6f2" strokeWidth={8} />
            </g>
            {/* door */}
            <rect x={DOOR_X} y={520} width={300} height={FLOOR - 520} fill="#6b4a2e" stroke="#3e2a18" strokeWidth={8} />
            <rect x={DOOR_X + 40} y={570} width={220} height={300} rx={8} fill="none" stroke="#4e3420" strokeWidth={6} />
            <rect x={DOOR_X + 40} y={1060} width={220} height={190} rx={8} fill="none" stroke="#4e3420" strokeWidth={6} />
            <rect x={KNOB.x - 8} y={KNOB.y - 46} width={34} height={92} rx={10} fill="#a77b2c" />
            <circle cx={KNOB.x} cy={KNOB.y} r={KNOB.r} fill={BRASS} stroke="#8a6420" strokeWidth={4} />
            <circle cx={KNOB.x - 8} cy={KNOB.y - 9} r={8} fill="#fff2c4" opacity={0.8} />
            {/* carpet */}
            <rect x={-400} y={FLOOR} width={1900} height={140} fill="#7a2234" />
            {Array.from({ length: 70 }).map((_, i) => (
              <line key={i} x1={-400 + i * 28} y1={FLOOR + 4} x2={-396 + i * 28} y2={FLOOR + 22} stroke="#a5354d" strokeWidth={4} strokeLinecap="round" />
            ))}
            {drops}
            {/* person */}
            <g>
              <ellipse cx={px} cy={1010 - bob} rx={95} ry={250} fill={CYAN} opacity={0.12 * bodyGlow} />
              <line x1={px - 20} y1={1110 - bob} x2={legL.x} y2={legL.y} stroke="#3c4a6b" strokeWidth={34} strokeLinecap="round" />
              <line x1={px + 20} y1={1110 - bob} x2={legR.x} y2={legR.y} stroke="#46577d" strokeWidth={34} strokeLinecap="round" />
              <ellipse cx={legL.x + 14} cy={FLOOR - 6} rx={34} ry={14} fill="#1b1f2a" />
              <ellipse cx={legR.x + 14} cy={FLOOR - 6} rx={34} ry={14} fill="#1b1f2a" />
              <rect x={px - 55} y={870 - bob} width={110} height={260} rx={50} fill="#d9663f" />
              <circle cx={px} cy={headY} r={56} fill="#e7b48a" />
              <path d={`M ${px - 56} ${headY - 8} Q ${px} ${headY - 90} ${px + 56} ${headY - 8} Q ${px + 30} ${headY - 40} ${px - 56} ${headY - 8} Z`} fill="#3a2a22" />
              <circle cx={px + 24} cy={headY - 6} r={6} fill="#1b1f2a" />
              <line x1={shoulder.x} y1={shoulder.y} x2={hand.x} y2={hand.y} stroke="#c9552f" strokeWidth={30} strokeLinecap="round" />
              <circle cx={hand.x} cy={hand.y} r={17} fill="#e7b48a" />
              {dots}
              {hops}
              {leaks}
            </g>
            {mols}
            {fieldLines}
            {stream}
            {boltOn1 > 0.01 && <path d={bolt(hand.x + 12, hand.y, KNOB.x - KNOB.r, KNOB.y, frame, 18)} stroke="#ffffff" strokeWidth={5} fill="none" opacity={boltOn1} style={{ filter: `drop-shadow(0 0 10px ${CYAN})` }} />}
            {boltOn2 > 0.01 && <path d={bolt(gx0, KNOB.y, gx1, KNOB.y, frame, 22)} stroke="#ffffff" strokeWidth={6} fill="none" opacity={boltOn2} style={{ filter: `drop-shadow(0 0 8px ${CYAN}) drop-shadow(0 0 18px ${CYAN})` }} />}
            {noSpark > 0.01 && (
              <g opacity={noSpark}>
                <circle cx={KNOB.x - KNOB.r - 6} cy={KNOB.y - 70} r={34} fill="none" stroke={RED} strokeWidth={7} />
                <line x1={KNOB.x - KNOB.r - 30} y1={KNOB.y - 46} x2={KNOB.x - KNOB.r + 18} y2={KNOB.y - 94} stroke={RED} strokeWidth={7} />
              </g>
            )}
          </g>
        </svg>
      </AbsoluteFill>

      {/* magnifier: carpet fibres to shoe sole */}
      {magO > 0.01 && (
        <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: magO }}>
          <defs>
            <clipPath id="magc">
              <circle cx={MAG.x} cy={MAG.y} r={MAG.r} />
            </clipPath>
          </defs>
          <line x1={MAG.x - 80} y1={MAG.y + 180} x2={px} y2={FLOOR - 20} stroke={CREAM} strokeWidth={4} strokeDasharray="10 8" opacity={0.6} />
          <g clipPath="url(#magc)">
            <rect x={MAG.x - MAG.r} y={MAG.y - MAG.r} width={MAG.r * 2} height={MAG.r * 2} fill="#140d1c" />
            <rect x={MAG.x - MAG.r} y={MAG.y - 120 + Math.sin(t * 7) * 6} width={MAG.r * 2} height={70} fill="#1b1f2a" />
            {Array.from({ length: 16 }).map((_, i) => (
              <path key={i} d={`M ${MAG.x - MAG.r + 15 + i * 26} ${MAG.y + MAG.r} Q ${MAG.x - MAG.r + 5 + i * 26 + Math.sin(t * 6 + i) * 8} ${MAG.y + 20} ${MAG.x - MAG.r + 18 + i * 26} ${MAG.y - 40}`} stroke="#b33a55" strokeWidth={12} fill="none" strokeLinecap="round" />
            ))}
            {Array.from({ length: 12 }).map((_, i) => {
              const life = (t * 1.6 + i / 12) % 1;
              const x = MAG.x - 160 + rnd(i * 7) * 320;
              return <circle key={i} cx={x} cy={MAG.y - 30 - life * 70} r={9} fill={CYAN} opacity={1 - life * 0.6} style={{ filter: `drop-shadow(0 0 6px ${CYAN})` }} />;
            })}
          </g>
          <circle cx={MAG.x} cy={MAG.y} r={MAG.r} fill="none" stroke={CREAM} strokeWidth={10} />
        </svg>
      )}
      <Label x={MAG.x} y={MAG.y - 85} color={CREAM} o={magO} size={34}>SHOE</Label>
      <Label x={MAG.x} y={MAG.y + 150} color="#ffb3c2" o={magO} size={34}>CARPET</Label>
      <Label x={MAG.x} y={MAG.y + MAG.r + 50} color={CYAN} o={magO} size={38}>ELECTRONS HOP ON</Label>

      {/* charge meter HUD */}
      <div style={{ position: "absolute", left: 60, top: 300, width: 300, fontFamily: FONT, fontWeight: 700, opacity: 1 - endA }}>
        <div style={{ fontSize: 34, letterSpacing: 3, color: CREAM, textShadow: "0 3px 12px rgba(0,0,0,0.9)" }}>CHARGE</div>
        <div style={{ position: "relative", marginTop: 14, width: 64, height: 640, borderRadius: 32, background: "rgba(255,255,255,0.08)", border: `4px solid ${meterOver ? "#ffd166" : "rgba(238,244,255,0.45)"}`, overflow: "hidden", boxShadow: meterOver ? "0 0 40px rgba(255,209,102,0.7)" : "none" }}>
          <div style={{ position: "absolute", bottom: 0, width: "100%", height: `${q * 100}%`, background: `linear-gradient(0deg, #2a7fff, ${CYAN})` }} />
        </div>
        <div style={{ position: "absolute", left: -6, top: 14 + 52 + 640 * (1 - LINE_LEVEL), width: 90, height: 6, background: "#ffd166", boxShadow: `0 0 ${14 + 20 * interpolate(t, [T_CROSS, T_CROSS + 0.3, T_CROSS + 1.2], [0, 1, 0], clamp)}px #ffd166` }} />
        <div style={{ position: "absolute", left: 96, top: 14 + 52 + 640 * (1 - LINE_LEVEL) - 22, fontSize: 32, letterSpacing: 2, color: "#ffd166", textShadow: "0 3px 12px rgba(0,0,0,0.95)", transform: `scale(${1 + 0.25 * interpolate(t, [T_CROSS, T_CROSS + 0.3, T_CROSS + 1.2], [0, 1, 0], clamp)})`, transformOrigin: "left center" }}>
          ZAP LINE
        </div>
      </div>

      {/* season chip */}
      <Label x={540} y={262} color={sm > 0.5 ? "#ffe27a" : "#bfe9ff"} o={interpolate(t, [HOOK.end, HOOK.end + 0.3, TWIST.start - 0.3, TWIST.start], [0, 1, 1, 0], clamp)} size={40}>
        {sm > 0.5 ? "DAMP SUMMER AIR" : t < STEPS.start ? (t < T_EVERY ? "◀◀ REWIND" : "DRY WINTER AIR") : t < T_DRY ? "DRY WINTER AIR" : "NOWHERE TO GO"}
      </Label>
      <Label x={540} y={1195} color={RED} o={noSpark} size={44}>NO SPARK</Label>
      <Label x={760} y={330} color={CYAN} o={interpolate(t, [T_LEAK, T_LEAK + 0.3, STEPS.start - 0.45, STEPS.start - 0.3], [0, 1, 1, 0], clamp)} size={36}>CHARGE LEAKS AWAY</Label>

      {/* zoomed-in labels */}
      <Label x={540} y={590} color={CREAM} o={zoomed * interpolate(t, [T_AIRQ, T_AIRQ + 0.3, T_BREAK - 0.2, T_BREAK], [0, 1, 1, 0], clamp)} size={42}>AIR: AN INSULATOR</Label>
      <Label x={540} y={1240} color={CYAN} o={zoomed * interpolate(t, [T_JUMP, T_JUMP + 0.3, T_PUSH - 0.1, T_PUSH + 0.1], [0, 1, 1, 0], clamp)} size={60}>?</Label>
      <Label x={540} y={1240} color="#ffd166" o={zoomed * interpolate(t, [T_PUSH, T_PUSH + 0.3, T_BREAK - 0.2, T_BREAK], [0, 1, 1, 0], clamp)} size={40}>PUSH GROWS AS THE GAP SHRINKS</Label>
      <Label x={540} y={590} color="#ffe9a8" o={zoomed * interpolate(t, [T_BREAK, T_BREAK + 0.2, T_FLASH, T_FLASH + 0.3], [0, 1, 1, 0], clamp)} size={42}>AIR BREAKS DOWN</Label>
      <Label x={540} y={1240} color={CYAN} o={zoomed * interpolate(t, [T_LEAP, T_LEAP + 0.2, T_FLASH + 0.5, T_FLASH + 0.8], [0, 1, 1, 0], clamp)} size={42}>ELECTRONS LEAP →</Label>
      <Label x={540} y={1240} color={DIM} o={interpolate(t, [1.0, 1.3, HOOK.end - 0.2, HOOK.end], [0, 1, 1, 0], clamp)} size={34}>SIMPLIFIED</Label>

      {/* payoff */}
      <div style={{ position: "absolute", top: 330, left: 160, width: 880, padding: "20px 0", borderRadius: 30, background: `rgba(6,10,22,${0.85 * endA})`, textAlign: "center", fontFamily: FONT }}>
        <div style={{ fontWeight: 700, fontSize: 44, color: CREAM, opacity: endA, transform: `translateY(${20 * (1 - endA)}px)` }}>THE SPARK WASN'T IN THE DOORKNOB.</div>
        <div style={{ fontWeight: 700, fontSize: 96, lineHeight: 1.1, color: CYAN, opacity: endB, transform: `scale(${0.8 + 0.2 * endB})`, textShadow: `0 0 30px rgba(94,231,255,${0.6 * endB})` }}>IT WAS YOU.</div>
      </div>

      <AbsoluteFill style={{ background: `rgba(220,248,255,${0.75 * Math.max(flash1 * 0.7, flash2)})`, pointerEvents: "none" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.45) 100%)", pointerEvents: "none" }} />
      <SeriesTag name="Why It Happens" n={18} accent={CYAN} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={CYAN} />
      <SeriesOutro name="Why It Happens" next={19} accent={CYAN} />
    </AbsoluteFill>
  );
};
