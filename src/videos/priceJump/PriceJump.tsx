import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/price-jump/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const wordStart = (id: string, w: string) =>
  line(id).words.find((x) => x.text.toLowerCase().replace(/[^a-z']/g, "").startsWith(w))!.start;

const GOLD = "#f2c14e";
const MINT = "#7df0a8";
const ROSE = "#ff7b8a";
const INK = "#eaf6ee";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const HOOK = line("hook");
const METER = line("meter");
const BOOK = line("book");
const SMALL = line("small");
const TWIST = line("twist");
const CLIMAX = line("climax");
const PAYOFF = line("payoff");
const T_NEWS = wordStart("hook", "news");
const T_JUMP = wordStart("hook", "jump");
const T_HUNDRED = wordStart("meter", "hundred");
const T_LAST = wordStart("book", "last");
const T_SELLERS = wordStart("book", "sellers");
const T_CHEAPEST = wordStart("book", "cheapest");
const T_SMALLW = wordStart("small", "small");
const T_BUYS = wordStart("small", "buys");
const T_STAYS = wordStart("small", "stays");
const T_MORE = wordStart("twist", "more");
const T_HAS = wordStart("twist", "has");
const T_CLIMBS = wordStart("climax", "climbs");
const T_PAYING = wordStart("climax", "paying");
const T_FILLED = wordStart("climax", "filled");
const T_RAN = wordStart("payoff", "ran");

// ---------- the order book: sellers at 100..104 (EXAMPLE) ----------
const PRICES = [100, 101, 102, 103, 104];
const SHARES = [3, 3, 4, 3, 4];
const ROW_Y = (r: number) => 1265 - r * 150; // r = 0 is the cheapest (100), at the bottom
const SELLER_X = 470;
const BLOCK_X = (i: number) => 580 + i * 84;
const ORDER_X = 330;
const BIG = 15;

type Block = { r: number; i: number; hookAt: number; takeAt: number; small: boolean };
const BLOCKS: Block[] = [];
{
  // hook preview: the jump happens fast; real run: small order takes one, big order takes 15
  let k = 0;
  const totalBig = BIG;
  let bigK = 0;
  for (let r = 0; r < PRICES.length; r++)
    for (let i = 0; i < SHARES[r]; i++) {
      const small = r === 0 && i === 0;
      const hookAt = 0.0; // set below
      let takeAt = 999;
      if (small) takeAt = T_BUYS + 0.55;
      else if (bigK < totalBig) {
        takeAt = interpolate(bigK, [0, totalBig - 1], [T_CLIMBS - 0.05, T_FILLED - 0.15]);
        bigK++;
      }
      BLOCKS.push({ r, i, hookAt, takeAt, small });
      k++;
    }
  const n = BLOCKS.filter((b) => b.takeAt < 999).length;
  let j = 0;
  BLOCKS.forEach((b) => {
    if (b.takeAt < 999) {
      b.hookAt = interpolate(j, [0, n - 1], [T_NEWS + 0.05, T_JUMP + 0.1]);
      j++;
    } else b.hookAt = 999;
  });
}
const REWIND = { a: HOOK.end - 0.05, b: METER.start + 0.45 };
const isTaken = (b: Block, tt: number) => (tt >= b.hookAt && tt < REWIND.a + (REWIND.b - REWIND.a) * (1 - (b.r * 4 + b.i) / 20)) || tt >= b.takeAt;
const priceAt = (tt: number) => {
  let p = 100;
  BLOCKS.forEach((b) => {
    const takenHook = tt >= b.hookAt && tt < REWIND.a + (REWIND.b - REWIND.a) * (1 - (b.r * 4 + b.i) / 20);
    if (takenHook || tt >= b.takeAt + 0.25) p = Math.max(p, PRICES[b.r]);
  });
  return p;
};

const Tag: React.FC<{ x: number; y: number; color: string; o: number; size?: number; children: React.ReactNode }> = ({ x, y, color, o, size = 36, children }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%,-50%)", fontFamily: FONT, fontWeight: 700, fontSize: size, letterSpacing: 3, color, opacity: o, whiteSpace: "nowrap", textShadow: "0 2px 14px rgba(1,14,8,0.95)" }}>
    {children}
  </div>
);

const Note: React.FC<{ y: number; color: string; o: number; size?: number; children: React.ReactNode }> = ({ y, color, o, size = 46, children }) =>
  o <= 0.01 ? null : (
    <div style={{ position: "absolute", top: y - size * 0.75, width: "100%", display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: size, letterSpacing: 3, color, background: "rgba(2,18,10,0.92)", border: `3px solid ${color}`, borderRadius: 18, padding: "4px 22px", whiteSpace: "nowrap" }}>{children}</div>
    </div>
  );

const Seller: React.FC<{ x: number; y: number; color: string; bob: number; o: number }> = ({ x, y, color, bob, o }) => (
  <g transform={`translate(${x} ${y + bob})`} opacity={o}>
    <circle cx={0} cy={-46} r={22} fill={color} />
    <path d="M -30 30 Q -30 -18 0 -18 Q 30 -18 30 30 Z" fill={color} />
  </g>
);

export const PriceJump: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const sp = (at: number, damping = 12, stiffness = 170) => spring({ frame: frame - Math.round(at * fps), fps, config: { damping, stiffness } });

  const price = priceAt(t);
  const prevPrice = priceAt(t - 0.25);
  const tick = price !== prevPrice ? 1 : 0;
  const rewinding = t > REWIND.a && t < REWIND.b;
  const inHook = t < REWIND.a;

  // big order state
  const bigBlocks = BLOCKS.filter((b) => !b.small && b.takeAt < 999);
  const bigTaken = bigBlocks.filter((b) => t >= b.takeAt + 0.25).length;
  const bigLeft = BIG - bigTaken;
  const curRow = bigTaken >= BIG ? 4 : bigBlocks[Math.min(bigTaken, BIG - 1)].r;
  const orderIn = sp(TWIST.start - 0.1, 13, 150);
  const orderRowY = interpolate(t, [T_CLIMBS - 0.4, T_FILLED], [ROW_Y(0), ROW_Y(4)], clamp);
  const smoothRowY = t < T_CLIMBS - 0.4 ? ROW_Y(0) : ROW_Y(0) + (ROW_Y(curRow) - ROW_Y(0)) * 0.7 + (orderRowY - ROW_Y(0)) * 0.3;
  const filled = t >= T_FILLED;
  const bigO = Math.min(1, orderIn) * interpolate(t, [PAYOFF.start + 0.4, PAYOFF.start + 0.9], [1, 0], clamp);
  const smallIn = interpolate(t, [T_SMALLW - 0.2, T_BUYS + 0.5], [0, 1], { ...clamp, easing: ease });
  const smallO = interpolate(t, [T_SMALLW - 0.2, T_SMALLW, T_BUYS + 0.6, T_BUYS + 0.8], [0, 1, 1, 0], clamp);

  // highlights
  const lastO = interpolate(t, [T_LAST - 0.1, T_LAST + 0.25, SMALL.start, SMALL.start + 0.3], [0, 1, 1, 0], clamp);
  const rowLight = (r: number) => interpolate(t, [T_SELLERS + r * 0.28, T_SELLERS + r * 0.28 + 0.25, BOOK.end + 0.3, BOOK.end + 0.7], [0, 1, 1, 0], clamp);
  const cheapO = interpolate(t, [T_CHEAPEST - 0.1, T_CHEAPEST + 0.25, SMALL.end, SMALL.end + 0.3], [0, 1, 1, 0], clamp);
  const staysO = interpolate(t, [T_STAYS - 0.1, T_STAYS + 0.2, TWIST.start + 0.2, TWIST.start + 0.5], [0, 1, 1, 0], clamp);
  const hasO = interpolate(t, [T_HAS - 0.1, T_HAS + 0.2, CLIMAX.start + 0.2, CLIMAX.start + 0.5], [0, 1, 1, 0], clamp);
  const moreO = interpolate(t, [T_MORE - 0.1, T_MORE + 0.2], [0, 1], clamp);
  const targetO = interpolate(t, [T_HUNDRED - 0.2, T_HUNDRED + 0.2], [0, 1], clamp) * interpolate(t, [T_FILLED, T_FILLED + 0.5], [1, 0], clamp);
  const pricierO = interpolate(t, [T_PAYING - 0.1, T_PAYING + 0.25, PAYOFF.start, PAYOFF.start + 0.3], [0, 1, 1, 0], clamp);
  const ranO = interpolate(t, [T_RAN - 0.2, T_RAN + 0.3], [0, 1], clamp);

  const titleOut = interpolate(t, [HOOK.end - 0.35, HOOK.end], [0, 1], clamp);
  const shake = 6 * Math.exp(-Math.max(0, t - T_NEWS) * 5) * (t > T_NEWS ? 1 : 0) + 8 * Math.exp(-Math.max(0, t - T_FILLED) * 5) * (t > T_FILLED ? 1 : 0);
  const camK = [0, HOOK.end, METER.start + 0.4, T_HUNDRED + 0.6, T_SELLERS, BOOK.end, SMALL.start + 0.6, TWIST.end, CLIMAX.start + 0.7, CLIMAX.end, PAYOFF.end];
  const zoom = interpolate(t, camK, [1.02, 1.04, 1.04, 1.1, 1.1, 1.12, 1.12, 1.12, 1.0, 1.04, 1.08], { ...clamp, easing: ease });
  const fy = interpolate(t, camK, [880, 880, 880, ROW_Y(4) + 40, ROW_Y(4) + 40, ROW_Y(0), ROW_Y(0), ROW_Y(0), 940, 940, 940], { ...clamp, easing: ease });
  const zoomedLow = interpolate(t, [T_SELLERS + 0.3, T_SELLERS + 0.7, CLIMAX.start + 0.3, CLIMAX.start + 0.7], [1, 0, 0, 1], clamp);
  const notesOn = Math.max(
    interpolate(t, [T_STAYS - 0.3, T_STAYS], [0, 1], clamp) * interpolate(t, [PAYOFF.start, PAYOFF.start + 0.3], [1, 0], clamp),
    0,
  );
  const camera = `translate(${540 - 540 * zoom + Math.sin(frame * 2.3) * shake}px, ${fy - fy * zoom + Math.cos(frame * 1.9) * shake}px) scale(${zoom})`;

  // sparkline of the last trade
  const SP = { x: 650, y: 262, w: 320, h: 110 };
  const s0 = Math.max(0, t - 9);
  let spark = "";
  for (let k = 0; k <= 60; k++) {
    const tt = s0 + ((t - s0) * k) / 60;
    const p = priceAt(tt);
    const x = SP.x + (SP.w * k) / 60;
    const y = SP.y + SP.h - ((p - 99.5) / 5) * SP.h;
    spark += `${k === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)} `;
  }
  const up = price > 100;
  const payA = sp(PAYOFF.start, 14, 160);
  const payB = sp(T_RAN - 0.2, 11, 170);

  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, #0e4a30 0%, #073020 55%, #021309 100%)", overflow: "hidden" }}>
      <Audio src={staticFile("price-jump/narration.wav")} />
      <Audio src={staticFile("price-jump/bed.wav")} volume={0.6} />
      <AbsoluteFill style={{ opacity: 0.09, backgroundImage: "repeating-linear-gradient(0deg, rgba(242,193,78,0.8) 0px, rgba(242,193,78,0.8) 2px, transparent 2px, transparent 150px)", backgroundPosition: "0 25px" }} />

      <AbsoluteFill style={{ transform: camera, transformOrigin: "0px 0px" }}>
        <svg width={1080} height={1920} style={{ position: "absolute", overflow: "visible" }}>
          {/* the line of sellers, one shelf per price */}
          {PRICES.map((p, r) => {
            const y = ROW_Y(r);
            const isCur = Math.abs(price - p) < 0.01 && t > BOOK.start;
            const light = rowLight(r);
            const empty = BLOCKS.filter((b) => b.r === r).every((b) => isTaken(b, t));
            return (
              <g key={p}>
                <rect x={60} y={y - 66} width={880} height={132} rx={24} fill={`rgba(2,20,12,${0.72})`} stroke={isCur ? GOLD : light > 0.1 ? `rgba(255,123,138,${0.4 + 0.6 * light})` : "rgba(234,246,238,0.16)"} strokeWidth={isCur ? 6 : 3} />
                <Seller x={SELLER_X} y={y + 12} color={empty ? "rgba(255,123,138,0.25)" : ROSE} bob={Math.sin(t * 3 + r) * 3 - 26 * Math.sin(Math.PI * interpolate(t, [T_SELLERS + r * 0.28, T_SELLERS + r * 0.28 + 0.4], [0, 1], clamp))} o={1} />
              </g>
            );
          })}
          {/* the share blocks each seller is offering */}
          {BLOCKS.map((b) => {
            const y = ROW_Y(b.r);
            const taken = isTaken(b, t);
            const moving = t >= b.takeAt && t < b.takeAt + 0.25;
            if (moving) {
              const p = (t - b.takeAt) / 0.25;
              const tx = b.small ? ORDER_X : ORDER_X;
              const ty = b.small ? ROW_Y(0) : smoothRowY;
              return <rect key={`${b.r}-${b.i}`} x={BLOCK_X(b.i) + (tx - BLOCK_X(b.i)) * p - 30} y={y + (ty - y) * p - 30} width={60} height={60} rx={10} fill={MINT} opacity={1 - p * 0.5} />;
            }
            if (taken) return <rect key={`${b.r}-${b.i}`} x={BLOCK_X(b.i) - 30} y={y - 30} width={60} height={60} rx={10} fill="none" stroke="rgba(234,246,238,0.18)" strokeWidth={3} strokeDasharray="8 6" />;
            return <rect key={`${b.r}-${b.i}`} x={BLOCK_X(b.i) - 30} y={y - 30} width={60} height={60} rx={10} fill={GOLD} stroke="#9a7416" strokeWidth={3} />;
          })}
          {/* climbing arrow during the climax */}
          <g opacity={pricierO}>
            <path d={`M ${ORDER_X} ${ROW_Y(0) + 40} L ${ORDER_X} ${smoothRowY + 70}`} stroke={MINT} strokeWidth={8} strokeDasharray="16 12" strokeDashoffset={-t * 60} />
          </g>
        </svg>

        {/* price labels on the left */}
        {PRICES.map((p, r) => (
          <Tag key={p} x={150} y={ROW_Y(r) - 14} color={Math.abs(price - p) < 0.01 && t > BOOK.start ? GOLD : "rgba(234,246,238,0.85)"} o={1} size={48}>{p}</Tag>
        ))}
        {PRICES.map((p, r) => (
          <Tag key={`a${p}`} x={150} y={ROW_Y(r) + 32} color="rgba(255,123,138,0.9)" o={1} size={34}>ASK</Tag>
        ))}
        <Tag x={SELLER_X + 220} y={ROW_Y(4) - 100} color={ROSE} o={interpolate(t, [HOOK.end - 0.2, HOOK.end + 0.2], [0, 1], clamp)} size={34}>{zoomedLow > 0.5 ? "SELLERS · PRICE THEY ASK" : ""}</Tag>
        <Tag x={150} y={ROW_Y(4) - 100} color={GOLD} o={targetO * zoomedLow} size={34}>TARGET ↓</Tag>
        {/* cheapest first */}
        <Tag x={780} y={ROW_Y(0) + 92} color={ROSE} o={cheapO} size={36}>↑ CHEAPEST FIRST</Tag>

        {/* small order */}
        <div style={{ position: "absolute", left: ORDER_X - 70, top: ROW_Y(0) - 52 + 260 * (1 - smallIn), width: 140, height: 104, borderRadius: 20, background: "rgba(3,24,14,0.92)", border: `5px solid ${MINT}`, opacity: smallO, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: FONT, fontWeight: 700, color: MINT }}>
          <div style={{ fontSize: 34, letterSpacing: 3 }}>BUY</div>
          <div style={{ fontSize: 44, lineHeight: 1 }}>1</div>
        </div>

        {/* big order */}
        <div style={{ position: "absolute", left: ORDER_X - 95 - 260 * (1 - Math.min(1, orderIn)), top: smoothRowY - 76, width: 190, height: 152, borderRadius: 24, background: filled ? MINT : "rgba(3,24,14,0.94)", border: `6px solid ${MINT}`, opacity: bigO, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontFamily: FONT, fontWeight: 700, color: filled ? "#042014" : MINT, boxShadow: `0 0 ${20 + 30 * tick}px rgba(125,240,168,0.6)` }}>
          <div style={{ fontSize: 34, letterSpacing: 3 }}>{filled ? "FILLED" : "BUY"}</div>
          <div style={{ fontSize: 56, lineHeight: 1 }}>{filled ? "✓" : bigLeft}</div>
          {!filled && <div style={{ fontSize: 34, letterSpacing: 2 }}>LEFT</div>}
        </div>
      </AbsoluteFill>

      {/* ---------- HUD: last trade ticker ---------- */}
      <div style={{ position: "absolute", top: 230, left: 70, width: 940, height: 170, borderRadius: 28, background: "rgba(2,18,10,0.88)", border: `4px solid ${tick ? MINT : rewinding ? ROSE : GOLD}`, opacity: 1 }}>
        <div style={{ position: "absolute", left: 30, top: 16, fontFamily: FONT, fontSize: 34, fontWeight: 700, letterSpacing: 4, color: INK }}>
          {rewinding ? "REWIND" : "EXAMPLE CO"}
          <span style={{ color: GOLD, opacity: lastO }}> · LAST TRADE</span>
        </div>
        <div style={{ position: "absolute", left: 28, top: 56, fontFamily: FONT, fontSize: 96, fontWeight: 700, lineHeight: 1, color: up ? MINT : GOLD, fontVariantNumeric: "tabular-nums", transform: `scale(${1 + 0.08 * tick})`, transformOrigin: "left center" }}>
          {price.toFixed(2)}
          <span style={{ fontSize: 50, color: MINT, opacity: up ? 1 : 0 }}> ▲</span>
          <span style={{ fontSize: 46, color: GOLD, opacity: targetO * (up ? 0 : 1) }}>→ 104</span>
        </div>
      </div>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}>
        <path d={spark} fill="none" stroke={up ? MINT : GOLD} strokeWidth={6} strokeLinejoin="round" opacity={t > HOOK.end - 0.3 || t < 0.1 ? 1 : 1} transform="translate(0 0)" />
        <line x1={SP.x} x2={SP.x + SP.w} y1={SP.y + SP.h - ((104 - 99.5) / 5) * SP.h} y2={SP.y + SP.h - ((104 - 99.5) / 5) * SP.h} stroke={GOLD} strokeWidth={3} strokeDasharray="10 8" opacity={targetO} />
      </svg>
      <div style={{ position: "absolute", top: 410, width: "100%", textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 3, color: "rgba(234,246,238,0.72)", opacity: interpolate(t, [HOOK.end - 0.2, HOOK.end + 0.2], [0, 1], clamp) * (1 - notesOn) * (1 - interpolate(t, [PAYOFF.start - 0.3, PAYOFF.start], [0, 1], clamp)) }}>
        EXAMPLE PRICES ($ OR ₹) · SIMPLIFIED
      </div>

      {/* ---------- screen-space notes under the ticker ---------- */}
      <Note y={470} color={INK} o={staysO} size={46}>SMALL BUY · PRICE STAYS PUT</Note>
      <Note y={470} color={MINT} o={moreO * interpolate(t, [CLIMAX.start + 0.2, CLIMAX.start + 0.5], [1, 0], clamp)} size={46}>ORDER WANTS 15 SHARES</Note>
      <Note y={538} color={ROSE} o={hasO} size={46}>CHEAPEST SELLER HAS 2</Note>
      <Note y={470} color={MINT} o={pricierO * (filled ? 0 : 1)} size={46}>PAYS EACH PRICIER SELLER</Note>
      <Note y={470} color={MINT} o={interpolate(t, [T_FILLED, T_FILLED + 0.2, PAYOFF.start, PAYOFF.start + 0.3], [0, 1, 1, 0], clamp)} size={46}>FILLED · LAST TRADE 104</Note>
      {/* a trade receipt flying from the cheapest shelf to the ticker */}
      {(() => {
        const p = interpolate(t, [T_LAST - 0.1, T_LAST + 0.8], [0, 1], { ...clamp, easing: ease });
        const o = interpolate(t, [T_LAST - 0.1, T_LAST + 0.05, T_LAST + 0.7, T_LAST + 0.85], [0, 1, 1, 0], clamp);
        const x = 700 + (250 - 700) * p;
        const y = ROW_Y(0) + (320 - ROW_Y(0)) * p - Math.sin(p * Math.PI) * 120;
        return <div style={{ position: "absolute", left: x - 140, top: y - 40, width: 280, height: 80, borderRadius: 16, background: GOLD, color: "#2a1d00", fontFamily: FONT, fontWeight: 700, fontSize: 40, display: "flex", alignItems: "center", justifyContent: "center", opacity: o, transform: `rotate(${-8 * Math.sin(p * Math.PI)}deg)`, boxShadow: "0 10px 30px rgba(0,0,0,0.5)" }}>TRADE @ 100</div>;
      })()}

      {/* ---------- hook title (over the ladder) ---------- */}
      <div style={{ position: "absolute", top: 448, width: "100%", textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 70, lineHeight: 1.08, letterSpacing: -1, color: "#fff", opacity: 1 - titleOut, transform: `translateY(${-30 * titleOut}px)`, textShadow: "0 6px 30px rgba(0,0,0,0.95)" }}>
        <span style={{ background: "rgba(2,18,10,0.82)", padding: "6px 22px", borderRadius: 18 }}>NO NEWS TODAY.</span>
        <br />
        <span style={{ background: "rgba(2,18,10,0.82)", padding: "6px 22px", borderRadius: 18, color: MINT }}>WHY DID IT JUMP?</span>
      </div>

      {/* ---------- payoff ---------- */}
      <div style={{ position: "absolute", top: 905, width: "100%", textAlign: "center", fontFamily: FONT }}>
        <div style={{ display: "inline-block", fontWeight: 700, fontSize: 70, letterSpacing: 1, color: "#fff", opacity: Math.min(1, payA), transform: `translateY(${24 * (1 - Math.min(1, payA))}px)`, background: "rgba(2,18,10,0.85)", padding: "6px 26px", borderRadius: 18 }}>
          NO NEWS.
        </div>
        <br />
        <div style={{ display: "inline-block", marginTop: 12, fontWeight: 700, fontSize: 70, lineHeight: 1.08, color: GOLD, opacity: Math.min(1, payB * 1.5) * ranO, transform: `scale(${0.8 + 0.2 * payB})`, background: "rgba(2,18,10,0.85)", padding: "6px 26px", borderRadius: 18 }}>
          THE CHEAP SHARES
          <br />
          RAN OUT.
        </div>
      </div>

      <SeriesTag name="Money Explained" n={3} accent={GOLD} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={GOLD} />
      <SeriesOutro name="Money Explained" next={4} accent={GOLD} />
    </AbsoluteFill>
  );
};
