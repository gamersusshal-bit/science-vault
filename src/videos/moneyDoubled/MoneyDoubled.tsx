import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/money-doubled/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;
const wordExact = (id: string, w: string) => line(id).words.find((x) => norm(x.text) === w)!.start;

// palette: night lagoon teal, gold cash, cream bread, coral for prices
const GOLD = "#f6c453";
const CASH = "#8fe3a1";
const CREAM = "#ffe7b8";
const CORAL = "#ff8a6b";
const INK = "#eefaf6";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const HOOK = line("hook");
const METER = line("meter");
const ISLAND = line("island");
const BID = line("bid");
const BREAK = line("break");
const RULE = line("rule");
const PAYOFF = line("payoff");
const T_DOUBLED = wordStart("hook", "doubled");
const T_NOBODY = wordStart("hook", "nobody");
const T_PRICE = wordStart("meter", "price");
const T_CHASE = wordStart("meter", "chase");
const T_SHELF = wordStart("island", "shelf");
const T_CASHW = wordStart("island", "cash");
const T_DOUBLE = wordStart("bid", "double");
const T_NOTB = wordExact("bid", "not");
const T_MORE = wordStart("bid", "more");
const T_RAISE = wordStart("bid", "raise");
const T_DOUBLE2 = wordStart("break", "double");
const T_BREAD2 = wordStart("break", "bread");
const T_STAYS = wordStart("break", "stays");
const T_GROWS = wordStart("rule", "grows");
const T_FASTER = wordStart("rule", "faster");
const T_EACH = wordStart("rule", "each");
const T_INFL = wordStart("rule", "inflation");
const T_BREADP = wordStart("payoff", "bread");

const kf = (t: number, pts: [number, number][], e = ease) => {
  const xs: number[] = [];
  const ys: number[] = [];
  pts.forEach(([x, y]) => {
    xs.push(xs.length ? Math.max(x, xs[xs.length - 1] + 0.001) : x);
    ys.push(y);
  });
  return interpolate(t, xs, ys, { ...clamp, easing: e });
};

// ---------- the story's state ----------
const cashAt = (t: number) =>
  kf(t, [
    [T_DOUBLED, 1],
    [T_DOUBLED + 0.35, 2],
    [ISLAND.start - 0.1, 2],
    [ISLAND.start + 0.5, 1],
    [T_DOUBLE, 1],
    [T_DOUBLE + 0.4, 2],
  ]);
// price climbs in bidding steps of 0.25 while more money bids for the same bread
const priceAt = (t: number) => {
  const climb = kf(t, [
    [T_MORE, 0],
    [T_RAISE + 0.5, 1],
  ], Easing.linear);
  let p = 1 + Math.floor(climb * 4 + 1e-6) * 0.25;
  if (t > T_BREAD2) p = kf(t, [[T_BREAD2, 2], [T_STAYS, 1]]);
  if (t > RULE.start) p = kf(t, [[RULE.start, 1], [RULE.start + 0.6, 2]]);
  return p;
};
const breadAt = (t: number) => (t >= T_BREAD2 - 0.1 && t < RULE.start ? 2 : 1);

const ISL = { cx: 540, cy: 1110, rx: 480, ry: 165 };
const STALL = { x: 290, y: 640, w: 500, h: 380 };
const BUYERS = [200, 350, 730, 850];
const BUYER_Y = 1180;

const Note: React.FC<{ y: number; color: string; o: number; size?: number; children: React.ReactNode }> = ({ y, color, o, size = 46, children }) =>
  o <= 0.01 ? null : (
    <div style={{ position: "absolute", top: y - size * 0.75, width: "100%", display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: size, letterSpacing: 3, color, background: "rgba(3,22,24,0.92)", border: `3px solid ${color}`, borderRadius: 18, padding: "4px 22px", whiteSpace: "nowrap" }}>{children}</div>
    </div>
  );

const Loaf: React.FC<{ x: number; y: number; s: number }> = ({ x, y, s }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M -46 18 Q -50 -26 0 -30 Q 50 -26 46 18 Z" fill="#d9954a" stroke="#8f5a22" strokeWidth={4} />
    {[-22, 0, 22].map((dx) => (
      <path key={dx} d={`M ${dx - 8} -18 Q ${dx} -6 ${dx + 8} -18`} stroke={CREAM} strokeWidth={4} fill="none" />
    ))}
  </g>
);

const Buyer: React.FC<{ x: number; y: number; cash: number; bob: number; arm: number; color: string }> = ({ x, y, cash, bob, arm, color }) => {
  const stack = Math.round(cash * 3);
  return (
    <g transform={`translate(${x} ${y + bob})`}>
      <circle cx={0} cy={-92} r={26} fill={color} />
      <path d="M -36 0 Q -36 -58 0 -58 Q 36 -58 36 0 Z" fill={color} />
      {/* raised arm holding the cash stack */}
      <path d={`M 24 -46 L ${44} ${-100 - 30 * arm}`} stroke={color} strokeWidth={14} strokeLinecap="round" />
      {Array.from({ length: stack }).map((_, k) => (
        <g key={k} transform={`translate(${44} ${-118 - 30 * arm - k * 15})`}>
          <rect x={-34} y={-9} width={68} height={18} rx={4} fill={CASH} stroke="#2f7a4a" strokeWidth={3} />
          <circle cx={0} cy={0} r={5} fill="#2f7a4a" />
        </g>
      ))}
    </g>
  );
};

export const MoneyDoubled: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const sp = (at: number, damping = 12, stiffness = 170) => spring({ frame: frame - Math.round(at * fps), fps, config: { damping, stiffness } });

  const cash = cashAt(t);
  const price = priceAt(t);
  const prevPrice = priceAt(t - 0.15);
  const tick = Math.abs(price - prevPrice) > 0.01 ? 1 : 0;
  const bread = breadAt(t);
  const bidding = t > T_MORE - 0.1 && t < T_RAISE + 0.7;
  const rewindA = t > ISLAND.start - 0.1 && t < ISLAND.start + 0.7;

  // camera
  const camT: [number, number][] = [];
  const zoom = kf(t, [
    [0, 1.25],
    [HOOK.end - 0.2, 1.25],
    [METER.start + 0.4, 1.35],
    [METER.end, 1.35],
    [ISLAND.start + 0.6, 1.45],
    [T_SHELF + 0.5, 1.45],
    [T_CASHW + 0.5, 1.1],
    [BID.start + 0.3, 1.12],
    [T_MORE, 1.2],
    [BID.end, 1.2],
    [BREAK.start + 0.4, 1.14],
    [BREAK.end, 1.14],
    [RULE.start + 0.4, 1.1],
    [PAYOFF.start + 0.3, 1.16],
  ]);
  const fx = kf(t, [
    [0, 540],
    [HOOK.end - 0.2, 540],
    [METER.start + 0.4, 800],
    [METER.end, 800],
    [ISLAND.start + 0.6, 560],
    [T_SHELF + 0.5, 520],
    [T_CASHW + 0.5, 540],
  ]);
  const fy = kf(t, [
    [0, 1100],
    [HOOK.end - 0.2, 1100],
    [METER.start + 0.4, 830],
    [METER.end, 830],
    [ISLAND.start + 0.6, 880],
    [T_SHELF + 0.5, 900],
    [T_CASHW + 0.5, 930],
    [BID.start + 0.3, 930],
    [T_MORE, 960],
  ]);
  void camT;
  const shake =
    7 * Math.exp(-Math.max(0, t - T_DOUBLED - 0.2) * 5) * (t > T_DOUBLED + 0.2 ? 1 : 0) +
    9 * Math.exp(-Math.max(0, t - T_RAISE - 0.5) * 5) * (t > T_RAISE + 0.5 ? 1 : 0);
  const camera = `translate(${fx - fx * zoom + Math.sin(frame * 2.2) * shake}px, ${fy - fy * zoom + Math.cos(frame * 1.8) * shake}px) scale(${zoom})`;

  // rule panel: money grows faster than goods
  const ruleO = kf(t, [
    [RULE.start + 0.2, 0],
    [RULE.start + 0.6, 1],
    [PAYOFF.start - 0.2, 1],
    [PAYOFF.start + 0.2, 0],
  ]);
  const growP = kf(t, [
    [RULE.start + 0.3, 0],
    [T_INFL, 1],
  ]);
  const stamp = sp(T_INFL, 9, 200);
  const noteP = kf(t, [
    [T_EACH, 0],
    [T_EACH + 0.9, 1],
  ]);
  const inflO = kf(t, [
    [T_INFL - 0.2, 0],
    [T_INFL + 0.2, 1],
  ]);

  const titleOut = interpolate(t, [HOOK.end - 0.35, HOOK.end], [0, 1], clamp);
  const x2Pop = sp(T_DOUBLED + 0.1, 9, 200);
  const x2O = kf(t, [
    [T_DOUBLED, 0],
    [T_DOUBLED + 0.15, 1],
    [T_DOUBLED + 1.2, 1],
    [T_DOUBLED + 1.6, 0],
  ]);
  const targetO = kf(t, [
    [T_CHASE - 0.2, 0],
    [T_CHASE + 0.2, 1],
    [T_RAISE + 0.5, 1],
    [T_RAISE + 0.9, 0],
  ]);
  const tagHi = kf(t, [
    [T_PRICE - 0.2, 0],
    [T_PRICE + 0.2, 1],
    [METER.end + 0.2, 1],
    [ISLAND.start + 0.5, 0],
  ]);
  const payA = sp(PAYOFF.start, 14, 160);
  const payB = sp(T_BREADP - 0.15, 10, 180);
  const notesOff = interpolate(t, [PAYOFF.start - 0.2, PAYOFF.start + 0.1], [1, 0], clamp);
  const breadPop = sp(T_BREAD2 - 0.1, 10, 190);

  // flying bids during the climb
  const bids = ([] as React.ReactNode[]).concat(...BUYERS.map((bx, i) =>
    [0, 1, 2].map((k) => {
      const at = T_MORE + i * 0.35 + k * 1.1;
      const p = interpolate(t, [at, at + 0.8], [0, 1], { ...clamp, easing: ease });
      if (!bidding || p <= 0 || p >= 1) return null;
      const x = bx + 44 + (STALL.x + STALL.w / 2 - bx - 44) * p;
      const y = BUYER_Y - 170 + (STALL.y + 250 - (BUYER_Y - 170)) * p - Math.sin(p * Math.PI) * 140;
      return (
        <g key={`${i}-${k}`} transform={`translate(${x} ${y}) rotate(${(p - 0.5) * 40})`} opacity={1 - p * 0.3}>
          <rect x={-34} y={-9} width={68} height={18} rx={4} fill={CASH} stroke="#2f7a4a" strokeWidth={3} />
        </g>
      );
    }),
  ));

  const loaves = Array.from({ length: 5 * bread }).map((_, k) => {
    const row = k < 5 ? 0 : 1;
    const col = k % 5;
    const hop = sp(T_SHELF + col * 0.12, 8, 220);
    const s = (row === 1 ? Math.min(1, breadPop) : 1) * (t > T_SHELF && t < T_SHELF + 1.4 ? 0.75 + 0.25 * Math.min(1.2, hop) : 1);
    return <Loaf key={k} x={STALL.x + 70 + col * 90} y={STALL.y + 300 - row * 62} s={s * 0.95} />;
  });

  const priceStr = price.toFixed(2);
  const up = price > 1.01;

  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #06222a 0%, #0a3a40 42%, #0b4a4c 70%, #052126 100%)", overflow: "hidden" }}>
      <Audio src={staticFile("money-doubled/narration.wav")} />
      <Audio src={staticFile("money-doubled/bed.wav")} volume={0.6} />
      {/* moving sea lines */}
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {Array.from({ length: 14 }).map((_, k) => {
          const y = 520 + k * 70;
          const off = (t * (18 + k * 2)) % 200;
          return <path key={k} d={`M ${-200 + off} ${y} q 50 -14 100 0 t 100 0 t 100 0 t 100 0 t 100 0 t 100 0 t 100 0 t 100 0 t 100 0 t 100 0 t 100 0 t 100 0 t 100 0`} stroke="rgba(160,240,230,0.08)" strokeWidth={4} fill="none" />;
        })}
      </svg>

      <AbsoluteFill style={{ transform: camera, transformOrigin: "0px 0px" }}>
        <svg width={1080} height={1920} style={{ position: "absolute", overflow: "visible" }}>
          {/* island */}
          <ellipse cx={ISL.cx} cy={ISL.cy + 20} rx={ISL.rx + 30} ry={ISL.ry + 20} fill="rgba(140,230,220,0.12)" />
          <ellipse cx={ISL.cx} cy={ISL.cy} rx={ISL.rx} ry={ISL.ry} fill="#e2c48a" stroke="#b89356" strokeWidth={6} />
          {/* palm */}
          <g transform={`translate(120 1040) rotate(${Math.sin(t * 1.3) * 3})`}>
            <path d="M 0 0 Q 10 -120 40 -220" stroke="#7a5a32" strokeWidth={18} fill="none" />
            {[-60, -20, 20, 60, 100].map((a) => (
              <path key={a} d={`M 40 -220 q ${Math.cos((a * Math.PI) / 180) * 60} ${-30 + Math.sin((a * Math.PI) / 180) * 20} ${Math.cos((a * Math.PI) / 180) * 120} ${Math.sin((a * Math.PI) / 180) * 60}`} stroke="#3fae6a" strokeWidth={16} fill="none" strokeLinecap="round" />
            ))}
          </g>
          {/* stall */}
          <rect x={STALL.x + 20} y={STALL.y + 60} width={16} height={STALL.h - 40} fill="#6b4a2a" />
          <rect x={STALL.x + STALL.w - 36} y={STALL.y + 60} width={16} height={STALL.h - 40} fill="#6b4a2a" />
          {Array.from({ length: 6 }).map((_, k) => (
            <path key={k} d={`M ${STALL.x + k * (STALL.w / 6)} ${STALL.y + 80} L ${STALL.x + 20 + k * (STALL.w / 6)} ${STALL.y} L ${STALL.x + 20 + (k + 1) * (STALL.w / 6)} ${STALL.y} L ${STALL.x + (k + 1) * (STALL.w / 6)} ${STALL.y + 80} Z`} fill={k % 2 ? CREAM : CORAL} />
          ))}
          {/* seller */}
          <g transform={`translate(${STALL.x + STALL.w / 2} ${STALL.y + 230 + Math.sin(t * 3) * 3})`}>
            <circle cx={0} cy={-80} r={30} fill="#c9a5ff" />
            <path d="M -42 10 Q -42 -46 0 -46 Q 42 -46 42 10 Z" fill="#c9a5ff" />
          </g>
          <rect x={STALL.x} y={STALL.y + 240} width={STALL.w} height={150} rx={14} fill="#8a5e34" stroke="#5c3c1e" strokeWidth={5} />
          {loaves}
          {/* buyers with their cash */}
          {BUYERS.map((bx, i) => (
            <Buyer key={bx} x={bx} y={BUYER_Y} cash={cash} bob={Math.sin(t * 4 + i) * 4 - (bidding ? 10 * Math.abs(Math.sin(t * 6 + i)) : 0) - 40 * Math.sin(Math.PI * interpolate(t, [T_CASHW + i * 0.15, T_CASHW + i * 0.15 + 0.45], [0, 1], clamp)) - 30 * Math.sin(Math.PI * interpolate(t, [T_DOUBLED + i * 0.1, T_DOUBLED + i * 0.1 + 0.4], [0, 1], clamp))} arm={bidding ? 0.5 + 0.5 * Math.sin(t * 6 + i) : 0} color={["#6fd3ff", "#ffd36f", "#ff9fb1", "#9dff9a"][i]} />
          ))}
          {bids}
          <g opacity={kf(t, [[T_PRICE - 0.2, 0], [T_PRICE + 0.2, 1], [METER.end + 0.1, 1], [ISLAND.start + 0.3, 0]])}>
            <path d={`M ${BUYERS[3] + 44} ${BUYER_Y - 200} Q ${BUYERS[3] + 120} ${STALL.y + 300} ${STALL.x + STALL.w + 40} ${STALL.y + 200}`} stroke={GOLD} strokeWidth={10} fill="none" strokeDasharray="22 14" strokeDashoffset={-t * 140} />
          </g>
          {/* the price tag hanging from the awning */}
          <g transform={`translate(${STALL.x + STALL.w + 40} ${STALL.y + 60}) rotate(${Math.sin(t * 2) * 3 + tick * 6 + tagHi * Math.sin(t * 9) * 6}) scale(${1 + 0.08 * tagHi * Math.abs(Math.sin(t * 4))})`}>
            <line x1={0} y1={0} x2={0} y2={60} stroke={CREAM} strokeWidth={4} />
            <rect x={-110} y={60} width={220} height={130} rx={18} fill={up ? CORAL : CREAM} stroke={tagHi > 0.2 ? "#fff" : "#7a5a32"} strokeWidth={4 + 6 * tagHi} />
            <text x={0} y={100} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={30} fill="#3a2410" letterSpacing={2}>1 LOAF</text>
            <text x={0} y={162} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={62} fill="#2a1606">{priceStr}</text>
          </g>
        </svg>
        <div style={{ position: "absolute", left: STALL.x + STALL.w + 40 - 150, top: STALL.y + 270, width: 300, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 2, color: CREAM, opacity: tagHi }}>
          EXAMPLE · $ OR ₹
        </div>
        {/* ×2 burst over the cash in the hook */}
        <div style={{ position: "absolute", left: 340, top: 830, width: 400, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 130, color: CASH, opacity: x2O, transform: `scale(${0.6 + 0.4 * Math.min(1.2, x2Pop)})`, textShadow: "0 6px 30px rgba(0,0,0,0.9)" }}>
          ×2
        </div>
      </AbsoluteFill>

      {/* ---------- rule panel: money vs what it buys (simplified) ---------- */}
      {ruleO > 0.01 && (
        <div style={{ position: "absolute", left: 70, top: 540, width: 940, height: 760, borderRadius: 30, background: "#04191b", border: `4px solid ${GOLD}`, opacity: ruleO, transform: `translateY(${(1 - ruleO) * 300}px) scale(${0.85 + 0.15 * ruleO})` }}>
          <svg width={940} height={760} style={{ position: "absolute" }}>
            <line x1={90} y1={520} x2={880} y2={520} stroke="rgba(238,250,246,0.4)" strokeWidth={4} />
            <line x1={90} y1={80} x2={90} y2={520} stroke="rgba(238,250,246,0.4)" strokeWidth={4} />
            {/* money line, steep */}
            <path d={`M 90 470 L ${90 + 780 * growP} ${470 - 360 * growP * growP}`} stroke={CASH} strokeWidth={16} strokeLinecap="round" fill="none" />
            {/* goods line, gentle */}
            <path d={`M 90 470 L ${90 + 780 * growP} ${470 - 110 * growP}`} stroke={CREAM} strokeWidth={12} strokeLinecap="round" fill="none" />
            <path d={`M 90 470 L ${90 + 780 * growP} ${470 - 360 * growP * growP} L ${90 + 780 * growP} ${470 - 110 * growP} Z`} fill="rgba(255,138,107,0.25)" opacity={interpolate(t, [T_FASTER, T_FASTER + 0.5], [0, 1], clamp)} />
            {/* one note, what it buys */}
            <g transform="translate(250 640)">
              <rect x={-90} y={-36} width={180} height={72} rx={8} fill={CASH} stroke="#2f7a4a" strokeWidth={4} />
              <text x={0} y={14} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={40} fill="#14462a">1 NOTE</text>
            </g>
            <text x={420} y={656} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={56} fill={INK}>=</text>
            <g transform="translate(640 650)">
              <clipPath id="loafclip">
                <rect x={-80} y={-60} width={160 * (1 - 0.5 * noteP)} height={120} />
              </clipPath>
              <g clipPath="url(#loafclip)">
                <Loaf x={0} y={0} s={1.7} />
              </g>
              <g opacity={0.25 * noteP}>
                <Loaf x={0} y={0} s={1.7} />
              </g>
            </g>
          </svg>
          <div style={{ position: "absolute", right: 40, top: 40, fontFamily: FONT, fontWeight: 700, fontSize: 38, letterSpacing: 3, color: CASH, opacity: growP }}>MONEY</div>
          <div style={{ position: "absolute", right: 40, top: 380, fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 2, color: CREAM, opacity: growP }}>WHAT IT BUYS</div>
          <div style={{ position: "absolute", left: 560, top: 290, fontFamily: FONT, fontWeight: 700, fontSize: 36, letterSpacing: 2, color: CORAL, opacity: interpolate(t, [T_FASTER, T_FASTER + 0.5], [0, 1], clamp) }}>PRICES RISE</div>
          <div style={{ position: "absolute", left: 0, top: 534, width: 940, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: "rgba(238,250,246,0.75)" }}>
            TIME → · SIMPLIFIED, LONG RUN
          </div>
          <div style={{ position: "absolute", left: 700, top: 690, fontFamily: FONT, fontWeight: 700, fontSize: 34, color: CORAL, opacity: noteP }}>½ LOAF</div>
          <div style={{ position: "absolute", left: 130, top: 90, fontFamily: FONT, fontWeight: 700, fontSize: 64, letterSpacing: 2, color: CORAL, border: `6px solid ${CORAL}`, borderRadius: 16, padding: "2px 18px", opacity: Math.min(1, stamp), transform: `rotate(-8deg) scale(${1.6 - 0.6 * Math.min(1, stamp)})` }}>INFLATION</div>
        </div>
      )}

      {/* ---------- HUD: cash vs price ---------- */}
      <div style={{ position: "absolute", top: 232, left: 70, width: 940, height: 200, borderRadius: 28, background: "rgba(3,22,24,0.9)", border: `4px solid ${tick ? CORAL : rewindA ? CREAM : GOLD}` }}>
        <div style={{ position: "absolute", left: 30, top: 18, fontFamily: FONT, fontSize: 36, fontWeight: 700, letterSpacing: 4, color: CASH }}>EVERYONE'S CASH</div>
        <div style={{ position: "absolute", left: 30, top: 66, fontFamily: FONT, fontSize: 84, fontWeight: 700, lineHeight: 1, color: CASH, fontVariantNumeric: "tabular-nums" }}>×{cash.toFixed(cash % 1 < 0.02 || cash % 1 > 0.98 ? 0 : 1)}</div>
        <div style={{ position: "absolute", left: 500, top: 18, fontFamily: FONT, fontSize: 36, fontWeight: 700, letterSpacing: 4, color: up ? CORAL : CREAM }}>LOAF PRICE</div>
        <div style={{ position: "absolute", left: 500, top: 66, fontFamily: FONT, fontSize: 84, fontWeight: 700, lineHeight: 1, color: up ? CORAL : CREAM, fontVariantNumeric: "tabular-nums", transform: `scale(${1 + 0.07 * tick})`, transformOrigin: "left center" }}>
          {priceStr}
          <span style={{ fontSize: 44, color: GOLD, opacity: targetO * (up ? 0.4 : 1) }}> → 2.00?</span>
        </div>
        {/* two bars: price chases cash */}
        <div style={{ position: "absolute", left: 30, top: 162, width: 880, height: 14, borderRadius: 7, background: "rgba(255,255,255,0.08)" }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: `${(cash / 2) * 50}%`, height: 14, borderRadius: 7, background: CASH }} />
        </div>
        <div style={{ position: "absolute", left: 30 + 440, top: 162, width: 440, height: 14, borderRadius: 7 }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: `${(price / 2) * 100}%`, height: 14, borderRadius: 7, background: up ? CORAL : CREAM }} />
          <div style={{ position: "absolute", left: 436, top: -10, width: 6, height: 34, background: GOLD, opacity: targetO }} />
        </div>
      </div>
      <div style={{ position: "absolute", top: 446, width: "100%", textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: "rgba(238,250,246,0.72)", opacity: interpolate(t, [HOOK.end - 0.2, HOOK.end + 0.2], [0, 1], clamp) * notesOff * (1 - ruleO) }}>
        THOUGHT EXPERIMENT · SIMPLIFIED MODEL
      </div>

      {/* ---------- notes ---------- */}
      <Note y={1372} color={CREAM} o={kf(t, [[ISLAND.start, 0], [ISLAND.start + 0.2, 1], [ISLAND.start + 0.7, 1], [ISLAND.start + 0.9, 0]])}>REWIND · BEFORE</Note>
      <Note y={1372} color={CREAM} o={kf(t, [[T_SHELF - 0.1, 0], [T_SHELF + 0.2, 1], [T_CASHW - 0.1, 1], [T_CASHW + 0.1, 0]])}>A SHELF OF BREAD</Note>
      <Note y={1372} color={CASH} o={kf(t, [[T_CASHW + 0.1, 0], [T_CASHW + 0.3, 1], [BID.start, 1], [BID.start + 0.2, 0]])}>EVERYONE'S CASH</Note>
      <Note y={1372} color={CASH} o={kf(t, [[T_DOUBLE, 0], [T_DOUBLE + 0.2, 1], [T_MORE - 0.2, 1], [T_MORE, 0]])}>CASH ×2 · BREAD ×1</Note>
      <Note y={1372} color={CORAL} o={kf(t, [[T_MORE, 0], [T_MORE + 0.2, 1], [T_RAISE + 0.3, 1], [T_RAISE + 0.5, 0]])}>MORE MONEY BIDS · SAME LOAVES</Note>
      <Note y={1372} color={CORAL} o={kf(t, [[T_RAISE + 0.5, 0], [T_RAISE + 0.7, 1], [BREAK.start, 1], [BREAK.start + 0.2, 0]])}>PRICE ×2 · NOBODY RICHER</Note>
      <Note y={1372} color={CREAM} o={kf(t, [[T_DOUBLE2, 0], [T_DOUBLE2 + 0.2, 1], [BREAK.end + 0.2, 1], [RULE.start + 0.2, 0]])}>CASH ×2 · BREAD ×2 → PRICE STAYS</Note>
      <Note y={1372} color={CORAL} o={inflO * notesOff}>THAT'S INFLATION</Note>

      {/* ---------- hook title ---------- */}
      <div style={{ position: "absolute", top: 470, width: "100%", textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 70, lineHeight: 1.08, letterSpacing: -1, color: "#fff", opacity: 1 - titleOut, transform: `translateY(${-30 * titleOut}px)`, textShadow: "0 6px 30px rgba(0,0,0,0.95)" }}>
        <span style={{ background: "rgba(3,22,24,0.85)", padding: "6px 22px", borderRadius: 18 }}>EVERYONE'S MONEY</span>
        <br />
        <span style={{ background: "rgba(3,22,24,0.85)", padding: "6px 22px", borderRadius: 18, color: CASH }}>JUST DOUBLED.</span>
        <br />
        <span style={{ background: "rgba(3,22,24,0.85)", padding: "6px 22px", borderRadius: 18, color: GOLD, opacity: interpolate(t, [T_NOBODY - 0.5, T_NOBODY], [0.35, 1], clamp) }}>WHY IS NOBODY RICHER?</span>
      </div>

      {/* ---------- payoff ---------- */}
      <div style={{ position: "absolute", top: 560, width: "100%", textAlign: "center", fontFamily: FONT }}>
        <div style={{ display: "inline-block", fontWeight: 700, fontSize: 70, color: CASH, opacity: Math.min(1, payA), transform: `translateY(${24 * (1 - Math.min(1, payA))}px)`, background: "rgba(3,22,24,0.88)", padding: "6px 26px", borderRadius: 18 }}>
          YOUR MONEY DOUBLED.
        </div>
        <br />
        <div style={{ display: "inline-block", marginTop: 14, fontWeight: 700, fontSize: 84, color: CREAM, opacity: Math.min(1, payB * 1.5), transform: `scale(${0.8 + 0.2 * payB})`, background: "rgba(3,22,24,0.88)", padding: "6px 30px", borderRadius: 18 }}>
          THE BREAD DIDN'T.
        </div>
      </div>

      <SeriesTag name="What If" n={8} accent={GOLD} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={GOLD} />
      <SeriesOutro name="What If" next={9} accent={GOLD} />
    </AbsoluteFill>
  );
};
