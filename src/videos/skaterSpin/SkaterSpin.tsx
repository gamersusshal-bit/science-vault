import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { Starfield } from "../../primitives/Starfield";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/skater-spin/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

// palette: arena navy, ice white-blue, coral costume and accent
const CORAL = "#ff5d73";
const ICE = "#dff4ff";
const NAVY = "#0b1330";
const INK = "#070b1c";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e = ease) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

const HOOK = line("hook");
const WIDE = line("wide");
const PULL = line("pull");
const KEEP = line("keep");
const STRANGE = line("strange");
const STAR = line("star");
const PAYOFF = line("payoff");
const END = timeline.duration;
const T_SLOW = at("wide", "slow");
const T_WATCH = at("wide", "watch");
const T_MIDDLE = at("pull", "middle");
const T_SPEEDS = at("keep", "speeds");
const T_STARS = at("strange", "dying");
const T_COL = at("star", "collapses");
const T_CITY = at("star", "city");
const T_THIRTY = at("star", "thirty");
const T_PULLED = at("payoff", "pulled");

// arm reach (hand distance from the spin axis, px)
const R_WIDE = 330;
const R_TUCK = 92;
const reach = (t: number): number => {
  if (t < 2.4) return mix(320, R_TUCK + 8, ramp(t, 0.12, 2.3));
  if (t < PULL.start) return mix(R_TUCK + 8, R_WIDE, ramp(t, 2.4, WIDE.start + 0.6));
  if (t < PAYOFF.start - 0.4) return mix(R_WIDE, R_TUCK, ramp(t, PULL.start + 0.1, T_MIDDLE + 0.3));
  if (t < END - 1.8) return mix(R_WIDE, R_TUCK + 8, ramp(t, T_PULLED - 0.1, T_PULLED + 0.6));
  return mix(R_TUCK + 8, 320, ramp(t, END - 1.7, END - 0.35));
};
// simple model: body + two arm weights; angular momentum fixed (nobody pushes)
const M = 1.69;
const inertia = (r: number) => 1 + 2 * M * (r / R_WIDE) ** 2;
const L_SPIN = 0.8 * inertia(R_WIDE); // 0.8 turns per second with arms wide
const omega = (t: number) => L_SPIN / inertia(reach(t)); // turns per second
const OMEGA_MAX = L_SPIN / inertia(R_TUCK);
const DT = 1 / 120;
const ANG: number[] = (() => {
  const a = [0.6];
  const n = Math.ceil(END / DT) + 4;
  for (let i = 1; i < n; i++) a.push(a[i - 1] + 2 * Math.PI * omega((i - 0.5) * DT) * DT);
  return a;
})();
const angle = (t: number) => {
  const x = Math.max(0, t / DT);
  const i = Math.min(ANG.length - 2, Math.floor(x));
  return mix(ANG[i], ANG[i + 1], x - i);
};

// skater geometry
const CX = 540;
const SHY = 600; // shoulder height
const HIPY = 860;
const SKATEY = 1236;
const TILT = 0.24; // how flat the spin plane looks (camera slightly above)

const Arm: React.FC<{ a: number; r: number; o?: number }> = ({ a, r, o = 1 }) => {
  const sx = CX + Math.cos(a) * 62;
  const sy = SHY + Math.sin(a) * 62 * TILT;
  const hx = CX + Math.cos(a) * r;
  const hy = SHY + 14 + Math.sin(a) * r * TILT;
  const ex = (sx + hx) / 2;
  const ey = (sy + hy) / 2 + 10;
  return (
    <g opacity={o}>
      <path d={`M${sx} ${sy} Q ${ex} ${ey} ${hx} ${hy}`} stroke={INK} strokeWidth={40} fill="none" strokeLinecap="round" />
      <path d={`M${sx} ${sy} Q ${ex} ${ey} ${hx} ${hy}`} stroke="#f2c3a6" strokeWidth={26} fill="none" strokeLinecap="round" />
      <path d={`M${sx} ${sy} Q ${ex} ${ey} ${(sx + ex) / 2 + (hx - sx) * 0.15} ${(sy + ey) / 2}`} stroke={CORAL} strokeWidth={30} fill="none" strokeLinecap="round" />
      <circle cx={hx} cy={hy} r={17} fill="#f2c3a6" stroke={INK} strokeWidth={6} />
    </g>
  );
};

const Skater: React.FC<{ a: number; r: number; w: number }> = ({ a, r, w }) => {
  const fast = Math.min(1, w / OMEGA_MAX);
  const front = Math.sin(a) > 0; // arm at angle a is nearer the camera
  const ghosts = fast > 0.45 ? [0.35, 0.7, 1.05].map((d) => a - d * fast * 0.9) : [];
  const sw = 34 + Math.abs(Math.cos(a)) * 40; // shoulder half-width as she turns
  const skirt = 118 + 70 * fast;
  const bunX = CX + Math.sin(a + Math.PI / 2) * 30;
  const bunBehind = Math.cos(a + Math.PI / 2) > 0;
  const freeK = a + 0.8;
  const arms = (aa: number, o: number, near: boolean) =>
    [aa, aa + Math.PI].filter((x) => (Math.sin(x) > 0) === near).map((x, i) => <Arm key={`${i}-${o}`} a={x} r={r} o={o} />);
  return (
    <g>
      {/* far arms and their blur */}
      {ghosts.map((g, i) => (
        <g key={i}>{arms(g, 0.18, false)}</g>
      ))}
      {arms(a, 1, false)}
      {/* standing leg */}
      <path d={`M${CX - 12} ${HIPY} L${CX - 6} ${SKATEY - 30}`} stroke={INK} strokeWidth={44} strokeLinecap="round" />
      <path d={`M${CX - 12} ${HIPY} L${CX - 6} ${SKATEY - 30}`} stroke="#e9b597" strokeWidth={30} strokeLinecap="round" />
      <path d={`M${CX - 40} ${SKATEY - 34} h68 l6 22 h-80 z`} fill="#ffffff" stroke={INK} strokeWidth={6} />
      <path d={`M${CX - 50} ${SKATEY - 4} h96`} stroke="#9fb6c8" strokeWidth={8} strokeLinecap="round" />
      {/* free leg, crossed in front */}
      <path d={`M${CX + 8} ${HIPY} Q ${CX + Math.cos(freeK) * 70} ${1010} ${CX + Math.cos(freeK) * 22} ${1090}`} stroke={INK} strokeWidth={42} fill="none" strokeLinecap="round" />
      <path d={`M${CX + 8} ${HIPY} Q ${CX + Math.cos(freeK) * 70} ${1010} ${CX + Math.cos(freeK) * 22} ${1090}`} stroke="#e9b597" strokeWidth={28} fill="none" strokeLinecap="round" />
      {/* skirt */}
      <path d={`M${CX - 62} ${HIPY - 70} L${CX - skirt} ${HIPY + 40} Q ${CX} ${HIPY + 70 + Math.sin(a * 2) * 8} ${CX + skirt} ${HIPY + 40} L${CX + 62} ${HIPY - 70} Z`} fill={CORAL} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
      {/* torso */}
      <path d={`M${CX - sw} ${SHY - 6} Q ${CX} ${SHY - 26} ${CX + sw} ${SHY - 6} L${CX + 46} ${HIPY - 60} L${CX - 46} ${HIPY - 60} Z`} fill={CORAL} stroke={INK} strokeWidth={8} strokeLinejoin="round" />
      <path d={`M${CX - 46} ${HIPY - 78} H${CX + 46}`} stroke="#ffd2da" strokeWidth={10} />
      {/* head */}
      {bunBehind && <circle cx={bunX} cy={SHY - 128} r={26} fill="#3a2317" stroke={INK} strokeWidth={6} />}
      <rect x={CX - 14} y={SHY - 60} width={28} height={50} fill="#f2c3a6" />
      <circle cx={CX} cy={SHY - 100} r={50} fill="#f2c3a6" stroke={INK} strokeWidth={8} />
      <path d={`M${CX - 50} ${SHY - 104} Q ${CX} ${SHY - 168} ${CX + 50} ${SHY - 104} Q ${CX} ${SHY - 130} ${CX - 50} ${SHY - 104}`} fill="#3a2317" />
      {!bunBehind && <circle cx={bunX} cy={SHY - 128} r={26} fill="#3a2317" stroke={INK} strokeWidth={6} />}
      {/* near arms and their blur */}
      {ghosts.map((g, i) => (
        <g key={i}>{arms(g, 0.2, true)}</g>
      ))}
      {arms(a, 1, true)}
      {front ? null : null}
    </g>
  );
};

const Label: React.FC<{ y: number; o: number; children: React.ReactNode; color?: string; size?: number }> = ({ y, o, children, color = "#fff", size = 60 }) =>
  o <= 0 ? null : (
    <text x={540} y={y} opacity={o} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={size} letterSpacing={3} fill={color} stroke={INK} strokeWidth={12} paintOrder="stroke" strokeLinejoin="round">
      {children}
    </text>
  );

const Arena: React.FC<{ t: number; w: number; a: number; r: number }> = ({ t, w, a, r }) => {
  const fast = Math.min(1, w / OMEGA_MAX);
  const targetO = ramp(t, T_WATCH - 0.2, T_WATCH + 0.3) * (1 - ramp(t, T_SPEEDS, T_SPEEDS + 0.4));
  return (
    <g>
      <rect width={1080} height={1920} fill="url(#sarena)" />
      <rect width={1080} height={1920} fill={CORAL} opacity={0.22 * Math.max(0, fast - 0.35)} />
      {/* crowd lights */}
      {Array.from({ length: 40 }).map((_, i) => (
        <circle key={i} cx={(i * 137) % 1080} cy={300 + ((i * 71) % 420)} r={3 + (i % 3)} fill={i % 4 ? "#7f9cff" : "#ffd36b"} opacity={0.25 + 0.2 * Math.sin(t * 2 + i)} />
      ))}
      {/* ice */}
      <ellipse cx={CX} cy={1300} rx={900} ry={250} fill="url(#sice)" />
      <ellipse cx={CX} cy={SKATEY} rx={160 + 60 * fast} ry={(160 + 60 * fast) * TILT} fill="none" stroke="#b9dcf2" strokeWidth={5} />
      <ellipse cx={CX} cy={SKATEY} rx={90} ry={90 * TILT} fill="none" stroke="#c9e6f7" strokeWidth={4} />
      {/* spotlight */}
      <path d={`M${CX - 90} 0 L${CX + 90} 0 L${CX + 430} 1320 L${CX - 430} 1320 Z`} fill="url(#sspot)" />
      {/* hand orbit: the physical meter */}
      <ellipse cx={CX} cy={SHY + 14} rx={r} ry={r * TILT} fill="none" stroke={ICE} strokeWidth={4} strokeDasharray="14 12" opacity={0.7} />
      {targetO > 0 && <ellipse cx={CX} cy={SHY + 14} rx={R_TUCK} ry={R_TUCK * TILT} fill="none" stroke={CORAL} strokeWidth={8} opacity={targetO} />}
      {/* spin whirl: arcs that sweep round her as she speeds up */}
      {fast > 0.4 &&
        [0, 1, 2, 3].map((k) => {
          const rad = 150 + k * 55;
          const st = a * (1 - k * 0.12) + k * 1.7;
          const len = 1.6;
          const p0 = [CX + Math.cos(st) * rad, 760 + Math.sin(st) * rad * 0.5];
          const p1 = [CX + Math.cos(st + len) * rad, 760 + Math.sin(st + len) * rad * 0.5];
          return <path key={k} d={`M${p0[0]} ${p0[1]} A ${rad} ${rad * 0.5} 0 0 1 ${p1[0]} ${p1[1]}`} fill="none" stroke={k % 2 ? CORAL : "#ffffff"} strokeWidth={10 - k * 1.5} strokeLinecap="round" opacity={(fast - 0.4) * 1.5 * 0.8} />;
        })}
      {/* ice spray when fast */}
      {fast > 0.5 &&
        Array.from({ length: 18 }).map((_, i) => {
          const ph = a * 0.5 + i * 0.35;
          const d = 120 + ((t * 300 + i * 53) % 220);
          return <circle key={i} cx={CX + Math.cos(ph) * d} cy={SKATEY + Math.sin(ph) * d * TILT - 10} r={7 + (i % 3) * 3} fill="#ffffff" stroke="#8fb7d6" strokeWidth={2} opacity={Math.min(1, (fast - 0.5) * 2.4) * (1 - (d - 120) / 260)} />;
        })}
    </g>
  );
};

const Space: React.FC<{ t: number }> = ({ t }) => {
  const k = ramp(t, T_COL - 0.05, T_COL + 0.75, Easing.in(Easing.cubic));
  const R = mix(390, 30, k);
  const cy = 820;
  const spin = t < T_COL ? 0.5 * (t - STRANGE.start) : 0.5 * (T_COL - STRANGE.start) + 2.5 * (t - T_COL) ** 1.6 + 9 * Math.max(0, t - T_COL - 0.6);
  const flash = t > T_COL + 0.7 ? Math.max(0, 1 - (t - T_COL - 0.7) / 0.6) : 0;
  const shell = t > T_COL + 0.7 ? (t - T_COL - 0.7) * 900 : 0;
  const beamO = ramp(t, T_COL + 0.8, T_COL + 1.2);
  const cityO = ramp(t, T_CITY + 0.1, T_CITY + 0.5) * (1 - ramp(t, T_THIRTY + 1.0, T_THIRTY + 1.4));
  return (
    <g>
      {/* giant star with spots that show the slow spin */}
      {R > 40 && (
        <g>
          <circle cx={CX} cy={cy} r={R * 1.25} fill="url(#sglow)" />
          <circle cx={CX} cy={cy} r={R} fill="url(#sstar)" />
          {Array.from({ length: 7 }).map((_, i) => {
            const ph = spin * 2 * Math.PI + i * 0.9;
            const lat = ((i * 37) % 100) / 100 - 0.5;
            const vis = Math.cos(ph);
            if (vis <= 0) return null;
            return <ellipse key={i} cx={CX + Math.sin(ph) * R * 0.85 * Math.sqrt(1 - lat * lat)} cy={cy + lat * R * 1.4} rx={R * 0.11 * vis} ry={R * 0.08} fill="#b3301d" opacity={0.75} />;
          })}
        </g>
      )}
      {shell > 0 && <circle cx={CX} cy={cy} r={shell} fill="none" stroke="#ffb27a" strokeWidth={30} opacity={Math.max(0, 1 - shell / 900)} />}
      {/* pulsar beams, blurred by the fast spin */}
      {beamO > 0 &&
        [0, 1, 2, 3, 4, 5].map((g) => {
          const b = spin * 360 - g * 9;
          return (
            <g key={g} transform={`translate(${CX},${cy}) rotate(${b})`} opacity={beamO * (1 - g * 0.15)}>
              <path d="M0 0 L-60 -900 L60 -900 Z" fill="#9fe8ff" opacity={0.35} />
              <path d="M0 0 L-60 900 L60 900 Z" fill="#9fe8ff" opacity={0.35} />
            </g>
          );
        })}
      {R <= 40 && (
        <g>
          <circle cx={CX} cy={cy} r={70} fill="url(#sglow2)" />
          <circle cx={CX} cy={cy} r={R} fill="#f4fbff" />
        </g>
      )}
      {/* city for scale */}
      {cityO > 0 && (
        <g opacity={cityO}>
          {[-3, -2, -1, 0, 1, 2, 3].map((i) => {
            const h = 30 + ((i + 5) * 23) % 50;
            return <rect key={i} x={CX - 35 + (i + 3) * 10 - 5} y={cy + 110 - h} width={9} height={h} fill="#ffd36b" />;
          })}
          <path d={`M${CX - 50} ${cy + 112} H${CX + 50}`} stroke="#ffd36b" strokeWidth={4} />
        </g>
      )}
      {flash > 0 && <rect width={1080} height={1920} fill="#fff" opacity={flash * 0.8} />}
    </g>
  );
};

export const SkaterSpin: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const r = reach(t);
  const w = omega(t);
  const a = angle(t);
  // camera tilts up to the sky for the stars, then back down to the rink
  const toSpace = ramp(t, STRANGE.start - 0.1, T_STARS + 0.1) * (1 - ramp(t, PAYOFF.start - 0.45, PAYOFF.start + 0.15));
  const zoom = 1 + 0.08 * ramp(t, 0, 2.4) * (1 - ramp(t, 2.6, WIDE.start + 0.8)) + 0.07 * ramp(t, PULL.start, T_MIDDLE + 0.4) * (1 - ramp(t, STRANGE.start, STRANGE.start + 0.6));
  const lab = (x: number, y: number) => ramp(t, x, x + 0.25) * (1 - ramp(t, y - 0.25, y));
  const barH = 560 * Math.min(1, w / OMEGA_MAX);
  const dropPunch = t > 2.0 && t < 2.5 ? 1 - (t - 2.0) / 0.5 : 0;

  return (
    <AbsoluteFill style={{ background: NAVY }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute" }}>
        <defs>
          <linearGradient id="sarena" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#050918" />
            <stop offset="0.55" stopColor="#14214d" />
            <stop offset="1" stopColor="#24366e" />
          </linearGradient>
          <radialGradient id="sice" cx="0.5" cy="0.4" r="0.6">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="0.6" stopColor={ICE} />
            <stop offset="1" stopColor="#8fb7d6" />
          </radialGradient>
          <linearGradient id="sspot" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffffff" stopOpacity={0.22} />
            <stop offset="1" stopColor="#ffffff" stopOpacity={0.03} />
          </linearGradient>
          <radialGradient id="sstar" cx="0.42" cy="0.4" r="0.65">
            <stop offset="0" stopColor="#ffe08a" />
            <stop offset="0.6" stopColor="#ff8a3d" />
            <stop offset="1" stopColor="#d8462a" />
          </radialGradient>
          <radialGradient id="sglow">
            <stop offset="0.7" stopColor="#ff7a3d" stopOpacity={0.5} />
            <stop offset="1" stopColor="#ff7a3d" stopOpacity={0} />
          </radialGradient>
          <radialGradient id="sglow2">
            <stop offset="0" stopColor="#bff2ff" stopOpacity={0.9} />
            <stop offset="1" stopColor="#bff2ff" stopOpacity={0} />
          </radialGradient>
          <linearGradient id="scap" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={INK} stopOpacity={0} />
            <stop offset="0.3" stopColor={INK} stopOpacity={0.6} />
            <stop offset="0.7" stopColor={INK} stopOpacity={0.6} />
            <stop offset="1" stopColor={INK} stopOpacity={0} />
          </linearGradient>
        </defs>
        {/* rink world slides down as the camera tilts up */}
        <g transform={`translate(0,${toSpace * 1920})`} opacity={1 - toSpace * 0.3}>
          <g transform={`translate(540,800) scale(${zoom + 0.04 * dropPunch}) translate(-540,-800)`}>
            <Arena t={t} w={w} a={a} r={r} />
            <Skater a={a} r={r} w={w} />
          </g>
          {/* spin meter on the left */}
          <g opacity={1 - toSpace}>
            <rect x={60} y={560} width={40} height={560} rx={20} fill="#0a1230" stroke="#3b4c86" strokeWidth={4} />
            <rect x={66} y={1114 - barH} width={28} height={Math.max(0, barH - 0)} rx={14} fill={CORAL} />
            <text x={80} y={1170} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={34} letterSpacing={2} fill="#fff">SPIN</text>
          </g>
        </g>
        {toSpace > 0 && (
          <g transform={`translate(0,${(toSpace - 1) * 1920})`}>
            <rect width={1080} height={1920} fill="#02030a" />
          </g>
        )}
        <Label y={330} o={lab(T_SLOW - 0.5, PULL.start)} color={ICE}>ARMS WIDE: SLOW</Label>
        <Label y={330} o={lab(T_MIDDLE - 0.6, KEEP.start + 0.2)} color={CORAL}>WEIGHT MOVES IN</Label>
        <Label y={330} o={lab(T_SPEEDS - 0.3, STRANGE.start)}>SAME SPIN, FASTER</Label>
        <rect y={1380} width={1080} height={280} fill="url(#scap)" />
      </svg>
      {toSpace > 0.01 && (
        <AbsoluteFill style={{ transform: `translateY(${(toSpace - 1) * 1920}px)` }}>
          <Starfield seed="skater" count={200} />
          <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute" }}>
            <defs>
              <radialGradient id="sstar" cx="0.42" cy="0.4" r="0.65">
                <stop offset="0" stopColor="#ffe08a" />
                <stop offset="0.6" stopColor="#ff8a3d" />
                <stop offset="1" stopColor="#d8462a" />
              </radialGradient>
              <radialGradient id="sglow">
                <stop offset="0.7" stopColor="#ff7a3d" stopOpacity={0.5} />
                <stop offset="1" stopColor="#ff7a3d" stopOpacity={0} />
              </radialGradient>
              <radialGradient id="sglow2">
                <stop offset="0" stopColor="#bff2ff" stopOpacity={0.9} />
                <stop offset="1" stopColor="#bff2ff" stopOpacity={0} />
              </radialGradient>
            </defs>
            <Space t={t} />
            <Label y={330} o={lab(T_STARS - 0.1, T_COL)} color="#ffb27a">DYING STAR</Label>
            <Label y={330} o={lab(T_CITY - 0.1, PAYOFF.start - 0.3)} color="#9fe8ff">CITY-SIZED CORE</Label>
          </svg>
        </AbsoluteFill>
      )}
      <SeriesTag name="Why It Happens" n={29} accent={CORAL} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={CORAL} />
      <SeriesOutro name="Why It Happens" next={30} accent={CORAL} />
      <Audio src={staticFile("skater-spin/narration.wav")} />
      <Audio src={staticFile("skater-spin/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
