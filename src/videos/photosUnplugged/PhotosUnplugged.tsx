import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/photos-unplugged/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string, nth = 0) => line(id).words.filter((x) => norm(x.text).startsWith(w))[nth].start;

// palette: deep navy silicon, electron mint, glass blue, voltage violet, leak coral
const BG = "#050c18";
const MINT = "#3dffc8";
const GLASS = "rgba(120,190,255,0.30)";
const GLASS_EDGE = "rgba(160,215,255,0.85)";
const VIOLET = "#a68bff";
const CORAL = "#ff6b5e";
const SI = "#3a4f6b";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const win = (t: number, a: number, b: number, c: number, d: number) => interpolate(t, [a, b, c, d], [0, 1, 1, 0], clamp);
const rnd = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const HOOK = line("hook");
const METER = line("meter");
const LEAK = line("leak");
const WRITE = line("write");
const TWIST = line("twist");
const CLIMAX = line("climax");
const PAYOFF = line("payoff");
const T_UNPLUG = wordStart("hook", "unplug");
const T_PHOTOS = wordStart("hook", "photos");
const T_NOPOWER = wordStart("meter", "no");
const T_EACH = wordStart("meter", "each");
const T_ELECTRONS = wordStart("meter", "electrons");
const T_CAGE = wordStart("meter", "cage");
const T_THIN = wordStart("leak", "thin");
const T_LEAKW = wordStart("leak", "leak");
const T_FADES = wordStart("leak", "fades");
const T_SAVE = wordStart("write", "save");
const T_KICK = wordStart("write", "kick");
const T_THROWS = wordStart("write", "throws");
const T_ISLAND = wordStart("write", "island");
const T_READING = wordStart("twist", "reading");
const T_TRAPPED = wordStart("twist", "trapped");
const T_BLOCKS = wordStart("twist", "blocks");
const T_BILLIONS = wordStart("climax", "billions");
const T_STORAGE = wordStart("climax", "storage");
const T_THEYRE = wordStart("payoff", "they're");

// ---------- one memory cell (cross-section), drawn around (0,0) ----------
const N_E = 14;
const ePos = (i: number) => {
  const col = i % 7;
  const row = Math.floor(i / 7);
  return { x: -150 + col * 50 + (rnd(i) - 0.5) * 14, y: -18 + row * 40 + (rnd(i + 3) - 0.5) * 10 };
};

const Cell: React.FC<{
  t: number;
  wall: number; // insulating wall thickness px
  charge: number; // 0..1 electrons sitting on the island
  leak: number; // 0..1 how far the leaking electrons have drifted
  write: number; // 0..1 electrons travelling up from the channel
  volt: number; // 0..1 control-gate voltage glow
  current: "none" | "flow" | "blocked";
  curOn: number;
  labels: number;
  thinPulse?: number;
  fillIn?: number;
}> = ({ t, wall, charge, leak, write, volt, current, curOn, labels, thinPulse = 0, fillIn = -1 }) => {
  const IW = 420, IH = 110; // island
  const chY = 150; // channel centre y
  const electrons = [];
  for (let i = 0; i < N_E; i++) {
    const p = ePos(i);
    const jig = { x: 4 * Math.sin(t * 6 + i * 1.7), y: 4 * Math.cos(t * 5.3 + i) };
    const fi = fillIn < 0 ? 1 : interpolate(fillIn, [i / N_E, i / N_E + 0.25], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) });
    if (charge > 0.01 && fi > 0.01) {
      electrons.push(<circle key={`c${i}`} cx={p.x + jig.x} cy={p.y + jig.y - 160 * (1 - fi)} r={13 + 5 * (1 - fi)} fill={MINT} opacity={charge * Math.min(1, fi * 2)} style={{ filter: "drop-shadow(0 0 8px rgba(61,255,200,0.9))" }} />);
    }
    if (leak > 0.01) {
      const a = rnd(i + 20) * Math.PI * 2;
      const d = leak * (220 + 260 * rnd(i + 30));
      const o = 1 - interpolate(leak, [0.5, 1], [0, 1], clamp);
      electrons.push(<circle key={`l${i}`} cx={p.x + Math.cos(a) * d + jig.x} cy={p.y + Math.sin(a) * d * 0.8 + jig.y} r={13} fill={MINT} opacity={o} />);
    }
    if (write > 0.01) {
      const st = (i / N_E) * 0.5;
      const k = interpolate(write, [st, st + 0.5], [0, 1], { ...clamp, easing: Easing.inOut(Easing.quad) });
      if (k > 0) {
        const x0 = -300 + i * 44;
        const x = x0 + (p.x - x0) * k;
        const y = chY + (p.y - chY) * k;
        electrons.push(<circle key={`w${i}`} cx={x} cy={y} r={13} fill={MINT} style={{ filter: "drop-shadow(0 0 10px rgba(61,255,200,1))" }} />);
      }
    }
  }
  // current in the channel
  const dots = [];
  if (curOn > 0.01 && current !== "none") {
    for (let i = 0; i < 16; i++) {
      let x = -380 + ((t * 340 + i * 52) % 780);
      let o = 1;
      if (current === "blocked") {
        const stop = -230 + (i % 4) * 22;
        if (x > stop) {
          x = stop - (i % 3) * 6;
          o = 0.6;
        }
      }
      dots.push(<circle key={`d${i}`} cx={x} cy={chY + ((i % 3) - 1) * 14} r={13} fill={current === "blocked" ? "#ffd36b" : "#ffe9a8"} opacity={curOn * o} style={{ filter: "drop-shadow(0 0 8px rgba(255,220,120,0.9))" }} />);
    }
  }
  const glassX = -IW / 2 - wall, glassY = -IH / 2 - wall - 30;
  return (
    <g>
      {/* channel (silicon) with its two ends */}
      <rect x={-420} y={chY - 34} width={840} height={68} rx={14} fill={SI} />
      <rect x={-420} y={chY - 34} width={120} height={68} rx={14} fill="#24506a" />
      <rect x={300} y={chY - 34} width={120} height={68} rx={14} fill="#24506a" />
      {dots}
      {/* insulating glass around the island */}
      <rect x={glassX} y={glassY} width={IW + 2 * wall} height={IH + 2 * wall + 30} rx={16} fill={GLASS} stroke={thinPulse > 0.01 ? CORAL : GLASS_EDGE} strokeWidth={3 + 4 * thinPulse} />
      {/* island (floating gate) */}
      <rect x={-IW / 2} y={-IH / 2} width={IW} height={IH} rx={12} fill="#16314f" stroke="rgba(61,255,200,0.35)" strokeWidth={2} />
      {/* control gate on top */}
      <rect x={-IW / 2 - 10} y={glassY - 70} width={IW + 20} height={70} rx={12} fill={volt > 0.01 ? VIOLET : "#5b6478"} style={{ filter: volt > 0.01 ? `drop-shadow(0 0 ${30 * volt}px rgba(166,139,255,0.95))` : undefined }} />
      {electrons}
      {/* labels */}
      <g opacity={labels} fontFamily={FONT} fontWeight={700} fontSize={34} letterSpacing={3}>
        <text x={0} y={chY + 78} textAnchor="middle" fill="#9fb3cc">CHANNEL</text>
      </g>
    </g>
  );
};

// a simple invented photo: sky, sun, two mountains
const Photo: React.FC<{ w: number; h: number; decay: number; t: number }> = ({ w, h, decay, t }) => {
  const blocks = [];
  if (decay > 0.01) {
    for (let i = 0; i < 48; i++) {
      if (rnd(i + 50) < decay) {
        const c = i % 8, r = Math.floor(i / 8);
        blocks.push(<rect key={i} x={(c * w) / 8} y={(r * h) / 6} width={w / 8 + 1} height={h / 6 + 1} fill={rnd(i + 70) > 0.5 ? "#0b0f16" : "#59606b"} opacity={0.9} />);
      }
    }
  }
  return (
    <svg width={w} height={h} style={{ borderRadius: 12, display: "block" }}>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ff9f6b" />
          <stop offset="100%" stopColor="#ffd9a3" />
        </linearGradient>
      </defs>
      <rect width={w} height={h} fill="url(#sky)" />
      <circle cx={w * 0.7} cy={h * 0.36 + 2 * Math.sin(t)} r={h * 0.16} fill="#fff3c4" />
      <polygon points={`0,${h} ${w * 0.32},${h * 0.38} ${w * 0.62},${h}`} fill="#3b5277" />
      <polygon points={`${w * 0.38},${h} ${w * 0.72},${h * 0.5} ${w},${h * 0.82} ${w},${h}`} fill="#26385a" />
      {blocks}
    </svg>
  );
};

export const PhotosUnplugged: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // ---------- meter: days unplugged ----------
  const dayP = interpolate(t, [T_UNPLUG + 0.1, T_BILLIONS], [0, 1], clamp);
  const days = Math.floor(365 * dayP);
  const done = t >= T_BILLIONS;
  const doneSpring = spring({ frame: frame - Math.round(T_BILLIONS * fps), fps, config: { damping: 8, stiffness: 200, mass: 0.6 } });

  // ---------- hook: the drive and its plug ----------
  const yank = interpolate(t, [T_UNPLUG, T_UNPLUG + 0.35], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const spark = interpolate(t, [T_UNPLUG + 0.02, T_UNPLUG + 0.1, T_UNPLUG + 0.6], [0, 1, 0], clamp);
  const ledOn = t < T_UNPLUG + 0.12 ? 1 : 0;
  const zoomIn = interpolate(t, [T_EACH - 0.4, T_EACH + 0.6], [0, 1], { ...clamp, easing: ease });
  const hookPush = interpolate(t, [0, T_EACH - 0.4], [0, 1], { ...clamp, easing: ease });
  const driveS = (1 + 0.22 * hookPush) * (1 + 7 * zoomIn);
  const driveO = interpolate(zoomIn, [0.55, 0.9], [1, 0], clamp);
  const noPower = win(t, T_NOPOWER - 0.1, T_NOPOWER + 0.15, T_EACH - 0.2, T_EACH + 0.2);

  // ---------- cell world ----------
  const cellIn = interpolate(zoomIn, [0.6, 1], [0, 1], clamp);
  const wallBase = 46;
  const thin = win(t, T_THIN - 0.1, T_THIN + 0.4, WRITE.start - 0.4, WRITE.start + 0.1);
  const wall = wallBase - 34 * thin;
  const leak = interpolate(t, [T_LEAKW - 0.15, T_FADES + 0.4], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const leakVis = t < WRITE.start ? leak : 0;
  const chargeBeforeLeak = interpolate(t, [T_EACH, T_EACH + 0.2], [0, 1], clamp) * (t < T_LEAKW - 0.1 ? 1 : 0);
  const write = interpolate(t, [T_THROWS - 0.1, T_ISLAND - 0.1], [0, 1], clamp);
  const writeVis = t >= WRITE.start && t < T_ISLAND + 0.1 ? write : 0;
  const chargeAfter = t >= T_ISLAND - 0.1 ? 1 : 0;
  const charge = Math.max(chargeBeforeLeak, chargeAfter);
  const volt = win(t, T_KICK - 0.1, T_KICK + 0.1, T_ISLAND - 0.3, T_ISLAND + 0.1);
  const photoDecay = interpolate(t, [T_LEAKW, T_FADES + 0.5], [0, 0.85], clamp) * (t < WRITE.start + 0.1 ? 1 : 0);
  const photoBack = interpolate(t, [T_ISLAND - 0.2, T_ISLAND + 0.4], [0, 1], clamp);

  // twist: two cells side by side, read by current
  const split = interpolate(t, [T_READING - 0.3, T_READING + 0.5], [0, 1], { ...clamp, easing: ease });
  const curOn = interpolate(t, [T_READING + 0.2, T_READING + 0.6], [0, 1], clamp);
  const blockFlash = win(t, T_BLOCKS, T_BLOCKS + 0.2, CLIMAX.start - 0.2, CLIMAX.start + 0.1);

  // climax: pull back to a stack of billions of cells
  const stack = interpolate(t, [CLIMAX.start - 0.2, T_BILLIONS + 0.5], [0, 1], { ...clamp, easing: ease });
  const hit = interpolate(t, [T_BILLIONS - 0.05, T_BILLIONS + 0.1, T_BILLIONS + 0.8], [0, 1, 0], clamp);
  const phoneIn = interpolate(t, [T_STORAGE - 0.3, T_STORAGE + 0.5], [0, 1], { ...clamp, easing: ease });

  // camera on the cell world
  const drift = 0.03 * Math.sin(t * 0.5);
  const leakPush = win(t, T_THIN - 0.2, T_LEAKW, WRITE.start - 0.3, WRITE.start + 0.3);
  const cellScale = 1.25 * (1 + drift + 0.1 * leakPush) * (1 - 0.4 * split) * (1 - 0.8 * stack);
  const shake = 12 * Math.exp(-Math.max(0, t - T_BILLIONS) * 6) * (t > T_BILLIONS ? 1 : 0) + 8 * Math.exp(-Math.max(0, t - T_KICK) * 7) * (t > T_KICK ? 1 : 0);
  const shX = Math.sin(frame * 2.2) * shake;
  const shY = Math.cos(frame * 1.8) * shake;
  const WCX = 540, WCY = 940;

  const titleOut = interpolate(t, [HOOK.end - 0.2, HOOK.end + 0.15], [0, 1], clamp);
  const hdrIn = (a: number) => spring({ frame: frame - Math.round(a * fps), fps, config: { damping: 13, stiffness: 170 } });
  const Header: React.FC<{ a: number; b: number; children: React.ReactNode; size?: number }> = ({ a, b, children, size = 62 }) => {
    const o = win(t, a, a + 0.3, b - 0.25, b);
    if (o <= 0) return null;
    const s = Math.min(1, hdrIn(a));
    return (
      <div style={{ position: "absolute", top: 240, width: "100%", textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: size, lineHeight: 1.05, letterSpacing: -1, whiteSpace: "nowrap", color: "#fff", opacity: o, transform: `translateY(${20 * (1 - s)}px) scale(${0.92 + 0.08 * s})`, textShadow: "0 6px 26px rgba(0,0,0,0.9)" }}>
        {children}
      </div>
    );
  };
  const Tag: React.FC<{ x: number; y: number; o: number; color?: string; bg?: string; size?: number; children: React.ReactNode }> = ({ x, y, o, color = "#fff", bg = "rgba(5,12,24,0.85)", size = 38, children }) =>
    o > 0.01 ? (
      <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%,-50%)", fontFamily: FONT, fontWeight: 700, fontSize: size, letterSpacing: 3, color, background: bg, padding: "8px 20px", borderRadius: 12, opacity: o, whiteSpace: "nowrap" }}>
        {children}
      </div>
    ) : null;

  const cellCommon = { t, wall, labels: cellIn * (1 - split) };
  const singleO = cellIn * (1 - stack);

  // stack slabs for the climax
  const slabs = [];
  if (stack > 0.01) {
    for (let k = 0; k < 9; k++) {
      const y = 1180 - k * 62 * stack;
      const lit = interpolate(t, [T_BILLIONS - 0.1 + k * 0.05, T_BILLIONS + 0.2 + k * 0.05], [0.25, 1], clamp) * (0.55 + 0.45 * Math.sin(t * 5 - k * 0.7));
      slabs.push(
        <g key={k} opacity={stack}>
          <polygon points={`180,${y} 540,${y - 150} 900,${y} 540,${y + 150}`} fill="#0f2238" stroke="rgba(61,255,200,0.45)" strokeWidth={2} />
          <polygon points={`180,${y} 540,${y - 150} 900,${y} 540,${y + 150}`} fill="url(#cellDots)" opacity={lit} />
        </g>,
      );
    }
  }

  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 45%, #0d2140 0%, ${BG} 60%, #02050b 100%)`, overflow: "hidden" }}>
      <Audio src={staticFile("photos-unplugged/narration.wav")} />
      <Audio src={staticFile("photos-unplugged/bed.wav")} volume={0.6} />

      {/* circuit-board grid backdrop */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: 0.35 }}>
        {Array.from({ length: 14 }).map((_, i) => (
          <line key={`h${i}`} x1={0} y1={480 + i * 70} x2={1080} y2={480 + i * 70} stroke="rgba(61,255,200,0.12)" strokeWidth={1.5} />
        ))}
        {Array.from({ length: 16 }).map((_, i) => (
          <line key={`v${i}`} x1={i * 72 + ((t * 8) % 72)} y1={460} x2={i * 72 + ((t * 8) % 72)} y2={1420} stroke="rgba(61,255,200,0.08)" strokeWidth={1.5} />
        ))}
      </svg>

      {/* ================= hook: the drive ================= */}
      {driveO > 0.01 && (
        <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: driveO, transform: `translate(${WCX}px, ${WCY}px) scale(${driveS}) translate(${-WCX - 90}px, ${-WCY}px)`, transformOrigin: "0 0" }}>
          <svg width={1080} height={1920} style={{ position: "absolute", overflow: "visible" }}>
            {/* cable and plug */}
            <path d={`M -200 ${WCY + 40} C 60 ${WCY + 40 + 30 * Math.sin(t * 3) * yank}, 100 ${WCY + 20 * Math.sin(t * 2.4) * yank}, ${170 - 220 * yank} ${WCY + 14 * Math.sin(t * 2.4) * yank}`} stroke="#2b3446" strokeWidth={26} fill="none" />
            <rect x={150 - 220 * yank} y={WCY - 40} width={110} height={80} rx={12} fill="#c8ced9" />
            <rect x={255 - 220 * yank} y={WCY - 24} width={50} height={48} rx={4} fill="#e8b84a" />
            {/* photos rising out of the chips */}
            {[0, 1, 2].map((k) => {
              const r = interpolate(t, [T_PHOTOS - 0.3 + k * 0.15, T_PHOTOS + 0.5 + k * 0.15], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.4)) });
              if (r <= 0) return null;
              const x = 400 + k * 175, y = WCY - 110 - 200 * r + 10 * Math.sin(t * 3 + k);
              return (
                <g key={`p${k}`} transform={`translate(${x} ${y}) rotate(${(k - 1) * 8 + 3 * Math.sin(t * 2 + k)})`} opacity={r}>
                  <rect x={0} y={0} width={120} height={86} rx={8} fill="#ffd9a3" stroke="#fff" strokeWidth={4} />
                  <circle cx={86} cy={28} r={12} fill="#fff3c4" />
                  <polygon points="0,86 40,34 75,86" fill="#3b5277" />
                  <polygon points="45,86 85,46 120,70 120,86" fill="#26385a" />
                  <text x={60} y={-14} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={40} fill={MINT}>?</text>
                </g>
              );
            })}
            {/* drive body */}
            <rect x={300} y={WCY - 200} width={640} height={400} rx={30} fill="#0e2a3a" stroke="rgba(61,255,200,0.5)" strokeWidth={4} />
            <rect x={300} y={WCY - 30} width={20} height={60} fill="#e8b84a" />
            {[0, 1, 2].map((k) => (
              <g key={k}>
                <rect x={390 + k * 175} y={WCY - 110} width={140} height={220} rx={10} fill="#0a0f18" stroke="rgba(160,215,255,0.35)" strokeWidth={2} />
                <text x={460 + k * 175} y={WCY + 12} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={30} fill="rgba(160,215,255,0.55)" letterSpacing={2}>FLASH</text>
              </g>
            ))}
            <circle cx={900} cy={WCY - 160} r={14} fill={ledOn ? MINT : "#1d2a33"} style={{ filter: ledOn ? "drop-shadow(0 0 14px rgba(61,255,200,1))" : undefined }} />
            {/* spark */}
            {spark > 0.01 &&
              [0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
                const a = (k / 8) * Math.PI * 2;
                const r0 = 20 + 90 * (1 - spark);
                return <line key={k} x1={290 + Math.cos(a) * r0} y1={WCY + Math.sin(a) * r0} x2={290 + Math.cos(a) * (r0 + 50 * spark)} y2={WCY + Math.sin(a) * (r0 + 50 * spark)} stroke="#ffe27a" strokeWidth={7} strokeLinecap="round" opacity={spark} />;
              })}
          </svg>
        </div>
      )}
      <Tag x={540} y={1180} o={noPower} color="#fff" bg="rgba(150,30,25,0.92)" size={54}>
        ⏻ NO POWER
      </Tag>

      {/* ================= cell world ================= */}
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <pattern id="cellDots" width={24} height={24} patternUnits="userSpaceOnUse">
            <circle cx={12} cy={12} r={5} fill={MINT} />
          </pattern>
        </defs>
        {slabs}
        <g style={{ transform: `translate(${WCX + shX}px, ${WCY + shY}px) scale(${cellScale})` }}>
          {singleO > 0.01 && (
            <g opacity={singleO}>
              {/* left cell (the one we follow) */}
              <g transform={`translate(${-450 * split} 0)`}>
                <Cell {...cellCommon} charge={charge} fillIn={t < T_LEAKW ? interpolate(t, [T_EACH + 0.1, T_CAGE], [0, 1], clamp) : -1} leak={leakVis} write={writeVis} volt={volt} current={split > 0.5 ? "blocked" : "none"} curOn={curOn} thinPulse={thin * win(t, T_THIN, T_THIN + 0.2, T_THIN + 0.8, T_THIN + 1.2)} />
              </g>
              {/* right cell: empty island, current flows */}
              {split > 0.01 && (
                <g transform={`translate(${450 * split} 0)`} opacity={split}>
                  <Cell {...cellCommon} charge={0} leak={0} write={0} volt={0} current="flow" curOn={curOn} />
                </g>
              )}
            </g>
          )}
        </g>
        {/* climax flash */}
        <rect x={0} y={0} width={1080} height={1920} fill="rgba(61,255,200,0.15)" opacity={hit} />
      </svg>

      {/* cell labels (screen space, follow the single cell) */}
      <Tag x={540} y={WCY + 370} o={cellIn * (1 - split) * win(t, T_ELECTRONS - 0.1, T_ELECTRONS + 0.3, T_THIN - 0.2, T_THIN + 0.1)} color={MINT} size={36}>
        1 BIT = ELECTRONS
      </Tag>
      <Tag x={540} y={WCY - 345} o={cellIn * (1 - split) * win(t, T_CAGE - 0.2, T_CAGE + 0.2, T_LEAKW - 0.2, T_LEAKW + 0.1)} color="#cfe6ff" size={38}>
        INSULATING CAGE
      </Tag>
      <Tag x={540} y={WCY - 345} o={win(t, T_THIN - 0.05, T_THIN + 0.25, WRITE.start - 0.3, WRITE.start)} color="#fff" bg="rgba(150,30,25,0.92)" size={42}>
        THIN WALLS: LEAK
      </Tag>
      <Tag x={540} y={WCY - 345} o={win(t, T_KICK - 0.1, T_KICK + 0.2, T_ISLAND - 0.3, T_ISLAND)} color="#fff" bg="rgba(80,50,170,0.92)" size={44}>
        ⚡ VOLTAGE KICK
      </Tag>
      <Tag x={540} y={WCY - 345} o={win(t, T_ISLAND - 0.1, T_ISLAND + 0.2, TWIST.start + 0.6, T_READING - 0.2)} color={MINT} size={40}>
        ISLAND · TOUCHES NOTHING
      </Tag>
      <Tag x={540 - 285} y={WCY - 230} o={split * win(t, T_TRAPPED - 0.2, T_TRAPPED + 0.2, CLIMAX.start - 0.3, CLIMAX.start)} color="#fff" bg="rgba(150,30,25,0.92)" size={40}>
        BLOCKED = 0
      </Tag>
      <Tag x={540 + 285} y={WCY - 230} o={split * win(t, T_TRAPPED - 0.2, T_TRAPPED + 0.2, CLIMAX.start - 0.3, CLIMAX.start)} color="#05221a" bg={MINT} size={40}>
        FLOWS = 1
      </Tag>
      <Tag x={540} y={WCY + 140} o={split * win(t, T_READING, T_READING + 0.3, CLIMAX.start - 0.3, CLIMAX.start) * (1 + 0 * blockFlash)} color="#ffe9a8" size={36}>
        READ: DOES CURRENT PASS?
      </Tag>
      {/* twist: big read-out digits under each cell */}
      {split > 0.01 &&
        [0, 1].map((k) => {
          const pop = spring({ frame: frame - Math.round((T_BLOCKS + k * 0.25) * fps), fps, config: { damping: 9, stiffness: 180 } });
          const o = split * interpolate(t, [CLIMAX.start - 0.3, CLIMAX.start], [1, 0], clamp) * Math.min(1, pop);
          if (o <= 0.01) return null;
          return (
            <div key={k} style={{ position: "absolute", left: k ? 540 + 285 : 540 - 285, top: 1245, transform: `translate(-50%,-50%) scale(${0.6 + 0.4 * Math.min(1.1, pop) + 0.05 * Math.sin(t * 6 + k)})`, opacity: o, fontFamily: FONT, fontWeight: 700, fontSize: 150, lineHeight: 1, color: k ? MINT : CORAL, textShadow: `0 0 40px ${k ? "rgba(61,255,200,0.6)" : "rgba(255,107,94,0.6)"}` }}>
              {k ? "1" : "0"}
            </div>
          );
        })}
      <Tag x={540} y={1330} o={stack * win(t, T_BILLIONS, T_BILLIONS + 0.3, PAYOFF.start - 0.3, PAYOFF.start)} color={MINT} size={50}>
        BILLIONS OF CAGED BITS
      </Tag>

      {/* payoff: a phone showing the photo, still there */}
      {phoneIn > 0.01 && (
        <div style={{ position: "absolute", left: 540, top: 860, transform: `translate(-50%,-50%) scale(${(0.7 + 0.3 * phoneIn) * (1 + 0.025 * Math.max(0, t - PAYOFF.start))}) rotate(${-3 * (1 - phoneIn) + 1.5 * Math.sin(t * 1.2)}deg)`, opacity: phoneIn, width: 380, height: 700, borderRadius: 56, background: "#0b1220", border: "8px solid #c8d2e4", boxShadow: `0 0 ${60 + 20 * Math.sin(t * 3)}px rgba(61,255,200,0.45)`, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ width: 320, height: 420, borderRadius: 18, overflow: "hidden" }}>
            <Photo w={320} h={420} decay={0} t={t} />
          </div>
        </div>
      )}

      {/* ================= HUD ================= */}
      <div style={{ position: "absolute", top: 240, width: "100%", textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 80, lineHeight: 1.0, letterSpacing: -2, whiteSpace: "nowrap", color: "#fff", opacity: 1 - titleOut, transform: `translateY(${-30 * titleOut}px)`, textShadow: "0 6px 30px rgba(0,0,0,0.9)" }}>
        UNPLUGGED <span style={{ color: MINT }}>A YEAR?</span>
      </div>
      <Header a={METER.start} b={LEAK.start}>
        NO POWER. <span style={{ color: MINT }}>NO BATTERY.</span>
      </Header>
      <Header a={LEAK.start} b={WRITE.start}>
        BREAK THE CAGE: <span style={{ color: CORAL }}>IT FADES</span>
      </Header>
      <Header a={WRITE.start} b={TWIST.start}>
        HOW A BIT IS <span style={{ color: VIOLET }}>SAVED</span>
      </Header>
      <Header a={TWIST.start} b={CLIMAX.start}>
        READING <span style={{ color: MINT }}>NEVER OPENS IT</span>
      </Header>
      <Header a={CLIMAX.start} b={PAYOFF.start}>
        THAT'S YOUR <span style={{ color: MINT }}>STORAGE</span>
      </Header>
      <Header a={PAYOFF.start} b={timeline.duration + 1} size={70}>
        {t < T_THEYRE - 0.1 ? <>NOT <span style={{ color: CORAL }}>POWERED</span>.</> : <>JUST <span style={{ color: MINT }}>TRAPPED</span>.</>}
      </Header>

      {/* day counter + the photo it protects */}
      {t > T_UNPLUG && t < PAYOFF.start && (
        <div style={{ position: "absolute", left: 70, top: 370, width: 940, height: 130, display: "flex", alignItems: "center", justifyContent: "space-between", fontFamily: FONT, opacity: interpolate(t, [T_UNPLUG, T_UNPLUG + 0.3, PAYOFF.start - 0.3, PAYOFF.start], [0, 1, 1, 0], clamp) }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 30, letterSpacing: 6, color: "rgba(255,255,255,0.7)" }}>DAYS UNPLUGGED</div>
            <div style={{ fontWeight: 700, fontSize: 92, lineHeight: 1.0, letterSpacing: -2, fontVariantNumeric: "tabular-nums", color: done ? MINT : "#fff", transform: `scale(${done ? 1 + 0.15 * (1 - Math.min(1, doneSpring)) : 1})`, transformOrigin: "left center" }}>
              {String(days).padStart(3, "0")}
              <span style={{ fontSize: 50, color: "rgba(255,255,255,0.55)" }}> / 365</span>
              {done && <span style={{ fontSize: 50, color: MINT }}> ✓</span>}
            </div>
          </div>
          <div style={{ position: "relative", width: 206, height: 146, borderRadius: 14, border: `4px solid ${photoDecay > 0.05 ? CORAL : "rgba(255,255,255,0.8)"}`, overflow: "hidden" }}>
            <Photo w={198} h={138} decay={Math.max(0, photoDecay - photoBack)} t={t} />
          </div>
        </div>
      )}
      <div style={{ position: "absolute", left: 60, top: 1385, fontFamily: FONT, fontWeight: 700, fontSize: 22, letterSpacing: 4, color: "rgba(160,215,255,0.75)", opacity: cellIn * (1 - stack) }}>
        SIMPLIFIED · ONE CELL · ELECTRONS NOT TO SCALE
      </div>

      <SeriesTag name="How It Works" n={22} accent={MINT} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={MINT} />
      <SeriesOutro name="How It Works" next={23} accent={MINT} />
    </AbsoluteFill>
  );
};
