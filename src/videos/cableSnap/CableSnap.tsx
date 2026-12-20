import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/cable-snap/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

// palette: abyss ink-blue, cable orange, packet mint, break red
const ORANGE = "#ff9d3c";
const MINT = "#6dffc8";
const RED = "#ff4d5e";
const INK = "#050f1e";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e = ease) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const rnd = (i: number) => {
  const s = Math.sin(i * 61.9 + 3.7) * 43758.5453;
  return s - Math.floor(s);
};
type Pt = [number, number];
const bez = (p: Pt[], u: number): Pt => {
  const v = 1 - u;
  return [0, 1].map((k) => v * v * v * p[0][k] + 3 * v * v * u * p[1][k] + 3 * v * u * u * p[2][k] + u * u * u * p[3][k]) as Pt;
};
const dBez = (p: Pt[]) => `M${p[0]} C${p[1]} ${p[2]} ${p[3]}`;

const HOOK = line("hook");
const WAY = line("way");
const ROUTE = line("route");
const TONGA = line("tonga");
const REPAIR = line("repair");
const WEEKLY = line("weekly");
const PAYOFF = line("payoff");
const T_SNAP = at("hook", "snapped");
const T_WATCH = at("hook", "still") - 0.25;
const T_SENDS = at("route", "send");
const T_VOLC = at("tonga", "volcano");
const T_BROKE = at("tonga", "broke");
const T_TOOK = at("tonga", "took");
const T_HOOK = at("repair", "hook");
const T_HAUL = at("repair", "haul");
const T_SPLICE = at("repair", "splice");
const T_GLASS = at("repair", "glass");
const T_THREE = at("weekly", "three");
const T_DETOUR = at("payoff", "detour");

const toMap = WAY.start - 0.3;
const toTonga = TONGA.start - 0.3;
const toShip = REPAIR.start - 0.3;
const toSplice = T_SPLICE - 0.25;
const toWeek = WEEKLY.start - 0.3;
const toSea = T_DETOUR + 0.15;

const Label: React.FC<{ x: number; y: number; o: number; children: React.ReactNode; color?: string; size?: number }> = ({ x, y, o, children, color = "#fff", size = 52 }) => (
  <text x={x} y={y} opacity={o} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={size} letterSpacing={3} fill={color} stroke={INK} strokeWidth={12} paintOrder="stroke" strokeLinejoin="round">
    {children}
  </text>
);

/** The little cartoon the "viewer" is watching: a ball hopping over hills. */
const Phone: React.FC<{ t: number; w: number; frozen?: boolean; glow?: number }> = ({ t, w, frozen = false, glow = 0 }) => {
  const h = w * 1.75;
  const tt = frozen ? 3.2 : t;
  const hop = Math.abs(Math.sin(tt * 4.6));
  return (
    <g>
      {glow > 0 && <rect x={-w / 2 - 26} y={-h / 2 - 26} width={w + 52} height={h + 52} rx={w * 0.2} fill={MINT} opacity={0.3 * glow} />}
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={w * 0.13} fill="#e9eef8" />
      <svg x={-w / 2 + w * 0.05} y={-h / 2 + w * 0.05} width={w * 0.9} height={h - w * 0.1} viewBox="0 0 180 330" preserveAspectRatio="none">
        <rect width={180} height={330} rx={18} fill="#8ad8ff" />
        <circle cx={140} cy={60} r={24} fill="#ffe38a" />
        {[0, 1, 2, 3].map((i) => (
          <ellipse key={i} cx={(((i * 110 - tt * 70) % 440) + 440) % 440 - 110} cy={300} rx={90} ry={88} fill={i % 2 ? "#4fbf7a" : "#3aa568"} />
        ))}
        <ellipse cx={90} cy={214} rx={26 - hop * 10} ry={5} fill="#1d5c3a" opacity={0.5} />
        <g transform={`translate(90,${186 - hop * 80}) rotate(${tt * 190})`}>
          <circle r={27} fill="#ff6f8e" />
          <path d="M-27 0 A27 27 0 0 0 27 0 Z" fill="#fff" />
        </g>
        <rect x={14} y={300} width={152} height={8} rx={4} fill="#fff" opacity={0.5} />
        <rect x={14} y={300} width={20 + ((tt * 9) % 130)} height={8} rx={4} fill="#ff4d5e" />
      </svg>
    </g>
  );
};

const Anchor: React.FC = () => (
  <g>
    <g stroke="#aebccb" strokeWidth={16} fill="none">
      {Array.from({ length: 11 }).map((_, i) => (
        <ellipse key={i} cx={0} cy={-305 - i * 62} rx={i % 2 ? 9 : 24} ry={38} />
      ))}
    </g>
    <circle cy={-230} r={36} fill="none" stroke="#dfe7ef" strokeWidth={20} />
    <path d="M0 -196 V120" stroke="#dfe7ef" strokeWidth={42} strokeLinecap="round" />
    <path d="M-96 -130 H96" stroke="#dfe7ef" strokeWidth={28} strokeLinecap="round" />
    <path d="M-176 -20 C -160 110, -70 150, 0 150 C 70 150, 160 110, 176 -20" stroke="#dfe7ef" strokeWidth={40} fill="none" strokeLinecap="round" />
    <path d="M-222 24 L-178 -78 L-118 10 Z M222 24 L178 -78 L118 10 Z" fill="#dfe7ef" />
  </g>
);

const SeaBack: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect width={1080} height={1920} fill="url(#cabyss)" />
    {[0, 1, 2, 3].map((i) => (
      <path key={i} d={`M${140 + i * 260} -40 L${-60 + i * 250 + Math.sin(t * 0.6 + i) * 40} 1200 L${130 + i * 260 + Math.sin(t * 0.6 + i) * 40} 1200 L${230 + i * 260} -40 Z`} fill="#8fe6ff" opacity={0.06} />
    ))}
    {Array.from({ length: 36 }).map((_, i) => (
      <circle key={i} cx={(rnd(i) * 1200 + t * (10 + 20 * rnd(i + 9))) % 1120} cy={(rnd(i + 50) * 1500 + 1500 - t * 12 * rnd(i)) % 1500} r={2 + rnd(i + 70) * 5} fill="#bfeaff" opacity={0.35} />
    ))}
  </g>
);

const SeaFloor: React.FC = () => (
  <g>
    <path d="M-50 1130 C 160 1070, 340 1150, 540 1110 C 760 1070, 900 1150, 1130 1100 V1930 H-50 Z" fill="#1d3a4f" />
    <path d="M-50 1260 C 240 1200, 520 1290, 1130 1220 V1930 H-50 Z" fill="#122a3d" />
    {[60, 960, 830].map((x, i) => (
      <ellipse key={i} cx={x} cy={1180 + i * 26} rx={90 - i * 14} ry={50 - i * 8} fill="#0d2032" />
    ))}
  </g>
);

/** Close-up on the sea bed. u = seconds relative to the snap (frame 0 of the video is -T_SNAP). */
const SeabedShot: React.FC<{ t: number; u: number; flow?: number; drift?: number }> = ({ t, u, flow: ft, drift = 0 }) => {
  const broken = u >= 0;
  const k = broken ? 1 - Math.exp(-u * 7) : 0;
  const ax = interpolate(u, [-T_SNAP, 0, 0.9], [215, 530, 1500], { ...clamp, easing: Easing.in(Easing.quad) });
  const ay = interpolate(u, [-T_SNAP, 0, 0.9], [560, 850, 420], clamp);
  const bow = interpolate(u, [-0.22, 0], [0, 70], clamp);
  const sh = broken && u < 0.45 ? Math.sin(u * 95) * 20 * (1 - u / 0.45) : 0;
  const gap = 150 * k;
  const Y = 985;
  const left: Pt[] = [[-80, Y - 10], [180, Y + 20], [380 - gap * 0.4, Y + 20 + k * 40], [540 + bow * 0.5 - gap, Y + bow * 0.25 + k * 46]];
  const right: Pt[] = [[540 + bow * 0.5 + gap, Y + bow * 0.25 + k * 66], [700 + gap * 0.4, Y - 18 + k * 88], [900, Y + 10], [1160, Y - 10]];
  const cable = (p: Pt[]) => (
    <g fill="none" strokeLinecap="butt">
      <path d={dBez(p)} stroke="#03080f" strokeWidth={112} />
      <path d={dBez(p)} stroke="#c76a17" strokeWidth={98} />
      <path d={dBez(p)} stroke={ORANGE} strokeWidth={74} />
      <path d={dBez(p)} stroke="#ffd09a" strokeWidth={12} transform="translate(0,-24)" />
      <path d={dBez(p)} stroke="#2b1604" strokeWidth={30} />
      <path d={dBez(p)} stroke="#0d6b55" strokeWidth={16} />
    </g>
  );
  const fibres = (p: Pt, dir: number) => (
    <g transform={`translate(${p[0]},${p[1]})`}>
      <ellipse rx={18} ry={49} fill="#2b1604" stroke="#ffd09a" strokeWidth={6} />
      {[-30, -15, 0, 15, 30].map((y, i) => (
        <path key={i} d={`M0 ${y * 0.6} q ${dir * 40} ${y * 0.4} ${dir * (62 + 14 * (i % 2))} ${y * 1.7 + Math.sin(t * 8 + i) * 6}`} stroke={i % 2 ? MINT : "#e8fff8"} strokeWidth={8} fill="none" strokeLinecap="round" />
      ))}
    </g>
  );
  const flow = (p: Pt[], lo: number, hi: number, n: number, alive: boolean) =>
    alive &&
    Array.from({ length: n }).map((_, i) => {
      const s = (i / n + ((ft ?? t) + 10) * 0.55) % 1;
      const q = bez(p, s);
      return s >= lo && s <= hi ? <rect key={i} x={q[0] - 30} y={q[1] - 10} width={60} height={20} rx={10} fill={MINT} /> : null;
    });
  return (
    <g transform={`translate(${sh - 22},${sh * 0.6 - 34}) scale(1.04)`}>
      <SeaBack t={t} />
      <SeaFloor />
      {cable(left)}
      {cable(right)}
      {flow(left, 0, broken ? 0.93 : 1, 5, true)}
      {flow(right, broken ? Math.min(1, u * 1.3) : 0, 1, 5, !broken || u < 0.8)}
      {broken && fibres(left[3], 1)}
      {broken && fibres(right[0], -1)}
      <g transform={`translate(${ax - drift * 60},${ay - drift * 130}) rotate(${interpolate(u, [-T_SNAP, 0, 0.9], [14, -8, -40], clamp)}) scale(1.15)`}>
        <Anchor />
      </g>
      {broken &&
        u < 1.1 &&
        Array.from({ length: 40 }).map((_, i) => {
          const a = rnd(i) * Math.PI * 2;
          const v = 180 + rnd(i + 20) * 620;
          const d = 1 - Math.exp(-u * 3.4);
          return <circle key={i} cx={545 + Math.cos(a) * v * d} cy={1000 + Math.sin(a) * v * d * 0.8 + 130 * u * u} r={5 + rnd(i + 60) * 15} fill={i % 3 === 0 ? ORANGE : i % 3 === 1 ? MINT : "#6b8ba0"} opacity={Math.max(0, 1 - u * 0.95)} />;
        })}
      {broken && u < 0.25 && <circle cx={545} cy={1000} r={120 + u * 1700} fill="#fff" opacity={0.75 * (1 - u / 0.25)} />}
    </g>
  );
};

// ---------- map ----------
const MAIN: Pt[] = [[540, 430], [500, 640], [590, 900], [550, 1120]];
const DET: Pt[] = [[850, 400], [1110, 600], [1060, 980], [820, 1140]];
const WEST: Pt[] = [[220, 400], [-20, 640], [60, 960], [250, 1150]];
const CROSS1: Pt[] = [[220, 400], [420, 560], [700, 600], [850, 400]];
const CROSS2: Pt[] = [[250, 1150], [420, 980], [660, 960], [820, 1140]];

const Server: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x},${y})`}>
    {[0, 1, 2].map((i) => (
      <g key={i}>
        <rect x={-70} y={-92 + i * 48} width={140} height={40} rx={9} fill="#e9eef8" />
        <circle cx={-46} cy={-72 + i * 48} r={7} fill={MINT} />
        <rect x={-24} y={-77 + i * 48} width={76} height={10} rx={5} fill="#8296b4" />
      </g>
    ))}
  </g>
);

const MapBase: React.FC<{ t: number; breaks: { p: Pt[]; u: number; a: number; b: number }[] }> = ({ t, breaks }) => (
  <g>
    <rect x={-600} y={-600} width={2300} height={3200} fill="#0b2c4d" />
    {Array.from({ length: 30 }).map((_, i) => (
      <path key={i} d={`M${rnd(i) * 1150 - 40} ${450 + rnd(i + 30) * 690} q 22 -14 44 0 t 44 0`} stroke="#3f7fb0" strokeWidth={5} fill="none" opacity={0.35 + 0.25 * Math.sin(t * 1.6 + i)} strokeLinecap="round" />
    ))}
    <path d="M-600 -600 H1700 V360 C 1300 420, 1080 330, 940 400 C 800 470, 700 360, 560 420 C 420 470, 340 350, 200 400 C 60 440, -100 350, -600 400 Z" fill="#5a4a8c" stroke="#8d7bc8" strokeWidth={8} />
    <path d="M-600 2600 H1700 V1180 C 1300 1120, 1060 1200, 930 1150 C 800 1100, 680 1190, 540 1130 C 400 1090, 330 1200, 200 1150 C 60 1110, -200 1200, -600 1150 Z" fill="#473a74" stroke="#8d7bc8" strokeWidth={8} />
    {/* land links */}
    <path d="M540 300 V430 M540 330 L850 400 M540 330 L220 400" stroke="#ffcf95" strokeWidth={10} strokeDasharray="4 18" strokeLinecap="round" fill="none" />
    <path d="M550 1120 L560 1250 M820 1140 L560 1250 M250 1150 L560 1250" stroke="#ffcf95" strokeWidth={10} strokeDasharray="4 18" strokeLinecap="round" fill="none" />
    {[MAIN, DET, WEST, CROSS1, CROSS2].map((p, i) => (
      <g key={i} fill="none" strokeLinecap="round">
        <path d={dBez(p)} stroke={INK} strokeWidth={30} opacity={0.6} />
        <path d={dBez(p)} stroke={ORANGE} strokeWidth={18} />
      </g>
    ))}
    {[MAIN[0], MAIN[3], DET[0], DET[3], WEST[0], WEST[3]].map((q, i) => (
      <circle key={i} cx={q[0]} cy={q[1]} r={24} fill="#fff" stroke={ORANGE} strokeWidth={10} />
    ))}
    {breaks.map(({ p, u, a, b }, i) => {
      if (t < a) return null;
      const q = bez(p, u);
      const healed = ramp(t, b, b + 0.25);
      const s = 1 + 0.6 * Math.max(0, 1 - (t - a) * 4);
      return (
        <g key={i} transform={`translate(${q[0]},${q[1]})`}>
          <g opacity={1 - healed}>
            <circle r={44} fill="#0b2c4d" />
            <circle r={46 + (((t - a) * 90) % 70)} fill="none" stroke={RED} strokeWidth={8} opacity={1 - ((((t - a) * 90) % 70) / 70)} />
            <g transform={`scale(${s})`} stroke={RED} strokeWidth={20} strokeLinecap="round">
              <path d="M-27 -27 L27 27 M27 -27 L-27 27" />
            </g>
          </g>
          {healed > 0 && <circle r={30 + healed * 46} fill="none" stroke={MINT} strokeWidth={12} opacity={Math.max(0, 1 - (t - b) * 1.6)} />}
        </g>
      );
    })}
    <Server x={540} y={262} />
  </g>
);

const Packet: React.FC<{ q: Pt; s?: number; o?: number }> = ({ q, s = 1, o = 1 }) => (
  <g transform={`translate(${q[0]},${q[1]}) scale(${s})`} opacity={o}>
    <rect x={-24} y={-24} width={48} height={48} rx={11} fill={MINT} stroke={INK} strokeWidth={6} />
    <path d="M-7 -11 L12 0 L-7 11 Z" fill={INK} />
  </g>
);

const seg = (a: Pt, b: Pt, u: number): Pt => [mix(a[0], b[0], u), mix(a[1], b[1], u)];
/** position along server -> east coast -> detour cable -> phone, s in 0..1 */
const detour = (s: number): Pt => {
  const c = Math.max(0, Math.min(1, s));
  if (c < 0.2) return seg([540, 330], [850, 400], c / 0.2);
  if (c < 0.82) return bez(DET, (c - 0.2) / 0.62);
  return seg([820, 1140], [590, 1235], (c - 0.82) / 0.18);
};

const VideoMap: React.FC<{ t: number }> = ({ t }) => {
  const lead = interpolate(t, [T_SENDS - 1.2, ROUTE.end - 0.05], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const L = detour(lead);
  const z = ramp(t, ROUTE.start - 0.2, ROUTE.start + 0.5) * (1 - ramp(t, ROUTE.end - 0.35, ROUTE.end + 0.1));
  // start tight on the pile-up at the break, then pull out to show the whole ocean
  const near = 1 - ramp(t, WAY.start + 0.35, WAY.end - 0.2);
  const sc = mix(mix(1, 2.3, near), 1.75, z);
  const fx = mix(540, L[0], z);
  const fy = mix(mix(800, 690, near), L[1], z);
  const arrived = ramp(t, ROUTE.end - 0.1, ROUTE.end + 0.1);
  const tag = ramp(t, at("route", "address") - 0.35, at("route", "address") - 0.1) * (1 - ramp(t, ROUTE.end - 0.35, ROUTE.end - 0.1));
  return (
    <g transform={`translate(540,${mix(800, mix(500, 860, lead), z)}) scale(${sc}) translate(${-fx},${-fy})`}>
      <MapBase t={t} breaks={[{ p: MAIN, u: 0.5, a: 0, b: 99 }]} />
      {/* pieces that ran into the break and pile up */}
      {Array.from({ length: 7 }).map((_, i) => {
        const stop = 0.4 - i * 0.055;
        const u = Math.min(stop, (t - toMap) * 0.42 - i * 0.07 + 0.12);
        if (u <= 0) return null;
        const q = bez(MAIN, u);
        const j = u >= stop ? Math.sin(t * 26 + i * 2) * 5 : 0;
        return <Packet key={i} q={[q[0] + j + (i % 2 ? 20 : -20) * Math.min(1, u * 4), q[1]]} o={1 - ramp(t, ROUTE.start + 0.2 + i * 0.05, ROUTE.start + 0.5 + i * 0.05)} />;
      })}
      {t > ROUTE.start &&
        [4, 3, 2, 1, 0].map((i) => {
          const s = lead - i * 0.062;
          return s > 0 && <Packet key={i} q={detour(s)} s={i === 0 ? 1.45 : 1} o={1 - arrived} />;
        })}
      <g transform={`translate(${L[0] - 20},${L[1] - 74})`} opacity={tag}>
        <rect x={-104} y={-38} width={208} height={64} rx={16} fill="#fff" stroke={INK} strokeWidth={6} />
        <text y={10} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={38} fill={INK}>
          TO: YOU
        </text>
      </g>
      <g transform={`translate(560,1275) scale(${1 + 0.18 * Math.sin(Math.PI * arrived)})`}>
        <Phone t={t} w={130} frozen={t > toMap + 1.2 && t < ROUTE.end - 0.05} glow={arrived} />
      </g>
    </g>
  );
};

// ---------- Tonga ----------
const Volcano: React.FC<{ t: number }> = ({ t }) => {
  const e = t - T_VOLC;
  const on = e > 0;
  const SURF = 800;
  const brk = t - T_BROKE;
  const lights = brk < 0.15 || (brk < 0.5 && Math.sin(brk * 60) > 0);
  const sh = on && e < 1.4 ? Math.sin(t * 80) * 14 * (1 - e / 1.4) : 0;
  const week = Math.min(5, Math.max(0, Math.floor(interpolate(t, [T_TOOK - 0.75, T_TOOK + 0.45], [1, 5.99], clamp))));
  const showWeek = ramp(t, T_TOOK - 0.8, T_TOOK - 0.6);
  return (
    <g transform={`translate(${sh},${sh * 0.5})`}>
      <rect x={-40} y={-40} width={1160} height={900} fill="url(#ctonga)" />
      <circle cx={170} cy={330} r={58} fill="#ffe9c9" opacity={0.9} />
      {/* ash plume */}
      {on &&
        Array.from({ length: 46 }).map((_, i) => {
          const born = rnd(i) * 1.3;
          const a = e - born;
          if (a < 0) return null;
          const up = 1 - Math.exp(-a * 1.5);
          const spread = (rnd(i + 20) - 0.5) * (120 + 620 * up * up);
          return <circle key={i} cx={380 + spread} cy={770 - up * (360 + 190 * rnd(i + 40))} r={34 + up * (70 + 50 * rnd(i + 60))} fill={["#4a4258", "#6a5b70", "#8a7482", "#ff8a3c"][i % 7 === 0 && a < 0.8 ? 3 : i % 3]} opacity={0.94} />;
        })}
      {on && e < 0.6 && <circle cx={380} cy={770} r={e * 1500} fill="none" stroke="#fff" strokeWidth={26} opacity={1 - e / 0.6} />}
      {/* sea */}
      <path d={`M-40 ${SURF} ${Array.from({ length: 13 }).map((_, i) => `q 45 ${(i % 2 ? 1 : -1) * (14 + (on ? 30 * Math.exp(-e * 0.6) : 0)) * Math.cos(t * 3)} 90 0`).join(" ")} V1960 H-40 Z`} fill="url(#csea)" opacity={0.93} />
      {/* sea floor and cone */}
      <path d="M-40 1260 L150 1230 C 250 1190, 320 880, 350 815 L410 815 C 440 880, 520 1190, 620 1240 L780 1250 C 820 1100, 850 900, 880 790 L1140 780 V1960 H-40 Z" fill="#2b3350" />
      <path d="M350 815 L410 815 L396 900 L372 1240 L360 1240 L366 900 Z" fill={on ? "#ff7a2c" : "#5a3b3b"} />
      {/* island */}
      <path d="M850 800 C 880 730, 960 700, 1140 705 V830 H850 Z" fill="#3c8a5c" />
      {[0, 1].map((i) => (
        <g key={i} transform={`translate(${925 + i * 100},${722 - i * 10})`}>
          <rect x={-34} y={-56} width={68} height={60} fill="#e8d9c4" />
          <path d="M-46 -54 L0 -96 L46 -54 Z" fill="#b5533c" />
          <rect x={-16} y={-38} width={32} height={30} fill={lights ? "#ffe27a" : "#1c2233"} />
        </g>
      ))}
      <path d="M1058 706 C 1066 620, 1050 560, 1062 520" stroke="#7a5a3c" strokeWidth={14} fill="none" strokeLinecap="round" />
      {[-150, -110, -60, -20, 25].map((a, i) => (
        <path key={i} d="M0 0 q 50 -22 96 18" transform={`translate(1062,520) rotate(${a + Math.sin(t * 2 + i) * 4})`} stroke="#4fbf7a" strokeWidth={16} fill="none" strokeLinecap="round" />
      ))}
      {/* the one cable */}
      <g fill="none" strokeLinecap="round">
        <path d={`M-40 1222 C 60 1225, 120 1220, ${brk > 0 ? 190 : 200} ${brk > 0 ? 1214 + Math.min(1, brk * 5) * 40 : 1205}`} stroke={ORANGE} strokeWidth={24} />
        {brk <= 0 && <path d="M200 1205 C 330 1180, 520 1190, 640 1226" stroke={ORANGE} strokeWidth={24} />}
        <path d={`M${brk > 0 ? 660 : 640} ${brk > 0 ? 1226 + Math.min(1, brk * 5) * 30 : 1226} C 740 1240, 780 1240, 800 1190 C 830 1080, 850 900, 900 722`} stroke={ORANGE} strokeWidth={24} opacity={brk > 0 ? 0.6 : 1} />
      </g>
      {brk < 0 &&
        Array.from({ length: 6 }).map((_, i) => {
          const s = (i / 6 + t * 0.5) % 1;
          const q = s < 0.75 ? bez([[-40, 1222], [200, 1215], [480, 1170], [700, 1236]], s / 0.75) : bez([[700, 1236], [820, 1240], [840, 900], [900, 722]], (s - 0.75) / 0.25);
          return <Packet key={i} q={q} s={0.9} />;
        })}
      {brk > 0 && (
        <g transform="translate(425,1205)" stroke={RED} strokeWidth={30} strokeLinecap="round" opacity={ramp(t, T_BROKE + 0.05, T_BROKE + 0.15)}>
          <path d="M-52 -52 L52 52 M52 -52 L-52 52" />
        </g>
      )}
      {/* rocks sliding down the flank */}
      {on &&
        Array.from({ length: 22 }).map((_, i) => {
          const a = Math.max(0, e - 0.15 - rnd(i) * 0.5);
          const u = Math.min(1, a * 1.9);
          const side = i % 2 ? 1 : -1;
          return a > 0 && <circle key={i} cx={380 + side * (40 + 190 * u * (0.5 + 0.7 * rnd(i + 5)))} cy={830 + 400 * u * u} r={12 + 16 * rnd(i + 8)} fill={i % 4 ? "#59617f" : "#ff7a2c"} />;
        })}
      <Label x={540} y={250} o={ramp(t, toTonga + 0.3, toTonga + 0.5) * (1 - ramp(t, T_VOLC - 0.2, T_VOLC))} size={64}>
        TONGA, 2022
      </Label>
      <g opacity={showWeek}>
        <Label x={540} y={1010} o={1} size={120} color={ORANGE}>
          WEEK {week}
        </Label>
      </g>
    </g>
  );
};

// ---------- repair ship ----------
const ShipShot: React.FC<{ t: number }> = ({ t }) => {
  const SURF = 640 + Math.sin(t * 2) * 6;
  const down = ramp(t, toShip + 0.05, T_HOOK + 0.05);
  const up = ramp(t, T_HAUL - 0.15, T_SPLICE - 0.2);
  const hy = mix(mix(560, 1195, down), 560, up);
  const hx = 470;
  const roll = Math.sin(t * 2.2) * 1.6;
  return (
    <g>
      <rect width={1080} height={760} fill="url(#cdusk)" />
      <circle cx={860} cy={420} r={84} fill="#ffd9a0" />
      <rect y={SURF} width={1080} height={1300} fill="url(#csea)" />
      <path d="M-50 1250 C 260 1210, 620 1290, 1130 1230 V1930 H-50 Z" fill="#1d3a4f" />
      {/* other end */}
      <path d="M780 1238 C 900 1262, 1000 1230, 1130 1240" stroke={ORANGE} strokeWidth={34} fill="none" strokeLinecap="round" />
      {/* hooked end */}
      <path d={`M-40 1235 C ${mix(120, 60, up)} 1250, ${mix(260, 330, up)} ${mix(1250, 1230, up)}, ${mix(440, hx - 6, up)} ${mix(1232, hy + 74, up)}`} stroke={ORANGE} strokeWidth={34} fill="none" strokeLinecap="round" />
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M0 0 q ${26} ${(i - 1) * 14} 44 ${(i - 1) * 24 + Math.sin(t * 9 + i) * 5}`} transform={`translate(${mix(452, hx + 4, up)},${mix(1232, hy + 72, up)})`} stroke={MINT} strokeWidth={8} fill="none" strokeLinecap="round" />
      ))}
      {/* rope and grapnel */}
      <path d={`M${hx} 420 V${hy - 60}`} stroke="#eef3f8" strokeWidth={10} />
      <g transform={`translate(${hx},${hy})`} stroke="#eef3f8" strokeWidth={22} fill="none" strokeLinecap="round">
        <path d="M0 -60 V70" />
        <path d="M0 70 C 10 110, 74 100, 70 40 M0 70 C -10 110, -74 100, -70 40" />
      </g>
      {/* ship */}
      <g transform={`translate(640,${SURF}) rotate(${roll})`}>
        <path d="M-330 -70 H380 L320 70 H-270 Z" fill="#c8402f" />
        <rect x={-330} y={-92} width={716} height={30} fill="#fff" />
        <rect x={100} y={-260} width={190} height={170} rx={10} fill="#f2f5fa" />
        <rect x={120} y={-235} width={150} height={38} rx={6} fill="#25456b" />
        <rect x={160} y={-340} width={60} height={84} fill={ORANGE} />
        <path d="M-60 -90 L-170 -232 M-280 -90 L-170 -232" stroke="#ffcf6b" strokeWidth={26} strokeLinecap="round" />
        <circle cx={-170} cy={-232} r={28} fill="#ffcf6b" stroke={INK} strokeWidth={6} />
        <circle cx={0} cy={-122} r={46} fill={ORANGE} stroke={INK} strokeWidth={10} />
        <circle cx={0} cy={-122} r={18} fill={INK} />
      </g>
      <path d={`M-40 ${SURF + 34} ${Array.from({ length: 13 }).map((_, i) => `q 45 ${(i % 2 ? 1 : -1) * 16 * Math.cos(t * 2.4)} 90 0`).join(" ")} V${SURF + 130} H-40 Z`} fill="#1a6f9c" opacity={0.85} />
    </g>
  );
};

const SpliceShot: React.FC<{ t: number }> = ({ t }) => {
  const join = ramp(t, toSplice + 0.1, T_GLASS - 0.05);
  const gap = mix(330, 0, join);
  const lit = ramp(t, T_GLASS, T_GLASS + 0.35);
  const cols = [MINT, "#e8fff8", "#8fd0ff"];
  return (
    <g>
      <rect width={1080} height={1920} fill="#141026" />
      <rect y={330} width={1080} height={940} fill="#1e1838" />
      {cols.map((c, i) => {
        const y = 560 + i * 240;
        const spark = join > 0.96 && t < T_GLASS + 0.55 + i * 0.05;
        return (
          <g key={i}>
            <rect x={-20} y={y - 62} width={300 - gap * 0.4} height={124} rx={18} fill={ORANGE} />
            <rect x={800 + gap * 0.4} y={y - 62} width={320} height={124} rx={18} fill={ORANGE} />
            <rect x={-20} y={y - 34} width={560 - gap / 2} height={68} rx={10} fill={c} opacity={0.4 + 0.6 * lit} />
            <rect x={540 + gap / 2} y={y - 34} width={560} height={68} rx={10} fill={c} opacity={0.4 + 0.6 * lit} />
            <rect x={-20} y={y - 24} width={560 - gap / 2} height={10} rx={5} fill="#fff" opacity={0.7} />
            <rect x={540 + gap / 2} y={y - 24} width={560} height={10} rx={5} fill="#fff" opacity={0.7} />
            {spark && (
              <g transform={`translate(540,${y})`}>
                <circle r={74 + Math.sin(t * 70 + i) * 16} fill="#fff" opacity={0.95} />
                <circle r={132 + Math.sin(t * 55 + i) * 22} fill="#bfa6ff" opacity={0.35} />
                {Array.from({ length: 8 }).map((_, k) => (
                  <path key={k} d={`M0 0 L${Math.cos(k * 0.785 + t * 5) * 190} ${Math.sin(k * 0.785 + t * 5) * 120}`} stroke="#e6dbff" strokeWidth={6} />
                ))}
              </g>
            )}
            {lit > 0 && <rect x={-200 + lit * 1400} y={y - 20} width={180} height={40} rx={20} fill="#fff" />}
          </g>
        );
      })}
    </g>
  );
};

const WeekMap: React.FC<{ t: number }> = ({ t }) => {
  const b = [
    { p: MAIN, u: 0.45, a: T_THREE - 0.15, b: PAYOFF.start + 1.2 },
    { p: WEST, u: 0.55, a: T_THREE + 0.15, b: PAYOFF.start + 0.9 },
    { p: CROSS2, u: 0.22, a: T_THREE + 0.45, b: PAYOFF.start + 0.6 },
  ];
  // sweep past each break, then pull out
  const k = [T_THREE - 0.2, T_THREE + 0.1, T_THREE + 0.35, T_THREE + 0.7, PAYOFF.start - 0.15, PAYOFF.start + 0.75];
  const cx = interpolate(t, k, [540, 160, 200, 330, 400, 540], { ...clamp, easing: ease });
  const cy = interpolate(t, k, [720, 760, 840, 1010, 950, 800], { ...clamp, easing: ease });
  const cs = interpolate(t, [toWeek, k[0], k[4], k[5]], [2.2, 1.9, 1.7, 1], { ...clamp, easing: ease });
  return (
    <g transform={`translate(540,800) scale(${cs}) translate(${-cx},${-cy})`}>
      <MapBase t={t} breaks={b} />
      {Array.from({ length: 14 }).map((_, i) => {
        const s = (i / 14 + t * 0.34) % 1;
        return <Packet key={i} q={detour(s)} s={1.05} />;
      })}
      <g transform="translate(560,1275)">
        <Phone t={t} w={130} glow={0.6 + 0.4 * Math.sin(t * 5)} />
      </g>
    </g>
  );
};

export const CableSnap: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  // each world enters by a quick zoom-through
  const enter = (a: number) => ({ o: ramp(t, a, a + 0.25), s: mix(1.35, 1, ramp(t, a, a + 0.5, Easing.out(Easing.cubic))) });
  const wrap = (a: number, b: number, node: React.ReactNode) => {
    if (t < a || t > b + 0.27) return null;
    const { o, s } = a <= 0 ? { o: 1, s: 1 } : enter(a);
    return (
      <g opacity={o} transform={`translate(540,850) scale(${s}) translate(-540,-850)`}>
        {node}
      </g>
    );
  };
  const phoneIn = interpolate(t, [T_WATCH - 0.3, T_WATCH + 0.15], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.4)) });

  return (
    <AbsoluteFill style={{ background: INK }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute" }}>
        <defs>
          <linearGradient id="cabyss" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1487a6" />
            <stop offset="0.45" stopColor="#0b4668" />
            <stop offset="1" stopColor="#06182b" />
          </linearGradient>
          <linearGradient id="csea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1f86ad" />
            <stop offset="0.6" stopColor="#0c3a5c" />
            <stop offset="1" stopColor="#06182b" />
          </linearGradient>
          <linearGradient id="ctonga" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3b2a5c" />
            <stop offset="1" stopColor="#e58a72" />
          </linearGradient>
          <linearGradient id="ccap" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={INK} stopOpacity={0} />
            <stop offset="0.3" stopColor={INK} stopOpacity={0.72} />
            <stop offset="0.65" stopColor={INK} stopOpacity={0.72} />
            <stop offset="1" stopColor={INK} stopOpacity={0} />
          </linearGradient>
          <linearGradient id="cdusk" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1b5c7a" />
            <stop offset="1" stopColor="#f3b98c" />
          </linearGradient>
        </defs>
        {wrap(0, toMap, (
          <g>
            <SeabedShot t={t} u={t - T_SNAP} />
            {phoneIn > 0 && (
              <g transform={`translate(540,${mix(1900, 610, phoneIn)}) rotate(${Math.sin(t * 2) * 2})`}>
                <Phone t={t} w={360} glow={0.5} />
              </g>
            )}
          </g>
        ))}
        {wrap(toMap, toTonga, <VideoMap t={t} />)}
        {wrap(toTonga, toShip, <Volcano t={t} />)}
        {wrap(toShip, toSplice, <ShipShot t={t} />)}
        {wrap(toSplice, toWeek, <SpliceShot t={t} />)}
        {wrap(toWeek, toSea, <WeekMap t={t} />)}
        {wrap(toSea, 999, <SeabedShot t={t} u={-T_SNAP} flow={t} drift={Math.max(0, timeline.duration - t)} />)}
        <rect y={1370} width={1080} height={300} fill="url(#ccap)" opacity={ramp(t, toMap, toMap + 0.25)} />
      </svg>
      <SeriesTag name="How It Works" n={30} accent={ORANGE} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={ORANGE} />
      <SeriesOutro name="How It Works" next={31} accent={ORANGE} />
      <Audio src={staticFile("cable-snap/narration.wav")} />
      <Audio src={staticFile("cable-snap/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
