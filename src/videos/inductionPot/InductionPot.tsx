import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/induction-pot/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

// palette: charcoal kitchen, hot orange, electric blue field
const HOT = "#ff8a3d";
const RED = "#ff4d3d";
const BLUE = "#59c8ff";
const ICE = "#a9e6ff";
const INK = "#f4f1ec";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const HOOK = line("hook");
const METER = line("meter");
const SWAP = line("swap");
const COIL = line("coil");
const EDDY = line("eddy");
const TWIST = line("twist");
const PAYOFF = line("payoff");
const T_GLASS = wordStart("hook", "glass");
const T_BOIL = wordStart("hook", "boiling");
const T_THERMO = wordStart("meter", "thermometer");
const T_HUNDRED = wordStart("meter", "hundred");
const T_ALU = wordStart("swap", "aluminum");
const T_STALL = wordStart("swap", "stalls");
const T_MAGNET = wordStart("swap", "magnet");
const T_STICK = wordStart("swap", "stick");
const T_COPPER = wordStart("coil", "copper");
const T_FIELD = wordStart("coil", "field");
const T_FLIPS = wordStart("coil", "flips");
const T_IRON = wordStart("eddy", "iron");
const T_SWIRL = wordStart("eddy", "swirling");
const T_RESISTS = wordStart("eddy", "resists");
const T_HEAT = wordStart("eddy", "heat");
const T_GLASS2 = wordStart("twist", "glass");
const T_HOTPOT = wordStart("twist", "hot");
const T_ITSELF = wordStart("payoff", "itself");
const T_POT2 = wordStart("payoff", "pot") ;

/** piecewise-linear keyframes, times strictly increasing */
const kf = (t: number, pts: [number, number][], e = ease) => {
  const xs: number[] = [];
  const ys: number[] = [];
  pts.forEach(([x, y]) => {
    const px = xs.length ? Math.max(x, xs[xs.length - 1] + 0.001) : x;
    xs.push(px);
    ys.push(y);
  });
  return interpolate(t, xs, ys, { ...clamp, easing: e });
};
const lin = Easing.linear;
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// ---------- world geometry ----------
const PX = 640; // pot centre x
const GLASS_Y = 1000; // top of the glass
const POT = { l: 440, r: 840, top: 690, base: 996 };
const BASE_T = 30; // thickness of the pot base
const COIL_Y = 1090;
const WATER_TOP = 770;

// water temperature (degrees C)
const tempAt = (t: number) =>
  kf(
    t,
    [
      [0, 22],
      [T_GLASS, 22],
      [HOOK.end, 38],
      [METER.end, 50],
      [T_ALU, 52],
      [SWAP.end, 53],
      [COIL.start + 0.3, 53],
      [EDDY.start, 72],
      [T_HEAT - 0.2, 90],
      [T_HEAT + 0.4, 100],
    ],
    lin,
  );

// which vessel is on the burner: x offset of the iron pot and the aluminium pan
const ironX = (t: number) => kf(t, [[T_ALU - 0.4, 0], [T_ALU + 0.2, 820], [SWAP.end - 0.1, 820], [COIL.start + 0.25, 0]]);
const aluX = (t: number) => kf(t, [[T_ALU - 0.4, -1100], [T_ALU + 0.2, 0], [SWAP.end - 0.1, 0], [COIL.start + 0.25, -1100]]);

const Pot: React.FC<{ dx: number; metal: "iron" | "alu"; glow: number; label: boolean }> = ({ dx, metal, glow, label }) => {
  const body = metal === "iron" ? "#30353d" : "#c9d2dc";
  const rim = metal === "iron" ? "#4a515c" : "#eef3f8";
  const baseCol = metal === "iron" ? "#252a31" : "#aeb8c4";
  return (
    <g transform={`translate(${dx} 0)`}>
      {/* handles */}
      <rect x={POT.l - 90} y={POT.top + 40} width={100} height={30} rx={14} fill={body} />
      <rect x={POT.r - 10} y={POT.top + 40} width={100} height={30} rx={14} fill={body} />
      <path d={`M ${POT.l} ${POT.top} L ${POT.r} ${POT.top} L ${POT.r - 6} ${POT.base - BASE_T} L ${POT.l + 6} ${POT.base - BASE_T} Z`} fill={body} />
      <rect x={POT.l - 12} y={POT.top - 14} width={POT.r - POT.l + 24} height={22} rx={10} fill={rim} />
      {/* base: glows when it is the heater */}
      <rect x={POT.l + 6} y={POT.base - BASE_T} width={POT.r - POT.l - 12} height={BASE_T} rx={6} fill={baseCol} />
      <rect x={POT.l + 6} y={POT.base - BASE_T} width={POT.r - POT.l - 12} height={BASE_T} rx={6} fill={RED} opacity={glow * 0.9} />
      <rect x={POT.l + 6} y={POT.base - BASE_T - 20} width={POT.r - POT.l - 12} height={BASE_T + 40} rx={10} fill={HOT} opacity={glow * 0.25} style={{ filter: "blur(14px)" }} />
      {label && (
        <text x={PX} y={POT.top + 120} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={44} letterSpacing={6} fill={metal === "iron" ? "#d7dde6" : "#2a3340"}>
          {metal === "iron" ? "IRON" : "ALUMINUM"}
        </text>
      )}
    </g>
  );
};

export const InductionPot: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const temp = tempAt(t);
  const on = kf(t, [[T_GLASS - 0.1, 0], [T_GLASS + 0.3, 1]]);
  const ix = ironX(t);
  const ax = aluX(t);
  const ironOn = Math.abs(ix) < 60;
  const aluOn = Math.abs(ax) < 60;
  // eddy currents only exist in the iron pot while it is on the burner
  const eddyA = (ironOn ? 1 : 0) * Math.max(on * 0.35, kf(t, [[T_IRON, 0.35], [T_SWIRL, 1]])) * (t < T_ALU - 0.4 || t > COIL.start + 0.1 ? 1 : 0);
  const showEddyStrong = kf(t, [[T_IRON - 0.2, 0], [T_SWIRL, 1]]);
  const baseGlow = ironOn ? Math.max(0.15 * on, kf(t, [[T_RESISTS, 0.25], [T_HEAT, 1]])) * (0.9 + 0.1 * Math.sin(t * 9)) : 0;

  // field flips direction: visible flip rate (labelled: real rate is thousands per second)
  const flipRate = t > T_FLIPS ? 6 : 2.2;
  const dir = Math.sin(t * Math.PI * flipRate) >= 0 ? 1 : -1;
  const fieldA = on * kf(t, [[0, 0.55], [T_FIELD - 0.2, 0.55], [T_FIELD + 0.2, 1], [EDDY.end, 1], [TWIST.start + 0.5, 0.45]]);

  // camera
  const s = kf(t, [
    [0, 1],
    [COIL.start - 0.3, 1.1],
    [COIL.start, 1.1],
    [T_COPPER + 0.2, 1.55],
    [EDDY.start, 1.55],
    [T_IRON + 0.4, 2.0],
    [EDDY.end, 2.0],
    [TWIST.start + 0.6, 1],
    [PAYOFF.start, 1.04],
    [timeline.duration, 1.18],
  ]);
  const fy = kf(t, [[0, 900], [COIL.start, 930], [T_COPPER + 0.2, 1050], [EDDY.start, 1050], [T_IRON + 0.4, 975], [EDDY.end, 975], [TWIST.start + 0.6, 900], [timeline.duration, 860]]);
  const fx = kf(t, [[COIL.start, 600], [T_COPPER + 0.2, 640], [EDDY.end, 640], [TWIST.start + 0.6, 600]]);
  const scx = 600;
  const scy = kf(t, [[COIL.start, 900], [T_COPPER + 0.2, 860], [EDDY.end, 860], [TWIST.start + 0.6, 900]]);
  const camera = `translate(${scx - s * fx}px, ${scy - s * fy}px) scale(${s})`;
  const shake = t > T_HEAT && t < T_HEAT + 0.5 ? Math.sin(t * 80) * 4 * (1 - (t - T_HEAT) / 0.5) : 0;

  // bubbles and steam from the temperature
  const boil = interpolate(temp, [60, 100], [0, 1], clamp);
  const bubbles = [] as React.ReactNode[];
  if (ironOn || aluOn) {
    const n = Math.floor(4 + 26 * boil);
    for (let i = 0; i < n; i++) {
      const period = 1.6 - 0.8 * rnd(i + 3) - 0.4 * boil;
      const ph = ((t + rnd(i) * 5) / period) % 1;
      const bx = POT.l + 40 + rnd(i + 11) * (POT.r - POT.l - 80) + Math.sin(t * 4 + i) * 6;
      const by = POT.base - BASE_T - 14 - ph * (POT.base - BASE_T - WATER_TOP - 10);
      const r = (4 + 10 * rnd(i + 7)) * (0.5 + boil);
      bubbles.push(<circle key={i} cx={bx} cy={by} r={r} fill="none" stroke="rgba(230,248,255,0.85)" strokeWidth={3} opacity={i < 4 + 26 * boil ? 0.3 + 0.7 * boil : 0} />);
    }
  }
  const steamA = interpolate(temp, [80, 100], [0, 1], clamp);

  // twist: heat flows from pot down into the glass
  const glassWarm = kf(t, [[T_GLASS2 - 0.2, 0], [T_HOTPOT + 0.2, 1]]);
  const heatDown = kf(t, [[TWIST.start + 0.4, 0], [T_GLASS2, 1], [PAYOFF.start + 0.6, 1], [PAYOFF.start + 1.2, 0.3]]);

  // magnet: drops onto the aluminium pan, slides off; later clings to iron
  const magDrop = kf(t, [[T_MAGNET - 0.3, 0], [T_MAGNET + 0.15, 1]]);
  const magFall = kf(t, [[T_STICK - 0.05, 0], [T_STICK + 0.6, 1]], Easing.in(Easing.quad));
  const magA = kf(t, [[T_MAGNET - 0.3, 0], [T_MAGNET - 0.1, 1], [SWAP.end + 0.1, 1], [SWAP.end + 0.3, 0]]);
  const ironMagA = kf(t, [[COIL.start - 0.2, 0], [COIL.start + 0.1, 1], [T_COPPER, 1], [T_COPPER + 0.3, 0]]);

  const thermoIn = kf(t, [[0, 0.75], [T_THERMO - 0.2, 0.75], [T_THERMO + 0.2, 1]]);
  const targetHi = kf(t, [[T_HUNDRED - 0.1, 0], [T_HUNDRED + 0.2, 1], [METER.end + 0.5, 1], [METER.end + 1, 0.35]]) + (t > T_HEAT ? 0.65 * kf(t, [[T_HEAT, 0], [T_HEAT + 0.4, 1]]) : 0);
  const stalled = kf(t, [[T_STALL - 0.05, 0], [T_STALL + 0.15, 1], [SWAP.end + 0.2, 1], [COIL.start + 0.3, 0]]);
  const boiled = t > T_HEAT + 0.35;
  const T_Y = (c: number) => interpolate(c, [20, 100], [1150, 510], clamp);

  const titleOut = kf(t, [[HOOK.end - 0.2, 0], [HOOK.end + 0.3, 1]]);

  // HUD banner text per beat
  const banners: [number, number, string, string][] = [
    [METER.start, SWAP.start, "TARGET: 100°C · BOILING", INK],
    [SWAP.start, COIL.start, "ALUMINUM · NOT MAGNETIC", ICE],
    [COIL.start, EDDY.start, "FIELD FLIPS ~20,000–40,000×/SEC", BLUE],
    [EDDY.start, TWIST.start, "CURRENTS + RESISTANCE = HEAT", HOT],
    [TWIST.start, PAYOFF.start, "HEAT IS MADE IN THE POT", HOT],
    [PAYOFF.start, timeline.duration + 1, "THE POT IS THE HEATER", HOT],
  ];

  const fieldLoops = [0, 1, 2, 3].map((k) => {
    const rx = 150 + 70 * k;
    const ry = 85 + 52 * k;
    const cy = COIL_Y - 30;
    return (
      <g key={k}>
        <ellipse cx={PX} cy={cy} rx={rx} ry={ry} fill="none" stroke={k % 2 ? BLUE : ICE} strokeWidth={5} strokeDasharray="22 16" strokeDashoffset={dir * t * 140} opacity={0.75 - k * 0.12} />
        {/* arrowheads on the top of each loop show direction */}
        <path
          d={dir > 0 ? `M ${PX - 16} ${cy - ry + 12} L ${PX + 14} ${cy - ry} L ${PX - 16} ${cy - ry - 12}` : `M ${PX + 16} ${cy - ry + 12} L ${PX - 14} ${cy - ry} L ${PX + 16} ${cy - ry - 12}`}
          fill="none"
          stroke={ICE}
          strokeWidth={6}
          strokeLinejoin="round"
          opacity={0.9 - k * 0.15}
        />
      </g>
    );
  });

  const eddies = [0, 1, 2, 3, 4].map((k) => {
    const ex = POT.l + 80 + k * 70;
    const ey = POT.base - BASE_T / 2;
    const rot = (t * 300 * (k % 2 ? 1 : -1) * (dir > 0 ? 1 : -1)) % 360;
    return (
      <g key={k} transform={`translate(${ex} ${ey}) rotate(${rot})`} opacity={eddyA}>
        <ellipse cx={0} cy={0} rx={30} ry={10} fill="none" stroke={showEddyStrong > 0.5 ? "#ffd27a" : HOT} strokeWidth={3.5} strokeDasharray="10 6" />
      </g>
    );
  });

  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 55% 45%, #2c2724 0%, #1a1715 55%, #0b0a09 100%)", overflow: "hidden" }}>
      <Audio src={staticFile("induction-pot/narration.wav")} />
      <Audio src={staticFile("induction-pot/bed.wav")} volume={0.6} />

      {/* ---------- world ---------- */}
      <AbsoluteFill style={{ transform: `${camera} translateX(${shake}px)`, transformOrigin: "0px 0px" }}>
        <svg width={1080} height={1920} style={{ position: "absolute", overflow: "visible" }}>
          {/* backsplash tiles */}
          {Array.from({ length: 6 }).map((_, r) =>
            Array.from({ length: 7 }).map((__, c) => (
              <rect key={`${r}-${c}`} x={250 + c * 120 + (r % 2) * 60} y={380 + r * 100} width={112} height={92} rx={8} fill="#26221f" opacity={0.7} />
            )),
          )}
          {/* counter + cooktop body */}
          <rect x={-200} y={GLASS_Y + 36} width={1480} height={600} fill="#191614" />
          <rect x={300} y={GLASS_Y + 36} width={680} height={150} rx={10} fill="#121110" stroke="#3a3530" strokeWidth={3} />
          {/* copper coil, cross-section */}
          {Array.from({ length: 12 }).map((_, i) => {
            const cx = PX - 230 + i * 42 + (i >= 6 ? 0 : 0);
            if (Math.abs(cx - PX) < 30) return null;
            return <circle key={i} cx={cx} cy={COIL_Y} r={15} fill="#c8743a" stroke="#f0a060" strokeWidth={3} opacity={0.95} />;
          })}
          <rect x={PX - 250} y={COIL_Y - 24} width={500} height={48} rx={24} fill="none" stroke={BLUE} strokeWidth={4} opacity={on * (0.35 + 0.25 * Math.abs(Math.sin(t * Math.PI * flipRate)))} />
          {/* field */}
          <g opacity={fieldA}>{fieldLoops}</g>
          {/* glass top */}
          <rect x={300} y={GLASS_Y} width={680} height={36} rx={6} fill="#0d1014" stroke="#58606b" strokeWidth={3} />
          <rect x={PX - 200} y={GLASS_Y + 2} width={400} height={32} rx={6} fill={HOT} opacity={glassWarm * 0.55} />
          <ellipse cx={PX} cy={GLASS_Y + 4} rx={210} ry={6} fill="none" stroke={ICE} strokeWidth={3} opacity={0.25 + 0.5 * on * (1 - glassWarm)} />
          {/* burner switches on: a bright ring sweeps out over the glass */}
          {t > T_GLASS - 0.05 && t < T_GLASS + 1.4 && (
            <ellipse cx={PX} cy={GLASS_Y + 18} rx={60 + 420 * ((t - T_GLASS) / 1.4)} ry={14 + 60 * ((t - T_GLASS) / 1.4)} fill="none" stroke={BLUE} strokeWidth={10} opacity={1 - (t - T_GLASS) / 1.4} />
          )}
          {/* vessels */}
          <Pot dx={ax} metal="alu" glow={0} label={kf(t, [[T_ALU, 0], [T_ALU + 0.3, 1]]) > 0.5} />
          <Pot dx={ix} metal="iron" glow={baseGlow} label={t < COIL.start + 0.8 || t > TWIST.start} />
          {/* water inside whichever vessel is on the burner */}
          <g transform={`translate(${ironOn ? ix : ax} 0)`}>
            <rect x={POT.l + 16} y={WATER_TOP + Math.sin(t * 10) * 3 * boil} width={POT.r - POT.l - 32} height={POT.base - BASE_T - WATER_TOP} fill="#2f7fbf" opacity={0.55} />
            <path d={`M ${POT.l + 16} ${WATER_TOP} Q ${PX - 100} ${WATER_TOP - 8 * boil * Math.sin(t * 12)} ${PX} ${WATER_TOP} T ${POT.r - 16} ${WATER_TOP}`} stroke={ICE} strokeWidth={4} fill="none" opacity={0.8} />
            {bubbles}
          </g>
          {/* eddies in the iron base */}
          <g transform={`translate(${ix} 0)`}>{ironOn && eddies}</g>
          {/* big flip arrow through the pot base: shows the field reversing */}
          <g opacity={kf(t, [[T_FIELD - 0.1, 0], [T_FIELD + 0.2, 1], [EDDY.start + 0.3, 1], [EDDY.start + 0.6, 0]])} transform={`translate(${PX} ${COIL_Y - 40}) scale(1 ${dir})`}>
            <path d="M -26 40 L -26 -20 L -54 -20 L 0 -80 L 54 -20 L 26 -20 L 26 40 Z" fill={ICE} stroke="#0b0a09" strokeWidth={4} />
          </g>
          {/* steam */}
          {[0, 1, 2, 3, 4].map((k) => {
            const ph = ((t * 0.7 + k * 0.23) % 1);
            const sx = PX - 140 + k * 70 + Math.sin(t * 2 + k) * 20;
            return <circle key={k} cx={sx} cy={POT.top - 30 - ph * 260} r={30 + ph * 50} fill="#e9eef2" opacity={steamA * (1 - ph) * 0.35 * (ironOn ? 1 : 0)} style={{ filter: "blur(10px)" }} />;
          })}
          {/* heat arrows into the glass (twist) */}
          <g opacity={heatDown}>
            {[-120, -40, 40, 120].map((dx, k) => {
              const ph = (t * 1.3 + k * 0.25) % 1;
              return <path key={k} d={`M ${PX + dx - 16} ${GLASS_Y - 12 + ph * 30} l 16 16 l 16 -16`} stroke={HOT} strokeWidth={7} fill="none" strokeLinecap="round" opacity={1 - ph} />;
            })}
          </g>
          {/* magnet */}
          <g opacity={magA} transform={`translate(${POT.r + 26 + magFall * 70} ${interpolate(magDrop, [0, 1], [520, POT.top + 150]) + magFall * 420}) rotate(${-90 + magFall * 120})`}>
            <path d="M -40 -50 L -40 10 A 40 40 0 0 0 40 10 L 40 -50 L 18 -50 L 18 10 A 18 18 0 0 1 -18 10 L -18 -50 Z" fill="#e8413a" />
            <rect x={-40} y={-66} width={22} height={18} fill="#e9eef2" />
            <rect x={18} y={-66} width={22} height={18} fill="#e9eef2" />
          </g>
          <g opacity={ironMagA} transform={`translate(${POT.r + 26 + ix} ${POT.top + 150}) rotate(-90)`}>
            <path d="M -40 -50 L -40 10 A 40 40 0 0 0 40 10 L 40 -50 L 18 -50 L 18 10 A 18 18 0 0 1 -18 10 L -18 -50 Z" fill="#e8413a" />
            <rect x={-40} y={-66} width={22} height={18} fill="#e9eef2" />
            <rect x={18} y={-66} width={22} height={18} fill="#e9eef2" />
          </g>
        </svg>
        {/* in-world labels */}
        <div style={{ position: "absolute", left: PX - 220, top: COIL_Y + 34, width: 440, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 4, color: "#f0a060", opacity: kf(t, [[T_COPPER - 0.1, 0], [T_COPPER + 0.2, 1], [EDDY.start, 1], [EDDY.start + 0.3, 0]]) }}>
          COPPER COIL
        </div>
        <div style={{ position: "absolute", left: PX - 220, top: COIL_Y + 80, width: 440, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 4, color: ICE, opacity: kf(t, [[T_FIELD - 0.1, 0], [T_FIELD + 0.2, 1], [EDDY.start, 1], [EDDY.start + 0.3, 0]]) }}>
          MAGNETIC FIELD {dir > 0 ? "→" : "←"}
        </div>
        <div style={{ position: "absolute", left: POT.r + 60, top: POT.top + 250, width: 240, fontFamily: FONT, fontWeight: 700, fontSize: 36, letterSpacing: 3, color: RED, opacity: kf(t, [[T_STICK + 0.1, 0], [T_STICK + 0.3, 1], [SWAP.end, 1], [SWAP.end + 0.2, 0]]) }}>
          WON'T
          <br />
          STICK
        </div>
        <div style={{ position: "absolute", left: POT.r + 70 + ix, top: POT.top + 40, width: 220, fontFamily: FONT, fontWeight: 700, fontSize: 36, letterSpacing: 3, color: "#9dff8a", opacity: ironMagA }}>
          STICKS
        </div>
        <div style={{ position: "absolute", left: PX - 260, top: POT.top - 160, width: 520, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 56, letterSpacing: 6, color: HOT, opacity: kf(t, [[T_POT2 - 0.1, 0], [T_POT2 + 0.2, 1]]), textShadow: "0 4px 24px rgba(0,0,0,0.9)" }}>
          THE HEATER ↓
        </div>
      </AbsoluteFill>

      {/* ---------- HUD: thermometer ---------- */}
      <div style={{ position: "absolute", left: 60, top: 380, width: 190, height: 900, borderRadius: 30, background: "rgba(10,9,8,0.82)", border: `4px solid ${boiled ? HOT : "rgba(255,255,255,0.25)"}`, transform: `scale(${thermoIn})`, transformOrigin: "50% 0%" }} />
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, transform: `scale(${thermoIn})`, transformOrigin: "155px 380px" }}>
        <text x={155} y={428} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={34} letterSpacing={4} fill={INK}>WATER</text>
        <rect x={130} y={455} width={50} height={720} rx={25} fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.4)" strokeWidth={3} />
        <rect x={140} y={T_Y(temp)} width={30} height={1175 - T_Y(temp)} rx={15} fill={temp > 95 ? RED : HOT} />
        <circle cx={155} cy={1205} r={44} fill={temp > 95 ? RED : HOT} stroke="rgba(255,255,255,0.4)" strokeWidth={3} />
        {/* target line */}
        <line x1={100} x2={210} y1={T_Y(100)} y2={T_Y(100)} stroke="#fff" strokeWidth={5 + 4 * targetHi} opacity={0.6 + 0.4 * Math.min(1, targetHi)} />
        <text x={155} y={T_Y(100) - 14} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={34} fill="#fff" opacity={0.7 + 0.3 * Math.min(1, targetHi)}>100°C</text>
        <text x={155} y={1214} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={30} fill="#1a1110">{Math.round(temp)}°</text>
        <text x={155} y={1288 - 18} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={22} letterSpacing={2} fill="rgba(255,255,255,0.65)">212°F = BOIL</text>
      </svg>
      <div style={{ position: "absolute", left: 40, top: 760, width: 240, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 44, letterSpacing: 3, color: RED, border: `5px solid ${RED}`, borderRadius: 12, background: "rgba(10,9,8,0.85)", transform: `rotate(-12deg) scale(${0.6 + 0.4 * stalled})`, opacity: stalled }}>
        STALLED
      </div>
      <div style={{ position: "absolute", left: 40, top: 300, width: 240, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 40, letterSpacing: 3, color: "#1a1110", background: HOT, borderRadius: 14, opacity: boiled ? 1 : 0, transform: `scale(${boiled ? 1 + 0.06 * Math.sin(t * 6) : 1})` }}>
        BOILING
      </div>

      {/* ---------- HUD banner ---------- */}
      {banners.map(([a, b, txt, col], i) => {
        const o = kf(t, [[a - 0.05, 0], [a + 0.25, 1], [b - 0.25, 1], [b - 0.05, 0]]);
        return o > 0 ? (
          <div key={i} style={{ position: "absolute", top: 222, left: 290, width: 740, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: i === 2 || i === 3 ? 34 : 40, letterSpacing: 3, color: col, opacity: o, background: "rgba(10,9,8,0.82)", padding: "12px 10px", borderRadius: 16, border: `3px solid ${col}55` }}>
            {txt}
          </div>
        ) : null;
      })}
      <div style={{ position: "absolute", top: 300, left: 290, width: 740, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 28, letterSpacing: 3, color: "rgba(244,241,236,0.6)", opacity: kf(t, [[COIL.start, 0], [COIL.start + 0.3, 1], [EDDY.end, 1], [EDDY.end + 0.3, 0]]) }}>
        SIMPLIFIED · FLIPS SHOWN SLOWED DOWN
      </div>
      <div style={{ position: "absolute", top: 300, left: 290, width: 740, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 28, letterSpacing: 3, color: "rgba(244,241,236,0.6)", opacity: kf(t, [[T_ALU, 0], [T_ALU + 0.3, 1], [SWAP.end, 1], [SWAP.end + 0.3, 0]]) }}>
        ON A STANDARD INDUCTION HOB
      </div>

      {/* ---------- eddy HUD labels ---------- */}
      <div style={{ position: "absolute", left: 300, top: 1232, width: 640, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: "#ffd27a", background: "rgba(10,9,8,0.85)", padding: "8px 10px", borderRadius: 14, opacity: kf(t, [[T_SWIRL - 0.1, 0], [T_SWIRL + 0.2, 1], [T_HEAT - 0.15, 1], [T_HEAT, 0]]) }}>
        SWIRLING CURRENTS IN THE IRON
      </div>
      <div style={{ position: "absolute", left: 300, top: 1210, width: 640, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 64, letterSpacing: 8, color: RED, opacity: kf(t, [[T_HEAT - 0.1, 0], [T_HEAT + 0.1, 1], [EDDY.end, 1], [EDDY.end + 0.3, 0]]), transform: `scale(${kf(t, [[T_HEAT - 0.1, 1.5], [T_HEAT + 0.25, 1]])})`, textShadow: "0 4px 24px rgba(0,0,0,0.9)" }}>
        HEAT!
      </div>

      {/* ---------- glass chip ---------- */}
      <div style={{ position: "absolute", left: 300, top: 1232, width: 640, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: glassWarm > 0.5 ? 30 : 36, letterSpacing: 3, color: glassWarm > 0.5 ? HOT : ICE, background: "rgba(10,9,8,0.85)", padding: "8px 10px", borderRadius: 14, border: `3px solid ${glassWarm > 0.5 ? HOT : ICE}66`, opacity: on * kf(t, [[COIL.start, 1], [COIL.start + 0.3, 0], [TWIST.start, 0], [TWIST.start + 0.3, 1]]) + on * (t < COIL.start ? 0 : 0) }}>
        {glassWarm > 0.5 ? "GLASS: HOT FROM THE POT · DON'T TOUCH" : "GLASS: NOT THE HEATER"}
      </div>

      {/* ---------- hook title ---------- */}
      <div style={{ position: "absolute", top: 250, left: 290, width: 740, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 62, lineHeight: 1.12, color: "#fff", opacity: 1 - titleOut, transform: `translateY(${-20 * titleOut}px)`, textShadow: "0 6px 30px rgba(0,0,0,0.95)" }}>
        WHAT'S BOILING
        <br />
        <span style={{ color: HOT }}>THIS WATER?</span>
      </div>

      <SeriesTag name="How It Works" n={11} accent={HOT} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={HOT} />
      <SeriesOutro name="How It Works" next={12} accent={HOT} />
    </AbsoluteFill>
  );
};
