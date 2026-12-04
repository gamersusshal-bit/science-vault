import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/recorded-voice/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

// palette: warm charcoal-brown studio, mint = through the air, peach = through the bone
const MINT = "#6ff0d0";
const PEACH = "#ff9a62";
const INK = "#fff4ec";
const DIM = "rgba(255,244,236,0.68)";
const SKIN = "#5a3a2c";
const SKIN_EDGE = "#c98b6b";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const HOOK = line("hook");
const PATHS = line("paths");
const PLUG = line("plug");
const SKULL = line("skull");
const TWIST = line("twist");
const MIC = line("mic");
const PAYOFF = line("payoff");
const T_REC = wordStart("hook", "recording");
const T_WRONG = wordStart("hook", "wrong");
const T_TWO = wordStart("paths", "two");
const T_MICRO = wordStart("paths", "microphone");
const T_ONLY = wordStart("paths", "only");
const T_PLUG = wordStart("plug", "plug");
const T_HUM = wordStart("plug", "hum");
const T_LOUDER = wordStart("plug", "louder");
const T_VIB = wordStart("skull", "vibrations");
const T_SKULLW = wordStart("skull", "skull");
const T_INNER = wordStart("skull", "inner");
const T_STRANGE = wordStart("twist", "strange");
const T_BONE = wordStart("twist", "bone");
const T_HIGH = wordStart("twist", "high");
const T_DEEPER = wordStart("twist", "deeper");
const T_AIR = wordStart("mic", "air");
const T_EVERY = wordStart("mic", "everyone");
const T_MISSING = wordStart("payoff", "missing");

const rnd = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

const Tag: React.FC<{ x: number; y: number; o: number; color?: string; size?: number; children: React.ReactNode }> = ({
  x,
  y,
  o,
  color = INK,
  size = 38,
  children,
}) =>
  o <= 0.001 ? null : (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: "translate(-50%, -50%)",
        fontFamily: FONT,
        fontWeight: 700,
        fontSize: size,
        letterSpacing: 3,
        color,
        opacity: o,
        whiteSpace: "nowrap",
        textShadow: "0 3px 14px rgba(0,0,0,0.95)",
      }}
    >
      {children}
    </div>
  );

// ---------- geometry of the invented head (facing left) ----------
const HEAD =
  "M 640 520 C 800 520 865 640 855 780 C 850 880 822 950 772 1000 L 765 1150 L 560 1150 L 566 1040 " +
  "C 520 1030 482 1010 472 982 C 457 966 456 946 469 936 C 456 926 451 916 463 905 C 451 896 449 886 463 878 " +
  "L 451 860 C 420 850 410 835 430 818 L 456 760 C 450 722 455 690 463 670 C 482 572 552 520 640 520 Z";
const SKULL_LINE =
  "M 640 548 C 780 548 832 650 826 772 C 822 852 800 910 760 950 C 720 985 660 1000 600 990 C 545 980 505 955 496 920 " +
  "L 490 860 C 476 840 480 820 492 800 L 488 740 C 490 640 550 548 640 548 Z";
const MOUTH = { x: 452, y: 892 };
const EAR = { x: 735, y: 800 };
const COCHLEA = { x: 676, y: 806 };
const THROAT = { x: 600, y: 1050 };
const AIR_PATH = "M 440 885 C 250 820 300 430 600 440 C 830 450 905 650 760 792";
const BONE_PATH = `M ${THROAT.x} ${THROAT.y} C 630 980 640 900 ${COCHLEA.x} ${COCHLEA.y}`;
const MIC_PATH = "M 440 905 C 360 920 300 950 270 985";
const PHONE = { x: 250, y: 1120 };

const Phone: React.FC<{ t: number; glow: number; playing: number; label: number; thin: number }> = ({ t, glow, playing, label, thin }) => (
  <g transform={`translate(${PHONE.x} ${PHONE.y}) rotate(-8)`}>
    <rect x={-95} y={-170} width={190} height={340} rx={30} fill="#1b1310" stroke={MINT} strokeWidth={5} opacity={0.95} />
    <rect x={-80} y={-150} width={160} height={300} rx={18} fill="#0f2a26" />
    <rect x={-95} y={-170} width={190} height={340} rx={30} fill="none" stroke={MINT} strokeWidth={14} opacity={0.25 * glow} />
    {/* waveform of the recording */}
    {Array.from({ length: 13 }, (_, k) => {
      const hgt = playing * (10 + 70 * Math.abs(Math.sin(t * (6 + thin * 6) + k * (0.9 + thin * 0.6))) * (0.5 + 0.5 * rnd(k + Math.floor(t * 8))));
      return <rect key={k} x={-66 + k * 11} y={-10 - hgt / 2} width={6} height={hgt + 4} rx={3} fill={MINT} />;
    })}
    {/* record dot */}
    <circle cx={0} cy={110} r={18} fill="#ff5b5b" opacity={0.6 + 0.4 * Math.sin(t * 6)} />
    <text x={0} y={-112} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={34} fill={MINT} opacity={label}>
      MIC
    </text>
  </g>
);

// moving dots along a path, via SVG animateMotion is not frame-accurate; use dashoffset instead
const FlowPath: React.FC<{ d: string; color: string; o: number; t: number; speed?: number; width?: number; dash?: string }> = ({
  d,
  color,
  o,
  t,
  speed = 220,
  width = 10,
  dash = "4 34",
}) =>
  o <= 0.001 ? null : (
    <g opacity={o}>
      <path d={d} stroke={color} strokeWidth={width + 18} fill="none" opacity={0.12} strokeLinecap="round" />
      <path d={d} stroke={color} strokeWidth={width} fill="none" strokeLinecap="round" strokeDasharray={dash} strokeDashoffset={-t * speed} />
    </g>
  );

// ---------- frequency bars: what you hear ----------
const NB = 10;
const Bars: React.FC<{ air: (i: number) => number; bone: (i: number) => number; t: number }> = ({ air, bone, t }) => {
  const x0 = 540 - (NB * 70) / 2;
  return (
    <svg width={1080} height={480} style={{ position: "absolute", top: 180, left: 0, overflow: "visible" }}>
      <rect x={x0 - 30} y={20} width={NB * 70 + 60} height={250} rx={22} fill="rgba(20,12,9,0.75)" stroke="rgba(255,244,236,0.18)" strokeWidth={3} />
      {Array.from({ length: NB }, (_, i) => {
        const wob = 0.9 + 0.1 * Math.sin(t * 9 + i * 1.3);
        const a = 95 * air(i) * wob;
        const b = 110 * bone(i) * wob;
        const x = x0 + i * 70 + 10;
        const base = 250;
        return (
          <g key={i}>
            <rect x={x} y={base - a} width={50} height={a} rx={8} fill={MINT} />
            <rect x={x} y={base - a - b - 4} width={50} height={b} rx={8} fill={PEACH} opacity={b > 1 ? 1 : 0} />
          </g>
        );
      })}
      <text x={x0} y={312} fontFamily={FONT} fontWeight={700} fontSize={34} fill={DIM}>
        DEEP
      </text>
      <text x={x0 + NB * 70} y={312} textAnchor="end" fontFamily={FONT} fontWeight={700} fontSize={34} fill={DIM}>
        HIGH
      </text>
    </svg>
  );
};

export const RecordedVoice: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // ---- hook: the phone plays back from frame 0 ----
  const playing = interpolate(t, [0, 0.25], [0.3, 1], clamp) * (t < PAYOFF.end + 2 ? 1 : 1);
  const cringe = spring({ frame: frame - Math.round(T_WRONG * fps), fps, config: { damping: 9, stiffness: 160 } });
  const phoneRings = t < PATHS.start ? 1 : interpolate(t, [MIC.start, MIC.start + 0.3], [0, 1], clamp);

  // ---- paths ----
  const airO = interpolate(t, [PATHS.start + 0.3, T_TWO], [0, 1], clamp);
  const boneO = interpolate(t, [T_TWO - 0.1, T_TWO + 0.3], [0, 1], clamp);
  const micO = interpolate(t, [T_MICRO, T_MICRO + 0.3], [0, 1], clamp) * interpolate(t, [PLUG.start - 0.2, PLUG.start + 0.2], [1, 0], clamp);
  const boneFailO = interpolate(t, [T_ONLY - 0.1, T_ONLY + 0.2], [0, 1], clamp) * interpolate(t, [PLUG.start - 0.2, PLUG.start + 0.2], [1, 0], clamp);

  // ---- plug ----
  const plugIn = interpolate(t, [T_PLUG, T_PLUG + 0.35], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) }) * interpolate(t, [SKULL.start - 0.2, SKULL.start + 0.2], [1, 0], clamp);
  const airBlocked = plugIn;
  const hum = interpolate(t, [T_HUM, T_HUM + 0.2], [0, 1], clamp) * interpolate(t, [SKULL.start - 0.1, SKULL.start + 0.3], [1, 0.0], clamp);
  const louder = interpolate(t, [T_LOUDER - 0.1, T_LOUDER + 0.35], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) }) * interpolate(t, [SKULL.start - 0.1, SKULL.start + 0.3], [1, 0], clamp);
  const boom = Math.exp(-Math.max(0, t - T_LOUDER) * 3) * (t >= T_LOUDER ? 1 : 0) * (t < SKULL.start ? 1 : 0);

  // ---- skull: zoom into the bone path ----
  const zoomIn = interpolate(t, [SKULL.start - 0.2, SKULL.start + 0.6], [0, 1], { ...clamp, easing: ease }) * interpolate(t, [TWIST.start - 0.2, TWIST.start + 0.5], [1, 0], { ...clamp, easing: ease });
  const skullO = interpolate(t, [T_SKULLW - 0.3, T_SKULLW + 0.2], [0, 1], clamp) * interpolate(t, [MIC.start - 0.2, MIC.start + 0.3], [1, 0.25], clamp);
  const vibrate = interpolate(t, [T_VIB, T_VIB + 0.3], [0, 1], clamp);
  const innerLit = interpolate(t, [T_INNER - 0.1, T_INNER + 0.3], [0, 1], clamp);

  // ---- twist: bars ----
  const barsO = interpolate(t, [TWIST.start + 0.2, T_STRANGE + 0.2], [0, 1], clamp) * interpolate(t, [PAYOFF.start - 0.3, PAYOFF.start + 0.1], [1, 0], clamp);
  const muffle = interpolate(t, [T_HIGH - 0.1, T_HIGH + 0.6], [0, 1], { ...clamp, easing: ease });
  const drain = interpolate(t, [T_AIR - 0.15, T_AIR + 0.35], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const airLevel = (i: number) => 0.35 + 0.45 * Math.sin((i + 1.2) * 0.42);
  const boneLevel = (i: number) => {
    const flat = 0.55;
    const lp = 0.9 * Math.max(0, 1 - i / 6.5);
    return (flat + (lp - flat) * muffle) * (1 - drain) * interpolate(t, [T_BONE - 0.3, T_BONE + 0.2], [0, 1], clamp);
  };

  // ---- mic: climax ----
  const hit = interpolate(t, [T_AIR - 0.05, T_AIR + 0.08, T_AIR + 0.5], [0, 1, 0], clamp);
  const boneCut = interpolate(t, [T_AIR - 0.1, T_AIR + 0.25], [0, 1], clamp);
  const listeners = interpolate(t, [T_EVERY - 0.2, T_EVERY + 0.3], [0, 1], clamp) * interpolate(t, [PAYOFF.start + 0.3, PAYOFF.start + 0.8], [1, 0.4], clamp);
  const pullOut = interpolate(t, [MIC.start - 0.2, MIC.start + 0.8], [0, 1], { ...clamp, easing: ease });

  const drift = interpolate(t, [0, HOOK.end, PATHS.end, PLUG.start + 0.5, TWIST.start + 0.4, TWIST.end, MIC.start + 0.8], [1.0, 1.1, 1.16, 1.04, 0.96, 1.08, 0.94], { ...clamp, easing: ease });
  const camScale = drift * (1 - zoomIn) + 1.38 * zoomIn + 0.04 * boom;
  const camOX = 540 + (640 - 540) * zoomIn;
  const camOY = 860 + (960 - 860) * zoomIn;
  const phonePop = 0.72 + 0.28 * spring({ frame, fps, config: { damping: 8, stiffness: 140 } });
  const shock = interpolate(t, [T_REC - 0.05, T_REC + 0.9], [0, 1], clamp);
  const cringeRot = t > T_WRONG ? 3.5 * Math.sin((t - T_WRONG) * 22) * Math.exp(-(t - T_WRONG) * 3.5) : 0;
  const lambda = interpolate(t, [T_HIGH - 0.2, T_DEEPER + 0.4], [34, 120], { ...clamp, easing: ease });
  const waveO = barsO * (1 - drain);
  const shake = 14 * hit + 10 * boom;

  // ---- head HUD (top) ----
  const titleOut = interpolate(t, [HOOK.end + 0.05, HOOK.end + 0.4], [0, 1], clamp);
  const countO = interpolate(t, [PATHS.start - 0.1, PATHS.start + 0.3], [0, 1], clamp) * interpolate(t, [SKULL.start - 0.3, SKULL.start], [1, 0], clamp);
  const loudO = interpolate(t, [T_HUM - 0.1, T_HUM + 0.2], [0, 1], clamp) * interpolate(t, [SKULL.start - 0.3, SKULL.start], [1, 0], clamp);
  const skullHud = interpolate(t, [SKULL.start, SKULL.start + 0.3], [0, 1], clamp) * interpolate(t, [TWIST.start - 0.1, TWIST.start + 0.2], [1, 0], clamp);
  const endA = spring({ frame: frame - Math.round(PAYOFF.start * fps), fps, config: { damping: 15, stiffness: 160 } });
  const endB = spring({ frame: frame - Math.round(T_MISSING * fps), fps, config: { damping: 11, stiffness: 170 } });

  // sound rings from the mouth (the voice) and the phone
  const ringsFrom = (cx: number, cy: number, color: string, o: number, n = 4, period = 0.9, maxR = 260, seed = 0) =>
    o <= 0.001
      ? null
      : Array.from({ length: n }, (_, k) => {
          const ph = ((t + seed) / period + k / n) % 1;
          return <circle key={`${cx}-${k}`} cx={cx} cy={cy} r={30 + maxR * ph} fill="none" stroke={color} strokeWidth={6} opacity={o * (1 - ph) * 0.8} />;
        });

  const speaking = t > PATHS.start - 0.1 && t < PAYOFF.start;

  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 46%, #3a251b 0%, #1d130e 58%, #0d0806 100%)", overflow: "hidden" }}>
      <Audio src={staticFile("recorded-voice/narration.wav")} />
      <Audio src={staticFile("recorded-voice/bed.wav")} volume={0.6} />

      {/* studio foam wedges in the background */}
      <svg width={1080} height={1920} style={{ position: "absolute", opacity: 0.16 }}>
        {Array.from({ length: 11 }, (_, r) =>
          Array.from({ length: 7 }, (_, c) => {
            const x = c * 170 + (r % 2) * 85 - 40;
            const y = r * 175 + 40;
            return <path key={`${r}-${c}`} d={`M ${x} ${y + 150} L ${x + 75} ${y} L ${x + 150} ${y + 150} Z`} fill="none" stroke={PEACH} strokeWidth={3} />;
          }),
        )}
      </svg>

      {/* ===== WORLD ===== */}
      <AbsoluteFill
        style={{
          transform: `translate(${Math.sin(frame * 2.1) * shake}px, ${Math.cos(frame * 1.7) * shake}px) scale(${camScale}) rotate(${cringeRot}deg)`,
          transformOrigin: `${camOX}px ${camOY}px`,
        }}
      >
        <svg width={1080} height={1920} style={{ position: "absolute", overflow: "visible" }}>
          <defs>
            <clipPath id="headClip">
              <path d={HEAD} />
            </clipPath>
            <radialGradient id="boneGlow">
              <stop offset="0%" stopColor={PEACH} stopOpacity={0.9} />
              <stop offset="100%" stopColor={PEACH} stopOpacity={0} />
            </radialGradient>
          </defs>

          {/* listeners: everyone else hears only the air */}
          {listeners > 0.01 &&
            [
              { x: 150, y: 560 },
              { x: 930, y: 520 },
              { x: 930, y: 1000 },
            ].map((p, k) => (
              <g key={k} opacity={listeners} transform={`translate(${p.x} ${p.y}) scale(${0.85 + 0.15 * listeners})`}>
                <circle cx={0} cy={-40} r={46} fill="#2b1d17" stroke={MINT} strokeWidth={5} />
                <path d="M -80 70 C -80 10 80 10 80 70" fill="#2b1d17" stroke={MINT} strokeWidth={5} />
                <circle cx={0} cy={-40} r={70 + 30 * ((t * 1.4 + k / 3) % 1)} fill="none" stroke={MINT} strokeWidth={4} opacity={0.6 * (1 - ((t * 1.4 + k / 3) % 1))} />
              </g>
            ))}

          {/* phone rings (playback) */}
          {ringsFrom(PHONE.x + 20, PHONE.y - 60, MINT, phoneRings * 0.9, 4, 0.8, 300)}

          {/* the head */}
          <path d={HEAD} fill={SKIN} stroke={SKIN_EDGE} strokeWidth={6} />
          <g clipPath="url(#headClip)">
            {/* skull, drawn inside the head */}
            <path d={SKULL_LINE} fill="none" stroke="#f3dcc6" strokeWidth={22} opacity={0.15 + 0.6 * skullO} />
            <path d={SKULL_LINE} fill="none" stroke={PEACH} strokeWidth={8} opacity={skullO * vibrate * (0.4 + 0.4 * Math.sin(t * 30))} />
            {/* glow from the bone path */}
            {waveO > 0.01 && (
              <path
                d={"M 470 655 " + Array.from({ length: 60 }, (_, i) => { const x = 470 + i * 7; return `L ${x} ${655 + 30 * Math.sin((x - t * 160) / (lambda / (2 * Math.PI)))}`; }).join(" ")}
                stroke={PEACH}
                strokeWidth={9}
                fill="none"
                opacity={waveO}
              />
            )}
            <circle cx={THROAT.x} cy={THROAT.y - 40} r={150 + 120 * louder} fill="url(#boneGlow)" opacity={0.35 * boneO + 0.5 * louder + 0.3 * vibrate * (1 - boneCut)} />
          </g>
          {/* ear */}
          <ellipse cx={EAR.x} cy={EAR.y} rx={32} ry={58} fill="#6b4535" stroke={SKIN_EDGE} strokeWidth={5} />
          <ellipse cx={EAR.x - 4} cy={EAR.y + 6} rx={12} ry={22} fill="#2a1913" />
          {/* eye and brow: the cringe */}
          <ellipse cx={505} cy={742 + 4 * cringe} rx={14} ry={Math.max(3, 14 - 9 * Math.min(1, cringe) * (t < PATHS.start ? 1 : 0))} fill={INK} />
          <path d={`M 480 ${712 - 8 * Math.min(1, cringe) * (t < PATHS.start ? 1 : 0)} L 535 ${706 + 10 * Math.min(1, cringe) * (t < PATHS.start ? 1 : 0)}`} stroke={INK} strokeWidth={7} strokeLinecap="round" />
          {/* mouth moving while speaking */}
          <ellipse cx={MOUTH.x + 8} cy={MOUTH.y} rx={10} ry={speaking ? 4 + 7 * Math.abs(Math.sin(t * 13)) : 3} fill="#1a0f0b" />
          {/* cochlea (inner ear) */}
          <g opacity={0.35 + 0.65 * Math.max(innerLit, boneO * 0.4)} transform={`translate(${COCHLEA.x} ${COCHLEA.y})`}>
            <path d="M 0 0 m -4 0 a 4 4 0 1 1 8 0 a 10 10 0 1 1 -20 0 a 16 16 0 1 1 32 0 a 22 22 0 1 1 -44 0" fill="none" stroke={innerLit > 0.2 ? PEACH : "#e8c9b5"} strokeWidth={6} strokeLinecap="round" />
            <circle r={52} fill={PEACH} opacity={0.25 * innerLit * (0.6 + 0.4 * Math.sin(t * 20))} />
          </g>
          {/* voice box */}
          <circle cx={THROAT.x} cy={THROAT.y} r={16} fill={PEACH} opacity={0.5 + 0.5 * boneO} />

          {/* air path: out of the mouth, around through the air, into the ear */}
          <FlowPath d={AIR_PATH} color={MINT} o={airO * (1 - 0.85 * airBlocked) * (1 - zoomIn) * (1 - 0.75 * barsO)} t={t} />
          {/* bone path: through the skull straight to the inner ear */}
          <FlowPath d={BONE_PATH} color={PEACH} o={boneO * (1 - boneCut)} t={t} speed={280} width={12 + 8 * louder} dash="6 22" />
          {/* skull vibration ripples */}
          {vibrate > 0.01 &&
            boneCut < 0.99 &&
            Array.from({ length: 5 }, (_, k) => {
              const ph = (t * 1.6 + k / 5) % 1;
              const p = { x: THROAT.x + (COCHLEA.x - THROAT.x) * ph, y: THROAT.y + (COCHLEA.y - THROAT.y) * ph };
              return <circle key={k} cx={p.x} cy={p.y} r={20 + 40 * Math.sin(ph * Math.PI)} fill="none" stroke={PEACH} strokeWidth={5} opacity={vibrate * (1 - boneCut) * Math.sin(ph * Math.PI)} />;
            })}
          {/* broken bone path at the climax */}
          {boneCut > 0.01 &&
            boneCut < 1 &&
            Array.from({ length: 12 }, (_, k) => {
              const a = rnd(k) * Math.PI * 2;
              const r = 40 + 200 * boneCut;
              return <circle key={k} cx={640 + Math.cos(a) * r} cy={930 + Math.sin(a) * r} r={9 * (1 - boneCut)} fill={PEACH} />;
            })}

          {/* the mic catches the air only */}
          <FlowPath d={MIC_PATH} color={MINT} o={Math.max(micO, interpolate(t, [MIC.start, MIC.start + 0.3], [0, 1], clamp))} t={t} />
          {boneFailO > 0.01 && (
            <g opacity={boneFailO}>
              <path d={`M ${THROAT.x - 20} ${THROAT.y} C 480 1080 380 1100 330 1080`} stroke={PEACH} strokeWidth={8} fill="none" strokeDasharray="10 16" opacity={0.6} />
              <path d="M 330 1040 l 50 50 M 380 1040 l -50 50" stroke={PEACH} strokeWidth={12} strokeLinecap="round" />
            </g>
          )}

          {/* voice rings while speaking */}
          {ringsFrom(MOUTH.x - 20, MOUTH.y, MINT, (speaking ? 0.5 : 0) * airO * (1 - airBlocked), 3, 1.0, 160, 0.3)}
          {/* the hum booming inside the head when the ear is plugged */}
          {ringsFrom(THROAT.x + 20, 900, PEACH, hum * (0.5 + 0.5 * louder), 4, 0.7, 120 + 220 * louder, 0.1)}

          {/* earplug */}
          {plugIn > 0.01 && (
            <g transform={`translate(${EAR.x + 170 * (1 - plugIn)} ${EAR.y + 6})`}>
              <rect x={-14} y={-24} width={70} height={48} rx={22} fill="#ffd24a" stroke="#3a2a10" strokeWidth={4} />
            </g>
          )}
          {airBlocked > 0.3 && (
            <path d={`M ${EAR.x + 30} ${EAR.y - 110} l 60 60 M ${EAR.x + 90} ${EAR.y - 110} l -60 60`} stroke={MINT} strokeWidth={12} strokeLinecap="round" opacity={airBlocked * (1 - zoomIn)} />
          )}

          <circle cx={PHONE.x} cy={PHONE.y - 40} r={80 + 760 * shock} fill="none" stroke={MINT} strokeWidth={16 * (1 - shock) + 2} opacity={(1 - shock) * (shock > 0 ? 0.9 : 0)} />
          <g opacity={1 - zoomIn} transform={`translate(${PHONE.x} ${PHONE.y}) scale(${phonePop}) translate(${-PHONE.x} ${-PHONE.y})`}><Phone t={t} glow={phoneRings} playing={playing} label={micO + interpolate(t, [MIC.start, MIC.start + 0.3], [0, 1], clamp)} thin={drain} /></g>
          {/* flash at the climax */}
          <circle cx={PHONE.x} cy={PHONE.y - 40} r={60 + 500 * hit} fill={MINT} opacity={0.35 * hit} />
        </svg>

        {/* world labels */}
        <Tag x={185} y={610} o={airO * (1 - airBlocked) * (1 - zoomIn) * (t < TWIST.start ? 1 : 0)} color={MINT} size={40}>
          1 · AIR
        </Tag>
        <Tag x={640} y={1225} o={boneO * (1 - zoomIn) * (1 - boneCut) * (1 - barsO * 0.0)} color={PEACH} size={40}>
          2 · THROUGH THE BONE
        </Tag>
        <Tag x={EAR.x + 60} y={EAR.y - 150} o={plugIn * (1 - zoomIn)} color="#ffd24a" size={38}>
          PLUGGED
        </Tag>
        <Tag x={640} y={1210} o={skullO * zoomIn} color={INK} size={34}>
          SKULL
        </Tag>
        <Tag x={COCHLEA.x} y={COCHLEA.y - 95} o={innerLit * zoomIn} color={PEACH} size={34}>
          INNER EAR
        </Tag>
        <Tag x={PHONE.x + 30} y={PHONE.y - 260} o={interpolate(t, [T_AIR, T_AIR + 0.3], [0, 1], clamp) * (1 - interpolate(t, [PAYOFF.start, PAYOFF.start + 0.3], [0, 1], clamp))} color={MINT} size={40}>
          AIR ONLY
        </Tag>
        <Tag x={150} y={690} o={listeners * (1 - interpolate(t, [PAYOFF.start - 0.2, PAYOFF.start + 0.2], [0, 1], clamp))} color={MINT} size={34}>
          EVERYONE
        </Tag>
      </AbsoluteFill>

      {/* ===== HUD ===== */}
      <div
        style={{
          position: "absolute",
          top: 228,
          width: "100%",
          textAlign: "center",
          fontFamily: FONT,
          fontWeight: 700,
          lineHeight: 1.1,
          letterSpacing: -1,
          color: INK,
          opacity: 1 - titleOut,
          transform: `translateY(${-30 * titleOut}px)`,
          textShadow: "0 6px 30px rgba(0,0,0,0.9)",
        }}
      >
        <span style={{ fontSize: 66 }}>{t < T_REC ? "THIS IS YOUR VOICE" : "YOUR VOICE, RECORDED."}</span>
        <br />
        <span style={{ fontSize: 68, color: PEACH }}>WHY DOES IT SOUND WRONG?</span>
      </div>

      {/* path counter */}
      <div style={{ position: "absolute", top: 228, width: "100%", textAlign: "center", fontFamily: FONT, opacity: countO }}>
        <div style={{ fontWeight: 500, fontSize: 34, letterSpacing: 6, color: DIM }}>{t < T_MICRO ? "PATHS INTO YOUR EARS" : t < PLUG.start ? "PATHS INTO THE MIC" : "EARS PLUGGED · PATHS IN"}</div>
        <div style={{ fontWeight: 700, fontSize: 150, lineHeight: 1.0, color: t < T_ONLY ? INK : t < PLUG.start ? MINT : PEACH, fontVariantNumeric: "tabular-nums" }}>{t < T_TWO ? (airO > 0.5 ? 1 : 0) : t < T_ONLY ? 2 : 1}</div>
        <div style={{ display: "flex", justifyContent: "center", gap: 24, marginTop: 4 }}>
          <div style={{ padding: "6px 26px", borderRadius: 30, background: t < PLUG.start ? MINT : "rgba(111,240,208,0.22)", color: t < PLUG.start ? "#10201c" : MINT, textDecoration: t < PLUG.start ? "none" : "line-through", fontWeight: 700, fontSize: 36, opacity: airO }}>AIR</div>
          <div
            style={{
              padding: "6px 26px",
              borderRadius: 30,
              background: t < T_ONLY || t >= PLUG.start ? PEACH : "rgba(255,154,98,0.22)",
              color: t < T_ONLY || t >= PLUG.start ? "#2a1206" : PEACH,
              textDecoration: t < T_ONLY || t >= PLUG.start ? "none" : "line-through",
              fontWeight: 700,
              fontSize: 36,
              opacity: boneO,
            }}
          >
            BONE
          </div>
        </div>
      </div>
      {/* loudness when plugged */}
      {loudO > 0.01 && (
        <div style={{ position: "absolute", top: 500, left: 70, fontFamily: FONT, opacity: loudO }}>
          <div style={{ fontWeight: 700, fontSize: 34, letterSpacing: 3, color: DIM }}>YOUR HUM</div>
          <div style={{ marginTop: 8, width: 60, height: 250, borderRadius: 30, background: "rgba(255,255,255,0.1)", position: "relative", overflow: "hidden", marginLeft: 40 }}>
            <div style={{ position: "absolute", bottom: 0, width: "100%", height: `${35 + 60 * louder + 5 * Math.sin(t * 20)}%`, background: PEACH }} />
          </div>
          <div style={{ fontWeight: 700, fontSize: 40, color: PEACH, opacity: louder, marginTop: 8 }}>LOUDER</div>
        </div>
      )}
      {/* skull HUD */}
      <div style={{ position: "absolute", top: 150, width: "100%", textAlign: "center", fontFamily: FONT, opacity: skullHud }}>
        <div style={{ fontWeight: 500, fontSize: 34, letterSpacing: 6, color: DIM }}>PATH 2</div>
        <div style={{ fontWeight: 700, fontSize: 84, lineHeight: 1.05, color: PEACH }}>
          STRAIGHT THROUGH
          <br />
          THE SKULL
        </div>
      </div>
      {/* bars HUD */}
      {barsO > 0.01 && (
        <AbsoluteFill style={{ opacity: barsO }}>
          <div style={{ position: "absolute", top: 150, width: "100%", textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 38, letterSpacing: 4, color: t < T_AIR ? INK : MINT }}>
            {t < T_BONE ? "WHAT YOU HEAR" : t < T_AIR - 0.1 ? (t < T_DEEPER ? "WHAT YOU HEAR" : "YOU HEAR: DEEPER") : "MIC HEARS: THINNER"}
          </div>
          <Bars air={airLevel} bone={boneLevel} t={t} />
          <div style={{ position: "absolute", top: 462, width: "100%", display: "flex", justifyContent: "center", gap: 30, fontFamily: FONT, fontWeight: 700, fontSize: 34 }}>
            <span style={{ color: MINT }}>■ AIR</span>
            <span style={{ color: PEACH, opacity: 1 - drain * 0.6, textDecoration: drain > 0.5 ? "line-through" : "none" }}>■ BONE</span>
          </div>
        </AbsoluteFill>
      )}

      {/* payoff */}
      <div style={{ position: "absolute", top: 200, width: "100%", textAlign: "center", fontFamily: FONT }}>
        <div style={{ fontWeight: 700, fontSize: 62, letterSpacing: 2, color: INK, opacity: Math.min(1, endA), transform: `translateY(${24 * (1 - Math.min(1, endA))}px)` }}>NOT WRONG. IT'S MISSING</div>
        <div style={{ fontWeight: 700, fontSize: 110, lineHeight: 1.0, color: PEACH, opacity: Math.min(1, endB), transform: `scale(${0.8 + 0.2 * Math.min(1, endB)})`, textShadow: "0 0 40px rgba(255,154,98,0.45)" }}>
          YOUR SKULL
        </div>
      </div>

      <SeriesTag name="Why It Happens" n={12} accent={PEACH} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={PEACH} />
      <SeriesOutro name="Why It Happens" next={13} accent={PEACH} />
    </AbsoluteFill>
  );
};
