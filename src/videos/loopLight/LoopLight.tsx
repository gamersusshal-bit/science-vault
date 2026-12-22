import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/loop-light/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

// palette: night asphalt, amber accent, teal magnetic field, copper wire
const AMBER = "#ffb020";
const TEAL = "#3de3ff";
const COPPER = "#ff8a4c";
const ASPHALT = "#23252c";
const INK = "#0b0c10";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e = ease) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

const HOOK = line("hook");
const LOOP = line("loop");
const FIELD = line("field");
const BIKE = line("bike");
const CAR = line("car");
const CALL = line("call");
const PAYOFF = line("payoff");
const END = timeline.duration;
const T_CAMERA = at("hook", "camera");
const T_CUT = at("loop", "cut");
const T_WIRE = at("loop", "wire");
const T_CURRENT = at("field", "current");
const T_MAG = at("field", "magnetic");
const T_BIKE = at("bike", "bicycle");
const T_BARELY = at("bike", "barely");
const T_STEEL = at("car", "steel");
const T_FIGHTS = at("car", "fights");
const T_CHANGE = at("car", "change");
const T_BOX = at("call", "box");
const T_CALLW = at("call", "call");
const T_WAIT = at("call", "someone's");

// world
const ROAD_L = 210;
const ROAD_R = 1080;
const MID = 620;
const CROSS_T = 330;
const CROSS_B = 640;
const STOP_Y = 700;
const LX0 = 660;
const LX1 = 940;
const LY0 = 790;
const LY1 = 1110;
const LCX = (LX0 + LX1) / 2;
const LCY = (LY0 + LY1) / 2;
const CAB = { x: 22, y: 1120, w: 176, h: 230 };

// light state: 0 red, 1 green
const green = (t: number) => {
  if (t < 0.8) return 0;
  if (t < LOOP.start + 0.6) return 1;
  if (t < T_WAIT) return 0;
  return 1;
};

// car centre y over time
const CAR_PARK = LCY + 10;
const carY = (t: number): number => {
  if (t < 2.3) return CAR_PARK + 160 * (1 - ramp(t, 0, 0.7, Easing.out(Easing.cubic)));
  if (t < CAR.start - 1.4) return CAR_PARK - 2200 * ramp(t, 2.3, LOOP.start + 1.4, Easing.in(Easing.quad));
  if (t < PAYOFF.start + 5) return mix(2250, CAR_PARK, ramp(t, CAR.start - 0.6, T_FIGHTS, Easing.out(Easing.cubic)));
  return CAR_PARK;
};
const bikeY = (t: number) => mix(2050, -300, ramp(t, BIKE.start - 0.4, CAR.start - 0.2, (x) => x));

const Car: React.FC<{ y: number; swirl: number; t: number }> = ({ y, swirl, t }) => (
  <g transform={`translate(${LCX},${y}) scale(1.25)`}>
    <rect x={-112} y={-196} width={224} height={392} rx={56} fill="#d93a3a" stroke={INK} strokeWidth={8} />
    <rect x={-92} y={-140} width={184} height={80} rx={20} fill="#1d2b3c" />
    <rect x={-88} y={70} width={176} height={60} rx={18} fill="#1d2b3c" />
    <rect x={-80} y={-50} width={160} height={110} rx={16} fill="#c22f31" />
    <circle cx={-80} cy={-186} r={12} fill="#fff6c8" />
    <circle cx={80} cy={-186} r={12} fill="#fff6c8" />
    <rect x={-98} y={184} width={34} height={12} rx={5} fill="#ff4646" />
    <rect x={64} y={184} width={34} height={12} rx={5} fill="#ff4646" />
    {swirl > 0 &&
      [-1, 1].map((s) =>
        [0, 1, 2].map((k) => (
          <ellipse key={`${s}${k}`} cx={s * 48} cy={(k - 1) * 110} rx={34} ry={44} fill="none" stroke={AMBER} strokeWidth={8} strokeDasharray="26 16" strokeDashoffset={s * t * 160} opacity={swirl} />
        )),
      )}
  </g>
);

const Bike: React.FC<{ y: number }> = ({ y }) => (
  <g transform={`translate(${LCX},${y}) scale(1.3)`}>
    <rect x={-6} y={-110} width={12} height={220} rx={6} fill={INK} />
    <rect x={-8} y={-110} width={16} height={60} rx={8} fill="#5b5f6b" />
    <rect x={-8} y={50} width={16} height={60} rx={8} fill="#5b5f6b" />
    <rect x={-52} y={-70} width={104} height={10} rx={5} fill="#9aa1b1" />
    <ellipse cx={0} cy={-6} rx={40} ry={52} fill="#2f7de1" stroke={INK} strokeWidth={6} />
    <circle cx={0} cy={-40} r={24} fill="#ffd36b" stroke={INK} strokeWidth={6} />
  </g>
);

const Signal: React.FC<{ g: number; flash: number }> = ({ g, flash }) => (
  <g>
    <rect x={150} y={330} width={24} height={330} fill="#3a3d47" />
    <rect x={40} y={300} width={140} height={360} rx={30} fill="#111318" stroke="#454a58" strokeWidth={6} />
    {[0, 1, 2].map((i) => {
      const on = (i === 0 && g === 0) || (i === 2 && g === 1);
      const col = i === 0 ? "#ff3b3b" : i === 1 ? AMBER : "#2dff8a";
      return (
        <g key={i}>
          {on && <circle cx={110} cy={365 + i * 115} r={78} fill={col} opacity={0.25 + 0.2 * flash} />}
          <circle cx={110} cy={365 + i * 115} r={46} fill={on ? col : "#2a2d35"} stroke={INK} strokeWidth={6} />
        </g>
      );
    })}
  </g>
);

const Label: React.FC<{ y: number; o: number; children: React.ReactNode; color?: string; size?: number; x?: number }> = ({ y, o, children, color = "#fff", size = 58, x = 600 }) =>
  o <= 0 ? null : (
    <text x={x} y={y} opacity={o} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={size} letterSpacing={3} fill={color} stroke={INK} strokeWidth={12} paintOrder="stroke" strokeLinejoin="round">
      {children}
    </text>
  );

const rr = (pad: number) => `M${LX0 - pad + 30} ${LY0 - pad} H${LX1 + pad - 30} Q${LX1 + pad} ${LY0 - pad} ${LX1 + pad} ${LY0 - pad + 30} V${LY1 + pad - 30} Q${LX1 + pad} ${LY1 + pad} ${LX1 + pad - 30} ${LY1 + pad} H${LX0 - pad + 30} Q${LX0 - pad} ${LY1 + pad} ${LX0 - pad} ${LY1 + pad - 30} V${LY0 - pad + 30} Q${LX0 - pad} ${LY0 - pad} ${LX0 - pad + 30} ${LY0 - pad} Z`;

export const LoopLight: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const g = green(t);
  const flipFlash = Math.max(t > 0.8 ? Math.max(0, 1 - (t - 0.8) / 0.5) : 0, t > T_WAIT ? Math.max(0, 1 - (t - T_WAIT) / 0.5) : 0);
  const xray = ramp(t, T_CUT - 0.1, T_WIRE + 0.2) * (1 - ramp(t, PAYOFF.start, PAYOFF.start + 0.6));
  const cutO = ramp(t, T_CUT - 0.3, T_CUT + 0.1);
  const current = ramp(t, T_CURRENT - 0.1, T_CURRENT + 0.3) * (1 - ramp(t, PAYOFF.start, PAYOFF.start + 0.6));
  const fieldO = ramp(t, T_MAG - 0.2, T_MAG + 0.5) * (1 - ramp(t, PAYOFF.start, PAYOFF.start + 0.6));
  const carOn = ramp(t, T_FIGHTS - 0.15, T_FIGHTS + 0.2);
  const swirl = carOn * (1 - ramp(t, PAYOFF.start, PAYOFF.start + 0.6));
  const squeeze = carOn; // field pushed out of the car's metal
  const by = bikeY(t);
  const bikeNear = Math.max(0, 1 - Math.abs(by - LCY) / 260) * ramp(t, BIKE.start - 0.4, BIKE.start);
  // detector reading: 0 calm, small wobble for the bike, big swing for the car
  const reading = 0.9 * (1 - ramp(t, 2.3, 2.9)) + 0.08 * bikeNear + 0.9 * ramp(t, T_FIGHTS, T_CHANGE + 0.2) * (1 - ramp(t, PAYOFF.start + 0.3, PAYOFF.start + 0.9));
  const needle = -60 + 120 * reading;
  const pulse = ramp(t, T_BOX - 0.2, T_CALLW + 0.1, (x) => x); // call travelling to the box
  const pulse2 = ramp(t, T_CALLW + 0.2, T_WAIT, (x) => x); // box to the light
  const callFlash = t > T_CALLW ? Math.max(0, 1 - (t - T_CALLW) / 0.6) : 0;
  const zoom = 1 + 0.08 * ramp(t, T_CUT, T_WIRE + 0.4) * (1 - ramp(t, CALL.start, CALL.start + 0.6)) + 0.05 * Math.max(0, 1 - Math.abs(t - T_FIGHTS) / 0.35);
  const lab = (a: number, b: number) => ramp(t, a, a + 0.25) * (1 - ramp(t, b - 0.25, b));
  const cy = carY(t);
  const dash = t * 220;
  const cable = `M${LX0} ${LY1 - 20} L${MID + 20} ${LY1 - 20} L${MID + 20} ${1300} L${CAB.x + CAB.w} ${1300}`;
  const cable2 = `M${CAB.x + 88} ${CAB.y} L${CAB.x + 88} 900 L${110} 860`;

  return (
    <AbsoluteFill style={{ background: "#14161c" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute" }}>
        <defs>
          <pattern id="lasph" width="40" height="40" patternUnits="userSpaceOnUse">
            <rect width="40" height="40" fill={ASPHALT} />
            <circle cx="8" cy="12" r="2" fill="#30333b" />
            <circle cx="28" cy="30" r="2.5" fill="#1c1e24" />
            <circle cx="33" cy="6" r="1.5" fill="#363944" />
          </pattern>
          <linearGradient id="lcap" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={INK} stopOpacity={0} />
            <stop offset="0.3" stopColor={INK} stopOpacity={0.7} />
            <stop offset="0.7" stopColor={INK} stopOpacity={0.7} />
            <stop offset="1" stopColor={INK} stopOpacity={0} />
          </linearGradient>
          <radialGradient id="lstreet" cx="0.5" cy="0.4" r="0.7">
            <stop offset="0" stopColor="#ffcf7a" stopOpacity={0.16} />
            <stop offset="1" stopColor="#ffcf7a" stopOpacity={0} />
          </radialGradient>
        </defs>
        <g transform={`translate(${LCX},${LCY}) scale(${zoom}) translate(${-LCX},${-LCY})`}>
          {/* sidewalk and road */}
          <rect width={1080} height={1920} fill="#2f3a2f" />
          <rect x={0} width={ROAD_L} height={1920} fill="#5a5d66" />
          {Array.from({ length: 20 }).map((_, i) => (
            <rect key={i} x={0} y={i * 100} width={ROAD_L} height={4} fill="#4a4d55" />
          ))}
          <rect x={ROAD_L} width={ROAD_R - ROAD_L} height={1920} fill="url(#lasph)" />
          <rect x={ROAD_L} y={CROSS_T} width={ROAD_R - ROAD_L} height={CROSS_B - CROSS_T} fill="url(#lasph)" />
          <rect x={ROAD_L - 12} width={12} height={1920} fill="#9a9da6" />
          {/* lane markings */}
          {Array.from({ length: 14 }).map((_, i) => (
            <rect key={i} x={MID - 6} y={STOP_Y + 40 + i * 140} width={12} height={80} fill="#f3d36a" />
          ))}
          <rect x={MID} y={STOP_Y} width={ROAD_R - MID} height={22} fill="#f2f2f2" />
          {Array.from({ length: 6 }).map((_, i) => (
            <rect key={i} x={ROAD_L + 30 + i * 140} y={CROSS_T + 20} width={90} height={CROSS_B - CROSS_T - 40} fill="#e9e9e9" opacity={0.0} />
          ))}
          {Array.from({ length: 8 }).map((_, i) => (
            <rect key={i} x={ROAD_L + 20 + i * 110} y={STOP_Y - 80} width={70} height={50} fill="#e6e6e6" opacity={0.8} />
          ))}
          <rect width={1080} height={1920} fill="url(#lstreet)" />
          {/* the saw cut */}
          <path d={rr(0)} fill="none" stroke="#0e0f12" strokeWidth={14} opacity={cutO} />
          {/* x-ray: road goes see-through, copper wire inside */}
          {xray > 0 && (
            <g opacity={xray}>
              <path d={rr(0)} fill="none" stroke="#000" strokeWidth={40} opacity={0.5} />
              {[-8, 0, 8].map((p) => (
                <path key={p} d={rr(p)} fill="none" stroke={COPPER} strokeWidth={5} />
              ))}
              <path d={cable} fill="none" stroke={COPPER} strokeWidth={7} />
              {current > 0 && (
                <g opacity={current}>
                  <path d={rr(0)} fill="none" stroke="#fff3c8" strokeWidth={6} strokeDasharray="18 46" strokeDashoffset={-dash} />
                </g>
              )}
            </g>
          )}
          {/* magnetic field halos */}
          {fieldO > 0 &&
            [0, 1, 2, 3, 4, 5].map((k) => {
              const ph = ((t * 0.8 + k / 6) % 1);
              const pad = 20 + ph * 300 * (1 - 0.6 * squeeze) + 12 * bikeNear * Math.sin(t * 30 + k);
              return <path key={k} d={rr(pad)} fill="none" stroke={TEAL} strokeWidth={16 - ph * 10} opacity={fieldO * (1 - ph) * (1 - 0.45 * squeeze)} />;
            })}
          {fieldO > 0 &&
            Array.from({ length: 22 }).map((_, i) => {
              const ph = (t * 0.5 + i / 22) % 1;
              const side = i % 4;
              const u = ((i * 0.37) % 1);
              const pad = 10 + ph * 260 * (1 - 0.6 * squeeze);
              const x = side === 0 ? mix(LX0, LX1, u) : side === 1 ? LX1 + pad : side === 2 ? mix(LX0, LX1, u) : LX0 - pad;
              const y = side === 0 ? LY0 - pad : side === 1 ? mix(LY0, LY1, u) : side === 2 ? LY1 + pad : mix(LY0, LY1, u);
              return <circle key={i} cx={x} cy={y} r={7} fill="#c8f7ff" opacity={fieldO * (1 - ph)} />;
            })}
          {fieldO > 0 && <path d={rr(-30)} fill={TEAL} opacity={fieldO * 0.12 * (1 - 0.7 * squeeze)} />}
          {t > T_FIGHTS && t < T_FIGHTS + 0.8 && <path d={rr(0)} fill="none" stroke="#fff3c8" strokeWidth={26} opacity={1 - (t - T_FIGHTS) / 0.8} />}
          {/* bike */}
          {t > BIKE.start - 0.5 && t < CAR.start && <Bike y={by} />}
          {/* car */}
          {cy < 2200 && cy > -400 && <Car y={cy} swirl={swirl} t={t} />}
        </g>
        {/* call pulses (drawn without zoom so they stay on the cable) */}
        {t > T_BOX - 0.2 && t < T_CALLW + 0.15 && <PulseDot path={cable} k={pulse} />}
        {t > T_CALLW + 0.2 && t < T_WAIT + 0.1 && <PulseDot path={cable2} k={pulse2} />}
        {/* controller box with its detector needle */}
        <g>
          <rect x={CAB.x} y={CAB.y} width={CAB.w} height={CAB.h} rx={14} fill="#8b929e" stroke={INK} strokeWidth={6} />
          <rect x={CAB.x + 14} y={CAB.y + 16} width={CAB.w - 28} height={130} rx={10} fill="#10131a" />
          <path d={`M${CAB.x + 28} ${CAB.y + 125} A 60 60 0 0 1 ${CAB.x + CAB.w - 28} ${CAB.y + 125}`} fill="none" stroke="#3b4150" strokeWidth={6} />
          <line x1={CAB.x + CAB.w / 2} y1={CAB.y + 125} x2={CAB.x + CAB.w / 2 + Math.sin((needle * Math.PI) / 180) * 68} y2={CAB.y + 125 - Math.cos((needle * Math.PI) / 180) * 68} stroke={reading > 0.5 ? AMBER : TEAL} strokeWidth={9} strokeLinecap="round" />
          <circle cx={CAB.x + CAB.w / 2} cy={CAB.y + 190} r={20} fill={callFlash > 0 || (t > T_CALLW && t < PAYOFF.start) ? AMBER : "#3b4150"} />
          {callFlash > 0 && <rect x={CAB.x - 10} y={CAB.y - 10} width={CAB.w + 20} height={CAB.h + 20} rx={20} fill="none" stroke={AMBER} strokeWidth={10} opacity={callFlash} />}
        </g>
        <g transform="translate(0,90) scale(1.05)"><Signal g={g} flash={flipFlash} /></g>
        <Label y={1272} x={620} o={lab(T_CUT - 0.2, FIELD.start - 0.1)} color={COPPER}>LOOP OF WIRE</Label>
        <Label y={1272} x={620} o={lab(T_MAG - 0.1, BIKE.start)} color={TEAL}>MAGNETIC FIELD</Label>
        <Label y={1272} x={620} o={lab(T_BARELY - 0.1, CAR.start)}>BARELY NOTICED</Label>
        <Label y={1272} x={620} o={lab(T_FIGHTS + 0.1, CALL.start)} color={AMBER}>STEEL FIGHTS IT</Label>
        <Label y={1272} x={620} o={lab(T_CALLW - 0.1, PAYOFF.start)} color={AMBER}>CAR WAITING</Label>
        <rect y={1380} width={1080} height={280} fill="url(#lcap)" />
      </svg>
      <SeriesTag name="How It Works" n={32} accent={AMBER} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={AMBER} />
      <SeriesOutro name="How It Works" next={33} accent={AMBER} />
      <Audio src={staticFile("loop-light/narration.wav")} />
      <Audio src={staticFile("loop-light/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};

// a bright dot k (0..1) of the way along a polyline path given as "M x y L x y ..."
const PulseDot: React.FC<{ path: string; k: number }> = ({ path, k }) => {
  const nums = path.match(/-?\d+(\.\d+)?/g)!.map(Number);
  const pts: [number, number][] = [];
  for (let i = 0; i < nums.length; i += 2) pts.push([nums[i], nums[i + 1]]);
  const segs = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const total = segs.reduce((a, b) => a + b, 0);
  let d = k * total;
  let i = 0;
  while (i < segs.length - 1 && d > segs[i]) {
    d -= segs[i];
    i++;
  }
  const u = segs[i] ? d / segs[i] : 0;
  const x = mix(pts[i][0], pts[i + 1][0], u);
  const y = mix(pts[i][1], pts[i + 1][1], u);
  return (
    <g>
      <path d={path} fill="none" stroke={AMBER} strokeWidth={6} opacity={0.5} />
      <circle cx={x} cy={y} r={34} fill={AMBER} opacity={0.35} />
      <circle cx={x} cy={y} r={18} fill="#fff1c4" />
    </g>
  );
};
