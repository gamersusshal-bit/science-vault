import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/quartz-tick/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string, nth = 0) => line(id).words.filter((x) => norm(x.text).startsWith(w))[nth].start;

// palette: warm espresso dark, watch orange, pale quartz, mint voltage
const ORANGE = "#ff8a3d";
const QUARTZ = "#ece8ff";
const MINT = "#7dffc4";
const CREAM = "#fff6ec";
const DIM = "rgba(255,246,236,0.7)";
const RED = "#ff5a5a";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const HOOK = line("hook");
const COUNT = line("count");
const BIGGER = line("bigger");
const QZ = line("quartz");
const TWIST = line("twist");
const TICK = line("tick");
const PAYOFF = line("payoff");
const T_DROP = wordStart("hook", "spring");
const T_PEND = wordStart("hook", "pendulum");
const T_WHAT = wordStart("hook", "what");
const T_CRYSTAL = wordStart("count", "crystal");
const T_COUNTER = wordStart("count", "counter");
const T_SLOWER = wordStart("bigger", "slower");
const T_BEHIND = wordStart("bigger", "watch");
const T_SQUEEZE = wordStart("quartz", "squeeze");
const T_VOLT1 = wordStart("quartz", "voltage", 0);
const T_GIVE = wordStart("quartz", "give");
const T_BENDS = wordStart("quartz", "bends");
const T_CIRCUIT = wordStart("quartz", "circuit");
const T_HALVES = wordStart("twist", "halves");
const T_ONE = wordStart("tick", "one");
const T_MOTOR = wordStart("tick", "motor");
const T_KICKS = wordStart("tick", "kicks");
const T_TICK = wordStart("tick", "tick");
const T_DOES = wordStart("payoff", "does");

// world geometry (inside the watch)
const W = { x: 540, y: 760, r: 330 };
const FORK = { x: 540, y: 975 };
const CHIP = { x: 405, y: 870 };
const MOTOR = { x: 680, y: 870 };

const rnd = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// counter speed: 1 = true rate; the bigger crystal runs slow
const rateAt = (t: number) => interpolate(t, [BIGGER.start, T_SLOWER, QZ.start - 0.2, QZ.start + 0.2], [1, 0.72, 0.72, 1], clamp);
const C0 = COUNT.start + 0.3;
const phaseAt = (t: number) => {
  if (t <= C0) return 0;
  let p = 0;
  const dt = 1 / 60;
  for (let s = C0; s < t; s += dt) p += rateAt(s) * Math.min(dt, t - s);
  return p;
};

const camAt = (t: number) => {
  const keys = [0, T_WHAT, COUNT.start, COUNT.start + 0.8, BIGGER.start, QZ.start, TWIST.start, TWIST.start + 0.8, TICK.start + 0.3, TICK.start + 1.0, T_KICKS + 0.15, T_TICK - 0.15];
  const s = interpolate(t, keys, [1, 1, 1, 6.2, 7.4, 5.6, 7.0, 4.2, 4.2, 4.2, 4.2, 1], { ...clamp, easing: ease }) * (1 + interpolate(t, [PAYOFF.start, timeline.duration], [0, 0.14], clamp)) * (1 + interpolate(t, [0, T_WHAT], [0.06, 0], clamp));
  const fx = interpolate(t, keys, [W.x, W.x, W.x, FORK.x, FORK.x - 8, FORK.x + 6, FORK.x, CHIP.x, CHIP.x, MOTOR.x, MOTOR.x, W.x], { ...clamp, easing: ease });
  const fy = interpolate(t, keys, [W.y, W.y, W.y, FORK.y - 15, FORK.y - 22, FORK.y - 10, FORK.y - 15, CHIP.y, CHIP.y, MOTOR.y, MOTOR.y, W.y], { ...clamp, easing: ease });
  return { s, fx, fy };
};

const Label: React.FC<{ x: number; y: number; color: string; o: number; size?: number; children: React.ReactNode }> = ({ x, y, color, o, size = 38, children }) =>
  o <= 0.001 ? null : (
    <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", fontFamily: FONT, fontWeight: 700, fontSize: size, letterSpacing: 3, color, opacity: o, whiteSpace: "nowrap", textShadow: "0 3px 14px rgba(0,0,0,0.95), 0 0 4px rgba(0,0,0,0.9)" }}>
      {children}
    </div>
  );

// tick times of the main second hand: once a second from the hook, re-synced so one lands on "Tick!"
const handTicks = (t: number) => {
  let n = 0;
  for (let k = 0; T_DROP + k < T_TICK - 0.5; k++) if (T_DROP + k <= t) n++;
  if (t >= T_TICK) n++;
  for (let k = 1; T_TICK + k < 40; k++) if (T_TICK + k <= t) n++;
  return n;
};

export const QuartzTick: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const cam = camAt(t);

  // main watch
  const nT = handTicks(t);
  const lastTick = (() => {
    let best = -9;
    const cands = [T_DROP, T_TICK];
    for (let k = 0; k < 40; k++) cands.push(T_DROP + k, T_TICK + k);
    cands.forEach((c) => {
      if (c <= t && c > best && (c < T_TICK - 0.5 || c >= T_TICK)) best = c;
    });
    return best;
  })();
  const kick = interpolate(t - lastTick, [0, 0.06, 0.18], [0, 1.6, 0], clamp);
  const secAng = (nT * 6 + kick) * (Math.PI / 180);
  const faceO = interpolate(t, [T_WHAT, T_WHAT + 0.8, T_TICK - 0.6, T_TICK], [1, 0.14, 0.14, 0.22], clamp);
  const crystalGlow = interpolate(t, [T_WHAT + 0.3, T_WHAT + 1], [0, 1], clamp);

  // crystal: bigger in the break-it demo
  const big = interpolate(t, [BIGGER.start - 0.1, BIGGER.start + 0.5, QZ.start - 0.3, QZ.start + 0.2], [1, 1.3, 1.3, 1], { ...clamp, easing: ease });
  const visF = interpolate(big, [1, 1.3], [5, 2.6]);
  const ringing = t > T_CRYSTAL - 0.2 && !(t > T_SQUEEZE && t < T_CIRCUIT);
  const squeeze = interpolate(t, [T_SQUEEZE, T_SQUEEZE + 0.35, T_GIVE - 0.2, T_GIVE], [0, 1, 1, 0], clamp);
  const bend = interpolate(t, [T_BENDS - 0.3, T_BENDS, T_CIRCUIT - 0.2, T_CIRCUIT], [0, 1, 1, 0], clamp);
  const amp = ringing ? 3.6 : 0;
  const prong = amp * Math.sin(2 * Math.PI * visF * t) - squeeze * 4 + bend * 5;

  // counter
  const ph = phaseAt(t);
  const count = Math.floor((ph % 1) * 32768);
  const realTicks = Math.max(0, Math.floor(t - C0));
  const watchTicks = Math.floor(ph);
  const counterO = interpolate(t, [COUNT.start + 0.3, COUNT.start + 0.7, QZ.start - 0.2, QZ.start + 0.2], [0, 1, 1, 0], clamp);
  const lagO = interpolate(t, [BIGGER.start + 0.2, BIGGER.start + 0.6, QZ.start - 0.2, QZ.start + 0.2], [0, 1, 1, 0], clamp);

  // halving chain (16 levels: 32,768 down to 1 per second)
  const chainO = interpolate(t, [TWIST.start + 0.5, TWIST.start + 0.9, TICK.start + 0.6, TICK.start + 1.0], [0, 1, 1, 0], clamp);
  const rowsShown = interpolate(t, [T_HALVES - 0.2, TWIST.end - 0.1], [1, 16], clamp);

  // motor pulse and rotor
  const pulseF = interpolate(t, [T_ONE - 0.1, T_MOTOR + 0.1], [0, 1], { ...clamp, easing: ease });
  const rotor = interpolate(t, [T_KICKS - 0.05, T_KICKS + 0.15], [0, 180], clamp) + interpolate(t, [T_TICK + 0.95, T_TICK + 1.1], [0, 180], clamp);
  const tickFlash = interpolate(t, [T_TICK - 0.02, T_TICK + 0.06, T_TICK + 0.5], [0, 1, 0], clamp);

  const endA = interpolate(t, [PAYOFF.start, PAYOFF.start + 0.4], [0, 1], clamp);
  const endB = interpolate(t, [T_DOES - 0.4, T_DOES], [0, 1], clamp);

  // fork drawing (world units)
  const fk = (s: number) => {
    const h = 58 * s;
    const w = 8 * s;
    const sep = 12 * s;
    const base = FORK.y + 26 * s;
    const joint = base - 14 * s;
    const top = joint - h;
    const glow = 0.45 + 0.55 * crystalGlow;
    const prongPath = (cx: number, dir: number) => {
      const tipOff = dir * prong * s;
      const midOff = tipOff * 0.45;
      return `M ${cx - w / 2} ${joint} Q ${cx - w / 2 + midOff} ${(joint + top) / 2} ${cx - w / 2 + tipOff} ${top} L ${cx + w / 2 + tipOff} ${top} Q ${cx + w / 2 + midOff} ${(joint + top) / 2} ${cx + w / 2} ${joint} Z`;
    };
    const elec = squeeze > 0.05 || (t > T_GIVE && t < TWIST.start) ? MINT : "#d6a64a";
    const hum = ringing ? 1 : 0;
    return (
      <g>
        <rect x={FORK.x - 30 * s} y={top - 10 * s} width={60 * s} height={h + 50 * s} rx={16 * s} fill="rgba(255,255,255,0.05)" stroke="rgba(236,232,255,0.35)" strokeWidth={1.2} />
        {hum > 0 &&
          [0, 1, 2].map((k) => {
            const life = (t * visF * 0.5 + k / 3) % 1;
            return <circle key={k} cx={FORK.x} cy={top + 8 * s} r={(14 + life * 26) * s} fill="none" stroke={ORANGE} strokeWidth={2.2} opacity={(1 - life) * 0.85 * crystalGlow} />;
          })}
        <path d={prongPath(FORK.x - sep, -1)} fill={QUARTZ} opacity={glow} />
        <path d={prongPath(FORK.x + sep, 1)} fill={QUARTZ} opacity={glow} />
        <rect x={FORK.x - sep - w / 2} y={joint - 1} width={2 * sep + w} height={8 * s} rx={2 * s} fill={QUARTZ} opacity={glow} />
        <rect x={FORK.x - w / 2} y={joint + 6 * s} width={w} height={10 * s} fill={QUARTZ} opacity={glow} />
        <rect x={FORK.x - sep - 1} y={top + 8 * s} width={2} height={h * 0.55} fill={elec} opacity={0.95} transform={`translate(${-prong * s * 0.3} 0)`} />
        <rect x={FORK.x + sep - 1} y={top + 8 * s} width={2} height={h * 0.55} fill={elec} opacity={0.95} transform={`translate(${prong * s * 0.3} 0)`} />
      </g>
    );
  };

  // chain rows (screen space)
  const rows: React.ReactNode[] = [];
  if (chainO > 0.01) {
    for (let k = 0; k <= 15; k++) {
      const shown = interpolate(rowsShown, [k, k + 0.6], [0, 1], clamp);
      if (shown <= 0) continue;
      const f = 32768 / Math.pow(2, k);
      const y = 400 + k * 42;
      const spacing = 1500 / f;
      const ticks: React.ReactNode[] = [];
      if (spacing < 6) {
        ticks.push(<rect key="solid" x={150} y={y - 9} width={660} height={18} rx={4} fill={ORANGE} opacity={0.55 + 0.25 * Math.sin(t * 40 + k)} />);
      } else {
        const off = (t * 1500) % spacing;
        for (let x = off; x < 660; x += spacing) ticks.push(<rect key={x} x={150 + x} y={y - 13} width={5} height={26} fill={ORANGE} />);
      }
      const ledOn = f > 15 ? 1 : (t * f) % 1 < 0.5 ? 1 : 0.15;
      rows.push(
        <g key={k} opacity={shown}>
          <rect x={146} y={y - 16} width={668} height={32} rx={8} fill="rgba(0,0,0,0.55)" stroke="rgba(255,138,61,0.35)" strokeWidth={2} />
          {ticks}
          <circle cx={850} cy={y} r={12} fill={k === 15 ? MINT : ORANGE} opacity={ledOn} style={{ filter: `drop-shadow(0 0 8px ${k === 15 ? MINT : ORANGE})` }} />
        </g>,
      );
    }
  }

  const tdots: React.ReactNode[] = [];
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const r1 = W.r - (i % 5 === 0 ? 34 : 18);
    tdots.push(<line key={i} x1={W.x + Math.sin(a) * r1} y1={W.y - Math.cos(a) * r1} x2={W.x + Math.sin(a) * (W.r - 8)} y2={W.y - Math.cos(a) * (W.r - 8)} stroke={CREAM} strokeWidth={i % 5 === 0 ? 7 : 3} opacity={0.35 + 0.65 * faceO} />);
  }

  const noIcons = interpolate(t, [T_DROP - 0.1, T_DROP + 0.2, T_WHAT + 0.4, T_WHAT + 0.8], [0, 1, 1, 0], clamp);
  const pendO = interpolate(t, [T_PEND - 0.1, T_PEND + 0.2], [0, 1], clamp) * noIcons;

  // wires
  const wireChipMotor = `M ${CHIP.x + 60} ${CHIP.y} L ${MOTOR.x - 40} ${MOTOR.y}`;
  const wireForkChip = `M ${FORK.x - 20} ${FORK.y + 20} Q ${CHIP.x} ${FORK.y + 30} ${CHIP.x} ${CHIP.y + 60}`;

  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #2a1d16 0%, #120c09 75%)" }}>
      <Audio src={staticFile("quartz-tick/narration.wav")} />
      <Audio src={staticFile("quartz-tick/bed.wav")} volume={0.6} />

      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute" }}>
        <g transform={`translate(540 ${interpolate(Math.min(cam.s, 6.2), [1, 6.2], [760, 820])}) scale(${cam.s}) translate(${-cam.fx} ${-cam.fy})`}>
          {/* strap */}
          <rect x={W.x - 150} y={W.y - W.r - 330} width={300} height={360} rx={30} fill="#3b2a20" />
          <rect x={W.x - 150} y={W.y + W.r - 30} width={300} height={360} rx={30} fill="#3b2a20" />
          {/* case */}
          <circle cx={W.x} cy={W.y} r={W.r + 34} fill="#b9b2a8" />
          <circle cx={W.x} cy={W.y} r={W.r + 20} fill="#6f6860" />
          <rect x={W.x + W.r + 20} y={W.y - 26} width={36} height={52} rx={8} fill="#b9b2a8" />
          {/* movement (visible as the face fades) */}
          <circle cx={W.x} cy={W.y} r={W.r} fill="#1d2a24" />
          {Array.from({ length: 8 }).map((_, i) => (
            <circle key={i} cx={W.x + Math.cos(i) * 210} cy={W.y + Math.sin(i * 1.7) * 200} r={20 + rnd(i) * 30} fill="none" stroke="#2f4a3e" strokeWidth={3} />
          ))}
          {/* battery */}
          <circle cx={W.x} cy={W.y - 170} r={92} fill="#9aa0a8" stroke="#d8dde3" strokeWidth={5} />
          <text x={W.x} y={W.y - 160} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={34} fill="#3a3f46">+</text>
          {/* chip */}
          <rect x={CHIP.x - 60} y={CHIP.y - 60} width={120} height={120} rx={10} fill="#0d0f12" stroke="#4b5560" strokeWidth={3} />
          {Array.from({ length: 6 }).map((_, i) => (
            <g key={i}>
              <rect x={CHIP.x - 52 + i * 19} y={CHIP.y - 70} width={8} height={10} fill="#c9a24a" />
              <rect x={CHIP.x - 52 + i * 19} y={CHIP.y + 60} width={8} height={10} fill="#c9a24a" />
            </g>
          ))}
          {/* motor: coil + rotor */}
          <rect x={MOTOR.x - 40} y={MOTOR.y - 46} width={34} height={92} rx={6} fill="#c06a2c" />
          {Array.from({ length: 9 }).map((_, i) => (
            <line key={i} x1={MOTOR.x - 40} y1={MOTOR.y - 40 + i * 10} x2={MOTOR.x - 6} y2={MOTOR.y - 40 + i * 10} stroke="#e8954f" strokeWidth={2} />
          ))}
          <g transform={`rotate(${rotor} ${MOTOR.x + 28} ${MOTOR.y})`}>
            <circle cx={MOTOR.x + 28} cy={MOTOR.y} r={24} fill="#c0392b" />
            <path d={`M ${MOTOR.x + 4} ${MOTOR.y} A 24 24 0 0 1 ${MOTOR.x + 52} ${MOTOR.y} Z`} fill="#2e6fd1" />
          </g>
          <path d={wireChipMotor} stroke="#c9a24a" strokeWidth={3} fill="none" />
          <path d={wireForkChip} stroke="#c9a24a" strokeWidth={2} fill="none" />
          {pulseF > 0.01 && pulseF < 0.999 && (
            <circle cx={CHIP.x + 60 + (MOTOR.x - 40 - CHIP.x - 60) * pulseF} cy={CHIP.y} r={7} fill={MINT} style={{ filter: `drop-shadow(0 0 6px ${MINT})` }} />
          )}
          {/* crystal */}
          {fk(big)}
          {/* squeeze clamps */}
          {squeeze > 0.01 && (
            <g opacity={squeeze}>
              <path d={`M ${FORK.x - 62} ${FORK.y - 20} l ${18 + squeeze * 6} 0`} stroke={CREAM} strokeWidth={5} strokeLinecap="round" fill="none" />
              <path d={`M ${FORK.x - 38 + squeeze * 6} ${FORK.y - 27} l 8 7 l -8 7`} stroke={CREAM} strokeWidth={4} fill="none" />
              <path d={`M ${FORK.x + 62} ${FORK.y - 20} l ${-18 - squeeze * 6} 0`} stroke={CREAM} strokeWidth={5} strokeLinecap="round" fill="none" />
              <path d={`M ${FORK.x + 38 - squeeze * 6} ${FORK.y - 27} l -8 7 l 8 7`} stroke={CREAM} strokeWidth={4} fill="none" />
              <text x={FORK.x - 22} y={FORK.y - 50} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={16} fill={MINT}>+</text>
              <text x={FORK.x + 22} y={FORK.y - 50} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={16} fill={MINT}>−</text>
            </g>
          )}
          {/* circuit loop keeping it ringing */}
          {(() => {
            const o = interpolate(t, [T_GIVE, T_GIVE + 0.3, TWIST.start + 0.3, TWIST.start + 0.8], [0, 1, 1, 0], clamp);
            if (o <= 0.01) return null;
            const loop = `M ${FORK.x - 16} ${FORK.y - 20} L ${FORK.x - 34} ${FORK.y - 20} L ${FORK.x - 34} ${FORK.y + 44} L ${FORK.x + 34} ${FORK.y + 44} L ${FORK.x + 34} ${FORK.y - 20} L ${FORK.x + 16} ${FORK.y - 20}`;
            const run = t > T_CIRCUIT - 0.1;
            return (
              <g opacity={o}>
                <path d={loop} stroke={MINT} strokeWidth={1.6} fill="none" strokeDasharray={run ? "3 3" : "none"} strokeDashoffset={-t * 30} />
                <rect x={FORK.x - 12} y={FORK.y + 38} width={24} height={12} rx={2} fill="#0d0f12" stroke={MINT} strokeWidth={1} />
              </g>
            );
          })()}
          {/* face */}
          <circle cx={W.x} cy={W.y} r={W.r} fill="#f4ede2" opacity={faceO} />
          {tdots}
          {/* hands */}
          <line x1={W.x} y1={W.y} x2={W.x + Math.sin(2.1) * 180} y2={W.y - Math.cos(2.1) * 180} stroke="#2a211c" strokeWidth={16} strokeLinecap="round" opacity={0.3 + 0.7 * faceO} />
          <line x1={W.x} y1={W.y} x2={W.x + Math.sin(-0.6) * 250} y2={W.y - Math.cos(-0.6) * 250} stroke="#2a211c" strokeWidth={11} strokeLinecap="round" opacity={0.3 + 0.7 * faceO} />
          <line x1={W.x - Math.sin(secAng) * 50} y1={W.y + Math.cos(secAng) * 50} x2={W.x + Math.sin(secAng) * 290} y2={W.y - Math.cos(secAng) * 290} stroke={ORANGE} strokeWidth={6} strokeLinecap="round" />
          <circle cx={W.x} cy={W.y} r={14} fill={ORANGE} />
        </g>
      </svg>

      {/* hook: no spring, no pendulum */}
      {noIcons > 0.01 && (
        <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
          <g opacity={noIcons}>
            <path d={Array.from({ length: 9 }).map((_, i) => `${i === 0 ? "M" : "L"} ${150 + (i % 2) * 70} ${1170 + i * 16}`).join(" ")} stroke={CREAM} strokeWidth={8} fill="none" />
            <line x1={120} y1={1160} x2={250} y2={1310} stroke={RED} strokeWidth={10} />
          </g>
          <g opacity={pendO}>
            <line x1={920} y1={1160} x2={920 + Math.sin(t * 3) * 40} y2={1280} stroke={CREAM} strokeWidth={6} />
            <circle cx={920 + Math.sin(t * 3) * 40} cy={1290} r={22} fill={CREAM} />
            <line x1={860} y1={1160} x2={990} y2={1310} stroke={RED} strokeWidth={10} />
          </g>
        </svg>
      )}
      <Label x={185} y={1350} color={CREAM} o={noIcons} size={34}>NO SPRING</Label>
      <Label x={895} y={1350} color={CREAM} o={pendO} size={34}>NO PENDULUM</Label>
      <Label x={540} y={1250} color={QUARTZ} o={crystalGlow * interpolate(t, [T_WHAT + 0.5, T_WHAT + 0.8, COUNT.start + 0.3, COUNT.start + 0.6], [0, 1, 1, 0], clamp)} size={40}>WHAT'S THIS?</Label>

      {/* counter HUD */}
      {counterO > 0.01 && (
        <div style={{ position: "absolute", left: 90, top: 250, width: 900, opacity: counterO, fontFamily: FONT, fontWeight: 700 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", color: CREAM, textShadow: "0 3px 12px rgba(0,0,0,0.9)" }}>
            <span style={{ fontSize: 34, letterSpacing: 3 }}>VIBRATIONS</span>
            <span style={{ fontSize: 60, color: ORANGE, fontVariantNumeric: "tabular-nums" }}>
              {count.toLocaleString("en-US")}
              <span style={{ fontSize: 36, color: DIM }}> / 32,768</span>
            </span>
          </div>
          <div style={{ marginTop: 10, height: 36, borderRadius: 18, background: "rgba(255,255,255,0.08)", border: `4px solid ${t > T_COUNTER - 0.2 && t < T_COUNTER + 1.5 ? ORANGE : "rgba(255,246,236,0.35)"}`, overflow: "hidden" }}>
            <div style={{ width: `${(ph % 1) * 100}%`, height: "100%", background: `linear-gradient(90deg, #a8461a, ${ORANGE})` }} />
          </div>
          <div style={{ marginTop: 8, fontSize: 32, letterSpacing: 2, color: DIM, textAlign: "right" }}>FULL = 1 TICK</div>
        </div>
      )}
      <Label x={540} y={1270} color={DIM} o={interpolate(t, [COUNT.start + 0.8, COUNT.start + 1.2, BIGGER.start, BIGGER.start + 0.2], [0, 1, 1, 0], clamp)} size={32}>QUARTZ CRYSTAL · SLOWED DOWN</Label>

      {/* lag dial: real time vs this watch */}
      {lagO > 0.01 && (
        <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: lagO }}>
          <circle cx={180} cy={760} r={100} fill="rgba(0,0,0,0.6)" stroke={CREAM} strokeWidth={5} />
          {[realTicks, watchTicks].map((n, i) => {
            const a = (n * 6 * 4 * Math.PI) / 180;
            return <line key={i} x1={180} y1={760} x2={180 + Math.sin(a) * 85} y2={760 - Math.cos(a) * 85} stroke={i === 0 ? "rgba(255,255,255,0.8)" : ORANGE} strokeWidth={i === 0 ? 5 : 9} strokeLinecap="round" />;
          })}
          <circle cx={180} cy={760} r={9} fill={ORANGE} />
        </svg>
      )}
      <Label x={180} y={905} color="rgba(255,255,255,0.85)" o={lagO} size={32}>REAL TIME</Label>
      <Label x={180} y={950} color={ORANGE} o={lagO} size={32}>THIS WATCH</Label>
      <Label x={540} y={1340} color={RED} o={interpolate(t, [T_BEHIND, T_BEHIND + 0.3, QZ.start - 0.2, QZ.start + 0.1], [0, 1, 1, 0], clamp)} size={40}>FALLING BEHIND</Label>
      <Label x={540} y={1270} color={CREAM} o={interpolate(t, [BIGGER.start + 0.2, BIGGER.start + 0.5, QZ.start - 0.2, QZ.start + 0.1], [0, 1, 1, 0], clamp)} size={38}>BIGGER CRYSTAL = SLOWER</Label>

      {/* quartz labels */}
      <Label x={540} y={330} color={MINT} o={interpolate(t, [T_VOLT1 - 0.1, T_VOLT1 + 0.2, T_GIVE - 0.2, T_GIVE], [0, 1, 1, 0], clamp)} size={44}>SQUEEZE → VOLTAGE</Label>
      <Label x={540} y={330} color={MINT} o={interpolate(t, [T_BENDS - 0.2, T_BENDS + 0.1, T_CIRCUIT - 0.2, T_CIRCUIT], [0, 1, 1, 0], clamp)} size={44}>VOLTAGE → BEND</Label>
      <Label x={540} y={330} color={MINT} o={interpolate(t, [T_CIRCUIT, T_CIRCUIT + 0.2, TWIST.start, TWIST.start + 0.3], [0, 1, 1, 0], clamp)} size={44}>CIRCUIT KEEPS IT RINGING</Label>
      <Label x={540} y={1300} color={DIM} o={interpolate(t, [T_SQUEEZE, T_SQUEEZE + 0.3, TWIST.start, TWIST.start + 0.3], [0, 1, 1, 0], clamp)} size={32}>QUARTZ CRYSTAL · SIMPLIFIED</Label>

      {/* halving chain */}
      {chainO > 0.01 && (
        <>
          <AbsoluteFill style={{ background: `rgba(10,7,5,${0.9 * chainO})` }} />
          <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: chainO }}>
            {rows}
          </svg>
        </>
      )}
      <Label x={540} y={320} color={CREAM} o={chainO} size={38}>THE CHIP: HALF, HALF, HALF…</Label>
      <Label x={940} y={400} color={ORANGE} o={chainO * interpolate(rowsShown, [0.5, 1], [0, 1], clamp)} size={30}>32,768</Label>
      <Label x={940} y={400 + 15 * 42} color={MINT} o={chainO * interpolate(rowsShown, [15.4, 16], [0, 1], clamp)} size={34}>1</Label>
      <Label x={540} y={1110} color={MINT} o={chainO * interpolate(rowsShown, [15.4, 16], [0, 1], clamp)} size={40}>1 PULSE A SECOND</Label>
      <Label x={540} y={1250} color={MINT} o={interpolate(t, [T_MOTOR - 0.2, T_MOTOR + 0.1, T_KICKS + 0.3, T_KICKS + 0.6], [0, 1, 1, 0], clamp)} size={40}>MOTOR KICKS</Label>

      {/* payoff */}
      <div style={{ position: "absolute", top: 210, left: 60, width: 960, padding: "18px 0", borderRadius: 30, background: `rgba(18,12,9,${0.88 * endA})`, textAlign: "center", fontFamily: FONT }}>
        <div style={{ fontWeight: 700, fontSize: 46, color: CREAM, opacity: endA, transform: `translateY(${20 * (1 - endA)}px)` }}>THE HAND DOESN'T KEEP TIME.</div>
        <div style={{ fontWeight: 700, fontSize: 88, lineHeight: 1.1, color: ORANGE, opacity: endB, transform: `scale(${0.8 + 0.2 * endB})` }}>THE CRYSTAL DOES.</div>
      </div>

      <Label x={540} y={1250} color={ORANGE} o={tickFlash} size={90}>TICK!</Label>
      <AbsoluteFill style={{ background: `rgba(255,170,90,${0.22 * tickFlash})`, pointerEvents: "none" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.45) 100%)", pointerEvents: "none" }} />
      <SeriesTag name="How It Works" n={20} accent={ORANGE} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={ORANGE} />
      <SeriesOutro name="How It Works" next={21} accent={ORANGE} />
    </AbsoluteFill>
  );
};
