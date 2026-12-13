import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { Starfield } from "../../primitives/Starfield";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/moon-one-face/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string, nth = 0) => line(id).words.filter((x) => norm(x.text).startsWith(w))[nth].start;

// palette: deep indigo space, moon gold (near side), far-side pink, ocean blue, cream HUD
const GOLD = "#ffcf5c";
const PINK = "#ff4f9a";
const OCEAN = "#2f7fd8";
const LAND = "#5cc27a";
const CREAM = "#fff4dc";
const RED = "#ff5a4e";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const win = (t: number, a: number, b: number, c: number, d: number) => interpolate(t, [a, b, c, d], [0, 1, 1, 0], clamp);

const HOOK = line("hook");
const METER = line("meter");
const NOSPIN = line("nospin");
const BULGE = line("bulge");
const BRAKE = line("brake");
const CLIMAX = line("climax");
const PAYOFF = line("payoff");
const T_SPIN = wordStart("hook", "spinning");
const T_BACK = wordStart("hook", "back");
const T_COUNT = wordStart("meter", "count");
const T_SWING = wordStart("nospin", "swing");
const T_STRETCH = wordStart("bulge", "stretches");
const T_POINT = wordStart("bulge", "pointing");
const T_ONCE = wordStart("brake", "once");
const T_DRAGGED = wordStart("brake", "dragged");
const T_MATCHED = wordStart("brake", "matched");
const T_BOTH = wordStart("climax", "both");
const T_SLOWS = wordStart("climax", "slows");
const T_DRIFTS = wordStart("climax", "drifts");
const T_LOCKED = wordStart("payoff", "locked");

// ---------- world ----------
const EX = 540;
const EY = 820;
const ER = 108;
const OR0 = 380;
const MR = 86;
const TAU = Math.PI * 2;

// orbit angle keyframes (screen angle, y down; PI/2 = Moon straight below Earth)
const THB = Math.PI / 2 + 6 * Math.PI; // Moon below Earth when the bulge line starts
const K_T = [0, METER.start, METER.end + 0.1, NOSPIN.end + 0.2, BULGE.start, BRAKE.start, BRAKE.end, CLIMAX.end, timeline.duration];
const K_A = [
  THB - 0.05 - Math.PI - TAU - 1.1,
  THB - 0.05 - Math.PI - TAU,
  THB - 0.05 - Math.PI,
  THB - 0.05,
  THB,
  THB + 0.15,
  THB + 0.4,
  THB + 1.4,
  THB + 2.3,
];
const theta = (t: number) => interpolate(t, K_T, K_A, clamp);

const T_NS0 = METER.end + 0.1; // spin switched off
const T_NS1 = BULGE.start - 0.1; // spin back on
const T_B0 = T_ONCE - 0.1; // flashback spin starts
const T_B1 = T_MATCHED + 0.3; // locked
const EXTRA_TURNS = 5;

const extraSpin = (t: number) => {
  if (t < T_B0 || t > T_B1 + 0.01) return 0;
  const u = (t - T_B0) / (T_B1 - T_B0);
  return EXTRA_TURNS * TAU * (1 - (1 - u) ** 2) - EXTRA_TURNS * TAU; // ends at 0 (a whole number of turns)
};
const spinRate = (t: number) => {
  if (t < T_B0 || t > T_B1) return 0;
  const u = (t - T_B0) / (T_B1 - T_B0);
  return 1 - u;
};

const moonFace = (t: number) => {
  const th = theta(t);
  const locked = th + Math.PI;
  if (t >= T_NS0 && t < T_NS1) return theta(T_NS0) + Math.PI; // no spin: face fixed in space
  if (t >= T_NS1 && t < T_NS1 + 0.5) {
    const k = interpolate(t, [T_NS1, T_NS1 + 0.5], [0, 1], { ...clamp, easing: ease });
    return theta(T_NS0) + Math.PI + (locked - (theta(T_NS0) + Math.PI)) * k;
  }
  return locked + extraSpin(t);
};

const Label: React.FC<{ x: number; y: number; color: string; opacity: number; size?: number; children: React.ReactNode; bg?: boolean }> = ({
  x, y, color, opacity, size = 36, children, bg = true,
}) => (
  <div
    style={{
      position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", fontFamily: FONT, fontWeight: 700,
      fontSize: size, letterSpacing: 3, color, opacity, whiteSpace: "nowrap", textShadow: "0 2px 12px rgba(0,0,0,0.95)",
      padding: bg ? "6px 16px" : 0, borderRadius: 12, background: bg ? "rgba(8,6,28,0.72)" : "none",
      border: bg ? `2px solid ${color}55` : "none",
    }}
  >
    {children}
  </div>
);

// Moon drawn at local origin: gold near half points along +x before rotation by `face`.
const Moon: React.FC<{ id: string; x: number; y: number; face: number; axis: number; stretch: number; glow: number }> = ({
  id, x, y, face, axis, stretch, glow,
}) => {
  const fdeg = (face * 180) / Math.PI;
  const adeg = (axis * 180) / Math.PI;
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <clipPath id={`mclip-${id}`}>
          <ellipse cx={0} cy={0} rx={MR * stretch} ry={MR / Math.sqrt(stretch)} transform={`rotate(${adeg})`} />
        </clipPath>
      </defs>
      <ellipse cx={0} cy={0} rx={MR * stretch + 14} ry={MR / Math.sqrt(stretch) + 14} transform={`rotate(${adeg})`} fill={GOLD} opacity={0.12 + 0.25 * glow} />
      <g clipPath={`url(#mclip-${id})`}>
        <g transform={`rotate(${fdeg})`}>
          <rect x={-200} y={-200} width={200} height={400} fill={PINK} />
          <rect x={0} y={-200} width={200} height={400} fill={GOLD} />
          {/* near-side dark patches (generic) */}
          <circle cx={30} cy={-22} r={20} fill="#c99a2e" />
          <circle cx={46} cy={20} r={15} fill="#c99a2e" />
          <circle cx={14} cy={30} r={9} fill="#c99a2e" />
          {/* far-side craters */}
          <circle cx={-34} cy={-26} r={9} fill="#c42f72" />
          <circle cx={-46} cy={14} r={12} fill="#c42f72" />
          <circle cx={-18} cy={34} r={7} fill="#c42f72" />
          <circle cx={-20} cy={0} r={5} fill="#c42f72" />
          <line x1={0} y1={-200} x2={0} y2={200} stroke="#2a1440" strokeWidth={3} opacity={0.6} />
        </g>
      </g>
      <ellipse cx={0} cy={0} rx={MR * stretch} ry={MR / Math.sqrt(stretch)} transform={`rotate(${adeg})`} fill="none" stroke={CREAM} strokeWidth={3} opacity={0.7} />
      {/* face marker: an arrow from the centre of the near side */}
      <g transform={`rotate(${fdeg})`}>
        <line x1={MR * 0.15} y1={0} x2={MR * stretch + 26} y2={0} stroke={CREAM} strokeWidth={6} strokeLinecap="round" />
        <polygon points={`${MR * stretch + 42},0 ${MR * stretch + 22},-12 ${MR * stretch + 22},12`} fill={CREAM} />
      </g>
    </g>
  );
};

export const MoonOneFace: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // ---------- orbit radius (grows in the climax; exaggerated) ----------
  const growK = interpolate(t, [T_DRIFTS, CLIMAX.end], [0, 1], { ...clamp, easing: ease });
  const OR = OR0 + 46 * growK;
  const th = theta(t);
  const mx = EX + OR * Math.cos(th);
  const my = EY + OR * Math.sin(th);
  const face = moonFace(t);
  const toEarth = th + Math.PI;

  // ---------- bulge ----------
  const bulgeK = interpolate(t, [T_STRETCH, T_STRETCH + 0.8], [0, 1], { ...clamp, easing: ease }) *
    interpolate(t, [CLIMAX.start + 0.2, CLIMAX.start + 1.0], [1, 0.25], clamp);
  const lag = 0.55 * spinRate(t);
  const axis = toEarth + lag;
  const stretch = 1 + 0.32 * bulgeK;

  // ---------- camera ----------
  const zoom = interpolate(t, [BULGE.start - 0.3, BULGE.start + 0.6, BRAKE.end - 0.2, CLIMAX.start + 0.9], [0, 1, 1, 0], { ...clamp, easing: ease });
  const hookPush = interpolate(t, [0, HOOK.end], [1.08, 1.0], { ...clamp, easing: ease });
  const climaxPull = interpolate(t, [CLIMAX.start + 0.5, CLIMAX.end], [1, 0.92], { ...clamp, easing: ease });
  const scale = (1 + 0.65 * zoom) * hookPush * climaxPull;
  const fx = EX + (mx * 0.8 + EX * 0.2 - EX) * zoom;
  const fy = EY + (my * 0.8 + EY * 0.2 - EY) * zoom;
  const ax = 540;
  const ay = 820 + 260 * zoom;
  const shakeAmp = 10 * Math.exp(-Math.max(0, t - T_SPIN) * 6) * (t >= T_SPIN ? 1 : 0) + 14 * Math.exp(-Math.max(0, t - T_SLOWS) * 5) * (t >= T_SLOWS ? 1 : 0);
  const sx = Math.sin(frame * 2.1) * shakeAmp;
  const sy = Math.cos(frame * 1.7) * shakeAmp;
  const cam = `translate(${ax - fx * scale + sx} ${ay - fy * scale + sy}) scale(${scale})`;
  const toScreen = (x: number, y: number) => ({ x: ax - fx * scale + sx + x * scale, y: ay - fy * scale + sy + y * scale });

  // ---------- Earth ----------
  const earthSlow = interpolate(t, [T_SLOWS - 0.2, T_SLOWS + 2.5], [1, 0.35], clamp);
  const earthSpin = t * 1.6 * (t < T_SLOWS ? 1 : 0) + (t >= T_SLOWS ? T_SLOWS * 1.6 + (t - T_SLOWS) * 1.6 * earthSlow : 0);
  const oceanBulge = interpolate(t, [T_BOTH, T_BOTH + 0.8], [0, 1], { ...clamp, easing: ease }) * interpolate(t, [PAYOFF.start, PAYOFF.start + 0.8], [1, 0.4], clamp);

  // ---------- flashes ----------
  const spinFlash = interpolate(t, [T_SPIN, T_SPIN + 0.6], [1, 0], clamp) * (t >= T_SPIN ? 1 : 0);
  const lockFlash = interpolate(t, [T_MATCHED + 0.25, T_MATCHED + 1.0], [1, 0], clamp) * (t >= T_MATCHED + 0.25 ? 1 : 0);
  const payFlash = interpolate(t, [T_LOCKED, T_LOCKED + 0.8], [1, 0], clamp) * (t >= T_LOCKED ? 1 : 0);

  // ---------- HUD ----------
  const meterOn = win(t, METER.start - 0.2, METER.start + 0.3, NOSPIN.end, NOSPIN.end + 0.4);
  const orbitFrac = interpolate(t, [METER.start, METER.end + 0.1], [0, 1], clamp);
  const days = orbitFrac * 27.3;
  const spun = ((face - moonFace(METER.start)) / TAU);
  const turnsShown = t < METER.end + 0.1 ? Math.max(0, Math.floor(spun + 0.0001)) : 1;
  const turnPop = interpolate(t, [METER.end + 0.05, METER.end + 0.4], [1.5, 1], clamp);
  const noSpinOn = win(t, NOSPIN.start - 0.1, NOSPIN.start + 0.3, NOSPIN.end + 0.1, NOSPIN.end + 0.5);
  const brakeOn = win(t, T_ONCE - 0.3, T_ONCE + 0.2, BRAKE.end + 0.3, BRAKE.end + 0.6);
  const spinBar = t < T_B0 ? 1 : t > T_B1 ? 0 : spinRate(t);
  const climaxOn = win(t, CLIMAX.start, CLIMAX.start + 0.4, CLIMAX.end + 0.2, CLIMAX.end + 0.6);
  const dayLen = interpolate(t, [T_SLOWS, T_SLOWS + 2.5], [0, 1], { ...clamp, easing: ease });
  const driftLen = interpolate(t, [T_DRIFTS, CLIMAX.end], [0, 1], { ...clamp, easing: ease });

  // ---------- inset: the Moon as seen from Earth ----------
  const delta = face - toEarth; // 0 = near side faces us
  const k = Math.cos(delta);
  const limbRight = Math.sin(delta) < 0;
  const IR = 82;
  const limbSweep = limbRight ? 1 : 0;
  const termSweep = limbRight ? (k > 0 ? 1 : 0) : k > 0 ? 0 : 1;
  const nearPath = `M 0 ${-IR} A ${IR} ${IR} 0 0 ${limbSweep} 0 ${IR} A ${Math.max(0.5, Math.abs(k) * IR)} ${IR} 0 0 ${termSweep} 0 ${-IR} Z`;
  const backShows = interpolate(k, [-0.2, 0.3], [1, 0], clamp);

  // ---------- labels ----------
  const ms = toScreen(mx, my);
  const es = toScreen(EX, EY);
  const hookLabels = win(t, -1, -0.5, HOOK.end - 0.2, HOOK.end + 0.3);
  const frontDir = { x: Math.cos(face), y: Math.sin(face) };
  const titleOn = win(t, -1, -0.5, HOOK.end, HOOK.end + 0.4);
  const bulgeLabel = win(t, T_STRETCH + 0.5, T_STRETCH + 0.9, BULGE.end + 0.1, BULGE.end + 0.4);
  const pullArrows = win(t, T_STRETCH, T_STRETCH + 0.5, T_B1, T_B1 + 0.4);
  const tugOn = win(t, T_DRAGGED - 0.1, T_DRAGGED + 0.3, T_B1, T_B1 + 0.3);
  const matchBanner = win(t, T_MATCHED + 0.25, T_MATCHED + 0.5, BRAKE.end + 0.2, BRAKE.end + 0.5);
  const lockTether = interpolate(t, [T_LOCKED - 0.2, T_LOCKED + 0.4], [0, 1], clamp);
  const sameFace = win(t, PAYOFF.start, PAYOFF.start + 0.4, 99, 100);

  // spin-trail arc around the Moon (shows that it IS turning)
  const trailOn = Math.max(win(t, 0, 0.1, HOOK.end, HOOK.end + 0.3), win(t, T_COUNT - 0.2, T_COUNT + 0.2, METER.end + 0.1, METER.end + 0.4), brakeOn * (t < T_B1 ? 1 : 0));

  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, #1a1450 0%, #0a0726 55%, #030210 100%)", overflow: "hidden" }}>
      <Audio src={staticFile("moon-one-face/narration.wav")} />
      <Audio src={staticFile("moon-one-face/bed.wav")} volume={0.6} />
      <Starfield seed="moonface" count={220} drift={4} />

      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <g transform={cam}>
          {/* old orbit (dashed) and current orbit */}
          <circle cx={EX} cy={EY} r={OR0} fill="none" stroke={CREAM} strokeWidth={2.5} strokeDasharray="10 14" opacity={0.35} />
          {growK > 0.01 && <circle cx={EX} cy={EY} r={OR} fill="none" stroke={GOLD} strokeWidth={3} opacity={0.6 * climaxOn + 0.3} />}
          {/* drift ruler */}
          {growK > 0.01 && (
            <g opacity={climaxOn}>
              <line x1={EX + OR0} y1={EY} x2={EX + OR} y2={EY} stroke={GOLD} strokeWidth={8} />
              <line x1={EX + OR0} y1={EY - 22} x2={EX + OR0} y2={EY + 22} stroke={GOLD} strokeWidth={5} />
              <line x1={EX + OR} y1={EY - 22} x2={EX + OR} y2={EY + 22} stroke={GOLD} strokeWidth={5} />
            </g>
          )}
          {/* Earth's gravity pull arrows on the Moon */}
          {pullArrows > 0.01 && (
            <g opacity={pullArrows}>
              {[-0.5, 0, 0.5].map((o, i) => {
                const a = toEarth + o * 0.35;
                const x1 = mx + Math.cos(a) * (MR * stretch + 30);
                const y1 = my + Math.sin(a) * (MR * stretch + 30);
                const len = 55 + 12 * Math.sin(t * 6 + i);
                const x2 = x1 + Math.cos(toEarth) * len;
                const y2 = y1 + Math.sin(toEarth) * len;
                return (
                  <g key={i}>
                    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#7fd4ff" strokeWidth={6} strokeLinecap="round" />
                    <circle cx={x2} cy={y2} r={8} fill="#7fd4ff" />
                  </g>
                );
              })}
            </g>
          )}
          {/* tug-back arc: Earth drags the leading bulge back */}
          {tugOn > 0.01 && (() => {
            const r = MR * stretch + 34;
            const a0 = axis;
            const a1 = toEarth;
            const p0 = { x: mx + r * Math.cos(a0), y: my + r * Math.sin(a0) };
            const p1 = { x: mx + r * Math.cos(a1), y: my + r * Math.sin(a1) };
            return (
              <g opacity={tugOn}>
                <path d={`M ${p0.x} ${p0.y} A ${r} ${r} 0 0 0 ${p1.x} ${p1.y}`} fill="none" stroke={RED} strokeWidth={10} strokeLinecap="round" />
                <circle cx={p1.x} cy={p1.y} r={12} fill={RED} />
              </g>
            );
          })()}
          {/* lock tether */}
          {lockTether > 0.01 && (
            <line x1={EX} y1={EY} x2={mx} y2={my} stroke={GOLD} strokeWidth={5} strokeDasharray="14 12" strokeDashoffset={-t * 60} opacity={0.75 * lockTether} />
          )}

          {/* Earth */}
          <g transform={`translate(${EX} ${EY})`}>
            <ellipse cx={0} cy={0} rx={ER + 10 + 34 * oceanBulge} ry={ER + 10 - 6 * oceanBulge} transform={`rotate(${((toEarth + Math.PI + 0.3 * oceanBulge) * 180) / Math.PI})`} fill="#8fd8ff" stroke="#bfeaff" strokeWidth={3} opacity={0.08 + 0.4 * oceanBulge} />
            <circle r={ER} fill={OCEAN} />
            <g transform={`rotate(${(earthSpin * 180) / Math.PI})`}>
              <path d="M -40 -60 q 30 -20 55 0 q 10 25 -15 40 q -30 8 -45 -15 z" fill={LAND} />
              <path d="M 20 25 q 35 -5 45 20 q -5 30 -35 28 q -22 -18 -10 -48 z" fill={LAND} />
              <path d="M -75 10 q 15 -12 25 5 q -2 22 -20 20 z" fill={LAND} />
              <line x1={0} y1={0} x2={ER - 6} y2={0} stroke={CREAM} strokeWidth={4} opacity={0.5} />
            </g>
            <circle r={ER} fill="none" stroke="#9fd6ff" strokeWidth={4} opacity={0.6} />
          </g>

          {/* spin trail */}
          {trailOn > 0.01 && (
            <g opacity={trailOn * 0.9}>
              {[0, 1, 2].map((i) => {
                const a = face - 0.5 - i * 0.55;
                const r = MR * stretch + 22;
                return <circle key={i} cx={mx + r * Math.cos(a)} cy={my + r * Math.sin(a)} r={9 - i * 2.5} fill={CREAM} opacity={1 - i * 0.3} />;
              })}
            </g>
          )}
          {/* spin flash ring */}
          {spinFlash > 0 && <circle cx={mx} cy={my} r={MR + 20 + (1 - spinFlash) * 80} fill="none" stroke={GOLD} strokeWidth={8} opacity={spinFlash} />}
          {lockFlash > 0 && <circle cx={mx} cy={my} r={MR + 30 + (1 - lockFlash) * 110} fill="none" stroke={GOLD} strokeWidth={10} opacity={lockFlash} />}
          {payFlash > 0 && <circle cx={mx} cy={my} r={MR + 30 + (1 - payFlash) * 90} fill="none" stroke={GOLD} strokeWidth={8} opacity={payFlash} />}

          <Moon id="main" x={mx} y={my} face={face} axis={axis} stretch={stretch} glow={lockFlash} />
        </g>
      </svg>

      {/* ---------- in-world labels (screen space) ---------- */}
      <Label x={Math.min(960, Math.max(120, ms.x + frontDir.x * 165))} y={ms.y + frontDir.y * 165} color={GOLD} opacity={hookLabels}>FRONT</Label>
      <Label x={Math.min(960, Math.max(120, ms.x - frontDir.x * 165))} y={ms.y - frontDir.y * 165} color={PINK} opacity={hookLabels}>BACK</Label>
      <Label x={540} y={1290} color={CREAM} size={50} opacity={titleOn}>WHERE IS ITS BACK?</Label>
      <Label x={es.x} y={es.y + (ER + 50) * scale} color="#9fd6ff" opacity={win(t, -1, -0.5, METER.end, METER.end + 0.4)} size={34}>EARTH</Label>
      <Label x={300} y={1180} color={RED} size={48} opacity={noSpinOn}>NO SPIN</Label>
      <Label x={540} y={790} color="#7fd4ff" opacity={bulgeLabel} size={36}>STRETCHED (EXAGGERATED)</Label>
      <Label x={540} y={815} color={CREAM} size={44} opacity={win(t, T_ONCE - 0.3, T_ONCE + 0.1, T_MATCHED, T_MATCHED + 0.25)}>LONG AGO</Label>
            <Label x={es.x + (OR0 + 23) * scale} y={es.y - 70} color={GOLD} size={34} opacity={climaxOn * interpolate(t, [T_DRIFTS, T_DRIFTS + 0.4], [0, 1], clamp)}>+4 CM</Label>
      <Label x={es.x} y={es.y + (ER + 70) * scale} color="#9fd6ff" size={36} opacity={climaxOn * interpolate(t, [T_SLOWS, T_SLOWS + 0.4], [0, 1], clamp)}>EARTH SLOWS</Label>
      <Label x={540} y={1250} color={GOLD} size={56} opacity={interpolate(t, [T_LOCKED, T_LOCKED + 0.3], [0, 1], clamp) * win(t, 0, 0.1, timeline.duration - 1.9, timeline.duration - 1.7)}>LOCKED</Label>

      {/* ---------- HUD (right): meter / spin / drift ---------- */}
      <div style={{ position: "absolute", left: 560, top: 238, width: 450, height: 150, fontFamily: FONT }}>
        <div style={{ position: "absolute", inset: 0, opacity: meterOn, background: "rgba(8,6,28,0.78)", border: `2px solid ${GOLD}66`, borderRadius: 18, padding: "14px 22px" }}>
          <div style={{ color: CREAM, fontSize: 34, fontWeight: 700, letterSpacing: 3 }}>
            DAY <span style={{ color: GOLD, fontSize: 52 }}>{days.toFixed(1)}</span> / 27.3
          </div>
          <div style={{ color: CREAM, fontSize: 34, fontWeight: 700, letterSpacing: 3, marginTop: 6 }}>
            TURNS <span style={{ color: GOLD, fontSize: 52, display: "inline-block", transform: `scale(${turnPop})` }}>{turnsShown}</span>
          </div>
        </div>
        <div style={{ position: "absolute", inset: 0, opacity: brakeOn, background: "rgba(8,6,28,0.78)", border: `2px solid ${RED}88`, borderRadius: 18, padding: "16px 22px" }}>
          <div style={{ color: matchBanner > 0.5 ? GOLD : CREAM, fontSize: 34, fontWeight: 700, letterSpacing: 2 }}>{matchBanner > 0.5 ? "1 SPIN = 1 ORBIT" : "MOON'S SPIN"}</div>
          <div style={{ position: "relative", marginTop: 14, height: 40, borderRadius: 20, background: "rgba(255,255,255,0.12)" }}>
            <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${8 + 92 * spinBar}%`, borderRadius: 20, background: spinBar < 0.03 ? GOLD : RED }} />
            <div style={{ position: "absolute", left: "8%", top: -8, bottom: -8, width: 4, background: GOLD }} />
          </div>
        </div>
        <div style={{ position: "absolute", inset: 0, opacity: climaxOn, background: "rgba(8,6,28,0.78)", border: `2px solid #7fd4ff88`, borderRadius: 18, padding: "14px 22px" }}>
          <div style={{ color: CREAM, fontSize: 30, fontWeight: 700, letterSpacing: 2 }}>EARTH'S DAY</div>
          <div style={{ marginTop: 6, height: 22, width: `${55 + 40 * dayLen}%`, borderRadius: 11, background: "#7fd4ff" }} />
          <div style={{ color: CREAM, fontSize: 30, fontWeight: 700, letterSpacing: 2, marginTop: 10 }}>MOON'S DISTANCE</div>
          <div style={{ marginTop: 6, height: 22, width: `${55 + 40 * driftLen}%`, borderRadius: 11, background: GOLD }} />
        </div>
      </div>

      {/* ---------- inset (left): what Earth sees ---------- */}
      <div style={{ position: "absolute", left: 40, top: 238, width: 260, fontFamily: FONT, textAlign: "center" }}>
        <svg width={260} height={200} style={{ display: "block" }}>
          <g transform="translate(130 100)">
            <circle r={IR + 10} fill="rgba(8,6,28,0.8)" stroke={CREAM} strokeOpacity={0.35} strokeWidth={2} />
            <circle r={IR} fill={PINK} />
            <path d={nearPath} fill={GOLD} />
            <circle r={IR} fill="none" stroke={CREAM} strokeWidth={3} opacity={0.7} />
          </g>
        </svg>
        <div style={{ color: CREAM, fontSize: 34, fontWeight: 700, letterSpacing: 3, marginTop: 2, textShadow: "0 2px 10px #000" }}>
          {backShows > 0.5 ? <span style={{ color: PINK }}>ITS BACK!</span> : sameFace > 0.5 ? <span style={{ color: GOLD }}>SAME FACE</span> : "FROM EARTH"}
        </div>
      </div>

      <SeriesTag name="Why It Happens" n={21} accent={GOLD} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={GOLD} />
      <SeriesOutro name="Why It Happens" next={22} accent={GOLD} />
    </AbsoluteFill>
  );
};
