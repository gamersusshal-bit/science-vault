import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Captions, Line } from "../../primitives/Captions";
import { HookTitle } from "../../primitives/HookTitle";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { Stage3D } from "../../primitives/three/Stage3D";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/ear-pop/timeline.json";

// 3D look (PLAYBOOK 2g test: science is 3D on odd dates). A cut-away model ear: canal, eardrum, middle-ear chamber,
// and the tube down to the throat. Palette: night-cabin navy, warm flesh, coral accent, cyan air dots. SIMPLIFIED.
const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z'-]/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

const ACCENT = "#ff7a59";
const AIR = "#7fe3ff";
const MINT = "#5dffb0";
const BG = "#0c1628";
const FLESH = "#d98a7a";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e: (x: number) => number = ease) => interpolate(t, [a, Math.max(b, a + 0.01)], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixV = (a: number[], b: number[], k: number) => a.map((v, i) => mix(v, b[i], k)) as [number, number, number];

const HOOK = line("hook");
const CLIMB = line("climb");
const PUSH = line("push");
const SHUT = line("shut");
const SWALLOW = line("swallow");
const STRANGE = line("strange");
const PAYOFF = line("payoff");
const END = timeline.duration;
const T_THINS = at("climb", "thins");
const T_TRAPPED = at("push", "trapped");
const T_BULGES = at("push", "bulges");
const T_TUBE = at("shut", "tube");
const T_SHUT = at("shut", "shut");
const T_OPENS = at("swallow", "opens");
const T_POP = at("swallow", "pop");
const T_SHOVES = at("strange", "shoves");
const T_SWALLOW2 = at("payoff", "swallow");
const LOOP = END - 0.85;
const POP0 = 0.32; // the snap at the start

// ---------- world layout ----------
const R_CANAL = 0.55;
const CH = new THREE.Vector3(1.15, 0, 0); // middle-ear chamber centre
const R_CH = 1.0;
const VALVE = new THREE.Vector3(1.75, -1.75, 0);

// ---------- story curves ----------
// eardrum bulge: +1 outward (toward the canal), -1 inward (into the chamber)
const bulgeAt = (t: number) => {
  if (t < CLIMB.start) {
    let b = 0.9;
    b = mix(b, -0.12, ramp(t, POP0 - 0.04, POP0 + 0.12, Easing.out(Easing.cubic)));
    b = mix(b, 0, ramp(t, POP0 + 0.12, POP0 + 0.5));
    return b;
  }
  if (t < SWALLOW.start) return mix(0, 0.85, ramp(t, T_TRAPPED, T_BULGES + 0.6, Easing.inOut(Easing.quad)));
  if (t < STRANGE.start) {
    let b = 0.85 + 0.03 * Math.sin(t * 9) * (t < T_POP ? 1 : 0);
    b = mix(b, -0.12, ramp(t, T_POP - 0.04, T_POP + 0.1, Easing.out(Easing.cubic)));
    b = mix(b, 0, ramp(t, T_POP + 0.1, T_POP + 0.5));
    return b;
  }
  if (t < PAYOFF.start) return mix(0, -0.85, ramp(t, STRANGE.start + 0.6, T_SHOVES + 0.9, Easing.inOut(Easing.quad)));
  if (t < LOOP) return mix(-0.85, 0, ramp(t, T_SWALLOW2, T_SWALLOW2 + 0.6, Easing.out(Easing.cubic)));
  return mix(0, 0.9, ramp(t, LOOP, END - 0.03, Easing.inOut(Easing.quad)));
};
// valve opening 0..1
const valveAt = (t: number) => {
  if (t < CLIMB.start) return 1 - ramp(t, POP0 + 0.6, POP0 + 1.2);
  if (t < STRANGE.start) return ramp(t, T_OPENS - 0.15, T_OPENS + 0.25) * (1 - ramp(t, T_POP + 0.5, T_POP + 1.0));
  if (t < PAYOFF.start) return 0;
  return ramp(t, T_SWALLOW2 - 0.2, T_SWALLOW2 + 0.2) * (1 - ramp(t, LOOP - 0.4, LOOP));
};
// outside air density 1 = ground, 0.45 = cruise cabin
const outsideAt = (t: number) => {
  if (t < CLIMB.start) return 0.45;
  if (t < STRANGE.start) return mix(1, 0.45, ramp(t, CLIMB.start + 0.2, T_THINS + 1.2));
  if (t < LOOP) return mix(0.45, 1, ramp(t, STRANGE.start + 0.2, T_SHOVES + 0.6));
  return mix(1, 0.45, ramp(t, LOOP, END));
};
// plane altitude 0..1 for the HUD
const altAt = (t: number) => {
  if (t < CLIMB.start) return 1;
  if (t < STRANGE.start) return ramp(t, CLIMB.start + 0.1, T_THINS + 1.2);
  if (t < LOOP) return 1 - ramp(t, STRANGE.start + 0.2, T_SHOVES + 0.8);
  return ramp(t, LOOP, END);
};

// ---------- camera ----------
type Shot = { pos: number[]; look: number[]; fov: number };
const blend = (a: Shot, b: Shot, k: number): Shot => ({ pos: mixV(a.pos, b.pos, k), look: mixV(a.look, b.look, k), fov: mix(a.fov, b.fov, k) });
const OPEN: Shot = { pos: [-1.6, 0.9, 3.4], look: [0.3, -0.15, 0], fov: 48 };
const WIDE: Shot = { pos: [-0.2, 0.6, 7.6], look: [0.3, -0.7, 0], fov: 48 };
const DRUM: Shot = { pos: [-0.9, 0.5, 3.3], look: [-0.1, -0.1, 0], fov: 46 };
const TUBE: Shot = { pos: [0.6, -1.0, 3.6], look: [1.5, -1.6, 0], fov: 46 };
const MID: Shot = { pos: [-0.6, 0.2, 5.6], look: [0.6, -0.6, 0], fov: 48 };
const INSIDE: Shot = { pos: [2.6, 0.8, 3.2], look: [0.2, 0, 0], fov: 48 };
const camAt = (t: number): Shot => {
  const START: Shot = { ...OPEN, pos: [OPEN.pos[0] - 0.5, OPEN.pos[1] + 0.2, OPEN.pos[2] + 0.6] };
  let s = blend(START, OPEN, ramp(t, 0, HOOK.end, (x) => x));
  s = blend(s, WIDE, ramp(t, HOOK.end, CLIMB.start + 1.0));
  s = blend(s, DRUM, ramp(t, PUSH.start - 0.1, PUSH.start + 0.8));
  s = blend(s, TUBE, ramp(t, SHUT.start - 0.1, T_TUBE + 0.5));
  s = blend(s, MID, ramp(t, T_OPENS - 0.4, T_POP - 0.2));
  s = blend(s, INSIDE, ramp(t, STRANGE.start, STRANGE.start + 1.0));
  s = blend(s, OPEN, ramp(t, PAYOFF.start + 0.4, LOOP));
  s = blend(s, START, ramp(t, LOOP, END - 0.03));
  return s;
};

const Rig: React.FC<Shot> = ({ pos, look, fov }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    camera.position.set(pos[0], pos[1], pos[2]);
    camera.lookAt(look[0], look[1], look[2]);
    (camera as THREE.PerspectiveCamera).fov = fov;
    camera.updateProjectionMatrix();
  });
  return null;
};

const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// ---------- objects ----------
// cut-away canal: the back half of a tube along x, so we look into it
const Canal: React.FC = () => (
  <group>
    <mesh position={[-2.2, 0, 0]} rotation={[0, 0, Math.PI / 2]} receiveShadow>
      <cylinderGeometry args={[R_CANAL, R_CANAL * 1.35, 4.2, 48, 1, true, Math.PI / 2, Math.PI]} />
      <meshStandardMaterial color={FLESH} roughness={0.75} side={THREE.DoubleSide} />
    </mesh>
    {/* skull block behind, so the model sits in solid flesh */}
    <mesh position={[0.2, -0.9, -1.35]} receiveShadow>
      <boxGeometry args={[40, 40, 0.4]} />
      <meshStandardMaterial color="#5a2f3a" roughness={0.9} />
    </mesh>
    {/* outer ear lip */}
    <mesh position={[-4.3, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
      <torusGeometry args={[R_CANAL * 1.35, 0.14, 16, 48, Math.PI]} />
      <meshStandardMaterial color={FLESH} roughness={0.6} />
    </mesh>
  </group>
);

const Drum: React.FC<{ b: number; flash: number }> = ({ b, flash }) => {
  const s = Math.abs(b) < 0.02 ? 0.02 : b;
  return (
    <group>
      <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
        <torusGeometry args={[R_CANAL, 0.06, 16, 64]} />
        <meshStandardMaterial color="#e8b9a4" roughness={0.5} />
      </mesh>
      {/* the membrane: a dome toward -x (outward) when b > 0 */}
      <group scale={[s * 1.1, 1, 1]}>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <sphereGeometry args={[R_CANAL, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial
          color={new THREE.Color("#ffd2c2").lerp(new THREE.Color(ACCENT), Math.min(1, Math.abs(b) * 0.8 + flash))}
          emissive={ACCENT}
          emissiveIntensity={0.15 + 0.5 * Math.abs(b) + 1.5 * flash}
          roughness={0.35}
          transparent
          opacity={1}
          side={THREE.DoubleSide}
        />
      </mesh>
      </group>
    </group>
  );
};

const Chamber: React.FC<{ warn: number }> = ({ warn }) => (
  <group position={CH}>
    <mesh rotation={[Math.PI / 2, 0, 0]} receiveShadow>
      <sphereGeometry args={[R_CH, 48, 32, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
      <meshStandardMaterial color={new THREE.Color("#b86a6a").lerp(new THREE.Color("#ff4f3a"), warn)} roughness={0.7} side={THREE.DoubleSide} />
    </mesh>
    {/* the three tiny bones, simplified as a chain */}
    {[
      [-0.62, 0.35, 0.1, 0.13],
      [-0.25, 0.55, 0.05, 0.11],
      [0.15, 0.45, 0.0, 0.1],
    ].map(([x, y, z, r], i) => (
      <mesh key={i} position={[x, y, z]}>
        <sphereGeometry args={[r, 20, 14]} />
        <meshStandardMaterial color="#f3e6d0" roughness={0.5} />
      </mesh>
    ))}
  </group>
);

const tubeCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(1.45, -0.9, 0),
  new THREE.Vector3(1.6, -1.4, 0.05),
  VALVE.clone(),
  new THREE.Vector3(2.0, -2.5, 0.1),
  new THREE.Vector3(2.5, -3.5, 0.1),
]);

const Tube: React.FC<{ open: number; shutGlow: number }> = ({ open, shutGlow }) => {
  const color = new THREE.Color("#c27a7a").lerp(new THREE.Color(MINT), open * 0.8);
  return (
    <group>
      <mesh>
        <tubeGeometry args={[tubeCurve, 64, 0.17, 16, false]} />
        <meshStandardMaterial color={color} roughness={0.6} transparent opacity={0.85} emissive={MINT} emissiveIntensity={0.35 * open} />
      </mesh>
      {/* the valve: two lips that pinch the tube shut */}
      {[1, -1].map((sd) => (
        <mesh key={sd} position={[VALVE.x + sd * (0.1 + 0.16 * open), VALVE.y + 0.03 * sd, 0.15]}>
          <sphereGeometry args={[0.14, 20, 14]} />
          <meshStandardMaterial color={open > 0.5 ? MINT : "#ff4f3a"} emissive={open > 0.5 ? MINT : "#ff4f3a"} emissiveIntensity={0.3 + 1.4 * (open > 0.5 ? open : shutGlow)} />
        </mesh>
      ))}
      {/* throat opening */}
      <mesh position={[2.5, -3.55, 0.1]} rotation={[0.3, 0, 0.45]}>
        <cylinderGeometry args={[0.45, 0.6, 0.25, 32, 1, true]} />
        <meshStandardMaterial color="#7a3a48" roughness={0.8} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

// air dots in the middle ear: spread grows with bulge; some escape down the tube when it opens
const ChamberAir: React.FC<{ t: number; spread: number; escape: number }> = ({ t, spread, escape }) => {
  const dots = useMemo(
    () =>
      Array.from({ length: 46 }, (_, i) => {
        const u = rand(i) * 2 - 1;
        const th = rand(i + 50) * Math.PI * 2;
        const r = 0.35 + 0.5 * Math.cbrt(rand(i + 99));
        const sq = Math.sqrt(1 - u * u);
        return [r * sq * Math.cos(th), r * u * 0.85, Math.abs(r * sq * Math.sin(th)) * 0.7 + 0.05];
      }),
    []
  );
  return (
    <group position={CH}>
      {dots.map((d, i) => {
        const leaves = i % 3 === 0;
        const k = leaves ? Math.min(1, Math.max(0, escape * 1.6 - rand(i + 7) * 0.6)) : 0;
        const jit = 0.04 * Math.sin(t * 6 + i);
        const base = new THREE.Vector3(d[0] * spread + jit, d[1] * spread - jit, d[2]);
        let p = base;
        if (k > 0) {
          const q = tubeCurve.getPoint(Math.min(1, k)).sub(CH);
          p = base.clone().lerp(q, Math.min(1, k * 1.4));
        }
        const fade = k >= 0.98 ? 0 : 1;
        return (
          <mesh key={i} position={p}>
            <sphereGeometry args={[0.065, 12, 10]} />
            <meshStandardMaterial color={AIR} emissive={AIR} emissiveIntensity={0.9} transparent opacity={fade} />
          </mesh>
        );
      })}
    </group>
  );
};

// air dots in the canal: how many show = outside density
const CanalAir: React.FC<{ t: number; density: number }> = ({ t, density }) => (
  <group>
    {Array.from({ length: 40 }, (_, i) => {
      if (rand(i + 300) > density) return null;
      const x = -4.1 + 3.8 * rand(i + 200);
      const y = (rand(i + 210) - 0.5) * 0.75;
      const z = -0.15 + 0.45 * rand(i + 220);
      return (
        <mesh key={i} position={[x + 0.05 * Math.sin(t * 5 + i), y + 0.04 * Math.cos(t * 4 + i), z]}>
          <sphereGeometry args={[0.06, 12, 10]} />
          <meshStandardMaterial color="#cfe9ff" emissive="#9fd0ff" emissiveIntensity={0.7} />
        </mesh>
      );
    })}
  </group>
);

const PopRing: React.FC<{ t: number; t0: number }> = ({ t, t0 }) => {
  const a = t - t0;
  if (a < 0 || a > 0.7) return null;
  return (
    <mesh rotation={[0, Math.PI / 2, 0]} position={[-0.05, 0, 0]}>
      <ringGeometry args={[R_CANAL + a * 2.6, R_CANAL + a * 2.6 + 0.16, 64]} />
      <meshBasicMaterial color="#ffb199" transparent opacity={1 - a / 0.7} side={THREE.DoubleSide} />
    </mesh>
  );
};

const Label: React.FC<{ t: number }> = ({ t }) => {
  let text = "";
  if (t >= T_THINS && t < PUSH.start) text = "CABIN AIR THINS";
  if (t >= T_TRAPPED && t < SHUT.start) text = "TRAPPED AIR PUSHES OUT";
  if (t >= T_TUBE && t < SWALLOW.start) text = "TUBE TO THROAT: SHUT";
  if (t >= T_OPENS && t < STRANGE.start) text = "SWALLOW: TUBE OPENS";
  if (t >= T_SHOVES - 0.2 && t < PAYOFF.start) text = "LANDING: PUSHED INWARD";
  if (!text) return null;
  return (
    <div style={{ position: "absolute", top: 1250, width: "100%", textAlign: "center", zIndex: 45 }}>
      <span style={{ fontFamily: FONT, fontWeight: 700, fontSize: 50, letterSpacing: 1.5, color: "#fff", background: "rgba(10,16,30,0.88)", padding: "10px 26px", borderRadius: 20, border: `3px solid ${ACCENT}` }}>{text}</span>
    </div>
  );
};

// HUD: a little plane climbing a slope beside a cabin-air gauge
const Altimeter: React.FC<{ alt: number; density: number; vis: number }> = ({ alt, density, vis }) => {
  if (vis <= 0.01) return null;
  const x = 60 + 360 * alt;
  const y = 330 - 150 * alt;
  return (
    <div style={{ position: "absolute", top: 230, left: 50, width: 520, height: 360, opacity: vis, zIndex: 40 }}>
      <div style={{ position: "absolute", inset: 0, background: "rgba(10,16,30,0.72)", borderRadius: 24, border: "2px solid rgba(255,255,255,0.15)" }} />
      <svg width={520} height={360} style={{ position: "absolute" }}>
        <path d="M 40 330 L 480 330" stroke="#3a4a66" strokeWidth={4} />
        <path d={`M 60 330 Q 240 300 420 180 L 480 180`} stroke="#6f86ad" strokeWidth={3} strokeDasharray="10 10" fill="none" />
        <g transform={`translate(${x}, ${y}) rotate(${-25 + 25 * (alt > 0.97 ? 1 : 0)})`}>
          <path d="M -34 0 L 30 0 L 40 -6 L 30 -10 L -20 -10 Z" fill="#f2f5fa" />
          <path d="M -6 -6 L 10 -6 L -4 16 Z" fill="#c9d3e3" />
          <path d="M -30 -10 L -22 -10 L -30 -26 Z" fill={ACCENT} />
        </g>
      </svg>
      <div style={{ position: "absolute", left: 24, top: 18, fontFamily: FONT, fontWeight: 700, fontSize: 34, letterSpacing: 2, color: "#cfe0ff" }}>CABIN AIR</div>
      <div style={{ position: "absolute", left: 24, top: 66, display: "flex", gap: 8 }}>
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} style={{ width: 34, height: 34, borderRadius: 17, background: i < Math.round(density * 10) ? AIR : "rgba(127,227,255,0.15)" }} />
        ))}
      </div>
    </div>
  );
};

export const EarPop: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const b = bulgeAt(t);
  const open = valveAt(t);
  const density = outsideAt(t);
  const alt = altAt(t);
  // escape: dots leave through the tube while it is open on the way up; come back in on the way down
  const escape = t < CLIMB.start ? ramp(t, POP0 - 0.1, POP0 + 0.9) * (1 - ramp(t, HOOK.end, CLIMB.start)) : t < STRANGE.start ? ramp(t, T_OPENS, T_POP + 0.5) * (1 - ramp(t, T_POP + 0.6, T_POP + 1.1)) : 0;
  const spread = 1 + 0.18 * Math.max(0, b);
  const flash = Math.max(t > POP0 ? Math.exp(-(t - POP0) * 6) : 0, t > T_POP ? Math.exp(-(t - T_POP) * 6) : 0);
  const shutGlow = t > T_SHUT - 0.2 && t < SWALLOW.start ? 0.5 + 0.5 * Math.sin(t * 14) : 0;
  const warn = Math.max(0, -b) * 0.5 + Math.max(0, b - 0.6) * 0.6;

  const shot = camAt(t);
  const kick = (t0: number, a: number) => (t > t0 ? a * Math.exp(-(t - t0) * 7) : 0);
  const shakeAmt = kick(POP0, 0.08) + kick(T_POP, 0.08);
  const camPos = [shot.pos[0] + Math.sin(t * 71) * shakeAmt, shot.pos[1] + Math.cos(t * 67) * shakeAmt, shot.pos[2]];
  const hudVis = ramp(t, CLIMB.start, CLIMB.start + 0.4) * (1 - ramp(t, PUSH.start + 0.6, PUSH.start + 1.0)) + ramp(t, STRANGE.start, STRANGE.start + 0.4) * (1 - ramp(t, PAYOFF.start, PAYOFF.start + 0.4));

  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage3D background={BG} dpr={0.6} camera={{ position: [-1.6, 0.9, 3.4], fov: 48 }}>
        <Rig pos={camPos} look={shot.look} fov={shot.fov} />
        <pointLight position={[-1.5, 1.5, 2.5]} intensity={8 + 30 * flash} distance={8} color={flash > 0.1 ? "#ffc7b5" : "#fff1e8"} />
        <pointLight position={[1.8, -1.6, 1.8]} intensity={4 * open} distance={4} color={MINT} />
        <Canal />
        <CanalAir t={t} density={density} />
        <Drum b={b} flash={flash} />
        <Chamber warn={warn} />
        <ChamberAir t={t} spread={spread} escape={escape} />
        <Tube open={open} shutGlow={shutGlow} />
        <PopRing t={t} t0={POP0} />
        <PopRing t={t} t0={T_POP} />
      </Stage3D>
      <Altimeter alt={alt} density={density} vis={hudVis} />
      {t >= CLIMB.start + 0.3 && t < SHUT.start && (
        <div style={{ position: "absolute", top: 250, right: 56, zIndex: 40, fontFamily: FONT, fontSize: 32, fontWeight: 700, letterSpacing: 2, color: "#ffd9cc", background: "rgba(10,16,30,0.75)", padding: "8px 18px", borderRadius: 14 }}>
          MODEL EAR · SIMPLIFIED
        </div>
      )}
      <Label t={t} />
      <HookTitle lines={["YOUR EAR JUST", "POPPED. WHAT MOVED?"]} until={HOOK.end} accent={ACCENT} top={170} />
      <SeriesTag name="Why It Happens" n={38} accent={ACCENT} from={HOOK.end + 0.2} until={HOOK.end + 2} />
      <Captions lines={timeline.lines} top={1440} accent={ACCENT} from={HOOK.end + 0.2} />
      <SeriesOutro name="Why It Happens" next={39} accent={ACCENT} />
      <Audio src={staticFile("ear-pop/narration.wav")} />
      <Audio src={staticFile("ear-pop/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
