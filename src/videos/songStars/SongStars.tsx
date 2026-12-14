import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/song-stars/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string, nth = 0) => line(id).words.filter((x) => norm(x.text).startsWith(w))[nth].start;

// palette: espresso café, star gold, fingerprint magenta, match lime, noise grey
const GOLD = "#ffc94a";
const MAG = "#ff4fa3";
const LIME = "#b6ff4a";
const NOISE = "#8d8580";
const CREAM = "#fff3e0";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const win = (t: number, a: number, b: number, c: number, d: number) => interpolate(t, [a, b, c, d], [0, 1, 1, 0], clamp);
const rnd = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const HOOK = line("hook");
const METER = line("meter");
const PEAKS = line("peaks");
const PAIRS = line("pairs");
const TWIST = line("twist");
const CLIMAX = line("climax");
const PAYOFF = line("payoff");
const T_LINE = wordStart("meter", "line");
const T_LOUDEST = wordStart("peaks", "loudest");
const T_STARS = wordStart("peaks", "stars");
const T_PAIRSW = wordStart("pairs", "pairs");
const T_FINGER = wordStart("pairs", "fingerprints");
const T_MILLIONS = wordStart("twist", "millions");
const T_WHICH = wordStart("twist", "which");
const T_RIGHT = wordStart("climax", "right");
const T_SNAP = wordStart("climax", "snap");
const T_STARS2 = wordStart("payoff", "stars");
const END = timeline.duration;

// ---------- spectrogram geometry ----------
const SG = { x: 90, y: 690, w: 900, h: 560 };
const COLS = 24;
const ROWS = 14;
const CW = SG.w / COLS;
const RH = SG.h / ROWS;
const STARS = new Array(13).fill(0).map((_, i) => {
  const col = 1 + Math.floor((i + 0.2 + rnd(i + 5) * 0.6) * (COLS - 2) / 13);
  const row = 1 + Math.floor(rnd(i * 3 + 1) * (ROWS - 2));
  return { col, row, x: SG.x + (col + 0.5) * CW, y: SG.y + (row + 0.5) * RH };
});
const PAIRS_IDX = [0, 2, 4, 6, 8, 10].map((i) => [i, i + 1]);

// ---------- match plot geometry ----------
const MP = { x: 150, y: 250, w: 780, h: 380 };
const N_SONG = 10;
const songDot = (i: number) => ({ x: MP.x + 60 + i * ((MP.w - 120) / (N_SONG - 1)), y: MP.y + MP.h - 50 - i * ((MP.h - 100) / (N_SONG - 1)) });

const Label: React.FC<{ x: number; y: number; color: string; opacity: number; size?: number; children: React.ReactNode }> = ({
  x, y, color, opacity, size = 42, children,
}) => (
  <div
    style={{
      position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", fontFamily: FONT, fontWeight: 700, fontSize: size,
      letterSpacing: 3, color, opacity, whiteSpace: "nowrap", padding: "8px 20px", borderRadius: 14,
      background: "rgba(18,10,8,0.85)", border: `2px solid ${color}88`, textShadow: "0 2px 10px rgba(0,0,0,0.9)",
    }}
  >
    {children}
  </div>
);

const StarShape: React.FC<{ x: number; y: number; r: number; color: string; o: number }> = ({ x, y, r, color, o }) => (
  <g opacity={o}>
    <circle cx={x} cy={y} r={r * 1.6} fill={color} opacity={0.25} />
    <path d={`M ${x} ${y - r} Q ${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y} Q ${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r} Q ${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y} Q ${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r} Z`} fill={color} />
  </g>
);

export const SongStars: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // ---------- café <-> inside-the-phone ----------
  const inK = interpolate(t, [HOOK.end - 0.2, METER.start + 0.5], [0, 1], { ...clamp, easing: ease }) *
    interpolate(t, [PAYOFF.start - 0.2, PAYOFF.start + 0.6], [1, 0], { ...clamp, easing: ease });
  const hookZ = interpolate(t, [0, HOOK.end], [1.35, 1.12], { ...clamp, easing: ease }) * interpolate(t, [PAYOFF.start, END], [1, 1.2], clamp);
  const cafeScale = (1 + 2.4 * inK) * hookZ;
  const cafeO = interpolate(inK, [0.5, 0.85], [1, 0], clamp);
  const inO = interpolate(inK, [0.35, 0.8], [0, 1], clamp);
  const inScale = 0.32 + 0.68 * inK;

  // ---------- phases ----------
  const peaksK = interpolate(t, [T_LOUDEST, T_STARS + 0.2], [0, 1], { ...clamp, easing: ease });
  const staticOn = win(t, PAIRS.start - 0.2, PAIRS.start + 0.2, T_PAIRSW + 0.2, T_PAIRSW + 0.8);
  const pairK = interpolate(t, [T_PAIRSW, T_FINGER + 0.3], [0, 1], clamp);
  const chipK = interpolate(t, [T_FINGER, T_FINGER + 0.4], [0, 1], clamp);
  const flyK = interpolate(t, [TWIST.start - 0.1, T_MILLIONS + 0.6], [0, 1], { ...clamp, easing: ease });
  const crowdK = interpolate(t, [T_MILLIONS, T_WHICH], [0, 1], clamp);
  const snapK = interpolate(t, [T_RIGHT, T_SNAP + 0.15], [0, 1], { ...clamp, easing: ease });
  const flash = t >= T_SNAP ? Math.exp(-(t - T_SNAP) * 3) : 0;
  const matched = t >= T_SNAP;
  const guideOn = interpolate(t, [METER.start + 0.3, METER.start + 0.7], [0, 1], clamp);
  const guidePulse = win(t, T_LINE - 0.1, T_LINE + 0.2, METER.end + 0.2, METER.end + 0.6);
  const sgDim = interpolate(t, [TWIST.start, TWIST.start + 0.6], [1, 0.35], clamp);

  // shake on the snap
  const hitAmp = 14 * flash;
  const shx = Math.sin(frame * 2.3) * hitAmp;
  const shy = Math.cos(frame * 1.9) * hitAmp;

  // ---------- spectrogram cells ----------
  const cells: React.ReactNode[] = [];
  const cellO = (1 - peaksK) * sgDim;
  if (cellO > 0.01) {
    for (let c = 0; c < COLS; c++) {
      for (let r = 0; r < ROWS; r++) {
        const isStar = STARS.some((s) => s.col === c && s.row === r);
        const n = rnd(c * 31 + r * 7 + Math.floor(t * 8) * 101);
        const v = isStar ? 0.85 + 0.15 * n : 0.15 + 0.55 * n * (0.6 + 0.4 * Math.sin(c * 0.5 + r * 0.3 + t * 2));
        const col = v > 0.8 ? GOLD : v > 0.55 ? "#e0703a" : v > 0.35 ? "#8a3456" : "#3a1c33";
        cells.push(<rect key={`${c}-${r}`} x={SG.x + c * CW + 2} y={SG.y + r * RH + 2} width={CW - 4} height={RH - 4} rx={4} fill={col} opacity={cellO} />);
      }
    }
  }

  // ---------- noise static over the stars ----------
  const statics = new Array(140).fill(0).map((_, i) => ({
    x: SG.x + rnd(i + Math.floor(t * 12) * 17) * SG.w,
    y: SG.y + rnd(i * 5 + Math.floor(t * 12) * 13) * SG.h,
    r: 4 + rnd(i + 900) * 7,
  }));

  // ---------- match plot dots ----------
  const churn = Math.floor(t * 6);
  const crowd = new Array(30).fill(0).map((_, i) => ({
    x: MP.x + 30 + rnd(i + 400 + (matched ? 0 : churn * 37)) * (MP.w - 60),
    y: MP.y + 30 + rnd(i + 500 + (matched ? 0 : churn * 41)) * (MP.h - 60),
    o: interpolate(crowdK, [i / 30 * 0.8, i / 30 * 0.8 + 0.2], [0, 1], clamp),
  }));
  const songDots = new Array(N_SONG).fill(0).map((_, i) => {
    const rx = MP.x + 40 + rnd(i + 600) * (MP.w - 80);
    const ry = MP.y + 40 + rnd(i + 700) * (MP.h - 80);
    // start: fly from a fingerprint chip in the spectrogram
    const [a, b] = PAIRS_IDX[i % PAIRS_IDX.length];
    const cx = (STARS[a].x + STARS[b].x) / 2;
    const cy = (STARS[a].y + STARS[b].y) / 2;
    const fx = cx + (rx - cx) * flyK;
    const fy = cy + (ry - cy) * flyK;
    const tgt = songDot(i);
    const wob = (1 - snapK) * flyK * 26;
    return { x: fx + (tgt.x - fx) * snapK + wob * Math.sin(t * 4 + i), y: fy + (tgt.y - fy) * snapK + wob * Math.cos(t * 3.3 + i * 2), o: Math.min(1, flyK * 3) };
  });

  // ---------- café ----------
  const notes = new Array(9).fill(0).map((_, i) => {
    const P = 1.6;
    const a = ((t + rnd(i) * P) % P) / P;
    const sx = 170;
    const sy = 360;
    return { x: sx + (540 - sx) * a + 40 * Math.sin(a * 8 + i), y: sy + (820 - sy) * a + 30 * Math.cos(a * 6 + i), o: Math.sin(a * Math.PI) };
  });
  const chatter = new Array(10).fill(0).map((_, i) => {
    const P = 1.2 + rnd(i) * 0.6;
    const a = ((t + rnd(i + 9) * P) % P) / P;
    const ox = i % 2 ? 120 + rnd(i + 3) * 160 : 800 + rnd(i + 3) * 160;
    const oy = 600 + rnd(i + 4) * 600;
    return { x: ox + (540 - ox) * a * 0.7, y: oy + (860 - oy) * a * 0.7, o: Math.sin(a * Math.PI) * 0.8, s: 0.8 + a * 0.6 };
  });
  const clink = (t0: number) => {
    const a = interpolate(t, [t0, t0 + 0.5], [0, 1], clamp);
    return a > 0 && a < 1 ? a : 0;
  };
  const payoffMatch = t >= PAYOFF.start - 0.3;
  const phoneCam = `translate(${540 + shx} ${860 + shy}) scale(${cafeScale}) translate(-540 -860)`;
  const plotK = interpolate(t, [TWIST.start - 0.2, TWIST.start + 0.6], [0, 1], { ...clamp, easing: ease });
  const pz = (1 + 0.3 * plotK) * interpolate(t, [PEAKS.start, TWIST.start - 0.2], [1, 1.1], clamp) / interpolate(t, [TWIST.start - 0.2, TWIST.start + 0.6], [1, 1.1], clamp) * interpolate(t, [TWIST.start + 0.6, T_SNAP], [1, 1.05], clamp);
  const inCam = `translate(${540 + shx} ${860 + shy + (560 - 860) * plotK}) scale(${inScale * pz}) translate(-540 ${-(860 + (440 - 860) * plotK)})`;

  const L = (a: number, b: number) => win(t, a - 0.15, a + 0.15, b - 0.1, b + 0.15);

  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #2b1a12 0%, #1a100b 55%, #0c0705 100%)", overflow: "hidden" }}>
      <Audio src={staticFile("song-stars/narration.wav")} />
      <Audio src={staticFile("song-stars/bed.wav")} volume={0.6} />
      <AbsoluteFill style={{ background: LIME, opacity: 0.14 * flash }} />

      {/* ================= CAFÉ ================= */}
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: cafeO }}>
        <g transform={phoneCam}>
          {/* warm lamps */}
          {[220, 860].map((x, i) => (
            <g key={i}>
              <line x1={x} y1={-100} x2={x} y2={250} stroke="#5a4334" strokeWidth={6} />
              <path d={`M ${x - 70} 300 L ${x - 40} 250 L ${x + 40} 250 L ${x + 70} 300 Z`} fill="#c9873d" />
              <circle cx={x} cy={330} r={120} fill={GOLD} opacity={0.12} />
            </g>
          ))}
          {/* speaker */}
          <rect x={110} y={320} width={120} height={170} rx={18} fill="#3a2a22" stroke="#6b5243" strokeWidth={4} />
          <circle cx={170} cy={370} r={22} fill="#1d1410" />
          <circle cx={170} cy={440} r={34} fill="#1d1410" />
          {/* notes */}
          {notes.map((n, i) => (
            <g key={i} opacity={n.o}>
              <circle cx={n.x} cy={n.y} r={14} fill={GOLD} />
              <line x1={n.x + 13} y1={n.y} x2={n.x + 13} y2={n.y - 44} stroke={GOLD} strokeWidth={6} />
              <path d={`M ${n.x + 13} ${n.y - 44} q 18 8 16 26`} fill="none" stroke={GOLD} strokeWidth={6} />
            </g>
          ))}
          {/* chatter squiggles */}
          {chatter.map((c, i) => (
            <path key={i} transform={`translate(${c.x} ${c.y}) scale(${c.s})`} d="M -40 0 q 10 -22 20 0 q 10 22 20 0 q 10 -22 20 0 q 10 22 20 0" fill="none" stroke={NOISE} strokeWidth={7} strokeLinecap="round" opacity={c.o} />
          ))}
          {/* counter + cups */}
          <rect x={-300} y={1230} width={1680} height={60} fill="#6b4a33" />
          <rect x={-300} y={1290} width={1680} height={700} fill="#3d2a1d" />
          {[[170, 1170], [880, 1170], [300, 1185]].map(([x, y], i) => (
            <g key={i}>
              <path d={`M ${x - 45} ${y - 50} L ${x + 45} ${y - 50} L ${x + 35} ${y + 55} L ${x - 35} ${y + 55} Z`} fill={CREAM} />
              <path d={`M ${x + 42} ${y - 30} q 34 8 0 44`} fill="none" stroke={CREAM} strokeWidth={9} />
            </g>
          ))}
          {[0.15, 1.2].map((t0, i) => {
            const a = clink(t0);
            return a ? <circle key={i} cx={i ? 880 : 170} cy={1110} r={30 + 260 * a} fill="none" stroke={NOISE} strokeWidth={10} opacity={1 - a} /> : null;
          })}
          {/* the song buried in noise */}
          {(() => {
            const k = Math.floor(t * 15);
            const pts = new Array(46).fill(0).map((_, i) => {
              const x = -120 + i * 29;
              const y = 860 + (rnd(i * 13 + k * 7) - 0.5) * 2 * (80 + 70 * rnd(i + k)) * (0.6 + 0.4 * Math.sin(t * 9 + i));
              return `${x},${y}`;
            }).join(" ");
            const song = new Array(60).fill(0).map((_, i) => {
              const x = -120 + i * 22;
              return `${x},${860 + 46 * Math.sin(i * 0.55 - t * 6)}`;
            }).join(" ");
            return (
              <g>
                <polyline points={song} fill="none" stroke={GOLD} strokeWidth={6} opacity={0.75} />
                <polyline points={pts} fill="none" stroke={NOISE} strokeWidth={7} strokeLinejoin="round" opacity={0.7} />
              </g>
            );
          })()}
          {/* phone */}
          <rect x={385} y={560} width={310} height={600} rx={48} fill="#141414" stroke="#3b3b3b" strokeWidth={8} />
          <rect x={405} y={600} width={270} height={520} rx={30} fill="#1c120f" />
          {/* phone screen: listening rings or the match */}
          {!payoffMatch && [0, 1, 2].map((i) => {
            const a = ((t * 1.2 + i / 3) % 1);
            return <circle key={i} cx={540} cy={860} r={40 + a * 100} fill="none" stroke={GOLD} strokeWidth={6} opacity={1 - a} />;
          })}
          {!payoffMatch && <text x={540} y={882} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={70} fill={CREAM}>?</text>}
          {payoffMatch && (
            <g>
              <line x1={440} y1={1000} x2={640} y2={720} stroke={LIME} strokeWidth={8} opacity={0.6} />
              {new Array(6).fill(0).map((_, i) => (
                <StarShape key={i} x={440 + i * 40} y={1000 - i * 56} r={18} color={GOLD} o={1} />
              ))}
            </g>
          )}
        </g>
      </svg>

      {/* ================= INSIDE THE PHONE ================= */}
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, opacity: inO }}>
        <g transform={inCam}>
          {/* match plot panel */}
          <rect x={MP.x} y={MP.y} width={MP.w} height={MP.h} rx={26} fill="#1a110d" stroke={matched ? LIME : "#5b4436"} strokeWidth={matched ? 8 : 4} />
          <line x1={songDot(0).x - 40} y1={songDot(0).y + 18} x2={songDot(N_SONG - 1).x + 40} y2={songDot(N_SONG - 1).y - 18}
            stroke={matched ? LIME : CREAM} strokeWidth={matched ? 12 : 5 + 5 * guidePulse} strokeDasharray={matched ? "0" : "22 16"} opacity={guideOn * (matched ? 0.9 : 0.35 + 0.5 * guidePulse)} />
          {/* wandering demo dots during the meter line */}
          {new Array(6).fill(0).map((_, i) => {
            const o = win(t, METER.start + 0.4, METER.start + 0.8, PEAKS.start, PEAKS.start + 0.4);
            const x = MP.x + 80 + rnd(i + 70) * (MP.w - 160) + 40 * Math.sin(t * 1.3 + i);
            const y = MP.y + 60 + rnd(i + 80) * (MP.h - 120) + 30 * Math.cos(t * 1.1 + i);
            return <circle key={i} cx={x} cy={y} r={12} fill={GOLD} opacity={o * 0.8} />;
          })}
          {/* search sweep */}
          {(() => {
            const o = win(t, TWIST.start + 0.4, TWIST.start + 0.8, T_SNAP - 0.1, T_SNAP + 0.2);
            const x = MP.x + 20 + ((t * 0.9) % 1) * (MP.w - 40);
            return o > 0 ? <rect x={x - 6} y={MP.y + 8} width={12} height={MP.h - 16} rx={6} fill={MAG} opacity={0.55 * o} /> : null;
          })()}
          {crowd.map((c, i) => (
            <circle key={i} cx={c.x} cy={c.y} r={11} fill={NOISE} opacity={c.o * (matched ? 0.35 : 0.85)} />
          ))}
          {songDots.map((d, i) => (
            <StarShape key={i} x={d.x} y={d.y} r={matched ? 22 : 16} color={matched ? LIME : MAG} o={d.o} />
          ))}

          {/* spectrogram panel */}
          <rect x={SG.x - 10} y={SG.y - 10} width={SG.w + 20} height={SG.h + 20} rx={22} fill="#120b08" stroke="#5b4436" strokeWidth={4} />
          {cells}
          <text x={SG.x + 10} y={SG.y + SG.h + 56} fontFamily={FONT} fontWeight={700} fontSize={34} fill="#a88d78" opacity={sgDim}>TIME →</text>
          <text transform={`translate(${SG.x - 26} ${SG.y + SG.h - 10}) rotate(-90)`} fontFamily={FONT} fontWeight={700} fontSize={30} fill="#a88d78" opacity={sgDim}>PITCH →</text>
          {/* static noise */}
          {statics.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r} fill={NOISE} opacity={staticOn * 0.8} />
          ))}
          {/* target zone of the first anchor */}
          {(() => {
            const a = STARS[PAIRS_IDX[0][0]];
            const o = win(t, T_PAIRSW - 0.1, T_PAIRSW + 0.2, T_FINGER, T_FINGER + 0.3) * sgDim;
            return <rect x={a.x + 20} y={a.y - 3 * RH} width={5 * CW} height={6 * RH} fill="none" stroke={MAG} strokeWidth={4} strokeDasharray="14 10" opacity={o} />;
          })()}
          {/* pair links */}
          {PAIRS_IDX.map(([a, b], k) => {
            const p = interpolate(pairK, [k / 6, k / 6 + 0.25], [0, 1], clamp);
            const A = STARS[a];
            const B = STARS[b];
            return (
              <g key={k} opacity={sgDim * (1 - flyK * 0.6)}>
                <line x1={A.x} y1={A.y} x2={A.x + (B.x - A.x) * p} y2={A.y + (B.y - A.y) * p} stroke={MAG} strokeWidth={7} strokeLinecap="round" opacity={p > 0 ? 1 : 0} />
                {chipK > 0 && flyK < 0.05 && (
                  <g opacity={chipK}>
                    <circle cx={(A.x + B.x) / 2} cy={(A.y + B.y) / 2} r={20} fill={MAG} />
                    <path d={`M ${(A.x + B.x) / 2 - 10} ${(A.y + B.y) / 2} a 10 10 0 0 1 20 0 M ${(A.x + B.x) / 2 - 5} ${(A.y + B.y) / 2 + 6} a 5 5 0 0 1 10 0`} fill="none" stroke="#1a110d" strokeWidth={4} />
                  </g>
                )}
              </g>
            );
          })}
          {/* stars */}
          {STARS.map((s, i) => {
            const o = interpolate(peaksK, [i / 13 * 0.6, i / 13 * 0.6 + 0.3], [0, 1], clamp);
            const tw = 1 + 0.12 * Math.sin(t * 5 + i);
            return <StarShape key={i} x={s.x} y={s.y} r={24 * tw} color={GOLD} o={o * sgDim} />;
          })}
        </g>
      </svg>

      {/* ---------- labels ---------- */}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `translate(${shx}px, ${shy}px)` }}>
        <Label x={540} y={1340} color={CREAM} size={50} opacity={win(t, -1, -0.5, HOOK.end, HOOK.end + 0.35)}>WHICH SONG?</Label>
        <Label x={540} y={680} color={CREAM} size={38} opacity={L(T_LINE - 0.3, PEAKS.start + 0.1) * inO}>MATCH = A STRAIGHT LINE</Label>
        <Label x={540} y={680} color={GOLD} size={38} opacity={L(T_LOUDEST, T_STARS - 0.05) * inO}>LOUDEST PEAKS ONLY</Label>
        <Label x={540} y={680} color={GOLD} size={42} opacity={L(T_STARS, PAIRS.start) * inO}>LIKE STARS</Label>
        <Label x={540} y={680} color={NOISE} size={38} opacity={L(PAIRS.start + 0.05, T_PAIRSW) * inO}>NOISE CAN'T HIDE THEM</Label>
        <Label x={540} y={680} color={MAG} size={38} opacity={L(T_PAIRSW + 0.05, TWIST.start) * inO}>PAIR = FINGERPRINT</Label>
        <Label x={540} y={860} color={NOISE} size={38} opacity={L(T_MILLIONS, CLIMAX.start) * inO}>MILLIONS OF SONGS</Label>
        <Label x={540} y={860} color={MAG} size={38} opacity={L(T_RIGHT - 0.1, T_SNAP) * inO}>SAME ORDER?</Label>
        <Label x={540} y={860} color={LIME} size={50} opacity={L(T_SNAP, PAYOFF.start) * inO}>MATCH!</Label>
        <Label x={540} y={430} color={LIME} size={42} opacity={L(T_STARS2 - 0.3, END - 1.85)}>STARS IN A LINE</Label>
      </div>

      <SeriesTag name="How It Works" n={24} accent={GOLD} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={GOLD} />
      <SeriesOutro name="How It Works" next={25} accent={GOLD} />
    </AbsoluteFill>
  );
};
