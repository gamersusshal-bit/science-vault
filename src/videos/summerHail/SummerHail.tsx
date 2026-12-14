import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/summer-hail/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string, nth = 0) => line(id).words.filter((x) => norm(x.text).startsWith(w))[nth].start;

// palette: summer sky blue, lawn green, storm slate, ice cyan-white, heat orange
const ICE = "#7fe3ff";
const ICE_W = "#eefaff";
const HEAT = "#ff8a3d";
const RAIN = "#5d8fd6";
const LAWN = "#4fae4a";
const CREAM = "#fff6e6";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const easeIn = Easing.in(Easing.quad);
const win = (t: number, a: number, b: number, c: number, d: number) => interpolate(t, [a, b, c, d], [0, 1, 1, 0], clamp);
const rnd = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const HOOK = line("hook");
const METER = line("meter");
const WEAK = line("weak");
const STRONG = line("strong");
const TWIST = line("twist");
const CLIMAX = line("climax");
const PAYOFF = line("payoff");
const T_UPDRAFT = wordStart("meter", "updraft");
const T_HEAVY = wordStart("meter", "heavy");
const T_DROPS = wordStart("weak", "drops");
const T_MELTS = wordStart("weak", "melts");
const T_RAIN = wordStart("weak", "rain");
const T_FREEZING = wordStart("strong", "freezing");
const T_WEIGHT = wordStart("climax", "weight");
const T_FALLS = wordStart("climax", "falls");
const T_MELT = wordStart("climax", "melt");
const T_FROZE = wordStart("payoff", "froze");
const END = timeline.duration;

// ---------- world geometry ----------
const GROUND = 1330;
const FREEZE_Y = 820;
const TOP_Y = 400; // hail growth zone
const SX = 540;
const UP_MAX = 150;

const Label: React.FC<{ x: number; y: number; color: string; opacity: number; size?: number; children: React.ReactNode }> = ({
  x, y, color, opacity, size = 40, children,
}) => (
  <div
    style={{
      position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", fontFamily: FONT, fontWeight: 700, fontSize: size,
      letterSpacing: 3, color, opacity, whiteSpace: "nowrap", padding: "8px 20px", borderRadius: 14,
      background: "rgba(12,20,30,0.8)", border: `2px solid ${color}88`, textShadow: "0 2px 10px rgba(0,0,0,0.9)",
    }}
  >
    {children}
  </div>
);

// hailstone with onion layers
const Stone: React.FC<{ x: number; y: number; r: number; melt: number; layers: number }> = ({ x, y, r, melt, layers }) => {
  const rings = [];
  for (let k = layers; k >= 1; k--) {
    const rr = r * (k / (layers + 1)) + r * 0.08;
    rings.push(<circle key={k} cx={x} cy={y} r={rr} fill="none" stroke={k % 2 ? "#bfe9fa" : "#ffffff"} strokeWidth={Math.max(2, r * 0.07)} opacity={0.75} />);
  }
  const body = melt > 0.5 ? RAIN : ICE_W;
  return (
    <g>
      <circle cx={x} cy={y} r={r * 1.5} fill={ICE} opacity={0.18 * (1 - melt)} />
      {melt > 0.5 ? (
        <path d={`M ${x} ${y - r * 1.7} Q ${x + r} ${y - r * 0.2} ${x + r} ${y + r * 0.3} A ${r} ${r} 0 1 1 ${x - r} ${y + r * 0.3} Q ${x - r} ${y - r * 0.2} ${x} ${y - r * 1.7} Z`} fill={body} />
      ) : (
        <circle cx={x} cy={y} r={r} fill={body} stroke="#9fd8ee" strokeWidth={Math.max(2, r * 0.06)} />
      )}
      {melt <= 0.5 && rings}
      <circle cx={x - r * 0.35} cy={y - r * 0.35} r={r * 0.22} fill="#ffffff" opacity={0.9} />
    </g>
  );
};

export const SummerHail: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // ---------- camera keyframes (world centre x,y and zoom) ----------
  const fallEnd = T_FALLS + 1.25;
  const camT = [0, HOOK.end, METER.start + 0.9, METER.end, T_DROPS, T_MELTS + 0.5, STRONG.start, STRONG.start + 0.7, TWIST.start + 0.3, T_FALLS, fallEnd, CLIMAX.end + 0.2, PAYOFF.start + 0.7, END];
  const camY = [1220, 1180, 720, 600, 560, 1130, 1050, 520, 450, 450, 1080, 1080, 1220, 1220];
  const camZ = [2.0, 1.8, 1.4, 1.6, 1.8, 1.8, 1.6, 1.9, 2.6, 2.4, 1.35, 1.35, 2.0, 2.0];
  let cy = interpolate(t, camT, camY, { ...clamp, easing: ease });
  const z = interpolate(t, camT, camZ, { ...clamp, easing: ease });

  // ---------- updraft strength ----------
  const upS = interpolate(
    t,
    [0, METER.start, METER.start + 0.6, WEAK.start, WEAK.start + 0.6, STRONG.start, STRONG.start + 0.5, T_FALLS + 0.3, PAYOFF.start, END],
    [0, 0, 0.75, 0.75, 0.12, 0.12, 1.0, 1.0, 0.4, 0],
    clamp,
  );
  const weakTint = win(t, WEAK.start, WEAK.start + 0.5, STRONG.start - 0.1, STRONG.start + 0.4);

  // ---------- main hailstone ----------
  let sy = GROUND - 30;
  let sr = 10;
  let melt = 1; // starts as a raindrop
  let show = 0;
  // meter: rise as a raindrop, freeze above the freezing line
  if (t >= METER.start && t < WEAK.start + 0.3) {
    show = interpolate(t, [METER.start, METER.start + 0.3], [0, 1], clamp);
    sy = interpolate(t, [METER.start, METER.end - 0.2], [GROUND - 30, TOP_Y], { ...clamp, easing: ease }) + 10 * Math.sin(t * 5);
    melt = sy > FREEZE_Y ? 1 : 0;
    sr = melt ? 22 : 24;
  }
  // weak: drops early, melts under the freezing line, splashes
  if (t >= WEAK.start + 0.3 && t < STRONG.start) {
    show = interpolate(t, [T_RAIN + 0.3, T_RAIN + 0.6], [1, 0], clamp);
    sy = interpolate(t, [T_DROPS - 0.1, T_MELTS + 0.5], [TOP_Y, GROUND - 20], { ...clamp, easing: easeIn });
    melt = sy > FREEZE_Y ? 1 : 0;
    sr = 24;
  }
  // strong: a fresh stone shoots up, hovers and grows
  const growK = interpolate(t, [STRONG.start + 0.6, T_FALLS], [0, 1], clamp);
  if (t >= STRONG.start && t < T_FALLS) {
    show = interpolate(t, [STRONG.start, STRONG.start + 0.2], [0, 1], clamp);
    const rise = interpolate(t, [STRONG.start, STRONG.start + 0.6], [FREEZE_Y + 120, TOP_Y], { ...clamp, easing: ease });
    sy = rise + 22 * Math.sin(t * 3.1) * growK + 14 * Math.sin(t * 7.3) * growK;
    melt = sy > FREEZE_Y ? 1 : 0;
    sr = 14 + 26 * growK;
  }
  // climax: falls, shrinks a little through the warm air, lands
  if (t >= T_FALLS) {
    show = 1;
    const k = interpolate(t, [T_FALLS, fallEnd], [0, 1], { ...clamp, easing: easeIn });
    sy = TOP_Y + (GROUND - 34 - TOP_Y) * k;
    const bounce = t > fallEnd ? Math.abs(Math.sin((t - fallEnd) * 7)) * 60 * Math.exp(-(t - fallEnd) * 3) : 0;
    sy -= bounce;
    melt = 0;
    sr = 40 - 6 * interpolate(sy, [FREEZE_Y, GROUND], [0, 1], clamp);
  }
  if (t >= T_DROPS && t < STRONG.start) {
    const follow = Math.min(1130, Math.max(560, sy + 120));
    const w = interpolate(t, [T_DROPS, T_DROPS + 0.2, STRONG.start - 0.2, STRONG.start], [0, 1, 1, 0], clamp);
    cy = cy * (1 - w) + follow * w;
  }
  const layers = Math.max(1, Math.floor((sr - 10) / 5));
  const landed = t > fallEnd;

  // weight vs updraft arrows on the stone
  const lu = UP_MAX * upS;
  const lw = 20 + (sr - 12) * 4.8;
  const arrowsOn = interpolate(t, [T_UPDRAFT - 0.2, T_UPDRAFT + 0.2], [0, 1], clamp) * interpolate(t, [fallEnd - 0.3, fallEnd], [1, 0], clamp) * show * (t > T_MELTS && t < STRONG.start ? 0 : 1);

  // ---------- shake ----------
  const hitAmp = t >= fallEnd ? 18 * Math.exp(-(t - fallEnd) * 5) : 0;
  const shx = Math.sin(frame * 2.3) * hitAmp;
  const shy = Math.cos(frame * 1.9) * hitAmp;
  const cam = `translate(${540 + shx} ${960 + shy}) scale(${z}) translate(${-SX} ${-cy})`;

  // ---------- falling/bouncing hail on the lawn ----------
  const barrage = Math.max(
    interpolate(t, [0, 0.1, HOOK.end, HOOK.end + 0.6], [1, 1, 1, 0], clamp),
    interpolate(t, [fallEnd - 0.1, fallEnd + 0.3], [0, 1], clamp),
  );
  const bouncers = new Array(20).fill(0).map((_, i) => {
    const P = 1.1 + rnd(i) * 0.6;
    const ph = rnd(i + 7) * P;
    const a = ((t + ph) % P) / P;
    const x = 290 + rnd(i * 3 + Math.floor((t + ph) / P)) * 520;
    const r = 11 + rnd(i + 30) * (t > fallEnd ? 18 : 12);
    // fall from above (a 0..0.55), then two bounces
    let y;
    if (a < 0.5) y = GROUND - 700 + 700 * (a / 0.5) ** 2;
    else {
      const b = (a - 0.5) / 0.5;
      y = GROUND - Math.abs(Math.sin(b * Math.PI * 2)) * 90 * (1 - b);
    }
    return { x, y: y - r, r, o: barrage * (1 - weakTint) * Math.min(1, (1 - a) * 6) };
  });
  const resting = new Array(22).fill(0).map((_, i) => ({ x: 120 + rnd(i + 50) * 840, y: GROUND + 14 + rnd(i + 80) * 60, r: 7 + rnd(i + 90) * 9 }));

  // ---------- droplets freezing onto the stone ----------
  const dropOn = win(t, T_FREEZING - 0.3, T_FREEZING, T_FALLS - 0.2, T_FALLS + 0.1);
  const droplets = new Array(14).fill(0).map((_, i) => {
    const P = 0.9;
    const a = ((t + rnd(i) * P) % P) / P;
    const ang = rnd(i + Math.floor((t + rnd(i) * P) / P) * 3) * Math.PI * 2;
    const d = (sr + 10) + (1 - a) * 220;
    return { x: SX + Math.cos(ang) * d, y: sy + Math.sin(ang) * d, o: dropOn * Math.min(1, a * 4) };
  });

  // updraft streaks
  const streaks = new Array(26).fill(0).map((_, i) => {
    const P = 1.4 - 0.6 * upS;
    const a = ((t * (0.5 + upS) + rnd(i) * 3) % 1);
    const x = SX - 200 + rnd(i + 11) * 400 + 30 * Math.sin(a * 6 + i);
    const y = GROUND - 40 - a * (GROUND - 260);
    const col = y > FREEZE_Y ? HEAT : ICE;
    return { x, y, len: 40 + 110 * upS, o: (0.25 + 0.6 * upS) * Math.min(1, upS * 5) * Math.sin(a * Math.PI), col, P };
  });

  // heat shimmer from the ground
  const heatOn = 0.4 + 0.6 * win(t, STRONG.start, STRONG.start + 0.4, CLIMAX.start, CLIMAX.start + 0.5) + 0.5 * win(t, T_FROZE + 0.3, T_FROZE + 0.8, END, END + 1);

  // rain (weak)
  const rain = new Array(130).fill(0).map((_, i) => {
    const a = ((t * 1.6 + rnd(i)) % 1);
    return { x: rnd(i + 200) * 1080, y: 300 + a * (GROUND - 260) };
  });
  const rainOn = interpolate(t, [T_DROPS, T_MELTS], [0, 1], clamp) * interpolate(t, [STRONG.start - 0.1, STRONG.start + 0.3], [1, 0], clamp);

  // labels (one at a time)
  const L = (a: number, b: number) => win(t, a - 0.15, a + 0.15, b - 0.1, b + 0.15);

  return (
    <AbsoluteFill style={{ background: "#0e1a26", overflow: "hidden" }}>
      <Audio src={staticFile("summer-hail/narration.wav")} />
      <Audio src={staticFile("summer-hail/bed.wav")} volume={0.6} />
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1d2c44" />
            <stop offset="0.38" stopColor="#3f6fa8" />
            <stop offset="0.7" stopColor="#7fc0ee" />
            <stop offset="1" stopColor="#bfe6ff" />
          </linearGradient>
          <linearGradient id="cloud" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#dfe8f2" />
            <stop offset="0.5" stopColor="#8796ab" />
            <stop offset="1" stopColor="#3d4656" />
          </linearGradient>
          <radialGradient id="sun">
            <stop offset="0" stopColor="#fff7c2" />
            <stop offset="0.5" stopColor="#ffd34d" />
            <stop offset="1" stopColor="#ffb02e" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g transform={cam}>
          {/* sky */}
          <rect x={-1400} y={-600} width={3880} height={GROUND + 600} fill="url(#sky)" />
          <rect x={-1400} y={-600} width={3880} height={GROUND + 600} fill="#3a4454" opacity={0.75 * weakTint} />
          {/* sun */}
          <circle cx={930} cy={980} r={170} fill="url(#sun)" opacity={1 - 0.6 * weakTint} />
          <circle cx={930} cy={980} r={62} fill="#fff1a8" opacity={1 - 0.6 * weakTint} />
          {/* cold zone tint above the freezing line */}
          <rect x={-1400} y={-600} width={3880} height={FREEZE_Y + 600} fill={ICE} opacity={0.08 + 0.1 * arrowsOn} />
          {/* storm cloud */}
          <g>
            <path d={`M -300 ${120} Q 540 ${-20} 1380 120 L 1380 230 Q 540 200 -300 230 Z`} fill="#e8eef6" opacity={0.9} />
            {[
              [540, 520, 380], [300, 600, 250], [780, 600, 250], [160, 700, 190], [920, 700, 190], [540, 330, 300], [380, 420, 230], [700, 420, 230],
            ].map(([x, y, r], i) => (
              <circle key={i} cx={x} cy={y} r={r} fill="url(#cloud)" opacity={0.92} />
            ))}
            <rect x={0} y={640} width={1080} height={140} rx={70} fill="#3d4656" opacity={0.95} />
          </g>
          {/* freezing line */}
          <line x1={-600} y1={FREEZE_Y} x2={1680} y2={FREEZE_Y} stroke={ICE} strokeWidth={5} strokeDasharray="26 18" opacity={0.85 * interpolate(t, [METER.start, METER.start + 0.5], [0.3, 1], clamp)} />
          {/* updraft streaks */}
          {streaks.map((s, i) => (
            <g key={i} opacity={s.o}>
              <line x1={s.x} y1={s.y + s.len} x2={s.x} y2={s.y} stroke={s.col} strokeWidth={8} strokeLinecap="round" />
              <path d={`M ${s.x - 14} ${s.y + 16} L ${s.x} ${s.y - 2} L ${s.x + 14} ${s.y + 16}`} fill="none" stroke={s.col} strokeWidth={7} strokeLinecap="round" />
            </g>
          ))}
          {/* rain */}
          {rain.map((r, i) => (
            <line key={i} x1={r.x} y1={r.y} x2={r.x - 8} y2={r.y + 46} stroke="#3f74c4" strokeWidth={7} opacity={0.9 * rainOn} strokeLinecap="round" />
          ))}
          {/* ground */}
          <rect x={-1400} y={GROUND} width={3880} height={900} fill={LAWN} />
          <rect x={-1400} y={GROUND} width={3880} height={18} fill="#6fd164" />
          {new Array(60).fill(0).map((_, i) => {
            const x = -200 + i * 26;
            return <path key={i} d={`M ${x} ${GROUND + 6} l 6 -24 l 6 24`} fill="#3d9a3b" />;
          })}
          {/* heat shimmer */}
          {new Array(7).fill(0).map((_, i) => {
            const a = ((t * 0.7 + i / 7) % 1);
            const x = 150 + i * 130;
            const y = GROUND - 20 - a * 260;
            return <path key={i} d={`M ${x} ${y} q 16 -24 0 -48 q -16 -24 0 -48`} fill="none" stroke={HEAT} strokeWidth={6} strokeLinecap="round" opacity={heatOn * 0.55 * Math.sin(a * Math.PI)} />;
          })}
          {/* thermometer on a post */}
          <g>
            <rect x={772} y={1180} width={14} height={150} fill="#7a5b3a" />
            <rect x={754} y={1070} width={50} height={140} rx={25} fill="#f4f4f4" stroke="#c9c9c9" strokeWidth={4} />
            <rect x={772} y={1096} width={14} height={90} rx={7} fill="#e14a3a" />
            <circle cx={779} cy={1192} r={16} fill="#e14a3a" />
          </g>
          {/* hail resting on the lawn */}
          {resting.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r} fill={ICE_W} stroke="#b9e3f2" strokeWidth={2} opacity={0.95 * (1 - weakTint)} />
          ))}
          {/* bouncing hail */}
          {bouncers.map((b, i) => (
            <g key={i} opacity={b.o}>
              <circle cx={b.x} cy={b.y} r={b.r} fill={ICE_W} stroke="#9fd8ee" strokeWidth={2} />
              <circle cx={b.x - b.r * 0.3} cy={b.y - b.r * 0.3} r={b.r * 0.25} fill="#fff" />
            </g>
          ))}
          {/* droplets */}
          {droplets.map((d, i) => (
            <circle key={i} cx={d.x} cy={d.y} r={7} fill={ICE} opacity={d.o} />
          ))}
          {/* weight vs updraft arrows */}
          {arrowsOn > 0.01 && (
            <g opacity={arrowsOn}>
              <line x1={SX + sr + 30} y1={sy + 10} x2={SX + sr + 30} y2={sy + 10 - lu} stroke={ICE} strokeWidth={12} strokeLinecap="round" />
              <path d={`M ${SX + sr + 12} ${sy + 22 - lu} L ${SX + sr + 30} ${sy - lu} L ${SX + sr + 48} ${sy + 22 - lu}`} fill={ICE} />
              <line x1={SX - sr - 30} y1={sy - 10} x2={SX - sr - 30} y2={sy - 10 + lw} stroke={HEAT} strokeWidth={12} strokeLinecap="round" />
              <path d={`M ${SX - sr - 48} ${sy - 22 + lw} L ${SX - sr - 30} ${sy + lw} L ${SX - sr - 12} ${sy - 22 + lw}`} fill={HEAT} />
            </g>
          )}
          {/* the hailstone */}
          {show > 0.01 && (
            <g opacity={show}>
              {t >= T_FALLS && !landed && (
                <line x1={SX} y1={sy - sr - 10} x2={SX} y2={sy - sr - 200} stroke={ICE_W} strokeWidth={sr * 1.2} strokeLinecap="round" opacity={0.25} />
              )}
              <Stone x={SX} y={sy} r={sr} melt={melt} layers={t >= STRONG.start ? layers : 1} />
            </g>
          )}
          {/* splash */}
          {(() => {
            const a = interpolate(t, [T_RAIN - 0.2, T_RAIN + 0.5], [0, 1], clamp);
            return a > 0 && a < 1 ? <ellipse cx={SX} cy={GROUND} rx={20 + 90 * a} ry={8 + 20 * a} fill="none" stroke={RAIN} strokeWidth={6} opacity={1 - a} /> : null;
          })()}
          {(() => {
            const a = interpolate(t, [fallEnd, fallEnd + 0.6], [0, 1], clamp);
            return a > 0 && a < 1 ? <ellipse cx={SX} cy={GROUND} rx={40 + 220 * a} ry={14 + 40 * a} fill="none" stroke={ICE_W} strokeWidth={10} opacity={1 - a} /> : null;
          })()}
        </g>
      </svg>

      {/* ---------- labels (screen space) ---------- */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `translate(${shx}px, ${shy}px)` }}>
        <Label x={540} y={1250} color={CREAM} size={52} opacity={win(t, -1, -0.5, HOOK.end, HOOK.end + 0.35)}>WHERE DID IT FREEZE?</Label>
        <Label x={540} y={1250} color={ICE} opacity={L(T_UPDRAFT, T_HEAVY - 0.05)}>UPDRAFT HOLDS IT UP</Label>
        <Label x={540} y={1250} color={HEAT} opacity={L(T_HEAVY, WEAK.start + 0.2)}>FALLS WHEN TOO HEAVY</Label>
        <Label x={540} y={300} color="#c7d3e3" size={44} opacity={L(WEAK.start + 0.1, T_RAIN - 0.05)}>WEAK UPDRAFT</Label>
        <Label x={540} y={300} color={RAIN} size={48} opacity={L(T_RAIN, STRONG.start + 0.1)}>JUST RAIN</Label>
        <Label x={540} y={1250} color={ICE} size={44} opacity={L(STRONG.start + 0.1, T_FREEZING + 0.6)}>STRONG UPDRAFT</Label>
        <Label x={540} y={1250} color={ICE_W} size={44} opacity={L(T_FREEZING + 0.6, TWIST.start)}>LAYER AFTER LAYER</Label>
        <Label x={540} y={1250} color={CREAM} size={48} opacity={L(TWIST.start + 0.1, CLIMAX.start + 0.1)}>WHY DOES IT FALL?</Label>
        <Label x={540} y={1250} color={HEAT} size={44} opacity={L(T_WEIGHT, T_MELT - 0.3)}>WEIGHT BEATS UPDRAFT</Label>
        <Label x={540} y={560} color={ICE_W} size={44} opacity={L(T_MELT - 0.3, PAYOFF.start)}>TOO BIG TO MELT</Label>
        <Label x={540} y={560} color={ICE} size={50} opacity={L(T_FROZE - 0.2, END - 1.85)}>IT FROZE MILES UP</Label>
      </div>

      <SeriesTag name="Why It Happens" n={22} accent={ICE} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={ICE} />
      <SeriesOutro name="Why It Happens" next={23} accent={ICE} />
    </AbsoluteFill>
  );
};
