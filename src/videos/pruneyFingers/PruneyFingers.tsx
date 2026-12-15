import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/pruney-fingers/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string, nth = 0) => line(id).words.filter((x) => norm(x.text).startsWith(w))[nth].start;

// palette: bathroom teal-night, bath water blue, skin peach, accent pink, nerve yellow, blood red
const PINK = "#ff7aa8";
const SKIN = "#f2b49a";
const SKIN_D = "#c97a64";
const NERVE = "#ffd84a";
const BLOOD = "#e0405a";
const WATER = "#4aa8d8";
const CREAM = "#fff4ec";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const win = (t: number, a: number, b: number, c: number, d: number) => interpolate(t, [a, b, c, d], [0, 1, 1, 0], clamp);
const rnd = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const HOOK = line("hook");
const METER = line("meter");
const CUT = line("cut");
const MECH = line("mech");
const TWIST = line("twist");
const CLIMAX = line("climax");
const PAYOFF = line("payoff");
const T_ARM = wordStart("hook", "arm");
const T_CLOCK = wordStart("meter", "clock");
const T_ARRIVE = wordStart("meter", "arrive");
const T_DAMAGED = wordStart("cut", "damaged");
const T_SAME = wordStart("cut", "same");
const T_SMOOTH = wordStart("cut", "smooth");
const T_SOAK = wordStart("mech", "soaking");
const T_NERVES = wordStart("mech", "nerves");
const T_SQUEEZE = wordStart("mech", "squeeze");
const T_SHRINKS = wordStart("climax", "shrinks");
const T_SKIN = wordStart("climax", "skin");
const T_FOLD = wordStart("climax", "fold");
const T_WATER = wordStart("payoff", "water");
const T_YOUR = wordStart("payoff", "your");
const END = timeline.duration;

// ---------- world geometry ----------
const WATER_Y = 760;
const FA = { x: 400, w: 230, tip: 1250 }; // finger A
const ARM = { x: 790, w: 330, tip: 1400 }; // forearm
const FB = { x: 1700, w: 230, tip: 1250 }; // finger with damaged nerve

// finger outline; below the water line the edges wobble by `wob` (wrinkling)
const fingerPath = (x: number, w: number, tip: number, wob: number, seed: number) => {
  const r = w / 2;
  const pts: [number, number][] = [];
  const wobble = (y: number, side: number) => (y > WATER_Y + 20 ? wob * 9 * Math.sin(y * 0.085 + seed + side * 1.3) : 0);
  for (let y = -600; y <= tip - r; y += 12) pts.push([x - r + wobble(y, 0), y]);
  for (let k = 0; k <= 24; k++) {
    const a = Math.PI - (k / 24) * Math.PI;
    const rr = r + wob * 7 * Math.sin(k * 1.7 + seed);
    pts.push([x + Math.cos(a) * rr, tip - r + Math.sin(a) * rr]);
  }
  for (let y = tip - r; y >= -600; y -= 12) pts.push([x + r + wobble(y, 1), y]);
  return "M " + pts.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join(" L ") + " Z";
};

const Finger: React.FC<{ x: number; w: number; tip: number; wob: number; seed: number; id: string; nerve?: number; cutMark?: number }> = ({
  x, w, tip, wob, seed, id, nerve = 0, cutMark = 0,
}) => {
  const d = fingerPath(x, w, tip, wob, seed);
  const ridges = [];
  if (wob > 0.02) {
    for (let i = 0; i < 7; i++) {
      const x0 = x - w * 0.36 + (i / 6) * w * 0.72;
      const pts: string[] = [];
      for (let y = tip - 26; y > Math.max(WATER_Y + 30, tip - 330); y -= 8) {
        const xx = x0 + wob * 16 * Math.sin(y / 21 + i * 1.9 + seed) + wob * 6 * Math.sin(y / 9 + i);
        pts.push(`${xx.toFixed(1)} ${y}`);
      }
      ridges.push(<path key={i} d={"M " + pts.join(" L ")} fill="none" stroke={SKIN_D} strokeWidth={3 + 5 * wob} strokeLinecap="round" opacity={0.9 * Math.min(1, wob * 1.5)} />);
    }
  }
  return (
    <g>
      <defs>
        <clipPath id={`clip-${id}`}>
          <path d={d} />
        </clipPath>
        <linearGradient id={`sh-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity="0.25" />
          <stop offset="0.35" stopColor="#000" stopOpacity="0" />
          <stop offset="0.8" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="1" stopColor="#000" stopOpacity="0.2" />
        </linearGradient>
      </defs>
      <path d={d} fill={SKIN} stroke={SKIN_D} strokeWidth={5} />
      <g clipPath={`url(#clip-${id})`}>
        <rect x={x - w} y={-700} width={w * 2} height={tip + 800} fill={`url(#sh-${id})`} />
        {/* knuckle creases above the water */}
        <path d={`M ${x - w * 0.3} 420 q ${w * 0.3} 14 ${w * 0.6} 0`} stroke={SKIN_D} strokeWidth={5} fill="none" opacity={0.6} />
        <path d={`M ${x - w * 0.25} 445 q ${w * 0.25} 10 ${w * 0.5} 0`} stroke={SKIN_D} strokeWidth={4} fill="none" opacity={0.5} />
        {ridges}
        {nerve > 0.01 && (
          <g opacity={nerve}>
            <path d={`M ${x - 20} -600 C ${x - 30} 200 ${x + 10} 500 ${x - 6} 600`} stroke={NERVE} strokeWidth={14} fill="none" strokeLinecap="round" />
            <path d={`M ${x - 4} 650 C ${x - 12} 800 ${x + 30} 950 ${x + 10} ${tip - 40}`} stroke={NERVE} strokeWidth={14} fill="none" strokeLinecap="round" opacity={0.35} strokeDasharray="10 16" />
          </g>
        )}
      </g>
      {cutMark > 0.01 && (
        <g opacity={cutMark} transform={`translate(${x - 4} 625) scale(${0.6 + 0.4 * cutMark})`}>
          <circle r={58} fill="rgba(20,10,20,0.75)" stroke={BLOOD} strokeWidth={6} />
          <path d="M -26 -26 L 26 26 M 26 -26 L -26 26" stroke={BLOOD} strokeWidth={12} strokeLinecap="round" />
        </g>
      )}
    </g>
  );
};

const Label: React.FC<{ x: number; y: number; color: string; opacity: number; size?: number; children: React.ReactNode }> = ({
  x, y, color, opacity, size = 44, children,
}) => (
  <div
    style={{
      position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", fontFamily: FONT, fontWeight: 700, fontSize: size,
      letterSpacing: 3, color, opacity, whiteSpace: "nowrap", padding: "8px 22px", borderRadius: 14,
      background: "rgba(10,22,30,0.82)", border: `2px solid ${color}88`, textShadow: "0 2px 10px rgba(0,0,0,0.9)",
    }}
  >
    {children}
  </div>
);

export const PruneyFingers: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // ---------- camera (world centre x,y and zoom) ----------
  const camT = [0, HOOK.end, METER.start + 0.5, T_ARRIVE + 0.4, CUT.start + 0.2, CUT.start + 1.0, CUT.end, MECH.start + 0.7, PAYOFF.start, PAYOFF.start + 0.9, END];
  const camX = [600, 600, 470, 430, 430, FB.x, FB.x, FA.x, FA.x, 600, 600];
  const camY = [960, 980, 1080, 1120, 1120, 1080, 1080, 1180, 1180, 960, 960];
  const camZ = [1.0, 1.06, 1.3, 1.5, 1.5, 1.35, 1.45, 2.6, 2.6, 1.0, 1.08];
  const cx = interpolate(t, camT, camX, { ...clamp, easing: ease });
  const cy = interpolate(t, camT, camY, { ...clamp, easing: ease });
  const z = interpolate(t, camT, camZ, { ...clamp, easing: ease });
  const cam = `translate(540 960) scale(${z}) translate(${-cx} ${-cy})`;

  // ---------- bath clock (minutes) ----------
  const minA = interpolate(t, [0.3, HOOK.end, T_CLOCK, T_ARRIVE + 0.2], [0, 1.8, 2.2, 5], clamp);
  const minB = interpolate(t, [CUT.start + 0.3, T_SMOOTH], [0, 5], clamp);
  const minutes = t < CUT.start ? minA : t < PAYOFF.start ? minB : 5;
  const clockOn = Math.max(
    interpolate(t, [0, 0.3, MECH.start, MECH.start + 0.4], [0, 1, 1, 0], clamp) * (t < CUT.start - 0.1 || t > CUT.start + 0.2 ? 1 : 0.2),
    interpolate(t, [PAYOFF.start + 0.5, PAYOFF.start + 0.9], [0, 1], clamp),
  );

  // ---------- wrinkling ----------
  const wobA = interpolate(t < PAYOFF.start ? minA : 5, [2.6, 5], [0, 1], { ...clamp, easing: ease });
  const nerveB = interpolate(t, [T_DAMAGED - 0.2, T_DAMAGED + 0.3], [0, 1], clamp);
  const cutB = interpolate(t, [T_DAMAGED + 0.2, T_DAMAGED + 0.6], [0, 1], clamp);

  // dip at the start
  const dip = interpolate(t, [0, 0.55], [-230, 0], { ...clamp, easing: Easing.out(Easing.quad) });
  const splash = interpolate(t, [0.45, 1.6], [0, 1], clamp);

  // ---------- cross-section ----------
  const XS = interpolate(t, [MECH.start + 0.2, MECH.start + 0.9, PAYOFF.start, PAYOFF.start + 0.7], [0, 1, 1, 0], { ...clamp, easing: ease });
  const squeeze = interpolate(t, [T_SQUEEZE - 0.1, T_SQUEEZE + 0.9], [0, 1], { ...clamp, easing: ease });
  const shrink = interpolate(t, [T_SHRINKS - 0.1, T_SKIN + 0.2], [0, 1], { ...clamp, easing: ease });
  const fold = interpolate(t, [T_FOLD - 0.35, T_FOLD + 0.35], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) });
  const flash = interpolate(t, [T_FOLD - 0.05, T_FOLD + 0.1, T_FOLD + 0.5], [0, 0.3, 0], clamp);
  const XC = { x: 540, y: 820 };
  const rp = 300 - 55 * shrink;
  const amp = 4 + 30 * fold;
  const band = 48;
  const ring = (r0: number, a: number) => {
    const pts: string[] = [];
    for (let k = 0; k <= 180; k++) {
      const th = (k / 180) * Math.PI * 2;
      const r = r0 + a * Math.sin(th * 14 + 0.6) + a * 0.3 * Math.sin(th * 31);
      pts.push(`${(XC.x + Math.cos(th) * r).toFixed(1)} ${(XC.y + Math.sin(th) * r).toFixed(1)}`);
    }
    return "M " + pts.join(" L ") + " Z";
  };
  const vessels = new Array(7).fill(0).map((_, i) => {
    const th = (i / 7) * Math.PI * 2 + 0.25;
    const rr = (190 - 25 * shrink);
    return { x: XC.x + Math.cos(th) * rr, y: XC.y + Math.sin(th) * rr, r: (34 - 18 * squeeze) * (1 + 0.06 * Math.sin(t * 8 + i)) };
  });
  const pulseOn = interpolate(t, [T_NERVES - 0.1, T_NERVES + 0.2, TWIST.end, TWIST.end + 0.3], [0, 1, 1, 0], clamp);
  const XS_scale = (0.18 + 0.82 * XS) * interpolate(t, [MECH.start + 0.9, TWIST.end, T_FOLD], [1, 1.14, 1.04], clamp);
  const xsRot = interpolate(t, [MECH.start, CLIMAX.start, PAYOFF.start + 0.7], [0, 28, 40], clamp);
  const soakOn = win(t, T_SOAK - 0.3, T_SOAK, T_NERVES - 0.1, T_NERVES + 0.2);
  const qPulse = win(t, TWIST.start, TWIST.start + 0.2, CLIMAX.start, CLIMAX.start + 0.2) * (0.5 + 0.5 * Math.sin(t * 9));
  // fingertip position on screen to grow the section from
  const tipSX = 540 + (FA.x - cx) * z;
  const tipSY = 960 + (FA.tip - 110 - cy) * z;
  const xsTx = tipSX + (XC.x - tipSX) * XS;
  const xsTy = tipSY + (XC.y - tipSY) * XS;

  // bubbles
  const bubbles = new Array(26).fill(0).map((_, i) => {
    const a = (t * (0.12 + rnd(i) * 0.1) + rnd(i + 5)) % 1;
    return { x: -200 + rnd(i + 9) * 2200, y: 1700 - a * (1700 - WATER_Y), r: 5 + rnd(i + 3) * 10, o: Math.sin(a * Math.PI) * 0.5 };
  });

  const L = (a: number, b: number) => win(t, a, a + 0.18, b - 0.2, b);

  return (
    <AbsoluteFill style={{ background: "#0e2430", overflow: "hidden" }}>
      <Audio src={staticFile("pruney-fingers/narration.wav")} />
      <Audio src={staticFile("pruney-fingers/bed.wav")} volume={0.6} />
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <defs>
          <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#123241" />
            <stop offset="1" stopColor="#1c4a5c" />
          </linearGradient>
          <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={WATER} stopOpacity="0.16" />
            <stop offset="0.45" stopColor="#2a7fb4" stopOpacity="0.5" />
            <stop offset="1" stopColor="#14507a" stopOpacity="0.95" />
          </linearGradient>
          <radialGradient id="pulp">
            <stop offset="0" stopColor="#ffd3c2" />
            <stop offset="1" stopColor="#f0a58c" />
          </radialGradient>
        </defs>
        <g transform={cam}>
          {/* tiled wall */}
          <rect x={-1000} y={-800} width={4000} height={WATER_Y + 800} fill="url(#wall)" />
          {new Array(30).fill(0).map((_, i) => (
            <line key={`v${i}`} x1={-1000 + i * 140} y1={-800} x2={-1000 + i * 140} y2={WATER_Y} stroke="#2a6276" strokeWidth={4} opacity={0.6} />
          ))}
          {new Array(12).fill(0).map((_, i) => (
            <line key={`h${i}`} x1={-1000} y1={-800 + i * 140} x2={3000} y2={-800 + i * 140} stroke="#2a6276" strokeWidth={4} opacity={0.6} />
          ))}
          {/* fingers and arm (dip at start) */}
          <g transform={`translate(0 ${dip})`}>
            <Finger x={ARM.x} w={ARM.w} tip={ARM.tip} wob={0} seed={2} id="arm" />
            <Finger x={FA.x} w={FA.w} tip={FA.tip} wob={wobA} seed={0.4} id="a" />
          </g>
          <Finger x={FB.x} w={FB.w} tip={FB.tip} wob={0} seed={1.1} id="b" nerve={nerveB} cutMark={cutB} />
          {/* water */}
          <rect x={-1000} y={WATER_Y} width={4000} height={1600} fill="url(#water)" />
          <path
            d={`M -1000 ${WATER_Y} ${new Array(80).fill(0).map((_, i) => `L ${-1000 + i * 50} ${WATER_Y + 6 * Math.sin(i * 0.9 + t * 3)}`).join(" ")} L 3000 ${WATER_Y}`}
            stroke="#bfe8ff" strokeWidth={6} fill="none" opacity={0.8}
          />
          {/* splash rings */}
          {[FA.x, ARM.x].map((x, i) =>
            splash > 0 && splash < 1 ? (
              <ellipse key={i} cx={x} cy={WATER_Y} rx={140 + 260 * splash} ry={18 + 34 * splash} fill="none" stroke="#dff4ff" strokeWidth={8} opacity={1 - splash} />
            ) : null,
          )}
          {splash > 0 && splash < 0.6 &&
            new Array(12).fill(0).map((_, i) => {
              const a = splash / 0.6;
              const x0 = (i < 6 ? FA.x : ARM.x) + (rnd(i) - 0.5) * 260;
              return <circle key={i} cx={x0 + (rnd(i + 3) - 0.5) * 160 * a} cy={WATER_Y - 160 * a * (1 - a) * (1 + rnd(i + 8))} r={10} fill="#dff4ff" opacity={1 - a} />;
            })}
          {t > PAYOFF.start + 0.8 &&
            [0, 1].map((k) => {
              const a = ((t - PAYOFF.start - 0.8 + k * 0.7) % 1.4) / 1.4;
              return <ellipse key={`r${k}`} cx={FA.x} cy={WATER_Y} rx={130 + 200 * a} ry={14 + 26 * a} fill="none" stroke="#dff4ff" strokeWidth={6} opacity={0.7 * (1 - a)} />;
            })}
          {bubbles.map((b, i) => (
            <circle key={i} cx={b.x} cy={b.y} r={b.r} fill="none" stroke="#cdeeff" strokeWidth={3} opacity={b.o} />
          ))}
        </g>

        {/* ---------- cross-section of the fingertip ---------- */}
        {XS > 0.01 && (
          <g>
            <rect x={0} y={0} width={1080} height={1920} fill="#08161e" opacity={0.88 * XS} />
            <g opacity={Math.min(1, XS * 1.4)} transform={`translate(${xsTx} ${xsTy}) scale(${XS_scale}) rotate(${xsRot}) translate(${-XC.x} ${-XC.y})`}>
              {soakOn > 0.01 &&
                new Array(10).fill(0).map((_, i) => {
                  const th = (i / 10) * Math.PI * 2;
                  const a = ((t * 1.3 + rnd(i) ) % 1);
                  const d = a < 0.6 ? 560 - (a / 0.6) * (560 - (rp + band + 18)) : (rp + band + 18) + ((a - 0.6) / 0.4) * 140;
                  return <circle key={`w${i}`} cx={XC.x + Math.cos(th) * d} cy={XC.y + Math.sin(th) * d} r={16} fill={WATER} stroke="#dff4ff" strokeWidth={3} opacity={soakOn} />;
                })}
              <circle cx={XC.x} cy={XC.y} r={rp + band + 40 + 30 * qPulse} fill="none" stroke={CREAM} strokeWidth={6} opacity={0.6 * qPulse} />
              {/* original skin outline, for comparison */}
              <circle cx={XC.x} cy={XC.y} r={300 + band} fill="none" stroke={CREAM} strokeWidth={4} strokeDasharray="14 14" opacity={0.5 * shrink} />
              {/* skin band */}
              <path d={ring(rp + band, amp)} fill={SKIN} stroke={SKIN_D} strokeWidth={6} />
              <path d={ring(rp, amp * 0.7)} fill="url(#pulp)" stroke={SKIN_D} strokeWidth={4} />
              {/* bone */}
              <ellipse cx={XC.x} cy={XC.y - 10} rx={92 - 10 * shrink} ry={70 - 8 * shrink} fill="#f3eadb" stroke="#cdbfa8" strokeWidth={5} />
              {/* nerves */}
              {vessels.map((v, i) => (
                <path key={`n${i}`} d={`M ${XC.x} ${XC.y + 60} Q ${(XC.x + v.x) / 2 + 30} ${(XC.y + v.y) / 2 + 40} ${v.x} ${v.y}`} stroke={NERVE} strokeWidth={7} fill="none" opacity={0.55 + 0.45 * pulseOn} />
              ))}
              {vessels.map((v, i) => {
                const a = ((t * 1.4 + i * 0.13) % 1);
                const qx = (XC.x + v.x) / 2 + 30;
                const qy = (XC.y + v.y) / 2 + 40;
                const px = (1 - a) * (1 - a) * XC.x + 2 * (1 - a) * a * qx + a * a * v.x;
                const py = (1 - a) * (1 - a) * (XC.y + 60) + 2 * (1 - a) * a * qy + a * a * v.y;
                return <circle key={`p${i}`} cx={px} cy={py} r={14} fill="#fff6b0" opacity={pulseOn} />;
              })}
              {/* blood vessels */}
              {vessels.map((v, i) => (
                <g key={`v${i}`}>
                  <circle cx={v.x} cy={v.y} r={v.r + 8} fill="#7a1a2a" opacity={0.6} />
                  <circle cx={v.x} cy={v.y} r={v.r} fill={BLOOD} />
                  <circle cx={v.x - v.r * 0.3} cy={v.y - v.r * 0.3} r={v.r * 0.25} fill="#ff9aa8" />
                </g>
              ))}
              {/* squeeze arrows on the pulp */}
              {[0, 1, 2, 3].map((i) => {
                const th = (i / 4) * Math.PI * 2 + Math.PI / 4;
                const o = win(t, T_SHRINKS - 0.1, T_SHRINKS + 0.2, T_FOLD - 0.1, T_FOLD + 0.2);
                const r1 = rp - 10;
                const r2 = rp - 70;
                return (
                  <g key={`a${i}`} opacity={o}>
                    <line x1={XC.x + Math.cos(th) * r1} y1={XC.y + Math.sin(th) * r1} x2={XC.x + Math.cos(th) * r2} y2={XC.y + Math.sin(th) * r2} stroke={PINK} strokeWidth={12} strokeLinecap="round" />
                    <circle cx={XC.x + Math.cos(th) * r2} cy={XC.y + Math.sin(th) * r2} r={14} fill={PINK} />
                  </g>
                );
              })}
            </g>
            <rect x={0} y={0} width={1080} height={1920} fill={CREAM} opacity={flash} />
          </g>
        )}
      </svg>

      {/* bath clock (HUD) */}
      <div style={{ position: "absolute", left: 70, top: 260, width: 200, height: 250, opacity: clockOn }}>
        <svg width={200} height={200}>
          <circle cx={100} cy={100} r={88} fill="#0b1c24" stroke={PINK} strokeWidth={8} />
          {new Array(5).fill(0).map((_, i) => {
            const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
            return <circle key={i} cx={100 + Math.cos(a) * 70} cy={100 + Math.sin(a) * 70} r={7} fill={minutes >= i + 0.999 ? PINK : "#3d5560"} />;
          })}
          <path
            d={`M 100 100 L 100 30 A 70 70 0 ${minutes / 5 > 0.5 ? 1 : 0} 1 ${100 + Math.sin((minutes / 5) * Math.PI * 2 - 0.0001) * 70} ${100 - Math.cos((minutes / 5) * Math.PI * 2 - 0.0001) * 70} Z`}
            fill={PINK}
            opacity={0.35}
          />
          <line x1={100} y1={100} x2={100 + Math.sin((minutes / 5) * Math.PI * 2) * 62} y2={100 - Math.cos((minutes / 5) * Math.PI * 2) * 62} stroke={CREAM} strokeWidth={8} strokeLinecap="round" />
          <circle cx={100} cy={100} r={10} fill={CREAM} />
        </svg>
        <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 40, color: CREAM, textAlign: "center", width: 200, textShadow: "0 2px 8px #000" }}>
          {Math.floor(minutes)}:{String(Math.floor((minutes % 1) * 60)).padStart(2, "0")} MIN
        </div>
      </div>

      {/* ---------- labels (one at a time) ---------- */}
      <Label x={540} y={1290} color={CREAM} size={50} opacity={win(t, -1, -0.5, T_ARM - 0.05, T_ARM + 0.1)}>FINGERS WRINKLE...</Label>
      <Label x={540} y={1290} color={WATER} size={50} opacity={L(T_ARM, METER.start + 0.1)}>...THE ARM DOESN'T</Label>
      <Label x={540} y={1290} color={PINK} opacity={L(T_ARRIVE - 0.2, CUT.start + 0.1)}>RIDGES BY 5 MINUTES</Label>
      <Label x={540} y={1290} color={NERVE} opacity={L(T_DAMAGED, T_SMOOTH - 0.05)}>NERVE DAMAGED</Label>
      <Label x={540} y={1290} color={CREAM} opacity={L(T_SMOOTH, MECH.start + 0.1)}>SAME WATER: STAYS SMOOTH</Label>
      <Label x={540} y={330} color={NERVE} opacity={L(T_NERVES, T_SQUEEZE + 0.2)}>NERVE SIGNAL</Label>
      <Label x={540} y={330} color={BLOOD} opacity={L(T_SQUEEZE + 0.2, TWIST.start)}>VESSELS SQUEEZE</Label>
      <Label x={540} y={330} color={CREAM} size={50} opacity={L(TWIST.start + 0.05, CLIMAX.start)}>WHY WRINKLES?</Label>
      <Label x={540} y={330} color={PINK} opacity={L(T_SHRINKS, T_FOLD - 0.1)}>FINGERTIP SHRINKS</Label>
      <Label x={540} y={330} color={CREAM} size={50} opacity={L(T_FOLD - 0.1, PAYOFF.start + 0.1)}>SKIN HAS TO FOLD</Label>
      <Label x={540} y={1300} color="#9fb8c4" size={34} opacity={0.9 * XS * (t < PAYOFF.start ? 1 : 0)}>SIMPLIFIED MODEL</Label>
      <Label x={540} y={330} color={WATER} size={50} opacity={L(T_WATER - 0.1, T_YOUR - 0.05)}>NOT THE WATER</Label>
      <Label x={540} y={330} color={NERVE} size={54} opacity={L(T_YOUR, END + 1)}>YOUR NERVES</Label>

      <SeriesTag name="Why It Happens" n={23} accent={PINK} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={PINK} />
      <SeriesOutro name="Why It Happens" next={24} accent={PINK} />
    </AbsoluteFill>
  );
};
