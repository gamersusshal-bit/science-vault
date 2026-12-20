import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/flamingo-leg/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

// palette: lagoon dawn (peach, rose, teal water), flamingo pink, aqua accent
const AQUA = "#7ff5e4";
const PINK = "#ff8aa6";
const ROSE = "#e85f86";
const BONE = "#fff6e6";
const GOLD = "#ffe08a";
const INK = "#1d1230";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e = ease) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const rnd = (i: number) => {
  const s = Math.sin(i * 73.3 + 5.1) * 43758.5453;
  return s - Math.floor(s);
};

const HUMAN = line("human");
const ANKLE = line("ankle");
const WEIGHT = line("weight");
const DEAD = line("dead");
const TWO = line("two");
const PAYOFF = line("payoff");
const T_TEN = at("human", "ten");
const T_ANKLEW = at("ankle", "ankle");
const T_REAL = at("ankle", "real");
const T_FRONT = at("weight", "front");
const T_HOLDS = at("weight", "holds");
const T_NO = at("dead", "no");
const T_LEG2 = at("two", "two");
const T_FOLD = at("two", "folded");

// scene switches
const toHuman = HUMAN.start - 0.25;
const toBird = ANKLE.start - 0.3;
const toLab = DEAD.start - 0.25;
const toDawn = PAYOFF.start - 0.3;

const GROUND = 1265; // y of the foot

// side-view joints, foot at the origin, bird faces right
const J = { foot: [40, 0], ankle: [-20, -290], knee: [10, -555], hip: [-85, -635], com: [75, -665] };

const Label: React.FC<{ x: number; y: number; o: number; children: React.ReactNode; color?: string; size?: number }> = ({ x, y, o, children, color = "#fff", size = 46 }) => (
  <text x={x} y={y} opacity={o} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={size} letterSpacing={3} fill={color} stroke={INK} strokeWidth={10} paintOrder="stroke" strokeLinejoin="round">
    {children}
  </text>
);

const Toes: React.FC<{ c: string }> = ({ c }) => (
  <g stroke={c} strokeWidth={15} strokeLinecap="round" fill={c}>
    <path d="M40 -6 L112 6 L74 10 Z" strokeLinejoin="round" />
    <path d="M40 -4 L6 8" />
  </g>
);

/** Side-view flamingo. xray 0..1 fades the skin and shows the bones; limp drops the neck. */
const Bird: React.FC<{ t: number; xray?: number; limp?: boolean; hotKnee?: number; hotAnkle?: number }> = ({ t, xray = 0, limp = false, hotKnee = 0, hotAnkle = 0 }) => {
  const breathe = limp ? 0 : Math.sin(t * 1.9) * 5;
  const skin = 1 - 0.8 * xray;
  const legC = mix(1, 0.25, xray);
  const neck = limp ? "M165 -705 C 290 -700, 322 -600, 300 -440" : `M158 -705 C 305 -800, 262 ${-1000 + breathe}, 128 ${-975 + breathe} C 45 ${-958 + breathe}, 60 -890, 8 -842`;
  return (
    <g>
      {/* tucked second leg */}
      <g opacity={limp ? 0 : legC} stroke="#d9587c" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M-40 -575 L-120 -462 L96 -498" strokeWidth={24} />
        <path d="M96 -498 L140 -470 L118 -452" strokeWidth={17} />
      </g>
      {/* standing leg */}
      <g opacity={legC} stroke="#f0728f" strokeLinecap="round" fill="none">
        <path d={`M${J.foot[0]} 0 L${J.ankle[0]} ${J.ankle[1]} L${J.knee[0]} ${J.knee[1]}`} strokeWidth={27} strokeLinejoin="round" />
        <circle cx={J.ankle[0]} cy={J.ankle[1]} r={25} fill="#e85f86" stroke="none" />
        <Toes c="#f0728f" />
      </g>
      {/* neck behind the body when limp */}
      <g opacity={skin}>
        <path d={neck} fill="none" stroke="#d9587c" strokeWidth={66} strokeLinecap="round" />
        <path d={neck} fill="none" stroke={PINK} strokeWidth={54} strokeLinecap="round" />
        {limp ? (
          <g transform="translate(300,-420) rotate(78)">
            <ellipse cx={18} cy={0} rx={52} ry={38} fill={PINK} />
            <path d="M58 -24 C 120 -22, 138 14, 124 62 C 100 60, 78 40, 56 24 Z" fill="#ffd9c9" />
            <path d="M112 8 C 138 14, 138 40, 124 62 C 110 58, 100 46, 98 34 Z" fill={INK} />
            <path d="M10 -10 q 12 10 24 0" stroke={INK} strokeWidth={6} fill="none" strokeLinecap="round" />
          </g>
        ) : (
          <g transform={`translate(-8,${-838 + breathe * 0.4}) rotate(152)`}>
            <path d="M34 -24 C 96 -26, 122 10, 108 56 C 84 54, 60 40, 36 24 Z" fill="#ffd9c9" />
            <ellipse cx={4} cy={0} rx={56} ry={42} fill={PINK} stroke="#d9587c" strokeWidth={5} />
            <path d="M0 10 q 14 -14 28 0" stroke={INK} strokeWidth={7} fill="none" strokeLinecap="round" />
          </g>
        )}
      </g>
      {/* body */}
      <g opacity={skin} transform={`translate(0,${breathe * 0.4})`}>
        <path d="M196 -700 C 222 -610, 130 -532, 0 -534 C -110 -538, -205 -588, -290 -636 C -215 -700, -125 -792, 0 -802 C 104 -806, 180 -775, 196 -700 Z" fill="url(#fbody)" stroke="#d9587c" strokeWidth={6} />
        <path d="M-290 -636 C -230 -640, -190 -626, -150 -598 C -200 -596, -250 -612, -290 -636 Z" fill={INK} opacity={0.85} />
        <path d="M120 -742 C 60 -800, -70 -780, -230 -650 C -160 -600, -20 -578, 60 -622 C 110 -650, 140 -700, 120 -742 Z" fill={ROSE} opacity={0.75} />
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M${70 - i * 62} ${-742 + i * 12} q -46 56 -92 ${78 - i * 6}`} fill="none" stroke="#ffc2d0" strokeWidth={8} strokeLinecap="round" opacity={0.8} />
        ))}
      </g>
      {/* bones */}
      <g opacity={xray}>
        <path d="M196 -700 C 222 -610, 130 -532, 0 -534 C -110 -538, -205 -588, -290 -636 C -215 -700, -125 -792, 0 -802 C 104 -806, 180 -775, 196 -700 Z" fill="none" stroke={PINK} strokeWidth={5} strokeDasharray="16 14" />
        <path d="M-190 -650 C -90 -720, 60 -740, 165 -705" fill="none" stroke={BONE} strokeWidth={22} strokeLinecap="round" opacity={0.75} />
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M${130 - i * 34} ${-722 + i * 2} q ${26} 58 ${-6} 108`} fill="none" stroke={BONE} strokeWidth={8} strokeLinecap="round" opacity={0.5} />
        ))}
        <g stroke={BONE} strokeLinecap="round">
          <path d={`M${J.hip[0]} ${J.hip[1]} L${J.knee[0]} ${J.knee[1]}`} strokeWidth={26} />
          <path d={`M${J.knee[0]} ${J.knee[1]} L${J.ankle[0]} ${J.ankle[1]}`} strokeWidth={18} />
          <path d={`M${J.ankle[0]} ${J.ankle[1]} L${J.foot[0]} 0`} strokeWidth={16} />
        </g>
        {[J.hip, J.knee, J.ankle].map((p, i) => (
          <circle key={i} cx={p[0]} cy={p[1]} r={25} fill={BONE} stroke={INK} strokeWidth={5} />
        ))}
      </g>
      {hotAnkle > 0 && <circle cx={J.ankle[0]} cy={J.ankle[1]} r={46 + 8 * Math.sin(t * 9)} fill="none" stroke={AQUA} strokeWidth={10} opacity={hotAnkle} />}
      {hotKnee > 0 && <circle cx={J.knee[0]} cy={J.knee[1]} r={46 + 8 * Math.sin(t * 9)} fill="none" stroke={AQUA} strokeWidth={10} opacity={hotKnee} />}
    </g>
  );
};

/** Generic person on one leg with closed eyes. Origin = standing foot. */
const Person: React.FC<{ wob: number }> = ({ wob }) => (
  <g strokeLinecap="round" strokeLinejoin="round" fill="none">
    <path d={`M0 -400 L${-60 - wob * 40} -250 L${-170 - wob * 30} ${-300 + wob * 30}`} stroke="#243a6b" strokeWidth={74} />
    <path d={`M${-170 - wob * 30} ${-300 + wob * 30} l -44 -34`} stroke="#f2b48c" strokeWidth={46} />
    <path d="M0 -400 L8 -210 L0 -24" stroke="#2f4a86" strokeWidth={78} />
    <path d="M-8 -14 L52 -12" stroke={INK} strokeWidth={42} />
    <path d={`M0 -660 L-150 ${-640 - wob * 130} L-270 ${-690 - wob * 170}`} stroke="#f2b48c" strokeWidth={46} />
    <path d={`M0 -660 L150 ${-640 + wob * 130} L270 ${-690 + wob * 190}`} stroke="#f2b48c" strokeWidth={46} />
    <path d="M0 -650 L0 -430" stroke="#19b8a6" strokeWidth={150} />
    <path d="M0 -740 L0 -790" stroke="#f2b48c" strokeWidth={50} />
    <circle cx={0} cy={-850} r={88} fill="#f2b48c" />
    <path d="M-92 -862 C -96 -975, 96 -975, 92 -862 C 50 -905, -40 -915, -92 -862 Z" fill="#4a2a1c" />
    <path d="M-46 -842 q 16 16 32 0 M18 -842 q 16 16 32 0" stroke={INK} strokeWidth={8} />
    <path d="M-14 -796 q 16 -14 32 0" stroke={INK} strokeWidth={7} />
  </g>
);

const Lagoon: React.FC<{ t: number; dark: number; px: number }> = ({ t, dark, px }) => (
  <g>
    <rect width={1080} height={1920} fill="url(#fsky)" />
    <circle cx={800 - px * 0.06} cy={640} r={150} fill="#fff0c4" opacity={0.95} />
    <circle cx={800 - px * 0.06} cy={640} r={250} fill="#ffe3a8" opacity={0.28} />
    {[0, 1, 2, 3].map((i) => (
      <ellipse key={i} cx={((i * 420 + t * 14 - px * 0.12 + 4000) % 1700) - 300} cy={330 + i * 92} rx={240} ry={22} fill="#fff" opacity={0.28} />
    ))}
    <path d={`M${-400 - px * 0.2} 1000 q 260 -170 520 -20 q 240 -190 560 0 q 300 -150 620 10 q 260 -140 700 20 L2600 1060 L-400 1060 Z`} fill="#b0567f" opacity={0.65} />
    <rect y={1010} width={1080} height={910} fill="url(#fwater)" />
    {Array.from({ length: 26 }).map((_, i) => {
      const y = 1030 + Math.pow(rnd(i), 1.4) * 860;
      const w = 60 + rnd(i + 40) * 190;
      const x = ((rnd(i + 80) * 1500 + t * (14 + 30 * rnd(i)) - px * 0.7 + 6000) % 1500) - 200;
      return <rect key={i} x={x} y={y} width={w} height={6} rx={3} fill="#ffe9e0" opacity={0.22 + 0.2 * rnd(i + 9)} />;
    })}
    <rect width={1080} height={1920} fill="#120a2c" opacity={0.86 * dark} />
  </g>
);

const Lab: React.FC = () => (
  <g>
    <rect width={1080} height={1920} fill="url(#flab)" />
    {Array.from({ length: 9 }).map((_, i) => (
      <path key={i} d={`M${i * 135} 0 V1270`} stroke="#fff" strokeWidth={2} opacity={0.07} />
    ))}
    {Array.from({ length: 10 }).map((_, i) => (
      <path key={i} d={`M0 ${i * 135} H1080`} stroke="#fff" strokeWidth={2} opacity={0.07} />
    ))}
    <rect y={1270} width={1080} height={650} fill="#132a30" />
    <rect y={1262} width={1080} height={14} fill="#6fa39f" />
  </g>
);

/** Front view of the same body for the stance test. spread 0 = foot under the middle, 1 = leg straight under the hip. fold 0..1 = collapse. */
const FrontBird: React.FC<{ spread: number; fold: number }> = ({ spread, fold }) => {
  const footX = mix(0, 95, spread);
  const kneeY = -560;
  const kneeX = 95;
  const drop = fold;
  return (
    <g>
      <g stroke={BONE} strokeLinecap="round">
        <path d={`M${footX} -10 L${mix(footX, kneeX, 0.45)} -285 L${kneeX} ${kneeY}`} strokeWidth={20} fill="none" />
        <path d={`M${footX - 48} 4 L${footX} -10 L${footX + 48} 4`} strokeWidth={14} fill="none" />
        <circle cx={mix(footX, kneeX, 0.45)} cy={-285} r={24} fill={BONE} stroke={INK} strokeWidth={5} />
      </g>
      {/* body swings down around the knee */}
      <g transform={`translate(${kneeX},${kneeY}) rotate(${-128 * drop}) translate(${-kneeX},${-kneeY})`}>
        <path d="M-160 -680 C -170 -800, -70 -850, 0 -850 C 70 -850, 170 -800, 160 -680 C 150 -580, 70 -545, 0 -545 C -70 -545, -150 -580, -160 -680 Z" fill="url(#fbody)" stroke="#d9587c" strokeWidth={6} opacity={0.62} />
        <path d="M-160 -700 C -190 -640, -150 -570, -90 -565 C -120 -620, -130 -680, -120 -760 Z M160 -700 C 190 -640, 150 -570, 90 -565 C 120 -620, 130 -680, 120 -760 Z" fill={ROSE} opacity={0.8} />
        <path d={`M0 -770 C -10 -700, -46 -600, -40 -470`} stroke="#d9587c" strokeWidth={62} fill="none" strokeLinecap="round" />
        <path d={`M0 -770 C -10 -700, -46 -600, -40 -470`} stroke={PINK} strokeWidth={50} fill="none" strokeLinecap="round" />
        <ellipse cx={-40} cy={-440} rx={36} ry={52} fill={PINK} />
        <path d="M-64 -412 L-40 -340 L-16 -412 Z" fill="#ffd9c9" />
        <path d="M-48 -366 L-40 -340 L-32 -366 Z" fill={INK} />
        <path d={`M62 -640 L${kneeX} ${kneeY}`} stroke={BONE} strokeWidth={26} strokeLinecap="round" />
        <circle cx={62} cy={-640} r={24} fill={BONE} stroke={INK} strokeWidth={5} />
      </g>
      <circle cx={kneeX} cy={kneeY} r={26} fill={fold > 0.02 ? "#ff5a5a" : BONE} stroke={INK} strokeWidth={5} />
    </g>
  );
};

export const FlamingoLeg: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const lab = ramp(t, toLab, toLab + 0.3) * (1 - ramp(t, toDawn, toDawn + 0.3));
  // gust in the hook tips the sleeping bird, which rights itself
  const gust = t < toHuman + 0.4 ? interpolate(t, [0.05, 0.6, 1.2, 1.85, 2.5, 3.2], [0, 21, -17, 12, -6, 0], { ...clamp, easing: Easing.inOut(Easing.sin) })
    : t > toDawn ? interpolate(t, [PAYOFF.start + 0.3, PAYOFF.start + 1, PAYOFF.start + 1.8, PAYOFF.start + 2.5, PAYOFF.start + 3.1, timeline.duration - 0.05], [0, 13, -10, 7, -3, 0], { ...clamp, easing: Easing.inOut(Easing.sin) }) : 0;
  const pan = (ramp(t, toHuman, toHuman + 0.55) - ramp(t, toBird, toBird + 0.5)) * 1300;

  const xray = ramp(t, toBird + 0.35, ANKLE.start + 0.5) * (1 - ramp(t, toDawn - 0.2, toDawn));
  const zoomA = ramp(t, toBird + 0.2, ANKLE.start + 0.7);
  const toKnee = ramp(t, T_REAL - 0.25, T_REAL + 0.45);
  const out = ramp(t, WEIGHT.start - 0.35, WEIGHT.start + 0.35);
  const z = zoomA * (1 - out);
  const scale = mix(1, mix(1.95, 1.25, toKnee), z);
  const focusY = mix(GROUND - 290, GROUND - 590, toKnee);
  const camX = 540;
  const camTx = mix(0, 540 - camX + 20 * 1.9, z);
  const camTy = mix(0, mix(800, 630, toKnee) - focusY, z);

  // weight demonstration: the body rocks forward, then settles
  const lean = t > WEIGHT.start && t < toLab + 0.4 ? interpolate(t, [T_FRONT - 0.2, T_FRONT + 0.35, T_HOLDS, T_HOLDS + 0.25, T_HOLDS + 0.6], [0, 9, 5, 7, 6], { ...clamp, easing: ease }) : 0;
  const wO = ramp(t, WEIGHT.start + 0.1, WEIGHT.start + 0.4) * (1 - ramp(t, toLab - 0.1, toLab + 0.1));
  const wDrop = ramp(t, T_FRONT - 0.2, T_FRONT + 0.3);

  // human
  const clock = interpolate(t, [HUMAN.start, T_TEN + 0.1], [0, 10], clamp);
  const wob = Math.sin(t * 9) * interpolate(t, [HUMAN.start, T_TEN], [0.1, 1], clamp);
  const fall = interpolate(t, [T_TEN - 0.05, T_TEN + 0.5], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const splash = interpolate(t, [T_TEN + 0.42, T_TEN + 1.1], [0, 1], clamp);

  // lab test
  const swing = t > toLab ? 27 * Math.sin((t - DEAD.start) * 2.3) * ramp(t, DEAD.start + 0.4, DEAD.start + 1) * (1 - ramp(t, TWO.start - 0.6, TWO.start - 0.2)) : 0;
  const flip = interpolate(t, [TWO.start - 0.2, TWO.start, TWO.start + 0.2], [1, 0.02, 1], clamp);
  const front = t >= TWO.start && t < toDawn + 0.3;
  const spread = ramp(t, T_LEG2 - 0.2, T_LEG2 + 0.5);
  const foldRaw = interpolate(t, [T_FOLD - 0.02, T_FOLD + 0.4], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const fold = foldRaw * (1 + 0.12 * Math.sin((t - T_FOLD) * 14) * Math.exp(-(t - T_FOLD) * 3.5) * (t > T_FOLD + 0.4 ? 1 : 0));
  const shake = t > T_FOLD && t < T_FOLD + 0.5 ? Math.sin(t * 90) * 12 * (1 - (t - T_FOLD) / 0.5) : 0;
  const CLAMP_Y = -345;

  const holdO = ramp(t, PAYOFF.start - 0.05, PAYOFF.start + 0.25) * (1 - ramp(t, PAYOFF.end - 0.1, PAYOFF.end + 0.35));

  return (
    <AbsoluteFill style={{ background: INK }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute" }}>
        <defs>
          <linearGradient id="fsky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#5b3a86" />
            <stop offset="0.28" stopColor="#d9648f" />
            <stop offset="0.52" stopColor="#ffb98a" />
          </linearGradient>
          <linearGradient id="fwater" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f0a09a" />
            <stop offset="0.22" stopColor="#3f8f9c" />
            <stop offset="1" stopColor="#0c3350" />
          </linearGradient>
          <linearGradient id="fbody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffb3c4" />
            <stop offset="1" stopColor="#f56f92" />
          </linearGradient>
          <linearGradient id="flab" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#12343b" />
            <stop offset="1" stopColor="#2b6b6a" />
          </linearGradient>
        </defs>

        {lab < 1 && (
          <g>
            <Lagoon t={t} dark={xray} px={pan} />
            {/* gust streaks */}
            {t < 1.6 &&
              Array.from({ length: 12 }).map((_, i) => {
                const u = interpolate(t, [0.05 + rnd(i) * 0.35, 0.8 + rnd(i) * 0.5], [0, 1], clamp);
                return <path key={i} d={`M${-420 + u * 1900} ${380 + i * 66} q 120 -34 240 0 t 190 -6`} stroke="#fff" strokeWidth={7} fill="none" strokeLinecap="round" opacity={0.7 * Math.sin(Math.PI * u)} />;
              })}
            <g transform={`translate(${camTx},${camTy}) translate(540,${mix(0, focusY, z)}) scale(${scale}) translate(-540,${-mix(0, focusY, z)})`}>
              <g transform={`translate(${-pan},0)`}>
                {/* reflection */}
                <g transform={`translate(540,${GROUND + 6}) scale(1,-0.5) rotate(${gust})`} opacity={0.16 * (1 - xray)}>
                  <Bird t={t} />
                </g>
                {[0, 1, 2].map((i) => {
                  const u = (t * 0.5 + i / 3) % 1;
                  return <ellipse key={i} cx={585} cy={GROUND + 6} rx={50 + u * 190} ry={10 + u * 30} fill="none" stroke="#fff" strokeWidth={5} opacity={0.6 * (1 - u) * (1 - 0.6 * xray)} />;
                })}
                <g transform={`translate(540,${GROUND}) rotate(${gust},40,0)`}>
                  <g transform={`rotate(${lean},${J.foot[0]},0)`}>
                    <Bird t={t} xray={xray} hotAnkle={ramp(t, T_ANKLEW - 0.5, T_ANKLEW - 0.2) * (1 - toKnee)} hotKnee={toKnee * (1 - out)} />
                  </g>
                  {/* weight in front of the knee */}
                  <g opacity={wO} transform={`rotate(${lean},${J.foot[0]},0)`}>
                    <circle cx={J.com[0] + 28} cy={J.com[1]} r={44} fill={GOLD} stroke={INK} strokeWidth={7} />
                    <g transform={`translate(${J.com[0] + 28},${J.com[1]}) rotate(${-lean})`}>
                      <path d={`M0 50 V${50 + 250 * wDrop}`} stroke={GOLD} strokeWidth={20} strokeLinecap="round" />
                      <path d={`M-40 ${30 + 250 * wDrop} L0 ${84 + 250 * wDrop} L40 ${30 + 250 * wDrop}`} fill="none" stroke={GOLD} strokeWidth={20} strokeLinecap="round" strokeLinejoin="round" />
                    </g>
                  </g>
                  {t > T_HOLDS && t < toLab + 0.3 && (
                    <circle cx={100} cy={-545} r={40 + (t - T_HOLDS) * 260} fill="none" stroke={AQUA} strokeWidth={12} opacity={Math.max(0, 1 - (t - T_HOLDS) * 1.5)} />
                  )}
                  {/* Zzz */}
                  {xray < 0.5 &&
                    [0, 1, 2].map((i) => {
                      const u = (t * 0.42 + i / 3) % 1;
                      return (
                        <text key={i} x={-120 - u * 120 + Math.sin(u * 6 + i) * 20} y={-900 - u * 170} fontFamily={FONT} fontWeight={700} fontSize={44 + u * 46} fill="#fff" opacity={Math.sin(Math.PI * u) * 0.95 * (1 - xray * 2)}>
                          Z
                        </text>
                      );
                    })}
                </g>
                {/* the human test */}
                <g transform={`translate(1840,${GROUND})`}>
                  <ellipse cx={10} cy={16} rx={230} ry={34} fill="#e7b98a" />
                  <ellipse cx={10} cy={8} rx={200} ry={24} fill="#ffd9a6" />
                  <g transform={`translate(${fall * -400},${splash * 260}) rotate(${wob * 9 * (1 - fall) + fall * 92})`} opacity={1 - ramp(t, T_TEN + 0.55, T_TEN + 0.85)}>
                    <Person wob={wob} />
                  </g>
                  {splash > 0 &&
                    splash < 1 &&
                    Array.from({ length: 34 }).map((_, i) => {
                      const a = (rnd(i) - 0.5) * 2.4;
                      const v = 300 + rnd(i + 50) * 620;
                      return <circle key={i} cx={40 + (rnd(i + 99) - 0.5) * 420 + Math.sin(a) * v * splash} cy={20 - Math.cos(a) * v * splash * 1.5 + 1100 * splash * splash} r={10 + rnd(i + 7) * 20} fill={i % 3 ? "#bff3f2" : "#fff"} opacity={1 - splash * 0.7} />;
                    })}
                </g>
              </g>
            </g>
            {/* ten-second clock */}
            <g opacity={ramp(t, toHuman + 0.3, toHuman + 0.6) * (1 - ramp(t, toBird - 0.1, toBird + 0.1))} transform="translate(860,290)">
              <circle r={112} fill={INK} opacity={0.85} />
              <circle r={92} fill="none" stroke="#fff" strokeOpacity={0.2} strokeWidth={20} />
              <circle r={92} fill="none" stroke={clock >= 9.9 ? "#ff5a5a" : AQUA} strokeWidth={20} strokeLinecap="round" pathLength={100} strokeDasharray={`${clock * 10} 100`} transform="rotate(-90)" />
              <text y={28} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={84} fill="#fff">
                {Math.floor(clock + 0.02)}
              </text>
            </g>
            <Label x={300} y={mix(815, 815, z)} o={ramp(t, T_ANKLEW - 0.35, T_ANKLEW - 0.1) * (1 - ramp(t, T_REAL - 0.35, T_REAL - 0.15))} color={AQUA} size={66}>
              ANKLE
            </Label>
            <Label x={830} y={655} o={ramp(t, T_REAL + 0.2, T_REAL + 0.45) * (1 - ramp(t, WEIGHT.start - 0.35, WEIGHT.start - 0.15))} color={AQUA} size={66}>
              REAL KNEE
            </Label>
            <Label x={905} y={790} o={wO * ramp(t, T_FRONT - 0.2, T_FRONT)} color={GOLD} size={54}>
              WEIGHT
            </Label>
            {/* payoff: the arrow returns for a moment */}
            <g opacity={holdO} transform={`rotate(${gust},580,${GROUND}) translate(615,${GROUND - 665})`}>
              <circle r={40} fill={GOLD} stroke={INK} strokeWidth={7} />
              <path d={`M0 46 V${250 + 14 * Math.sin(t * 7)}`} stroke={GOLD} strokeWidth={20} strokeLinecap="round" />
              <path d="M-40 226 L0 284 L40 226" fill="none" stroke={GOLD} strokeWidth={20} strokeLinecap="round" strokeLinejoin="round" />
            </g>
          </g>
        )}

        {lab > 0 && (
          <g opacity={lab}>
            <Lab />
            <g transform={`translate(${shake},0)`}>
              {/* stand and clamp */}
              <g>
                <rect x={150} y={300} width={30} height={970} rx={10} fill="#93b8b6" />
                <rect x={80} y={1236} width={230} height={34} rx={12} fill="#6d9694" />
                <rect x={150} y={GROUND + CLAMP_Y - 14} width={(front ? 540 + mix(35, 95, spread) : 525) - 150} height={28} rx={10} fill="#b8d6d3" />
              </g>
              <g transform={`translate(540,${GROUND - 12}) scale(${flip},1)`}>
                {!front ? (
                  <g transform={`rotate(${swing},-13,${CLAMP_Y})`}>
                    <Bird t={0} limp xray={0.55} />
                  </g>
                ) : (
                  <FrontBird spread={spread} fold={fold} />
                )}
              </g>
              <g transform={`translate(${front ? 540 + mix(50, 95, spread) : 527},${GROUND + CLAMP_Y}) rotate(${front ? 0 : swing})`}>
                <rect x={-36} y={-34} width={72} height={68} rx={12} fill="#d7ece9" stroke={INK} strokeWidth={6} />
                <circle r={11} fill="#527a78" />
              </g>
              {t > T_FOLD &&
                Array.from({ length: 16 }).map((_, i) => {
                  const u = Math.max(0, t - T_FOLD - 0.2);
                  return (
                    <ellipse key={i} cx={420 + rnd(i) * 360 + Math.sin(u * 3 + i) * 70} cy={640 + rnd(i + 30) * 260 - 260 * Math.min(1, u * 2) + u * 190} rx={20} ry={8} fill={i % 2 ? PINK : "#ffc2d0"} opacity={u > 0 ? Math.max(0, 1 - u * 0.5) : 0} transform={`rotate(${i * 40 + u * 120},${420 + rnd(i) * 360},700)`} />
                  );
                })}
            </g>
            {/* muscles switch */}
            <g opacity={ramp(t, T_NO - 0.1, T_NO + 0.15) * (1 - ramp(t, TWO.start - 0.3, TWO.start - 0.1))}>
              <Label x={500} y={258} o={1} size={56}>
                MUSCLES
              </Label>
              <rect x={670} y={205} width={150} height={74} rx={37} fill={t > T_NO + 0.45 ? "#5d6b74" : "#3ccf8e"} stroke={INK} strokeWidth={6} />
              <circle cx={mix(783, 707, ramp(t, T_NO + 0.35, T_NO + 0.55))} cy={242} r={27} fill="#fff" />
            </g>
            <Label x={580} y={258} o={ramp(t, T_LEG2 - 0.25, T_LEG2) * (1 - ramp(t, toDawn - 0.2, toDawn))} color={t > T_FOLD ? "#ff8f8f" : AQUA} size={56}>
              TWO-LEG STANCE
            </Label>
          </g>
        )}
      </svg>

      <SeriesTag name="Why It Happens" n={27} accent={AQUA} until={line("hook").end} />
      <Captions lines={timeline.lines} top={1440} accent={AQUA} />
      <SeriesOutro name="Why It Happens" next={28} accent={AQUA} />
      <Audio src={staticFile("flamingo-leg/narration.wav")} />
      <Audio src={staticFile("flamingo-leg/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
