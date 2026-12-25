import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { HookTitle } from "../../primitives/HookTitle";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/barcode-beep/timeline.json";

// Flat look. Palette: night checkout (ink navy), royal-blue box with a white label, laser red accent, beep green.
const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

const RED = "#ff3b4e";
const GREEN = "#3dff8a";
const BLUE = "#3b5bff";
const AMBER = "#ffc94d";
const INK = "#0f1220";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e: (x: number) => number = ease) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

const HOOK = line("hook");
const SWEEP = line("sweep");
const FLICK = line("flicker");
const WIDTHS = line("widths");
const TRICK = line("trick");
const SMUDGE = line("smudge");
const PAYOFF = line("payoff");
const END = timeline.duration;
const T_LASER = at("sweep", "laser");
const T_THIRTEEN = at("sweep", "thirteen");
const T_BLACK = at("flicker", "black");
const T_WHITE = at("flicker", "white");
const T_FLICKERW = at("widths", "flicker");
const T_MEASURES = at("widths", "measures");
const T_LAST = at("trick", "last");
const T_CHECK = at("trick", "check");
const T_TWELVE = at("trick", "twelve");
const T_SMUDGE = at("smudge", "smudge");
const T_SUM = at("smudge", "sum");
const T_MATCH = at("smudge", "match");
const T_NOBEEP = at("smudge", "no");
const T_EVERY = at("payoff", "every");
const T_BEEP2 = at("payoff", "beep");

// ---------- a real EAN-13 pattern (GS1's worked example number, check digit 3) ----------
const DIGITS = "6291041500213".split("").map(Number);
const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const R = L.map((c) => c.split("").map((b) => (b === "0" ? "1" : "0")).join(""));
const G = R.map((c) => c.split("").reverse().join(""));
const PARITY = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];
const MODULES = (() => {
  let s = "101";
  for (let i = 1; i <= 6; i++) s += (PARITY[DIGITS[0]][i - 1] === "L" ? L : G)[DIGITS[i]];
  s += "01010";
  for (let i = 7; i <= 12; i++) s += R[DIGITS[i]];
  return s + "101";
})();
const MW = 8; // px per module
const BX = 160; // left edge of the bars
const BAR_TOP = 650;
const BAR_BOT = 1010;
const LASER_Y = 830;
const isGuard = (m: number) => m < 3 || (m >= 45 && m < 50) || m >= 92;
// x centre of digit i (1..12 sit over their 7 modules; digit 0 sits left of the bars)
const digitX = (i: number) => (i === 0 ? BX - 22 : BX + MW * (i <= 6 ? 3 + (i - 1) * 7 + 3.5 : 50 + (i - 7) * 7 + 3.5));
const xToDigit = (x: number) => {
  const m = (x - BX) / MW;
  if (m < 3) return 0;
  if (m < 45) return Math.min(6, 1 + Math.floor((m - 3) / 7));
  if (m < 50) return 6;
  return Math.min(12, 7 + Math.floor((m - 50) / 7));
};
const SMUDGE_DIGIT = 4;
const SMUDGE_X = digitX(SMUDGE_DIGIT);

// ---------- the story ----------
// laser dot x: fast slash at the start, a slow read during "sweep", slow-motion close-up, re-reads later
const BX_END = BX + 95 * MW;
const dotX = (t: number): number | null => {
  if (t < 0.32) return mix(60, 1020, ramp(t, 0.02, 0.3, (x) => x));
  if (t < HOOK.end + 0.25) {
    const ph = ((t - 0.32) / 0.55) % 2;
    return mix(60, 1020, ph < 1 ? ph : 2 - ph);
  }
  if (t >= T_LASER - 0.05 && t < FLICK.start) return mix(100, BX_END + 40, ramp(t, T_LASER - 0.05, SWEEP.end, (x) => x));
  if (t >= FLICK.start && t < WIDTHS.start) return mix(BX + 22 * MW, BX + 44 * MW, ramp(t, FLICK.start, FLICK.end, (x) => x));
  if (t >= WIDTHS.start && t < WIDTHS.end + 0.2) return mix(100, BX_END + 40, ramp(t, WIDTHS.start, WIDTHS.end, (x) => x));
  if (t >= T_SUM - 0.6 && t < T_MATCH) return mix(100, BX_END + 40, ramp(t, T_SUM - 0.6, T_MATCH - 0.05, (x) => x));
  if (t >= T_EVERY && t < T_BEEP2) return mix(100, BX_END + 40, ramp(t, T_EVERY, T_BEEP2 - 0.05, (x) => x));
  return null;
};

type SlotState = "empty" | "read" | "wrong" | "good" | "bad" | "check";
const slots = (t: number): SlotState[] => {
  const out: SlotState[] = Array(13).fill("empty");
  if (t < 0.35 || t >= END - 0.6) return out.map(() => "good");
  if (t < T_LASER) return out.map(() => (t < HOOK.end + 0.2 ? "good" : "empty"));
  const dx = dotX(t);
  if (t < WIDTHS.start) {
    // first read, slow: digits appear as the dot passes them
    const upTo = dx === null ? 12 : xToDigit(dx) - (dx < BX ? 1 : 0);
    for (let i = 0; i <= Math.min(12, upTo); i++) out[i] = "read";
    if (t > SWEEP.end) out.fill("read");
    return out;
  }
  if (t < TRICK.start) return out.map(() => "read");
  if (t < SMUDGE.start) {
    out.fill("read");
    if (t > T_LAST) out[12] = "check";
    if (t > T_TWELVE + 0.4) out.fill("good");
    return out;
  }
  if (t < PAYOFF.start) {
    out.fill("read");
    if (t > T_SUM - 0.6 && dx !== null && dx > SMUDGE_X) out[SMUDGE_DIGIT] = "wrong";
    if (t >= T_MATCH - 0.05 || (dx === null && t > T_SUM)) {
      out[SMUDGE_DIGIT] = "wrong";
      out[12] = "bad";
    }
    return out;
  }
  out.fill(t > T_BEEP2 - 0.05 ? "good" : "read");
  return out;
};

const DigitSlots: React.FC<{ t: number }> = ({ t }) => {
  const on = ramp(t, SWEEP.start, SWEEP.start + 0.3);
  if (on <= 0) return null;
  const s = slots(t);
  const conv = ramp(t, T_LAST, T_TWELVE + 0.3, (x) => x);
  return (
    <div style={{ position: "absolute", top: 240, left: 0, width: 1080, opacity: on, zIndex: 40, fontFamily: FONT }}>
      {conv > 0 && conv < 1 &&
        Array.from({ length: 12 }, (_, i) => {
          const k = Math.max(0, Math.min(1, conv * 1.6 - i * 0.05));
          const x0 = 1080 / 2 - (13 * 66 + 12 * 8) / 2 + i * 74 + 33;
          const x1 = 1080 / 2 - (13 * 66 + 12 * 8) / 2 + 12 * 74 + 33;
          const x = mix(x0, x1, k);
          const y = 46 + 130 * Math.sin(k * Math.PI);
          return k > 0 && k < 1 ? <div key={i} style={{ position: "absolute", left: x - 16, top: y - 16, width: 32, height: 32, borderRadius: 16, background: AMBER, boxShadow: `0 0 18px ${AMBER}`, color: INK, fontSize: 22, fontWeight: 700, textAlign: "center", lineHeight: "32px" }}>{DIGITS[i]}</div> : null;
        })}
      <div style={{ display: "flex", justifyContent: "center", gap: 8 }}>
        {s.map((st, i) => {
          const shown = st !== "empty";
          const digit = st === "wrong" ? 8 : DIGITS[i];
          const color = st === "good" ? GREEN : st === "wrong" || st === "bad" ? RED : st === "check" ? AMBER : "#ffffff";
          const glow = i < 12 ? conv * Math.max(0, Math.min(1, conv * 13 - i)) : 0;
          return (
            <div key={i} style={{ width: 66, height: 92, borderRadius: 14, background: i === 12 ? "rgba(255,201,77,0.16)" : "rgba(10,12,22,0.8)", border: `4px solid ${glow > 0.2 ? AMBER : color}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 56, fontWeight: 700, color, boxShadow: glow > 0.2 ? `0 0 24px ${AMBER}` : "none" }}>
              {i === 12 && st === "bad" ? "✗" : shown ? digit : ""}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ---------- drawing ----------
const Box: React.FC<{ t: number; smudge: number }> = ({ t, smudge }) => {
  const bars: React.ReactNode[] = [];
  for (let m = 0; m < 95; m++) {
    if (MODULES[m] !== "1") continue;
    bars.push(<rect key={m} x={BX + m * MW} y={BAR_TOP} width={MW + 0.3} height={(isGuard(m) ? BAR_BOT + 30 : BAR_BOT) - BAR_TOP} fill="#0a0a0f" />);
  }
  return (
    <g>
      {/* the box */}
      <rect x={96} y={380} width={888} height={930} rx={36} fill={BLUE} />
      <rect x={96} y={380} width={888} height={70} rx={30} fill="#2f49d6" />
      <circle cx={830} cy={520} r={70} fill="#ffc94d" opacity={0.9} />
      <circle cx={760} cy={470} r={28} fill="#ffc94d" opacity={0.6} />
      <text x={150} y={545} fontFamily={FONT} fontWeight={700} fontSize={84} fill="#ffffff" letterSpacing={2} opacity={t < 3 ? ramp(t, HOOK.end, HOOK.end + 0.3) : 1}>OAT RINGS</text>
      {/* label */}
      <rect x={124} y={600} width={832} height={530} rx={22} fill="#fbfbf7" />
      {bars}
      <text x={digitX(0)} y={1090} fontFamily={FONT} fontWeight={700} fontSize={44} fill="#0a0a0f" textAnchor="middle">{DIGITS[0]}</text>
      {DIGITS.slice(1).map((d, i) => (
        <text key={i} x={digitX(i + 1)} y={1090} fontFamily={FONT} fontWeight={700} fontSize={44} fill="#0a0a0f" textAnchor="middle">{d}</text>
      ))}
      {/* a greasy thumb smudge over one digit's bars */}
      {smudge > 0 && (
        <g opacity={smudge}>
          <ellipse cx={SMUDGE_X + 6} cy={840} rx={58 * smudge} ry={120 * smudge} fill="#8a5a2b" opacity={0.75} />
          {[0, 1, 2, 3, 4].map((k) => (
            <ellipse key={k} cx={SMUDGE_X + 6} cy={840} rx={(14 + k * 10) * smudge} ry={(30 + k * 20) * smudge} fill="none" stroke="#5c3a19" strokeWidth={4} opacity={0.55} />
          ))}
        </g>
      )}
      {t > PAYOFF.start - 0.3 && t < T_EVERY + 0.4 && (
        <rect x={mix(-120, 1100, ramp(t, PAYOFF.start - 0.3, T_EVERY + 0.35, (x) => x))} y={600} width={150} height={530} rx={30} fill="#e9eef5" opacity={0.92} transform={`rotate(-8 540 860)`} />
      )}
      {/* tiny motion: a shine sliding across the box */}
      <rect x={-200 + ((t * 180) % 1600)} y={380} width={60} height={930} fill="#ffffff" opacity={0.05} transform="skewX(-12)" />
    </g>
  );
};

// over white (dot on a gap) the light bounces back; over black it is swallowed
const onWhite = (x: number) => {
  const m = Math.floor((x - BX) / MW);
  if (m < 0 || m >= 95) return true;
  return MODULES[m] === "0";
};

const Laser: React.FC<{ t: number; zoom: number; color: string }> = ({ t, zoom, color }) => {
  const dx = dotX(t);
  if (dx === null) return null;
  const white = onWhite(dx);
  const near = ramp(t, T_WHITE - 0.1, T_WHITE + 0.2);
  const bounce = white ? 1 : 0.15;
  return (
    <g>
      {/* the scan line it has drawn so far */}
      <line x1={40} y1={LASER_Y} x2={dx} y2={LASER_Y} stroke={color} strokeWidth={zoom > 1.5 ? 5 : 7} opacity={0.75} />
      <circle cx={dx} cy={LASER_Y} r={white ? 18 : 11} fill={color} opacity={white ? 1 : 0.7} />
      <circle cx={dx} cy={LASER_Y} r={white ? 50 : 22} fill={color} opacity={0.35 * bounce} />
      {/* reflected light, shown in the close-up */}
      {zoom > 1.5 &&
        [-0.7, -0.25, 0.25, 0.7].map((a, i) => {
          const len = (90 + 40 * Math.sin(t * 20 + i)) * bounce * Math.max(near, ramp(t, T_BLACK, T_BLACK + 0.3) * 0.6);
          return <line key={i} x1={dx} y1={LASER_Y} x2={dx + Math.sin(a) * len * 0.9} y2={LASER_Y - Math.cos(a) * len * 0.9} stroke={color} strokeWidth={4} strokeLinecap="round" opacity={0.85 * bounce} />;
        })}
    </g>
  );
};

// the flicker the sensor sees, as a square wave over the bars
const Wave: React.FC<{ t: number }> = ({ t }) => {
  const show = ramp(t, T_FLICKERW - 0.1, T_FLICKERW + 0.2) * (1 - ramp(t, WIDTHS.end + 0.1, TRICK.start + 0.2));
  if (show <= 0) return null;
  const dx = dotX(t) ?? BX_END + 40;
  const hi = LASER_Y - 70;
  const lo = LASER_Y + 70;
  let d = `M 100 ${hi}`;
  for (let m = 0; m < 95; m++) {
    const x0 = BX + m * MW;
    if (x0 > dx) break;
    const y = MODULES[m] === "1" ? lo : hi;
    d += ` L ${x0} ${y} L ${Math.min(dx, x0 + MW)} ${y}`;
  }
  if (dx > BX_END) d += ` L ${dx} ${hi}`;
  const widthsOn = ramp(t, T_MEASURES, T_MEASURES + 0.3);
  return (
    <g opacity={show}>
      <path d={d} fill="none" stroke="#0a0a0f" strokeWidth={16} strokeLinejoin="round" />
      <path d={d} fill="none" stroke={RED} strokeWidth={8} strokeLinejoin="round" />
      {/* width brackets under a few bars */}
      {widthsOn > 0 &&
        [4, 11, 18, 25, 33, 52, 60, 67, 75, 84].map((m, i) => {
          let w = 1;
          while (m + w < 95 && MODULES[m + w] === MODULES[m]) w++;
          const x0 = BX + m * MW;
          if (x0 + w * MW > dx) return null;
          return <rect key={i} x={x0} y={lo + 22} width={w * MW} height={12} rx={4} fill={AMBER} opacity={widthsOn} />;
        })}
    </g>
  );
};

const Belt: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <rect x={0} y={1330} width={1080} height={590} fill="#191c2b" />
    {Array.from({ length: 14 }, (_, i) => {
      const x = ((i * 120 - t * 260) % 1680 + 1680) % 1680 - 300;
      return <rect key={i} x={x} y={1340} width={60} height={580} fill="#1f2335" transform={`skewX(-20)`} />;
    })}
    <rect x={0} y={1326} width={1080} height={10} fill="#2c3148" />
  </g>
);

const Label: React.FC<{ t: number }> = ({ t }) => {
  let text = "";
  let color = "#ffffff";
  if (t >= T_BLACK && t < T_WHITE) text = "BLACK: LIGHT SWALLOWED";
  if (t >= T_WHITE && t < WIDTHS.start) { text = "WHITE: LIGHT BOUNCES BACK"; color = RED; }
  if (t >= T_MEASURES && t < TRICK.start) { text = "WIDTHS BECOME DIGITS"; color = AMBER; }
  if (t >= T_CHECK && t < SMUDGE.start) { text = "LAST DIGIT = CHECK"; color = AMBER; }
  if (t >= T_NOBEEP - 0.05 && t < PAYOFF.start) { text = "SUM WRONG: NO BEEP"; color = RED; }
  if (!text) return null;
  return (
    <div style={{ position: "absolute", top: 1250, width: "100%", textAlign: "center", zIndex: 45 }}>
      <span style={{ fontFamily: FONT, fontWeight: 700, fontSize: 58, letterSpacing: 3, color, background: "rgba(8,10,18,0.84)", padding: "10px 32px", borderRadius: 20 }}>{text}</span>
    </div>
  );
};

export const BarcodeBeep: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // the box slides in at the start; at the end it leaves and a new one slides in (loop to frame 0)
  const slideIn = 180 * (1 - ramp(t, 0, 0.22, Easing.out(Easing.cubic)));
  const leave = -1300 * ramp(t, END - 1.0, END - 0.55, Easing.in(Easing.cubic));
  const enter = t > END - 0.55 ? mix(900, 200, ramp(t, END - 0.55, END, Easing.out(Easing.cubic))) : 0;
  const shake = t > T_NOBEEP && t < T_NOBEEP + 0.7 ? Math.sin((t - T_NOBEEP) * 45) * 22 * Math.exp(-(t - T_NOBEEP) * 4) : 0;
  const boxX = t > END - 0.55 ? enter : slideIn + leave + shake;

  // close-up on the bars during "flicker"
  const zoom = 1 + 2.4 * ramp(t, FLICK.start - 0.25, FLICK.start + 0.35) * (1 - ramp(t, WIDTHS.start - 0.25, WIDTHS.start + 0.25));
  const zx = mix(BX + 30 * MW, BX + 40 * MW, ramp(t, FLICK.start, FLICK.end, (x) => x));
  const drift = 1 + 0.12 * ramp(t, WIDTHS.start + 0.3, SMUDGE.end, (x) => x) * (1 - ramp(t, PAYOFF.start, PAYOFF.start + 0.6));
  const smudge = ramp(t, T_SMUDGE - 0.05, T_SMUDGE + 0.45, Easing.out(Easing.back(1.6))) * (1 - ramp(t, PAYOFF.start - 0.2, T_EVERY + 0.1));

  const beepAt = (c: number) => Math.max(0, 1 - Math.abs(t - c - 0.08) / 0.22);
  const green = Math.max(beepAt(0.25), beepAt(T_BEEP2), t > END - 0.1 ? beepAt(END + 0.3 - 0.4) : 0);
  const redFlash = Math.max(0, 1 - Math.abs(t - T_NOBEEP - 0.1) / 0.3);
  const laserColor = RED;

  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, #1b2033 0%, ${INK} 70%)` }}>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <Belt t={t} />
        <g transform={`translate(${zx} ${LASER_Y}) scale(${zoom * drift}) translate(${-zx} ${-LASER_Y})`}>
          <g transform={`translate(${boxX} 0)`}>
            <Box t={t} smudge={smudge} />
            <Wave t={t} />
          </g>
          <Laser t={t} zoom={zoom} color={laserColor} />
        </g>
        {/* scanner glow strip along the bottom of the frame where the beam comes from */}
        <rect x={0} y={1322} width={1080} height={8} fill={green > 0.05 ? GREEN : redFlash > 0.05 ? RED : "#ff3b4e"} opacity={0.6 + 0.4 * Math.max(green, redFlash)} />
      </svg>
      <AbsoluteFill style={{ boxShadow: `inset 0 0 160px 40px ${GREEN}`, opacity: green * 0.9 }} />
      <AbsoluteFill style={{ boxShadow: `inset 0 0 160px 40px ${RED}`, opacity: redFlash * 0.9 }} />
      <DigitSlots t={t} />
      <Label t={t} />
      <HookTitle lines={["BEEP.", "HOW DID IT READ", "THESE STRIPES?"]} until={HOOK.end} accent={RED} />
      <SeriesTag name="How It Works" n={35} accent={RED} from={HOOK.end + 0.2} until={HOOK.end + 2} />
      <Captions lines={timeline.lines} top={1440} accent={RED} from={HOOK.end + 0.2} />
      <SeriesOutro name="How It Works" next={36} accent={RED} />
      <Audio src={staticFile("barcode-beep/narration.wav")} />
      <Audio src={staticFile("barcode-beep/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
