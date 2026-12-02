import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/ice-floats/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

// palette: winter dawn. plum sky, coral accent, ice white, deep slate-green water
const CORAL = "#ff7a59";
const ICE = "#e9f6ff";
const ICE_EDGE = "#9fd3f0";
const WATER_TOP = "#1d5a5a";
const WATER_DEEP = "#0b2b2e";
const MUD = "#2a1d1a";
const INK = "#fff6ef";
const O_RED = "#ff5d6c";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const HOOK = line("hook");
const METER = line("meter");
const BREAK = line("break");
const BONDS = line("bonds");
const TWIST = line("twist");
const CLIMAX = line("climax");
const PAYOFF = line("payoff");
const T_DROP = wordStart("hook", "drop");
const T_FOUR = wordStart("meter", "four");
const T_SINK = wordStart("break", "sink");
const T_SOLID = wordStart("break", "solid");
const T_UP = wordStart("break", "up");
const T_HYDRO = wordStart("bonds", "hydrogen");
const T_LOCK = wordStart("bonds", "lock");
const T_OPEN = wordStart("bonds", "open");
const T_GAPS = wordStart("twist", "gaps");
const T_NINE = wordStart("twist", "nine");
const T_LIGHT = wordStart("twist", "lighter");
const T_BUILDS = wordStart("climax", "builds");
const T_LID = wordStart("climax", "lid");
const T_DEEP = wordStart("climax", "deep");
const T_LIQUID = wordStart("climax", "liquid");
const T_FLOATS = wordStart("payoff", "floats");
const T_LIVES = wordStart("payoff", "lives");

const kf = (t: number, pts: [number, number][], e = ease) => {
  const xs: number[] = [];
  const ys: number[] = [];
  pts.forEach(([x, y]) => {
    xs.push(xs.length ? Math.max(x, xs[xs.length - 1] + 0.001) : x);
    ys.push(y);
  });
  return interpolate(t, xs, ys, { ...clamp, easing: e });
};
const rnd = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

// ---------- world geometry ----------
const SURF = 610; // lake surface
const FLOOR = 1360; // lake floor
const CUBE = 130;
const FLOAT_TOP = SURF - 14; // about a tenth of the cube above water
const T_HIT = T_DROP + 0.45; // cube reaches the water
const GX = 92; // floor gauge (left bank)
const G_TOP = 720;
const G_BOT = 1290;
const G_MAX = 12;
const gy = (c: number) => G_BOT - ((G_BOT - G_TOP) * c) / G_MAX;

// ---------- molecule lattice for the zoom lens ----------
const BL = 74; // bond length, px in lens space
type Mol = { lx: number; ly: number; qx: number; qy: number; rot: number; lrot: number; extra: boolean; seed: number };
const mols: Mol[] = [];
const bonds: [number, number][] = [];
const hexCentres: { x: number; y: number }[] = [];
(() => {
  const dx = BL * Math.sqrt(3);
  const pts: { x: number; y: number; a: number }[] = [];
  for (let r = -7; r <= 7; r++) {
    for (let c = -5; c <= 5; c++) {
      const cx = c * dx + (r % 2 ? dx / 2 : 0);
      const cy = r * BL * 1.5;
      // two vertices per cell of a honeycomb
      const a = { x: cx, y: cy - BL / 2, a: -90 };
      const b = { x: cx, y: cy + BL / 2, a: 90 };
      [a, b].forEach((p) => {
        if (Math.hypot(p.x, p.y) < 390) pts.push(p);
      });
      if (Math.hypot(cx + dx / 2, cy + BL * 0.75) < 330) hexCentres.push({ x: cx + dx / 2, y: cy + BL * 0.75 });
    }
  }
  pts.forEach((p, i) => {
    const ang = rnd(i) * Math.PI * 2;
    const rr = Math.sqrt(rnd(i + 99)) * 360;
    mols.push({ lx: p.x, ly: p.y, qx: Math.cos(ang) * rr, qy: Math.sin(ang) * rr, rot: rnd(i + 7) * 360, lrot: p.a, extra: false, seed: i });
  });
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++)
      if (Math.abs(Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y) - BL) < 2) bonds.push([i, j]);
  // extra molecules: liquid water packs some into the hexagon holes; ice pushes them out
  hexCentres.slice(0, 18).forEach((h, k) => {
    const i = pts.length + k;
    const ang = rnd(i) * Math.PI * 2;
    const rr = Math.sqrt(rnd(i + 99)) * 340;
    mols.push({ lx: h.x * 2.4, ly: h.y * 2.4, qx: Math.cos(ang) * rr, qy: Math.sin(ang) * rr, rot: rnd(i + 7) * 360, lrot: 0, extra: true, seed: i });
  });
})();

const Water: React.FC<{ x: number; y: number; rot: number; s?: number; o?: number }> = ({ x, y, rot, s = 1, o = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={o}>
    <line x1={0} y1={0} x2={-17} y2={-17} stroke="#ffffff" strokeWidth={6} />
    <line x1={0} y1={0} x2={17} y2={-17} stroke="#ffffff" strokeWidth={6} />
    <circle cx={-18} cy={-18} r={9} fill="#ffffff" />
    <circle cx={18} cy={-18} r={9} fill="#ffffff" />
    <circle cx={0} cy={0} r={17} fill={O_RED} />
  </g>
);

const Label: React.FC<{ x: number; y: number; o: number; color?: string; size?: number; bg?: string; children: React.ReactNode }> = ({
  x,
  y,
  o,
  color = INK,
  size = 40,
  bg,
  children,
}) =>
  o <= 0.01 ? null : (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: "translate(-50%, -50%)",
        opacity: o,
        fontFamily: FONT,
        fontWeight: 700,
        fontSize: size,
        letterSpacing: 3,
        color,
        whiteSpace: "nowrap",
        background: bg,
        padding: bg ? "8px 22px" : undefined,
        borderRadius: 14,
        textShadow: bg ? undefined : "0 3px 14px rgba(0,0,0,0.9)",
      }}
    >
      {children}
    </div>
  );

const Fish: React.FC<{ x: number; y: number; dir: number; wag: number; frozen: number }> = ({ x, y, dir, wag, frozen }) => (
  <g transform={`translate(${x} ${y}) scale(${dir} 1)`}>
    <path d={`M -46 0 Q -10 -26 34 0 Q -10 26 -46 0 Z`} fill="#f2b04c" />
    <path d={`M -44 0 L -74 ${-20 + wag} L -70 ${20 + wag} Z`} fill="#e08b2e" />
    <circle cx={20} cy={-5} r={5} fill="#13202a" />
    {frozen > 0 && <rect x={-90} y={-42} width={140} height={84} rx={12} fill={ICE} opacity={0.55 * frozen} stroke={ICE_EDGE} strokeWidth={4} />}
  </g>
);

export const IceFloats: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // ---------- modes ----------
  const whatIf = kf(t, [
    [BREAK.start - 0.15, 0],
    [BREAK.start + 0.25, 1],
    [BREAK.end - 0.05, 1],
    [BONDS.start - 0.05, 0],
  ]);
  const sinkPhase = kf(t, [
    [T_SINK, 0],
    [T_SINK + 1.0, 1],
    [BREAK.end - 0.05, 1],
    [BONDS.start - 0.05, 0],
  ]);
  const pileTop = kf(t, [
    [T_SINK + 0.4, FLOOR],
    [T_SOLID, 1010],
    [T_UP + 0.3, 760],
    [BREAK.end - 0.05, 760],
    [BONDS.start - 0.05, FLOOR],
  ]);
  const lensR = kf(t, [
    [BONDS.start - 0.05, 0],
    [BONDS.start + 0.7, 410],
    [TWIST.end - 0.15, 410],
    [CLIMAX.start + 0.25, 0],
  ]);
  const lensY = kf(t, [
    [BONDS.start - 0.05, SURF + 20],
    [BONDS.start + 0.7, 930],
    [TWIST.end - 0.15, 930],
    [CLIMAX.start + 0.25, SURF + 20],
  ]);
  const sheet = kf(t, [
    [METER.start, 0],
    [METER.end, 26],
    [BONDS.start, 34],
    [T_BUILDS - 0.1, 42],
    [T_LID, 118],
    [T_LIQUID, 140],
    [timeline.duration, 150],
  ]);
  const lidHit = Math.exp(-Math.max(0, t - T_LID) * 5) * (t >= T_LID ? 1 : 0);

  // floor temperature on the gauge
  const floorC = kf(t, [
    [0, 9.5],
    [T_FOUR + 0.2, 4],
    [T_SINK + 0.6, 4],
    [T_UP, 0],
    [BREAK.end, 0],
    [BONDS.start + 0.1, 4],
  ]);

  // ---------- cube ----------
  let cubeTop: number;
  if (t < T_DROP) cubeTop = 250;
  else if (t < T_HIT) {
    const p = (t - T_DROP) / (T_HIT - T_DROP);
    cubeTop = 250 + (FLOAT_TOP - 250) * p * p;
  } else {
    const dt = t - T_HIT;
    cubeTop = FLOAT_TOP + 430 * Math.exp(-2.3 * dt) * Math.sin(4.2 * dt) + 4 * Math.sin(t * 2.2);
  }
  const sunkTop = Math.max(FLOAT_TOP, Math.min(FLOOR - CUBE - 6, pileTop - CUBE));
  cubeTop = cubeTop + (sunkTop - cubeTop) * sinkPhase;
  const cubeX = 540 + 30 * Math.sin(t * 0.6);
  const cubeTilt = 6 * Math.sin(t * 1.7) * Math.exp(-0.3 * Math.max(0, t - T_HIT)) + 3 * Math.sin(t * 0.9);
  const cubeMerge = kf(t, [
    [T_BUILDS, 1],
    [T_LID, 0],
  ]);
  const splash = t >= T_HIT ? Math.max(0, 1 - (t - T_HIT) / 0.9) : 0;

  // ---------- sky ----------
  const dawn = kf(t, [
    [PAYOFF.start - 0.5, 0],
    [timeline.duration, 1],
  ]);
  const sunY = 640 - 150 * dawn;

  // ---------- fish ----------
  const fishPath = (k: number, yBase: number) => {
    const sp = 0.42 + 0.1 * k;
    const ph = Math.sin(t * sp + k * 2);
    const vx = Math.cos(t * sp + k * 2);
    return { x: 540 + 300 * ph, y: yBase + 18 * Math.sin(t * 1.3 + k), dir: vx >= 0 ? 1 : -1, wag: 8 * Math.sin(t * 9 + k) };
  };
  const freeze = kf(t, [
    [T_SOLID - 0.2, 0],
    [T_SOLID + 0.2, 1],
    [BREAK.end - 0.05, 1],
    [BONDS.start - 0.05, 0],
  ]);
  const frozenAt = { x: 610, y: 1110 };

  // ---------- molecules (lens) ----------
  const lockP = kf(t, [
    [T_LOCK - 0.1, 0],
    [T_LOCK + 0.9, 1],
  ]);
  const bondO =
    kf(t, [
      [T_HYDRO, 0],
      [T_HYDRO + 0.3, 0.8],
    ]) * (0.75 + 0.25 * Math.sin(t * 14)) * (1 - lockP) + lockP;
  const hexO = kf(t, [
    [T_OPEN - 0.1, 0],
    [T_OPEN + 0.4, 1],
  ]);
  const gapO = kf(t, [
    [T_GAPS - 0.2, 0],
    [T_GAPS + 0.3, 1],
  ]);
  const scaleScene =
    kf(t, [
      [T_NINE - 0.35, 0],
      [T_NINE + 0.2, 1],
    ]) *
    kf(t, [
      [TWIST.end - 0.35, 1],
      [TWIST.end - 0.1, 0],
    ]);
  const tip = kf(t, [
    [T_NINE - 0.1, 0],
    [T_LIGHT + 0.4, 1],
  ]);

  const molPos = (m: Mol) => {
    const jit = 1 - lockP;
    const wob = 10 * jit + 2.5;
    const qx = m.qx + 26 * Math.sin(t * 1.7 + m.seed) * jit;
    const qy = m.qy + 26 * Math.cos(t * 1.4 + m.seed * 1.3) * jit;
    if (m.extra) {
      return {
        x: qx + (m.lx - qx) * lockP + wob * Math.sin(t * 6 + m.seed),
        y: qy + (m.ly - qy) * lockP + wob * Math.cos(t * 5 + m.seed),
        rot: m.rot + 80 * Math.sin(t + m.seed),
        o: 1 - lockP,
      };
    }
    return {
      x: qx + (m.lx - qx) * lockP + wob * Math.sin(t * 6 + m.seed),
      y: qy + (m.ly - qy) * lockP + wob * Math.cos(t * 5 + m.seed),
      rot: (m.rot + 80 * Math.sin(t + m.seed)) * (1 - lockP) + m.lrot * lockP,
      o: 1,
    };
  };
  const positions = mols.map(molPos);

  // ---------- snow ----------
  const snow = Array.from({ length: 46 }, (_, i) => {
    const sp = 40 + 50 * rnd(i + 3);
    const y = ((rnd(i) * 700 + t * sp) % 640) - 20;
    const x = (rnd(i + 11) * 1080 + 30 * Math.sin(t * 0.8 + i)) % 1080;
    return <circle key={i} cx={x} cy={y} r={2 + 3 * rnd(i + 5)} fill="#ffffff" opacity={0.55} />;
  });

  // ---------- HUD title per beat ----------
  const titles: [number, number, string, string][] = [
    [METER.start - 0.1, BREAK.start - 0.15, "A LAKE IN WINTER", INK],
    [BREAK.start, BONDS.start - 0.1, "WHAT IF ICE SANK?", CORAL],
    [BONDS.start, TWIST.start - 0.1, "FREEZING WATER, ZOOMED IN", INK],
    [TWIST.start, CLIMAX.start - 0.1, "ICE IS FULL OF GAPS", CORAL],
    [CLIMAX.start, PAYOFF.start - 0.1, "A FLOATING LID", INK],
    [PAYOFF.start, timeline.duration + 1, "ICE FLOATS · LAKE LIVES", CORAL],
  ];

  const pileShape = () => {
    let d = `M 150 ${FLOOR + 4} `;
    for (let i = 0; i <= 14; i++) {
      const x = 150 + (780 * i) / 14;
      const y = pileTop + 22 * Math.sin(i * 2.3) + 10 * rnd(i);
      d += `L ${x} ${Math.min(FLOOR, y)} `;
    }
    return d + `L 930 ${FLOOR + 4} Z`;
  };

  const chunks = Array.from({ length: 10 }, (_, i) => {
    const t0 = T_SINK + 0.25 + i * 0.3;
    const p = (t - t0) / 0.9;
    if (p < 0 || p > 1) return null;
    const x = 230 + 620 * rnd(i + 40);
    const y = SURF + 10 + (pileTop - SURF - 30) * p * p;
    return <rect key={i} x={x - 34} y={y - 24} width={68} height={48} rx={6} fill={ICE} stroke={ICE_EDGE} strokeWidth={3} transform={`rotate(${30 * rnd(i) - 15 + 90 * p} ${x} ${y})`} opacity={whatIf} />;
  });

  return (
    <AbsoluteFill style={{ background: MUD, overflow: "hidden" }}>
      <Audio src={staticFile("ice-floats/narration.wav")} />
      <Audio src={staticFile("ice-floats/bed.wav")} volume={0.6} />

      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={dawn > 0.5 ? "#3a2c5c" : "#22163a"} />
            <stop offset="0.65" stopColor="#7a3f6e" />
            <stop offset="1" stopColor={CORAL} />
          </linearGradient>
          <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={WATER_TOP} />
            <stop offset="1" stopColor={WATER_DEEP} />
          </linearGradient>
          <radialGradient id="deepGlow" cx="0.5" cy="0.9" r="0.6">
            <stop offset="0" stopColor="#3fd0b0" stopOpacity={0.55} />
            <stop offset="1" stopColor="#3fd0b0" stopOpacity={0} />
          </radialGradient>
        </defs>
        {/* sky, sun, hills */}
        <rect x={0} y={0} width={1080} height={SURF + 2} fill="url(#sky)" />
        <rect x={0} y={0} width={1080} height={SURF + 2} fill="#ffd9a8" opacity={0.25 * dawn} />
        <circle cx={760} cy={sunY} r={90} fill="#ffd28a" opacity={0.95} />
        <circle cx={760} cy={sunY} r={160} fill="#ffd28a" opacity={0.18} />
        <path d={`M 0 ${SURF - 40} Q 200 ${SURF - 130} 380 ${SURF - 50} Q 560 ${SURF - 110} 760 ${SURF - 45} Q 930 ${SURF - 120} 1080 ${SURF - 60} L 1080 ${SURF + 2} L 0 ${SURF + 2} Z`} fill="#2e1f3d" />
        <path d={`M 0 ${SURF - 20} Q 260 ${SURF - 70} 540 ${SURF - 18} Q 820 ${SURF - 64} 1080 ${SURF - 22} L 1080 ${SURF + 2} L 0 ${SURF + 2} Z`} fill="#f4ecf6" opacity={0.85} />
        {snow}

        {/* lake */}
        <rect x={0} y={SURF} width={1080} height={FLOOR - SURF + 40} fill="url(#water)" />
        <rect x={0} y={SURF} width={1080} height={FLOOR - SURF + 40} fill="url(#deepGlow)" opacity={kf(t, [[T_DEEP - 0.3, 0.15], [T_DEEP + 0.4, 1]])} />
        {/* light rays */}
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M ${300 + i * 160 + 30 * Math.sin(t * 0.5 + i)} ${SURF} l 60 0 l ${-40 + 20 * i} 520 l -40 0 Z`} fill="#ffffff" opacity={0.05 * (1 - whatIf)} />
        ))}
        {/* banks and floor */}
        <path d={`M 0 ${SURF - 6} L 120 ${SURF - 6} Q 150 900 205 ${FLOOR} L 0 ${FLOOR} Z`} fill="#3b2a24" />
        <path d={`M 1080 ${SURF - 6} L 960 ${SURF - 6} Q 930 900 875 ${FLOOR} L 1080 ${FLOOR} Z`} fill="#3b2a24" />
        <path d={`M 0 ${FLOOR} Q 270 ${FLOOR - 30} 540 ${FLOOR - 6} Q 810 ${FLOOR + 18} 1080 ${FLOOR - 20} L 1080 1920 L 0 1920 Z`} fill={MUD} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path key={i} d={`M ${250 + i * 110} ${FLOOR} q ${8 * Math.sin(t * 1.5 + i)} -40 0 ${-70 - 20 * rnd(i)}`} stroke="#3e7a4a" strokeWidth={8} fill="none" strokeLinecap="round" />
        ))}

        {/* fish */}
        {[0, 1].map((k) => {
          const f = fishPath(k, k === 0 ? 1110 : 1250);
          const fr = k === 0 ? freeze : 0;
          const x = f.x + (frozenAt.x - f.x) * fr;
          const y = f.y + (frozenAt.y - f.y) * fr;
          return <Fish key={k} x={x} y={y} dir={fr > 0.5 ? 1 : f.dir} wag={f.wag * (1 - fr)} frozen={fr} />;
        })}

        {/* what-if: ice that sinks and piles up from the floor */}
        {whatIf > 0.01 && (
          <g opacity={whatIf}>
            <path d={pileShape()} fill={ICE} stroke={ICE_EDGE} strokeWidth={5} opacity={0.93} />
            {chunks}
          </g>
        )}

        {/* ice sheet on top */}
        {sheet > 0.5 && (
          <g opacity={1 - whatIf}>
            <rect x={110} y={SURF - 10} width={860} height={sheet + 10} fill={ICE} opacity={0.92} />
            <rect x={110} y={SURF + sheet - 6} width={860} height={8} fill={ICE_EDGE} />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <path key={i} d={`M ${180 + i * 140} ${SURF - 8} l ${18 - 30 * rnd(i)} ${sheet * 0.6} l ${20 * rnd(i + 3)} ${sheet * 0.35}`} stroke={ICE_EDGE} strokeWidth={3} fill="none" opacity={0.7} />
            ))}
            <rect x={110} y={SURF - 10} width={860} height={sheet + 10} fill="#ffffff" opacity={0.5 * lidHit} />
          </g>
        )}

        {/* the ice cube */}
        <g transform={`translate(${cubeX} ${cubeTop + CUBE / 2}) rotate(${cubeTilt})`} opacity={Math.max(cubeMerge, 0)}>
          <rect x={-CUBE / 2} y={-CUBE / 2} width={CUBE} height={CUBE} rx={18} fill={ICE} opacity={0.94} stroke={ICE_EDGE} strokeWidth={5} />
          <path d={`M ${-CUBE / 2 + 20} ${-CUBE / 2 + 22} l 40 0`} stroke="#ffffff" strokeWidth={10} strokeLinecap="round" />
          <path d={`M ${-CUBE / 2 + 20} ${-CUBE / 2 + 44} l 18 0`} stroke="#ffffff" strokeWidth={10} strokeLinecap="round" />
        </g>
        {/* water line over the submerged part of the cube */}
        <rect x={0} y={SURF} width={1080} height={4} fill="#bfe9f0" opacity={0.6} />
        {/* splash */}
        {splash > 0 && (
          <g opacity={splash}>
            <ellipse cx={cubeX} cy={SURF} rx={90 + 260 * (1 - splash)} ry={16 + 30 * (1 - splash)} fill="none" stroke="#ffffff" strokeWidth={6} />
            {Array.from({ length: 9 }, (_, i) => {
              const a = -Math.PI * (0.15 + 0.7 * (i / 8));
              const d = (1 - splash) * (200 + 80 * rnd(i));
              return <circle key={i} cx={cubeX + Math.cos(a) * d} cy={SURF + Math.sin(a) * d + 300 * (1 - splash) * (1 - splash)} r={10} fill="#d6f4ff" />;
            })}
          </g>
        )}

        {/* floor gauge on the left bank */}
        <g>
          <rect x={GX - 26} y={G_TOP - 20} width={52} height={G_BOT - G_TOP + 40} rx={26} fill="#120d0c" stroke="#ffffff" strokeWidth={4} />
          <rect x={GX - 14} y={gy(floorC)} width={28} height={G_BOT - gy(floorC)} rx={12} fill={floorC < 1 ? ICE : "#3fd0b0"} />
          <circle cx={GX} cy={G_BOT + 26} r={32} fill={floorC < 1 ? ICE : "#3fd0b0"} stroke="#ffffff" strokeWidth={4} />
          <line x1={GX - 40} y1={gy(4)} x2={GX + 46} y2={gy(4)} stroke={CORAL} strokeWidth={6} />
          <line x1={GX} y1={G_BOT + 50} x2={GX + 140} y2={FLOOR - 14} stroke="#ffffff" strokeWidth={3} strokeDasharray="10 8" opacity={0.7} />
          <circle cx={GX + 146} cy={FLOOR - 14} r={9} fill="#ffffff" />
        </g>

        {/* zoom lens into the ice */}
        {lensR > 2 && (
          <g>
            <defs>
              <clipPath id="lens">
                <circle cx={540} cy={lensY} r={lensR} />
              </clipPath>
            </defs>
            <path d={`M 500 ${SURF + 10} L ${540 - lensR * 0.7} ${lensY - lensR * 0.7} L ${540 + lensR * 0.7} ${lensY - lensR * 0.7} L 580 ${SURF + 10} Z`} fill="#ffffff" opacity={0.08} />
            <circle cx={540} cy={lensY} r={lensR + 10} fill={CORAL} />
            <g clipPath="url(#lens)">
              <rect x={0} y={lensY - lensR} width={1080} height={lensR * 2} fill="#0e1f33" />
              <g transform={`translate(540 ${lensY}) scale(${lensR / 410})`} opacity={1 - scaleScene}>
                {/* hexagon outlines */}
                {bonds.map(([a, b], k) => (
                  <line
                    key={k}
                    x1={positions[a].x}
                    y1={positions[a].y}
                    x2={positions[b].x}
                    y2={positions[b].y}
                    stroke={hexO > 0.05 ? CORAL : "#8fd8ff"}
                    strokeWidth={4 + 3 * hexO}
                    strokeDasharray={hexO > 0.5 ? undefined : "8 9"}
                    opacity={bondO * (Math.hypot(positions[a].x - positions[b].x, positions[a].y - positions[b].y) < BL * 1.6 ? 1 : 0)}
                  />
                ))}
                {/* empty space inside the hexagons */}
                {hexCentres.map((h, k) => (
                  <circle key={k} cx={h.x} cy={h.y} r={40 + 5 * Math.sin(t * 4 + k)} fill="#ffe28a" opacity={0.9 * gapO} />
                ))}
                {mols.map((m, i) => (
                  <Water key={i} x={positions[i].x} y={positions[i].y} rot={positions[i].rot} o={positions[i].o} s={0.95} />
                ))}
              </g>
              {/* same-size boxes on a balance */}
              {scaleScene > 0.01 && (
                <g opacity={scaleScene} transform={`translate(540 ${lensY + 40})`}>
                  <polygon points="-30,170 30,170 0,110" fill="#6b7a90" />
                  <g transform={`rotate(${-9 * tip})`}>
                    <rect x={-330} y={100} width={660} height={14} rx={7} fill="#c9d4e2" />
                    {/* WATER box (left), ICE box (right) */}
                    <g transform="translate(-200 -60)">
                      <rect x={-120} y={-100} width={240} height={240} rx={16} fill="#1d5a5a" stroke="#ffffff" strokeWidth={5} />
                      {Array.from({ length: 36 }, (_, i) => (
                        <circle key={i} cx={-95 + (i % 6) * 38 + 6 * Math.sin(t * 3 + i)} cy={-75 + Math.floor(i / 6) * 38 + 6 * Math.cos(t * 3 + i)} r={13} fill={O_RED} />
                      ))}
                    </g>
                    <g transform="translate(200 -60)">
                      <rect x={-120} y={-100} width={240} height={240} rx={16} fill="#2c4f6e" stroke="#ffffff" strokeWidth={5} />
                      {Array.from({ length: 36 }, (_, i) => {
                        const c = i % 6;
                        const r = Math.floor(i / 6);
                        return <circle key={i} cx={-95 + c * 38 + (r % 2 ? 8 : -4)} cy={-75 + r * 38} r={13} fill={O_RED} opacity={i === 8 || i === 21 || i === 28 ? 0 : 1} />;
                      })}
                    </g>
                  </g>
                </g>
              )}
            </g>
          </g>
        )}
      </svg>

      {/* ---------- labels ---------- */}
      {titles.map(([a, b, s, c], i) => {
        const o = kf(t, [
          [a, 0],
          [a + 0.25, 1],
          [b - 0.25, 1],
          [b, 0],
        ]);
        return (
          <Label key={i} x={540} y={265} o={o} color={c === CORAL ? "#1a0d10" : "#1a0d10"} bg={c === CORAL ? CORAL : ICE} size={46}>
            {s}
          </Label>
        );
      })}
      <Label x={GX + 4} y={G_TOP - 60} o={kf(t, [[METER.start - 0.2, 0], [METER.start + 0.2, 1]]) * (1 - kf(t, [[TWIST.end - 0.3, 0], [TWIST.end, 1]]) * (lensR > 300 ? 1 : 0))} size={34}>
        FLOOR
      </Label>
      <Label x={GX + 108} y={gy(4)} o={kf(t, [[T_FOUR - 0.2, 0], [T_FOUR + 0.15, 1]]) * (lensR > 300 ? 0 : 1)} color={CORAL} size={52}>
        4°C
      </Label>
      <Label x={GX + 108} y={gy(0) + 6} o={kf(t, [[T_UP - 0.3, 0], [T_UP, 1], [BREAK.end - 0.1, 1], [BONDS.start, 0]])} color={ICE} size={46}>
        0°C
      </Label>
      <Label x={560} y={950} o={kf(t, [[T_SOLID, 0], [T_SOLID + 0.25, 1], [BREAK.end - 0.1, 1], [BONDS.start, 0]])} color="#1a0d10" bg={ICE} size={40}>
        FROZEN SOLID, FLOOR UP
      </Label>
      <Label x={540} y={lensY - 300} o={kf(t, [[T_HYDRO + 0.2, 0], [T_HYDRO + 0.5, 1], [T_LOCK + 0.2, 1], [T_LOCK + 0.5, 0]])} bg="rgba(8,14,24,0.88)" color="#8fd8ff" size={40}>
        HYDROGEN BONDS
      </Label>
      <Label x={540} y={lensY - 300} o={kf(t, [[T_OPEN, 0], [T_OPEN + 0.3, 1], [TWIST.start + 0.6, 1], [T_GAPS - 0.2, 0]])} bg="rgba(8,14,24,0.88)" color={CORAL} size={44}>
        OPEN HEXAGONS
      </Label>
      <Label x={540} y={lensY - 300} o={kf(t, [[T_GAPS, 0], [T_GAPS + 0.3, 1], [T_NINE - 0.35, 1], [T_NINE - 0.1, 0]])} bg="rgba(8,14,24,0.88)" color="#ffe28a" size={44}>
        EMPTY SPACE
      </Label>
      <Label x={540} y={lensY + 300} o={kf(t, [[BONDS.start + 0.8, 0], [BONDS.start + 1.1, 1], [TWIST.end - 0.4, 1], [TWIST.end - 0.1, 0]])} bg="rgba(8,14,24,0.88)" color={INK} size={34}>
        SIMPLIFIED · NOT TO SCALE
      </Label>
      <Label x={340} y={lensY - 240} o={scaleScene} size={40}>
        WATER
      </Label>
      <Label x={740} y={lensY - 240 - 0} o={scaleScene} color="#9fd3f0" size={40}>
        ICE
      </Label>
      <Label x={540} y={lensY - 310} o={scaleScene * kf(t, [[T_NINE + 0.1, 1], [T_NINE + 0.35, 0]])} color={INK} size={40}>
        SAME SIZE
      </Label>
      <Label x={540} y={lensY - 310} o={kf(t, [[T_NINE + 0.1, 0], [T_NINE + 0.4, 1]]) * scaleScene} color="#1a0d10" bg={CORAL} size={52}>
        ICE: ABOUT 9% LESS MASS
      </Label>
      <Label x={540} y={SURF + 70} o={kf(t, [[T_LID - 0.1, 0], [T_LID + 0.2, 1], [PAYOFF.start, 1], [PAYOFF.start + 0.3, 0]])} color="#1a0d10" size={50}>
        ICE LID
      </Label>
      <Label x={560} y={1200} o={kf(t, [[T_LIQUID - 0.2, 0], [T_LIQUID + 0.2, 1], [timeline.duration - 1.9, 1], [timeline.duration - 1.7, 0]])} color="#1a0d10" bg="#3fd0b0" size={44}>
        STILL LIQUID · 4°C
      </Label>
      <Label x={540} y={1030} o={kf(t, [[T_LIVES - 0.3, 0], [T_LIVES, 1]]) * kf(t, [[T_FLOATS, 1]])} color={INK} size={44}>
        LIFE GOES ON BELOW
      </Label>

      <SeriesTag name="Why It Happens" n={11} accent={CORAL} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={CORAL} />
      <SeriesOutro name="Why It Happens" next={12} accent={CORAL} />
    </AbsoluteFill>
  );
};
