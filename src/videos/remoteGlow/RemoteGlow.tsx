import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Captions, Line } from "../../primitives/Captions";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/remote-glow/timeline.json";

const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const wordStart = (id: string, w: string, nth = 0) => line(id).words.filter((x) => norm(x.text).startsWith(w))[nth].start;

// palette: plum night room, infrared magenta, lamp amber, cool screen white
const IR = "#ff4fb0";
const IR_SOFT = "rgba(255,79,176,0.35)";
const AMBER = "#ffb347";
const SCREEN = "#e9f2ff";
const PLUM = "#1a0f24";
const GREEN = "#7dffa8";
const RED = "#ff5d5d";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);

const HOOK = line("hook");
const METER = line("meter");
const INFRA = line("infra");
const CAMERA = line("camera");
const SUNL = line("sun");
const BEAT = line("beat");
const PAYOFF = line("payoff");
const T_FLASH = wordStart("hook", "flashing");
const T_CANT = wordStart("hook", "can't");
const T_THIRTY = wordStart("meter", "thirty");
const T_FAST = wordStart("meter", "fast");
const T_INFRA = wordStart("infra", "infrared");
const T_PAST = wordStart("infra", "past");
const T_EYES = wordStart("infra", "eyes");
const T_SILICON = wordStart("camera", "silicon");
const T_CATCHES = wordStart("camera", "catches");
const T_GLOWS = wordStart("camera", "glows");
const T_SUNLIGHT = wordStart("sun", "sunlight");
const T_LAMPS = wordStart("sun", "lamps");
const T_STEADY = wordStart("sun", "steady");
const T_DROWN = wordStart("sun", "drown");
const T_RHYTHM = wordStart("beat", "rhythm");
const T_LISTENS = wordStart("beat", "listens");
const T_DOESNT = wordStart("payoff", "doesn't");

const rnd = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const win = (t: number, a: number, b: number, c: number, d: number) => interpolate(t, [a, b, c, d], [0, 1, 1, 0], clamp);

const Label: React.FC<{ x: number; y: number; color: string; o: number; size?: number; children: React.ReactNode }> = ({ x, y, color, o, size = 38, children }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", fontFamily: FONT, fontWeight: 700, fontSize: size, letterSpacing: 3, color, opacity: o, whiteSpace: "nowrap", textShadow: "0 2px 12px rgba(0,0,0,0.95)" }}>
    {children}
  </div>
);

// remote geometry (screen coords)
const RM = { x: 320, top: 930, w: 190, h: 470 };
const LED = { x: RM.x, y: RM.top + 26 };
const RX = { x: 800, y: 598 }; // TV's receiver window
const PH = { x: 770, y: 1180, w: 300, h: 480 };

export const RemoteGlow: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // blink state of the LED (slowed-down picture of the carrier bursts)
  const pressing = t > T_FLASH - 0.15;
  const blink = pressing ? (Math.floor(t * 12) % 2 === 0 ? 1 : 0.25) : 0;
  const tvOn = interpolate(t, [T_RHYTHM + 0.2, T_RHYTHM + 0.45], [0, 1], clamp);
  const tvFlash = interpolate(t, [T_RHYTHM + 0.2, T_RHYTHM + 0.3, T_RHYTHM + 1.0], [0, 1, 0], clamp);

  // phone: slides in on 'flashing', zooms up for the sensor line, shrinks back
  const phoneIn = interpolate(t, [T_FLASH - 0.1, T_FLASH + 0.35], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.4)) });
  const phoneZoom = interpolate(t, [CAMERA.start - 0.3, CAMERA.start + 0.4, CAMERA.end - 0.1, CAMERA.end + 0.4], [0, 1, 1, 0], { ...clamp, easing: ease });
  const phoneAway = interpolate(t, [SUNL.start + 0.2, SUNL.start + 0.7, BEAT.end, BEAT.end + 0.4], [0, 1, 1, 0], clamp);
  const phX = interpolate(phoneIn, [0, 1], [1300, PH.x]) + (540 - PH.x) * phoneZoom + 420 * phoneAway;
  const phY = PH.y + (880 - PH.y) * phoneZoom;
  const phS = 1 + 0.75 * phoneZoom;
  const sensorO = interpolate(t, [T_SILICON - 0.2, T_SILICON + 0.3], [0, 1], clamp) * interpolate(t, [CAMERA.end - 0.2, CAMERA.end + 0.2], [1, 0], clamp);

  // panels
  const meterO = win(t, METER.start - 0.1, METER.start + 0.3, METER.end + 0.1, METER.end + 0.4);
  const specO = win(t, INFRA.start - 0.2, INFRA.start + 0.2, INFRA.end, INFRA.end + 0.35);
  const specSlide = interpolate(t, [T_PAST - 0.2, T_PAST + 0.8], [0, 1], { ...clamp, easing: ease });
  const floodO = win(t, T_SUNLIGHT - 0.2, T_SUNLIGHT + 0.4, BEAT.end - 0.4, BEAT.end);
  const lampO = win(t, T_LAMPS - 0.2, T_LAMPS + 0.3, BEAT.end - 0.4, BEAT.end);
  const drownO = win(t, T_DROWN - 0.1, T_DROWN + 0.3, BEAT.start + 0.2, BEAT.start + 0.5);
  const lanesO = win(t, T_LISTENS - 0.2, T_LISTENS + 0.3, PAYOFF.start, PAYOFF.start + 0.3);
  const endA = interpolate(t, [PAYOFF.start - 0.1, PAYOFF.start + 0.4], [0, 1], clamp);
  const endB = interpolate(t, [T_DOESNT - 0.1, T_DOESNT + 0.4], [0, 1], clamp);
  const remoteDim = 1 - 0.55 * Math.max(specO, phoneZoom);

  // camera drift
  const push = interpolate(t, [SUNL.start + 0.3, T_DROWN + 0.3, BEAT.start + 0.2, BEAT.start + 1.0], [0, 1, 1, 0], { ...clamp, easing: ease });
  const camS = 1 + 0.03 * Math.sin(t * 0.6) + 0.04 * interpolate(t, [BEAT.start, BEAT.end], [0, 1], clamp) + 0.2 * push;
  const shake = 10 * Math.exp(-Math.max(0, t - T_FLASH) * 6) * (t > T_FLASH ? 1 : 0) + 14 * Math.exp(-Math.max(0, t - T_RHYTHM - 0.2) * 5) * (t > T_RHYTHM + 0.2 ? 1 : 0);

  // ---------- meter: pulse train + counter ----------
  const count = Math.round(interpolate(t, [T_THIRTY, T_THIRTY + 1.6], [0, 38000], { ...clamp, easing: Easing.out(Easing.quad) }));
  const secBar = interpolate(t, [T_THIRTY, T_THIRTY + 1.6], [0, 1], clamp);
  const pulses: React.ReactNode[] = [];
  for (let x = 0; x < 900; x += 26) {
    const xx = (x + t * 240) % 900;
    pulses.push(<rect key={x} x={90 + xx} y={0} width={11} height={70} rx={3} fill={IR} opacity={0.9} />);
  }

  // ---------- spectrum ----------
  const bands = ["#7a3cff", "#3c6bff", "#25c4ff", "#3cff8a", "#e8ff3c", "#ffb43c", "#ff4a3c"];

  // ---------- infrared flood from sun + lamp ----------
  const flood: React.ReactNode[] = [];
  if (floodO > 0) {
    for (let i = 0; i < 110; i++) {
      const fromLamp = i % 3 === 0;
      if (fromLamp && lampO <= 0) continue;
      const sx = fromLamp ? 960 : 120;
      const sy = fromLamp ? 860 : 700 + rnd(i) * 260;
      const ph = (t * (0.7 + rnd(i + 3) * 0.6) + rnd(i + 7)) % 1;
      const x = sx + (RX.x - sx) * ph + Math.sin(i + t * 3) * 30 * (1 - ph);
      const y = sy + (RX.y + 10 - sy) * ph;
      flood.push(<circle key={i} cx={x} cy={y} r={9} fill={IR} opacity={(fromLamp ? lampO : floodO) * 0.75 * Math.sin(ph * Math.PI)} />);
    }
  }

  // ---------- beam from LED to receiver ----------
  const beamSteady = win(t, T_STEADY - 0.2, T_STEADY + 0.2, T_RHYTHM, T_RHYTHM + 0.2);
  const beamBursts = interpolate(t, [T_RHYTHM - 0.1, T_RHYTHM + 0.2], [0, 1], clamp) * interpolate(t, [PAYOFF.start + 0.5, PAYOFF.start + 1], [1, 0.4], clamp);
  const bx = RX.x - LED.x;
  const by = RX.y - LED.y;
  const bursts: React.ReactNode[] = [];
  if (beamBursts > 0) {
    for (let i = 0; i < 6; i++) {
      const ph = (t * 0.9 + i / 6) % 1;
      const len = i % 2 === 0 ? 0.08 : 0.04;
      bursts.push(
        <line key={i} x1={LED.x + bx * ph} y1={LED.y + by * ph} x2={LED.x + bx * Math.min(1, ph + len)} y2={LED.y + by * Math.min(1, ph + len)} stroke={IR} strokeWidth={18} strokeLinecap="round" opacity={beamBursts} style={{ filter: `drop-shadow(0 0 10px ${IR})` }} />,
      );
    }
  }

  // ---------- sensor grid inside phone ----------
  const grid: React.ReactNode[] = [];
  if (sensorO > 0) {
    for (let r = 0; r < 9; r++)
      for (let c = 0; c < 6; c++) {
        const i = r * 6 + c;
        const hitT = T_CATCHES + rnd(i) * 1.6;
        const lit = rnd(i + 50) < 0.55 ? interpolate(t, [hitT, hitT + 0.15, hitT + 0.9], [0, 1, 0.55], clamp) : 0;
        grid.push(<rect key={i} x={-130 + c * 44} y={-200 + r * 44} width={38} height={38} rx={4} fill={lit > 0 ? `rgba(240,200,255,${0.25 + 0.75 * lit})` : "#2a2340"} stroke="#4b3f6b" strokeWidth={2} />);
      }
  }
  const photons: React.ReactNode[] = [];
  if (sensorO > 0) {
    for (let i = 0; i < 14; i++) {
      const p = ((t - T_CATCHES) * 1.2 + rnd(i)) % 1;
      if (t < T_CATCHES) continue;
      photons.push(<circle key={i} cx={-120 + rnd(i + 9) * 240} cy={-330 + p * 300} r={8} fill={IR} opacity={sensorO * (1 - p)} />);
    }
  }

  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 35%, #2c1a3c 0%, ${PLUM} 70%)` }}>
      <Audio src={staticFile("remote-glow/narration.wav")} />
      <Audio src={staticFile("remote-glow/bed.wav")} volume={0.6} />

      <AbsoluteFill style={{ transform: `translate(${Math.sin(frame * 2.1) * shake}px, ${Math.cos(frame * 1.7) * shake}px) scale(${camS})`, transformOrigin: `${540 + 160 * push}px ${900 - 260 * push}px` }}>
        <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute" }}>
          {/* floor and wall */}
          <rect x={0} y={1180} width={1080} height={740} fill="#120a1a" />
          <rect x={0} y={1176} width={1080} height={8} fill="#3a2650" />
          {/* window with the sun */}
          <g opacity={0.35 + 0.65 * floodO}>
            <rect x={40} y={680} width={170} height={300} rx={10} fill={floodO > 0 ? "#ffe3a0" : "#22163a"} stroke="#4b3466" strokeWidth={8} />
            <line x1={125} y1={680} x2={125} y2={980} stroke="#4b3466" strokeWidth={6} />
            <circle cx={100} cy={760} r={36} fill={AMBER} opacity={floodO} style={{ filter: `drop-shadow(0 0 30px ${AMBER})` }} />
          </g>
          {/* lamp */}
          <g opacity={0.3 + 0.7 * lampO}>
            <line x1={960} y1={880} x2={960} y2={1176} stroke="#5a4470" strokeWidth={10} />
            <path d="M 900 880 L 1020 880 L 990 800 L 930 800 Z" fill={lampO > 0 ? AMBER : "#3b2a4d"} style={{ filter: lampO > 0 ? `drop-shadow(0 0 30px ${AMBER})` : undefined }} />
          </g>
          {/* TV */}
          <rect x={170} y={240} width={740} height={390} rx={18} fill="#0c0812" stroke="#4b3f6b" strokeWidth={10} />
          <rect x={190} y={258} width={700} height={350} rx={8} fill={tvOn > 0 ? `rgba(80,140,255,${tvOn})` : "#05030a"} />
          <g opacity={tvOn}>
            <circle cx={540} cy={433} r={110 + 10 * Math.sin(t * 3)} fill="#ffd36b" opacity={0.9} />
            <path d={`M 190 560 Q 360 ${500 + 10 * Math.sin(t * 2)} 540 540 T 890 520 L 890 608 L 190 608 Z`} fill="#3cd27a" />
          </g>
          <rect x={190} y={258} width={700} height={350} fill="#fff" opacity={tvFlash * 0.8} />
          <circle cx={RX.x} cy={RX.y + 14} r={30 + 90 * floodO * interpolate(t, [T_SUNLIGHT, T_DROWN], [0.2, 1], clamp)} fill={AMBER} opacity={0.35 * floodO * (1 - tvOn)} />
          <circle cx={RX.x} cy={RX.y + 14} r={12} fill={tvOn > 0 ? GREEN : "#2a1830"} stroke="#6b5590" strokeWidth={3} />
          <rect x={470} y={630} width={140} height={20} fill="#2b2140" />
          {flood}
          {/* steady (drowned) beam */}
          <line x1={LED.x} y1={LED.y} x2={RX.x} y2={RX.y} stroke={IR} strokeWidth={14} opacity={0.5 * beamSteady} strokeLinecap="round" />
          {bursts}
          {/* remote */}
          <g opacity={remoteDim} transform={`rotate(-14 ${RM.x} ${RM.top + RM.h / 2})`}>
            <rect x={RM.x - RM.w / 2} y={RM.top} width={RM.w} height={RM.h} rx={60} fill="#2b2433" stroke="#57496a" strokeWidth={6} />
            <circle cx={LED.x} cy={LED.y + 8} r={16} fill="#3a1830" />
            <circle cx={RM.x} cy={RM.top + 120} r={34} fill={RED} />
            {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={RM.x - 66 + c * 48} y={RM.top + 200 + r * 60} width={36} height={36} rx={10} fill="#4a3f58" />))}
            {/* thumb pressing */}
            <ellipse cx={RM.x + 6} cy={RM.top + 128 + (pressing ? 4 : -30)} rx={44} ry={56} fill="#c98f6e" opacity={win(t, -1, 0, HOOK.end + 0.4, HOOK.end + 0.8)} />
          </g>
          {/* a faint hint of the invisible glow at the LED for the eye: none (eyes see nothing) */}
        </svg>

        {/* eye: sees nothing */}
        <div style={{ position: "absolute", left: 120, top: 1430 - 600, width: 0 }} />
        <Label x={RM.x - 30} y={850} color="rgba(233,242,255,0.9)" o={win(t, -1, 0, HOOK.end + 0.2, HOOK.end + 0.5) + win(t, PAYOFF.start, PAYOFF.start + 0.3, 99, 100) * 0} size={40}>YOUR EYES: NOTHING</Label>

        {/* phone camera view */}
        <div style={{ position: "absolute", left: phX - PH.w / 2, top: phY - PH.h / 2, width: PH.w, height: PH.h, transform: `scale(${phS}) rotate(${6 * (1 - phoneZoom)}deg)`, borderRadius: 46, background: "#0b0910", border: "8px solid #5b4d70", boxShadow: "0 20px 60px rgba(0,0,0,0.6)", overflow: "hidden", opacity: phoneIn * (1 - 0.75 * Math.max(specO, meterO * 0.6)) }}>
          {/* viewfinder: the remote's tip, LED blazing */}
          <svg width={PH.w - 16} height={PH.h - 16} viewBox={`-142 -232 ${PH.w - 16} ${PH.h - 16}`} style={{ position: "absolute", left: 0, top: 0 }}>
            <rect x={-142} y={-232} width={PH.w} height={PH.h} fill="#1b1424" />
            <g opacity={1 - sensorO}>
              <rect x={-110} y={-60} width={220} height={400} rx={70} fill="#3a3145" />
              <circle cx={0} cy={-20} r={30 + 26 * blink} fill="#f6e8ff" opacity={blink} style={{ filter: `drop-shadow(0 0 ${30 * blink}px #c77dff)` }} />
              <circle cx={0} cy={-20} r={80 * blink} fill="#c77dff" opacity={0.35 * blink} />
              <rect x={-134} y={-222} width={90} height={40} rx={10} fill="#ff3b3b" opacity={Math.floor(t * 2) % 2 === 0 ? 1 : 0.4} />
              <text x={-89} y={-193} textAnchor="middle" fontFamily={FONT} fontWeight={700} fontSize={26} fill="#fff">REC</text>
            </g>
            <g opacity={sensorO}>
              {grid}
              {photons}
            </g>
          </svg>
        </div>
        <Label x={PH.x} y={PH.y - PH.h / 2 - 45} color={SCREEN} o={win(t, T_CANT - 0.3, T_CANT, HOOK.end + 0.2, HOOK.end + 0.5)} size={40}>PHONE CAMERA: FLASH!</Label>
        <Label x={540} y={430} color={SCREEN} o={win(t, T_SILICON - 0.2, T_SILICON + 0.2, T_GLOWS, T_GLOWS + 0.3)} size={44}>SILICON SENSOR</Label>
        <Label x={540} y={1370} color={IR} o={win(t, T_CATCHES - 0.1, T_CATCHES + 0.3, CAMERA.end, CAMERA.end + 0.3)} size={42}>INFRARED HITS PIXELS</Label>

        {/* meter panel */}
        <div style={{ position: "absolute", left: 60, top: 672, width: 960, height: 230, borderRadius: 28, background: "rgba(12,8,18,0.88)", border: `3px solid ${IR_SOFT}`, opacity: meterO }}>
          <svg width={960} height={90} style={{ position: "absolute", top: 20, left: -60 }}>{pulses}</svg>
          <div style={{ position: "absolute", top: 104, left: 30, fontFamily: FONT, fontWeight: 700, fontSize: 64, color: IR }}>{count.toLocaleString("en-US")}</div>
          <div style={{ position: "absolute", top: 120, left: 360, fontFamily: FONT, fontWeight: 700, fontSize: 34, color: SCREEN, letterSpacing: 2 }}>FLASHES IN 1 SECOND</div>
          <div style={{ position: "absolute", top: 176, left: 360, width: 560, height: 18, borderRadius: 9, background: "#2a2038" }}>
            <div style={{ width: `${secBar * 100}%`, height: 18, borderRadius: 9, background: IR }} />
          </div>
        </div>
        <Label x={540} y={652} color={AMBER} o={win(t, T_FAST - 0.3, T_FAST + 0.1, METER.end + 0.1, METER.end + 0.4)} size={46}>WHY SO FAST?</Label>

        {/* spectrum panel */}
        <div style={{ position: "absolute", left: 0, top: 690, width: 1080, height: 260, opacity: specO, overflow: "hidden" }}>
          <div style={{ position: "absolute", top: 60, left: 80 - 360 * specSlide, width: 1280, height: 110, display: "flex", borderRadius: 16, overflow: "hidden" }}>
            {bands.map((c) => <div key={c} style={{ flex: 1, background: c }} />)}
            <div style={{ flex: 4, background: "linear-gradient(90deg, #3a0d1c, #120812)" }} />
          </div>
          <div style={{ position: "absolute", top: 0, left: 80 - 360 * specSlide, width: 650, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 38, color: SCREEN, letterSpacing: 3 }}>WHAT EYES SEE</div>
          <div style={{ position: "absolute", top: 0, left: 80 - 360 * specSlide + 700, width: 560, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 38, color: IR, letterSpacing: 3, opacity: interpolate(t, [T_INFRA - 0.1, T_INFRA + 0.3], [0, 1], clamp) }}>INFRARED</div>
          {/* remote's light marker */}
          <div style={{ position: "absolute", top: 40, left: 80 - 360 * specSlide + 860, width: 14, height: 150, borderRadius: 7, background: IR, boxShadow: `0 0 24px ${IR}`, opacity: interpolate(t, [T_INFRA, T_INFRA + 0.3], [0, 1], clamp) }} />
          <div style={{ position: "absolute", top: 196, left: 80 - 360 * specSlide + 700, width: 330, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 34, color: IR, opacity: interpolate(t, [T_PAST, T_PAST + 0.4], [0, 1], clamp) }}>THE REMOTE</div>
        </div>
        <Label x={540} y={652} color={SCREEN} o={win(t, T_EYES - 0.2, T_EYES + 0.2, INFRA.end, INFRA.end + 0.3)} size={42}>EYES: BLIND HERE</Label>

        {/* flood labels */}
        <Label x={190} y={640} color={AMBER} o={win(t, T_SUNLIGHT, T_SUNLIGHT + 0.3, T_STEADY, T_STEADY + 0.3)} size={38}>SUN: INFRARED</Label>
        <Label x={870} y={760} color={AMBER} o={win(t, T_LAMPS, T_LAMPS + 0.3, T_STEADY, T_STEADY + 0.3)} size={38}>LAMP: INFRARED</Label>
        <div style={{ position: "absolute", left: 290, top: 700, width: 500, padding: "10px 0", borderRadius: 20, background: "rgba(12,8,18,0.85)", border: `3px solid ${RED}`, textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 54, color: RED, opacity: drownO, transform: `scale(${0.8 + 0.2 * drownO})` }}>DROWNED OUT</div>
        <Label x={RX.x} y={RX.y - 70} color={AMBER} o={win(t, T_STEADY, T_STEADY + 0.3, BEAT.start, BEAT.start + 0.3)} size={90}>?</Label>

        {/* filter lanes */}
        <div style={{ position: "absolute", left: 60, top: 690, width: 960, height: 250, borderRadius: 28, background: "rgba(12,8,18,0.9)", border: `3px solid ${IR_SOFT}`, opacity: lanesO, fontFamily: FONT, fontWeight: 700 }}>
          <div style={{ position: "absolute", top: 28, left: 30, fontSize: 36, color: AMBER }}>STEADY GLOW</div>
          <div style={{ position: "absolute", top: 28, left: 420, width: 380, height: 40, borderRadius: 8, background: "rgba(255,179,71,0.5)" }} />
          <div style={{ position: "absolute", top: 18, left: 840, fontSize: 52, color: RED }}>✕</div>
          <div style={{ position: "absolute", top: 140, left: 30, fontSize: 36, color: IR }}>THE RHYTHM</div>
          <svg width={380} height={60} style={{ position: "absolute", top: 130, left: 420 }}>
            {Array.from({ length: 16 }).map((_, i) => {
              const x = (i * 30 + t * 120) % 480 - 40;
              return <rect key={i} x={x} y={8} width={14} height={44} rx={3} fill={IR} opacity={Math.floor(i / 4) % 2 === 0 ? 1 : 0} />;
            })}
          </svg>
          <div style={{ position: "absolute", top: 128, left: 834, fontSize: 52, color: GREEN }}>✓</div>
        </div>
        <Label x={540} y={990} color={GREEN} o={win(t, T_RHYTHM + 0.3, T_RHYTHM + 0.6, T_LISTENS - 0.2, T_LISTENS + 0.1)} size={56}>TV ON!</Label>
      </AbsoluteFill>

      {/* payoff */}
      <div style={{ position: "absolute", top: 690, left: 60, width: 960, padding: "22px 0", borderRadius: 30, background: `rgba(16,9,24,${0.9 * endA})`, textAlign: "center", fontFamily: FONT }}>
        <div style={{ fontWeight: 700, fontSize: 64, color: SCREEN, opacity: endA, transform: `translateY(${20 * (1 - endA)}px)` }}>YOUR EYES MISS IT.</div>
        <div style={{ fontWeight: 700, fontSize: 80, lineHeight: 1.15, color: IR, opacity: endB, transform: `scale(${0.85 + 0.15 * endB})` }}>YOUR CAMERA DOESN'T.</div>
      </div>

      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.45) 100%)", pointerEvents: "none" }} />
      <SeriesTag name="How It Works" n={21} accent={IR} until={HOOK.end} />
      <Captions lines={timeline.lines} top={1440} accent={IR} />
      <SeriesOutro name="How It Works" next={22} accent={IR} />
    </AbsoluteFill>
  );
};
