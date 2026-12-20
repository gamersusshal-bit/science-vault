import React from "react";
import { AbsoluteFill, Easing, interpolate } from "remotion";
import {
  AIR, Arrow, BLUE, Candle, Convection, Drop, EMBER, Fan, Flame, Glow, PAPER, Planet, RED, S, Shell, Stamp, Svg, Txt, VIOLET, Vapor, W, YELLOW, clamp, ease, frac, lerp, ramp, rnd,
  timeline, win,
} from "./shared";
import { Chamber, Ghost, RuleCard } from "./worldsA";

// ================= World 4: a real fire in a space station =================
const T_CAN = W("canister", "canister");
const T_OWNOX = W("canister", "oxygen");
const T_SHOT = W("canister", "shot");
const T_SIX = W("canister", "six");
const T_CEIL = W("smoke", "ceiling");
const T_WHEREVER = W("smoke", "it");
const T_PUSH = W("smoke", "push");
const T_FOOD = W("fans", "breeze");
const T_EARTHPUFF = W("blow", "earth");
const T_KILLS = W("blow", "kills");
const T_ORBITB = W("blow", "orbit");
export const T_R3 = W("blow", "alive");
const T_SHUT = W("blow", "shut");
const T_WENT = W("blow", "it");
const T_EXT = W("first", "extinguisher");
const T_CUT = W("first", "cutting");

const Cabin: React.FC<{ t: number; fan: number; red: number }> = ({ t, fan, red }) => (
  <g>
    <rect x={-40} y={140} width={2000} height={700} fill="#1a232c" />
    {Array.from({ length: 9 }).map((_, i) => (
      <g key={i}>
        <rect x={-20 + i * 222} y={142} width={206} height={96} rx={10} fill="#27323d" stroke="#3c4b59" strokeWidth={4} />
        <rect x={-20 + i * 222} y={742} width={206} height={96} rx={10} fill="#27323d" stroke="#3c4b59" strokeWidth={4} />
        <circle cx={20 + i * 222} cy={190} r={8} fill={Math.sin(t * 3 + i * 2) > 0 ? "#7ee081" : "#3c4b59"} />
        <rect x={50 + i * 222} y={770} width={100} height={12} rx={6} fill="#455463" />
      </g>
    ))}
    <rect x={-40} y={140} width={2000} height={700} fill={RED} opacity={red * (0.1 + 0.07 * Math.sin(t * 9))} />
    <Fan x={130} y={490} r={105} a={fan} />
    <g>
      <rect x={1770} y={370} width={130} height={240} rx={12} fill="#10161c" stroke="#5b6c7c" strokeWidth={8} />
      {[0, 1, 2, 3, 4].map((i) => <line key={i} x1={1785} y1={400 + i * 45} x2={1885} y2={400 + i * 45} stroke="#5b6c7c" strokeWidth={9} />)}
    </g>
  </g>
);

const Breeze: React.FC<{ t: number; o: number; phase: number; n?: number }> = ({ t, o, phase, n = 44 }) =>
  o <= 0.01 ? null : (
    <g opacity={o}>
      {Array.from({ length: n }).map((_, i) => {
        const p = frac(phase * (0.7 + 0.5 * rnd(i + 3)) + rnd(i + 8));
        const y = 300 + 380 * rnd(i + 21) + 16 * Math.sin(p * 9 + i);
        const x = 240 + 1520 * p;
        return <line key={i} x1={x} y1={y} x2={x - 44} y2={y} stroke={AIR} strokeWidth={6} strokeLinecap="round" opacity={Math.sin(p * Math.PI) * 0.9} />;
      })}
    </g>
  );

const Crew: React.FC<{ x: number; y: number; t: number; i: number; s: number }> = ({ x, y, t, i, s }) => (
  <g transform={`translate(${x} ${y + 10 * Math.sin(t * 1.4 + i)}) rotate(${10 * Math.sin(t * 0.8 + i * 2)}) scale(${s})`}>
    <rect x={-30} y={24} width={60} height={74} rx={22} fill={["#4f83a8", "#a86a4f", "#5d9270", "#7a6aa8", "#a8924f", "#a84f6f"][i]} />
    <circle r={32} fill={["#e3b591", "#c78d63", "#f0c9a6", "#a8714a", "#e3b591", "#d09a72"][i]} />
    <path d="M -32 -6 A 32 32 0 0 1 32 -6 Q 0 -22 -32 -6" fill="#2a2019" />
    <rect x={-22} y={2} width={44} height={28} rx={12} fill="#dfe6ec" stroke="#7b8894" strokeWidth={3} />
  </g>
);

export const World4: React.FC<{ t: number }> = ({ t }) => {
  const can = ramp(t, S("canister") - 0.4, 0.5) * (1 - ramp(t, S("smoke") + 0.2, 0.6));
  const jet = ramp(t, T_CAN + 0.2, 0.5);
  const smoke = ramp(t, S("smoke") - 0.6, 0.8) * (1 - ramp(t, S("fans") + 0.2, 0.8));
  const push = ramp(t, T_WHEREVER - 0.2, 1.2);
  const mid = ramp(t, S("fans") - 0.1, 0.6) * (1 - ramp(t, S("blow") + 0.7, 0.6));
  const split = ramp(t, S("blow") + 0.7, 0.7) * (1 - ramp(t, S("first") - 0.3, 0.6));
  const list = ramp(t, S("first") - 0.2, 0.6);
  const fanOn = t < T_SHUT ? 1 : 0;
  const listOff = ramp(t, T_CUT - 0.1, 0.5);
  // fan angle: spins until the air is shut off, spins again for the last line until it is cut
  const a1 = Math.min(t, T_SHUT) * 420 + (1 - Math.exp(-Math.max(0, t - T_SHUT) * 3)) * 140;
  const a2 = t > S("first") ? (Math.min(t, T_CUT) - S("first")) * 420 : 0;
  const phase = Math.min(t, T_SHUT) * 0.36 + (t > S("first") ? (Math.min(t, T_CUT) - S("first")) * 0.36 : 0);
  const fed = ramp(t, T_FOOD - 0.3, 1.0);
  const puff = ramp(t, T_EARTHPUFF, 0.3) * (1 - ramp(t, T_KILLS + 0.7, 0.4));
  const eAlive = 1 - ramp(t, T_KILLS - 0.1, 0.3);
  const oGrow = ramp(t, T_ORBITB + 0.3, 0.8);
  const oAlive = 1 - ramp(t, T_WENT - 0.1, 0.5);
  const sBreeze = t < T_SHUT ? ramp(t, T_ORBITB, 0.5) : 1 - ramp(t, T_SHUT, 0.5);
  return (
    <>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, #0b1016 0%, #0d141b 60%, #06090d 100%)" }} />
      <Svg>
        <Cabin t={t} fan={a1 + a2} red={can * jet + smoke * 0.6 + list * (1 - listOff) * 0.7} />
        {/* the oxygen canister */}
        {can > 0.01 && (
          <g opacity={can}>
            <rect x={380} y={410} width={170} height={150} rx={22} fill="#8e9aa5" stroke="#cdd6de" strokeWidth={6} />
            <rect x={405} y={440} width={120} height={46} rx={8} fill="#27313a" />
            <Txt x={465} y={464} size={34} color={AIR} spacing={1}>O₂</Txt>
            <g opacity={jet}>
              <Glow x={860} y={485} r={420} color={EMBER} o={0.8} id="jet" />
              {[1, 0.72, 0.44].map((k, i) => {
                const len = (t > T_SHOT - 0.2 ? lerp(380, 640, ramp(t, T_SHOT - 0.2, 0.5)) : 380) * jet * k * (1 + 0.05 * Math.sin(t * 31 + i * 2));
                const h = 92 * k * (1 + 0.09 * Math.sin(t * 23 + i));
                return <path key={i} d={`M 548 ${485 - h * 0.3} Q ${548 + len * 0.45} ${485 - h * 1.25} ${548 + len} ${485 + 9 * Math.sin(t * 19)} Q ${548 + len * 0.45} ${485 + h * 1.25} 548 ${485 + h * 0.3} Z`} fill={["#ff6a2a", YELLOW, "#fff6dc"][i]} opacity={0.92} />;
              })}
              {Array.from({ length: 26 }).map((_, i) => {
                const p = frac(t * 1.5 + rnd(i));
                return <circle key={i} cx={560 + 760 * p} cy={485 + (rnd(i + 5) - 0.5) * 230 * p} r={5} fill={YELLOW} opacity={1 - p} />;
              })}
            </g>
            <Txt x={465} y={370} size={44} color={AIR} o={win(t, T_OWNOX - 0.1, T_SHOT, 0.25)}>MAKES ITS OWN OXYGEN</Txt>
            <g opacity={ramp(t, T_SHOT + 0.3, 0.4)}>
              <path d="M 552 620 V 590 M 1186 620 V 590 M 552 605 H 1186" stroke={PAPER} strokeWidth={6} />
              <Txt x={869} y={655} size={50}>ABOUT 3 FEET</Txt>
            </g>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <g key={i} opacity={ramp(t, T_SIX - 0.4 + i * 0.1, 0.25)}>
                <Crew x={1400 + (i % 3) * 130} y={350 + Math.floor(i / 3) * 210} t={t} i={i} s={1} />
              </g>
            ))}
          </g>
        )}
        {/* smoke follows the fans */}
        {smoke > 0.01 && (
          <g opacity={smoke}>
            <Breeze t={t} o={push * 0.7} phase={phase} n={26} />
            {Array.from({ length: 60 }).map((_, i) => {
              const a = rnd(i) * 6.283;
              const d = 40 + 170 * Math.sqrt(rnd(i + 14));
              const bx = 820 + d * Math.cos(a + t * 0.15);
              const by = 490 + d * 0.8 * Math.sin(a + t * 0.15);
              const p = frac(t * 0.28 + rnd(i + 33));
              const px = lerp(760, 1760, p);
              const py = 490 + (by - 490) * lerp(1, 0.45, p) + 18 * Math.sin(p * 10 + i);
              return <circle key={i} cx={lerp(bx, px, push)} cy={lerp(by, py, push)} r={34 + 22 * rnd(i + 2)} fill={i % 3 ? "#8c969f" : "#6b757e"} opacity={0.32 * lerp(1, Math.sin(p * Math.PI) * 1.3, push)} />;
            })}
            <g opacity={win(t, S("smoke") + 0.3, T_WHEREVER, 0.25)}>
              <Arrow x1={820} y1={400} x2={820} y2={265} color={PAPER} w={11} />
              <path d={`M 770 290 L 870 380 M 870 290 L 770 380`} stroke={RED} strokeWidth={14} strokeLinecap="round" opacity={ramp(t, T_CEIL - 0.3, 0.3)} />
              <Txt x={880} y={300} size={46} anchor="start">NO “UP” FOR SMOKE</Txt>
            </g>
            <g opacity={ramp(t, T_PUSH - 0.4, 0.4)}>
              <circle cx={1835} cy={320} r={26} fill={Math.sin(t * 14) > 0 ? RED : "#4a1d1a"} stroke={PAPER} strokeWidth={4} />
              <Txt x={1790} y={320} size={44} anchor="end">DETECTOR AT THE VENT</Txt>
            </g>
          </g>
        )}
        {/* a flame in the fan's breeze */}
        {mid > 0.01 && (
          <g opacity={mid}>
            <Breeze t={t} o={1} phase={phase} n={60} />
            <Candle x={960} y={590} w={130} h={150} />
            <Flame x={960} by={562} w={lerp(62, 108, fed)} h={220} round={lerp(1, 0.6, fed)} yellow={lerp(0, 0.95, fed)} t={t} id="w4m" lean={fed * 46} />
            <Txt x={960} y={300} size={54} color={AIR} o={ramp(t, T_FOOD - 0.1, 0.4)}>BREEZE = FOOD</Txt>
          </g>
        )}
        {/* Earth puff vs orbit breeze */}
        {split > 0.01 && (
          <g opacity={split} transform="translate(960 540) scale(0.93) translate(-960 -546)">
            <rect x={30} y={240} width={900} height={590} rx={26} fill="#1d1712" stroke={EMBER} strokeWidth={6} />
            <rect x={990} y={240} width={900} height={590} rx={26} fill="#0e1820" stroke={BLUE} strokeWidth={6} />
            <Txt x={480} y={290} size={46} color={EMBER}>EARTH: ONE PUFF</Txt>
            <Txt x={1440} y={290} size={46} color={AIR}>{t < T_SHUT ? "ORBIT: LIGHT BREEZE" : "ORBIT: AIR OFF"}</Txt>
            <Candle x={540} y={650} w={130} h={170} />
            <Convection x={540} by={620} h={210} w={55} t={t} k={eAlive * (1 - puff)} n={36} spread={280} below={40} />
            <Flame x={540} by={622} w={56} h={220} round={0} yellow={1} t={t} id="w4e" o={eAlive} lean={puff * 90} />
            {Array.from({ length: 22 }).map((_, i) => {
              const p = frac(t * 1.6 + rnd(i));
              return <line key={i} x1={80 + 700 * p} y1={500 + 130 * rnd(i + 4)} x2={10 + 700 * p + 10} y2={500 + 130 * rnd(i + 4)} stroke={AIR} strokeWidth={8} strokeLinecap="round" opacity={puff * Math.sin(p * Math.PI)} />;
            })}
            {Array.from({ length: 12 }).map((_, i) => {
              const p = frac(t * 0.4 + i / 12);
              return <circle key={i} cx={540 + 34 * Math.sin(p * 7 + i)} cy={600 - 250 * p} r={9 + 18 * p} fill="#9aa4ad" opacity={(1 - eAlive) * 0.5 * (1 - p)} />;
            })}
            <Candle x={1440} y={650} w={130} h={170} />
            {Array.from({ length: 30 }).map((_, i) => {
              const p = frac(phase * 0.9 * (0.7 + 0.5 * rnd(i + 3)) + rnd(i));
              const y = 400 + 260 * rnd(i + 12);
              return <line key={i} x1={1030 + 800 * p} y1={y} x2={990 + 800 * p + 10} y2={y} stroke={AIR} strokeWidth={6} strokeLinecap="round" opacity={sBreeze * Math.sin(p * Math.PI)} />;
            })}
            <Flame x={1440} by={622} w={lerp(60, 100, oGrow) * lerp(0.35, 1, oAlive)} h={220} round={lerp(1, 0.6, oGrow * sBreeze)} yellow={0.95 * oGrow * sBreeze} t={t} id="w4o" o={oAlive} lean={sBreeze * 40} />
            {t > T_SHUT && Array.from({ length: 10 }).map((_, i) => <circle key={i} cx={1440 + 110 * (rnd(i) - 0.5) + 12 * Math.sin(t + i)} cy={560 + 100 * (rnd(i + 5) - 0.5)} r={20} fill="#9aa4ad" opacity={0.35 * (1 - oAlive)} />)}
            <Stamp x={1440} y={420} t={t} at={T_R3} text="RULE 3 BROKEN" size={50} until={T_SHUT - 0.1} />
            {fanOn ? null : <Txt x={1440} y={400} size={60} color={RED} o={ramp(t, T_WENT, 0.3)}>OUT</Txt>}
          </g>
        )}
        {/* what the crew does first */}
        {list > 0.01 && (
          <g opacity={list}>
            <Breeze t={t} o={1 - listOff} phase={phase} n={50} />
            <Candle x={560} y={590} w={120} h={150} />
            <Flame x={560} by={560} w={lerp(100, 42, listOff)} h={220} round={lerp(0.6, 1, listOff)} yellow={0.95 * (1 - listOff)} t={t} id="w4l" lean={(1 - listOff) * 50} o={1 - 0.75 * ramp(t, T_CUT + 0.5, 0.8)} />
            {["CUT THE AIRFLOW", "CUT THE POWER", "EXTINGUISHER"].map((s, i) => {
              const o = i === 0 ? ramp(t, T_CUT - 0.15, 0.35) : i === 1 ? ramp(t, T_CUT + 0.5, 0.4) : ramp(t, T_EXT - 0.2, 0.35);
              const hot = i === 0 && t > T_CUT - 0.1;
              return (
                <g key={s} opacity={o}>
                  <rect x={900} y={300 + i * 140} width={780} height={112} rx={22} fill={hot ? AIR : "#121920"} stroke={hot ? AIR : "#5b6c7c"} strokeWidth={5} />
                  <text x={960} y={358 + i * 140} fontFamily='"Space Grotesk"' fontWeight={700} fontSize={54} fill={hot ? "#05070a" : PAPER} dominantBaseline="middle">{`${i + 1}   ${s}`}</text>
                </g>
              );
            })}
          </g>
        )}
      </Svg>
    </>
  );
};

// ================= World 5: Earth, Moon, orbit =================
const T_STRONG = W("between", "strong");
const T_TORN = W("between", "torn");
const T_INORBIT = W("between", "orbit");
const T_MOON = W("between", "moon");
const T_SLOWLY = W("moon", "slowly");
const T_FEED = W("moon", "enough");
const T_NOTBLOW = W("moon", "not");
const T_MIGHT = W("moon", "might");
const T_FOUR_S = W("samples", "four");
const T_FIRE = W("samples", "fire");

export const World5: React.FC<{ t: number }> = ({ t }) => {
  const focus = ramp(t, T_MOON - 0.2, 0.8);
  const lab = ramp(t, S("samples") - 0.4, 1.0);
  const tear = ramp(t, T_TORN - 0.4, 0.7);
  const eOff = frac(t * 0.9);
  const col = (i: number) => 330 + i * 630;
  const panel = (i: number, name: string, color: string, o: number, children: React.ReactNode) => (
    <g opacity={o} transform={i === 1 ? `translate(${col(1)} 500) scale(${lerp(0.94, 1, focus)}) translate(${-col(1)} -500)` : `translate(${col(i) + (i ? 40 : -40) * focus} 520) scale(${lerp(0.94, 0.74, focus)}) translate(${-col(i)} -520)`}>
      <rect x={col(i) - 285} y={150} width={570} height={690} rx={28} fill={["#17130f", "#14161a", "#0b131c"][i]} stroke={color} strokeWidth={i === 1 && focus > 0.5 ? 10 : 5} />
      {children}
      <Txt x={col(i)} y={200} size={50} color={color}>{name}</Txt>
    </g>
  );
  return (
    <>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 30%, #18222d 0%, #090c10 70%)" }} />
      {lab < 1 && (
        <Svg>
          <g opacity={1 - lab}>
            {panel(0, "EARTH", EMBER, lerp(1, 0.5, focus), (
              <g>
                <rect x={col(0) - 280} y={770} width={560} height={64} fill="#3d5a3a" />
                <rect x={col(0) - 70} y={690} width={140} height={80} rx={8} fill="#8a5a3a" />
                <Convection x={col(0)} by={680} h={260} w={80} t={t} k={1} n={60} speed={1.0} spread={250} below={30} />
                <Flame x={col(0)} by={690 - tear * 190 * eOff} w={58 * (1 - 0.5 * tear * eOff)} h={240 * (1 - 0.4 * tear * eOff)} round={0} yellow={0.9} t={t * 1.6} id="w5e" o={1 - tear * ramp(eOff, 0.45, 0.5)} />
                <Txt x={col(0)} y={265} size={40} o={ramp(t, T_STRONG - 0.2, 0.3)}>{tear > 0.4 ? "FLAME TORN OFF" : "WIND TOO STRONG"}</Txt>
              </g>
            ))}
            {panel(1, "MOON", YELLOW, lerp(0.25, 1, focus), (
              <g>
                <path d={`M ${col(1) - 280} 834 V 776 Q ${col(1) - 140} 750 ${col(1)} 768 T ${col(1) + 280} 772 V 834 Z`} fill="#8b8983" />
                {[-210, -120, 150, 225].map((d, i) => <ellipse key={i} cx={col(1) + d} cy={800} rx={30 - i * 3} ry={8} fill="#66645f" />)}
                <rect x={col(1) - 70} y={690} width={140} height={80} rx={8} fill="#8a5a3a" />
                <g opacity={focus}>
                  <Convection x={col(1)} by={680} h={260} w={90} t={t} k={1} n={54} speed={0.26} spread={250} below={30} />
                  <Flame x={col(1)} by={690} w={lerp(70, 92, ramp(t, T_FEED, 0.8))} h={lerp(230, 290, ramp(t, T_FEED, 0.8))} round={0.28} yellow={0.75} t={t * 0.55} id="w5m" />
                </g>
                <Txt x={col(1)} y={265} size={40} o={win(t, T_SLOWLY - 0.2, T_FEED - 0.1, 0.25)}>SLOW, GENTLE RISE</Txt>
                <Txt x={col(1)} y={265} size={40} color={AIR} o={win(t, T_FEED, T_NOTBLOW - 0.1, 0.2)}>FED ✓</Txt>
                <Txt x={col(1)} y={265} size={40} color={AIR} o={win(t, T_NOTBLOW, T_MIGHT - 0.8, 0.25)}>NOT BLOWN AWAY</Txt>
                <Txt x={col(1)} y={265} size={40} color={YELLOW} o={ramp(t, T_MIGHT - 0.5, 0.3)}>MIGHT BURN HERE</Txt>
              </g>
            ))}
            {panel(2, "ORBIT", BLUE, lerp(lerp(0.35, 1, ramp(t, T_INORBIT - 0.4, 0.4)), 0.5, focus), (
              <g>
                {Array.from({ length: 30 }).map((_, i) => <circle key={i} cx={col(2) - 270 + 540 * rnd(i + 3)} cy={300 + 520 * rnd(i + 14)} r={2.5} fill="#fff" opacity={0.4 + 0.3 * Math.sin(t * 2 + i)} />)}
                <g transform={`translate(0 ${10 * Math.sin(t)})`}>
                  <rect x={col(2) - 70} y={610} width={140} height={80} rx={8} fill="#8a5a3a" />
                  <Vapor x={col(2)} y={560} r0={80} r1={230} t={t} o={0.9} n={30} color={AIR} inward speed={0.12} size={6} />
                  <Flame x={col(2)} by={600} w={56 + 4 * Math.sin(t * 2)} h={200} round={1} yellow={0} t={t} id="w5o" o={0.85} />
                </g>
                <Txt x={col(2)} y={265} size={40} o={ramp(t, T_INORBIT, 0.3)}>NO RISING WIND</Txt>
              </g>
            ))}
          </g>
        </Svg>
      )}
      {lab > 0 && (
        <AbsoluteFill style={{ opacity: lab, background: "linear-gradient(180deg, #030406 0%, #0a0c10 70%)" }}>
          <Svg>
            {Array.from({ length: 80 }).map((_, i) => <circle key={i} cx={rnd(i + 6) * 1920} cy={rnd(i + 46) * 560} r={1 + 1.8 * rnd(i)} fill="#fff" opacity={0.4 + 0.3 * Math.sin(t * 1.7 + i)} />)}
            <Planet x={290} y={300} r={88} rot={t * 5} id="w5lab" />
            <path d="M -50 1100 V 730 Q 300 690 700 735 T 1400 715 T 1980 740 V 1100 Z" fill="#77756f" />
            <path d="M -50 1100 V 800 Q 400 770 900 810 T 1980 800 V 1100 Z" fill="#5c5a55" />
            {[[220, 850, 60], [1700, 830, 80], [520, 780, 34], [1500, 770, 30]].map(([x, y, r], i) => <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.22} fill="#47453f" />)}
            {/* sealed chamber */}
            <path d="M 620 740 L 560 820 M 1300 740 L 1360 820" stroke="#aeb9c2" strokeWidth={16} strokeLinecap="round" />
            <rect x={540} y={270} width={840} height={480} rx={70} fill="#121a22" stroke="#cbd5dd" strokeWidth={16} />
            {Array.from({ length: 16 }).map((_, i) => <circle key={i} cx={600 + i * 48} cy={290} r={6} fill="#8d9aa5" />)}
            <Txt x={960} y={215} size={46} color={YELLOW}>SEALED CHAMBER · OWN AIR SUPPLY</Txt>
            {[0, 1, 2, 3].map((i) => {
              const x = 660 + i * 200;
              const a = ramp(t, T_FOUR_S + i * 0.22, 0.35);
              const f = ramp(t, T_FIRE - 0.3 + i * 0.5, 0.6);
              return (
                <g key={i} opacity={a}>
                  <rect x={x - 46} y={470} width={92} height={210} rx={6} fill={["#d8cdb7", "#b7c7d8", "#cbb7d8", "#b9d8c0"][i]} />
                  <rect x={x - 46} y={470 + 210 * (1 - f * 0.35)} width={92} height={210 * f * 0.35} fill="#1d1613" />
                  <rect x={x - 60} y={680} width={120} height={18} fill="#8d9aa5" />
                  <Flame x={x} by={640} w={50 * f + 1} h={230 * f + 2} round={0.25} yellow={0.85} t={t * 0.6 + i * 2} id={`w5s${i}`} o={f} />
                </g>
              );
            })}
          </Svg>
        </AbsoluteFill>
      )}
    </>
  );
};

// ================= World 6: the cool flame =================
const T_GLOWED = W("drop", "glowed");
const T_FADEDOUT = W("drop", "faded");
const T_END = W("drop", "it");
export const T_R4 = W("shrink", "burning");
const T_SENS = W("shrink", "sensors");
const T_NOEYE = W("shrink", "no");
const T_NAME = W("cool", "cool");
const T_500 = W("cool", "five");
const T_STOVE = W("cool", "stove");
const T_1700 = W("cool", "seventeen");
const T_FLICK = W("flicker", "flicker");
const T_RISING = W("flicker", "rising");
const T_RIGHT = W("diesel", "in");
const T_FIRST = W("diesel", "first");
const T_TRIG = W("diesel", "trigger");
const T_CLEAN = W("diesel", "understand");

export const World6: React.FC<{ t: number }> = ({ t }) => {
  const dropO = 1 - ramp(t, S("flicker") - 0.4, 0.6);
  const alive = ramp(t, T_GLOWED - 1.2, 0.8) * (1 - ramp(t, T_FADEDOUT, 0.9));
  const ghost = ramp(t, T_NOEYE - 0.3, 1.2);
  const r = interpolate(t, [T_GLOWED - 1, S("flicker")], [84, 34], clamp);
  const DX = 1320;
  const DY = 480;
  const graph = ramp(t, T_GLOWED - 0.8, 0.6) * (1 - ramp(t, S("cool") - 0.3, 0.5));
  const bars = ramp(t, T_NAME + 0.1, 0.5) * dropO;
  // graph: x from T_GLOWED-1 to S(cool)
  const g0 = T_GLOWED - 1;
  const g1 = S("cool");
  const gx = (tt: number) => 170 + 640 * ((tt - g0) / (g1 - g0));
  const now = Math.min(t, g1);
  const size = (tt: number) => 300 + 300 * ((tt - g0) / (g1 - g0)) * 0.75;
  const light = (tt: number) => 720 - 380 * ramp(tt, g0 + 0.1, 0.8) * (1 - ramp(tt, T_FADEDOUT, 0.9)) + 5 * Math.sin(tt * 20) * (tt < T_FADEDOUT + 0.5 ? 1 : 0.2);
  const poly = (f: (x: number) => number) => {
    let d = "";
    for (let i = 0; i <= 80; i++) {
      const tt = lerp(g0, Math.max(g0 + 0.01, now), i / 80);
      d += `${i ? "L" : "M"} ${gx(tt).toFixed(1)} ${f(tt).toFixed(1)} `;
    }
    return d;
  };
  const eO = ramp(t, S("flicker") - 0.3, 0.6) * (1 - ramp(t, S("diesel") - 0.3, 0.6));
  const flickK = t > T_FLICK - 0.2 ? Math.max(0, 1 - frac((t - T_FLICK) * 0.8) * 2.6) : 1;
  const dO = ramp(t, S("diesel") - 0.2, 0.6);
  // engine cycle: cool flame then hot flame, looping on the narration's words the first time
  const comp = t < T_TRIG ? ramp(t, T_RIGHT - 0.6, 1.0) : 1 - ramp(t, T_TRIG + 0.5, 0.9) * (1 - ramp(t, T_CLEAN + 0.2, 0.9)) - 0;
  const py = lerp(720, 470, comp);
  const cf = t < T_CLEAN ? ramp(t, T_FIRST - 0.7, 0.5) * (1 - ramp(t, T_TRIG + 0.2, 0.3)) : ramp(t, T_CLEAN + 1.1, 0.4) * (1 - ramp(t, T_CLEAN + 1.8, 0.3));
  const hf = t < T_CLEAN ? ramp(t, T_TRIG + 0.1, 0.3) * (1 - ramp(t, T_TRIG + 1.5, 0.8)) : ramp(t, T_CLEAN + 1.7, 0.3);
  return (
    <>
      <Chamber t={t} tint="#16142a" />
      <Svg>
        {dropO > 0.01 && (
          <g opacity={dropO}>
            <Shell x={DX} y={DY} r={250 + 6 * Math.sin(t * 6)} o={alive} color={EMBER} inner={BLUE} id="w6h" t={t} />
            <Shell x={DX} y={DY} r={205} o={ghost * (0.85 + 0.15 * Math.sin(t * 2))} color={VIOLET} inner="#6a4cff" id="w6c" t={t} />
            <Vapor x={DX} y={DY} r0={r} r1={230} t={t} o={ramp(t, S("drop"), 0.6)} n={80} color="#ffc685" speed={0.4} size={5} />
            <Vapor x={DX} y={DY} r0={240} r1={420} t={t} o={ghost * 0.8} n={46} color={VIOLET} speed={0.3} size={6} />
            <Drop x={DX} y={DY} r={t < S("drop") ? 84 : r} t={t} />
            <circle cx={DX} cy={DY} r={88} fill="none" stroke={PAPER} strokeWidth={4} strokeDasharray="10 12" opacity={ramp(t, S("shrink"), 0.4)} transform={`rotate(${t * 20} ${DX} ${DY})`} />
            {/* a line of drops waiting their turn */}
            {[0, 1, 2].map((i) => <g key={i} opacity={win(t, S("drop") + 0.2 + i * 0.25, T_GLOWED - 0.3, 0.3)}><Drop x={260 + i * 250} y={480 + 24 * Math.sin(t * 1.2 + i * 2)} r={52} t={t + i} /><Shell x={260 + i * 250} y={480 + 24 * Math.sin(t * 1.2 + i * 2)} r={115} o={win(t, S("drop") + 1.2 + i * 0.95, S("drop") + 2.5 + i * 0.95, 0.3)} color={EMBER} inner={BLUE} id={`w6q${i}`} t={t} /></g>)}
            <Txt x={DX} y={180} size={44} color={VIOLET} o={ghost * (1 - ramp(t, T_NAME - 0.3, 0.3))}>FALSE COLOUR: YOU COULDN'T SEE IT</Txt>
            <Txt x={DX} y={180} size={64} color={VIOLET} o={ramp(t, T_NAME, 0.3)}>COOL FLAME</Txt>
            <Txt x={DX} y={180} size={50} color={PAPER} o={win(t, T_END, S("shrink") + 0.1, 0.25)}>FLAME OUT</Txt>
            <Stamp x={DX} y={770} t={t} at={T_R4} text="RULE 4 BROKEN" size={54} until={S("cool") - 0.2} />
          </g>
        )}
        {graph > 0.01 && (
          <g opacity={graph}>
            <rect x={110} y={210} width={760} height={580} rx={24} fill="rgba(9,12,16,0.9)" stroke="#42505d" strokeWidth={5} />
            {[0, 1, 2, 3].map((i) => <line key={i} x1={150} x2={830} y1={320 + i * 120} y2={320 + i * 120} stroke="#2a3540" strokeWidth={3} />)}
            <path d={poly(light)} fill="none" stroke={YELLOW} strokeWidth={9} strokeLinejoin="round" />
            <path d={poly(size)} fill="none" stroke="#e59a45" strokeWidth={9} strokeLinejoin="round" />
            <circle cx={gx(now)} cy={size(now)} r={14 + 4 * Math.sin(t * 8)} fill="#e59a45" stroke={PAPER} strokeWidth={4} />
            <circle cx={gx(now)} cy={light(now)} r={12} fill={YELLOW} />
            <Txt x={150} y={255} size={40} color="#e59a45" anchor="start">DROP SIZE</Txt>
            <Txt x={830} y={255} size={40} color={YELLOW} anchor="end">VISIBLE LIGHT</Txt>
            <Txt x={590} y={640} size={42} color={PAPER} o={ramp(t, T_SENS, 0.3)}>STILL BURNING FUEL</Txt>
          </g>
        )}
        {bars > 0.01 && (
          <g opacity={bars}>
            {[
              { x: 300, v: 500 * ramp(t, T_500 - 0.2, 0.9), c: VIOLET, l: "COOL FLAME", o: 1 },
              { x: 680, v: 1700 * ramp(t, T_STOVE, T_1700 - T_STOVE + 0.5), c: EMBER, l: "GAS STOVE", o: ramp(t, T_STOVE - 0.4, 0.3) },
            ].map((b) => (
              <g key={b.l} opacity={b.o}>
                <rect x={b.x - 80} y={230} width={160} height={500} rx={20} fill="#121920" stroke="#42505d" strokeWidth={5} />
                <rect x={b.x - 80} y={730 - 500 * (b.v / 2050)} width={160} height={500 * (b.v / 2050)} rx={20} fill={b.c} />
                <Txt o={ramp(t, T_500 - 0.4, 0.3)} x={b.x} y={730 - 500 * (b.v / 2050) - 36} size={52}>{`~${Math.round(b.v / 10) * 10}°C`}</Txt>
                <Txt x={b.x} y={780} size={40} color={b.c}>{b.l}</Txt>
              </g>
            ))}
          </g>
        )}
        {/* the same thing on Earth */}
        {eO > 0.01 && (
          <g opacity={eO}>
            <rect x={-40} y={-40} width={2000} height={1200} fill="#14110e" />
            <Txt x={960} y={185} size={48} color={EMBER}>ON EARTH</Txt>
            <line x1={960} y1={210} x2={960} y2={480} stroke="#7d8892" strokeWidth={5} />
            <Convection x={960} by={540} h={250} w={130} t={t} k={1} n={90} speed={0.75} spread={620} below={120} />
            <g transform={`translate(0 ${-70 * (1 - flickK)})`}>
              <Shell x={960} y={510} r={150} o={flickK * 0.9} color={VIOLET} inner="#6a4cff" id="w6e" t={t} />
            </g>
            {Array.from({ length: 40 }).map((_, i) => {
              const p = frac(t * 0.8 + rnd(i));
              return <circle key={i} cx={960 + (rnd(i + 8) - 0.5) * 230 * (1 - 0.4 * p)} cy={500 - 360 * p} r={8} fill={VIOLET} opacity={ramp(t, T_RISING - 0.3, 0.4) * (1 - p)} />;
            })}
            <Drop x={960} y={510} r={54} t={t} />
            <Arrow x1={1240} y1={640} x2={1240} y2={300 - 20 * Math.sin(t * 6)} color={EMBER} o={ramp(t, T_RISING - 0.2, 0.3)} w={14} />
            <Txt x={1280} y={470} size={46} anchor="start" o={ramp(t, T_RISING - 0.1, 0.3)}>CARRIED OFF TOO SOON</Txt>
          </g>
        )}
        {/* diesel cylinder */}
        {dO > 0.01 && (
          <g opacity={dO}>
            <rect x={-40} y={-40} width={2000} height={1200} fill="#10151b" />
            <rect x={600} y={240} width={40} height={600} fill="#8593a0" /><rect x={1280} y={240} width={40} height={600} fill="#8593a0" />
            <rect x={600} y={200} width={720} height={50} fill="#a5b2be" />
            <rect x={925} y={160} width={70} height={130} rx={8} fill="#d5dde4" />
            <rect x={640} y={250} width={640} height={py - 250} fill="#1a222b" />
            {Array.from({ length: 70 }).map((_, i) => {
              const x = 660 + 600 * frac(rnd(i) + 0.02 * Math.sin(t * 3 + i));
              const y = 265 + (py - 290) * rnd(i + 17);
              return <circle key={i} cx={x} cy={y} r={6} fill={hf > 0.4 ? YELLOW : AIR} opacity={0.5} />;
            })}
            {[-1, 0, 1].map((k) => (
              <g key={k} opacity={Math.max(cf, hf * 0.3, ramp(t, T_FIRST - 1.2, 0.3) * (t < T_TRIG + 1 ? 1 : 0))}>
                <path d={`M 960 290 L ${960 + k * 210 - 34} ${Math.min(py - 30, 430)} L ${960 + k * 210 + 34} ${Math.min(py - 30, 430)} Z`} fill="#e59a45" opacity={0.6} />
              </g>
            ))}
            {[-210, 0, 210].map((d, i) => <Shell key={i} x={960 + d} y={Math.min(py - 80, 390)} r={92} o={cf} color={VIOLET} inner="#6a4cff" id={`dc${i}`} t={t + i} />)}
            <g opacity={hf}>
              <Glow x={960} y={(250 + py) / 2} r={520} color={EMBER} o={1} id="dh" />
              <rect x={640} y={250} width={640} height={py - 250} fill={EMBER} opacity={0.55 + 0.1 * Math.sin(t * 25)} />
              <ellipse cx={960} cy={(250 + py) / 2} rx={270} ry={(py - 250) * 0.42} fill="#fff0c2" opacity={0.8} />
            </g>
            <rect x={644} y={py} width={632} height={110} rx={10} fill="#c2ccd5" />
            <path d={`M 644 ${py + 30} H 1276 M 644 ${py + 56} H 1276`} stroke="#6f7e8b" strokeWidth={8} />
            <rect x={925} y={py + 110} width={70} height={400} fill="#93a1ad" />
            <Txt x={330} y={400} size={48} color={VIOLET} o={ramp(t, T_FIRST - 0.5, 0.3)}>1  COOL FLAME</Txt>
            <Txt x={1590} y={400} size={48} color={EMBER} o={ramp(t, T_TRIG, 0.3)}>2  HOT FLAME</Txt>
            <Txt x={330} y={560} size={48} o={1 - ramp(t, T_FIRST - 0.7, 0.2)}>DIESEL ENGINE</Txt>
          </g>
        )}
      </Svg>
    </>
  );
};

// ================= World 7: the rules of Earth, and the frame the video opened on =================
const CAUSE = ["HOT GAS RISES", "SOOT GLOWS", "ALREADY HAS AIR", "FLAME WE CAN SEE"];
const CAUSE_AT = [W("climax", "hot"), W("climax", "soot"), W("climax", "already"), W("climax", "those")];
const CARD_AT = [S("climax"), W("climax", "it's"), W("climax", "a"), W("climax", "here")];
const T_NEVER = W("climax", "never");
const T_THEY = W("climax", "they");
const T_EARTH = W("climax", "earth");
const T_PAY = S("payoff");
const T_P_OUT = W("payoff", "out");
const T_P_FIRE = W("payoff", "the", 1);

export const World7: React.FC<{ t: number }> = ({ t }) => {
  const globe = ramp(t, T_THEY - 0.4, 0.9);
  const pay = ramp(t, T_PAY - 0.5, 0.6);
  const dim = win(t, T_NEVER - 0.2, T_THEY + 0.1, 0.3);
  const alive = 1 - ramp(t, T_P_OUT, 0.4);
  const ghost = ramp(t, T_P_FIRE, 0.9);
  const orbitA = (t - T_THEY) * 0.22;
  return (
    <>
      <Chamber t={t} tint="#1a1a1c" />
      <Svg>
        {pay < 1 && (
          <g opacity={1 - pay}>
            {Array.from({ length: 60 }).map((_, i) => <circle key={i} cx={rnd(i + 6) * 1920} cy={rnd(i + 46) * 860} r={1 + 2 * rnd(i)} fill="#fff" opacity={globe * (0.4 + 0.3 * Math.sin(t * 1.7 + i))} />)}
            <g transform={`translate(960 ${lerp(900, 480, globe)}) scale(${lerp(0.5, 1, globe)}) translate(-960 -480)`} opacity={globe}>
              <Glow x={960} y={480} r={520} color="#4f9dff" o={0.6 + 0.3 * ramp(t, T_EARTH, 0.4)} id="w7g" />
              <Planet x={960} y={480} r={230} rot={t * 9} id="w7" />
            </g>
            {[0, 1, 2, 3].map((k) => <Ghost key={k} k={k} o={ramp(t, S("climax") - 0.4, 0.4) * (1 - ramp(t, CARD_AT[k] - 0.15, 0.3))} t={t} />)}
            {[0, 1, 2, 3].map((k) => {
              const a = interpolate(t, [CARD_AT[k] - 0.2, CARD_AT[k] + 0.3], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.5)) });
              const ang = (k / 4) * Math.PI * 2 + Math.PI / 4 + 0.35 * Math.sin(orbitA);
              const hx = 270 + k * 460;
              const gx = 960 + 720 * Math.cos(ang);
              const gy = 460 + 240 * Math.sin(ang);
              const s = lerp(1, 0.56, globe);
              return (
                <RuleCard key={k} k={k} x={lerp(hx, gx, globe)} y={lerp(465, gy, globe) + (1 - a) * 160} s={s * Math.max(0, a)} o={Math.min(1, a) * (1 - 0.55 * dim)} t={t} crack={0} id={`c7${k}`} sub={CAUSE[k]} subO={k === 3 ? 0 : ramp(t, CAUSE_AT[k] - 0.1, 0.2)} />
              );
            })}
            <Txt x={960} y={795} size={56} color={YELLOW} o={ramp(t, T_EARTH - 0.1, 0.3)}>THE RULES OF EARTH</Txt>
          </g>
        )}
        {pay > 0 && (
          <g opacity={pay}>
            <Shell x={960} y={450} r={235 + 10 * Math.sin(t * 7)} o={alive} color={EMBER} inner={BLUE} id="w7h" t={t} />
            <circle cx={960} cy={450} r={lerp(235, 500, ramp(t, T_P_OUT, 1.1))} fill="none" stroke={PAPER} strokeWidth={10 * (1 - ramp(t, T_P_OUT, 1.1))} opacity={t > T_P_OUT ? 0.7 : 0} />
            <Shell x={960} y={450} r={215 + 8 * Math.sin(t * 2)} o={ghost * (0.8 + 0.2 * Math.sin(t * 2.2))} color={VIOLET} inner="#6a4cff" id="w7c" t={t} />
            <Vapor x={960} y={450} r0={50} r1={230} t={t} o={1} n={80} color="#ffc685" speed={0.5} size={5} />
            <Vapor x={960} y={450} r0={240} r1={600} t={t} o={ghost * 0.8} n={60} color={VIOLET} speed={0.3} size={6} />
            <Drop x={960} y={450} r={interpolate(t, [T_PAY, timeline.duration], [64, 46], clamp)} t={t} />
          </g>
        )}
      </Svg>
    </>
  );
};
void [ease];
