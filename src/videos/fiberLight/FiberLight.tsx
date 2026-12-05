import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/fiber-light/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

// palette: deep violet night, laser green light, pale lavender glass, coral for loss
const LASER = "#7dff6a";
const GLASS = "#c9b8ff";
const CORAL = "#ff6b8b";
const AMBER = "#ffcf5c";
const INK = "#f5f0ff";
const DIM = "rgba(245,240,255,0.7)";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const HOOK = line("hook");
const METER = line("meter");
const BREAK = line("break");
const TRAP = line("trap");
const DIMS = line("dim");
const BOOST = line("boost");
const PAYOFF = line("payoff");
const T_STRAIGHT = wordStart("hook", "straight");
const T_FOLLOW = wordStart("hook", "follow");
const T_OCEAN = wordStart("meter", "ocean");
const T_SIX = wordStart("meter", "six");
const T_BEND = wordStart("break", "bend");
const T_TIGHT = wordStart("break", "tight");
const T_LEAKS = wordStart("break", "leaks");
const T_CORE = wordStart("trap", "core");
const T_DIFFERENT = wordStart("trap", "different");
const T_SKIM = wordStart("trap", "skimming");
const T_BOUNCES = wordStart("trap", "bounces");
const T_EVERY = wordStart("trap", "every");
const T_CATCH = wordStart("dim", "catch");
const T_DIMSW = wordStart("dim", "dims");
const T_BOXES = wordStart("boost", "boxes");
const T_BOOSTW = wordStart("boost", "boost");
const T_AGAIN = wordStart("boost", "again");
const T_ACROSS = wordStart("boost", "across");
const T_TRAPS = wordStart("payoff", "traps");

const rnd = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

type P = [number, number];
// Catmull-Rom sampled polyline through control points
const spline = (pts: P[], per = 14): P[] => {
  const out: P[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < per; k++) {
      const s = k / per;
      const s2 = s * s;
      const s3 = s2 * s;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * s + (2 * a - 5 * b + 4 * c - d) * s2 + (-a + 3 * b - 3 * c + d) * s3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
};
const measure = (pl: P[]) => {
  const cum = [0];
  for (let i = 1; i < pl.length; i++) cum.push(cum[i - 1] + Math.hypot(pl[i][0] - pl[i - 1][0], pl[i][1] - pl[i - 1][1]));
  return cum;
};
const pointAt = (pl: P[], cum: number[], u: number): P => {
  const d = Math.max(0, Math.min(1, u)) * cum[cum.length - 1];
  let i = 1;
  while (i < cum.length - 1 && cum[i] < d) i++;
  const k = (d - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
  return [pl[i - 1][0] + (pl[i][0] - pl[i - 1][0]) * k, pl[i - 1][1] + (pl[i][1] - pl[i - 1][1]) * k];
};
const toD = (pl: P[]) => "M " + pl.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L ");

// the curly cable (hook) and the same cable pinched into a tight hairpin (break)
const CURL: P[] = [[150, 560], [380, 520], [640, 560], [840, 700], [830, 900], [640, 960], [500, 840], [600, 700], [790, 760], [880, 930], [900, 1090]];
const KINK: P[] = [[150, 620], [300, 640], [440, 680], [540, 760], [600, 860], [620, 930], [636, 860], [700, 760], [800, 700], [870, 840], [900, 1090]];
const lerpPts = (a: P[], b: P[], k: number): P[] => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * k, p[1] + (b[i][1] - p[1]) * k]);

const Tag: React.FC<{ x: number; y: number; o: number; color?: string; size?: number; children: React.ReactNode }> = ({ x, y, o, color = INK, size = 38, children }) =>
  o <= 0.001 ? null : (
    <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", fontFamily: FONT, fontWeight: 700, fontSize: size, letterSpacing: 3, color, opacity: o, whiteSpace: "nowrap", textShadow: "0 3px 14px rgba(0,0,0,0.95)" }}>
      {children}
    </div>
  );

const fmt = (n: number) => Math.round(n).toLocaleString("en-US");

export const FiberLight: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // ---------- phases ----------
  const kinkK = interpolate(t, [T_BEND - 0.1, T_TIGHT + 0.3], [0, 1], { ...clamp, easing: ease });
  const curlO = interpolate(t, [TRAP.start - 0.2, TRAP.start + 0.3], [1, 0], clamp) + interpolate(t, [PAYOFF.start - 0.3, PAYOFF.start + 0.2], [0, 1], clamp);
  const unkink = interpolate(t, [PAYOFF.start - 0.3, PAYOFF.start], [1, 0], clamp);
  const tubeO = interpolate(t, [TRAP.start - 0.2, TRAP.start + 0.3], [0, 1], clamp) * interpolate(t, [BOOST.start - 0.25, BOOST.start + 0.2], [1, 0], clamp);
  const seaO = interpolate(t, [BOOST.start - 0.25, BOOST.start + 0.2], [0, 1], clamp) * interpolate(t, [PAYOFF.start - 0.3, PAYOFF.start + 0.2], [1, 0], clamp);
  const zoomIn = interpolate(t, [TRAP.start - 0.2, TRAP.start + 0.5], [0.55, 1], { ...clamp, easing: ease });
  const pullOut = interpolate(t, [DIMS.start, DIMS.end], [1, 0.62], { ...clamp, easing: ease }) * interpolate(t, [TRAP.start + 0.5, T_EVERY, DIMS.start], [1, 1.18, 1], { ...clamp, easing: ease });
  const steepO = interpolate(t, [T_CORE + 0.2, T_CORE + 0.5, T_SKIM - 0.2, T_SKIM + 0.1], [0, 1, 1, 0], clamp);
  const steepK = interpolate(t, [T_CORE + 0.2, T_SKIM - 0.2], [0, 1], clamp);

  const pts = lerpPts(CURL, KINK, kinkK * unkink);
  const pl = spline(pts);
  const cum = measure(pl);

  // light that still arrives (0..1)
  const leak = interpolate(t, [T_LEAKS - 0.2, T_LEAKS + 0.4], [0, 0.75], clamp) * interpolate(t, [TRAP.start - 0.2, TRAP.start + 0.2], [1, 0], clamp);
  const dimLoss = interpolate(t, [T_DIMSW - 0.5, DIMS.end + 0.2], [0, 0.92], { ...clamp, easing: Easing.out(Easing.quad) });
  // boosters: sawtooth recovery during the boost line
  const boostPhase = interpolate(t, [T_BOXES, T_ACROSS], [0, 1], clamp);
  const saw = (boostPhase * 6) % 1;
  const boosting = t > T_BOXES && t < T_ACROSS + 0.2;
  const lightLeft = t < T_BOXES ? 1 - leak - dimLoss : t < T_ACROSS ? 0.95 - 0.55 * saw : 1;

  // distance meter
  const km = interpolate(t, [METER.start, METER.end, TRAP.start, DIMS.start, DIMS.end, T_BOXES, T_ACROSS], [0, 260, 260, 900, 1300, 1350, 6000], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const kmFrac = km / 6000;
  const hit = interpolate(t, [T_ACROSS - 0.05, T_ACROSS + 0.08, T_ACROSS + 0.7], [0, 1, 0], clamp);
  const arrived = t > T_ACROSS - 0.05;

  // hook: first pulse fired
  const firstPulse = interpolate(t, [0.1, 1.5], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const exitGlow = interpolate(t, [1.3, 1.6, 2.6], [0, 1, 0.6], clamp);
  const ghostO = interpolate(t, [T_STRAIGHT - 0.1, T_STRAIGHT + 0.3, HOOK.end, HOOK.end + 0.4], [0, 1, 1, 0], clamp);

  // HUD
  const titleOut = interpolate(t, [HOOK.end + 0.05, HOOK.end + 0.4], [0, 1], clamp);
  const hudO = interpolate(t, [METER.start - 0.1, METER.start + 0.3], [0, 1], clamp) * interpolate(t, [PAYOFF.start - 0.2, PAYOFF.start + 0.15], [1, 0], clamp);
  const endA = spring({ frame: frame - Math.round(PAYOFF.start * fps), fps, config: { damping: 15, stiffness: 160 } });
  const endB = spring({ frame: frame - Math.round(T_TRAPS * fps), fps, config: { damping: 11, stiffness: 170 } });
  const camShake = 12 * hit;
  const breathe = 1 + 0.025 * Math.sin(t * 1.3);

  // ---------- curl world ----------
  const hairpin = pointAt(pl, cum, 0.5);
  const curlWorld = curlO > 0.01 && (
    <g opacity={Math.min(1, curlO)} transform={`translate(540 860) scale(${breathe * (1 + 0.12 * kinkK * unkink)}) translate(-540 -860)`}>
      {/* the straight path light would take */}
      {ghostO > 0.01 && (
        <g opacity={ghostO}>
          <line x1={150} y1={560} x2={1100} y2={540} stroke={CORAL} strokeWidth={6} strokeDasharray="18 16" />
          <path d="M 1010 515 L 1050 541 L 1010 567" stroke={CORAL} strokeWidth={6} fill="none" />
        </g>
      )}
      {/* laser box */}
      <rect x={30} y={500} width={130} height={120} rx={18} fill="#2a1d4a" stroke={GLASS} strokeWidth={4} />
      <circle cx={95} cy={560} r={20} fill={LASER} opacity={0.6 + 0.4 * Math.sin(t * 12)} />
      {/* cable: jacket, cladding, core */}
      <path d={toD(pl)} stroke="#3a2a66" strokeWidth={66} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={toD(pl)} stroke={GLASS} strokeWidth={46} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.35} />
      <path d={toD(pl)} stroke="#f2ecff" strokeWidth={18} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.25} />
      {/* stream of light pulses along the core */}
      {Array.from({ length: 26 }, (_, k) => {
        const u = t < 1.5 ? (k === 0 ? firstPulse : -1) : ((t - 1.5) * 0.32 + k / 26) % 1;
        if (u < 0) return null;
        const [x, y] = pointAt(pl, cum, u);
        const past = u > 0.5 ? 1 - leak * 1.2 : 1;
        return (
          <g key={k} opacity={Math.max(0.08, past)}>
            <circle cx={x} cy={y} r={26} fill={LASER} opacity={0.25} />
            <circle cx={x} cy={y} r={12} fill="#eaffe4" />
          </g>
        );
      })}
      {/* zigzag hint inside during the payoff */}
      {t > PAYOFF.start - 0.2 &&
        Array.from({ length: 60 }, (_, k) => {
          const u = ((t * 0.15 + k / 60) % 1);
          const [x, y] = pointAt(pl, cum, u);
          const [x2, y2] = pointAt(pl, cum, Math.min(1, u + 0.004));
          const nx = -(y2 - y);
          const ny = x2 - x;
          const l = Math.hypot(nx, ny) || 1;
          const side = k % 2 === 0 ? 1 : -1;
          return <circle key={`z${k}`} cx={x + (side * 9 * nx) / l} cy={y + (side * 9 * ny) / l} r={5} fill={LASER} opacity={0.9} />;
        })}
      {/* exit glow */}
      <circle cx={900} cy={1110} r={60 + 30 * exitGlow} fill={LASER} opacity={0.5 * Math.max(exitGlow, t > 1.6 ? (1 - leak) * 0.7 : 0)} />
      {/* warning ring on the tight bend */}
      {kinkK * unkink > 0.3 && t < TRAP.start && (
        <circle cx={hairpin[0]} cy={hairpin[1]} r={78 + 6 * Math.sin(t * 10)} fill="none" stroke={CORAL} strokeWidth={7} strokeDasharray="16 12" opacity={kinkK} />
      )}
      {/* light leaking out of the tight bend */}
      {leak > 0.01 &&
        Array.from({ length: 14 }, (_, k) => {
          const ang = (-0.2 + 0.4 * (k / 13)) * Math.PI + Math.PI / 2;
          const ph = (t * 1.6 + rnd(k)) % 1;
          const r0 = 40;
          const r1 = r0 + 260 * ph;
          return (
            <line key={`l${k}`} x1={hairpin[0] + Math.cos(ang) * r0} y1={hairpin[1] + Math.sin(ang) * r0} x2={hairpin[0] + Math.cos(ang) * r1} y2={hairpin[1] + Math.sin(ang) * r1} stroke={LASER} strokeWidth={9} strokeLinecap="round" opacity={(leak / 0.75) * (1 - ph)} />
          );
        })}
    </g>
  );

  // ---------- zoomed tube: core, cladding, bouncing ray ----------
  const TY = 820;
  const CORE_H = 150;
  const CLAD_H = 330;
  const rayT = Math.max(0, t - TRAP.start - 0.3);
  const rayHead = Math.min(1, interpolate(t, [TRAP.start + 0.3, T_EVERY], [0, 1], clamp)) * 1300 - 110 + Math.max(0, t - T_EVERY) * 900;
  const period = 260;
  const rayY = (x: number) => {
    const ph = (((x + 110) / period) % 1 + 1) % 1;
    const tri = ph < 0.5 ? ph * 2 : 2 - ph * 2;
    return TY - CORE_H / 2 + 8 + tri * (CORE_H - 16);
  };
  const bounces = Math.max(0, Math.floor((rayHead + 110) / (period / 2)));
  const bounceCount = t < T_EVERY ? bounces : bounces + Math.floor((t - T_EVERY) * 60 * (t - T_EVERY));
  const tubeLen = 2400;
  const tubeWorld = tubeO > 0.01 && (
    <g opacity={tubeO} transform={`translate(540 ${TY}) scale(${zoomIn * pullOut}) translate(-540 ${-TY})`}>
      <rect x={-200} y={TY - CLAD_H / 2 - 30} width={tubeLen} height={CLAD_H + 60} rx={40} fill="#2b1e52" />
      <rect x={-200} y={TY - CLAD_H / 2} width={tubeLen} height={CLAD_H} fill={GLASS} opacity={0.28} />
      <rect x={-200} y={TY - CORE_H / 2} width={tubeLen} height={CORE_H} fill="#efe9ff" opacity={0.32} />
      <line x1={-200} x2={tubeLen} y1={TY - CORE_H / 2} y2={TY - CORE_H / 2} stroke={GLASS} strokeWidth={4} />
      <line x1={-200} x2={tubeLen} y1={TY + CORE_H / 2} y2={TY + CORE_H / 2} stroke={GLASS} strokeWidth={4} />
      {/* the bouncing ray, fading with distance once the dimming starts */}
      {(() => {
        const segs: React.ReactNode[] = [];
        const head = Math.min(rayHead, tubeLen);
        const tail = Math.max(-110, head - (t > T_EVERY ? 2600 : 1400));
        const step = 10;
        for (let x = tail; x < head; x += step) {
          const fade = 1 - dimLoss * Math.min(1, Math.max(0, (x + 100) / 2200)) * 1.05;
          segs.push(<line key={x} x1={x} y1={rayY(x)} x2={x + step + 1} y2={rayY(x + step)} stroke={LASER} strokeWidth={10} strokeLinecap="round" opacity={Math.max(0.05, fade)} />);
        }
        return segs;
      })()}
      {/* a steep ray for contrast: it crosses the edge and escapes */}
      {steepO > 0.01 && (
        <g opacity={steepO}>
          <line x1={760} y1={TY + CORE_H / 2} x2={760 + 120 * steepK} y2={TY + CORE_H / 2 - 420 * steepK} stroke={CORAL} strokeWidth={9} strokeDasharray="18 12" strokeLinecap="round" />
          <circle cx={760 + 120 * steepK} cy={TY + CORE_H / 2 - 420 * steepK} r={14} fill={CORAL} />
        </g>
      )}
      {/* flashes at each bounce near the head */}
      {Array.from({ length: 6 }, (_, k) => {
        const n = Math.floor((rayHead + 110) / (period / 2)) - k;
        if (n < 1) return null;
        const x = n * (period / 2) - 110;
        const y = n % 2 === 0 ? TY - CORE_H / 2 : TY + CORE_H / 2;
        const age = (rayHead - x) / 400;
        return <circle key={`f${k}`} cx={x} cy={y} r={18 + 24 * age} fill="none" stroke="#eaffe4" strokeWidth={5} opacity={Math.max(0, 1 - age)} />;
      })}
      <circle cx={Math.min(rayHead, tubeLen)} cy={rayY(Math.min(rayHead, tubeLen))} r={20} fill="#eaffe4" opacity={rayHead < tubeLen ? 1 : 0} />
    </g>
  );

  // ---------- ocean cross-section with seabed boosters ----------
  const SEABED = 1040;
  const BOXES = [150, 320, 490, 660, 830];
  const pulseX = interpolate(t, [BOOST.start, T_ACROSS], [40, 1040], clamp);
  const seaWorld = seaO > 0.01 && (
    <g opacity={seaO}>
      <defs>
        <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e2f6b" />
          <stop offset="100%" stopColor="#0a0b26" />
        </linearGradient>
      </defs>
      <rect x={-100} y={430} width={1280} height={SEABED - 430} fill="url(#water)" />
      <path d={`M -100 430 ${Array.from({ length: 30 }, (_, i) => `L ${-100 + i * 45} ${430 + 10 * Math.sin(i * 0.9 + t * 3)}`).join(" ")} L 1200 430`} stroke="#8fb0ff" strokeWidth={6} fill="none" />
      <rect x={-100} y={SEABED} width={1280} height={130} fill="#1c1430" />
      {/* fish */}
      {[0, 1, 2].map((k) => {
        const x = ((t * 40 + k * 380) % 1300) - 100;
        const y = 560 + k * 120;
        return <path key={`fish${k}`} d={`M ${x} ${y} q 30 -18 60 0 q -30 18 -60 0 Z M ${x} ${y} l -18 -12 l 0 24 Z`} fill="#3b4f9a" opacity={0.7} />;
      })}
      {/* cable on the seabed */}
      <line x1={-100} x2={1200} y1={SEABED - 12} y2={SEABED - 12} stroke="#3a2a66" strokeWidth={22} />
      {/* glowing light along the cable: brightness drops with distance from the last booster */}
      {Array.from({ length: 110 }, (_, k) => {
        const x = -60 + k * 10;
        if (x > pulseX) return null;
        const last = [-100, ...BOXES.filter((b) => b <= x && t > T_BOXES + (BOXES.indexOf(b) * (T_ACROSS - T_BOXES)) / 6)].pop()!;
        const since = (x - last) / 170;
        const b = Math.max(0.12, 1 - 0.8 * since);
        return <circle key={`g${k}`} cx={x} cy={SEABED - 12} r={8} fill={LASER} opacity={b} />;
      })}
      <circle cx={pulseX} cy={SEABED - 12} r={28} fill={LASER} opacity={0.5} />
      {BOXES.map((x, k) => {
        const appear = spring({ frame: frame - Math.round((T_BOXES + (k * (T_ACROSS - T_BOXES)) / 6) * fps), fps, config: { damping: 12, stiffness: 160 } });
        const lit = pulseX > x ? interpolate(pulseX - x, [0, 30, 160], [0.4, 1, 0.5], clamp) : 0.2;
        return (
          <g key={`bx${k}`} transform={`translate(${x} ${SEABED - 12}) scale(${Math.min(1, appear)})`}>
            <rect x={-36} y={-26} width={72} height={52} rx={22} fill={AMBER} opacity={0.35 + 0.65 * lit} />
            <rect x={-36} y={-26} width={72} height={52} rx={22} fill="none" stroke="#fff3c4" strokeWidth={4} />
          </g>
        );
      })}
    </g>
  );

  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #1d1240 0%, #0b0618 70%)", overflow: "hidden" }}>
      <Audio src={staticFile("fiber-light/narration.wav")} />
      <Audio src={staticFile("fiber-light/bed.wav")} volume={0.6} />
      {/* faint grid */}
      <svg width={1080} height={1920} style={{ position: "absolute", opacity: 0.08 }}>
        {Array.from({ length: 30 }, (_, i) => (
          <circle key={i} cx={rnd(i) * 1080} cy={rnd(i + 40) * 1920} r={2 + 3 * rnd(i + 80)} fill={GLASS} />
        ))}
      </svg>

      <AbsoluteFill style={{ transform: `translate(${Math.sin(frame * 2.3) * camShake}px, ${Math.cos(frame * 1.9) * camShake}px)` }}>
        <svg width={1080} height={1920} style={{ position: "absolute", overflow: "visible" }}>
          {seaWorld}
          {tubeWorld}
          {curlWorld}
        </svg>

        {/* labels */}
        <Tag x={95} y={665} o={interpolate(t, [0.3, 0.7], [0, 1], clamp) * interpolate(t, [METER.start, METER.start + 0.3], [1, 0], clamp)} color={LASER} size={34}>
          LASER
        </Tag>
        <Tag x={860} y={600} o={ghostO} color={CORAL} size={38}>
          STRAIGHT LINE
        </Tag>
        <Tag x={hairpin[0]} y={hairpin[1] + 210} o={interpolate(t, [T_LEAKS - 0.1, T_LEAKS + 0.2], [0, 1], clamp) * interpolate(t, [TRAP.start - 0.2, TRAP.start], [1, 0], clamp)} color={CORAL} size={42}>
          TOO TIGHT: LIGHT ESCAPES
        </Tag>
        <Tag x={540} y={TY - 255} o={tubeO * interpolate(t, [T_CORE - 0.1, T_CORE + 0.2, DIMS.start, DIMS.start + 0.3], [0, 1, 1, 0], clamp) * 0.95} color="#ffffff" size={40}>
          GLASS CORE (CENTRE)
        </Tag>
        <Tag x={540} y={TY + 220} o={tubeO * steepO} color={CORAL} size={38}>
          TOO STEEP → ESCAPES
        </Tag>
        <Tag x={540} y={TY - 200} o={tubeO * interpolate(t, [T_DIFFERENT - 0.2, T_DIFFERENT + 0.2, DIMS.start, DIMS.start + 0.3], [0, 1, 1, 0], clamp)} color={GLASS} size={36}>
          WRAP: SLIGHTLY DIFFERENT GLASS
        </Tag>
        <Tag x={540} y={TY + 220} o={tubeO * interpolate(t, [T_SKIM + 0.05, T_SKIM + 0.3, DIMS.start, DIMS.start + 0.3], [0, 1, 1, 0], clamp)} color={LASER} size={38}>
          SHALLOW HIT → BOUNCES BACK
        </Tag>
        <Tag x={540} y={TY + 290} o={tubeO * interpolate(t, [T_BOUNCES - 0.1, T_BOUNCES + 0.2, DIMS.start, DIMS.start + 0.3], [0, 1, 1, 0], clamp)} color={INK} size={44}>
          BOUNCES: {fmt(bounceCount)}
        </Tag>
        <Tag x={540} y={TY + 200} o={tubeO * interpolate(t, [T_CATCH, T_CATCH + 0.3], [0, 1], clamp)} color={CORAL} size={38}>
          GLASS ABSORBS A LITTLE
        </Tag>
        <Tag x={540} y={TY + 260} o={tubeO * interpolate(t, [T_DIMSW - 0.1, T_DIMSW + 0.2], [0, 1], clamp)} color={DIM} size={34}>
          EVERY KILOMETRE
        </Tag>
        <Tag x={540} y={500} o={seaO * interpolate(t, [T_BOOSTW - 0.2, T_BOOSTW + 0.2], [0, 1], clamp) * interpolate(t, [T_ACROSS - 0.2, T_ACROSS], [1, 0], clamp)} color={AMBER} size={40}>
          SEABED BOOSTERS
        </Tag>
        <Tag x={540} y={500} o={seaO * interpolate(t, [T_ACROSS - 0.1, T_ACROSS + 0.2], [0, 1], clamp)} color={LASER} size={48}>
          OTHER SIDE REACHED
        </Tag>
        <Tag x={540} y={1120} o={interpolate(t, [0.4, 0.9], [0, 1], clamp) * interpolate(t, [METER.start, METER.start + 0.3], [1, 0], clamp)} color="rgba(245,240,255,0.6)" size={30}>
          SIMPLIFIED · FIBRE DRAWN HUGE
        </Tag>
      </AbsoluteFill>

      <AbsoluteFill style={{ background: LASER, opacity: 0.15 * hit }} />

      {/* ===== HUD ===== */}
      <div style={{ position: "absolute", top: 232, width: "100%", textAlign: "center", fontFamily: FONT, fontWeight: 700, lineHeight: 1.1, letterSpacing: -1, color: INK, opacity: 1 - titleOut, transform: `translateY(${-30 * titleOut}px)`, textShadow: "0 6px 30px rgba(0,0,0,0.9)" }}>
        <span style={{ fontSize: 76 }}>LIGHT GOES STRAIGHT.</span>
        <br />
        <span style={{ fontSize: 70, color: t > T_FOLLOW - 0.1 ? LASER : INK }}>HOW DOES IT FOLLOW THIS?</span>
      </div>

      <div style={{ position: "absolute", top: 150, width: "100%", textAlign: "center", fontFamily: FONT, opacity: hudO }}>
        <div style={{ fontWeight: 500, fontSize: 34, letterSpacing: 6, color: DIM }}>ACROSS THE OCEAN</div>
        <div style={{ fontWeight: 700, fontSize: 118, lineHeight: 1.0, letterSpacing: -3, color: arrived ? LASER : INK, fontVariantNumeric: "tabular-nums" }}>
          {fmt(km)} <span style={{ fontSize: 56, color: DIM }}>KM</span>
        </div>
        <div style={{ position: "relative", margin: "8px auto 0", width: 660, height: 28, borderRadius: 14, background: "rgba(255,255,255,0.12)" }}>
          <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${Math.max(2, kmFrac * 100)}%`, borderRadius: 14, background: LASER }} />
          <div style={{ position: "absolute", right: -4, top: -12, width: 8, height: 52, background: INK }} />
        </div>
        <div style={{ marginTop: 6, fontWeight: 700, fontSize: 34, color: t > T_SIX - 0.1 ? LASER : "transparent" }}>TARGET: 6,000 KM</div>
      </div>

      {/* bottom strip: light left */}
      <div style={{ position: "absolute", top: 1200, left: 90, width: 800, fontFamily: FONT, opacity: hudO * (t > T_OCEAN ? 1 : 0) }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: 34, letterSpacing: 2 }}>
          <span style={{ color: DIM }}>LIGHT LEFT</span>
          <span style={{ color: lightLeft < 0.4 ? CORAL : LASER, fontVariantNumeric: "tabular-nums" }}>{Math.round(Math.max(0, lightLeft) * 100)}%</span>
        </div>
        <div style={{ marginTop: 8, width: 800, height: 34, borderRadius: 17, background: "rgba(255,255,255,0.12)", overflow: "hidden" }}>
          <div style={{ width: `${Math.max(2, Math.max(0, lightLeft) * 100)}%`, height: 34, background: lightLeft < 0.4 ? CORAL : boosting ? AMBER : LASER }} />
        </div>
      </div>

      {/* payoff */}
      <div style={{ position: "absolute", top: 200, width: "100%", textAlign: "center", fontFamily: FONT, textShadow: "0 6px 30px rgba(0,0,0,0.85)" }}>
        <div style={{ fontWeight: 700, fontSize: 66, letterSpacing: 2, color: INK, opacity: Math.min(1, endA), transform: `translateY(${24 * (1 - Math.min(1, endA))}px)` }}>IT DOESN'T BEND LIGHT</div>
        <div style={{ fontWeight: 700, fontSize: 120, lineHeight: 1.0, color: LASER, opacity: Math.min(1, endB), transform: `scale(${0.8 + 0.2 * Math.min(1, endB)})`, textShadow: "0 0 40px rgba(125,255,106,0.4)" }}>IT TRAPS IT</div>
      </div>

      <SeriesTag name="How It Works" n={15} accent={LASER} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={LASER} />
      <SeriesOutro name="How It Works" next={16} accent={LASER} />
    </AbsoluteFill>
  );
};
