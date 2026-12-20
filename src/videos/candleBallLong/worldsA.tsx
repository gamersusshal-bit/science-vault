import React from "react";
import { AbsoluteFill, Easing, interpolate } from "remotion";
import { FONT } from "../../primitives/useFonts";
import {
  AIR, Arrow, BLUE, Candle, Clock, Convection, Drop, E, EMBER, Flame, Glow, INK, PAPER, Planet, RED, RULES, RulePic, S, STEEL, Shell, Stamp, Svg, Txt, VIOLET, Vapor, W,
  YELLOW, clamp, ease, frac, lerp, ramp, rnd, win,
} from "./shared";

// ================= World 0: the flame that went out, then the four rules =================
const T_OUT = W("hook", "out");
const T_STILL = W("hook", "still");
const RULE_AT = [W("meter", "points"), W("meter", "glows"), W("meter", "blow"), W("meter", "no")];
const T_METER = S("meter");
const T_FOUR = W("promise", "four");
const T_BREAK = W("promise", "break");
const T_SEE = W("promise", "see");

export const Chamber: React.FC<{ t: number; tint?: string }> = ({ t, tint = "#101a24" }) => (
  <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 42%, ${tint} 0%, #0a0f15 60%, #05070a 100%)` }}>
    <Svg>
      {[0, 1, 2, 3].map((i) => (
        <circle key={i} cx={960} cy={450} r={470 + i * 130} fill="none" stroke="#25313d" strokeWidth={i === 0 ? 14 : 5} opacity={0.8 - i * 0.15} />
      ))}
      {Array.from({ length: 24 }).map((_, i) => {
        const a = (i / 24) * 6.283 + t * 0.01;
        return <circle key={i} cx={960 + 535 * Math.cos(a)} cy={450 + 535 * Math.sin(a)} r={12} fill="#33414e" />;
      })}
    </Svg>
  </AbsoluteFill>
);

export const RuleCard: React.FC<{ k: number; x: number; y: number; s: number; o: number; t: number; crack: number; id: string; sub?: string; subO?: number }> = ({ k, x, y, s, o, t, crack, id, sub, subO = 0 }) =>
  o <= 0.001 ? null : (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${crack * (k % 2 ? 5 : -5)})`} opacity={o}>
      <rect x={-200} y={-250} width={400} height={500} rx={30} fill="#141b23" stroke={crack > 0 ? RED : EMBER} strokeWidth={5} />
      <circle cx={-150} cy={-198} r={30} fill={crack > 0 ? RED : EMBER} />
      <text x={-150} y={-196} fontFamily={FONT} fontWeight={700} fontSize={38} fill={INK} textAnchor="middle" dominantBaseline="central">{k + 1}</text>
      <g transform="translate(0 -20) scale(0.95)"><RulePic k={k} t={t} id={id} /></g>
      <Txt x={0} y={190} size={sub && subO > 0.5 ? 34 : 35} color={sub && subO > 0.5 ? AIR : PAPER} spacing={1}>{sub && subO > 0.5 ? sub : RULES[k]}</Txt>
      {crack > 0 && (
        <path d="M 40 -250 L -10 -150 L 50 -70 L -35 20 L 30 110 L -20 250" fill="none" stroke={RED} strokeWidth={9} strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - crack} />
      )}
    </g>
  );

/** Empty numbered card that waits for its rule. */
export const Ghost: React.FC<{ k: number; o: number; t: number }> = ({ k, o, t }) =>
  o <= 0.001 ? null : (
    <g transform={`translate(${270 + k * 460} ${460 + (1 - o) * 260 + 8 * Math.sin(t * 2 + k)})`} opacity={o * 0.8}>
      <rect x={-200} y={-250} width={400} height={500} rx={30} fill="#10161d" stroke="#5b6c7c" strokeWidth={5} strokeDasharray="18 14" strokeDashoffset={-t * 40} />
      <Txt x={0} y={0} size={170} color="#5b6c7c">{k + 1}</Txt>
    </g>
  );

export const World0: React.FC<{ t: number }> = ({ t }) => {
  const alive = 1 - ramp(t, T_OUT, 0.3);
  const ring = ramp(t, T_OUT, 1.1);
  const leave = ramp(t, T_METER - 0.35, 0.6);
  const r = lerp(64, 40, interpolate(t, [0, T_METER], [0, 1], clamp));
  const tease = ramp(t, T_SEE - 0.5, 0.6);
  return (
    <>
      <Chamber t={t} />
      <Svg>
        <g opacity={1 - leave} transform={`translate(0 ${-leave * 200})`}>
          <Shell x={960} y={450} r={235 + 10 * Math.sin(t * 7)} o={alive} color={EMBER} inner={BLUE} id="w0" t={t} />
          <circle cx={960} cy={450} r={235 + 260 * ring} fill="none" stroke={PAPER} strokeWidth={10 * (1 - ring)} opacity={t > T_OUT ? (1 - ring) * 0.7 : 0} />
          <Vapor x={960} y={450} r0={r} r1={230} t={t} o={1} n={80} color="#ffc685" speed={0.5} size={5} />
          <Vapor x={960} y={450} r0={240} r1={560} t={t} o={0.6 * ring} n={50} color="#7d8892" speed={0.4} size={5} />
          <Drop x={960} y={450} r={r} t={t} />
          <circle cx={960} cy={450} r={66} fill="none" stroke={PAPER} strokeWidth={3} strokeDasharray="8 10" opacity={ramp(t, T_STILL - 0.6, 0.3)} transform={`rotate(${t * 30} 960 450)`} />
          <Arrow x1={1130} y1={360} x2={1032} y2={412} color={PAPER} o={ramp(t, T_STILL - 0.5, 0.3)} w={8} />
          <Txt x={1150} y={345} size={44} anchor="start" o={ramp(t, T_STILL - 0.5, 0.3)}>FUEL STILL SHRINKING</Txt>
        </g>
        {[0, 1, 2, 3].map((k) => <Ghost key={k} k={k} o={ramp(t, T_METER + 0.3 + k * 0.45, 0.4) * (1 - ramp(t, RULE_AT[k] - 0.15, 0.3))} t={t} />)}
        {[0, 1, 2, 3].map((k) => {
          const a = interpolate(t, [RULE_AT[k] - 0.15, RULE_AT[k] + 0.3], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) });
          const crack = ramp(t, T_FOUR + k * ((T_BREAK - T_FOUR + 0.2) / 4), 0.25);
          const x = 270 + k * 460;
          const out = k < 3 ? tease : 0;
          return <RuleCard key={k} k={k} x={lerp(x, k === 3 ? 960 : x - 500, tease)} y={460 + (1 - a) * 200} s={a * (k === 3 ? lerp(1, 1.15, tease) : 1)} o={Math.min(1, a) * (1 - out)} t={t} crack={crack} id={`c0${k}`} />;
        })}
        {tease > 0 && (
          <g opacity={tease}>
            <circle cx={960} cy={440} r={lerp(150, 330, frac(t * 0.6))} fill="none" stroke={VIOLET} strokeWidth={8} opacity={1 - frac(t * 0.6)} />
            <circle cx={960} cy={440} r={lerp(150, 330, frac(t * 0.6 + 0.5))} fill="none" stroke={VIOLET} strokeWidth={8} opacity={1 - frac(t * 0.6 + 0.5)} />
          </g>
        )}
      </Svg>
    </>
  );
};

// ================= World 1: the candle that makes its own wind =================
const T_MELTS = W("wax", "melts");
const T_WICK = W("wax", "draws");
const T_VAPOR = W("wax", "turns");
const T_BURNS = W("wax", "that");
const T_LIGHTER = W("rise", "lighter");
const T_SINKS = W("rise", "sinks");
const T_STREAM = W("wind", "stretches");
const T_OXY = W("wind", "oxygen");
const T_OWN = W("wind", "your");
const T_AWAY = W("noup", "away");
const T_STOPS = W("noup", "stops");
const T_DRIFT = W("ball", "drift");
const T_CLOSE = W("ball", "closes");
export const T_R1 = W("ball", "rule");

export const World1: React.FC<{ t: number }> = ({ t }) => {
  const zoom = ramp(t, S("wax") - 0.2, 1.0) * (1 - ramp(t, S("rise") - 0.4, 1.0));
  const g = 1 - ramp(t, T_AWAY, 1.2);
  const flow = ramp(t, S("rise"), 0.8) * lerp(1, 0, ramp(t, T_AWAY + 0.2, 1.6));
  const round = ramp(t, T_STOPS - 0.6, 1.2) * 0.45 + 0.55 * ramp(t, T_CLOSE - 0.3, 1.2);
  const near = ramp(t, S("wind") - 0.3, 1.6) * (1 - ramp(t, T_OWN + 0.3, 1.8)); // lean in on the stream, then pull back
  const strong = ramp(t, T_STREAM, 1.2);
  const X = 960;
  const TOP = 590;
  const lift = (1 - g) * (34 + 10 * Math.sin(t * 1.3));
  const yw = lerp(1, 0.92, round);
  const items: [number, number, number, string][] = [[330, 800, 0, "mug"], [1560, 796, 1, "book"], [560, 816, 2, "coin"]];
  return (
    <>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, #0d141b 0%, #16202a 70%, #0c1015 100%)" }} />
      <Svg>
        <g transform={`translate(960 520) scale(${1 + 1.1 * zoom + 0.42 * near}) translate(${-960 + 60 * near * Math.sin(t * 0.5)} ${-520 - 40 * zoom + 70 * near})`}>
          {/* window + table */}
          <g opacity={0.8}>
            <rect x={150} y={150} width={300} height={360} rx={12} fill="#0a1830" stroke="#3a4856" strokeWidth={12} />
            <path d="M 300 150 V 510 M 150 330 H 450" stroke="#3a4856" strokeWidth={9} />
            {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={180 + 240 * rnd(i + 1)} cy={180 + 290 * rnd(i + 9)} r={3} fill="#fff" opacity={0.5 + 0.4 * Math.sin(t * 2 + i)} />)}
          </g>
          <rect x={-200} y={840} width={2320} height={400} fill="#3b2a20" />
          <rect x={-200} y={840} width={2320} height={12} fill="#6b4c38" />
          {items.map(([x, y, k, n]) => {
            const yy = y - (1 - g) * (170 + 60 * k + 18 * Math.sin(t * 0.9 + k * 2));
            const rot = (1 - g) * (14 + 20 * Math.sin(t * 0.5 + k));
            return (
              <g key={n} transform={`translate(${x} ${yy}) rotate(${rot})`}>
                {n === "mug" && <><rect x={-46} y={-60} width={92} height={100} rx={10} fill="#d06a4c" /><path d="M 46 -40 q 46 24 0 56" stroke="#d06a4c" strokeWidth={14} fill="none" /></>}
                {n === "book" && <><rect x={-90} y={0} width={180} height={44} rx={5} fill="#3f7f7a" /><rect x={-84} y={8} width={170} height={28} fill="#efe6d4" /></>}
                {n === "coin" && <circle r={24} fill="#c9a24a" stroke="#ecd28a" strokeWidth={4} />}
                <Arrow x1={0} y1={-95} x2={0} y2={-95 + 1} color={PAPER} o={0} />
              </g>
            );
          })}
          <g transform={`translate(0 ${-lift})`}>
            <Convection x={X} by={TOP - 40} h={260} w={75} t={t} k={flow} n={90} speed={0.42 + 0.0 * strong} spread={620} below={70} />
            {round > 0 && <Vapor x={X} y={TOP - 78} r0={90} r1={560} t={t} o={ramp(t, T_DRIFT - 0.4, 0.8)} n={90} color={AIR} inward speed={0.16} size={7} />}
            {[-1, 1].map((s) => (
              <g key={s}>
                <Arrow x1={X + s * 430} y1={TOP - 150} x2={X + s * 150} y2={TOP - 8 + 8 * Math.sin(t * 6)} color={AIR} w={14} o={win(t, T_SINKS - 0.1, T_STREAM, 0.3)} />
                <Arrow x1={X + s * 120} y1={TOP - 190} x2={X + s * 95} y2={TOP - 400 - 26 * Math.sin(t * 6)} color={EMBER} w={14} o={win(t, W("rise", "shoves") - 0.1, T_STREAM + 0.4, 0.3)} />
              </g>
            ))}
            <Candle x={X} y={TOP} w={170} h={250} melt={lerp(0.4, 1, ramp(t, T_MELTS - 0.4, 1))} />
            <Flame x={X} by={TOP - 38} w={lerp(72, 96, round)} h={lerp(230, 300, strong)} round={round} yellow={yw} t={t} id="w1" />
            {/* wax -> wick -> vapor */}
            {zoom > 0.01 && (
              <g opacity={zoom}>
                {Array.from({ length: 9 }).map((_, i) => {
                  const p = frac(t * 0.5 + i / 9);
                  const on = ramp(t, T_WICK - 0.4, 0.4);
                  return <circle key={i} cx={X + 4 * Math.sin(i + p * 6)} cy={TOP + 6 - 46 * p} r={5} fill="#ffcf7a" opacity={on * Math.sin(p * Math.PI)} />;
                })}
                {Array.from({ length: 26 }).map((_, i) => {
                  const p = frac(t * 0.55 + rnd(i));
                  const on = ramp(t, T_VAPOR - 0.3, 0.4);
                  const a = (rnd(i + 4) - 0.5) * 2;
                  return <circle key={i} cx={X + a * 54 * Math.sin(p * 2.2)} cy={TOP - 44 - 110 * p} r={4.5} fill="#fff" opacity={on * 0.95 * Math.sin(p * Math.PI)} />;
                })}
              </g>
            )}
          </g>
        </g>
        {/* step labels, outside the zoom */}
        {[
          { y: 712, a: T_MELTS, s: "1  WAX MELTS", tx: 1080 },
          { y: 600, a: T_WICK, s: "2  WICK DRAWS IT UP", tx: 985 },
          { y: 440, a: T_VAPOR, s: "3  VAPOR BURNS", tx: 1050 },
        ].map((k, i) => {
          const o = ramp(t, k.a - 0.1, 0.35) * zoom;
          return (
            <g key={i} opacity={o}>
              <line x1={1245} y1={k.y} x2={k.tx} y2={i === 0 ? 672 : k.y} stroke={i === 2 && t > T_BURNS ? EMBER : PAPER} strokeWidth={5} />
              <Txt x={1265} y={k.y} size={46} anchor="start" color={i === 2 && t > T_BURNS ? EMBER : PAPER}>{k.s}</Txt>
            </g>
          );
        })}
        <Txt x={1120} y={230} size={46} color={EMBER} anchor="start" o={win(t, T_LIGHTER - 0.1, S("wind"), 0.25)}>HOT GAS: LIGHT ↑</Txt>
        <Txt x={420} y={650} size={46} color={AIR} o={win(t, T_SINKS - 0.1, S("wind"), 0.25)}>COOL AIR: HEAVY ↓</Txt>
        <Txt x={420} y={650} size={46} color={AIR} o={win(t, T_OXY - 0.1, T_OWN, 0.25)}>FRESH OXYGEN →</Txt>
        <Txt x={960} y={170} size={54} color={YELLOW} o={win(t, T_OWN, S("noup") + 0.2)}>ITS OWN WIND</Txt>
        {/* weight dial */}
        <g opacity={ramp(t, S("noup"), 0.5) * (1 - ramp(t, T_R1 - 0.3, 0.3))}>
          <path d="M 1390 400 A 170 170 0 0 1 1730 400" fill="none" stroke="#33414e" strokeWidth={30} strokeLinecap="round" />
          <path d="M 1390 400 A 170 170 0 0 1 1730 400" fill="none" stroke={g > 0.5 ? EMBER : AIR} strokeWidth={30} strokeLinecap="round" pathLength={1} strokeDasharray={`${Math.max(0.001, g)} 2`} />
          <line x1={1560} y1={400} x2={1560 + 130 * Math.cos(Math.PI * (1 - g))} y2={400 - 130 * Math.sin(Math.PI * (1 - g))} stroke={PAPER} strokeWidth={10} strokeLinecap="round" />
          <circle cx={1560} cy={400} r={18} fill={PAPER} />
          <Txt x={1560} y={470} size={44}>{`WEIGHT ${Math.round(g * 100)}%`}</Txt>
        </g>
        <Txt x={400} y={745} size={46} color={AIR} o={win(t, T_DRIFT, T_R1)}>OXYGEN DRIFTS IN</Txt>
        <Stamp x={1480} y={400} t={t} at={T_R1} text="RULE 1 BROKEN" />
      </Svg>
    </>
  );
};

// ================= World 2: the drop shaft, then falling forever =================
const T_SHAFT = W("tower", "shaft");
const T_155 = W("tower", "hundred");
const T_BOX = W("tower", "box");
const T_DROP = W("tower", "drop");
const T_WEIGHS = W("fall", "weighs");
const T_FIVE = W("fall", "five");
const T_HIT = W("catch", "hits");
const T_180 = W("catch", "hundred");
const T_ASTRO = W("orbit", "astronauts");
const T_FALLING = W("orbit", "falling");

export const World2: React.FC<{ t: number }> = ({ t }) => {
  const orbit = ramp(t, W("orbit", "to") - 0.3, 1.0);
  const p = interpolate(t, [T_DROP, T_HIT], [0, 1], clamp);
  const fallS = Math.min(5.18, p * 5.18);
  const pos = p * p; // free fall
  const capY = 215 + 520 * pos;
  const falling = t > T_DROP && t < T_HIT;
  const round = interpolate(t, [T_DROP, T_DROP + 1.1, T_HIT, T_HIT + 0.3], [0, 1, 1, 0], { ...clamp, easing: ease });
  const bang = t > T_HIT ? Math.exp(-(t - T_HIT) * 4) : 0;
  const shake = bang * 22 * Math.sin(t * 90);
  const hang = t < T_DROP ? Math.sin(t * 1.5) * 4 : 0;
  const oa = (t - S("orbit")) * 0.32;
  const boxIn = ramp(t, T_BOX - 0.1, 0.6);
  const slide = 560 * (1 - ramp(t, T_BOX - 0.7, 0.9)); // shaft starts centred, then makes room for the box
  return (
    <>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, #11202b 0%, #0c1218 60%)" }} />
      {orbit < 1 && (
        <Svg>
          <g opacity={1 - orbit} transform={`translate(${shake + slide} ${shake * 0.6})`}>
            {/* ground in cross section */}
            <rect x={-900} y={196} width={3000} height={800} fill="#33261d" />
            {[0, 1, 2, 3].map((i) => <path key={i} d={`M -900 ${345 + i * 150} Q -300 ${380 + i * 150} 300 ${318 + i * 150} T 1300 ${340 + i * 150} T 2200 ${330 + i * 150}`} stroke={["#4b382a", "#57422f", "#433226", "#3a2c22"][i]} strokeWidth={34} fill="none" />)}
            {Array.from({ length: 110 }).map((_, i) => <circle key={i} cx={-800 + rnd(i) * 2800} cy={230 + rnd(i + 40) * 620} r={4 + 9 * rnd(i + 3)} fill="#5f4a38" opacity={0.7} />)}
            <rect x={-900} y={188} width={3000} height={12} fill="#5f8a57" />
            <rect x={250} y={130} width={260} height={66} fill="#46525e" />
            <path d="M 236 132 L 380 88 L 524 132 Z" fill="#5a6875" />
            {/* shaft */}
            <rect x={290} y={180} width={180} height={670 * ramp(t, S("tower") + 0.1, 2.2)} fill="#0a0e13" stroke="#6d7d8c" strokeWidth={8} />
            {Array.from({ length: 12 }).map((_, i) => {
              const yy = 200 + frac(i / 12 - (falling ? 0 : 0)) * 640;
              return yy < 180 + 670 * ramp(t, S("tower") + 0.1, 2.2) - 10 ? <line key={i} x1={296} y1={yy} x2={312} y2={yy} stroke="#8ea0b0" strokeWidth={5} /> : null;
            })}
            {/* catcher */}
            <g opacity={ramp(t, T_SHAFT + 0.8, 0.5)}>
              <rect x={304} y={782 + bang * 14} width={152} height={62} rx={8} fill="#8f9aa4" />
              {Array.from({ length: 22 }).map((_, i) => (
                <circle key={i} cx={312 + rnd(i) * 136} cy={778 - rnd(i + 7) * 10 - bang * 120 * rnd(i + 12)} r={8} fill="#e6ebef" />
              ))}
            </g>
            <Arrow x1={570} y1={500} x2={570} y2={200} color={PAPER} o={ramp(t, T_155 - 0.3, 0.4)} w={8} />
            <Arrow x1={570} y1={540} x2={570} y2={845} color={PAPER} o={ramp(t, T_155 - 0.3, 0.4)} w={8} />
            <Txt x={600} y={522} size={62} anchor="start" o={ramp(t, T_155 - 0.3, 0.4)}>155 M</Txt>
            {/* capsule */}
            <g opacity={boxIn}>
              {t < T_DROP && <line x1={380} y1={130} x2={380} y2={capY} stroke="#aab6c0" strokeWidth={5} />}
              {falling && [0, 1, 2, 3, 4].map((i) => <line key={i} x1={332 + i * 24} y1={capY - 20} x2={332 + i * 24} y2={capY - 20 - 190 * p * (0.6 + 0.4 * rnd(i + Math.floor(t * 12)))} stroke={AIR} strokeWidth={4} opacity={0.55} />)}
              <rect x={326 + hang} y={capY} width={108} height={50} rx={8} fill="#c3ccd4" stroke={EMBER} strokeWidth={5} />
              <circle cx={380 + hang} cy={capY + 25} r={14} fill={EMBER} />
            </g>
            {/* zoom into the box */}
            <g opacity={boxIn}>
              <path d={`M ${438} ${capY + 5} L 930 240 M ${438} ${capY + 45} L 930 790`} stroke="rgba(255,157,60,0.45)" strokeWidth={4} strokeDasharray="10 10" />
              <g transform={`translate(0 ${bang * 18})`}>
                <rect x={930} y={230} width={780} height={570} rx={30} fill="#0c1219" stroke={EMBER} strokeWidth={8} />
                {falling && Array.from({ length: 12 }).map((_, i) => {
                  const x = i % 2 ? 1742 + rnd(i) * 90 : 820 + rnd(i) * 80;
                  const y = 850 - frac(t * (0.8 + 2.2 * p) + rnd(i + 5)) * 700;
                  return <line key={i} x1={x} y1={y} x2={x} y2={y + 60 + 90 * p} stroke={AIR} strokeWidth={5} opacity={0.5} />;
                })}
                <Convection x={1320} by={580} h={200} w={55} t={t} k={1 - round} n={44} spread={300} below={50} />
                <Vapor x={1320} y={550} r0={80} r1={250} t={t} o={round} n={50} color={AIR} inward speed={0.2} size={6} />
                <Candle x={1320} y={625} w={120} h={170} />
                <Flame x={1320} by={598} w={lerp(54, 74, round)} h={210} round={round} yellow={lerp(1, 0.92, round)} t={t} id="w2" />
                {/* a loose bolt that floats */}
                <g transform={`translate(${1540 + 20 * Math.sin(t)} ${770 - round * (180 + 20 * Math.sin(t * 1.4))}) rotate(${round * 60 + round * t * 30})`}>
                  <rect x={-12} y={-30} width={24} height={60} rx={4} fill="#9fb0bf" /><rect x={-24} y={-42} width={48} height={22} rx={5} fill="#c9d6e0" />
                </g>
                <Txt x={1320} y={285} size={46} color={AIR} o={win(t, T_WEIGHS, T_HIT - 0.1)}>NOTHING WEIGHS ANYTHING</Txt>
              </g>
            </g>
            <Clock x={720} y={300} text={`${fallS.toFixed(2)} S`} size={56} o={win(t, T_DROP, W("orbit", "to") + 0.3, 0.3)} color={t > T_FIVE - 0.2 ? YELLOW : PAPER} />
            <Txt x={1320} y={285} size={56} color={RED} o={win(t, T_180 - 0.5, S("orbit") + 0.2)}>180 KM/H → STOP</Txt>
          </g>
        </Svg>
      )}
      {orbit > 0 && (
        <AbsoluteFill style={{ opacity: orbit, background: "radial-gradient(ellipse at 30% 100%, #0d2238 0%, #060a10 60%)" }}>
          <Svg>
            {Array.from({ length: 90 }).map((_, i) => <circle key={i} cx={rnd(i + 2) * 1920} cy={rnd(i + 60) * 900} r={1 + 2 * rnd(i)} fill="#fff" opacity={0.35 + 0.3 * Math.sin(t * 2 + i)} />)}
            <Planet x={620} y={480} r={200} rot={t * 6} id="w2e" />
            <circle cx={620} cy={480} r={300} fill="none" stroke="rgba(244,239,230,0.35)" strokeWidth={4} strokeDasharray="10 12" />
            {(() => {
              const a = -1.9 + oa * 1.1;
              const x = 620 + 300 * Math.cos(a);
              const y = 480 + 300 * Math.sin(a);
              const f = ramp(t, T_FALLING - 0.3, 0.4);
              return (
                <g>
                  <path d={`M ${x} ${y - 10} L 1170 220 M ${x} ${y + 10} L 1170 760`} stroke="rgba(121,230,211,0.35)" strokeWidth={4} strokeDasharray="10 10" />
                  <g transform={`translate(${x} ${y}) rotate(${(a * 180) / Math.PI + 90})`}>
                    <rect x={-22} y={-13} width={44} height={26} rx={8} fill="#dfe6ec" />
                    <rect x={-84} y={-17} width={54} height={34} fill="#34609c" stroke="#9cc2ff" strokeWidth={3} />
                    <rect x={30} y={-17} width={54} height={34} fill="#34609c" stroke="#9cc2ff" strokeWidth={3} />
                  </g>
                  <Arrow x1={x} y1={y} x2={lerp(x, 620, 0.32)} y2={lerp(y, 480, 0.32)} color={RED} o={f} w={9} />
                  <Arrow x1={x} y1={y} x2={x - 120 * Math.sin(a)} y2={y + 120 * Math.cos(a)} color={AIR} o={f} w={9} />
                </g>
              );
            })()}
            <rect x={1170} y={210} width={580} height={560} rx={30} fill="#0c1219" stroke={AIR} strokeWidth={7} />
            <Vapor x={1460} y={480} r0={95} r1={270} t={t} o={ramp(t, T_ASTRO - 0.3, 0.5)} n={60} color={AIR} inward speed={0.17} size={7} />
            <Candle x={1460} y={560} w={120} h={130} />
            <Flame x={1460} by={530} w={88} h={200} round={1} yellow={0.92} t={t} id="w2o" o={ramp(t, T_ASTRO - 0.3, 0.6)} />
            <Txt x={1460} y={262} size={44} color={AIR} o={ramp(t, T_FALLING - 0.2, 0.4)}>FALLING, ALL THE TIME</Txt>
          </Svg>
        </AbsoluteFill>
      )}
    </>
  );
};

// ================= World 3: soot, and the hungry blue flame =================
const T_SPECKS = W("soot", "tiny");
const T_GLOWSOOT = W("soot", "glow");
const T_SWEEPS = W("soot", "sweeps");
const T_TIP = W("soot", "tip");
const T_TEN = W("blue", "ten");
const T_FADED = W("blue", "faded");
export const T_R2 = W("blue", "dim");
const T_FINGER = W("blue", "fingertip");
const T_DIED = W("box", "died");
const T_HOLES = W("box", "oxygen");
const T_CAGE = W("mir", "cage");
const T_45 = W("mir", "fortyfive");
const T_SMALL = W("hungry", "small");
const T_ISNT = W("hungry", "it");

export const World3: React.FC<{ t: number }> = ({ t }) => {
  const pair = 1 - ramp(t, S("box") - 0.4, 0.7);
  const second = 1 - pair;
  const secs = interpolate(t, [S("blue") + 0.3, T_FADED + 0.4], [0, 10], clamp);
  const yl = interpolate(t, [T_TEN - 0.3, T_FADED + 0.6], [0.95, 0], clamp);
  const boxS = interpolate(t, [S("box"), T_DIED + 1.2], [0, 60], clamp);
  const boxAlive = 1 - ramp(t, T_DIED + 1.0, 0.5);
  const boxO = ramp(t, S("box") - 0.2, 0.5) * (1 - ramp(t, S("hungry") - 0.3, 0.6));
  const mirO = ramp(t, S("mir") - 0.2, 0.5);
  const mm = interpolate(t, [S("mir") + 0.3, T_45 + 0.9], [0, 45], { ...clamp, easing: ease });
  const solo = ramp(t, S("hungry") - 0.3, 0.8);
  const eShift = 440 * (1 - ramp(t, S("blue") - 0.6, 0.9));
  const bShift = 460 * (1 - ramp(t, S("mir") - 0.5, 0.8));
  const danger = ramp(t, T_ISNT - 0.1, 0.4);
  const mx = lerp(1400, 960, solo);
  return (
    <>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 28% 45%, #2a1a10 0%, #0c0f14 55%, #05070a 100%)" }} />
      <AbsoluteFill style={{ opacity: second, background: "radial-gradient(ellipse at 50% 45%, #10202e 0%, #0a0f15 60%, #05070a 100%)" }} />
      <AbsoluteFill style={{ opacity: danger * (0.6 + 0.4 * Math.sin(t * 8)), background: "radial-gradient(ellipse at 50% 45%, rgba(255,92,77,0) 30%, rgba(255,60,40,0.45) 100%)" }} />
      <Svg>
        {pair > 0.01 && (
          <g opacity={pair}>
            <g transform={`translate(${eShift} 0)`}>
            <Txt x={520} y={175} size={46} color={EMBER}>ON EARTH</Txt>
            <Candle x={520} y={720} w={190} h={140} />
            <Flame x={520} by={680} w={120} h={460} round={0} yellow={1} t={t} id="w3e" />
            {Array.from({ length: 46 }).map((_, i) => {
              const p = frac(t * 0.42 * (0.8 + 0.4 * rnd(i + 2)) + rnd(i + 60));
              const on = ramp(t, T_SPECKS - 0.2, 0.4);
              const lit = t > T_GLOWSOOT - 0.4 && p > 0.12 ? 1 : 0;
              const wide = 78 * Math.sin(Math.PI * Math.min(1, p + 0.12)) * (rnd(i + 9) * 2 - 1);
              return <circle key={i} cx={520 + wide} cy={660 - 400 * p} r={8} fill={lit > 0.35 ? "#fff2b0" : "#2a1b14"} stroke={lit > 0.35 ? YELLOW : "#6b4a35"} strokeWidth={3} opacity={on} />;
            })}
            <g opacity={win(t, T_SPECKS, T_SWEEPS, 0.25)}>
              <line x1={590} y1={480} x2={730} y2={430} stroke={PAPER} strokeWidth={5} />
              <Txt x={745} y={425} size={46} anchor="start">SOOT = GLOWING CARBON</Txt>
            </g>
            {[-1, 1].map((s) => <Arrow key={s} x1={520 + s * 210} y1={690} x2={520 + s * 170} y2={330 - 20 * Math.sin(t * 5)} color={AIR} o={win(t, T_SWEEPS - 0.2, T_FADED, 0.4)} w={10} />)}
            <circle cx={520} cy={300} r={60 + 12 * Math.sin(t * 8)} fill="none" stroke={YELLOW} strokeWidth={6} opacity={win(t, T_TIP - 0.2, S("blue") + 0.6)} />
            </g>
            <g opacity={ramp(t, S("blue") - 0.1, 0.6)}>
              <Txt x={1380} y={175} size={46} color={AIR}>IN ORBIT</Txt>
              <Vapor x={1380} y={480} r0={130} r1={330} t={t} o={0.9} n={60} color={AIR} inward speed={0.17} size={7} />
              <Candle x={1380} y={590} w={150} h={190} />
              <Flame x={1380} by={562} w={lerp(135, 112, 1 - yl)} h={300} round={1} yellow={yl} t={t} id="w3o" o={lerp(1, 0.8, 1 - yl)} />
              <Clock x={1670} y={330} text={`${secs.toFixed(0)} S`} size={58} color={secs >= 9.5 ? BLUE : PAPER} />
              <g opacity={ramp(t, T_FINGER - 0.5, 0.4)}>
                <path d="M 1268 415 V 385 M 1492 415 V 385 M 1268 400 H 1492" stroke={PAPER} strokeWidth={6} />
                <Txt x={1380} y={350} size={44}>1.5 CM</Txt>
              </g>
            </g>
            <Stamp x={960} y={300} t={t} at={T_R2} text="RULE 2 BROKEN" until={S("box") - 0.1} />
          </g>
        )}
        {boxO > 0.01 && (
          <g opacity={boxO} transform={`translate(${bShift} 0)`}>
            <Txt x={500} y={165} size={46}>SPACE SHUTTLE</Txt>
            <rect x={240} y={210} width={520} height={470} rx={18} fill="rgba(160,190,215,0.08)" stroke="#8ea4b8" strokeWidth={12} />
            {[0, 1, 2, 3].map((i) => <g key={i}><circle cx={240} cy={290 + i * 100} r={13} fill={INK} stroke="#c5d4e1" strokeWidth={4} /><circle cx={760} cy={290 + i * 100} r={13} fill={INK} stroke="#c5d4e1" strokeWidth={4} /></g>)}
            {Array.from({ length: 14 }).map((_, i) => {
              const s = i % 2 ? 1 : -1;
              const p = frac(t * 0.22 + rnd(i));
              const y0 = 290 + (i % 4) * 100;
              return <circle key={i} cx={500 + s * lerp(330, 90, p)} cy={lerp(y0, 470, p)} r={8} fill={AIR} opacity={Math.sin(p * Math.PI) * (t > T_HOLES - 0.3 ? 1 : 0.5)} />;
            })}
            {Array.from({ length: 34 }).map((_, i) => {
              const s = i % 2 ? 1 : -1;
              const p = frac(t * 0.1 + rnd(i + 9));
              return <circle key={i} cx={500 + s * (290 + 110 * rnd(i))} cy={230 + 440 * rnd(i + 3) + 14 * Math.sin(t + i)} r={8} fill={AIR} opacity={0.75 * (0.5 + p * 0.5)} />;
            })}
            <Candle x={500} y={540} w={120} h={130} />
            <Flame x={500} by={514} w={lerp(50, 86, boxAlive)} h={200} round={1} yellow={0} t={t} id="w3b" o={boxAlive} />
            <Clock x={500} y={770} text={`${boxS.toFixed(0)} S`} size={64} color={boxS >= 59 ? RED : PAPER} />
          </g>
        )}
        {mirO > 0.01 && (
          <g opacity={mirO}>
            <Txt x={1400} y={165} size={46} o={1 - solo}>MIR STATION</Txt>
            <g opacity={(1 - solo) * ramp(t, T_CAGE - 0.6, 0.5)}>
              {Array.from({ length: 9 }).map((_, i) => <line key={i} x1={1160 + i * 60} y1={215} x2={1160 + i * 60} y2={680} stroke="#7f93a5" strokeWidth={5} />)}
              {Array.from({ length: 8 }).map((_, i) => <line key={i} x1={1160} y1={222 + i * 65} x2={1640} y2={222 + i * 65} stroke="#7f93a5" strokeWidth={5} />)}
            </g>
            <Vapor x={mx} y={470} r0={100} r1={lerp(420, 620, solo)} t={t} o={lerp(1, 0.75, solo)} n={Math.round(lerp(110, 60, solo))} color={AIR} inward speed={lerp(0.2, 0.1, solo)} size={8} />
            <Candle x={mx} y={540} w={120} h={lerp(130, 240, solo)} />
            <Flame x={mx} by={514} w={lerp(92, 80 + 12 * Math.sin(t * 2.6), solo)} h={200} round={1} yellow={0} t={t} id="w3m" />
            <Clock x={1400} y={770} text={`${mm.toFixed(0)} MIN`} size={64} color={mm >= 44.5 ? YELLOW : PAPER} o={1 - solo} />
            {["SMALL", "QUIET", "SHORT OF AIR"].map((w, i) => (
              <Txt key={w} x={[430, 430, 1490][i]} y={[400, 540, 470][i]} size={58} color={i === 2 ? AIR : PAPER} o={ramp(t, [T_SMALL, W("hungry", "quiet"), W("hungry", "short")][i] - 0.1, 0.3)}>{w}</Txt>
            ))}
            <Txt x={960} y={210} size={70} color={RED} o={danger}>NOT SAFE</Txt>
          </g>
        )}
      </Svg>
    </>
  );
};
void [STEEL, E, Glow, Easing];
