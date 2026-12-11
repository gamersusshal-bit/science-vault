import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/salty-sea/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string, nth = 0) => line(id).words.filter((x) => norm(x.text).startsWith(w))[nth].start;

// palette: deep sea teal / aqua salt glow / sand / dusk sky
const AQUA = "#5ef0d0";
const SALT = "#f4fffb";
const FRESH = "#7fd6ff";
const SAND = "#e8c38a";
const SUN = "#ffd36b";
const INK = "#071a24";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const HOOK = line("hook");
const METER = line("meter");
const ROCK = line("rock");
const EXIT = line("exit");
const TWIST = line("twist");
const CLIMAX = line("climax");
const PAYOFF = line("payoff");
const T_POUR = wordStart("hook", "pour");
const T_SALTY = wordStart("hook", "salty");
const T_GRAMS = wordStart("meter", "thirty");
const T_RAIN = wordStart("rock", "rain");
const T_EATS = wordStart("rock", "eats");
const T_CARRY = wordStart("rock", "carry");
const T_GIVE = wordStart("exit", "give");
const T_THROUGH = wordStart("exit", "through");
const T_STAYS = wordStart("exit", "stays");
const T_NOEXIT = wordStart("twist", "exit");
const T_SUN = wordStart("twist", "sun");
const T_FOLLOW = wordStart("twist", "follow");
const T_RAIN2 = wordStart("climax", "rain");
const T_AGES = wordStart("climax", "ages");
const T_PILES = wordStart("climax", "piles");
const T_FRESH2 = wordStart("payoff", "only");

const rnd = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// river polyline (world coords)
const RIVER: [number, number][] = [
  [170, 610], [205, 690], [250, 760], [292, 812], [360, 822], [432, 824], [500, 880], [560, 950], [650, 1004],
];
const SEGS = RIVER.slice(1).map((p, i) => Math.hypot(p[0] - RIVER[i][0], p[1] - RIVER[i][1]));
const RLEN = SEGS.reduce((a, b) => a + b, 0);
const along = (u: number): [number, number] => {
  let d = Math.max(0, Math.min(1, u)) * RLEN;
  for (let i = 0; i < SEGS.length; i++) {
    if (d <= SEGS[i]) {
      const k = d / SEGS[i];
      return [RIVER[i][0] + (RIVER[i + 1][0] - RIVER[i][0]) * k, RIVER[i][1] + (RIVER[i + 1][1] - RIVER[i][1]) * k];
    }
    d -= SEGS[i];
  }
  return RIVER[RIVER.length - 1];
};
const RIVER_D = "M " + RIVER.map((p) => p.join(" ")).join(" L ");

const SEA_Y = 1004;
const N_GRAINS = 110;
const TRAVEL = 2.4;
// spawn times: a trickle from 'eats' through the exit line, a surge during the climax
const spawn = (i: number) => {
  const k = i / N_GRAINS;
  if (k < 0.45) return T_EATS + (k / 0.45) * (TWIST.start + 1.5 - T_EATS);
  return T_RAIN2 + ((k - 0.45) / 0.55) * (T_PILES - 1.2 - T_RAIN2);
};

// jar meter: shows the fact (35 g) in the meter line, resets, then refills as salt reaches the sea
const jarGrams = (t: number) => {
  const shown = interpolate(t, [T_GRAMS - 0.2, T_GRAMS + 1.0], [0, 35], { ...clamp, easing: ease });
  const reset = interpolate(t, [ROCK.start - 0.1, ROCK.start + 0.5], [1, 0], clamp);
  const build =
    interpolate(t, [T_EATS + TRAVEL, TWIST.start + 1.5 + TRAVEL], [0, 11], clamp) +
    interpolate(t, [T_RAIN2 + TRAVEL * 0.6, T_PILES], [0, 24], { ...clamp, easing: Easing.in(Easing.quad) });
  return t < ROCK.start + 0.5 ? shown * reset : Math.min(35, build);
};

const WText: React.FC<{ x: number; y: number; s: number; size?: number; color: string; o: number; children: React.ReactNode; anchor?: "middle" | "start" | "end" }> = ({ x, y, s, size = 38, color, o, children, anchor = "middle" }) => (
  <text x={x} y={y} fontFamily={FONT} fontWeight={700} fontSize={size / s} letterSpacing={3 / s} fill={color} opacity={o} textAnchor={anchor} style={{ paintOrder: "stroke", stroke: "rgba(4,14,20,0.9)", strokeWidth: 8 / s }}>
    {children}
  </text>
);

export const SaltySea: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // ---------- camera ----------
  const keys = [0, METER.start, METER.end, ROCK.start + 0.3, ROCK.end - 0.2, EXIT.start + 0.3, EXIT.end - 0.2, TWIST.start + 0.4, T_SUN, T_FOLLOW + 0.3, CLIMAX.start + 0.6, CLIMAX.end, PAYOFF.end + 2];
  const fxs = [540, 560, 640, 250, 260, 380, 390, 820, 760, 800, 540, 540, 560];
  const fys = [860, 880, 900, 760, 780, 840, 850, 1080, 860, 1020, 860, 860, 900];
  const ss = [1.0, 1.04, 1.12, 1.55, 1.62, 1.85, 1.95, 1.45, 1.15, 1.3, 0.98, 1.0, 1.06];
  const cam = {
    fx: interpolate(t, keys, fxs, { ...clamp, easing: ease }),
    fy: interpolate(t, keys, fys, { ...clamp, easing: ease }),
    s: interpolate(t, keys, ss, { ...clamp, easing: ease }),
  };
  const shake = 9 * Math.exp(-Math.max(0, t - T_POUR) * 6) * (t > T_POUR ? 1 : 0) + 12 * Math.exp(-Math.max(0, t - T_PILES) * 5) * (t > T_PILES ? 1 : 0);
  const camT = `translate(${540 + Math.sin(frame * 2.1) * shake} ${900 + Math.cos(frame * 1.7) * shake}) scale(${cam.s}) translate(${-cam.fx} ${-cam.fy})`;

  // ---------- state ----------
  const pourFront = interpolate(t, [T_POUR - 0.05, T_POUR + 0.6], [0.25, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const splash = interpolate(t, [T_POUR + 0.5, T_POUR + 1.2], [0, 1], clamp);
  const grams = jarGrams(t);
  const saltiness = t < ROCK.start + 0.5 ? interpolate(t, [T_GRAMS, T_GRAMS + 1], [0.15, 1], clamp) * interpolate(t, [ROCK.start - 0.1, ROCK.start + 0.5], [1, 0], clamp) : grams / 35;
  const rainO = interpolate(t, [T_RAIN - 0.2, T_RAIN + 0.2, ROCK.end, ROCK.end + 0.4], [0, 1, 1, 0], clamp) + interpolate(t, [T_RAIN2 - 0.2, T_RAIN2 + 0.2, T_PILES, T_PILES + 0.6], [0, 1, 1, 0], clamp);
  const crack = interpolate(t, [T_EATS - 0.1, T_EATS + 0.8], [0, 1], clamp);
  const sunO = interpolate(t, [T_SUN - 0.4, T_SUN + 0.3], [0, 1], clamp);
  const vapourOn = interpolate(t, [T_SUN, T_SUN + 0.5], [0, 1], clamp);
  const wallO = interpolate(t, [T_NOEXIT - 0.2, T_NOEXIT + 0.3, T_SUN + 0.6, T_SUN + 1.2], [0, 1, 1, 0], clamp);
  const lakeO = interpolate(t, [T_GIVE - 0.2, T_GIVE + 0.4, EXIT.end, EXIT.end + 0.4], [0, 1, 1, 0], clamp);
  const ages = interpolate(t, [T_AGES - 0.2, T_AGES + 0.3, T_PILES + 0.8, T_PILES + 1.4], [0, 1, 1, 0], clamp);
  const pileFlash = interpolate(t, [T_PILES, T_PILES + 0.1, T_PILES + 0.8], [0, 1, 0], clamp);
  const endA = interpolate(t, [PAYOFF.start - 0.1, PAYOFF.start + 0.4], [0, 1], clamp);
  const endB = interpolate(t, [T_FRESH2 - 0.1, T_FRESH2 + 0.4], [0, 1], clamp);
  // day/night flicker while "ages" pass
  const dayPhase = t > T_AGES && t < T_PILES + 0.6 ? 0.5 + 0.5 * Math.sin((t - T_AGES) * 14) : 1;
  const skyDim = interpolate(dayPhase, [0, 1], [0.55, 0], clamp) * ages;

  // sea colour from fresh blue to salty teal
  const lerp = (a: number, b: number, k: number) => Math.round(a + (b - a) * k);
  const k = Math.max(0, Math.min(1, saltiness));
  const seaTop = `rgb(${lerp(46, 40, k)},${lerp(130, 196, k)},${lerp(214, 180, k)})`;
  const seaBot = `rgb(${lerp(10, 6, k)},${lerp(40, 70, k)},${lerp(90, 72, k)})`;

  // ---------- grains ----------
  const grains: React.ReactNode[] = [];
  for (let i = 0; i < N_GRAINS; i++) {
    const ts = spawn(i);
    if (t < ts) continue;
    const u = (t - ts) / TRAVEL;
    let x: number, y: number;
    const tx = 690 + rnd(i) * 520;
    const ty = SEA_Y + 50 + rnd(i + 99) * 340 * Math.min(1, (tx - 640) / 300);
    if (u < 1) {
      [x, y] = along(u);
      x += Math.sin(t * 9 + i) * 3;
    } else {
      const v = Math.min(1, (u - 1) * 2.2);
      const e = Easing.out(Easing.cubic)(v);
      x = 650 + (tx - 650) * e + Math.sin(t * 1.3 + i) * 8 * v;
      y = SEA_Y + 6 + (ty - SEA_Y - 6) * e + Math.cos(t * 1.1 + i * 2) * 6 * v;
    }
    const born = interpolate(t - ts, [0, 0.25], [0, 1], clamp);
    grains.push(<circle key={i} cx={x} cy={y} r={6.5} fill={SALT} opacity={0.95 * born} style={{ filter: `drop-shadow(0 0 6px ${AQUA})` }} />);
  }
  // grains that pop out of the rock at 'eats' (before they enter the river)
  const chips: React.ReactNode[] = [];
  for (let i = 0; i < 14; i++) {
    const p = interpolate(t, [T_EATS + i * 0.08, T_EATS + i * 0.08 + 0.7], [0, 1], clamp);
    const q = interpolate(t, [T_CARRY, T_CARRY + 0.8], [1, 0], clamp);
    if (p <= 0 || q <= 0) continue;
    const x0 = 110 + rnd(i + 5) * 140;
    const y0 = 640 + rnd(i + 7) * 120;
    const [rx, ry] = along(0.05 + rnd(i) * 0.2);
    const kk = interpolate(t, [T_CARRY, T_CARRY + 0.8], [0, 1], clamp);
    chips.push(<circle key={i} cx={x0 + (rx - x0) * kk} cy={y0 - 18 * p + (ry - y0) * kk} r={7} fill={SALT} opacity={p * q} style={{ filter: `drop-shadow(0 0 8px ${AQUA})` }} />);
  }

  // vapour puffs rising off the sea
  const vapour: React.ReactNode[] = [];
  if (vapourOn > 0) {
    for (let i = 0; i < 16; i++) {
      const period = 2.2;
      const ph = ((t - T_SUN) / period + rnd(i)) % 1;
      if (t - T_SUN < rnd(i) * 0.8) continue;
      const x = 700 + rnd(i + 3) * 360 + Math.sin(ph * 6 + i) * 14;
      const y = SEA_Y - 10 - ph * 520;
      vapour.push(<circle key={i} cx={x} cy={y} r={9 + ph * 10} fill={FRESH} opacity={vapourOn * (1 - ph) * 0.8} />);
    }
  }
  // salt grains that try to leave with the vapour and fall back
  const bouncers: React.ReactNode[] = [];
  const bounceO = interpolate(t, [T_SUN + 0.4, T_SUN + 0.8, CLIMAX.start, CLIMAX.start + 0.4], [0, 1, 1, 0], clamp);
  for (let i = 0; i < 5; i++) {
    const ph = ((t - T_SUN) * 1.4 + i * 0.2) % 1;
    const x = 760 + i * 70;
    const y = SEA_Y - 4 - Math.sin(ph * Math.PI) * 46;
    bouncers.push(<circle key={i} cx={x} cy={y} r={8} fill={SALT} opacity={bounceO} style={{ filter: `drop-shadow(0 0 8px ${AQUA})` }} />);
  }

  // rain streaks
  const rain: React.ReactNode[] = [];
  if (rainO > 0) {
    for (let i = 0; i < 40; i++) {
      const x = 20 + rnd(i) * 420;
      const y = 380 + (((t * 900 + rnd(i + 9) * 600) % 420));
      rain.push(<line key={i} x1={x} y1={y} x2={x - 8} y2={y + 34} stroke={FRESH} strokeWidth={4} opacity={0.8 * Math.min(1, rainO)} strokeLinecap="round" />);
    }
  }
  const cloudX = t > CLIMAX.start ? interpolate(t, [CLIMAX.start - 0.3, CLIMAX.start + 0.8], [820, 230], { ...clamp, easing: ease }) : 230;
  const cloudO = Math.max(interpolate(t, [T_RAIN - 0.5, T_RAIN], [0, 1], clamp) * interpolate(t, [ROCK.end, ROCK.end + 0.5], [1, 0], clamp), interpolate(t, [T_FOLLOW, T_FOLLOW + 0.5, T_PILES + 0.5, T_PILES + 1], [0, 1, 1, 0], clamp));
  const cloudXX = t > T_FOLLOW && t < CLIMAX.start ? interpolate(t, [T_FOLLOW, CLIMAX.start], [900, 820], clamp) : cloudX;

  // river flow dashes
  const flowOff = -((t * 120) % 60);

  const s = cam.s;
  const lab = (a: number, b: number, c: number, d: number) => interpolate(t, [a, b, c, d], [0, 1, 1, 0], clamp);

  return (
    <AbsoluteFill style={{ background: INK }}>
      <Audio src={staticFile("salty-sea/narration.wav")} />
      <Audio src={staticFile("salty-sea/bed.wav")} volume={0.6} />

      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute" }}>
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0d2a44" />
            <stop offset="0.6" stopColor="#2b5f7c" />
            <stop offset="1" stopColor="#7fb2b8" />
          </linearGradient>
          <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={seaTop} />
            <stop offset="1" stopColor={seaBot} />
          </linearGradient>
          <linearGradient id="rock" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8a6a4e" />
            <stop offset="1" stopColor="#3b2c22" />
          </linearGradient>
        </defs>
        <g transform={camT}>
          <rect x={-800} y={-400} width={2700} height={1420} fill="url(#sky)" />
          {/* sun */}
          <g opacity={sunO}>
            <circle cx={620} cy={330} r={110} fill={SUN} opacity={0.18} />
            <circle cx={620} cy={330} r={66} fill={SUN} style={{ filter: `drop-shadow(0 0 30px ${SUN})` }} />
          </g>
          {/* ground / seabed */}
          <rect x={-800} y={1000} width={2700} height={1400} fill="#2a1f19" />
          {[0,1,2,3,4].map((i) => <path key={"st"+i} d={`M -800 ${1080 + i * 90} Q 200 ${1060 + i * 95} 600 ${1120 + i * 90} T 1900 ${1500 + i * 60}`} stroke="#4a3729" strokeWidth={10} fill="none" />)}
          <path d={`M 560 1004 Q 640 1420 1000 1440 L 1900 1440 L 1900 ${SEA_Y} Z`} fill="url(#sea)" />
          {/* salty shimmer in the sea */}
          {Array.from({ length: 26 }).map((_, i) => (
            <circle key={i} cx={720 + rnd(i + 40) * 560} cy={SEA_Y + 30 + rnd(i + 60) * 360} r={3} fill={SALT} opacity={0.6 * k * (0.5 + 0.5 * Math.sin(t * 3 + i))} />
          ))}
          {grains}
          {/* sea surface waves */}
          <path d={`M 600 ${SEA_Y} ${Array.from({ length: 30 }).map((_, i) => `Q ${615 + i * 45} ${SEA_Y - 8 * Math.sin(t * 3 + i)} ${645 + i * 45} ${SEA_Y}`).join(" ")}`} stroke={SALT} strokeWidth={3} fill="none" opacity={0.5} />
          {/* hill */}
          <path d="M -800 1010 L -800 760 Q -100 500 160 560 Q 300 600 380 760 Q 450 900 610 1010 Z" fill="url(#rock)" />
          {[0, 1, 2, 3].map((i) => (
            <path key={i} d={`M -300 ${720 + i * 70} Q 100 ${640 + i * 70} ${300 + i * 60} ${760 + i * 60}`} stroke="#a3815f" strokeWidth={4} fill="none" opacity={0.5} />
          ))}
          {/* cracks from acidic rain */}
          <g opacity={crack}>
            <path d="M 120 600 l 20 40 l -12 30 l 24 36" stroke={AQUA} strokeWidth={5} fill="none" />
            <path d="M 210 640 l -16 36 l 18 26 l -8 40" stroke={AQUA} strokeWidth={5} fill="none" />
            <path d="M 60 700 l 26 30 l -6 34" stroke={AQUA} strokeWidth={5} fill="none" />
          </g>
          {/* lake basin (the river passes through it) */}
          <ellipse cx={362} cy={823} rx={96} ry={26} fill={FRESH} />
          <ellipse cx={362} cy={818} rx={86} ry={12} fill="#c8f0ff" opacity={0.6} />
          {/* river */}
          <path d={RIVER_D} stroke={FRESH} strokeWidth={20} fill="none" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${pourFront} 2`} />
          <path d={RIVER_D} stroke="#d8f6ff" strokeWidth={5} fill="none" strokeDasharray="18 42" strokeDashoffset={flowOff} opacity={pourFront > 0.98 ? 0.8 : 0} />
          {/* splash */}
          <circle cx={650} cy={SEA_Y} r={20 + 120 * splash} stroke={SALT} strokeWidth={6} fill="none" opacity={(1 - splash) * (t > T_POUR + 0.5 ? 1 : 0)} />
          {chips}
          {/* lake in/out arrows */}
          <g opacity={lakeO}>
            <path d="M 250 770 l 30 34" stroke={SALT} strokeWidth={6 / s} markerEnd="" />
            <polygon points="282,808 266,800 278,790" fill={SALT} />
            <path d="M 445 828 l 34 30" stroke={AQUA} strokeWidth={6 / s} />
            <polygon points="484,862 468,856 478,844" fill={AQUA} />
          </g>
          {/* no-exit walls */}
          <path d={`M 560 1004 Q 640 1420 1000 1440 L 1900 1440`} stroke="#ff7a7a" strokeWidth={12} fill="none" opacity={wallO} strokeDasharray="30 18" />
          {vapour}
          {bouncers}
          {/* cloud */}
          <g opacity={cloudO} transform={`translate(${cloudXX} 360)`}>
            <ellipse cx={0} cy={0} rx={150} ry={50} fill="#e9f4f7" />
            <ellipse cx={-60} cy={-30} rx={80} ry={50} fill="#e9f4f7" />
            <ellipse cx={60} cy={-38} rx={90} ry={56} fill="#e9f4f7" />
          </g>
          {rain}
          {/* labels in the world */}
          <WText x={170} y={530} s={s} color={FRESH} o={lab(-1, 0, HOOK.end + 0.6, HOOK.end + 1.0)} size={42}>FRESH RIVER</WText>
          <WText x={880} y={1220} s={s} color={SALT} o={lab(-1, 0, HOOK.end + 0.6, HOOK.end + 1.0)} size={50}>SALTY SEA?</WText>
          <WText x={160} y={520} s={s} color={FRESH} o={lab(T_RAIN - 0.2, T_RAIN + 0.2, T_EATS, T_EATS + 0.3)} size={40}>SLIGHTLY ACIDIC RAIN</WText>
          <WText x={160} y={520} s={s} color={AQUA} o={lab(T_EATS, T_EATS + 0.3, ROCK.end - 0.1, ROCK.end + 0.2)} size={40}>SALT FREED FROM ROCK</WText>
          <WText x={362} y={760} s={s} color={SALT} o={lab(T_GIVE + 0.3, T_GIVE + 0.6, EXIT.end, EXIT.end + 0.3)} size={40}>LAKE WITH AN EXIT</WText>
          <WText x={260} y={760} s={s} color={SALT} o={0} size={34}>IN</WText>
          <WText x={510} y={905} s={s} color={AQUA} o={lab(T_THROUGH - 0.2, T_THROUGH + 0.2, EXIT.end, EXIT.end + 0.3)} size={36}>SALT OUT</WText>
          <WText x={362} y={885} s={s} color={FRESH} o={lab(T_STAYS - 0.2, T_STAYS + 0.2, EXIT.end, EXIT.end + 0.3)} size={44}>STAYS FRESH</WText>
          <WText x={900} y={1290} s={s} color="#ff9a9a" o={lab(T_NOEXIT - 0.1, T_NOEXIT + 0.3, T_SUN + 0.5, T_SUN + 0.9)} size={52}>NO EXIT</WText>
          <WText x={640} y={720} s={s} color={FRESH} o={lab(T_SUN + 0.3, T_SUN + 0.7, CLIMAX.start, CLIMAX.start + 0.3)} size={42}>WATER LEAVES AS VAPOR</WText>
          <WText x={880} y={1110} s={s} color={SALT} o={lab(T_FOLLOW - 0.2, T_FOLLOW + 0.2, CLIMAX.start + 0.2, CLIMAX.start + 0.5)} size={44}>SALT STAYS</WText>
        </g>
      </svg>

      {/* night flicker as ages pass */}
      <AbsoluteFill style={{ background: `rgba(2,8,20,${skyDim})`, pointerEvents: "none" }} />

      {/* jar meter (screen space, top right) */}
      <div style={{ position: "absolute", left: 790, top: 250, width: 210, opacity: interpolate(t, [METER.start - 0.2, METER.start + 0.3], [0, 1], clamp) * interpolate(t, [PAYOFF.start - 0.2, PAYOFF.start + 0.2], [1, 0], clamp) }}>
        <svg width={210} height={330} viewBox="0 0 210 330">
          <rect x={45} y={10} width={120} height={22} rx={6} fill="#b9d6d0" />
          <path d="M 40 40 L 170 40 L 170 300 Q 170 318 152 318 L 58 318 Q 40 318 40 300 Z" fill="rgba(127,214,255,0.25)" stroke={SALT} strokeWidth={5} />
          <rect x={46} y={318 - 6 - (grams / 35) * 200} width={118} height={(grams / 35) * 200} rx={6} fill={SALT} style={{ filter: `drop-shadow(0 0 10px ${AQUA})` }} />
          <line x1={30} y1={112} x2={180} y2={112} stroke={AQUA} strokeWidth={4} strokeDasharray="10 6" />
        </svg>
        <div style={{ position: "absolute", top: 92, left: -150, width: 170, textAlign: "right", fontFamily: FONT, fontWeight: 700, fontSize: 34, color: AQUA }}>35 g</div>
        <div style={{ textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 58, color: SALT, textShadow: "0 2px 10px #000", marginTop: -6 }}>{Math.round(grams)} g</div>
        <div style={{ textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 26, letterSpacing: 2, color: "rgba(244,255,251,0.85)", marginTop: 2 }}>PER KG SEAWATER</div>
      </div>
      {/* rewind tag */}
      <div style={{ position: "absolute", top: 1330, left: 0, width: 1080, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 44, letterSpacing: 3, color: SAND, opacity: lab(ROCK.start - 0.1, ROCK.start + 0.2, ROCK.start + 1.8, ROCK.start + 2.2), textShadow: "0 2px 10px #000" }}>
        REWIND: A FRESH SEA
      </div>
      {/* ages tag */}
      <div style={{ position: "absolute", top: 250, left: 60, fontFamily: FONT, fontWeight: 700, fontSize: 46, letterSpacing: 3, color: SUN, opacity: ages, textShadow: "0 2px 10px #000" }}>
        AGES PASS ▶▶
      </div>
      <div style={{ position: "absolute", top: 1180, left: 0, width: 1080, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 96, color: SALT, opacity: pileFlash, textShadow: `0 0 30px ${AQUA}` }}>35 g</div>
      <AbsoluteFill style={{ background: `rgba(94,240,208,${0.18 * pileFlash})`, pointerEvents: "none" }} />

      {/* payoff */}
      <div style={{ position: "absolute", top: 470, left: 60, width: 960, padding: "20px 0", borderRadius: 30, background: `rgba(7,26,36,${0.86 * endA})`, textAlign: "center", fontFamily: FONT }}>
        <div style={{ fontWeight: 700, fontSize: 56, color: FRESH, opacity: endA, transform: `translateY(${20 * (1 - endA)}px)` }}>FRESH WATER COMES IN.</div>
        <div style={{ fontWeight: 700, fontSize: 72, lineHeight: 1.15, color: AQUA, opacity: endB, transform: `scale(${0.85 + 0.15 * endB})` }}>ONLY FRESH WATER LEAVES.</div>
      </div>

      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.4) 100%)", pointerEvents: "none" }} />
      <SeriesTag name="Why It Happens" n={19} accent={AQUA} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={AQUA} />
      <SeriesOutro name="Why It Happens" next={20} accent={AQUA} />
    </AbsoluteFill>
  );
};
