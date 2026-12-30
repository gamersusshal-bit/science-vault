import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { HookTitle } from "../../primitives/HookTitle";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/fly-swat/timeline.json";

// Flat look (PLAYBOOK 2g test: technology is 3D on even dates, so science is flat today).
// Palette: deep teal kitchen wall, honey wooden table, charcoal fly with red eyes, hot magenta accent.
// Slow motion and a large stylised fly; the "snapshots" panels are a picture of finer time resolution (SIMPLIFIED).
const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

const ACCENT = "#ff4f8b";
const BG = "#0d3432";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e: (x: number) => number = ease) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

const HOOK = line("hook");
const TARGET = line("target");
const EYES = line("eyes");
const STRANGE = line("strange");
const LEGS = line("legs");
const FRONT = line("front");
const PAYOFF = line("payoff");
const END = timeline.duration;
const T_FIFTH = at("target", "fifth");
const T_PICKS = at("strange", "picks");
const T_SHIFTS = at("legs", "shifts");
const T_LEANS = at("legs", "leans");
const T_LAUNCH = at("front", "launches");
const T_AIM = at("payoff", "aim");

const TABLE = 1180;
const HOME = { x: 620, y: TABLE };
const AWAY = { x: 770, y: 860 };
const SLAM1 = 0.3;
const SLAM2 = T_LAUNCH + 0.05;
const JUMP1 = 0.04;
const JUMP2 = T_LAUNCH - 0.22;
const RESET = END - 0.95;

// ---------- swatter: k = 0 raised up-left, 1 flat on the table at the fly's spot ----------
const swatK = (t: number) => {
  if (t < SLAM1) return mix(0.5, 1, ramp(t, 0, SLAM1, Easing.in(Easing.quad)));
  if (t < TARGET.start) return 1 - ramp(t, 1.0, 1.85);
  if (t < FRONT.start) return 0.45 * ramp(t, TARGET.start, TARGET.end + 0.2, Easing.inOut(Easing.sin));
  if (t < SLAM2) return mix(0.45, 1, ramp(t, FRONT.start + 0.1, SLAM2, Easing.in(Easing.cubic)));
  if (t < RESET) return 1 - 0.75 * ramp(t, PAYOFF.start - 0.3, PAYOFF.start + 0.5);
  return mix(0.25, 0.5, ramp(t, RESET, END - 0.15));
};

// ---------- fly ----------
type FlyState = { x: number; y: number; lean: number; mid: number; flying: number; tilt: number };
const jumpPath = (t: number, t0: number, from: { x: number; y: number }, to: { x: number; y: number }) => {
  const k = ramp(t, t0, t0 + 0.6, Easing.out(Easing.cubic));
  return { x: mix(from.x, to.x, k), y: mix(from.y, to.y, k) - Math.sin(k * Math.PI) * 60, k };
};
const flyAt = (t: number): FlyState => {
  const bob = (a: number) => Math.sin(t * 9) * 10 * a;
  // hook: crouched and leaning back at frame 0, jumps backward as the swatter lands
  if (t < 1.75) {
    if (t < JUMP1) return { ...HOME, lean: 1, mid: 1, flying: 0, tilt: 0 };
    const p = jumpPath(t, JUMP1, HOME, AWAY);
    return { x: p.x, y: p.y + bob(p.k), lean: 1 - p.k, mid: 1 - p.k, flying: 1, tilt: -0.35 * (1 - p.k) };
  }
  if (t < TARGET.start + 0.35) {
    const k = ramp(t, 1.75, TARGET.start + 0.35);
    return { x: mix(AWAY.x, HOME.x, k), y: mix(AWAY.y, HOME.y, k) - Math.sin(k * Math.PI) * 80, lean: 0, mid: 0, flying: 1 - ramp(t, TARGET.start + 0.2, TARGET.start + 0.35), tilt: 0.1 * Math.sin(k * Math.PI) };
  }
  if (t < JUMP2) {
    const lean = ramp(t, T_LEANS - 0.1, T_LEANS + 0.6);
    const mid = ramp(t, T_SHIFTS - 0.1, T_SHIFTS + 0.6);
    return { ...HOME, lean, mid, flying: 0, tilt: 0 };
  }
  if (t < RESET) {
    const p = jumpPath(t, JUMP2, HOME, AWAY);
    return { x: p.x, y: p.y + bob(p.k), lean: 1 - p.k, mid: 1 - p.k, flying: 1, tilt: -0.35 * (1 - p.k) };
  }
  const k = ramp(t, RESET, END - 0.2);
  return { x: mix(AWAY.x, HOME.x, k), y: mix(AWAY.y, HOME.y, k) - Math.sin(k * Math.PI) * 60, lean: k, mid: k, flying: 1 - ramp(t, END - 0.35, END - 0.2), tilt: 0 };
};

// the fly, facing left, origin at its feet
const Fly: React.FC<{ s: FlyState; t: number; scale?: number; ghost?: number }> = ({ s, t, scale = 1, ghost = 1 }) => {
  const leanX = 26 * s.lean;
  const bodyRot = -9 * s.lean; // nose up as it leans back
  const flap = s.flying > 0.5 ? Math.sin(t * 95) : 0;
  const lift = s.flying * 30;
  const midX = -40 - 58 * s.mid;
  const legs = (far: boolean) => {
    const o = far ? 14 : 0;
    const fy = -lift;
    return (
      <g stroke={far ? "#3b3f48" : "#16181d"} strokeWidth={far ? 9 : 11} fill="none" strokeLinecap="round" strokeLinejoin="round">
        <polyline points={`${-48 + leanX + o},-96 ${-118 + o},-62 ${-150 + o},${fy}`} />
        <polyline points={`${-6 + leanX + o},-92 ${(midX - 6) / 2 + o + leanX / 2},-52 ${midX + o},${fy}`} />
        <polyline points={`${34 + leanX + o},-96 ${112 + o},-58 ${156 + o},${fy}`} />
      </g>
    );
  };
  return (
    <g transform={`translate(${s.x}, ${s.y}) scale(${scale}) rotate(${s.tilt * 57})`} opacity={ghost}>
      <ellipse cx={0} cy={4 + lift} rx={150} ry={14} fill="#000" opacity={0.25 * (1 - s.flying)} />
      {legs(true)}
      <g transform={`translate(${leanX}, ${-lift}) rotate(${bodyRot}, 0, -120)`}>
        {/* far wing */}
        <g transform={`rotate(${-18 + flap * 34}, 0, -190)`}>
          <ellipse cx={120} cy={-232} rx={140} ry={44} fill="#dff5ff" opacity={0.35} stroke="#bfe6f5" strokeWidth={3} />
        </g>
        {/* abdomen with stripes */}
        <ellipse cx={96} cy={-118} rx={122} ry={74} fill="#4a4d55" />
        {[40, 92, 144].map((x) => (
          <path key={x} d={`M ${x} -186 Q ${x + 18} -118 ${x} -50`} stroke="#2b2d33" strokeWidth={16} fill="none" />
        ))}
        <ellipse cx={70} cy={-152} rx={70} ry={20} fill="#ffffff" opacity={0.12} />
        {/* thorax */}
        <ellipse cx={-22} cy={-134} rx={78} ry={72} fill="#2f3138" />
        {[-50, -22, 6].map((x) => (
          <rect key={x} x={x} y={-196} width={9} height={60} rx={4} fill="#1d1f24" />
        ))}
        {/* head and big compound eye */}
        <circle cx={-110} cy={-138} r={52} fill="#25272d" />
        <ellipse cx={-122} cy={-150} rx={40} ry={46} fill="#b51f2e" />
        {Array.from({ length: 12 }, (_, i) => (
          <circle key={i} cx={-136 + (i % 4) * 10} cy={-176 + Math.floor(i / 4) * 22} r={4} fill="#e2485a" opacity={0.7} />
        ))}
        <ellipse cx={-132} cy={-170} rx={11} ry={8} fill="#ffffff" opacity={0.7} />
        {/* near wing */}
        <g transform={`rotate(${-8 + flap * 40}, 0, -186)`}>
          <ellipse cx={128} cy={-214} rx={150} ry={46} fill="#e8f8ff" opacity={0.5} stroke="#cdeefa" strokeWidth={3} />
          <path d="M 0 -194 Q 120 -226 260 -214 M 30 -200 Q 130 -200 230 -196" stroke="#a9d6e8" strokeWidth={3} fill="none" opacity={0.8} />
        </g>
        {/* motion streaks while flying */}
        {s.flying > 0.5 && [0, 1, 2].map((i) => <line key={i} x1={190} y1={-150 + i * 40} x2={300} y2={-150 + i * 40} stroke="#ffffff" strokeWidth={6} opacity={0.25} strokeLinecap="round" />)}
      </g>
      {legs(false)}
    </g>
  );
};

// ---------- swatter ----------
const Swatter: React.FC<{ k: number; frozen: number; frozenT: number }> = ({ k, frozen, frozenT }) => {
  const cx = mix(120, 600, k);
  const cy = mix(580, TABLE - 34, k);
  const rot = mix(-32, -4, k);
  const sy = mix(1, 0.2, k * k);
  const W = 360;
  return (
    <g>
      {/* shadow on the table: the physical meter, darker and wider as it closes in */}
      <ellipse cx={mix(330, 610, k)} cy={TABLE + 8} rx={mix(110, 250, k)} ry={mix(14, 26, k)} fill="#000" opacity={mix(0.08, 0.5, k)} />
      <g transform={`translate(${cx}, ${cy}) rotate(${rot}) scale(1, ${sy})`}>
        {/* handle running off to the upper left */}
        <rect x={-W / 2 - 780} y={-14} width={790} height={28} rx={14} fill="#f2f2f2" stroke="#1b1b1b" strokeWidth={6} transform="rotate(-24, -180, 0)" />
        <rect x={-W / 2} y={-W / 2} width={W} height={W} rx={40} fill={ACCENT} stroke="#3a0c1f" strokeWidth={10} />
        {Array.from({ length: 7 }, (_, i) => (
          <g key={i} stroke="#a61d55" strokeWidth={6}>
            <line x1={-W / 2 + 20} y1={-W / 2 + 45 * (i + 1)} x2={W / 2 - 20} y2={-W / 2 + 45 * (i + 1)} />
            <line x1={-W / 2 + 45 * (i + 1)} y1={-W / 2 + 20} x2={-W / 2 + 45 * (i + 1)} y2={W / 2 - 20} />
          </g>
        ))}
        {frozen > 0.01 && <rect x={-W / 2 - 14} y={-W / 2 - 14} width={W + 28} height={W + 28} rx={50} fill="none" stroke="#9fd8ff" strokeWidth={8} strokeDasharray="22 16" strokeDashoffset={-frozenT * 60} opacity={frozen} />}
      </g>
    </g>
  );
};

const Burst: React.FC<{ t: number; t0: number; x: number }> = ({ t, t0, x }) => {
  const dt = t - t0;
  if (dt < 0 || dt > 0.9) return null;
  const k = dt / 0.9;
  return (
    <g opacity={1 - k}>
      {Array.from({ length: 10 }, (_, i) => {
        const a = Math.PI + (i / 9) * Math.PI;
        const r0 = 200 + 260 * k;
        return <line key={i} x1={x + Math.cos(a) * r0} y1={TABLE + Math.sin(a) * r0 * 0.6} x2={x + Math.cos(a) * (r0 + 90)} y2={TABLE + Math.sin(a) * (r0 + 90) * 0.6} stroke="#fff3c4" strokeWidth={14} strokeLinecap="round" />;
      })}
      <text x={x - 30} y={TABLE - 270 - 60 * k} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={110} fill="#fff3c4" stroke="#07080f" strokeWidth={10} paintOrder="stroke fill">
        MISS!
      </text>
    </g>
  );
};

// ---------- "snapshots" panels ----------
const MiniSwing: React.FC<{ t: number; smooth: boolean; x0: number }> = ({ t, smooth, x0 }) => {
  const cyc = 1.3;
  const phase = ((t - EYES.start) % cyc) / cyc;
  const steps = 4;
  const pos = (p: number) => ({ x: x0 + 240 - 150 + 150 * p, y: 520 + 470 * Easing.in(Easing.quad)(p) });
  const shown = smooth ? phase : Math.floor(phase * steps) / steps;
  const ghosts = smooth ? [0.03, 0.06, 0.09, 0.12, 0.15, 0.18] : [];
  const pad = (p: number, o: number) => {
    const q = pos(Math.max(0, p));
    return <rect key={o} x={q.x - 80} y={q.y - 80 * mix(1, 0.3, p)} width={160} height={160 * mix(1, 0.3, p)} rx={18} fill={ACCENT} opacity={o} stroke="#3a0c1f" strokeWidth={5} />;
  };
  return (
    <g>
      {ghosts.map((g, i) => (phase - g > 0 ? pad(phase - g, 0.45 - i * 0.07) : null))}
      {pad(shown, 1)}
      {!smooth && <rect x={x0} y={330} width={480} height={880} rx={40} fill="#000" opacity={0.55 * (Math.floor(phase * steps * 2) % 2 === 1 ? 1 : 0)} />}
    </g>
  );
};

const Panels: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  if (k <= 0.01) return null;
  const panel = (x0: number, smooth: boolean) => (
    <g transform={`translate(${(1 - k) * (smooth ? 700 : -700)}, 0)`}>
      <rect x={x0} y={330} width={480} height={880} rx={40} fill="#082423" stroke={smooth ? ACCENT : "#5b8c87"} strokeWidth={8} />
      <clipPath id={`clip${x0}`}>
        <rect x={x0} y={330} width={480} height={880} rx={40} />
      </clipPath>
      <g clipPath={`url(#clip${x0})`}>
        <rect x={x0} y={1060} width={480} height={160} fill="#b77b43" />
        <g transform={`translate(${x0 + 260}, 1060) scale(0.42) translate(${-HOME.x}, ${-HOME.y})`}>
          <Fly s={{ ...HOME, lean: 0, mid: 0, flying: 0, tilt: 0 }} t={t} />
        </g>
        <MiniSwing t={t} smooth={smooth} x0={x0} />
      </g>
      {/* eye icon: human eye on the left, compound eye on the right */}
      <g transform={`translate(${x0 + 240}, 420)`}>
        {smooth ? (
          <g>
            <circle r={58} fill="#b51f2e" stroke="#fff" strokeWidth={6} />
            {Array.from({ length: 19 }, (_, i) => {
              const ring = i === 0 ? 0 : i < 7 ? 1 : 2;
              const n = ring === 0 ? 1 : ring === 1 ? 6 : 12;
              const j = ring === 0 ? 0 : ring === 1 ? i - 1 : i - 7;
              const a = (j / n) * Math.PI * 2;
              return <circle key={i} cx={Math.cos(a) * ring * 19} cy={Math.sin(a) * ring * 19} r={8.5} fill="#e2485a" stroke="#7a0f1b" strokeWidth={2} />;
            })}
          </g>
        ) : (
          <g>
            <path d="M -80 0 Q 0 -60 80 0 Q 0 60 -80 0 Z" fill="#f4f4f4" stroke="#fff" strokeWidth={6} />
            <circle r={28} fill="#3d7bb8" />
            <circle r={13} fill="#0b0b0b" />
          </g>
        )}
      </g>
    </g>
  );
  return (
    <g>
      {panel(40, false)}
      {panel(560, true)}
    </g>
  );
};

// ---------- labels (one at a time) ----------
const Label: React.FC<{ t: number }> = ({ t }) => {
  let text = "";
  let pie = -1;
  if (t >= T_FIFTH - 0.4 && t < EYES.start) {
    text = "ESCAPE TIME: A FIFTH OF A SECOND";
    pie = ramp(t, T_FIFTH - 0.2, EYES.start - 0.2);
  }
  if (t >= EYES.start + 0.9 && t < STRANGE.start) text = "FLY: FINER SLICES OF TIME";
  if (t >= T_PICKS - 0.1 && t < LEGS.start) text = "PLAN: AWAY FROM THE SWATTER";
  if (t >= T_SHIFTS && t < FRONT.start) text = "LEGS STEP, BODY LEANS BACK";
  if (t >= T_LAUNCH && t < PAYOFF.start) text = "SWING FROM THE FRONT = JUMP BACK";
  if (t >= T_AIM + 0.2 && t < END - 1.85) text = "AIM HERE: WHERE IT'S GOING";
  if (!text) return null;
  return (
    <div style={{ position: "absolute", top: 1250, width: "100%", textAlign: "center", zIndex: 45 }}>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 16, fontFamily: FONT, fontWeight: 700, fontSize: 46, letterSpacing: 1.5, color: "#ffffff", background: "rgba(5,24,23,0.88)", padding: "10px 26px", borderRadius: 20, border: `3px solid ${ACCENT}` }}>
        {pie >= 0 && (
          <svg width={50} height={50} viewBox="-25 -25 50 50">
            <circle r={22} fill="none" stroke="#ffffff" strokeWidth={4} opacity={0.5} />
            <path d={`M 0 0 L 0 -20 A 20 20 0 ${pie > 0.5 ? 1 : 0} 1 ${20 * Math.sin(pie * 2 * Math.PI - 1e-4)} ${-20 * Math.cos(pie * 2 * Math.PI - 1e-4)} Z`} fill={ACCENT} />
          </svg>
        )}
        {text}
      </span>
    </div>
  );
};

export const FlySwat: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const fly = flyAt(t);
  const k = swatK(t);
  const frozen = ramp(t, STRANGE.start, STRANGE.start + 0.3) * (1 - ramp(t, FRONT.start, FRONT.start + 0.2));
  const panelsK = ramp(t, EYES.start - 0.15, EYES.start + 0.45) * (1 - ramp(t, STRANGE.start - 0.2, STRANGE.start + 0.3));

  // camera: zoom on the fly while time is frozen
  const zoom = ramp(t, STRANGE.start, STRANGE.start + 0.8) * (1 - ramp(t, FRONT.start - 0.1, FRONT.start + 0.5));
  const s = 1 + (0.3 + 0.22 * ramp(t, STRANGE.start, FRONT.start, (x) => x)) * zoom;
  const fx = mix(540, HOME.x + 70, zoom);
  const fy = mix(960, HOME.y - 150, zoom);
  const shakeAmt = (t >= SLAM1 ? 22 * Math.exp(-(t - SLAM1) * 8) : 0) + (t >= SLAM2 ? 24 * Math.exp(-(t - SLAM2) * 8) : 0);
  const camX = Math.sin(t * 63) * shakeAmt;
  const camY = Math.cos(t * 59) * shakeAmt;

  // planned direction arrow
  const arrow = ramp(t, T_PICKS - 0.1, T_PICKS + 0.5) * (1 - ramp(t, FRONT.start, FRONT.start + 0.3));
  const wrong = ramp(t, STRANGE.start + 0.6, STRANGE.start + 1.1) * (1 - ramp(t, T_PICKS - 0.1, T_PICKS + 0.3));
  // centre of mass dot (legs line)
  const com = ramp(t, T_SHIFTS - 0.2, T_SHIFTS + 0.2) * (1 - ramp(t, FRONT.start, FRONT.start + 0.3));
  // payoff: path + crosshair
  const aim = ramp(t, T_AIM - 0.1, T_AIM + 0.4) * (1 - ramp(t, RESET - 0.2, RESET + 0.2));
  const cross = { x: mix(HOME.x, AWAY.x, 0.45), y: mix(HOME.y, AWAY.y, 0.45) - 70 };

  return (
    <AbsoluteFill style={{ background: BG, overflow: "hidden" }}>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 40%, #1b5b55 0%, #0d3432 60%, #061a19 100%)" }} />
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <g transform={`translate(${540 + camX}, ${960 + camY}) scale(${s}) translate(${-fx}, ${-fy})`}>
          {/* wall tiles */}
          {Array.from({ length: 9 }, (_, i) => (
            <line key={`h${i}`} x1={-400} x2={1480} y1={150 + i * 120} y2={150 + i * 120} stroke="#ffffff" strokeOpacity={0.05} strokeWidth={4} />
          ))}
          {Array.from({ length: 12 }, (_, i) => (
            <line key={`v${i}`} y1={0} y2={TABLE} x1={-200 + i * 140} x2={-200 + i * 140} stroke="#ffffff" strokeOpacity={0.05} strokeWidth={4} />
          ))}
          {/* window light */}
          <rect x={700} y={170} width={300} height={380} rx={20} fill="#bff3e6" opacity={0.08} />
          {/* table */}
          <rect x={-400} y={TABLE} width={1880} height={900} fill="#c4874c" />
          <rect x={-400} y={TABLE} width={1880} height={14} fill="#e3a868" />
          {[1260, 1360, 1500, 1680].map((y, i) => (
            <path key={y} d={`M -400 ${y} Q 540 ${y + (i % 2 ? 16 : -16)} 1480 ${y}`} stroke="#a86f3a" strokeWidth={5} fill="none" opacity={0.6} />
          ))}
          {/* wrong options fade, chosen direction stays */}
          {wrong > 0.01 && (
            <g opacity={wrong * 0.7} stroke="#ffffff" strokeWidth={8} strokeDasharray="18 14" fill="none">
              <path d={`M ${HOME.x - 40} ${HOME.y - 230} L ${HOME.x - 40} ${HOME.y - 470}`} />
              <path d={`M ${HOME.x - 120} ${HOME.y - 200} L ${HOME.x - 330} ${HOME.y - 380}`} />
            </g>
          )}
          {arrow > 0.01 && (
            <g opacity={arrow}>
              <path d={`M ${HOME.x + 120} ${HOME.y - 190} Q ${HOME.x + 260} ${HOME.y - 330} ${HOME.x + 120 + 280 * arrow} ${HOME.y - 190 - 300 * arrow}`} stroke={ACCENT} strokeWidth={14} fill="none" strokeDasharray="26 16" strokeLinecap="round" />
              <circle cx={HOME.x + 120 + 280 * arrow} cy={HOME.y - 190 - 300 * arrow} r={22} fill={ACCENT} />
            </g>
          )}
          {aim > 0.01 && (
            <g opacity={aim}>
              <path d={`M ${HOME.x} ${HOME.y - 120} Q ${(HOME.x + AWAY.x) / 2} ${HOME.y - 420} ${AWAY.x} ${AWAY.y - 100}`} stroke="#ffffff" strokeWidth={8} fill="none" strokeDasharray="16 14" opacity={0.7} />
              <g transform={`translate(${cross.x}, ${cross.y}) scale(${mix(1.6, 1, aim)})`}>
                <circle r={70} fill="none" stroke={ACCENT} strokeWidth={10} />
                <circle r={12} fill={ACCENT} />
                {[0, 90, 180, 270].map((a) => (
                  <line key={a} x1={0} y1={-50} x2={0} y2={-100} stroke={ACCENT} strokeWidth={10} transform={`rotate(${a})`} />
                ))}
              </g>
              <g opacity={0.35}>
                <Fly s={{ ...HOME, lean: 1, mid: 1, flying: 0, tilt: 0 }} t={t} />
              </g>
            </g>
          )}
          <Fly s={fly} t={t} />
          {com > 0.01 && (
            <g opacity={com}>
              <line x1={HOME.x - 98 - 58 * fly.mid} y1={HOME.y + 8} x2={HOME.x - 98 - 58 * fly.mid} y2={HOME.y - 260} stroke="#ffffff" strokeWidth={5} strokeDasharray="10 10" />
              <circle cx={HOME.x + 10 + 30 * fly.lean} cy={HOME.y - 128} r={20} fill={ACCENT} stroke="#fff" strokeWidth={5} />
              <path d={`M ${HOME.x + 40 + 30 * fly.lean} ${HOME.y - 128} l 60 0 m -18 -16 l 18 16 l -18 16`} stroke={ACCENT} strokeWidth={8} fill="none" strokeLinecap="round" opacity={fly.lean} />
            </g>
          )}
          <Swatter k={k} frozen={frozen} frozenT={t} />
          <Burst t={t} t0={SLAM1} x={600} />
          <Burst t={t} t0={SLAM2} x={600} />
        </g>
        <Panels t={t} k={panelsK} />
      </svg>
      {/* frozen-time tint */}
      <AbsoluteFill style={{ background: "#3a7bff", opacity: 0.12 * frozen, mixBlendMode: "screen" }} />
      {t >= HOOK.end + 0.2 && t < EYES.start && (
        <div style={{ position: "absolute", top: 250, left: 56, zIndex: 40, fontFamily: FONT, fontSize: 34, fontWeight: 700, letterSpacing: 2, color: "#d8fff6", background: "rgba(5,24,23,0.75)", padding: "8px 20px", borderRadius: 14 }}>
          SLOW MOTION · SIMPLIFIED
        </div>
      )}
      {frozen > 0.3 && (
        <div style={{ position: "absolute", top: 250, left: 56, zIndex: 40, fontFamily: FONT, fontSize: 34, fontWeight: 700, letterSpacing: 2, color: "#cfe9ff", background: "rgba(5,24,40,0.75)", padding: "8px 20px", borderRadius: 14, opacity: frozen }}>
          ❚❚ TIME PAUSED
        </div>
      )}
      <Label t={t} />
      <HookTitle lines={["WHY CAN'T YOU", "SWAT THIS FLY?"]} until={HOOK.end} accent={ACCENT} top={170} />
      <SeriesTag name="Why It Happens" n={37} accent={ACCENT} from={HOOK.end + 0.2} until={HOOK.end + 2} />
      <Captions lines={timeline.lines} top={1440} accent={ACCENT} from={HOOK.end + 0.2} />
      <SeriesOutro name="Why It Happens" next={38} accent={ACCENT} />
      <Audio src={staticFile("fly-swat/narration.wav")} />
      <Audio src={staticFile("fly-swat/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
