import React, { useLayoutEffect, useMemo, useRef } from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Captions, Line } from "../../primitives/Captions";
import { HookTitle } from "../../primitives/HookTitle";
import { SeriesTag } from "../../primitives/SeriesTag";
import { SeriesOutro } from "../../primitives/SeriesOutro";
import { Stage3D } from "../../primitives/three/Stage3D";
import { FONT, useFonts } from "../../primitives/useFonts";
import timelineJson from "../../../videos/saturn-float/timeline.json";

// 3D look (PLAYBOOK 2g test, science on odd dates). Thought experiment: an impossible tub of water in space.
// Palette: deep navy space, glassy cyan water, butterscotch Saturn, warm gold accent. Sizes are not to scale.
const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z'-]/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

const ACCENT = "#ffcf5a";
const BG = "#060a1f";
const WATER = "#2c8fd6";
const EARTHBLUE = "#2f7de0";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e: (x: number) => number = ease) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixV = (a: number[], b: number[], k: number) => a.map((v, i) => mix(v, b[i], k)) as [number, number, number];

const HOOK = line("hook");
const LINE = line("line");
const PLUNGE = line("plunge");
const HEAVY = line("heavy");
const ROOM = line("room");
const BUCKET = line("bucket");
const PAYOFF = line("payoff");
const END = timeline.duration;
const T_STOPS = at("line", "stops");
const T_DROP = at("plunge", "drop");
const T_BOTTOM = at("plunge", "bottom");
const T_NINETY = at("heavy", "ninety");
const T_SEVEN = at("room", "seven");
const T_LESS = at("bucket", "less");

const R = 3; // Saturn radius in the tub
const FLOAT_Y = -0.253 * R; // centre height when 68.7% of its volume is under water
const FLOOR = -12.5;
const BEAM_Y = 14;
const ARM = 4.3;
const PAN_DROP = 3;
const SMALL = 0.6; // Saturn's scale on the balance
const EARTH_R = (R * SMALL) / Math.cbrt(764); // an Earth to the same scale as Saturn on the balance

// ---------- motion ----------
// Earth: falling at frame 0, splash, sink; raised and dropped again for "plunge"; raised for the loop at the end
const EX = 5.4;
const EZ = 4.6;
const earthY = (t: number) => {
  const fall = (t0: number, y0: number) => {
    const dt = t - t0;
    if (dt < 0) return y0;
    const yAir = y0 - 9 * dt - 14 * dt * dt;
    if (yAir > 0) return yAir;
    // under water: slower, steady sink to the floor
    const tHit = (-9 + Math.sqrt(81 + 56 * y0)) / 28;
    return Math.max(FLOOR + 0.9, -(dt - tHit) * 9.5);
  };
  if (t < PLUNGE.start - 0.2) return fall(-0.1, 2.6);
  if (t < T_DROP) return mix(FLOOR + 0.9, 7, ramp(t, PLUNGE.start - 0.2, T_DROP - 0.05));
  if (t < PAYOFF.start) return fall(T_DROP, 7);
  return t < END - 0.75 ? FLOOR + 0.9 : 1.56 + 3 * (END - t);
};
const earthOn = (t: number) => (t > END - 0.75 ? ramp(t, END - 0.75, END - 0.25) : (1 - ramp(t, HEAVY.start, HEAVY.start + 0.4) * (1 - ramp(t, PAYOFF.start - 0.2, PAYOFF.start + 0.2))) * (1 - ramp(t, PAYOFF.start + 0.6, PAYOFF.start + 1.0)));
// impact times (Earth enters the water)
const hitTime = (t0: number, y0: number) => t0 + (-9 + Math.sqrt(81 + 56 * y0)) / 28;
const HIT1 = hitTime(-0.1, 2.6);
const HIT2 = hitTime(T_DROP, 7);

// Saturn: floats at frame 0; lifted out and lowered for the waterline; flies to the balance; flies back for the payoff
const PAN_L: [number, number, number] = [-ARM, BEAM_Y - PAN_DROP + R * SMALL + 0.15, 0];
const saturnPos = (t: number): [number, number, number] => {
  let y = FLOAT_Y + 0.12 * Math.sin(t * 3.2) * (1 - ramp(t, LINE.start, LINE.start + 0.3));
  y = mix(y, 4.2, ramp(t, LINE.start, LINE.start + 0.7, Easing.out(Easing.cubic)));
  y = mix(y, FLOAT_Y, ramp(t, LINE.start + 0.8, T_STOPS + 0.5, Easing.inOut(Easing.quad)));
  let p: [number, number, number] = [0, y, 0];
  p = mixV(p, PAN_L, ramp(t, HEAVY.start - 0.1, HEAVY.start + 1.0));
  p = mixV(p, [0, FLOAT_Y, 0], ramp(t, PAYOFF.start - 0.1, PAYOFF.start + 1.2));
  return p;
};
const saturnScale = (t: number) => mix(1, SMALL, ramp(t, HEAVY.start - 0.1, HEAVY.start + 1.0)) / mix(1, SMALL, ramp(t, PAYOFF.start - 0.1, PAYOFF.start + 1.2));

// ---------- camera ----------
type Shot = { pos: number[]; look: number[]; fov: number };
const blend = (a: Shot, b: Shot, k: number): Shot => ({ pos: mixV(a.pos, b.pos, k), look: mixV(a.look, b.look, k), fov: mix(a.fov, b.fov, k) });
const OPEN: Shot = { pos: [4.5, 3.2, 21], look: [2.0, -1.6, 0], fov: 50 };
const WATERLINE: Shot = { pos: [4.5, 1.6, 15.5], look: [0.4, 0.2, 0], fov: 46 };
const PLUNGESHOT: Shot = { pos: [8.5, -2.5, 19], look: [4.6, -5.4, 2], fov: 50 };
const BALANCE: Shot = { pos: [0, BEAM_Y - 1.0, 31], look: [-0.6, BEAM_Y - 2.4, 0], fov: 50 };
const BALANCE2: Shot = { pos: [0.4, BEAM_Y - 0.4, 27.5], look: [0, BEAM_Y - 2.2, 0], fov: 50 };
const BUCKETS: Shot = { pos: [0, BEAM_Y - 1.4, 25], look: [0, BEAM_Y - 2.4, 0], fov: 50 };
const INSIDE: Shot = { pos: [-ARM + 1.2, PAN_L[1] + 0.6, 8.4], look: [-ARM, PAN_L[1], 0], fov: 44 };
const camAt = (t: number): Shot => {
  let s = blend(OPEN, { ...OPEN, pos: [4.2, 2.8, 20] }, ramp(t, 0, LINE.start, (x) => x));
  s = blend(s, WATERLINE, ramp(t, LINE.start - 0.1, LINE.start + 0.8));
  s = blend(s, PLUNGESHOT, ramp(t, PLUNGE.start - 0.2, PLUNGE.start + 0.6));
  s = blend(s, BALANCE, ramp(t, HEAVY.start, HEAVY.start + 1.1));
  s = blend(s, BALANCE2, ramp(t, HEAVY.start + 1.1, ROOM.start, (x) => x));
  s = blend(s, INSIDE, ramp(t, ROOM.start - 0.1, ROOM.start + 0.9));
  s = blend(s, BUCKETS, ramp(t, BUCKET.start - 0.2, BUCKET.start + 0.7));
  s = blend(s, OPEN, ramp(t, PAYOFF.start - 0.1, PAYOFF.start + 1.3));
  return s;
};

const Rig: React.FC<{ pos: number[]; look: number[]; fov: number }> = ({ pos, look, fov }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    camera.position.set(pos[0], pos[1], pos[2]);
    camera.lookAt(look[0], look[1], look[2]);
    (camera as THREE.PerspectiveCamera).fov = fov;
    camera.updateProjectionMatrix();
  });
  return null;
};

// ---------- objects ----------
const useBands = () =>
  useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 16;
    c.height = 256;
    const g = c.getContext("2d")!;
    const cols = ["#f3d79a", "#e6bd76", "#f6e2b4", "#d9a35c", "#efcf8e", "#c98f4b", "#f1d9a6", "#e3b66d"];
    for (let i = 0; i < 32; i++) {
      g.fillStyle = cols[(i * 5) % cols.length];
      g.fillRect(0, i * 8, 16, 8);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }, []);

const Saturn: React.FC<{ t: number; ghost: number; markGlow: number; vis: number }> = ({ t, ghost, markGlow, vis }) => {
  const bands = useBands();
  const p = saturnPos(t);
  const s = saturnScale(t) * vis;
  const ringY = 0.76;
  return (
    <group position={p} scale={s}>
      <group rotation={[0.42, 0.25 + t * 0.05, 0.12]}>
        <mesh castShadow receiveShadow rotation={[0, t * 0.6, 0]}>
          <sphereGeometry args={[R, 64, 40]} />
          <meshStandardMaterial map={bands} roughness={0.75} transparent opacity={1 - 0.8 * ghost} depthWrite={ghost < 0.3} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} castShadow>
          <ringGeometry args={[R * 1.32, R * 2.15, 96]} />
          <meshStandardMaterial color="#d8c194" side={THREE.DoubleSide} transparent opacity={0.78 * (1 - 0.7 * ghost)} roughness={0.8} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[R * 1.62, R * 1.7, 96]} />
          <meshBasicMaterial color="#3a2f22" side={THREE.DoubleSide} transparent opacity={0.6 * (1 - ghost)} />
        </mesh>
      </group>
      {/* the meter: the waterline target on Saturn (68.7% of the volume below it) */}
      {markGlow > 0.01 && (
        <mesh position={[0, ringY, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[Math.sqrt(R * R - ringY * ringY) + 0.06, 0.09, 12, 80]} />
          <meshBasicMaterial color={ACCENT} transparent opacity={markGlow} />
        </mesh>
      )}
    </group>
  );
};

const Earth: React.FC<{ y: number; on: number; t: number }> = ({ y, on, t }) =>
  on > 0.01 ? (
    <group position={[EX, y, EZ]} scale={on * 1.3}>
      <mesh rotation={[0.4, t * 1.5, 0]}>
        <sphereGeometry args={[0.95, 40, 28]} />
        <meshStandardMaterial color={EARTHBLUE} roughness={0.55} />
      </mesh>
      {[[0.3, 0.5, 0.7], [-0.5, -0.2, 0.75], [0.6, -0.45, 0.55]].map((q, i) => (
        <mesh key={i} position={q as [number, number, number]} rotation={[0, t * 1.5, 0]}>
          <sphereGeometry args={[0.36, 16, 12]} />
          <meshStandardMaterial color="#4fae5a" roughness={0.8} />
        </mesh>
      ))}
    </group>
  ) : null;

// splash: expanding ring + droplets
const Splash: React.FC<{ t: number; t0: number; x: number; z: number; size: number }> = ({ t, t0, x, z, size }) => {
  const dt = t - t0;
  if (dt < 0 || dt > 1.4) return null;
  const k = dt / 1.4;
  return (
    <group position={[x, 0.05, z]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[size * (0.3 + 3.2 * k), size * (0.55 + 3.4 * k), 64]} />
        <meshBasicMaterial color="#e8f6ff" transparent opacity={0.9 * (1 - k)} side={THREE.DoubleSide} />
      </mesh>
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        const v = 4 + (i % 3);
        const r = v * dt * 0.9;
        const h = v * dt - 7 * dt * dt;
        if (h < -0.2) return null;
        return (
          <mesh key={i} position={[Math.cos(a) * r * size, h * size, Math.sin(a) * r * size]}>
            <sphereGeometry args={[0.16 * size, 10, 8]} />
            <meshStandardMaterial color="#cfefff" transparent opacity={0.9} />
          </mesh>
        );
      })}
    </group>
  );
};

const Bubbles: React.FC<{ t: number; t0: number; t1: number }> = ({ t, t0, t1 }) => {
  if (t < t0 || t > t1 + 1.5) return null;
  return (
    <group>
      {Array.from({ length: 16 }, (_, i) => {
        const born = t0 + (i / 16) * (t1 - t0);
        const age = t - born;
        if (age < 0 || age > 1.6) return null;
        const y0 = earthY(born);
        return (
          <mesh key={i} position={[EX + Math.sin(i * 2.1) * 0.7, Math.min(-0.2, y0 + age * 6), EZ + Math.cos(i * 1.7) * 0.5]}>
            <sphereGeometry args={[0.12 + 0.06 * (i % 3), 10, 8]} />
            <meshStandardMaterial color="#d8f3ff" transparent opacity={0.65 * (1 - age / 1.6)} />
          </mesh>
        );
      })}
    </group>
  );
};

const Tub: React.FC<{ t: number }> = ({ t }) => (
  <group>
    {/* water body */}
    <mesh position={[0, (FLOOR) / 2, 0]}>
      <boxGeometry args={[30, -FLOOR, 12]} />
      <meshStandardMaterial color={WATER} transparent opacity={0.34} roughness={0.15} depthWrite={false} />
    </mesh>
    {/* surface */}
    <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[30, 12, 1, 1]} />
      <meshStandardMaterial color="#7fd0ff" transparent opacity={0.42 + 0.03 * Math.sin(t * 2)} roughness={0.1} metalness={0.2} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
    {/* floor and rim */}
    <mesh position={[0, FLOOR - 0.25, 0]} receiveShadow>
      <boxGeometry args={[30.8, 0.5, 12.8]} />
      <meshStandardMaterial color="#c9d6e6" roughness={0.5} />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 15.2, FLOOR / 2 + 0.5, 0]}>
        <boxGeometry args={[0.4, -FLOOR + 1, 12.8]} />
        <meshStandardMaterial color="#dfe8f3" roughness={0.4} transparent opacity={0.9} />
      </mesh>
    ))}
    <mesh position={[0, 1.0, -6.2]}>
      <boxGeometry args={[30.8, 0.35, 0.4]} />
      <meshStandardMaterial color="#e8eef6" roughness={0.4} />
    </mesh>
  </group>
);

// instanced Earths: a heap on the right pan, or packed inside Saturn
const EarthBalls: React.FC<{ positions: number[][]; count: number; r: number; at: [number, number, number] }> = ({ positions, count, r, at: pos }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    positions.forEach((p, i) => {
      m.makeTranslation(p[0], p[1], p[2]);
      ref.current!.setMatrixAt(i, m);
    });
    ref.current!.count = Math.max(0, Math.min(positions.length, Math.round(count)));
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, positions.length]} position={pos} castShadow>
      <sphereGeometry args={[r, 12, 10]} />
      <meshStandardMaterial color={EARTHBLUE} roughness={0.5} emissive="#0b2c66" emissiveIntensity={0.4} />
    </instancedMesh>
  );
};

const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const HEAP: number[][] = (() => {
  // 95 Earths in a mound on a pan of radius ~1.7
  const out: number[][] = [];
  const d = EARTH_R * 2.05;
  for (let layer = 0; out.length < 95; layer++) {
    const rad = 1.65 - layer * d * 0.75;
    for (let x = -rad; x <= rad + 1e-6 && out.length < 95; x += d)
      for (let z = -rad; z <= rad + 1e-6 && out.length < 95; z += d)
        if (x * x + z * z <= rad * rad) out.push([x + layer * 0.03, EARTH_R + layer * d * 0.82, z]);
  }
  return out;
})();
const PACK: number[][] = (() => {
  // about 764 Earths packed in Saturn's volume (simplified: spheres can't fill space, so they are shown overlapping slightly)
  const out: number[][] = [];
  const Rs = R * SMALL - EARTH_R;
  const d = (EARTH_R * 2) * 0.81;
  for (let x = -Rs; x <= Rs; x += d)
    for (let y = -Rs; y <= Rs; y += d)
      for (let z = -Rs; z <= Rs; z += d) if (x * x + y * y + z * z <= Rs * Rs) out.push([x, y, z]);
  // fill from the bottom up
  return out.sort((a, b) => a[1] - b[1] + (rand(a[0] * 9 + a[2]) - 0.5) * 0.3);
})();

// the balance: beam, post, two pans
const Balance: React.FC<{ k: number; tilt: number; t: number }> = ({ k, tilt, t }) => {
  if (k <= 0.01) return null;
  const ends = [-1, 1].map((s) => [s * ARM * Math.cos(tilt), BEAM_Y - s * ARM * Math.sin(tilt)]);
  return (
    <group scale={[1, k, 1]} position={[0, (1 - k) * BEAM_Y, 0]}>
      <mesh position={[0, (BEAM_Y + 1.3) / 2, -0.4]} castShadow>
        <cylinderGeometry args={[0.18, 0.28, BEAM_Y - 1.3, 16]} />
        <meshStandardMaterial color="#9aa7bd" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, BEAM_Y, 0]} rotation={[0, 0, -tilt]} castShadow>
        <boxGeometry args={[ARM * 2 + 0.6, 0.28, 0.4]} />
        <meshStandardMaterial color="#c6d0de" metalness={0.75} roughness={0.25} />
      </mesh>
      <mesh position={[0, BEAM_Y, 0.25]}>
        <cylinderGeometry args={[0.32, 0.32, 0.2, 24]} />
        <meshStandardMaterial color={ACCENT} metalness={0.5} roughness={0.3} />
      </mesh>
      {ends.map(([x, y], i) => (
        <group key={i} position={[x, y, 0]}>
          <mesh position={[0, -PAN_DROP / 2, 0]}>
            <cylinderGeometry args={[0.04, 0.04, PAN_DROP, 6]} />
            <meshStandardMaterial color="#8a96aa" />
          </mesh>
          <mesh position={[0, -PAN_DROP, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[2.0, 1.6, 0.25, 40]} />
            <meshStandardMaterial color="#b9c4d4" metalness={0.6} roughness={0.3} />
          </mesh>
        </group>
      ))}
      {/* tiny sway so it reads as a real balance */}
      <mesh position={[0, BEAM_Y + 0.5 + 0.02 * Math.sin(t * 5), 0]}>
        <coneGeometry args={[0.2, 0.5, 4]} />
        <meshStandardMaterial color={ACCENT} />
      </mesh>
    </group>
  );
};

// two equal buckets: gold "Saturn stuff" (left) and water (right)
const Bucket: React.FC<{ fill: string; k: number; gas: boolean; t: number }> = ({ fill, k, gas, t }) => (
  <group scale={k}>
    <mesh position={[0, 1.1, 0]} castShadow>
      <cylinderGeometry args={[1.35, 1.05, 2.2, 32, 1, true]} />
      <meshStandardMaterial color="#e9eef5" metalness={0.5} roughness={0.35} side={THREE.DoubleSide} transparent opacity={0.55} />
    </mesh>
    <mesh position={[0, 1.0, 0]}>
      <cylinderGeometry args={[1.28, 1.02, 1.95, 32]} />
      <meshStandardMaterial color={fill} transparent opacity={gas ? 0.55 : 0.85} emissive={gas ? "#b87a1c" : "#0b3d73"} emissiveIntensity={gas ? 0.35 + 0.1 * Math.sin(t * 6) : 0.2} roughness={0.3} />
    </mesh>
    {gas &&
      [0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[Math.sin(t * 2 + i) * 0.6, 0.4 + ((t * 0.6 + i * 0.37) % 1.6), Math.cos(t * 2 + i) * 0.5]}>
          <sphereGeometry args={[0.16, 10, 8]} />
          <meshStandardMaterial color="#fff1c8" transparent opacity={0.7} />
        </mesh>
      ))}
    <mesh position={[0, 2.25, 0]} rotation={[0, 0, Math.PI / 2]}>
      <torusGeometry args={[1.35, 0.06, 8, 32, Math.PI]} />
      <meshStandardMaterial color="#9aa7bd" metalness={0.7} roughness={0.3} />
    </mesh>
  </group>
);

const Stars: React.FC = () => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const p: number[] = [];
    for (let i = 0; i < 700; i++) p.push((rand(i) - 0.5) * 160, (rand(i + 999) - 0.3) * 120, -40 - rand(i + 77) * 30);
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    return g;
  }, []);
  return (
    <points geometry={geo}>
      <pointsMaterial color="#cfd8ff" size={0.28} sizeAttenuation />
    </points>
  );
};

const Label: React.FC<{ t: number }> = ({ t }) => {
  let text = "";
  let color = "#ffffff";
  if (t >= LINE.start + 0.3 && t < PLUNGE.start) { text = t >= T_STOPS + 0.4 ? "STOPS HERE: ABOUT 70% UNDER" : "WATERLINE TARGET"; color = ACCENT; }
  if (t >= T_BOTTOM - 0.3 && t < HEAVY.start) text = "EARTH: SINKS";
  if (t >= T_NINETY && t < ROOM.start) { text = "SATURN = 95 EARTHS OF MASS"; color = ACCENT; }
  if (t >= T_SEVEN - 0.1 && t < BUCKET.start) text = "ROOM FOR 764 EARTHS";
  if (t >= T_LESS && t < PAYOFF.start) { text = "SAME BUCKET: WATER IS HEAVIER"; color = ACCENT; }
  if (!text) return null;
  return (
    <div style={{ position: "absolute", top: 1240, width: "100%", textAlign: "center", zIndex: 45 }}>
      <span style={{ fontFamily: FONT, fontWeight: 700, fontSize: 52, letterSpacing: 2, color, background: "rgba(6,10,31,0.84)", padding: "10px 26px", borderRadius: 20 }}>{text}</span>
    </div>
  );
};

export const SaturnFloat: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const ey = earthY(t);
  const eOn = earthOn(t);
  const ghost = ramp(t, ROOM.start, ROOM.start + 0.6) * (1 - ramp(t, BUCKET.start - 0.3, BUCKET.start + 0.2));
  const markGlow = ramp(t, LINE.start + 0.2, LINE.start + 0.6) * (1 - ramp(t, PLUNGE.start, PLUNGE.start + 0.4)) * (0.7 + 0.3 * Math.sin(t * 9));
  const balK = ramp(t, HEAVY.start, HEAVY.start + 0.9) * (1 - ramp(t, PAYOFF.start, PAYOFF.start + 0.6));
  const heap = interpolate(t, [HEAVY.start + 0.8, T_NINETY + 0.9], [0, 95], clamp);
  const heapK = 1 - ramp(t, ROOM.start + 0.2, ROOM.start + 0.6);
  const pack = interpolate(t, [ROOM.start + 0.5, T_SEVEN + 1.6], [0, PACK.length], clamp) * (1 - ramp(t, BUCKET.start - 0.3, BUCKET.start));
  const bucketK = ramp(t, BUCKET.start, BUCKET.start + 0.6) * (1 - ramp(t, PAYOFF.start - 0.2, PAYOFF.start + 0.3));
  const satOnBal = ramp(t, BUCKET.start - 0.3, BUCKET.start + 0.2) * (1 - ramp(t, PAYOFF.start - 0.3, PAYOFF.start));
  // tilt: level for Saturn vs 95 Earths; water side (right) drops on "less"
  const tilt = 0.28 * ramp(t, T_LESS - 0.5, T_LESS + 0.3, Easing.out(Easing.back(1.6)));
  const ends = [-1, 1].map((s) => [s * ARM * Math.cos(tilt), BEAM_Y - s * ARM * Math.sin(tilt) - PAN_DROP + 0.13]);

  const shot = camAt(t);
  const kick = (t0: number, a: number) => (t > t0 ? a * Math.exp(-(t - t0) * 6) : 0);
  const shakeAmt = kick(HIT1, 0.25) + kick(HIT2, 0.22) + kick(T_BOTTOM, 0.12) + kick(T_LESS + 0.2, 0.15);
  const camPos = [shot.pos[0] + Math.sin(t * 71) * shakeAmt, shot.pos[1] + Math.cos(t * 67) * shakeAmt, shot.pos[2]];
  const flash = Math.max(0, 1 - Math.abs(t - HIT1) / 0.12) * 0.3 + Math.max(0, 1 - Math.abs(t - HIT2) / 0.12) * 0.3;

  // Saturn hidden while the buckets replace it on the balance
  const satVisible = 1 - satOnBal;

  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage3D background={BG} dpr={0.6} camera={{ position: [6, 3, 25], fov: 50 }}>
        <Rig pos={camPos} look={shot.look} fov={shot.fov} />
        <Stars />
        <pointLight position={[-14, 8, 10]} intensity={60} distance={60} color="#ffe6b8" />
        <Tub t={t} />
        {satVisible > 0.02 && (
          <Saturn t={t} ghost={ghost} markGlow={markGlow} vis={satVisible} />
        )}
        {pack > 0.5 && <EarthBalls positions={PACK} count={pack} r={EARTH_R} at={PAN_L} />}
        <Earth y={ey} on={eOn} t={t} />
        <Splash t={t} t0={HIT1} x={EX} z={EZ} size={1.2} />
        <Splash t={t} t0={HIT2} x={EX} z={EZ} size={1.3} />
        <Bubbles t={t} t0={HIT1} t1={HIT1 + 1.2} />
        <Bubbles t={t} t0={HIT2} t1={T_BOTTOM + 0.3} />
        <Balance k={balK} tilt={tilt} t={t} />
        {balK > 0.05 && heapK > 0.02 && (
          <group scale={heapK}>
            <EarthBalls positions={HEAP} count={heap} r={EARTH_R} at={[ends[1][0], ends[1][1], 0]} />
          </group>
        )}
        {bucketK > 0.01 && (
          <>
            <group position={[ends[0][0], ends[0][1], 0]}>
              <Bucket fill="#f0c46a" k={bucketK * 1.25} gas t={t} />
            </group>
            <group position={[ends[1][0], ends[1][1], 0]}>
              <Bucket fill={WATER} k={bucketK * 1.25} gas={false} t={t} />
            </group>
          </>
        )}
      </Stage3D>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 70% 45%, #ffffff 0%, #bfe8ff 45%, rgba(0,0,0,0) 100%)", opacity: flash }} />
      {t >= HOOK.end + 0.2 && t < LINE.end && (
        <div style={{ position: "absolute", top: 250, left: 56, zIndex: 40, fontFamily: FONT, fontSize: 34, fontWeight: 700, letterSpacing: 2, color: "#d4e4ff", background: "rgba(6,10,31,0.7)", padding: "8px 20px", borderRadius: 14 }}>
          THOUGHT EXPERIMENT · NOT TO SCALE
        </div>
      )}
      <Label t={t} />
      <HookTitle lines={["SATURN FLOATS.", "EARTH SINKS.", "WHY?"]} until={HOOK.end} accent={ACCENT} top={170} />
      <SeriesTag name="Why It Happens" n={36} accent={ACCENT} from={HOOK.end + 0.2} until={HOOK.end + 2} />
      <Captions lines={timeline.lines} top={1440} accent={ACCENT} from={HOOK.end + 0.2} />
      <SeriesOutro name="Why It Happens" next={37} accent={ACCENT} />
      <Audio src={staticFile("saturn-float/narration.wav")} />
      <Audio src={staticFile("saturn-float/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
