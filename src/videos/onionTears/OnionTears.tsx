import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/onion-tears/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

// palette: warm rust kitchen dusk, honey wood, purple onion, acid-yellow gas, cyan tears, blue sulfur
const GAS = "#ffe14d";
const TEAR = "#6fd8ff";
const SULF = "#5c8cff";
const SKIN = "#9b3d8f";
const FLESH = "#f6e9f4";
const ALARM = "#ff4d4d";
const INK = "#fff6ec";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const HOOK = line("hook");
const METER = line("meter");
const WHOLE = line("whole");
const CELLS = line("cells");
const TWIST = line("twist");
const TEARS = line("tears");
const PAYOFF = line("payoff");
const T_SLICE = wordStart("hook", "slice");
const T_CRY = wordStart("hook", "crying");
const T_NOTHING = wordStart("hook", "nothing");
const T_FLOAT = wordStart("meter", "float");
const T_HALF = wordStart("meter", "half");
const T_WHOLE = wordStart("whole", "whole");
const T_NOGAS = wordStart("whole", "no");
const T_TWO = wordStart("cells", "two");
const T_APART = wordStart("cells", "apart");
const T_KNIFE = wordStart("cells", "knife");
const T_MIX = wordStart("cells", "mix");
const T_GASW = wordStart("twist", "gas");
const T_DRIFT = wordStart("twist", "drifts");
const T_HITS = wordStart("tears", "hits");
const T_EYES = wordStart("tears", "eyes");
const T_NERVES = wordStart("tears", "nerves");
const T_ALARM = wordStart("tears", "alarm");
const T_FLOOD = wordStart("tears", "flood");
const T_NEVER = wordStart("payoff", "never");
const T_KNIFE2 = wordStart("payoff", "knife");

const rnd = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

// ---------- world geometry ----------
const ONION_X = 540;
const ONION_Y = 1040;
const ONION_R = 150;
const BOARD_Y = 1185;
const EYE_X = 540;
const EYE_Y = 560;
const RULER_X = 120;
const RULER_TOP = EYE_Y;
const RULER_BOT = BOARD_Y - 10;

const Label: React.FC<{ x: number; y: number; color: string; o: number; size?: number; children: React.ReactNode; anchor?: "c" | "l" | "r" }> = ({
  x,
  y,
  color,
  o,
  size = 36,
  children,
  anchor = "c",
}) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      transform: `translate(${anchor === "c" ? "-50%" : anchor === "l" ? "0" : "-100%"}, -50%)`,
      fontFamily: FONT,
      fontWeight: 700,
      fontSize: size,
      letterSpacing: 3,
      color,
      opacity: o,
      whiteSpace: "nowrap",
      textShadow: "0 3px 14px rgba(0,0,0,0.95), 0 0 4px rgba(0,0,0,0.9)",
      background: "rgba(28,10,6,0.62)",
      padding: "4px 16px",
      borderRadius: 14,
    }}
  >
    {children}
  </div>
);

// Half an onion bulb (front view). side = -1 left half, +1 right half.
const OnionHalf: React.FC<{ side: number; dx: number; tilt: number; cutFace: number }> = ({ side, dx, tilt, cutFace }) => {
  const r = ONION_R;
  // outline of the bulb: round body with a pointed top, half of it
  const s = side;
  const path = `M 0 ${-r * 1.28} C ${s * r * 0.12} ${-r * 1.0}, ${s * r * 1.05} ${-r * 0.85}, ${s * r * 1.0} ${0}
    C ${s * r * 0.98} ${r * 0.72}, ${s * r * 0.5} ${r * 0.98}, 0 ${r * 0.98} Z`;
  const rings = [0.86, 0.68, 0.5, 0.32, 0.16];
  return (
    <g transform={`translate(${ONION_X + dx} ${ONION_Y}) rotate(${tilt})`}>
      <path d={path} fill={`url(#skin${s > 0 ? "R" : "L"})`} stroke="#5d1f55" strokeWidth={3} />
      {/* papery skin streaks */}
      {[0.25, 0.5, 0.75].map((k, i) => (
        <path
          key={i}
          d={`M 0 ${-r * 1.2} Q ${s * r * k * 1.25} ${-r * 0.2}, ${s * r * k * 0.7} ${r * 0.92}`}
          fill="none"
          stroke="rgba(255,200,240,0.25)"
          strokeWidth={3}
        />
      ))}
      {/* cut face: a thin ellipse of white flesh with rings, seen at an angle */}
      {cutFace > 0 && (
        <g opacity={cutFace}>
          <ellipse cx={s * 16} cy={-r * 0.1} rx={26} ry={r * 1.02} fill={FLESH} stroke="#d8a9cf" strokeWidth={2} />
          {rings.map((k, i) => (
            <ellipse key={i} cx={s * 16} cy={-r * 0.1 + (1 - k) * 6} rx={24 * k} ry={r * 1.0 * k} fill="none" stroke="#c98fc0" strokeWidth={2} />
          ))}
        </g>
      )}
    </g>
  );
};

export const OnionTears: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // ---------- story state ----------
  const cut1 = interpolate(t, [T_SLICE, T_SLICE + 0.25], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  // the onion is shown whole again for the "break it" line, then cut again by the knife at T_KNIFE
  const rewind = interpolate(t, [WHOLE.start - 0.35, WHOLE.start + 0.25], [0, 1], { ...clamp, easing: ease });
  const cut2 = interpolate(t, [T_KNIFE + 0.1, T_KNIFE + 0.45], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const split = Math.max(0, cut1 * (1 - rewind)) + cut2;
  const splitC = Math.min(1, split);

  // knife: a blade that drops through the onion at the slice, and again (in the world) at T_KNIFE
  const knifeDrop = (t0: number) => interpolate(t, [t0 - 0.35, t0, t0 + 0.25, t0 + 0.9], [-260, -60, 170, -320], { ...clamp, easing: ease });
  const knifeY = knifeDrop(T_SLICE + 0.05);
  const knifeOpacity = interpolate(t, [0, 0.01, T_SLICE + 0.55, T_SLICE + 0.85], [1, 1, 1, 0], clamp);
  const restKnife = interpolate(t, [T_KNIFE2 - 0.35, T_KNIFE2 + 0.1], [0, 1], { ...clamp, easing: ease });

  // gas (rising haze) amount: a ghost "something" during the meter line, real gas from the twist
  const gasReal = interpolate(t, [T_MIX, T_GASW, T_EYES], [0, 0.25, 1], clamp);
  const gasRuler = t < WHOLE.start - 0.3
    ? interpolate(t, [T_FLOAT - 0.2, T_HALF + 0.9], [0, 1], { ...clamp, easing: ease }) * (1 - rewind)
    : gasReal;
  const ghostPuff = interpolate(t, [T_FLOAT - 0.3, T_FLOAT, METER.end, WHOLE.start], [0, 1, 1, 0], clamp);
  const ghostRise = interpolate(t, [T_FLOAT - 0.3, METER.end], [0, 1], { ...clamp, easing: ease });

  // magnifier into the onion cells
  const magR = interpolate(
    t,
    [T_WHOLE, T_WHOLE + 0.6, CELLS.start - 0.1, CELLS.start + 0.7, T_MIX + 0.45, TWIST.start + 0.5],
    [0, 260, 260, 1250, 1250, 0],
    { ...clamp, easing: ease },
  );
  const cellBreak = interpolate(t, [T_KNIFE + 0.1, T_KNIFE + 0.7], [0, 1], clamp);
  const mixAmt = interpolate(t, [T_KNIFE + 0.4, T_MIX + 0.3], [0, 1], { ...clamp, easing: ease });

  // eye reaction
  const sting = interpolate(t, [T_HITS, T_EYES + 0.2], [0, 1], clamp) * interpolate(t, [PAYOFF.start, PAYOFF.end + 1], [1, 0.5], clamp);
  const hookTear = interpolate(t, [T_CRY - 0.1, T_CRY + 0.5, METER.start, WHOLE.start - 0.3], [0, 1, 1, 0], clamp);
  const nerve = interpolate(t, [T_NERVES - 0.1, T_NERVES + 0.3], [0, 1], clamp) * interpolate(t, [T_FLOOD + 0.3, T_FLOOD + 1.4], [1, 0], clamp);
  const alarmPulse = t > T_ALARM ? 0.5 + 0.5 * Math.sin((t - T_ALARM) * 18) : 0;
  const flood = interpolate(t, [T_FLOOD - 0.05, T_FLOOD + 0.5], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });

  // camera
  const push = interpolate(t, [0, HOOK.end, METER.end], [1.0, 1.04, 1.0], { ...clamp, easing: ease });
  const climaxZoom = interpolate(t, [T_GASW - 0.3, T_EYES + 0.4, T_FLOOD + 1.2, PAYOFF.start + 0.6], [0, 1, 1, 0], { ...clamp, easing: ease });
  const scale = push * (1 + 0.12 * climaxZoom + 0.03 * Math.sin(t * 1.3) * climaxZoom);
  const focusY = 960 - 100 * climaxZoom;
  const shake =
    (t > T_SLICE ? 10 * Math.exp(-(t - T_SLICE) * 7) : 0) +
    (t > T_KNIFE + 0.2 ? 8 * Math.exp(-(t - T_KNIFE - 0.2) * 7) : 0) +
    (t > T_FLOOD ? 14 * Math.exp(-(t - T_FLOOD) * 5) : 0);
  const sx = Math.sin(frame * 2.1) * shake;
  const sy = Math.cos(frame * 1.7) * shake;
  const camera = `translate(${540 - 540 * scale + sx}px, ${960 - focusY * scale + sy}px) scale(${scale})`;

  // HUD
  const titleOut = interpolate(t, [HOOK.end - 0.1, HOOK.end + 0.3], [0, 1], clamp);
  const rulerIn = interpolate(t, [METER.start - 0.2, METER.start + 0.4], [0, 1], clamp) * interpolate(magR, [500, 800], [1, 0], clamp) * interpolate(t, [PAYOFF.start - 0.3, PAYOFF.start + 0.2], [1, 0], clamp);
  const endA = spring({ frame: frame - Math.round(T_NEVER * fps), fps, config: { damping: 14, stiffness: 160 } });
  const endB = spring({ frame: frame - Math.round(T_KNIFE2 * fps), fps, config: { damping: 11, stiffness: 170 } });

  // gas particles (world coords)
  const N = 70;
  const particles: React.ReactNode[] = [];
  for (let i = 0; i < N; i++) {
    const born = T_MIX + (i / N) * 7.5;
    const age = t - born;
    if (age < 0) continue;
    const life = 4.2 + rnd(i) * 1.5;
    const k = (age % life) / life; // loops so the gas keeps drifting until the end
    const fromX = ONION_X + (rnd(i + 3) - 0.5) * 120;
    const fromY = ONION_Y - ONION_R * 0.9;
    const y = fromY - k * (fromY - EYE_Y + 20);
    const x = fromX + Math.sin(age * 1.6 + i) * 40 * k + (EYE_X - fromX) * k * 0.6;
    const r = 14 + 28 * k * (0.6 + rnd(i + 7) * 0.6);
    const o = interpolate(k, [0, 0.12, 0.8, 1], [0, 0.55, 0.45, 0], clamp) * interpolate(age, [0, 0.4], [0, 1], clamp);
    particles.push(
      <div
        key={i}
        style={{
          position: "absolute",
          left: x - r,
          top: y - r,
          width: 2 * r,
          height: 2 * r,
          borderRadius: "50%",
          background: `radial-gradient(circle, rgba(255,232,80,${0.75 * o}) 0%, rgba(214,255,90,${0.35 * o}) 50%, rgba(214,255,90,0) 72%)`,
        }}
      />,
    );
  }

  // tear drops
  const drops: React.ReactNode[] = [];
  const dropCount = 14;
  for (let i = 0; i < dropCount; i++) {
    const startT = T_FLOOD + i * 0.32;
    const a = t - startT;
    if (a < 0) continue;
    const side = i % 2 === 0 ? -1 : 1;
    const x0 = EYE_X + side * (70 + rnd(i) * 40);
    const yy = EYE_Y + 70 + 300 * a * a + 120 * a;
    if (yy > 1000) continue;
    const sz = 16 + rnd(i + 2) * 10;
    drops.push(
      <div
        key={i}
        style={{
          position: "absolute",
          left: x0 - sz / 2,
          top: yy,
          width: sz,
          height: sz * 1.4,
          borderRadius: "50% 50% 50% 50% / 60% 60% 40% 40%",
          background: `linear-gradient(180deg, rgba(200,245,255,0.95), ${TEAR})`,
          boxShadow: `0 0 12px rgba(111,216,255,0.7)`,
        }}
      />,
    );
  }
  const hookDropY = EYE_Y + 80 + interpolate(t, [T_CRY + 0.4, T_CRY + 1.6], [0, 240], { ...clamp, easing: Easing.in(Easing.quad) });

  // ---------- cells (inside the magnifier) ----------
  const cells: React.ReactNode[] = [];
  const CW = 230;
  const CH = 190;
  for (let r = -3; r <= 3; r++) {
    for (let c = -3; c <= 3; c++) {
      const off = (r % 2 === 0 ? 0 : CW / 2);
      const cx = c * CW + off;
      const cy = r * CH;
      const onCut = Math.abs(cx * 0.35 + cy) < 260; // cells along the knife's diagonal path
      const brk = onCut ? cellBreak : 0;
      const mix = onCut ? mixAmt : mixAmt * 0.35;
      const wob = Math.sin(t * 3 + r * 1.3 + c) * 3;
      const yel = { x: -48 + 40 * mix, y: -10 + 10 * mix };
      const blu = { x: 48 - 40 * mix, y: 10 - 10 * mix };
      cells.push(
        <g key={`${r}_${c}`} transform={`translate(${cx} ${cy + wob})`}>
          <rect
            x={-CW / 2 + 8}
            y={-CH / 2 + 8}
            width={CW - 16}
            height={CH - 16}
            rx={40}
            fill="rgba(250,232,246,0.13)"
            stroke="#f3c6ea"
            strokeWidth={6}
            strokeDasharray={brk > 0.3 ? `${60 - 40 * brk} ${30 + 60 * brk}` : "none"}
          />
          {/* membrane between the two pockets (opens when broken) */}
          <line x1={0} y1={-CH / 2 + 26} x2={0} y2={CH / 2 - 26} stroke="#f3c6ea" strokeWidth={4} opacity={1 - mix} strokeDasharray="10 8" />
          <circle cx={yel.x} cy={yel.y} r={36 + 10 * mix} fill={GAS} opacity={0.9 - 0.4 * mix} />
          <rect x={blu.x - 34 - 8 * mix} y={blu.y - 30 - 8 * mix} width={68 + 16 * mix} height={60 + 16 * mix} rx={22} fill={SULF} opacity={0.9 - 0.4 * mix} />
          {mix > 0.05 && <circle cx={0} cy={0} r={20 + 50 * mix} fill="#b8ff5a" opacity={0.75 * mix} style={{ filter: "blur(6px)" }} />}
        </g>,
      );
    }
  }
  const bladeX = interpolate(t, [T_KNIFE - 0.05, T_KNIFE + 0.55], [-900, 900], { ...clamp, easing: Easing.inOut(Easing.quad) });

  const fallenOnionO = interpolate(t, [0, 0.01], [1, 1], clamp);

  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #5a2c1a 0%, #2e140c 55%, #160906 100%)", overflow: "hidden" }}>
      <Audio src={staticFile("onion-tears/narration.wav")} />
      <Audio src={staticFile("onion-tears/bed.wav")} volume={0.6} />

      {/* kitchen backdrop: soft window glow and tiles */}
      <AbsoluteFill style={{ opacity: 0.35 }}>
        <svg width={1080} height={1920}>
          {Array.from({ length: 9 }).map((_, i) => (
            <line key={i} x1={0} y1={i * 150 + 40} x2={1080} y2={i * 150 + 40} stroke="rgba(255,190,140,0.12)" strokeWidth={2} />
          ))}
          {Array.from({ length: 8 }).map((_, i) => (
            <line key={`v${i}`} x1={i * 150 + 15} y1={0} x2={i * 150 + 15} y2={1180} stroke="rgba(255,190,140,0.09)" strokeWidth={2} />
          ))}
        </svg>
      </AbsoluteFill>

      {/* ================= WORLD ================= */}
      <AbsoluteFill style={{ transform: camera, transformOrigin: "0 0" }}>
        {/* the eye */}
        <svg width={1080} height={1920} style={{ position: "absolute", overflow: "visible" }}>
          <defs>
            <radialGradient id="sclera" cx="50%" cy="45%" r="60%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="70%" stopColor={sting > 0 ? `rgb(255,${Math.round(240 - 70 * sting)},${Math.round(236 - 80 * sting)})` : "#f4ece6"} />
              <stop offset="100%" stopColor={sting > 0 ? `rgb(240,${Math.round(190 - 60 * sting)},${Math.round(180 - 60 * sting)})` : "#d9c8bd"} />
            </radialGradient>
            <radialGradient id="iris" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#2a1a0c" />
              <stop offset="35%" stopColor="#5d3a1c" />
              <stop offset="80%" stopColor="#8a5a2b" />
              <stop offset="100%" stopColor="#3d2410" />
            </radialGradient>
            <linearGradient id="skinL" x1="0" x2="1">
              <stop offset="0%" stopColor="#5e1f57" />
              <stop offset="100%" stopColor={SKIN} />
            </linearGradient>
            <linearGradient id="skinR" x1="0" x2="1">
              <stop offset="0%" stopColor={SKIN} />
              <stop offset="100%" stopColor="#5e1f57" />
            </linearGradient>
            <clipPath id="eyeClip">
              <path d={`M ${EYE_X - 190} ${EYE_Y} Q ${EYE_X} ${EYE_Y - 150} ${EYE_X + 190} ${EYE_Y} Q ${EYE_X} ${EYE_Y + 130} ${EYE_X - 190} ${EYE_Y} Z`} />
            </clipPath>
          </defs>
          {/* skin around the eye */}
          <ellipse cx={EYE_X} cy={EYE_Y} rx={290} ry={190} fill="#c98a63" opacity={0.95} />
          <ellipse cx={EYE_X} cy={EYE_Y - 30} rx={300} ry={160} fill="#d99a72" opacity={0.6} />
          {/* eyebrow */}
          <path
            d={`M ${EYE_X - 220} ${EYE_Y - 150 - 14 * sting} Q ${EYE_X} ${EYE_Y - 230 - 20 * sting} ${EYE_X + 220} ${EYE_Y - 160 + 10 * sting}`}
            stroke="#3a2214"
            strokeWidth={26}
            fill="none"
            strokeLinecap="round"
          />
          <path d={`M ${EYE_X - 190} ${EYE_Y} Q ${EYE_X} ${EYE_Y - 150} ${EYE_X + 190} ${EYE_Y} Q ${EYE_X} ${EYE_Y + 130} ${EYE_X - 190} ${EYE_Y} Z`} fill="url(#sclera)" />
          <g clipPath="url(#eyeClip)">
            {/* red veins as it stings */}
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <path
                key={i}
                d={`M ${EYE_X + (i < 3 ? -185 : 185)} ${EYE_Y - 20 + (i % 3) * 22} q ${(i < 3 ? 1 : -1) * 40} ${-10 + (i % 3) * 10} ${(i < 3 ? 1 : -1) * 75} ${(i % 2 ? 12 : -12)}`}
                stroke="#d23a3a"
                strokeWidth={4}
                fill="none"
                opacity={sting * 0.9}
              />
            ))}
            <circle cx={EYE_X + 6 * Math.sin(t * 0.8)} cy={EYE_Y - 8} r={78} fill="url(#iris)" />
            <circle cx={EYE_X + 6 * Math.sin(t * 0.8)} cy={EYE_Y - 8} r={34} fill="#0b0604" />
            <circle cx={EYE_X + 28} cy={EYE_Y - 36} r={14} fill="rgba(255,255,255,0.85)" />
            {/* tear film rising over the eye */}
            <rect x={EYE_X - 200} y={EYE_Y + 120 - 150 * Math.max(sting * 0.5, flood)} width={400} height={300} fill={TEAR} opacity={0.35 * Math.max(sting * 0.6, flood)} />
          </g>
          {/* eyelids */}
          <path
            d={`M ${EYE_X - 196} ${EYE_Y} Q ${EYE_X} ${EYE_Y - 158 + 40 * sting} ${EYE_X + 196} ${EYE_Y}`}
            stroke="#5a2e1a"
            strokeWidth={12}
            fill="none"
            strokeLinecap="round"
          />
          <path d={`M ${EYE_X - 196} ${EYE_Y} Q ${EYE_X} ${EYE_Y + 134} ${EYE_X + 196} ${EYE_Y}`} stroke="#8a4a2c" strokeWidth={7} fill="none" />
          {/* lashes */}
          {Array.from({ length: 9 }).map((_, i) => {
            const u = (i + 1) / 10;
            const x = EYE_X - 196 + 392 * u;
            const y = EYE_Y - 2 * (1 - (2 * u - 1) ** 2) * (79 - 20 * sting);
            return <line key={i} x1={x} y1={y} x2={x + (u - 0.5) * 30} y2={y - 34} stroke="#2a160c" strokeWidth={6} strokeLinecap="round" />;
          })}
          {/* tear pooling on the lower lid */}
          <ellipse cx={EYE_X} cy={EYE_Y + 66} rx={160 * Math.max(hookTear * 0.5, flood)} ry={14 * Math.max(hookTear * 0.6, flood)} fill={TEAR} opacity={0.85} />
          {/* nerve alarm */}
          {nerve > 0 &&
            [-1, 1].map((s) => (
              <g key={s} opacity={nerve}>
                <path
                  d={`M ${EYE_X + s * 150} ${EYE_Y - 40} q ${s * 80} -60 ${s * 140} -150 t ${s * 90} -120`}
                  stroke={ALARM}
                  strokeWidth={8 + 6 * alarmPulse}
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray="1600"
                  strokeDashoffset={1600 * (1 - Math.min(1, nerve * 1.4))}
                  style={{ filter: `drop-shadow(0 0 ${10 + 14 * alarmPulse}px ${ALARM})` }}
                />
              </g>
            ))}
        </svg>

        {/* first tear in the hook */}
        <div
          style={{
            position: "absolute",
            left: EYE_X + 120 - 13,
            top: hookDropY,
            width: 26,
            height: 36,
            borderRadius: "50% 50% 50% 50% / 60% 60% 40% 40%",
            background: `linear-gradient(180deg, rgba(220,250,255,0.95), ${TEAR})`,
            boxShadow: "0 0 14px rgba(111,216,255,0.8)",
            opacity: hookTear,
          }}
        />
        {drops}

        {/* cutting board */}
        <div
          style={{
            position: "absolute",
            left: 140,
            top: BOARD_Y,
            width: 780,
            height: 96,
            borderRadius: 26,
            background: "linear-gradient(180deg, #d9a35c 0%, #b9813f 55%, #8a5a26 100%)",
            boxShadow: "0 18px 40px rgba(0,0,0,0.55)",
            overflow: "hidden",
          }}
        >
          {[0, 1, 2, 3].map((i) => (
            <div key={i} style={{ position: "absolute", left: 0, right: 0, top: 18 + i * 20, height: 3, background: "rgba(110,62,20,0.35)", borderRadius: 3 }} />
          ))}
        </div>

        {/* onion */}
        <svg width={1080} height={1920} style={{ position: "absolute", overflow: "visible", opacity: fallenOnionO }}>
          <OnionHalf side={-1} dx={-70 * splitC} tilt={-9 * splitC} cutFace={splitC} />
          <OnionHalf side={1} dx={70 * splitC} tilt={9 * splitC} cutFace={splitC} />
          {/* roots */}
          {[-2, -1, 0, 1, 2].map((i) => (
            <line key={i} x1={ONION_X + i * 10} y1={ONION_Y + ONION_R * 0.97} x2={ONION_X + i * 18} y2={ONION_Y + ONION_R * 0.97 + 26} stroke="#c9a77a" strokeWidth={4} opacity={1 - splitC} />
          ))}
        </svg>

        {/* slice burst */}
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
          const a = t - T_SLICE - 0.1;
          if (a < 0 || a > 0.8) return null;
          const ang = (i / 10) * Math.PI - Math.PI;
          const d = 60 + 260 * a;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: ONION_X + Math.cos(ang) * d - 7,
                top: ONION_Y - 60 + Math.sin(ang) * d * 0.8 - 7,
                width: 14,
                height: 14,
                borderRadius: "50%",
                background: "#ffe8f8",
                opacity: 1 - a / 0.8,
              }}
            />
          );
        })}

        {/* knife */}
        <div
          style={{
            position: "absolute",
            left: ONION_X - 16,
            top: ONION_Y - ONION_R + knifeY,
            width: 32,
            height: 340,
            opacity: knifeOpacity,
          }}
        >
          <svg width={200} height={520} style={{ position: "absolute", left: -84, top: -180, overflow: "visible" }}>
            <rect x={78} y={0} width={44} height={170} rx={14} fill="#2b2b33" />
            <rect x={84} y={20} width={8} height={130} rx={4} fill="#55556a" />
            <path d="M 72 170 L 128 170 L 128 470 Q 104 520 72 470 Z" fill="url(#blade)" stroke="#9aa3b5" strokeWidth={3} />
            <defs>
              <linearGradient id="blade" x1="0" x2="1">
                <stop offset="0%" stopColor="#f2f5fb" />
                <stop offset="55%" stopColor="#c9d0dd" />
                <stop offset="100%" stopColor="#8d97aa" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* the knife resting on the board for the payoff */}
        <div style={{ position: "absolute", left: 740, top: 1120 - 30 * (1 - restKnife), width: 32, height: 340, opacity: restKnife, transform: "rotate(-90deg) scale(0.62)", transformOrigin: "16px 0px" }}>
          <svg width={200} height={520} style={{ position: "absolute", left: -84, top: -180, overflow: "visible" }}>
            <rect x={78} y={0} width={44} height={170} rx={14} fill="#2b2b33" />
            <path d="M 72 170 L 128 170 L 128 470 Q 104 520 72 470 Z" fill="#dfe5ef" stroke="#9aa3b5" strokeWidth={3} />
            <path d="M 80 190 L 92 190 L 92 440 L 80 440 Z" fill="#ffffff" opacity={0.4 + 0.6 * Math.abs(Math.sin(t * 2.5))} />
          </svg>
        </div>

        {/* rising gas */}
        {particles}
        {/* the unknown "something" in the meter line */}
        <div
          style={{
            position: "absolute",
            left: ONION_X - 45,
            top: ONION_Y - ONION_R - 90 - ghostRise * (ONION_Y - ONION_R - EYE_Y - 40),
            width: 90,
            height: 90,
            borderRadius: "50%",
            border: `5px dashed ${GAS}`,
            opacity: ghostPuff,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: FONT,
            fontWeight: 700,
            fontSize: 56,
            color: GAS,
            transform: `rotate(${t * 40}deg)`,
          }}
        >
          <span style={{ transform: `rotate(${-t * 40}deg)` }}>?</span>
        </div>

        {/* world labels */}
        <Label x={EYE_X} y={EYE_Y + 230} color={INK} o={interpolate(t, [T_NOTHING, T_NOTHING + 0.3, METER.start, METER.start + 0.3], [0, 1, 1, 0], clamp)} size={38}>
          NO CONTACT
        </Label>
        <Label x={ONION_X} y={ONION_Y - ONION_R - 70} color={INK} o={interpolate(t, [T_WHOLE - 0.2, T_WHOLE + 0.2, T_NOGAS + 0.1, T_NOGAS + 0.4], [0, 1, 1, 0], clamp)} size={38}>
          WHOLE ONION
        </Label>
        <Label x={EYE_X} y={EYE_Y + 230} color={GAS} o={interpolate(t, [T_GASW - 0.1, T_GASW + 0.3, T_HITS - 0.2, T_HITS + 0.2], [0, 1, 1, 0], clamp)} size={40}>
          NEW GAS RISING
        </Label>
        <Label x={EYE_X} y={EYE_Y - 265} color={ALARM} o={interpolate(t, [T_ALARM - 0.1, T_ALARM + 0.2, T_FLOOD + 1.2, T_FLOOD + 1.6], [0, 1, 1, 0], clamp) * (0.7 + 0.3 * alarmPulse)} size={40}>
          NERVES: ALARM!
        </Label>
        <Label x={EYE_X} y={EYE_Y + 235} color={TEAR} o={interpolate(t, [T_FLOOD, T_FLOOD + 0.3, PAYOFF.start - 0.2, PAYOFF.start + 0.1], [0, 1, 1, 0], clamp)} size={40}>
          TEARS WASH IT
        </Label>
      </AbsoluteFill>

      {/* ================= MAGNIFIER (cells) ================= */}
      {magR > 1 && (
        <div
          style={{
            position: "absolute",
            left: 580 - magR,
            top: 900 - magR,
            width: magR * 2,
            height: magR * 2,
            borderRadius: "50%",
            overflow: "hidden",
            border: magR < 900 ? `10px solid #f3e2c9` : "none",
            boxShadow: magR < 900 ? "0 0 0 6px rgba(0,0,0,0.4), 0 20px 60px rgba(0,0,0,0.6)" : "none",
            background: "radial-gradient(circle, #3b1636 0%, #24091f 100%)",
          }}
        >
          <svg width={magR * 2} height={magR * 2} style={{ position: "absolute", left: 0, top: 0 }}>
            <g transform={`translate(${magR} ${magR}) scale(${interpolate(magR, [300, 1250], [0.75, 1.15], clamp)}) rotate(${-4 + t * 0.6})`}>{cells}</g>
            {/* the knife's edge sweeping through */}
            {t > T_KNIFE - 0.1 && t < T_KNIFE + 0.8 && (
              <g transform={`translate(${magR + bladeX} ${magR + bladeX * -0.35})`}>
                <rect x={-1400} y={-24} width={2800} height={48} fill="rgba(235,240,250,0.92)" transform="rotate(-19)" />
                <rect x={-1400} y={-24} width={2800} height={10} fill="#ffffff" transform="rotate(-19)" />
              </g>
            )}
          </svg>
        </div>
      )}
      {/* magnifier labels (screen space) */}
      <Label x={540} y={1240} color={INK} o={interpolate(t, [T_NOGAS - 0.1, T_NOGAS + 0.2, CELLS.start, CELLS.start + 0.2], [0, 1, 1, 0], clamp)} size={40}>
        INSIDE: CELLS, SEALED
      </Label>
      <Label x={300} y={430} color={GAS} o={interpolate(t, [T_TWO - 0.1, T_TWO + 0.3, T_KNIFE - 0.2, T_KNIFE + 0.1], [0, 1, 1, 0], clamp)} size={42}>
        ENZYME
      </Label>
      <Label x={780} y={430} color="#9fbcff" o={interpolate(t, [T_TWO + 0.2, T_TWO + 0.5, T_KNIFE - 0.2, T_KNIFE + 0.1], [0, 1, 1, 0], clamp)} size={42}>
        SULFUR
      </Label>
      <Label x={540} y={500} color={INK} o={interpolate(t, [T_APART - 0.1, T_APART + 0.2, T_KNIFE - 0.2, T_KNIFE + 0.1], [0, 1, 1, 0], clamp)} size={40}>
        KEPT APART
      </Label>
      <Label x={540} y={430} color="#c8ff6a" o={interpolate(t, [T_MIX - 0.15, T_MIX + 0.1, TWIST.start + 0.1, TWIST.start + 0.4], [0, 1, 1, 0], clamp)} size={72}>
        THEY MIX!
      </Label>
      <Label x={540} y={1300} color="rgba(255,246,236,0.75)" o={interpolate(magR, [700, 1100], [0, 1], clamp) * interpolate(t, [T_MIX + 0.2, T_MIX + 0.5], [1, 0], clamp)} size={34}>
        SIMPLIFIED: ONE ONION CELL, ENLARGED
      </Label>

      {/* ================= HUD ================= */}
      {/* gas height ruler: board to eyes */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: rulerIn }}>
        <div style={{ position: "absolute", left: RULER_X - 9, top: RULER_TOP, width: 18, height: RULER_BOT - RULER_TOP, borderRadius: 9, background: "rgba(255,246,236,0.15)", border: "2px solid rgba(255,246,236,0.5)" }} />
        <div
          style={{
            position: "absolute",
            left: RULER_X - 9,
            top: RULER_BOT - (RULER_BOT - RULER_TOP) * gasRuler,
            width: 18,
            height: (RULER_BOT - RULER_TOP) * gasRuler,
            borderRadius: 9,
            background: t < WHOLE.start ? "repeating-linear-gradient(180deg, rgba(255,225,77,0.9) 0 14px, rgba(255,225,77,0.15) 14px 24px)" : `linear-gradient(0deg, #c8ff6a, ${GAS})`,
            boxShadow: `0 0 18px rgba(255,225,77,0.6)`,
          }}
        />
        {[0, 0.25, 0.5, 0.75, 1].map((k) => (
          <div key={k} style={{ position: "absolute", left: RULER_X + 14, top: RULER_BOT - (RULER_BOT - RULER_TOP) * k - 2, width: k % 0.5 === 0 ? 30 : 18, height: 4, background: "rgba(255,246,236,0.7)" }} />
        ))}
        <Label x={RULER_X - 40} y={RULER_TOP - 50} color={GAS} o={1} size={36} anchor="l">
          EYES
        </Label>
        <Label x={RULER_X + 52} y={(RULER_TOP + RULER_BOT) / 2} color={INK} o={interpolate(t, [T_HALF - 0.1, T_HALF + 0.3], [0, 1], clamp) * interpolate(magR, [0, 40], [1, 0], clamp) * interpolate(t, [T_HITS - 0.2, T_HITS + 0.1], [1, 0], clamp)} size={36} anchor="l">
          HALF A METRE
        </Label>
        <Label
          x={RULER_X + 52}
          y={RULER_BOT - 40}
          color={t < T_MIX ? INK : GAS}
          o={interpolate(t, [WHOLE.start, WHOLE.start + 0.3, T_GASW, T_GASW + 0.3], [0, 1, 1, 1], clamp)}
          size={36}
          anchor="l"
        >
          {t < T_MIX ? "GAS: NONE" : gasReal >= 0.99 ? "GAS: AT EYES" : "GAS: RISING"}
        </Label>
      </div>

      {/* opening title */}
      <div
        style={{
          position: "absolute",
          top: 228,
          width: "100%",
          textAlign: "center",
          fontFamily: FONT,
          fontWeight: 700,
          fontSize: 82,
          lineHeight: 1.04,
          letterSpacing: -1,
          color: INK,
          opacity: 1 - titleOut,
          transform: `translateY(${-30 * titleOut}px)`,
          textShadow: "0 6px 30px rgba(0,0,0,0.95)",
        }}
      >
        WHY ARE YOU <span style={{ color: TEAR }}>CRYING?</span>
      </div>

      {/* payoff */}
      <div style={{ position: "absolute", top: 700, left: 90, width: 900, padding: "22px 0", borderRadius: 30, background: `rgba(30,12,8,${0.8 * Math.min(1, endA)})`, textAlign: "center", fontFamily: FONT }}>
        <div style={{ fontWeight: 700, fontSize: 52, letterSpacing: 4, color: GAS, opacity: Math.min(1, endA), transform: `translateY(${20 * (1 - Math.min(1, endA))}px)`, textShadow: "0 4px 20px rgba(0,0,0,0.95)" }}>
          NEVER IN THE ONION
        </div>
        <div style={{ fontWeight: 700, fontSize: 96, lineHeight: 1.05, letterSpacing: -1, color: INK, opacity: Math.min(1, endB), transform: `scale(${0.8 + 0.2 * endB})`, textShadow: "0 6px 30px rgba(0,0,0,0.95)" }}>
          YOUR KNIFE
          <br />
          MADE IT
        </div>
      </div>

      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.45) 100%)", pointerEvents: "none" }} />
      <SeriesTag name="Why It Happens" n={14} accent={GAS} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={GAS} />
      <SeriesOutro name="Why It Happens" next={15} accent={GAS} />
    </AbsoluteFill>
  );
};
