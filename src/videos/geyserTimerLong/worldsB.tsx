import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import {
  AMBER, Arrow, BG, Column, Cutaway, DEEP, E, Glow, Ground, HOT, ICE, INK, PAPER, PartIcon, S, SINTER, STEAM, Sky, Stamp, Steam, Svg, TEAL, Txt, W, WATER,
  clamp, ease, frac, lerp, ramp, rnd, win,
} from "./shared";

// ================= World 4: timing eruptions; the last eruption sets the next =================
// Illustrative schedule, in minutes: eruption length then the gap that follows. Not real data.
const SCHED: [number, number][] = [[2, 62], [4.2, 94], [2.3, 66], [4.5, 98]];
export const World4: React.FC<{ t: number }> = ({ t }) => {
  const tTime = S("c1"), tShort = S("c2"), tLong = S("c3"), tGap = S("c4"), tSet = S("c5");
  // the little geyser erupts on its own sped-up schedule
  const cyc = frac((t - S("q4")) / 6.5);
  const erupt = cyc < 0.35 ? Math.sin((cyc / 0.35) * Math.PI) : 0;
  const watch = interpolate(t, [tTime + 0.3, E("c1")], [0, 2.5], clamp);
  const minX = 700, scale = 2.6; // px per minute on the strip
  let acc = 0;
  const blocks = SCHED.map(([d, g], i) => {
    const b = { x: minX + acc * scale, d, g, i };
    acc += d * 6 + g; // eruptions drawn 6x wider so they are visible
    return b;
  });
  const showK = (i: number) => (i < 1 ? ramp(t, tTime, 0.5) : i < 2 ? ramp(t, tShort - 0.2, 0.6) : i < 3 ? ramp(t, tLong - 0.2, 0.6) : ramp(t, W("c3", "longer", 1) - 0.2, 0.6));
  const res = 1 - 0.5 * erupt;
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Svg>
        <Sky t={t + 30} horizon={560} />
        <Ground gy={560} id="w4" />
        <Cutaway x={330} gy={560} scale={0.62} t={t} heat={0.7} fill={res} erupt={erupt} id="w4" boil={0.5} />
        {/* stopwatch timing the eruption */}
        <g opacity={win(t, tTime, tShort + 0.4)}>
          <circle cx={330} cy={160} r={70} fill="rgba(7,10,20,0.85)" stroke={AMBER} strokeWidth={6} />
          <rect x={318} y={76} width={24} height={16} rx={4} fill={AMBER} />
          <line x1={330} y1={160} x2={330 + 52 * Math.sin((watch / 2.5) * Math.PI * 2)} y2={160 - 52 * Math.cos((watch / 2.5) * Math.PI * 2)} stroke={AMBER} strokeWidth={6} strokeLinecap="round" />
          <Txt x={480} y={160} size={40} anchor="start" color={AMBER}>FIRST WATER → LAST</Txt>
        </g>
        {/* timeline strip */}
        <line x1={minX - 20} y1={300} x2={1840} y2={300} stroke="rgba(246,241,231,0.35)" strokeWidth={4} />
        <Txt x={minX - 20} y={240} size={30} anchor="start" o={ramp(t, tTime, 0.5)} color="rgba(246,241,231,0.7)">ERUPTION LENGTH, THEN THE WAIT (ILLUSTRATIVE)</Txt>
        {blocks.map((b) => {
          const k = showK(b.i);
          if (k <= 0) return null;
          const w = b.d * 6 * scale;
          const gw = b.g * scale * ease(k);
          const longOne = b.d > 3;
          const hi = longOne ? win(t, tLong - 0.2, tGap) : win(t, tShort - 0.2, tLong);
          return (
            <g key={b.i} opacity={k}>
              <rect x={b.x} y={270} width={w} height={60} rx={10} fill={STEAM} />
              <rect x={b.x + w + 6} y={284} width={Math.max(0, gw - 12)} height={32} rx={8} fill={longOne ? HOT : TEAL} opacity={0.35 + 0.6 * hi} />
              <Arrow x1={b.x + w / 2} y1={350} x2={b.x + w + gw / 2} y2={350} color={PAPER} w={4} o={ramp(t, tSet + 0.3 + b.i * 0.3, 0.4)} />
            </g>
          );
        })}
        <Txt x={1300} y={420} size={42} o={win(t, tShort + 0.4, tLong)} color={TEAL}>SHORT ERUPTION → QUICK REFILL</Txt>
        <Txt x={1300} y={420} size={42} o={win(t, tLong + 0.4, tGap)} color={HOT}>LONG ERUPTION → LONGER WAIT</Txt>
        {/* the typical gap dial */}
        <g opacity={win(t, tGap - 0.1, tSet + 0.2) + ramp(t, tSet, 0.4) * (1 - ramp(t, S("q5") - 0.4, 0.4))}>
          <circle cx={1300} cy={680} r={150} fill="rgba(7,10,20,0.85)" stroke={PAPER} strokeWidth={6} />
          <path
            d={`M ${1300 + 130 * Math.sin((92 / 120) * Math.PI * 2)} ${680 - 130 * Math.cos((92 / 120) * Math.PI * 2)} A 130 130 0 0 1 ${1300 + 130 * Math.sin((112 / 120) * Math.PI * 2)} ${680 - 130 * Math.cos((112 / 120) * Math.PI * 2)}`}
            stroke={AMBER} strokeWidth={22} fill="none" opacity={ramp(t, W("c4", "give"), 0.4)}
          />
          {(() => {
            const m = lerp(0, 102, ramp(t, tGap, 2.2));
            const a = (m / 120) * Math.PI * 2;
            return <line x1={1300} y1={680} x2={1300 + 120 * Math.sin(a)} y2={680 - 120 * Math.cos(a)} stroke={TEAL} strokeWidth={9} strokeLinecap="round" />;
          })()}
          <circle cx={1300} cy={680} r={12} fill={PAPER} />
          <Txt x={1530} y={650} size={56} anchor="start" color={TEAL}>~100 MIN</Txt>
          <Txt x={1530} y={712} size={36} anchor="start" o={ramp(t, W("c4", "give"), 0.4)} color={AMBER}>GIVE OR TAKE 10</Txt>
        </g>
        <Txt x={960} y={140} size={48} o={ramp(t, W("c5", "last") - 0.2, 0.4) * (1 - ramp(t, S("q5") - 0.4, 0.4))} color={PAPER}>THE LAST ERUPTION SETS THE NEXT</Txt>
      </Svg>
    </AbsoluteFill>
  );
};

// ================= World 5: the 1959 quake, then the drought that stopped the clock =================
export const World5: React.FC<{ t: number }> = ({ t }) => {
  const tQuake = W("b1", "earthquake"), tSprings = S("b2"), tGaps = S("b3"), tStop = S("b4"), tTrees = S("b5"), tDry = S("b6"), tRain = S("b7");
  const shake = 14 * Math.sin(t * 45) * win(t, tQuake, tQuake + 2.2, 0.2);
  const field = 1 - ramp(t, tStop - 0.3, 0.8);
  const mound = ramp(t, tStop - 0.3, 0.8);
  const dry = ramp(t, tDry, 1) * (1 - ramp(t, tRain + 0.4, 1.2));
  const rain = ramp(t, tRain + 0.3, 0.6);
  const fill = lerp(0.95, 0.25, ramp(t, W("b6", "too") - 0.3, 1.5)) + 0.7 * ramp(t, W("b7", "soaking") - 0.2, 2);
  const trees = ramp(t, W("b5", "trees") - 0.3, 2.2) * (1 - 0.0 * rain);
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Svg>
        <g transform={`translate(${shake} ${shake * 0.4})`}>
          <Sky t={t + 40} horizon={520} />
          <rect x={-200} y={0} width={2320} height={520} fill="#e98a5f" opacity={dry * 0.35} />
          <Ground gy={520} id="w5" />
          {/* ---- the geyser basin after the quake ---- */}
          {field > 0 && (
            <g opacity={field}>
              {/* seismic rings from the west */}
              {[0, 1, 2, 3].map((i) => {
                const p = frac((t - tQuake) * 0.6 + i / 4);
                return t > tQuake && t < tQuake + 5 ? <ellipse key={i} cx={-60} cy={560} rx={200 + 1600 * p} ry={60 + 300 * p} fill="none" stroke={AMBER} strokeWidth={6} opacity={0.8 * (1 - p)} /> : null;
              })}
              {Array.from({ length: 30 }).map((_, i) => {
                const x = 160 + (i % 10) * 168 + 40 * rnd(i);
                const y = 560 + Math.floor(i / 10) * 70 + 20 * rnd(i + 4);
                const at = tSprings + 0.3 + rnd(i + 8) * 2.5;
                const isNew = i % 2 === 0;
                const k = ramp(t, at, 0.4);
                const ph = frac(t * 0.6 + rnd(i));
                return (
                  <g key={i}>
                    <ellipse cx={x} cy={y} rx={30} ry={9} fill={WATER} stroke={SINTER} strokeWidth={3} />
                    {k > 0 && <Column x={x} y={y} h={170} k={k * (0.6 + 0.4 * Math.sin(ph * Math.PI))} t={t + i} w={10} id={`sp${i}`} color={isNew && t > W("b2", "hundred", 1) ? AMBER : STEAM} />}
                  </g>
                );
              })}
            </g>
          )}
          {/* ---- Old Faithful's mound, quiet ---- */}
          {mound > 0 && (
            <g opacity={mound}>
              <Cutaway x={960} gy={520} scale={0.72} t={t} heat={0.55} fill={Math.min(1, fill)} erupt={rain * 0.0} id="w5" boil={0.2} trees={trees} />
              {/* rain and snow soaking down */}
              {Array.from({ length: 60 }).map((_, i) => {
                const p = frac(t * 0.7 + rnd(i));
                const x = rnd(i + 3) * 1920;
                return i % 3 ? (
                  <line key={i} x1={x} y1={p * 520} x2={x - 6} y2={p * 520 + 24} stroke={WATER} strokeWidth={3} opacity={rain * 0.75} />
                ) : (
                  <circle key={i} cx={x + 20 * Math.sin(t + i)} cy={p * 520} r={5} fill="#fff" opacity={rain * 0.85} />
                );
              })}
              {Array.from({ length: 14 }).map((_, i) => {
                const p = frac(t * 0.3 + i / 14);
                const x0 = 300 + rnd(i) * 1300;
                return <circle key={`g${i}`} cx={lerp(x0, 960, p)} cy={520 + 280 * p} r={7} fill={WATER} opacity={rain * Math.sin(p * Math.PI)} />;
              })}
              {/* dry cracks */}
              {Array.from({ length: 9 }).map((_, i) => (
                <path key={`c${i}`} d={`M ${120 + i * 200} 524 l 20 30 l -14 26 l 24 30`} stroke="#120e18" strokeWidth={4} fill="none" opacity={dry} />
              ))}
            </g>
          )}
        </g>
        {/* HUD for this world, one at a time */}
        <Stamp x={1450} y={210} t={t} at={tQuake} text="M 7.3 · AUGUST 1959" color={AMBER} until={tSprings + 0.2} />
        <Txt x={960} y={150} size={44} o={win(t, tSprings, W("b2", "hundred", 1) - 0.1)} color={STEAM}>NEARLY 300 SPRINGS ERUPTED</Txt>
        <Txt x={960} y={150} size={44} o={win(t, W("b2", "hundred", 1) - 0.1, tGaps)} color={AMBER}>160 HAD NEVER ERUPTED BEFORE</Txt>
        {/* gap bars */}
        <g opacity={win(t, tGaps - 0.1, tStop - 0.2)}>
          <rect x={560} y={120} width={800} height={300} rx={24} fill="rgba(7,10,20,0.88)" stroke="rgba(246,241,231,0.4)" strokeWidth={3} />
          {[
            ["1959", 62, TEAL],
            ["TODAY", 102, HOT],
          ].map(([lab, v, c], i) => {
            const k = i ? ramp(t, W("b3", "since") - 0.1, 1.4) : ramp(t, tGaps + 0.3, 0.8);
            return (
              <g key={i}>
                <Txt x={600} y={200 + i * 100} size={36} anchor="start">{lab as string}</Txt>
                <rect x={760} y={176 + i * 100} width={5.2 * (v as number) * k} height={48} rx={10} fill={c as string} />
                <Txt x={780 + 5.2 * (v as number) * k} y={200 + i * 100} size={34} anchor="start" o={k}>{`~${v} MIN`}</Txt>
              </g>
            );
          })}
          <Txt x={960} y={380} size={30} o={ramp(t, W("b3", "nobody") - 0.1, 0.4)} color="rgba(246,241,231,0.85)">AVERAGE GAP · CAUSE UNCERTAIN</Txt>
        </g>
        {/* the clock that stopped */}
        <g opacity={win(t, tStop - 0.2, tTrees + 0.4)}>
          <circle cx={1560} cy={260} r={110} fill="rgba(7,10,20,0.85)" stroke={HOT} strokeWidth={8} />
          <line x1={1560} y1={260} x2={1560 + 70} y2={260 - 40} stroke={HOT} strokeWidth={8} strokeLinecap="round" />
          <Txt x={1560} y={410} size={40} color={HOT}>STOPPED</Txt>
        </g>
        <Txt x={960} y={110} size={44} o={win(t, W("b5", "trees") - 0.2, tDry)} color="#7fd69a">TREES GREW ON THE MOUND</Txt>
        <g opacity={win(t, tDry, tRain)}>
          <rect x={560} y={180} width={800} height={90} rx={20} fill="rgba(7,10,20,0.85)" />
          <rect x={600} y={240} width={720} height={14} rx={7} fill="rgba(246,241,231,0.3)" />
          <rect x={600 + 720 * ramp(t, tDry + 0.3, 0.6) * 0.0} y={240} width={720 * ramp(t, tDry + 0.3, 1.2)} height={14} rx={7} fill={AMBER} />
          <Txt x={960} y={212} size={40} color={AMBER}>1233 – 1362 · SEVERE DROUGHT</Txt>
        </g>
        <Stamp x={1450} y={220} t={t} at={W("b7", "part")} text="PART 4: WATER" color={WATER} until={S("q6") - 0.2} />
      </Svg>
    </AbsoluteFill>
  );
};

// ================= World 6: why geysers are rare =================
export const World6: React.FC<{ t: number }> = ({ t }) => {
  const tAll = S("r1"), tYs = S("r2"), tSil = S("r3"), tLeak = W("r3", "without"), tTime = S("r4"), tSteam = W("r4", "steamboat"), tYears = W("r4", "but");
  const meet = ramp(t, tAll + 0.3, 1.6);
  const globe = win(t, tYs - 0.3, tSil + 0.2);
  const pipe = win(t, tSil - 0.2, tTime + 0.2);
  const lining = ramp(t, W("r3", "lays") - 0.2, 2.4);
  const tall = ramp(t, tSteam - 0.2, 0.6);
  const startPos: [number, number][] = [[300, 250], [1620, 250], [300, 700], [1620, 700]];
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Svg>
        <rect x={0} y={0} width={1920} height={1080} fill="#101428" />
        {/* r1: four parts converge on one spot */}
        <g opacity={win(t, tAll - 0.3, tYs + 0.1)}>
          {startPos.map(([x, y], i) => {
            const px = lerp(x, 960 + 120 * Math.cos(i * 1.57 + 0.78), ease(meet));
            const py = lerp(y, 460 + 120 * Math.sin(i * 1.57 + 0.78), ease(meet));
            return (
              <g key={i}>
                <circle cx={px} cy={py} r={84} fill="rgba(7,10,20,0.85)" stroke={[HOT, WATER, TEAL, AMBER][i]} strokeWidth={7} />
                <PartIcon kind={i} x={px} y={py} s={2.1} on={1} t={t} />
              </g>
            );
          })}
          <Glow x={960} y={460} r={420} color={TEAL} o={meet} id="meet" />
          <Txt x={960} y={160} size={48} o={meet}>ALL FOUR, ONE PLACE</Txt>
        </g>
        {/* r2: a globe with few geyser fields; Yellowstone the biggest */}
        <g opacity={globe}>
          <circle cx={960} cy={470} r={330} fill="#18406b" />
          {Array.from({ length: 9 }).map((_, i) => (
            <ellipse key={i} cx={960 + (rnd(i + 2) - 0.5) * 460} cy={470 + (rnd(i + 12) - 0.5) * 420} rx={60 + 70 * rnd(i)} ry={34 + 40 * rnd(i + 5)} fill="#3f7a4f" opacity={0.85} transform={`rotate(${rnd(i) * 60} 960 470)`} />
          ))}
          {[[1170, 360, 8], [1240, 560, 7], [760, 640, 7], [1030, 260, 7]].map(([x, y, r], i) => (
            <circle key={i} cx={x} cy={y} r={r} fill={STEAM} opacity={0.8} />
          ))}
          <circle cx={800} cy={370} r={22 + 4 * Math.sin(t * 4)} fill={TEAL} />
          <Glow x={800} y={370} r={120} color={TEAL} o={0.9} id="ys" />
          <Txt x={760} y={300} size={44} anchor="end" color={TEAL}>YELLOWSTONE: 500+</Txt>
          <circle cx={960} cy={470} r={330} fill="none" stroke="#9fd2ff" strokeWidth={4} opacity={0.5} />
        </g>
        {/* r3: silica lining seals the pipe */}
        <g opacity={pipe}>
          <rect x={0} y={0} width={1920} height={1080} fill="#1b1520" />
          <path d="M 700 120 L 700 820 M 1220 120 L 1220 820" stroke="#57475a" strokeWidth={60} />
          <rect x={730} y={120} width={460} height={700} fill={DEEP} />
          <rect x={730} y={120} width={460} height={700} fill={HOT} opacity={0.2} />
          {Array.from({ length: 28 }).map((_, i) => {
            const side = i % 2 ? 1 : -1;
            const y = 140 + Math.floor(i / 2) * 50;
            const g = Math.max(0, Math.min(1, lining * 1.5 - (i / 28) * 0.5));
            return <path key={i} d={`M ${960 + side * 230} ${y} l ${-side * 26 * g} 16 l ${side * 26 * g} 16 Z`} fill={SINTER} opacity={g} />;
          })}
          {[260, 460, 650].map((y, i) => (
            <g key={i}>
              <Arrow x1={960 + (i % 2 ? 1 : -1) * 200} y1={y} x2={960 + (i % 2 ? 1 : -1) * 420} y2={y + 20} color={HOT} w={8} o={1 - lining} />
            </g>
          ))}
          <Txt x={960} y={170} size={40} o={win(t, W("r3", "dissolves") - 0.2, tLeak)} color={SINTER}>SILICA LINES AND SEALS THE PIPE</Txt>
          <Txt x={960} y={170} size={40} o={win(t, tLeak - 0.1, tTime + 0.3)} color={HOT}>NO SEAL: PRESSURE LEAKS</Txt>
        </g>
        {/* r4: Steamboat vs Old Faithful */}
        <g opacity={ramp(t, tTime - 0.2, 0.5) * (1 - ramp(t, S("climax") - 0.4, 0.4))}>
          <Sky t={t + 50} horizon={820} />
          <Ground gy={820} id="w6" />
          <ellipse cx={620} cy={820} rx={110} ry={20} fill={SINTER} />
          <ellipse cx={1240} cy={820} rx={110} ry={20} fill={SINTER} />
          <Column x={620} y={812} h={300} k={1} t={t} w={22} id="of6" />
          <Column x={1240} y={812} h={680} k={tall} t={t + 5} w={30} id="sb6" />
          <line x1={420} y1={812 - 300 * 0.95} x2={820} y2={812 - 300 * 0.95} stroke={PAPER} strokeDasharray="10 10" strokeWidth={3} opacity={0.6} />
          <Txt x={620} y={470} size={36}>OLD FAITHFUL ~40 M</Txt>
          <Txt x={1500} y={170} size={40} anchor="start" o={tall} color={AMBER}>STEAMBOAT</Txt>
          <Txt x={1500} y={220} size={36} anchor="start" o={tall} color={AMBER}>90+ M</Txt>
          {/* calendar flipping from days to years */}
          <g opacity={ramp(t, tYears - 0.2, 0.4)}>
            <rect x={1440} y={330} width={330} height={190} rx={20} fill="rgba(7,10,20,0.9)" stroke={AMBER} strokeWidth={4} />
            <Txt x={1605} y={400} size={34} color={PAPER}>NEXT BIG ONE IN</Txt>
            <Txt x={1605} y={460} size={44} color={AMBER}>{t < W("r4", "or") ? "3 DAYS" : "…OR 50 YEARS"}</Txt>
          </g>
          {/* person for scale */}
          <g transform="translate(860 812)">
            <circle cx={0} cy={-22} r={6} fill={INK} />
            <rect x={-4} y={-16} width={8} height={16} fill={INK} />
          </g>
        </g>
      </Svg>
    </AbsoluteFill>
  );
};

// ================= World 7: Enceladus, a geyser timed by Saturn =================
export const World7: React.FC<{ t: number }> = ({ t }) => {
  const tMoon = S("x1"), tJets = W("x2", "jets"), t101 = W("x2", "hundred"), tOcean = S("x3"), tOrbit = S("x4"), tSqueeze = S("x5"), tFar = W("x5", "farther");
  const orbitView = ramp(t, tOrbit - 0.3, 1.2);
  const jets = ramp(t, tJets - 0.2, 0.8);
  const cut = win(t, tOcean - 0.2, tOrbit + 0.2);
  // orbit: angle 0 = farthest (right), PI = closest (left). Exaggerated ellipse.
  const ph = t < tSqueeze ? (t - tOrbit) * 0.9 : t < tFar ? Math.PI + 0.2 * Math.sin((t - tSqueeze) * 1.4) : interpolate(t, [tFar, tFar + 2.5], [Math.PI, 2 * Math.PI], clamp);
  const sx = 560, sy = 450;
  const ox = sx + 620 * Math.cos(ph) * 0.95 + 140, oy = sy + 200 * Math.sin(ph);
  const dist = (Math.cos(ph) + 1) / 2; // 1 far, 0 near
  const bright = t >= tSqueeze ? lerp(0.25, 1, dist) : 0.7;
  const mx = lerp(1340, ox, orbitView), my = lerp(380, oy, orbitView), mr = lerp(200, 46, orbitView);
  return (
    <AbsoluteFill style={{ background: "#03040b" }}>
      <Svg>
        {Array.from({ length: 140 }).map((_, i) => (
          <circle key={i} cx={rnd(i) * 1920} cy={rnd(i + 99) * 1080} r={0.8 + rnd(i + 5) * 2} fill="#fff" opacity={0.3 + 0.5 * Math.abs(Math.sin(t * 0.5 + i))} />
        ))}
        {/* Saturn */}
        <g opacity={lerp(0.55, 1, orbitView)} transform={`translate(${sx} ${sy}) scale(${lerp(1.2, 0.9, orbitView)}) translate(${-sx} ${-sy})`}>
          <ellipse cx={sx} cy={sy} rx={330} ry={64} fill="none" stroke="#d9c79c" strokeWidth={26} opacity={0.6} transform={`rotate(-12 ${sx} ${sy})`} />
          <circle cx={sx} cy={sy} r={170} fill="#d7b981" />
          {[-80, -30, 20, 70].map((dy, i) => (
            <ellipse key={i} cx={sx} cy={sy + dy} rx={168 * Math.sqrt(1 - (dy / 170) ** 2)} ry={10} fill="#b3925f" opacity={0.6} />
          ))}
          <path d={`M ${sx - 330 * Math.cos(0.21)} ${sy + 330 * Math.sin(0.21) - 0} A 330 64 -12 0 0 ${sx + 330 * Math.cos(0.21)} ${sy - 330 * Math.sin(0.21)}`} stroke="#e9dcb5" strokeWidth={26} fill="none" opacity={0.85} />
        </g>
        {/* orbit path */}
        <ellipse cx={sx + 140} cy={sy} rx={589} ry={200} fill="none" stroke="rgba(246,241,231,0.35)" strokeWidth={3} strokeDasharray="8 14" opacity={orbitView} />
        {/* the moon, with tiger stripes and jets from the south pole */}
        <g>
          <defs>
            <radialGradient id="enc" cx="38%" cy="34%" r="75%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="70%" stopColor="#cfe3ef" />
              <stop offset="100%" stopColor="#7d93a8" />
            </radialGradient>
            <clipPath id="encClip"><circle cx={mx} cy={my} r={mr} /></clipPath>
          </defs>
          {Array.from({ length: 24 }).map((_, i) => {
            const n = t > t101 ? 1 : i < 6 ? 1 : 0;
            const a = Math.PI / 2 + (rnd(i) - 0.5) * 1.1;
            const p = frac(t * 0.7 + rnd(i + 9));
            const L = mr * (2.2 + 1.2 * rnd(i + 3));
            const x0 = mx + mr * 0.85 * Math.cos(a), y0 = my + mr * 0.85 * Math.sin(a);
            return (
              <g key={i} opacity={jets * n * bright}>
                <line x1={x0} y1={y0} x2={x0 + L * Math.cos(a)} y2={y0 + L * Math.sin(a)} stroke={ICE} strokeWidth={mr * 0.05} opacity={0.35} strokeLinecap="round" />
                <circle cx={x0 + L * p * Math.cos(a)} cy={y0 + L * p * Math.sin(a)} r={mr * 0.04} fill="#fff" opacity={1 - p} />
              </g>
            );
          })}
          <Glow x={mx} y={my + mr * 1.6} r={mr * 2.4} color={ICE} o={jets * bright} id="plume" />
          <circle cx={mx} cy={my} r={mr} fill="url(#enc)" />
          <g clipPath="url(#encClip)">
            {[0, 1, 2, 3].map((i) => (
              <path key={i} d={`M ${mx - mr * 0.6} ${my + mr * (0.55 + i * 0.1)} q ${mr * 0.6} ${-mr * 0.12} ${mr * 1.2} 0`} stroke="#4f9fc8" strokeWidth={mr * 0.045} fill="none" />
            ))}
            {/* cut-away: ice shell and the ocean */}
            <g opacity={cut}>
              <path d={`M ${mx} ${my} L ${mx + mr} ${my} A ${mr} ${mr} 0 0 1 ${mx} ${my + mr} Z`} fill="#a9cde3" />
              <path d={`M ${mx} ${my} L ${mx + mr * 0.82} ${my} A ${mr * 0.82} ${mr * 0.82} 0 0 1 ${mx} ${my + mr * 0.82} Z`} fill="#1d6fb0" />
              <path d={`M ${mx} ${my} L ${mx + mr * 0.6} ${my} A ${mr * 0.6} ${mr * 0.6} 0 0 1 ${mx} ${my + mr * 0.6} Z`} fill="#6b5d55" />
            </g>
          </g>
        </g>
        <Txt x={1340} y={110} size={44} o={win(t, tMoon, tJets) * (1 - orbitView)}>ENCELADUS · ~500 KM ACROSS</Txt>
        <Txt x={1340} y={110} size={44} o={win(t, tJets, t101) * (1 - orbitView)} color={ICE}>JETS OF VAPOR AND ICE</Txt>
        <Txt x={1340} y={110} size={44} o={win(t, t101, tOcean) * (1 - orbitView)} color={ICE}>101 GEYSERS MAPPED</Txt>
        <Txt x={1600} y={430} size={40} anchor="start" o={cut} color="#5fb6f0">OCEAN</Txt>
        <Txt x={1340} y={110} size={44} o={cut} color="#5fb6f0">AN OCEAN UNDER THE ICE</Txt>
        {/* orbit clock and plume meter */}
        <g opacity={orbitView * (1 - ramp(t, S("payoff") - 0.6, 0.4))}>
          <Txt x={1500} y={120} size={44} o={win(t, tOrbit + 0.5, tSqueeze + 0.2)} color={PAPER}>ONE ORBIT: 33 HOURS</Txt>
          <rect x={1460} y={720} width={380} height={34} rx={17} fill="rgba(246,241,231,0.18)" opacity={ramp(t, tSqueeze - 0.2, 0.4)} />
          <rect x={1460} y={720} width={380 * bright} height={34} rx={17} fill={ICE} opacity={ramp(t, tSqueeze - 0.2, 0.4)} />
          <Txt x={1650} y={690} size={34} o={ramp(t, tSqueeze - 0.2, 0.4)} color={ICE}>PLUME BRIGHTNESS</Txt>
          <Txt x={1500} y={120} size={44} o={win(t, tSqueeze + 0.2, tFar)} color={AMBER}>NEAR SATURN: SQUEEZED, DIM</Txt>
          <Txt x={1500} y={120} size={44} o={win(t, tFar, S("payoff"))} color={ICE}>FAR OUT: 3–4× BRIGHTER</Txt>
        </g>
      </Svg>
    </AbsoluteFill>
  );
};
