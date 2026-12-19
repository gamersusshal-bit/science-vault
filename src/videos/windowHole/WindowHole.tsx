import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/window-hole/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

// palette: bright daylight sky, cream cabin, sunny yellow accent, coral for danger
const SUN = "#ffd23f";
const CORAL = "#ff5a4d";
const NAVY = "#12294f";
const CREAM = "#f6ead6";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const win = (t: number, a: number, b: number, c: number, d: number) => interpolate(t, [a, b, c, d], [0, 1, 1, 0], clamp);
const rnd = (i: number) => {
  const s = Math.sin(i * 57.1 + 7.7) * 43758.5453;
  return s - Math.floor(s);
};
const frac = (x: number) => x - Math.floor(x);

const HOOK = line("hook");
const PUSH = line("push");
const SEAL = line("seal");
const GAP = line("gap");
const CRACK = line("crack");
const CATCH = line("catch");
const PAYOFF = line("payoff");
const T_HOLE = at("hook", "hole");
const T_SIX = at("push", "six");
const T_OUTER = at("seal", "outer");
const T_SEALED = at("seal", "sealed");
const T_SLIPS = at("gap", "slips");
const T_GAPW = at("gap", "gap");
const T_ONLY = at("gap", "only");
const T_CRACK = at("crack", "crack");
const T_DOZENS = at("catch", "dozens");
const T_SPARE = at("payoff", "spare");
const END = timeline.duration;
const T_BURST = CATCH.start - 0.12;

// ---------- tipped view: panes are horizontal slabs, cabin above, sky below ----------
const XL = 90;
const XR = 990;
const HOLE_X = 730;
const MID_Y = 900;
const MT = 46; // pane thickness
const bow = (x: number, b: number) => b * (1 - ((x - 540) / 450) ** 2);
const slab = (x0: number, x1: number, y: number, th: number, b: number) => {
  const N = 24;
  let a = "";
  let c = "";
  for (let i = 0; i <= N; i++) {
    const x = x0 + ((x1 - x0) * i) / N;
    a += `${i ? "L" : "M"} ${x} ${y + bow(x, b)} `;
    const xr = x1 - ((x1 - x0) * i) / N;
    c += `L ${xr} ${y + th + bow(xr, b)} `;
  }
  return `${a}${c}Z`;
};

const SHIRTS = ["#ff5a4d", "#1f9e8f", "#7a5bd6", "#ff9b2f", "#2f7de0", "#e0559b"];
const SKIN = ["#f1c7a0", "#8a5a3c", "#d99e73", "#5e3b28", "#f4d3b4", "#b87a50"];
/** simple passenger, feet at (0,0), about 300 tall */
const Person: React.FC<{ i: number; air: number; t: number }> = ({ i, air, t }) => {
  const arm = interpolate(air, [0, 1], [0.25, 2.5]);
  const wob = Math.sin(t * 5 + i) * 0.06;
  return (
    <g>
      {[-1, 1].map((s) => <path key={s} d={`M ${s * 15} -118 L ${s * (18 + air * 12)} -8`} stroke={NAVY} strokeWidth={28} strokeLinecap="round" />)}
      {[-1, 1].map((s) => <ellipse key={s} cx={s * (22 + air * 12)} cy={-6} rx={22} ry={10} fill="#fff" />)}
      {[-1, 1].map((s) => (
        <path key={s} d={`M ${s * 34} -212 L ${s * (34 + Math.sin(arm + wob) * 84)} ${-212 + Math.cos(arm + wob) * 84}`} stroke={SKIN[i]} strokeWidth={21} strokeLinecap="round" />
      ))}
      <rect x={-42} y={-232} width={84} height={126} rx={30} fill={SHIRTS[i]} />
      <circle cx={0} cy={-270} r={37} fill={SKIN[i]} />
      <path d={i % 2 ? "M -38 -272 Q -40 -316 0 -314 Q 40 -316 38 -272 Q 20 -296 -38 -272 Z" : "M -40 -250 Q -48 -318 0 -314 Q 48 -318 40 -250 Q 34 -294 0 -296 Q -34 -294 -40 -250 Z"} fill={["#3b2417", "#120c0a", "#5c3a1e", "#0f0b0b", "#b9742a", "#26160f"][i]} />
      <circle cx={-12} cy={-268} r={4.5} fill="#1b1b24" />
      <circle cx={12} cy={-268} r={4.5} fill="#1b1b24" />
      {air > 0.3 ? <circle cx={0} cy={-252} r={6} fill="#1b1b24" /> : <path d="M -9 -254 q 9 8 18 0" stroke="#1b1b24" strokeWidth={4} fill="none" strokeLinecap="round" />}
    </g>
  );
};

const Cloud: React.FC<{ x: number; y: number; s: number; o?: number }> = ({ x, y, s, o = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill="#fff" opacity={o}>
    <ellipse rx={130} ry={40} /><circle cx={-50} cy={-28} r={52} /><circle cx={24} cy={-44} r={66} /><circle cx={84} cy={-16} r={40} />
  </g>
);

const Label: React.FC<{ color: string; opacity: number; children: React.ReactNode }> = ({ color, opacity, children }) =>
  opacity <= 0 ? null : (
    <div
      style={{
        position: "absolute", left: 540, top: 290, transform: "translate(-50%, -50%)", fontFamily: FONT, fontWeight: 700, fontSize: 54,
        letterSpacing: 3, color, opacity, whiteSpace: "nowrap", padding: "8px 28px", borderRadius: 14, background: "rgba(18,41,79,0.94)",
        border: `2px solid ${color}99`,
      }}
    >
      {children}
    </div>
  );

// front view window: 10.5 x 14.4 proportions
const FW = 590;
const FH = 808;
const FX = 540;
const FY = 850;
const F_HOLE_Y = FY + 262;

export const WindowHole: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // tip: 0 = looking at the window, 1 = window laid flat
  const tipA = PUSH.start - 0.1;
  const tipB = PAYOFF.start - 0.25;
  const tip = interpolate(t, [tipA, tipA + 0.7, tipB, tipB + 0.7], [0, 1, 1, 0], { ...clamp, easing: ease });
  const flat = interpolate(tip, [0.72, 0.95], [0, 1], clamp);
  const front = 1 - flat;
  const fsy = interpolate(tip, [0, 0.95], [1, 0.07], clamp);
  const fsx = interpolate(tip, [0, 0.95], [1, 900 / FW], clamp);

  // window blind: half down on frame 0, snaps up, comes back down for the loop
  const blind = interpolate(t, [0, 0.12, 0.55, END - 0.55, END], [0.62, 0.62, 0.04, 0.04, 0.62], { ...clamp, easing: Easing.out(Easing.cubic) });
  const zoomF = interpolate(t, [T_HOLE - 0.35, T_HOLE + 0.25, tipA, tipA + 0.3, tipB + 0.4, T_SPARE + 0.1, END - 0.7, END - 0.1], [0, 1, 1, 0, 0, 0.6, 0.6, 0], { ...clamp, easing: ease });
  const holePulse = 0.5 + 0.5 * Math.sin(t * 9);

  // six people land one by one
  const landAt = (i: number) => T_SIX - 0.85 + i * 0.3;
  const order = [2, 4, 0, 5, 1, 3];
  const leave = SEAL.start - 0.15;
  const back = CATCH.start + 0.3; // they drop again, onto the middle pane
  const leave2 = PAYOFF.start - 0.3;
  const person = (slot: number) => {
    const k = order[slot];
    const l1 = landAt(k);
    const l2 = back + k * 0.11;
    const drop = (l: number) => interpolate(t, [l - 0.42, l], [-1250, 0], { ...clamp, easing: Easing.in(Easing.quad) });
    if (t < leave) return { y: drop(l1), air: t < l1 ? 1 : 0 };
    if (t < leave + 0.6) return { y: -1400 * interpolate(t, [leave + k * 0.02, leave + 0.45 + k * 0.02], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) }), air: 1 };
    if (t < leave2) return { y: drop(l2), air: t < l2 ? 1 : 0 };
    return { y: -1400 * interpolate(t, [leave2, leave2 + 0.45], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) }), air: 1 };
  };
  const landed = [0, 1, 2, 3, 4, 5].filter((i) => t >= landAt(i)).length;
  const bounce = (t0: number, amp: number) => (t > t0 ? amp * Math.exp(-(t - t0) * 7) * Math.cos((t - t0) * 24) : 0);

  // panes
  const split = interpolate(t, [SEAL.start - 0.05, SEAL.start + 0.75], [0, 1], { ...clamp, easing: ease });
  const gapH = 8 + 272 * split;
  const midY = MID_Y - 130 * split;
  const outY = midY + MT + gapH;
  const fill = interpolate(t, [T_SLIPS, T_GAPW + 0.4], [0, 1], clamp);
  const burst = t >= T_BURST;
  const middleLoad1 = interpolate(t, [landAt(0), landAt(5) + 0.1], [0, 1], clamp) * interpolate(t, [leave, leave + 0.3], [1, 0], clamp);
  const middleLoad2 = interpolate(t, [T_BURST, T_BURST + 0.25], [0, 1], clamp);
  const bMid =
    44 * middleLoad1 + [0, 1, 2, 3, 4, 5].reduce((s, i) => s + bounce(landAt(i), 14) + bounce(back + i * 0.11, 10), 0) * (t < SEAL.start || t > back ? 1 : 0) +
    72 * middleLoad2 + bounce(T_BURST, 26);
  const bOut = t < SEAL.start ? bMid : 8 + 80 * interpolate(t, [T_ONLY - 0.2, T_ONLY + 0.6], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) }) + 3 * Math.sin(t * 20) * interpolate(t, [T_CRACK, T_BURST], [0, 1], clamp);
  const crackP = interpolate(t, [T_CRACK, T_BURST], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const shake = (t > T_CRACK ? 6 * crackP * (burst ? 0 : 1) : 0) + (burst ? 24 * Math.exp(-(t - T_BURST) * 5) : 0) + landedShake(t);
  function landedShake(tt: number) {
    let s = 0;
    for (let i = 0; i < 6; i++) if (tt > landAt(i)) s += 6 * Math.exp(-(tt - landAt(i)) * 10);
    return s;
  }
  const camS = interpolate(t, [SEAL.start, SEAL.start + 0.7, T_SEALED, T_SLIPS, T_GAPW, T_ONLY, T_CRACK, T_BURST, T_BURST + 0.5], [1, 1.12, 1.04, 1.35, 1.35, 1.02, 1.12, 1.12, 1], { ...clamp, easing: ease });
  const camX = interpolate(t, [SEAL.start, SEAL.start + 0.7, T_SEALED, T_SLIPS, T_GAPW, T_ONLY], [540, 590, 540, 680, 680, 540], { ...clamp, easing: ease });
  const cam = `translate(${540 + Math.sin(frame * 2.3) * shake} ${900 + Math.cos(frame * 1.9) * shake}) scale(${camS}) translate(${-camX} -900)`;

  // air molecules pressing down on the middle pane
  const dots = new Array(90).fill(0).map((_, i) => {
    const x = XL + 20 + rnd(i) * 860;
    const top = midY - 430;
    const span = 420 + bow(x, bMid) - 14;
    const p = frac(rnd(i + 40) + t * (0.35 + rnd(i + 80) * 0.45));
    const y = top + span * (1 - Math.abs(1 - 2 * p));
    return <circle key={i} cx={x + Math.sin(t * 3 + i) * 12} cy={y} r={10} fill={CORAL} opacity={0.35 + 0.55 * rnd(i + 5)} />;
  });
  const nGap = Math.floor(6 + 50 * fill);
  const gapDots = new Array(nGap).fill(0).map((_, i) => {
    const born = i < 6 ? -10 : T_SLIPS + ((i - 6) / 50) * (T_GAPW + 0.4 - T_SLIPS);
    const age = interpolate(t, [born, born + 0.7], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
    const hx = XL + 30 + rnd(i + 500) * 840;
    const p = frac(rnd(i + 600) + t * (0.5 + rnd(i + 700) * 0.6));
    const hy = midY + MT + 16 + (gapH + bow(hx, bOut) - 32) * Math.abs(1 - 2 * p);
    const x = HOLE_X + (hx - HOLE_X) * age + Math.sin(t * 4 + i) * 10 * age;
    const y = midY + MT + (hy - midY - MT) * age;
    if (burst) {
      const k = t - T_BURST;
      return k < 0.9 ? <circle key={i} cx={x + (rnd(i) - 0.5) * 300 * k} cy={y + k * k * 1800 + k * 500} r={10} fill={CORAL} opacity={1 - k / 0.9} /> : null;
    }
    return <circle key={i} cx={x} cy={y} r={10} fill={CORAL} opacity={0.85} />;
  });
  // stream passing through the hole
  const stream = win(t, T_SLIPS - 0.15, T_SLIPS, T_GAPW + 0.3, T_GAPW + 0.6);
  const leak = burst ? interpolate(t, [T_BURST + 0.1, T_BURST + 0.4], [0, 1], clamp) : 0;

  const skyClouds = (y0: number, n: number, sp: number) =>
    new Array(n).fill(0).map((_, i) => <Cloud key={i} x={1400 - ((i * 520 + t * sp * (1 + rnd(i) * 0.4)) % 1900)} y={y0 + rnd(i + 3) * 420} s={0.7 + rnd(i + 9) * 0.8} o={0.92} />);

  const arrows = (y: (x: number) => number, o: number, n = 6) =>
    new Array(n).fill(0).map((_, i) => {
      const x = 165 + i * 150;
      const p = frac(t * 1.8 + i * 0.17);
      return <path key={i} d={`M ${x} ${y(x) - 130 + p * 34} L ${x} ${y(x) - 34 + p * 22} m -24 -28 l 24 30 l 24 -30`} stroke={CORAL} strokeWidth={17} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={o} />;
    });

  const crackLines = new Array(13).fill(0).map((_, i) => {
    const dir = i % 2 ? 1 : -1;
    let x = 470;
    let d = `M ${x} ${outY + bow(x, bOut) + 4} `;
    const steps = 9;
    for (let j = 1; j <= steps; j++) {
      x += dir * (14 + rnd(i * 13 + j) * 40);
      d += `L ${x} ${outY + bow(x, bOut) + 5 + rnd(i * 7 + j * 3) * (MT - 10)} `;
    }
    return <path key={i} d={d} stroke={i % 3 ? "#fff" : NAVY} strokeWidth={i % 3 ? 5 : 4} fill="none" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - crackP} />;
  });

  return (
    <AbsoluteFill style={{ background: "#3f9fe6", overflow: "hidden" }}>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="whsky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1559b8" />
            <stop offset="0.55" stopColor="#3f9fe6" />
            <stop offset="1" stopColor="#bfe6fb" />
          </linearGradient>
          <linearGradient id="whwall" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fbf3e4" />
            <stop offset="1" stopColor="#e3d2b6" />
          </linearGradient>
          <linearGradient id="whglass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f2fdff" stopOpacity={0.96} />
            <stop offset="1" stopColor="#a9def2" stopOpacity={0.94} />
          </linearGradient>
          <clipPath id="whwin"><rect x={FX - FW / 2} y={FY - FH / 2} width={FW} height={FH} rx={190} /></clipPath>
          <filter id="whglow" x="-80%" y="-80%" width="260%" height="260%">
            <feGaussianBlur stdDeviation="10" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        {/* ================= flat view ================= */}
        {flat > 0 && (
          <g opacity={flat}>
            <rect width={1080} height={1920} fill="url(#whsky)" />
            <g transform={cam}>
              {/* sky under the window */}
              {skyClouds(1330, 5, 620)}
              {new Array(9).fill(0).map((_, i) => <line key={i} x1={1300 - ((t * 2600 + i * 310) % 2000)} x2={1300 - ((t * 2600 + i * 310) % 2000) + 190} y1={1190 + i * 62} y2={1190 + i * 62} stroke="#fff" strokeWidth={6} strokeLinecap="round" opacity={0.55} />)}
              {/* cabin above the window */}
              <rect x={-600} y={-900} width={2300} height={midY + 920} fill="#f1e4cd" />
              <path d={slab(XL + 4, XR - 4, midY - 200, 220, bMid)} fill="#f1e4cd" />
              {[0, 1, 2, 3].map((i) => <rect key={i} x={60 + i * 265} y={330} width={170} height={150} rx={50} fill="#fff" opacity={0.28} />)}
              {/* fuselage frame on both sides */}
              <path d={`M -600 ${midY - 24} H ${XL + 26} V ${outY + MT + 24} H -600 Z`} fill="#8d9bb0" stroke={NAVY} strokeWidth={6} />
              <path d={`M 1700 ${midY - 24} H ${XR - 26} V ${outY + MT + 24} H 1700 Z`} fill="#8d9bb0" stroke={NAVY} strokeWidth={6} />
              {split > 0.02 && <path d={`M ${XL + 10} ${midY + MT - 6} H ${XR - 10} V ${outY + 4} ${slab(XL + 10, XR - 10, outY, 4, bOut).slice(1).split("L").slice(0, 25).reverse().map((q) => `L ${q}`).join(" ")} Z`} fill="#0f3f86" opacity={burst ? 0 : 0.38} />}

              {/* outer pane (solid) */}
              {!burst && <path d={slab(XL, XR, outY, MT, bOut)} fill="url(#whglass)" stroke={NAVY} strokeWidth={6} strokeLinejoin="round" />}
              {!burst && crackP > 0 && crackLines}
              {burst && new Array(26).fill(0).map((_, i) => {
                const k = t - T_BURST;
                const x = XL + 20 + i * 34;
                return k < 1.6 ? (
                  <path key={i} transform={`translate(${x - k * (250 + rnd(i) * 900)} ${outY + bow(x, bOut) + k * (350 + rnd(i + 3) * 500) + k * k * 900}) rotate(${k * (rnd(i + 8) - 0.5) * 900})`}
                    d={`M -26 -20 L ${10 + rnd(i) * 24} -26 L 28 ${rnd(i + 2) * 22} L -8 28 Z`} fill="#e9fbff" stroke={NAVY} strokeWidth={4} />
                ) : null;
              })}

              {/* air */}
              <g opacity={interpolate(t, [SEAL.start + 0.5, SEAL.start + 1.0], [0, 1], clamp)}>{dots}</g>
              {split > 0.6 && gapDots}

              {/* middle pane, two pieces with the hole between them */}
              <path d={slab(XL, HOLE_X - 27 * split - 6, midY, MT, bMid)} fill="url(#whglass)" stroke={NAVY} strokeWidth={6} strokeLinejoin="round" />
              <path d={slab(HOLE_X + 27 * split + 6, XR, midY, MT, bMid)} fill="url(#whglass)" stroke={NAVY} strokeWidth={6} strokeLinejoin="round" />
              {split > 0.3 && (
                <ellipse cx={HOLE_X} cy={midY + MT / 2 + bow(HOLE_X, bMid)} rx={58 + holePulse * 6} ry={52 + holePulse * 6} fill="none" stroke={SUN} strokeWidth={9} opacity={win(t, SEAL.start + 0.4, SEAL.start + 0.7, T_ONLY - 0.2, T_ONLY)} />
              )}
              {stream > 0 && new Array(7).fill(0).map((_, i) => {
                const p = frac(t * 2.2 + i / 7);
                return <circle key={i} cx={HOLE_X + Math.sin(i * 2 + t * 9) * 8} cy={midY - 90 + p * 260} r={11} fill={CORAL} opacity={stream} />;
              })}
              {leak > 0 && new Array(4).fill(0).map((_, i) => {
                const p = frac(t * 2.4 + i / 4);
                return <circle key={i} cx={HOLE_X - p * p * 130} cy={midY + MT + bow(HOLE_X, bMid) + p * 190} r={8} fill={CORAL} opacity={leak * (1 - p)} />;
              })}
              {arrows((x) => outY + bow(x, bOut), win(t, T_ONLY, T_ONLY + 0.3, T_BURST - 0.1, T_BURST))}

              {/* people = the weight of the cabin air */}
              {(t > tipA && t < leave + 0.6) || t > back - 0.5
                ? [0, 1, 2, 3, 4, 5].map((s) => {
                    const p = person(s);
                    const x = 165 + s * 150;
                    if (p.y < -1190) return null;
                    return (
                      <g key={s} transform={`translate(${x} ${midY + bow(x, bMid) + p.y + 2}) scale(1.06)`}>
                        <Person i={s} air={p.air} t={t} />
                      </g>
                    );
                  })
                : null}
              {burst && t < T_BURST + 0.25 && <rect x={-600} y={-900} width={2400} height={3600} fill="#fff" opacity={0.75 * (1 - (t - T_BURST) / 0.25)} />}
            </g>
          </g>
        )}

        {/* ================= front view ================= */}
        {front > 0 && (
          <g opacity={front}>
            <rect width={1080} height={1920} fill="url(#whwall)" />
            <g transform={`translate(${FX} ${FY + 60 * zoomF}) scale(${fsx * (1 + 0.5 * zoomF)} ${fsy * (1 + 0.5 * zoomF)}) translate(${-FX} ${-FY - 190 * zoomF})`}>
              {/* wall seams and sun patch */}
              <path d="M -300 250 H 1400 M -300 1560 H 1400" stroke="#cbb695" strokeWidth={7} />
              <path d="M -40 250 V 1560 M 1120 250 V 1560" stroke="#cbb695" strokeWidth={7} />
              <rect x={FX - FW / 2 - 74} y={FY - FH / 2 - 74} width={FW + 148} height={FH + 148} rx={250} fill="#efe0c6" stroke="#c4ad88" strokeWidth={9} />
              <rect x={FX - FW / 2 - 26} y={FY - FH / 2 - 26} width={FW + 52} height={FH + 52} rx={212} fill="#d9c5a2" />
              <g clipPath="url(#whwin)">
                <rect x={FX - FW / 2} y={FY - FH / 2} width={FW} height={FH} fill="url(#whsky)" />
                <circle cx={690} cy={590} r={58} fill="#fff6c8" />
                {new Array(4).fill(0).map((_, i) => <Cloud key={i} x={1150 - ((i * 330 + t * 190 * (1 + rnd(i) * 0.3)) % 1250)} y={830 + i * 95} s={0.6 + rnd(i) * 0.5} />)}
                {/* wing */}
                <g transform={`translate(0 ${Math.sin(t * 2.4) * 7})`}>
                  <path d="M 200 1010 L 700 900 L 735 850 L 752 852 L 742 915 L 850 1110 L 850 1190 L 200 1190 Z" fill="#dfe8f0" stroke="#8d9bb0" strokeWidth={6} strokeLinejoin="round" />
                  <path d="M 300 1060 L 735 930" stroke="#a9b7c8" strokeWidth={7} />
                </g>
                {/* glass shine */}
                <path d="M 330 450 L 450 450 L 300 1250 L 200 1250 Z" fill="#fff" opacity={0.16} />
                {/* frost growing round the hole */}
                {new Array(16).fill(0).map((_, i) => {
                  const a = (i / 16) * Math.PI * 2;
                  const L = (52 + rnd(i) * 50) * interpolate(t, [0.45, 1.5], [0.1, 1], clamp);
                  return (
                    <g key={i} transform={`translate(${FX} ${F_HOLE_Y}) rotate(${(a * 180) / Math.PI})`} stroke="#fff" strokeWidth={5} strokeLinecap="round" opacity={0.9}>
                      <path d={`M 26 0 H ${26 + L} M ${26 + L * 0.5} 0 l ${L * 0.22} ${L * 0.2} M ${26 + L * 0.5} 0 l ${L * 0.22} ${-L * 0.2}`} fill="none" />
                    </g>
                  );
                })}
                <circle cx={FX} cy={F_HOLE_Y} r={21} fill="#0b1c3a" stroke="#fff" strokeWidth={6} />
                {/* blind */}
                <g transform={`translate(0 ${-FH * (1 - blind)})`}>
                  <rect x={FX - FW / 2} y={FY - FH / 2 - 40} width={FW} height={FH + 40} fill="#fffaf0" />
                  <rect x={FX - FW / 2} y={FY + FH / 2 - 46} width={FW} height={46} fill="#e3d2b6" />
                  <rect x={FX - 70} y={FY + FH / 2 - 34} width={140} height={20} rx={10} fill="#a8926c" />
                </g>
              </g>
              <circle cx={FX} cy={F_HOLE_Y} r={62 + holePulse * 12} fill="none" stroke={SUN} strokeWidth={12} opacity={Math.max(win(t, T_HOLE - 0.1, T_HOLE + 0.1, tipA, tipA + 0.2), win(t, tipB + 0.6, tipB + 0.8, END - 0.7, END - 0.5))} filter="url(#whglow)" />
              {/* cabin air drifting in front of the glass */}
              {new Array(12).fill(0).map((_, i) => {
                const p = frac(t * 0.55 + i / 12);
                const a = (i / 12) * Math.PI * 2 + p * 1.4;
                const q = 300 * (1 - p) + 24;
                const o = win(t, T_HOLE + 0.2, T_HOLE + 0.5, tipA, tipA + 0.2);
                return <circle key={i} cx={FX + Math.cos(a) * q} cy={F_HOLE_Y + Math.sin(a) * q} r={9} fill={CORAL} opacity={o * Math.min(1, p * 4) * (1 - p * 0.3)} />;
              })}
            </g>
          </g>
        )}
        <linearGradient id="whfade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={NAVY} stopOpacity={0} />
          <stop offset="0.35" stopColor={NAVY} stopOpacity={0.6} />
          <stop offset="1" stopColor={NAVY} stopOpacity={0.9} />
        </linearGradient>
        <rect y={1340} width={1080} height={580} fill="url(#whfade)" />
      </svg>

      <Label color={SUN} opacity={win(t, landAt(0), landAt(0) + 0.15, PUSH.end + 0.1, PUSH.end + 0.3)}>{landed} {landed === 1 ? "PERSON" : "PEOPLE"}</Label>
      <Label color={SUN} opacity={win(t, SEAL.start + 0.4, SEAL.start + 0.6, T_OUTER - 0.2, T_OUTER - 0.05)}>MIDDLE PANE: HOLE</Label>
      <Label color={CREAM} opacity={win(t, T_OUTER, T_OUTER + 0.2, SEAL.end + 0.1, SEAL.end + 0.3)}>OUTER PANE: SEALED</Label>
      <Label color={CREAM} opacity={win(t, T_ONLY, T_ONLY + 0.2, GAP.end + 0.1, GAP.end + 0.3)}>OUTER PANE WORKS</Label>
      <Label color={CORAL} opacity={win(t, T_CRACK, T_CRACK + 0.1, T_BURST, T_BURST + 0.1)}>OUTER PANE BREAKS</Label>
      <Label color={SUN} opacity={win(t, back + 0.5, back + 0.7, CATCH.end + 0.05, CATCH.end + 0.2)}>{t < T_DOZENS - 0.1 ? "IT HOLDS" : "IT HELD EVERY TIME"}</Label>
      <div
        style={{
          position: "absolute", left: 30, top: 1640, fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: CREAM,
          padding: "6px 16px", borderRadius: 10, background: "rgba(18,41,79,0.85)",
          opacity: 0.75 * interpolate(t, [PUSH.start, PUSH.start + 0.5, PAYOFF.start, PAYOFF.start + 0.4], [0, 1, 1, 0], clamp),
        }}
      >
        SIMPLIFIED, WINDOW TIPPED FLAT
      </div>

      <SeriesTag name="How It Works" n={29} accent={SUN} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={SUN} />
      <SeriesOutro name="How It Works" next={30} accent={SUN} />
      <Audio src={staticFile("window-hole/narration.wav")} />
      <Audio src={staticFile("window-hole/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
