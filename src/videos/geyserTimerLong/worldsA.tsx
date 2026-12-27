import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { FONT } from "../../primitives/useFonts";
import {
  AMBER, Arrow, BG, Column, Cutaway, DEEP, E, Glow, Ground, HOT, INK, PAPER, PartIcon, ROCK2, S, SINTER, STEAM, Sky, Stamp, Steam, Svg, TEAL, Txt, W, WATER,
  boilAt, clamp, ease, frac, lerp, ramp, rnd, win,
} from "./shared";

// ================= World 0: Old Faithful erupting, the four parts =================
export const PART_WORDS: [string, string][] = [["meter", "heat"], ["meter", "water"], ["meter", "pinch"], ["meter", "trigger"]];
const PART_LABELS = ["HEAT", "WATER", "A PINCH", "A TRIGGER"];

export const World0: React.FC<{ t: number; payoff?: boolean }> = ({ t, payoff = false }) => {
  // Opening: already mid-eruption at frame 0, peaking on "erupts", dying down during the promise.
  const erupt = payoff
    ? ramp(t, W("payoff", "spill") - 0.2, 0.8) * (1 - 0.0 * t)
    : lerp(0.45, 1, ramp(t, 0, W("hook", "erupts") + 0.2)) * (1 - ramp(t, W("promise", "end") - 0.5, 2.2));
  const heat = payoff ? ramp(t, W("payoff", "heat"), 0.6) : 0.55 + 0.45 * win(t, W("meter", "heat"), W("meter", "water"), 0.2);
  const fill = payoff ? lerp(0.55, 1, ramp(t, W("payoff", "rain"), 1.2)) : 0.95;
  const pinch = payoff ? ramp(t, W("payoff", "pinch"), 0.5) : win(t, W("meter", "pinch"), W("meter", "trigger"), 0.2);
  const parts = PART_WORDS.map(([l, w]) => W(l, w));
  const shake = erupt > 0.9 && !payoff ? 3 * Math.sin(t * 40) * (1 - ramp(t, 3, 1)) : 0;
  const clockO = payoff ? 0 : ramp(t, W("promise", "clock") - 0.3, 0.4);
  const stopped = !payoff && t > W("promise", "stopped");
  const moonO = payoff ? 0 : ramp(t, W("promise", "moon") - 0.2, 0.5);
  const ang = stopped ? 2.1 : t * 2.4;
  const payoffParts = payoff ? [W("payoff", "rain"), W("payoff", "heat"), W("payoff", "pinch"), W("payoff", "spill")] : [];
  const iconPos: [number, number][] = [[1280, 760], [640, 560], [1200, 560], [1180, 330]];
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Svg>
        <g transform={`translate(${shake} 0)`}>
          <Sky t={t} horizon={440} />
          {/* distant hills and other steam vents */}
          <path d="M -100 440 Q 300 360 620 420 T 1300 400 T 2050 430 L 2050 460 L -100 460 Z" fill="#3b2a44" />
          <Steam x={260} y={425} t={t + 3} o={0.6} spread={40} rise={160} size={26} />
          <Steam x={1700} y={420} t={t + 7} o={0.55} spread={40} rise={170} size={26} />
          <Ground gy={440} id="w0" />
          <Cutaway x={960} gy={440} scale={0.95} t={t} heat={heat} fill={fill} erupt={erupt} id="w0" pinchGlow={pinch} boil={0.6} />
          {payoff && (
            <g>
              {Array.from({ length: 40 }).map((_, i) => {
                const p = frac(t * 0.6 + rnd(i));
                return <line key={i} x1={rnd(i + 5) * 1920} y1={p * 440} x2={rnd(i + 5) * 1920 - 8} y2={p * 440 + 26} stroke={WATER} strokeWidth={3} opacity={0.6 * ramp(t, W("payoff", "rain"), 0.4) * (1 - ramp(t, W("payoff", "heat"), 0.8))} />;
              })}
            </g>
          )}
        </g>
        {/* the four parts: icon + one label at a time */}
        {PART_LABELS.map((lab, i) => {
          const at = payoff ? payoffParts[i] : parts[i];
          const o = ramp(t, at - 0.15, 0.3) * (payoff ? 1 : 1 - ramp(t, S("promise") + 0.3, 0.5));
          if (o <= 0) return null;
          const [x, y] = iconPos[i];
          const next = payoff ? (payoffParts[i + 1] ?? 1e9) : (parts[i + 1] ?? E("meter") + 0.4);
          const labO = win(t, at - 0.15, next + 0.1, 0.15);
          return (
            <g key={i} opacity={o}>
              <circle cx={x} cy={y} r={46} fill="rgba(7,10,20,0.85)" stroke={[HOT, WATER, TEAL, AMBER][i]} strokeWidth={5} />
              <PartIcon kind={i} x={x} y={y} s={1.15} on={1} t={t} />
              <Txt x={x} y={y - 78} size={40} o={labO} color={[HOT, WATER, TEAL, AMBER][i]}>{lab}</Txt>
            </g>
          );
        })}
        {/* promise: a clock that stops, and a far moon */}
        {clockO > 0 && (
          <g opacity={clockO * (1 - ramp(t, S("q1") - 0.6, 0.5))}>
            <circle cx={1580} cy={260} r={110} fill="rgba(7,10,20,0.8)" stroke={stopped ? HOT : PAPER} strokeWidth={8} />
            {Array.from({ length: 12 }).map((_, i) => {
              const a = (i / 12) * Math.PI * 2;
              return <line key={i} x1={1580 + 88 * Math.cos(a)} y1={260 + 88 * Math.sin(a)} x2={1580 + 100 * Math.cos(a)} y2={260 + 100 * Math.sin(a)} stroke={PAPER} strokeWidth={5} />;
            })}
            <line x1={1580} y1={260} x2={1580 + 80 * Math.cos(ang - Math.PI / 2)} y2={260 + 80 * Math.sin(ang - Math.PI / 2)} stroke={stopped ? HOT : PAPER} strokeWidth={8} strokeLinecap="round" />
            <Txt x={1580} y={410} size={36} o={stopped ? 1 : 0} color={HOT}>STOPPED</Txt>
          </g>
        )}
        {moonO > 0 && (
          <g opacity={moonO * (1 - ramp(t, S("q1") - 0.6, 0.5))}>
            <circle cx={330} cy={250} r={70} fill="#d9c79c" />
            <ellipse cx={330} cy={250} rx={150} ry={26} fill="none" stroke="#e9dcb5" strokeWidth={10} opacity={0.75} transform="rotate(-14 330 250)" />
            <circle cx={500} cy={170} r={22} fill="#e8f2fb" />
            {[0, 1, 2].map((i) => (
              <path key={i} d={`M ${494 + i * 6} 190 l ${-10 + i * 10} 60`} stroke={STEAM} strokeWidth={5} opacity={0.6 + 0.3 * Math.sin(t * 5 + i)} strokeLinecap="round" />
            ))}
          </g>
        )}
        {/* cold-open title */}
        {!payoff && (
          <g opacity={1 - ramp(t, E("hook") + 0.3, 0.4)}>
            <Txt x={110} y={150} size={92} anchor="start" spacing={-1}>WHO SETS</Txt>
            <Txt x={110} y={250} size={92} anchor="start" spacing={-1} color={TEAL}>THE TIMER?</Txt>
          </g>
        )}
        {payoff && <Txt x={960} y={130} size={74} o={ramp(t, W("payoff", "that's") - 0.1, 0.4)} color={TEAL}>THAT'S THE TIMER</Txt>}
      </Svg>
    </AbsoluteFill>
  );
};

// ================= World 1: hotter than boiling, held down by weight =================
const GX0 = 820, GX1 = 1780, GY0 = 190, GY1 = 790, DMAX = 340, TMAX = 260;
const gx = (T: number) => GX0 + ((GX1 - GX0) * T) / TMAX;
const gy = (d: number) => GY0 + ((GY1 - GY0) * d) / DMAX;

export const World1: React.FC<{ t: number }> = ({ t }) => {
  const tThin = S("h1"), tStack = S("h2"), tCurve = W("h3", "higher"), tLiquid = W("h3", "liquid");
  const tProbe = S("h4"), tPart = S("h5");
  const stack = ramp(t, tStack, 3.5);
  const curveK = ramp(t, tCurve - 0.2, 3);
  const waterK = ramp(t, W("h3", "deep") - 0.2, 3.2);
  const probe = ease(interpolate(t, [tProbe + 0.4, W("h4", "three") + 0.3], [0, 1], clamp));
  const pd = probe * 330;
  const glowK = ramp(t, tPart, 1);
  const pts = (fn: (d: number) => number, k: number) =>
    Array.from({ length: 41 }).map((_, i) => {
      const d = (i / 40) * DMAX * k;
      return `${i ? "L" : "M"} ${gx(fn(d)).toFixed(1)} ${gy(d).toFixed(1)}`;
    }).join(" ");
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Svg>
        <rect x={0} y={0} width={1920} height={150} fill="#1a1d3f" />
        <rect x={0} y={150} width={1920} height={930} fill="#17121d" />
        {/* thin air above the surface */}
        {Array.from({ length: 22 }).map((_, i) => (
          <circle key={i} cx={120 + rnd(i) * 520 + 10 * Math.sin(t + i)} cy={40 + rnd(i + 9) * 90} r={6} fill={PAPER} opacity={0.5 * win(t, tThin - 0.2, tStack + 0.5)} />
        ))}
        {/* the water column, drawn as stacked slabs */}
        <rect x={300} y={GY0} width={200} height={GY1 - GY0} rx={12} fill="#0f2233" stroke={SINTER} strokeWidth={5} />
        {Array.from({ length: 12 }).map((_, i) => {
          const k = Math.max(0, Math.min(1, stack * 12 - i));
          const y0 = GY0 + i * ((GY1 - GY0) / 12);
          const hot = glowK * (i / 12);
          return (
            <g key={i} opacity={0.35 + 0.65 * (t < tStack ? 1 : k)}>
              <rect x={306} y={y0 + 3} width={188} height={(GY1 - GY0) / 12 - 6} rx={6} fill={hot > 0.05 ? `rgba(255,106,74,${0.25 + 0.7 * hot})` : i < 6 ? WATER : DEEP} opacity={0.9} />
            </g>
          );
        })}
        {/* pressure arrows growing with depth */}
        {Array.from({ length: 6 }).map((_, i) => {
          const y = GY0 + 60 + i * 100;
          const len = 30 + i * 18;
          return <Arrow key={i} x1={560} y1={y - len / 2} x2={560} y2={y + len / 2} color={AMBER} w={5 + i * 1.6} o={ramp(t, tStack + 0.3 + i * 0.45, 0.4) * (1 - ramp(t, tPart + 1.5, 0.6))} />;
        })}
        <Txt x={600} y={GY1 - 30} size={36} anchor="start" o={win(t, W("h2", "pressing") - 0.2, tCurve - 0.1)} color={AMBER}>PRESSING DOWN</Txt>
        {/* graph */}
        <line x1={GX0} y1={GY0} x2={GX1} y2={GY0} stroke="rgba(246,241,231,0.5)" strokeWidth={3} />
        <line x1={GX0} y1={GY0} x2={GX0} y2={GY1} stroke="rgba(246,241,231,0.5)" strokeWidth={3} />
        {[0, 100, 200].map((T) => (
          <g key={T}>
            <line x1={gx(T)} y1={GY0 - 8} x2={gx(T)} y2={GY0 + 8} stroke={PAPER} strokeWidth={3} />
            <Txt x={gx(T)} y={GY0 - 30} size={34}>{`${T}°C`}</Txt>
          </g>
        ))}
        {[100, 200, 300].map((d) => (
          <Txt key={d} x={GX0 - 22} y={gy(d)} size={34} anchor="end" o={ramp(t, tStack, 0.6)}>{`${d} M`}</Txt>
        ))}
        {/* surface boiling point */}
        <circle cx={gx(93)} cy={GY0} r={14} fill={HOT} opacity={ramp(t, W("h1", "ninety"), 0.4)} />
        <Txt x={gx(93) + 30} y={GY0 + 46} size={40} anchor="start" o={win(t, W("h1", "ninety") - 0.1, tStack + 0.3)} color={HOT}>BOILS AT 93°C UP HERE</Txt>
        <path d={pts(boilAt, curveK)} stroke={HOT} strokeWidth={9} fill="none" strokeLinecap="round" />
        <path d={`${pts(boilAt, curveK)} L ${gx(TMAX)} ${gy(DMAX * curveK)} L ${gx(TMAX)} ${GY0} Z`} fill={HOT} opacity={0.12 * curveK} />
        <Txt x={gx(boilAt(150)) + 40} y={gy(150) - 10} size={38} anchor="start" o={win(t, tCurve + 0.6, W("h3", "deep") + 0.6)} color={HOT}>BOILING POINT</Txt>
        <path d={pts((d) => boilAt(d) - 10 - 4 * Math.sin(d / 40), waterK)} stroke={TEAL} strokeWidth={8} fill="none" strokeDasharray="2 16" strokeLinecap="round" />
        <Txt x={gx(boilAt(240)) - 60} y={gy(240) + 40} size={38} anchor="end" o={win(t, tLiquid - 0.4, tProbe + 0.2)} color={TEAL}>WATER: STILL LIQUID</Txt>
        {/* the drill probe */}
        {probe > 0 && (
          <g>
            <line x1={400} y1={150} x2={400} y2={gy(pd)} stroke={PAPER} strokeWidth={4} />
            <rect x={388} y={gy(pd) - 18} width={24} height={36} rx={6} fill={AMBER} />
            <line x1={412} y1={gy(pd)} x2={gx(boilAt(pd) - 3)} y2={gy(pd)} stroke={AMBER} strokeWidth={3} strokeDasharray="10 10" opacity={0.8} />
            <circle cx={gx(boilAt(pd) - 3)} cy={gy(pd)} r={14} fill={AMBER} />
            <Txt x={gx(boilAt(pd) - 3) - 30} y={gy(pd) - 46} size={44} anchor="end" color={AMBER} o={ramp(pd, 45, 30) * (1 - ramp(t, tPart + 2, 0.5))}>
              {`${Math.round(lerp(93, 237, probe))}°C · ${Math.round(pd)} M`}
            </Txt>
          </g>
        )}
        <Glow x={400} y={600} r={360} color={HOT} o={glowK * 0.9} id="w1g" />
        <Txt x={1000} y={450} size={44} anchor="start" o={ramp(t, W("h5", "column") - 0.2, 0.5)} color={HOT}>SUPERHEATED</Txt>
        <Txt x={1000} y={500} size={30} anchor="start" o={ramp(t, W("h5", "column") - 0.2, 0.5)} color="rgba(246,241,231,0.8)">held down by its own weight</Txt>
        <Stamp x={1290} y={650} t={t} at={W("h5", "part")} text="PART 1: HEAT" color={HOT} until={S("q2") - 0.2} />
      </Svg>
    </AbsoluteFill>
  );
};

// ================= World 2: hot spring vs geyser, the camera down the throat =================
export const World2: React.FC<{ t: number }> = ({ t }) => {
  const tOpen = S("p1"), tPinch = S("p2"), tCam = S("p3"), tDeep = S("p4"), tCar = W("p4", "below"), tLid = S("p5");
  // zoom toward the geyser throat for the camera dive, back out for the lid
  const z = ramp(t, tCam - 0.2, 1.2) * (1 - ramp(t, tLid - 0.2, 1.2));
  const zs = lerp(1, 1.75, z);
  const cx = 1400, cy = 470;
  const cam = ease(interpolate(t, [tCam + 0.8, tDeep + 0.6, tCar + 0.2, tCar + 1.6], [0, 0.55, 0.55, 1], clamp));
  const gyG = 330, s = 1.05;
  const pinchY = gyG + 120 * s, cavY = gyG + 210 * s;
  const camY = lerp(gyG - 40, cavY + 20, cam);
  const lid = ramp(t, tLid, 0.6);
  const trapped = ramp(t, W("p5", "heat") - 0.2, 1);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Svg>
        <g transform={`translate(${lerp(cx, 960, z)} ${lerp(cy, 430, z)}) scale(${zs}) translate(${-cx} ${-cy})`}>
          <Sky t={t + 10} horizon={gyG} />
          <Ground gy={gyG} id="w2" />
          {/* hot spring: wide, open bowl with circulating water */}
          <g opacity={(1 - z) * (1 - lid)}>
            <path d={`M 300 ${gyG} C 320 ${gyG + 240}, 440 ${gyG + 420}, 520 ${gyG + 460} C 600 ${gyG + 420}, 720 ${gyG + 240}, 740 ${gyG} Z`} fill={WATER} stroke={SINTER} strokeWidth={6} />
            <path d={`M 330 ${gyG} C 350 ${gyG + 200}, 450 ${gyG + 380}, 520 ${gyG + 430} C 590 ${gyG + 380}, 690 ${gyG + 200}, 710 ${gyG} Z`} fill={DEEP} opacity={0.5} />
            <Glow x={520} y={gyG + 520} r={300} color={HOT} o={0.7} id="w2hs" />
            {Array.from({ length: 30 }).map((_, i) => {
              const p = frac(t * 0.18 + i / 30);
              const a = p * Math.PI * 2;
              const side = i % 2 ? 1 : -1;
              const px = 520 + side * (80 + 60 * Math.cos(a));
              const py = gyG + 230 + 170 * Math.sin(a) * side * -1;
              const hot = Math.cos(a) > 0 ? 1 : 0;
              return <circle key={i} cx={px} cy={py} r={9} fill={hot ? HOT : "#9fe6ff"} opacity={ramp(t, tOpen, 0.6) * 0.95} />;
            })}
            <Steam x={520} y={gyG - 10} t={t} o={0.9} spread={200} rise={200} size={38} n={18} />
            <Txt x={520} y={gyG - 140} size={42} o={win(t, tOpen - 0.2, tPinch)} color={WATER}>HOT SPRING: OPEN PIPE</Txt>
            <Txt x={520} y={gyG + 520} size={36} o={win(t, W("p1", "heat") - 0.2, tPinch)} color={HOT}>HEAT SLIPS AWAY</Txt>
          </g>
          <Cutaway x={1400} gy={gyG} scale={s} t={t} heat={0.6 + 0.4 * trapped} fill={0.95} erupt={0} id="w2" pinchGlow={win(t, tPinch - 0.1, tCam + 0.8) + win(t, tDeep, tCar + 0.2) + lid} boil={0.35 + 0.6 * trapped} />
          <Txt x={1400} y={gyG - 140} size={42} o={win(t, tPinch - 0.2, tCam + 0.4) * (1 - z)} color={TEAL}>GEYSER: A PINCH</Txt>
          {/* the camera on its cable */}
          {t > tCam && (
            <g opacity={ramp(t, tCam + 0.3, 0.5) * (1 - lid)}>
              <line x1={1400} y1={gyG - 300} x2={1400} y2={camY} stroke={PAPER} strokeWidth={2.5} />
              <path d={`M 1400 ${camY + 10} L 1340 ${camY + 120} L 1460 ${camY + 120} Z`} fill={AMBER} opacity={0.22} />
              <rect x={1388} y={camY - 16} width={24} height={30} rx={5} fill="#d8dde6" />
              <circle cx={1400} cy={camY + 10} r={6} fill={AMBER} />
            </g>
          )}
          <Txt x={1460} y={pinchY} size={26} anchor="start" o={win(t, tDeep, tCar + 0.1) * (1 - lid)} color={TEAL}>7 M DOWN: A FEW INCHES</Txt>
          {/* car ghost in the cavern */}
          <g opacity={win(t, tCar + 0.3, tLid + 0.2) * 0.9}>
            <path d={`M 1355 ${cavY + 22} l 8 -14 l 22 -6 l 26 0 l 18 10 l 14 4 l 0 10 Z`} fill="none" stroke={AMBER} strokeWidth={3} />
            <circle cx={1370} cy={cavY + 24} r={6} fill="none" stroke={AMBER} strokeWidth={3} />
            <circle cx={1428} cy={cavY + 24} r={6} fill="none" stroke={AMBER} strokeWidth={3} />
            <Txt x={1470} y={cavY + 10} size={24} anchor="start" color={AMBER}>CAVERN: SMALL-CAR SIZE</Txt>
          </g>
        </g>
        {/* the lid on a pot */}
        {lid > 0 && (
          <g opacity={lid * (1 - ramp(t, S("q3") - 0.4, 0.4))}>
            <g transform="translate(620 560)">
              <rect x={-170} y={-60} width={340} height={200} rx={26} fill="#5b6370" stroke="#c4cad4" strokeWidth={6} />
              <rect x={-190} y={-80 - 10 * Math.abs(Math.sin(t * 6)) * trapped} width={380} height={26} rx={12} fill="#c4cad4" />
              <rect x={-24} y={-108 - 10 * Math.abs(Math.sin(t * 6)) * trapped} width={48} height={28} rx={8} fill="#c4cad4" />
              <Glow x={0} y={180} r={200} color={HOT} o={0.5 + 0.5 * trapped} id="pot" />
              {Array.from({ length: 6 }).map((_, i) => {
                const p = frac(t * 0.7 + i / 6);
                return <circle key={i} cx={-120 + i * 48} cy={110 - 140 * p} r={8 + 6 * p} fill="none" stroke={STEAM} strokeWidth={3} opacity={trapped * (1 - p)} />;
              })}
            </g>
            <Txt x={620} y={370} size={42} color={TEAL}>LIKE A LID ON A POT</Txt>
          </g>
        )}
        <Stamp x={1000} y={210} t={t} at={W("p5", "part")} text="PART 2: THE PINCH" color={TEAL} until={S("q3") - 0.2} />
      </Svg>
    </AbsoluteFill>
  );
};

// ================= World 3: the trigger: splash, lighter lid, flash =================
export const World3: React.FC<{ t: number }> = ({ t }) => {
  const tBub = S("t1"), tSplash = S("t2"), tWeight = S("t3"), tDrop = S("t4"), tFlash = W("t5", "flashes"), tRoom = W("t5", "steam", 1), tChain = S("t6");
  const splashes = [W("t2", "push"), W("t2", "over"), W("t2", "splashing"), W("t3", "every"), W("t3", "weight"), W("t3", "below")];
  const nSplash = splashes.filter((x) => t > x).length;
  const splashK = splashes.reduce((m, x) => Math.max(m, win(t, x, x + 0.9, 0.2)), 0);
  const weight = 1 - 0.1 * Math.min(nSplash, 6) - 0.25 * ramp(t, tFlash - 0.4, 0.4);
  const waterT = 0.62; // gauge positions 0..1
  const boilP = lerp(0.8, 0.5, ramp(t, tDrop + 0.2, 3.5));
  const flash = ramp(t, tFlash - 0.1, 0.25);
  const erupt = Math.max(0.12 * splashK, flash);
  const white = win(t, tFlash - 0.05, tFlash + 0.6, 0.15);
  const cube = ramp(t, tRoom - 0.2, 0.9);
  const big = Math.cbrt(1600);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Svg>
        <Sky t={t + 20} horizon={300} />
        <Ground gy={300} id="w3" />
        <Cutaway x={640} gy={300} scale={1.22} t={t} heat={0.9} fill={0.98} erupt={erupt} id="w3" boil={ramp(t, tBub, 0.8) + flash} pinchGlow={win(t, tBub + 1, tSplash, 0.3)} />
        {/* weight on top of the deep water */}
        <g opacity={ramp(t, tWeight - 0.3, 0.5) * (1 - ramp(t, tChain + 1, 0.5))}>
          <rect x={1040} y={150} width={60} height={600} rx={10} fill="rgba(7,10,20,0.7)" stroke={AMBER} strokeWidth={4} />
          <rect x={1046} y={750 - 594 * weight} width={48} height={594 * weight} rx={6} fill={AMBER} />
          <Txt x={1070} y={110} size={34} color={AMBER}>WEIGHT ON TOP</Txt>
        </g>
        {/* two-needle gauge: water temperature vs boiling point */}
        <g opacity={ramp(t, tDrop - 0.4, 0.5) * (1 - cube)} transform="translate(1300 0) scale(0.9) translate(-1180 40)">
          <rect x={1180} y={160} width={620} height={560} rx={30} fill="rgba(7,10,20,0.85)" stroke="rgba(246,241,231,0.4)" strokeWidth={3} />
          <path d="M 1290 600 A 200 200 0 0 1 1690 600" stroke="rgba(246,241,231,0.35)" strokeWidth={26} fill="none" />
          {[
            [waterT, TEAL, "WATER TEMP"],
            [boilP, HOT, "BOILING POINT"],
          ].map(([v, c, lab], i) => {
            const a = Math.PI + Math.PI * (v as number);
            return (
              <g key={i}>
                <line x1={1490} y1={600} x2={1490 + 190 * Math.cos(a)} y2={600 + 190 * Math.sin(a)} stroke={c as string} strokeWidth={12} strokeLinecap="round" />
                <Txt x={1490} y={650 + i * 44} size={34} color={c as string}>{lab as string}</Txt>
              </g>
            );
          })}
          <circle cx={1490} cy={600} r={18} fill={PAPER} />
          <Txt x={1490} y={230} size={40} o={ramp(t, tDrop + 3.6, 0.3)} color={HOT}>BOILING POINT FELL BELOW</Txt>
        </g>
        {/* splash label */}
        <Txt x={640} y={130} size={40} o={win(t, tSplash, tWeight)} color={WATER}>PRE-ERUPTION SPLASHES</Txt>
        <Txt x={640} y={130} size={40} o={win(t, tBub, tSplash)} color={STEAM}>STEAM BUBBLES RISE</Txt>
        {/* 1 : 1600 cubes */}
        {cube > 0 && (
          <g opacity={cube * (1 - ramp(t, S("q4") - 0.4, 0.4))}>
            <rect x={1220} y={640} width={22} height={22} fill={WATER} stroke={PAPER} strokeWidth={2} />
            <Txt x={1231} y={700} size={32} color={WATER}>WATER</Txt>
            {(() => {
              const sz = 22 * big * lerp(0.2, 1, cube);
              return (
                <g>
                  <rect x={1300} y={662 - sz} width={sz} height={sz} fill={STEAM} opacity={0.5} stroke={STEAM} strokeWidth={4} />
                  <Txt x={1300 + sz / 2} y={662 - sz / 2} size={40} color={INK} o={cube}>STEAM</Txt>
                  <Txt x={1300 + sz / 2} y={662 - sz - 36} size={42} color={STEAM} o={cube}>ABOUT 1,600× THE ROOM</Txt>
                </g>
              );
            })()}
          </g>
        )}
        <Stamp x={1450} y={300} t={t} at={W("t6", "chain")} text="CHAIN REACTION" color={AMBER} until={W("t6", "part") - 0.05} />
        <Stamp x={1450} y={300} t={t} at={W("t6", "part")} text="PART 3: THE TRIGGER" color={AMBER} until={S("q4") - 0.2} />
        <rect x={0} y={0} width={1920} height={1080} fill="#fff" opacity={white * 0.55} />
      </Svg>
    </AbsoluteFill>
  );
};

