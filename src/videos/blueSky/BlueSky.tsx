import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/blue-sky/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

// palette: open landscape at noon -> sunset; accent = sunset gold, rays coloured
const GOLD = "#ffb84d";
const BLUE = "#4fa3ff";
const REDC = "#ff4d3d";
const INK = "#fffaf0";
const DIM = "rgba(255,250,240,0.72)";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const HOOK = line("hook");
const METER = line("meter");
const NOAIR = line("noair");
const SCAT = line("scatter");
const TWIST = line("twist");
const RED = line("red");
const PAYOFF = line("payoff");
const T_WHITE = wordStart("hook", "white");
const T_BLUE = wordStart("hook", "blue");
const T_SINK = wordStart("meter", "sink");
const T_HORIZON = wordStart("meter", "horizon");
const T_TURNS_RED = wordStart("meter", "red");
const T_REMOVE = wordStart("noair", "remove");
const T_BLACK = wordStart("noair", "black");
const T_NOON = wordStart("noair", "noon");
const T_KNOCKS = wordStart("scatter", "knocks");
const T_EVERY = wordStart("scatter", "everywhere");
const T_DROPS = wordStart("twist", "drops");
const T_MORE = wordStart("twist", "more");
const T_SCATTERED = wordStart("red", "scattered");
const T_REDS = wordStart("red", "reds");
const T_BOUNCED = wordStart("payoff", "bounced");

const rnd = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const hex = (h: string) => (h.startsWith("rgb") ? h.replace(/[^0-9,]/g, "").split(",").map(Number) : [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
const mix = (a: string, b: string, k: number) => {
  const A = hex(a);
  const B = hex(b);
  const kk = Math.max(0, Math.min(1, k));
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * kk));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
};
const mix3 = (a: string, b: string, c: string, k: number) => (k < 0.5 ? mix(a, b, k * 2) : mix(b, c, (k - 0.5) * 2));

// Kasten & Young (1989) relative air mass for a sun `a` degrees above the horizon
const airmass = (a: number) => 1 / (Math.sin((a * Math.PI) / 180) + 0.50572 * Math.pow(a + 6.07995, -1.6364));
// colour of sunlight after crossing m air masses (Rayleigh optical depths at 700 / 550 / 450 nm)
const transmitted = (m: number) => {
  const r = Math.exp(-0.037 * m);
  const g = Math.exp(-0.097 * m);
  const b = Math.exp(-0.22 * m);
  const mx = Math.max(r, g, b);
  return `rgb(${Math.round((255 * r) / mx)},${Math.round((235 * g) / mx + 20 * (g / mx))},${Math.round((255 * b) / mx)})`;
};

const HORIZON = 1250;
const EYE = { x: 290, y: HORIZON - 72 };
const sunPos = (a: number) => {
  const r = (a * Math.PI) / 180;
  return { x: 560 + 300 * Math.cos(r), y: HORIZON - 820 * Math.sin(r) };
};

const Tag: React.FC<{ x: number; y: number; o: number; color?: string; size?: number; children: React.ReactNode }> = ({ x, y, o, color = INK, size = 38, children }) =>
  o <= 0.001 ? null : (
    <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", fontFamily: FONT, fontWeight: 700, fontSize: size, letterSpacing: 3, color, opacity: o, whiteSpace: "nowrap", textShadow: "0 3px 14px rgba(0,0,0,0.9)" }}>
      {children}
    </div>
  );

const RAYS = ["#7b6bff", BLUE, "#46d7c4", "#9be15d", "#ffd84d", "#ff9a3d", REDC];

export const BlueSky: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // ---- the sun's height (the meter) ----
  const sunA = interpolate(t, [0, TWIST.start, T_MORE + 0.4, T_REDS, PAYOFF.end + 2], [60, 60, 14, 0.6, -1.2], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const sun = sunPos(sunA);
  const m = airmass(Math.max(0, sunA));
  const sunset = interpolate(sunA, [0, 30, 60], [1, 0.12, 0], clamp);

  // ---- air presence ----
  const airGone = interpolate(t, [T_REMOVE, T_BLACK + 0.1], [0, 1], { ...clamp, easing: ease }) * interpolate(t, [SCAT.start - 0.25, SCAT.start + 0.35], [1, 0], { ...clamp, easing: ease });
  // the hook: sky starts white-grey and floods blue at "white"
  const flood = interpolate(t, [T_WHITE - 0.05, T_WHITE + 0.7], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const beamIn = interpolate(t, [0, 0.6], [0.05, 1], { ...clamp, easing: Easing.out(Easing.cubic) });

  // preview of the sunset during the meter line (ghost sun gliding to the horizon)
  const ghostK = interpolate(t, [T_SINK - 0.1, T_TURNS_RED + 0.1], [0, 1], { ...clamp, easing: ease });
  const ghostO = interpolate(t, [T_SINK - 0.2, T_SINK + 0.1, NOAIR.start - 0.1, NOAIR.start + 0.2], [0, 0.85, 0.85, 0], clamp);
  const ghost = sunPos(60 * (1 - ghostK));
  const ghostRed = interpolate(t, [T_TURNS_RED - 0.2, T_TURNS_RED + 0.2, NOAIR.start, NOAIR.start + 0.3], [0, 1, 1, 0], clamp);

  // sky colours
  const zenithDay = mix("#d9dde3", "#1f6fd6", flood);
  const horizonDay = mix("#eef0f2", "#9fd2ff", flood);
  let zenith = mix(zenithDay, "#1b1446", sunset);
  let horizon = mix3(horizonDay, "#ffb15c", "#ff4a2a", sunset);
  zenith = mix(zenith, "#02030a", airGone);
  horizon = mix(horizon, "#04050c", airGone);
  const midSky = mix(mix(zenith, horizon, 0.45), mix("#ff9d6a", "#a4386a", sunset), sunset * 0.5);

  // ---- scatter magnifier ----
  const lensO = interpolate(t, [SCAT.start - 0.1, SCAT.start + 0.35, T_EVERY - 0.3, T_EVERY + 0.1], [0, 1, 1, 0], { ...clamp, easing: ease });
  const lensT = t - SCAT.start;
  const convergeO = interpolate(t, [T_EVERY - 0.2, T_EVERY + 0.2, TWIST.start + 0.2, TWIST.start + 0.6], [0, 1, 1, 0], clamp);

  // ---- climax ----
  const hit = interpolate(t, [T_REDS - 0.05, T_REDS + 0.08, T_REDS + 0.7], [0, 1, 0], clamp);
  const peelO = interpolate(t, [TWIST.start + 0.3, T_MORE], [0, 1], clamp);

  // camera
  const camScale = interpolate(t, [0, HOOK.end, NOAIR.start, T_BLACK + 0.5, SCAT.start, TWIST.start, RED.end, PAYOFF.end + 2], [1.08, 1.0, 1.0, 1.06, 1.0, 1.0, 1.1, 1.14], { ...clamp, easing: ease });
  const camX = interpolate(t, [TWIST.start, RED.end], [540, 620], { ...clamp, easing: ease });
  const shake = 12 * hit;

  // HUD
  const titleOut = interpolate(t, [HOOK.end + 0.05, HOOK.end + 0.4], [0, 1], clamp);
  const hudO = interpolate(t, [METER.start - 0.1, METER.start + 0.3], [0, 1], clamp) * interpolate(t, [PAYOFF.start - 0.2, PAYOFF.start + 0.15], [1, 0], clamp) * (1 - lensO * 0.0);
  const endA = spring({ frame: frame - Math.round(PAYOFF.start * fps), fps, config: { damping: 15, stiffness: 160 } });
  const endB = spring({ frame: frame - Math.round(T_BOUNCED * fps), fps, config: { damping: 11, stiffness: 170 } });
  const blackPop = spring({ frame: frame - Math.round(T_BLACK * fps), fps, config: { damping: 10, stiffness: 180 } });

  const beamEnd = transmitted(m);
  const dayTint = (1 - airGone) * (1 - sunset);

  // ---- air molecules floating in the sky ----
  const air = Array.from({ length: 70 }, (_, k) => {
    const bx = rnd(k) * 1080;
    const by = 300 + rnd(k + 50) * 830;
    const fly = airGone * (400 + 600 * rnd(k + 9));
    return { x: bx + 14 * Math.sin(t * 0.9 + k), y: by - fly + 10 * Math.cos(t * 1.1 + k * 2), o: 1 - airGone };
  });

  return (
    <AbsoluteFill style={{ background: "#070a14", overflow: "hidden" }}>
      <Audio src={staticFile("blue-sky/narration.wav")} />
      <Audio src={staticFile("blue-sky/bed.wav")} volume={0.6} />

      <AbsoluteFill style={{ transform: `translate(${Math.sin(frame * 2.3) * shake}px, ${Math.cos(frame * 1.9) * shake}px) scale(${camScale})`, transformOrigin: `${camX}px 900px` }}>
        <svg width={1080} height={1920} style={{ position: "absolute", overflow: "visible" }}>
          <defs>
            <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={zenith} />
              <stop offset="45%" stopColor={midSky} />
              <stop offset="60%" stopColor={horizon} />
              <stop offset="100%" stopColor={horizon} />
            </linearGradient>
            <linearGradient id="preview" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ff7a3d" stopOpacity={0} />
              <stop offset="100%" stopColor="#ff4d3d" stopOpacity={1} />
            </linearGradient>
            <radialGradient id="sunGlow">
              <stop offset="0%" stopColor={mix("#ffffff", "#ff7a3d", sunset)} stopOpacity={0.9} />
              <stop offset="100%" stopColor={mix("#ffffff", "#ff3d2a", sunset)} stopOpacity={0} />
            </radialGradient>
            <linearGradient id="beam" gradientUnits="userSpaceOnUse" x1={sun.x} y1={sun.y} x2={EYE.x} y2={EYE.y}>
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="100%" stopColor={beamEnd} />
            </linearGradient>
          </defs>
          <rect x={-300} y={-300} width={1680} height={HORIZON + 300} fill="url(#sky)" />
          {/* sunset preview tint near the horizon during the meter line */}
          <rect x={-300} y={HORIZON - 520} width={1680} height={520} fill="url(#preview)" opacity={0.75 * ghostRed} />

          {/* stars when the air is gone */}
          {Array.from({ length: 90 }, (_, k) => (
            <circle key={`s${k}`} cx={rnd(k + 300) * 1080} cy={rnd(k + 400) * 1100} r={1.5 + 2.5 * rnd(k + 500)} fill="#ffffff" opacity={airGone * (0.5 + 0.5 * Math.sin(t * 3 + k))} />
          ))}

          {/* air molecules (drawn far larger than real) */}
          {air.map((p, k) =>
            p.o > 0.02 ? (
              <g key={`a${k}`} opacity={p.o * (0.35 + 0.25 * dayTint)}>
                <circle cx={p.x - 6} cy={p.y} r={6} fill="#ffffff" />
                <circle cx={p.x + 6} cy={p.y} r={6} fill="#ffffff" />
              </g>
            ) : null,
          )}

          {/* blue sparks scattering out of the beam all day (sky light) */}
          {Array.from({ length: 36 }, (_, k) => {
            const ph = (t * 0.55 + rnd(k)) % 1;
            const u = 0.15 + 0.8 * rnd(k + 20);
            const ox = sun.x + (EYE.x - sun.x) * u;
            const oy = sun.y + (EYE.y - sun.y) * u;
            const ang = rnd(k + 70) * Math.PI * 2;
            const d = 40 + 380 * ph;
            const o = flood * (1 - airGone) * Math.sin(ph * Math.PI) * (0.55 + 0.45 * peelO);
            return o > 0.02 ? <circle key={`b${k}`} cx={ox + Math.cos(ang) * d} cy={oy + Math.sin(ang) * d} r={7} fill={BLUE} opacity={o} /> : null;
          })}

          {/* the sun and the sunlight beam to your eye */}
          <circle cx={sun.x} cy={sun.y} r={190 + 60 * sunset} fill="url(#sunGlow)" opacity={0.85} />
          <line x1={sun.x} y1={sun.y} x2={sun.x + (EYE.x - sun.x) * beamIn} y2={sun.y + (EYE.y - sun.y) * beamIn} stroke="url(#beam)" strokeWidth={30} strokeLinecap="round" opacity={0.25} />
          <line x1={sun.x} y1={sun.y} x2={sun.x + (EYE.x - sun.x) * beamIn} y2={sun.y + (EYE.y - sun.y) * beamIn} stroke="url(#beam)" strokeWidth={12} strokeLinecap="round" />
          <circle cx={sun.x} cy={sun.y} r={72} fill={mix(mix("#ffffff", "#fff4d8", 1 - airGone), "#ffc27a", sunset)} stroke={mix("#ffffff", "#fff0c8", sunset)} strokeWidth={sunset * 8} />
          {/* ghost sun preview */}
          {ghostO > 0.02 && (
            <g opacity={ghostO}>
              <path d={`M ${sunPos(60).x} ${sunPos(60).y} ${Array.from({ length: 13 }, (_, i) => { const p = sunPos(60 - i * 5); return `L ${p.x} ${p.y}`; }).join(" ")}`} stroke={INK} strokeWidth={5} strokeDasharray="14 14" fill="none" />
              <circle cx={ghost.x} cy={ghost.y} r={60} fill="none" stroke={mix("#ffffff", REDC, ghostK)} strokeWidth={7} strokeDasharray="10 8" />
            </g>
          )}

          {/* converging blue arrows: blue comes at you from everywhere */}
          {convergeO > 0.02 &&
            Array.from({ length: 12 }, (_, k) => {
              const ang = Math.PI * (1.05 + 0.9 * (k / 11));
              const ph = (t * 0.9 + k * 0.13) % 1;
              const R0 = 700 - 520 * ph;
              const x = EYE.x + Math.cos(ang) * R0;
              const y = EYE.y + Math.sin(ang) * R0 * 0.95;
              const dx = Math.cos(ang) * 50;
              const dy = Math.sin(ang) * 50;
              return (
                <g key={`c${k}`} opacity={convergeO * Math.min(1, ph * 4)}>
                  <line x1={x + dx} y1={y + dy} x2={x - dx * 0.2} y2={y - dy * 0.2} stroke={BLUE} strokeWidth={12} strokeLinecap="round" />
                  <circle cx={x - dx * 0.2} cy={y - dy * 0.2} r={10} fill="#bfe0ff" />
                </g>
              );
            })}

          {/* land */}
          <path d={`M -300 ${HORIZON} L 1380 ${HORIZON} L 1380 2300 L -300 2300 Z`} fill={mix(mix("#2c5a3a", "#1a1424", sunset), "#0b0d12", airGone)} />
          <path d={`M -300 ${HORIZON + 20} Q 120 ${HORIZON - 40} 420 ${HORIZON + 10} T 1380 ${HORIZON + 30} L 1380 2300 L -300 2300 Z`} fill={mix(mix("#1f4430", "#120e1a", sunset), "#07080c", airGone)} />
          {/* distant hills */}
          <path d={`M -300 ${HORIZON} Q 200 ${HORIZON - 90} 520 ${HORIZON - 20} T 1380 ${HORIZON - 40} L 1380 ${HORIZON + 10} L -300 ${HORIZON + 10} Z`} fill={mix(mix("#3d6f52", "#2a1b30", sunset), "#0b0d12", airGone)} opacity={0.8} />
          {/* grass tufts */}
          {Array.from({ length: 26 }, (_, k) => {
            const x = rnd(k + 900) * 1080;
            const y = HORIZON + 60 + rnd(k + 950) * 560;
            return <path key={`g${k}`} d={`M ${x} ${y} l -10 -28 M ${x} ${y} l 0 -36 M ${x} ${y} l 10 -28`} stroke={mix(mix("#4f8a5c", "#3a2238", sunset), "#111318", airGone)} strokeWidth={5} strokeLinecap="round" />;
          })}
          {/* a bush */}
          <ellipse cx={110} cy={HORIZON + 6} rx={70} ry={42} fill={mix("#163a26", "#0e0a10", Math.max(sunset, airGone))} />
          {/* you: a generic standing figure looking up */}
          <g transform={`translate(${EYE.x} ${HORIZON + 4})`} fill="#0d0b12">
            <circle cx={6} cy={-82} r={18} />
            <rect x={-12} y={-64} width={30} height={46} rx={10} />
            <rect x={-10} y={-22} width={10} height={26} />
            <rect x={6} y={-22} width={10} height={26} />
            <rect x={14} y={-60} width={9} height={36} rx={4} transform="rotate(-25 18 -60)" />
          </g>
        </svg>

        {/* world labels */}
        <Tag x={EYE.x} y={HORIZON + 70} o={interpolate(t, [0.4, 0.9], [0, 1], clamp) * interpolate(t, [METER.start, METER.start + 0.3], [1, 0], clamp)} color={DIM} size={34}>
          YOU
        </Tag>
        <Tag x={sun.x - 30} y={sun.y + 120} o={interpolate(t, [0.2, 0.6], [0, 1], clamp) * interpolate(t, [T_WHITE + 0.4, T_WHITE + 0.8, HOOK.end, HOOK.end + 0.3], [1, 1, 1, 0], clamp)} color={INK} size={40}>
          WHITE LIGHT
        </Tag>
        <Tag x={sunPos(0).x - 60} y={HORIZON - 70} o={ghostO * ghostK} color={REDC} size={40}>
          SUNSET: RED
        </Tag>
        <Tag x={740} y={880} o={interpolate(t, [T_BLACK - 0.1, T_BLACK + 0.2], [0, 1], clamp) * Math.min(1, blackPop) * interpolate(t, [SCAT.start - 0.3, SCAT.start], [1, 0], clamp)} color={INK} size={54}>
          NO AIR = BLACK SKY
        </Tag>
        <Tag x={600} y={950} o={interpolate(t, [T_NOON - 0.1, T_NOON + 0.2], [0, 1], clamp) * interpolate(t, [SCAT.start - 0.3, SCAT.start], [1, 0], clamp)} color={DIM} size={36}>
          SUN STILL HIGH · LIKE ON THE MOON
        </Tag>
        <Tag x={EYE.x + 40} y={HORIZON + 70} o={convergeO} color={BLUE} size={40}>
          BLUE FROM EVERYWHERE
        </Tag>
        <Tag x={560} y={HORIZON + 140} o={interpolate(t, [0.3, 0.8], [0, 1], clamp) * interpolate(t, [METER.start, METER.start + 0.3], [1, 0], clamp)} color="rgba(255,250,240,0.6)" size={30}>
          SIMPLIFIED · MOLECULES NOT TO SCALE
        </Tag>
        <Tag x={600} y={HORIZON - 360} o={interpolate(t, [T_SCATTERED - 0.1, T_SCATTERED + 0.3], [0, 1], clamp) * interpolate(t, [PAYOFF.start - 0.2, PAYOFF.start + 0.1], [1, 0], clamp)} color={BLUE} size={36}>
          BLUE SCATTERED OFF
        </Tag>
        <Tag x={EYE.x + 70} y={HORIZON + 80} o={interpolate(t, [T_REDS - 0.1, T_REDS + 0.15], [0, 1], clamp) * interpolate(t, [PAYOFF.start, PAYOFF.start + 0.3], [1, 0], clamp)} color={REDC} size={44}>
          RED GETS THROUGH
        </Tag>
      </AbsoluteFill>

      {/* ===== scatter magnifier ===== */}
      {lensO > 0.01 && (
        <div style={{ position: "absolute", left: 120, top: 360, width: 840, height: 840, opacity: lensO, transform: `scale(${0.7 + 0.3 * lensO})`, transformOrigin: "50% 50%" }}>
          <svg width={840} height={840} style={{ position: "absolute" }}>
            <defs>
              <clipPath id="lensClip">
                <circle cx={420} cy={420} r={400} />
              </clipPath>
            </defs>
            <circle cx={420} cy={420} r={412} fill="#0a1430" stroke={INK} strokeWidth={8} />
            <g clipPath="url(#lensClip)">
              {/* air molecules */}
              {[[300, 300], [520, 250], [420, 470], [640, 420], [250, 560], [560, 640], [700, 600], [180, 380]].map(([x, y], k) => (
                <g key={k}>
                  <circle cx={x - 15} cy={y} r={17} fill="#e9eef8" />
                  <circle cx={x + 15} cy={y} r={17} fill="#e9eef8" />
                </g>
              ))}
              {/* rays: red/orange/yellow sail straight through, blue bounces off in every direction */}
              {RAYS.map((c, k) => {
                const y = 330 + k * 30;
                const isBlue = k <= 2;
                return <line key={`r${k}`} x1={0} y1={y} x2={840} y2={y} stroke={c} strokeWidth={6} opacity={isBlue ? 0.35 : 0.85} />;
              })}
              {/* photons */}
              {Array.from({ length: 42 }, (_, k) => {
                const colorIdx = k % RAYS.length;
                const isBlue = colorIdx <= 2;
                const ph = (lensT * 0.55 + rnd(k)) % 1;
                const y0 = 330 + colorIdx * 30;
                const kick = 0.25 + 0.4 * rnd(k + 5);
                let x = ph * 900 - 30;
                let y = y0;
                if (isBlue && ph > kick) {
                  const ang = rnd(k + 9) * Math.PI * 2;
                  const d = (ph - kick) * 900;
                  x = kick * 900 - 30 + Math.cos(ang) * d;
                  y = y0 + Math.sin(ang) * d;
                }
                return <circle key={`p${k}`} cx={x} cy={y} r={isBlue ? 13 : 11} fill={RAYS[colorIdx]} />;
              })}
            </g>
          </svg>
          <div style={{ position: "absolute", top: 80, width: "100%", textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 38, letterSpacing: 3, color: INK, textShadow: "0 3px 12px #000" }}>AIR MOLECULES</div>
          <div style={{ position: "absolute", top: 650, width: "100%", textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 36, letterSpacing: 2, color: DIM, textShadow: "0 3px 12px #000" }}>
            <span style={{ color: BLUE }}>BLUE BOUNCES</span> · <span style={{ color: "#ff9a3d" }}>RED SAILS ON</span>
          </div>
        </div>
      )}

      <AbsoluteFill style={{ background: REDC, opacity: 0.2 * hit }} />

      {/* ===== HUD ===== */}
      <div style={{ position: "absolute", top: 225, left: 40, right: 40, padding: "14px 0 18px", borderRadius: 30, background: "rgba(8,16,40,0.55)", textAlign: "center", fontFamily: FONT, fontWeight: 700, lineHeight: 1.1, letterSpacing: -1, color: INK, opacity: 1 - titleOut, transform: `translateY(${-30 * titleOut}px)`, textShadow: "0 6px 30px rgba(0,0,0,0.85)" }}>
        <span style={{ fontSize: 74, color: "#ffffff" }}>SUNLIGHT IS WHITE.</span>
        <br />
        <span style={{ fontSize: 74, color: t > T_BLUE - 0.1 ? "#8cc8ff" : INK }}>SO WHY IS THE SKY BLUE?</span>
      </div>

      {/* sun height meter + scattering bars */}
      <div style={{ position: "absolute", top: 140, left: 120, right: 120, padding: "10px 0 14px", borderRadius: 30, background: "rgba(8,14,34,0.5)", textAlign: "center", fontFamily: FONT, opacity: hudO, textShadow: "0 4px 18px rgba(0,0,0,0.7)" }}>
        {lensO < 0.5 ? (
          <>
            <div style={{ fontWeight: 500, fontSize: 34, letterSpacing: 6, color: DIM }}>SUN ABOVE THE HORIZON</div>
            <div style={{ fontWeight: 700, fontSize: 120, lineHeight: 1.0, letterSpacing: -3, color: sunset > 0.6 ? REDC : INK, fontVariantNumeric: "tabular-nums" }}>{Math.max(0, Math.round(sunA))}°</div>
            <div style={{ position: "relative", margin: "6px auto 0", width: 640, height: 28, borderRadius: 14, background: "rgba(0,0,0,0.3)" }}>
              <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${Math.max(2, (Math.max(0, sunA) / 60) * 100)}%`, borderRadius: 14, background: mix("#ffe9a8", REDC, sunset) }} />
              <div style={{ position: "absolute", left: -4, top: -12, width: 8, height: 52, background: REDC }} />
            </div>
            <div style={{ marginTop: 8, fontWeight: 700, fontSize: 34, color: t > T_HORIZON - 0.1 ? GOLD : "transparent" }}>
              0° = SUNSET · {t > TWIST.start ? `AIR CROSSED ×${m < 10 ? m.toFixed(1) : Math.round(m)}` : "SKY TURNS RED"}
            </div>
          </>
        ) : (
          <>
            <div style={{ fontWeight: 500, fontSize: 34, letterSpacing: 6, color: DIM }}>HOW MUCH AIR SCATTERS IT</div>
            {[
              { name: "BLUE", c: BLUE, v: 1 },
              { name: "RED", c: REDC, v: 1 / 5.9 },
            ].map((b, k) => (
              <div key={k} style={{ display: "flex", alignItems: "center", justifyContent: "center", marginTop: 12 }}>
                <div style={{ width: 130, textAlign: "right", fontWeight: 700, fontSize: 40, color: b.c, marginRight: 18 }}>{b.name}</div>
                <div style={{ width: 560, height: 40, background: "rgba(0,0,0,0.3)", borderRadius: 20 }}>
                  <div style={{ width: `${100 * b.v * interpolate(t, [T_KNOCKS - 0.2, T_KNOCKS + 0.6], [0.05, 1], clamp)}%`, height: 40, borderRadius: 20, background: b.c }} />
                </div>
              </div>
            ))}
            <div style={{ marginTop: 10, fontWeight: 700, fontSize: 36, color: INK }}>BLUE: ABOUT 6× MORE</div>
          </>
        )}
      </div>

      {/* payoff */}
      <div style={{ position: "absolute", top: 210, width: "100%", textAlign: "center", fontFamily: FONT, textShadow: "0 6px 30px rgba(0,0,0,0.8)" }}>
        <div style={{ fontWeight: 700, fontSize: 70, letterSpacing: 2, color: INK, opacity: Math.min(1, endA), transform: `translateY(${24 * (1 - Math.min(1, endA))}px)` }}>THE SKY IS SUNLIGHT</div>
        <div style={{ fontWeight: 700, fontSize: 96, lineHeight: 1.05, color: GOLD, opacity: Math.min(1, endB), transform: `scale(${0.8 + 0.2 * Math.min(1, endB)})` }}>BOUNCED OFF AIR</div>
      </div>

      <SeriesTag name="Why It Happens" n={13} accent={GOLD} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={GOLD} />
      <SeriesOutro name="Why It Happens" next={14} accent={GOLD} />
    </AbsoluteFill>
  );
};
