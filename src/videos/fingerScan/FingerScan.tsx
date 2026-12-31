import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { HookTitle } from "../../primitives/HookTitle";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/finger-scan/timeline.json";

// Flat look (PLAYBOOK 2g test: science is 3D on odd dates, so technology is flat today).
// A giant fingertip, in side view, pressing on a capacitive sensor drawn as a row of big metal plates.
// Palette: deep indigo night, warm skin, gunmetal plates, electric lime charge. Plates hugely enlarged: SIMPLIFIED.
const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

const ACCENT = "#c6ff3d";
const BG = "#120c2a";
const SKIN = "#e7b49a";
const SKIN_DARK = "#c98d74";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e: (x: number) => number = ease) => interpolate(t, [a, Math.max(b, a + 0.01)], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

const HOOK = line("hook");
const PLATES = line("plates");
const RIDGE = line("ridge");
const VALLEY = line("valley");
const LIFT = line("lift");
const STRANGE = line("strange");
const PAYOFF = line("payoff");
const END = timeline.duration;
const T_RIDGE = at("ridge", "ridge");
const T_CHARGE = at("ridge", "charge");
const T_GAP = at("valley", "gap");
const T_LESS = at("valley", "less");
const T_FADES = at("lift", "fades");
const T_LIGHT = at("strange", "light");
const T_MEASURED = at("strange", "measured");
const LOOP = END - 0.8;
const TOUCH0 = 0.22; // the finger lands at frame ~7

// ---------- world (SVG units = pixels at zoom 1) ----------
const CHIP_Y = 1120; // top of the coating
const COAT = 10;
const X0 = 150;
const X1 = 930;
const N = 16;
const PW = (X1 - X0) / N;
const P = PW * 2; // ridge spacing: one ridge over every other plate
const A = 38; // ridge depth
const RIDGE_X = X0 + PW * 8.5; // a plate under a ridge
const VALLEY_X = X0 + PW * 7.5; // its neighbour, under a valley

// finger height offset (negative = lifted)
const fingerDY = (t: number) => {
  let d = mix(-420, 0, ramp(t, 0, TOUCH0, Easing.in(Easing.quad)));
  d = mix(d, -46, ramp(t, LIFT.start + 0.2, T_FADES + 0.3));
  d = mix(d, 0, ramp(t, STRANGE.start + 0.1, STRANGE.start + 0.8));
  d = mix(d, -420, ramp(t, LOOP, END - 0.02, Easing.out(Easing.quad)));
  return d;
};
// bottom of the skin at x (the pressed pad is flattened; ridges at x = X0 + PW/2 + k*P)
const skinY = (x: number, dy: number) => CHIP_Y - 2 + dy - A * (0.5 - 0.5 * Math.cos((2 * Math.PI * (x - (X0 + PW / 2))) / P));
// charge on a plate from its distance to the skin: closer = more (simplified C ~ 1/d)
const chargeOf = (d: number) => Math.pow(Math.max(0, Math.min(1, 1 - (d - 2) / 46)), 1.4);

// ---------- camera ----------
type Cam = { cx: number; cy: number; s: number };
const camAt = (t: number): Cam => {
  const wide: Cam = { cx: 540, cy: 900, s: 1 };
  const ridge: Cam = { cx: RIDGE_X + 25 * ramp(t, RIDGE.start, VALLEY.start, (x) => x), cy: CHIP_Y - 30, s: 2.6 + 0.4 * ramp(t, RIDGE.start, VALLEY.start, (x) => x) };
  const valley: Cam = { cx: VALLEY_X, cy: CHIP_Y - 30, s: 3.1 };
  const lift: Cam = { cx: 540, cy: CHIP_Y - 60, s: 1.9 };
  const strange: Cam = { cx: 540, cy: CHIP_Y - 40, s: 1.5 };
  const b = (a: Cam, c: Cam, k: number): Cam => ({ cx: mix(a.cx, c.cx, k), cy: mix(a.cy, c.cy, k), s: mix(a.s, c.s, k) });
  let c = b({ cx: 540, cy: 900, s: 1.0 }, { cx: 540, cy: 960, s: 1.12 }, ramp(t, 0.3, PLATES.start, (x) => x));
  c = b(c, { cx: 540, cy: 1040, s: 1.25 }, ramp(t, PLATES.start, PLATES.end));
  c = b(c, ridge, ramp(t, RIDGE.start - 0.1, T_RIDGE + 0.5));
  c = b(c, valley, ramp(t, VALLEY.start - 0.1, T_GAP));
  c = b(c, lift, ramp(t, LIFT.start - 0.1, LIFT.start + 0.7));
  c = b(c, strange, ramp(t, STRANGE.start, STRANGE.start + 0.8));
  c = b(c, wide, ramp(t, PAYOFF.start, LOOP));
  return c;
};

// the fingerprint pattern on the sensor-image panel (a generic loop pattern, our own)
const GW = 24;
const GH = 30;
const ridgeAt = (i: number, j: number) => {
  const x = (i - GW / 2 + 0.5) / (GW / 2);
  const y = (j - GH * 0.58) / (GH / 2);
  const r = Math.sqrt(x * x * 1.1 + y * y * 0.75);
  return Math.sin(r * 15 + 1.6 * Math.atan2(y, x + 0.6) * 0.5 + 0.8 * x) > 0.1;
};
const insidePad = (i: number, j: number) => {
  const x = (i - GW / 2 + 0.5) / (GW / 2);
  const y = (j - GH / 2 + 0.5) / (GH / 2);
  return x * x + y * y * (y < 0 ? 0.85 : 1.15) < 1;
};

export const FingerScan: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const dy = fingerDY(t);
  const cam = camAt(t);
  const kick = (t0: number, a: number) => (t > t0 ? a * Math.exp(-(t - t0) * 9) : 0);
  const shake = kick(TOUCH0, 14) + kick(STRANGE.start + 0.8, 6);
  const tf = `translate(${540 + Math.sin(t * 80) * shake} ${960 + Math.cos(t * 73) * shake}) scale(${cam.s}) translate(${-cam.cx} ${-cam.cy})`;

  const plates = Array.from({ length: N }, (_, k) => {
    const x = X0 + PW * (k + 0.5);
    const d = CHIP_Y - skinY(x, dy);
    return { x, d, q: chargeOf(d) };
  });
  // ridge-valley contrast, which is what makes the picture
  const contrast = Math.max(0, plates[8].q - plates[7].q);
  // the sensor image builds as the plates are read (the meter), then follows the contrast
  const reveal = t < PLATES.start ? ramp(t, TOUCH0, TOUCH0 + 0.25) : t < STRANGE.start ? ramp(t, PLATES.start + 0.3, T_LESS + 0.2, (x) => x) : 1;
  const resetHook = t > HOOK.end && t < PLATES.start + 0.3 ? 1 - ramp(t, HOOK.end, HOOK.end + 0.3) : 1;
  const dark = ramp(t, T_LIGHT - 0.2, T_LIGHT + 0.2) * (1 - ramp(t, PAYOFF.start, PAYOFF.start + 0.5));
  const touchFlash = t > TOUCH0 ? Math.exp(-(t - TOUCH0) * 5) : 0;
  const hi = (x: number, t0: number, t1: number) => (t > t0 && t < t1 ? 1 : 0);

  // finger outline: flattened pad with ridges along the bottom
  const fingerPath = () => {
    const L = 170;
    const R = 910;
    let p = `M ${L - 40} ${-300 + dy} L ${L - 40} ${CHIP_Y - 260 + dy} Q ${L - 30} ${CHIP_Y - 40 + dy} ${L} ${skinY(L, dy)} `;
    for (let x = L; x <= R; x += 4) p += `L ${x} ${skinY(x, dy)} `;
    p += `Q ${R + 30} ${CHIP_Y - 40 + dy} ${R + 40} ${CHIP_Y - 260 + dy} L ${R + 40} ${-300 + dy} Z`;
    return p;
  };

  let label = "";
  if (t >= PLATES.start + 0.4 && t < RIDGE.start) label = "THOUSANDS OF METAL PLATES";
  if (t >= T_RIDGE + 0.2 && t < VALLEY.start) label = "RIDGE CLOSE: MORE CHARGE";
  if (t >= T_GAP && t < LIFT.start) label = "AIR GAP: LESS CHARGE";
  if (t >= T_FADES - 0.1 && t < STRANGE.start) label = "LIFTED: NO PICTURE";
  if (t >= T_MEASURED && t < PAYOFF.start) label = "IT MEASURES DISTANCE";

  const panelVis = 1;
  return (
    <AbsoluteFill style={{ background: BG }}>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 62%, #2a1f5c 0%, #120c2a 62%)", opacity: 1 - 0.85 * dark }} />
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        <defs>
          <linearGradient id="skin" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor={SKIN_DARK} />
            <stop offset="0.35" stopColor={SKIN} />
            <stop offset="1" stopColor={SKIN_DARK} />
          </linearGradient>
          <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#a9b2d6" />
            <stop offset="1" stopColor="#5b6385" />
          </linearGradient>
        </defs>
        <g transform={tf}>
          {/* phone body and the sensor chip */}
          <rect x={60} y={CHIP_Y + COAT} width={960} height={900} rx={40} fill="#221a44" />
          <rect x={X0 - 20} y={CHIP_Y} width={X1 - X0 + 40} height={150} rx={14} fill="#0c0820" />
          {plates.map((p, k) => (
            <g key={k}>
              <rect x={p.x - PW / 2 + 4} y={CHIP_Y + COAT + 2} width={PW - 8} height={40} rx={4} fill="url(#metal)" />
              <rect x={p.x - PW / 2 + 4} y={CHIP_Y + COAT + 2} width={PW - 8} height={40} rx={4} fill={ACCENT} opacity={p.q * 0.95 * (t > TOUCH0 - 0.05 ? 1 : 0)} />
              {/* charge dots */}
              {Array.from({ length: Math.round(p.q * 4) }, (_, n) => (
                <circle key={n} cx={p.x - 12 + (n % 2) * 24} cy={CHIP_Y + COAT + 13 + Math.floor(n / 2) * 16} r={5} fill="#1a2a00" />
              ))}
            </g>
          ))}
          {/* thin protective coating */}
          <rect x={X0 - 20} y={CHIP_Y} width={X1 - X0 + 40} height={COAT} fill="#9fd8ff" opacity={0.35} />
          {/* distance rulers in the strange line */}
          {t > T_MEASURED - 0.1 &&
            t < PAYOFF.start + 0.3 &&
            plates.map((p, k) => (
              <line key={k} x1={p.x} x2={p.x} y1={CHIP_Y} y2={skinY(p.x, dy) + 2} stroke={ACCENT} strokeWidth={3} opacity={ramp(t, T_MEASURED - 0.1, T_MEASURED + 0.3)} />
            ))}
          {/* the finger */}
          <path d={fingerPath()} fill="url(#skin)" stroke="#8a5a48" strokeWidth={3} />
          {/* ridge lines drawn on the skin surface, to read as a fingertip */}
          {Array.from({ length: 7 }, (_, n) => (
            <path key={n} d={`M ${230 + n * 6} ${CHIP_Y - 120 - n * 70 + dy} Q 540 ${CHIP_Y - 170 - n * 70 + dy} ${850 - n * 6} ${CHIP_Y - 120 - n * 70 + dy}`} stroke="#b97c64" strokeWidth={6} fill="none" opacity={0.55} />
          ))}
          {/* nail edge, so it reads as a fingertip from the side */}
          <path d={`M 880 ${-300 + dy} Q 930 ${CHIP_Y - 520 + dy} 905 ${CHIP_Y - 420 + dy}`} stroke="#f6d9cb" strokeWidth={14} fill="none" opacity={0.6} />
          {/* ridge / valley highlights */}
          {hi(0, T_RIDGE - 0.1, VALLEY.start) > 0 && (
            <g>
              <circle cx={RIDGE_X} cy={CHIP_Y - 2} r={30 + 4 * Math.sin(t * 10)} fill="none" stroke={ACCENT} strokeWidth={4} />
              {[-14, 0, 14].map((o) => (
                <line key={o} x1={RIDGE_X + o} x2={RIDGE_X + o} y1={CHIP_Y - 1} y2={CHIP_Y + COAT + 40} stroke="#ffffff" strokeWidth={3} strokeDasharray="5 6" strokeDashoffset={-t * 60} opacity={0.9 * ramp(t, T_RIDGE, T_RIDGE + 0.3)} />
              ))}
              {Array.from({ length: 4 }, (_, n) => (
                <circle key={n} cx={RIDGE_X - 12 + (n % 2) * 24} cy={CHIP_Y + COAT + 13 + Math.floor(n / 2) * 16} r={7} fill="#ffffff" opacity={t > mix(T_RIDGE, T_CHARGE + 0.2, n / 4) ? 1 : 0} />
              ))}
            </g>
          )}
          {hi(0, T_GAP - 0.1, LIFT.start) > 0 && (
            <g>
              <rect x={VALLEY_X - 18} y={skinY(VALLEY_X, dy)} width={36} height={CHIP_Y - skinY(VALLEY_X, dy)} fill="#9fd8ff" opacity={0.25} />
              <line x1={VALLEY_X - 30} x2={VALLEY_X - 30} y1={skinY(VALLEY_X, dy)} y2={CHIP_Y} stroke="#ff7ad9" strokeWidth={4} />
              <line x1={VALLEY_X - 38} x2={VALLEY_X - 22} y1={skinY(VALLEY_X, dy)} y2={skinY(VALLEY_X, dy)} stroke="#ff7ad9" strokeWidth={4} />
              <line x1={VALLEY_X - 38} x2={VALLEY_X - 22} y1={CHIP_Y} y2={CHIP_Y} stroke="#ff7ad9" strokeWidth={4} />
            </g>
          )}
          {/* contact flash */}
          {touchFlash > 0.02 && <ellipse cx={540} cy={CHIP_Y} rx={420 + 200 * (1 - touchFlash)} ry={40 + 30 * (1 - touchFlash)} fill="none" stroke={ACCENT} strokeWidth={8} opacity={touchFlash} />}
        </g>
      </svg>

      <AbsoluteFill style={{ background: "#05030d", opacity: 0.62 * dark }} />
      {/* the sensor's picture: a screen inset, built from the plates */}
      <div style={{ position: "absolute", left: 40, top: 460, width: 360, height: 470, opacity: panelVis, zIndex: 30 }}>
        <div style={{ position: "absolute", inset: 0, background: "rgba(8,6,22,0.92)", borderRadius: 26, border: `3px solid ${contrast * reveal > 0.3 ? ACCENT : "rgba(255,255,255,0.2)"}` }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: 12, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 30, letterSpacing: 2, color: "#d8d2ff" }}>SENSOR IMAGE</div>
        <svg width={360} height={470} style={{ position: "absolute" }}>
          {Array.from({ length: GW * GH }, (_, n) => {
            const i = n % GW;
            const j = Math.floor(n / GW);
            if (!insidePad(i, j)) return null;
            const row = j / GH;
            const shown = row < reveal * 1.02 ? 1 : 0;
            const on = ridgeAt(i, j);
            const o = shown * resetHook * (on ? 0.12 + 0.88 * Math.min(1, contrast * 1.25) : 0.06);
            return <rect key={n} x={36 + i * 12} y={58 + j * 13} width={11} height={12} rx={2} fill={ACCENT} opacity={o} />;
          })}
          {reveal < 0.99 && t > PLATES.start && <rect x={24} y={58 + reveal * GH * 13} width={312} height={5} fill="#ffffff" opacity={0.8} />}
        </svg>
      </div>

      {t >= PLATES.start + 0.3 && t < VALLEY.end && (
        <div style={{ position: "absolute", top: 250, right: 56, zIndex: 40, fontFamily: FONT, fontSize: 32, fontWeight: 700, letterSpacing: 2, color: "#e6ffc0", background: "rgba(8,6,22,0.8)", padding: "8px 18px", borderRadius: 14 }}>
          PLATES ENLARGED · SIMPLIFIED
        </div>
      )}
      {dark > 0.3 && t < T_MEASURED && (
        <div style={{ position: "absolute", top: 300, width: "100%", textAlign: "center", zIndex: 40, fontFamily: FONT, fontSize: 64, fontWeight: 700, letterSpacing: 3, color: "#ffffff", opacity: dark }}>
          LIGHTS OFF. STILL WORKS.
        </div>
      )}
      {label && (
        <div style={{ position: "absolute", top: 1250, width: "100%", textAlign: "center", zIndex: 45 }}>
          <span style={{ fontFamily: FONT, fontWeight: 700, fontSize: 50, letterSpacing: 1.5, color: "#fff", background: "rgba(8,6,22,0.9)", padding: "10px 26px", borderRadius: 20, border: `3px solid ${ACCENT}` }}>{label}</span>
        </div>
      )}
      <HookTitle lines={["NO CAMERA.", "SO HOW DOES IT SEE?"]} until={HOOK.end} accent={ACCENT} top={170} />
      <SeriesTag name="How It Works" n={40} accent={ACCENT} from={HOOK.end + 0.2} until={HOOK.end + 2} />
      <Captions lines={timeline.lines} top={1440} accent={ACCENT} from={HOOK.end + 0.2} />
      <SeriesOutro name="How It Works" next={41} accent={ACCENT} />
      <Audio src={staticFile("finger-scan/narration.wav")} />
      <Audio src={staticFile("finger-scan/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
