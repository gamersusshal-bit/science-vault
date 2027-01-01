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
import timelineJson from "../../../videos/hot-pan-drop/timeline.json";

// 3D (PLAYBOOK 2g). A model steel pan on a burner and one water drop: the Leidenfrost effect.
// Palette: charcoal kitchen, steel, ember orange heat colour code, ice-blue water and white steam. SIMPLIFIED:
// the orange glow is a heat colour code (a real pan at 200 C does not glow); the steam cushion is drawn far too thick.
const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z'-]/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

const ACCENT = "#ff8a2a";
const WATER = "#5ec8ff";
const STEAM = "#eaf6ff";
const BG = "#14100e";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e: (x: number) => number = ease) => interpolate(t, [a, Math.max(b, a + 0.01)], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixV = (a: number[], b: number[], k: number) => a.map((v, i) => mix(v, b[i], k)) as [number, number, number];

const HOOK = line("hook");
const WARM = line("warm");
const HEAT = line("heat");
const LIFT = line("lift");
const STRANGE = line("strange");
const SKATE = line("skate");
const PAYOFF = line("payoff");
const END = timeline.duration;
const T_HISSES = at("warm", "hisses");
const T_VANISH = at("warm", "vanishes");
const T_TWO = at("heat", "two");
const T_BOILS = at("lift", "boils");
const T_LIFTS = at("lift", "lifts");
const T_BLOCKS = at("strange", "blocks");
const T_LONGER = at("skate", "longer");
const LAND0 = 0.2; // frame-0 drop lands
const LAND2 = LIFT.start + 0.15; // second drop lands on the hot pan
const LOOP = END - 0.8;
const R = 0.36; // drop radius

// ---------- story curves ----------
// pan heat 0..1 (1 = well past the Leidenfrost point)
const heatAt = (t: number) => {
  if (t < WARM.start) return 1;
  if (t < HEAT.start) return mix(1, 0.3, ramp(t, WARM.start, WARM.start + 0.8));
  return mix(0.3, 1, ramp(t, HEAT.start + 0.2, T_TWO + 0.9));
};
const tempAt = (t: number) => 130 + 120 * heatAt(t); // readout, degrees C (about 166 cool, 250 hot)

type Drop = { x: number; z: number; y: number; gap: number; size: number; squash: number; vis: number };
const fall = (t: number, t0: number, h: number) => {
  // falls from height h, lands at t0 (y = 0)
  const d = Math.max(0, t0 - t);
  return Math.min(h, 9.8 * 0.5 * d * d * 0.9);
};
const dropAt = (t: number): Drop => {
  // phase A: frame-0 drop on the hot pan, then the pan cools and it hisses away
  if (t < HEAT.start) {
    let y = t < LAND0 ? fall(t, LAND0, 1.2) : 0;
    if (t >= LAND0) y = 0.42 * Math.max(0, Math.sin(Math.min(Math.PI, (t - LAND0) * 5.2))) * Math.exp(-(t - LAND0) * 1.2);
    const hover = t < T_HISSES - 0.3 ? 0.09 : mix(0.09, 0, ramp(t, T_HISSES - 0.3, T_HISSES));
    const squashLand = t >= LAND0 && t < LAND0 + 0.15 ? 0.7 : 1;
    const flat = ramp(t, T_HISSES - 0.05, T_HISSES + 0.25);
    const size = 1 - ramp(t, T_HISSES + 0.1, T_VANISH + 0.55, Easing.in(Easing.quad));
    const x = 0.35 * Math.sin(t * 1.6) * (1 - flat);
    return { x, z: 0.15 * Math.cos(t * 1.3), y, gap: hover, size, squash: mix(squashLand, 0.42, flat), vis: size > 0.02 ? 1 : 0 };
  }
  if (t < HEAT.start + 0.2) return { x: 0, z: 0, y: 0, gap: 0, size: 0, squash: 1, vis: 0 };
  // the next drop hangs from a dropper above the pan while it heats, then falls
  if (t < LAND2 - 0.6) {
    const g = ramp(t, HEAT.start + 0.2, HEAT.start + 1.2, Easing.out(Easing.cubic));
    return { x: 0, z: 0, y: 1.55, gap: 0, size: 0.35 + 0.65 * g, squash: 1.1 + 0.05 * Math.sin(t * 6), vis: 1 };
  }
  // phase B: a new drop on the hot pan
  let y = t < LAND2 ? fall(t, LAND2, 1.55) : 0.3 * Math.max(0, Math.sin(Math.min(Math.PI, (t - LAND2) * 6))) * Math.exp(-(t - LAND2) * 1.5);
  const gap = mix(0.015, 0.16, ramp(t, T_BOILS, T_LIFTS + 0.5, Easing.out(Easing.cubic)));
  const squash = t >= LAND2 && t < LAND2 + 0.12 ? 0.7 : 0.86;
  let x = 0;
  let z = 0;
  const sk = ramp(t, SKATE.start, SKATE.start + 0.8);
  const back = ramp(t, PAYOFF.start, PAYOFF.start + 1.0);
  if (t >= SKATE.start) {
    const u = t - SKATE.start;
    x = sk * (1 - back) * 1.25 * Math.sin(u * 1.5);
    z = sk * (1 - back) * 0.9 * Math.sin(u * 2.3);
  }
  // loop: the drop springs up toward its frame-0 position
  if (t >= LOOP) y = mix(0, 1.2, ramp(t, LOOP, END - 0.03, Easing.out(Easing.quad)));
  const size = 1 - 0.12 * ramp(t, SKATE.start, PAYOFF.start);
  return { x, z, y, gap, size, squash, vis: 1 };
};

// ---------- camera ----------
type Shot = { pos: number[]; look: number[]; fov: number };
const blend = (a: Shot, b: Shot, k: number): Shot => ({ pos: mixV(a.pos, b.pos, k), look: mixV(a.look, b.look, k), fov: mix(a.fov, b.fov, k) });
const START: Shot = { pos: [0.2, 0.75, 2.6], look: [0, 0.55, 0], fov: 50 };
const OPEN: Shot = { pos: [0.5, 1.0, 3.2], look: [0, 0.3, 0], fov: 50 };
const HISS: Shot = { pos: [0.9, 0.7, 2.4], look: [0, 0.15, 0], fov: 50 };
const WIDE: Shot = { pos: [0, 3.4, 5.6], look: [0, -0.2, 0], fov: 52 };
const LOW: Shot = { pos: [1.05, 0.3, 1.6], look: [0, 0.22, 0], fov: 58 };
const SHIELD: Shot = { pos: [-0.95, 0.32, 1.55], look: [0, 0.2, 0], fov: 58 };
const TOP: Shot = { pos: [0, 4.4, 3.1], look: [0, 0, 0.2], fov: 52 };
const camAt = (t: number): Shot => {
  let s = blend(START, OPEN, ramp(t, 0, HOOK.end, (x) => x));
  s = blend(s, HISS, ramp(t, WARM.start, T_HISSES));
  s = blend(s, WIDE, ramp(t, T_VANISH + 0.3, HEAT.start + 1.2));
  s = blend(s, LOW, ramp(t, LIFT.start - 0.2, T_BOILS + 0.2));
  s = blend(s, SHIELD, ramp(t, STRANGE.start, STRANGE.start + 1.2));
  s = blend(s, TOP, ramp(t, SKATE.start - 0.1, SKATE.start + 1.0));
  s = blend(s, OPEN, ramp(t, PAYOFF.start + 0.3, LOOP));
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
const Kitchen: React.FC = () => (
  <group>
    {/* stove top */}
    <mesh position={[0, -0.62, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[30, 30]} />
      <meshStandardMaterial color="#1d1a18" roughness={0.55} metalness={0.3} />
    </mesh>
    {/* back wall tiles */}
    {Array.from({ length: 6 }, (_, r) =>
      Array.from({ length: 9 }, (_, c) => (
        <mesh key={`${r}-${c}`} position={[-6 + c * 1.5, 0.2 + r * 1.5, -5]}>
          <boxGeometry args={[1.42, 1.42, 0.1]} />
          <meshStandardMaterial color={(r + c) % 2 ? "#2a2420" : "#241f1c"} roughness={0.4} />
        </mesh>
      ))
    )}
  </group>
);

const Burner: React.FC<{ h: number; t: number }> = ({ h, t }) => (
  <group position={[0, -0.5, 0]}>
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[1.15, 0.08, 12, 48]} />
      <meshStandardMaterial color="#333" metalness={0.6} roughness={0.5} />
    </mesh>
    {Array.from({ length: 24 }, (_, i) => {
      const a = (i / 24) * Math.PI * 2;
      const flick = 0.75 + 0.25 * Math.sin(t * 17 + i * 1.7);
      const hh = (0.12 + 0.2 * h) * flick;
      return (
        <mesh key={i} position={[Math.cos(a) * 1.15, 0.08 + hh / 2, Math.sin(a) * 1.15]}>
          <coneGeometry args={[0.06, hh, 8]} />
          <meshBasicMaterial color={h > 0.6 ? "#7fb2ff" : "#5d8cff"} transparent opacity={0.85} />
        </mesh>
      );
    })}
  </group>
);

const Pan: React.FC<{ h: number }> = ({ h }) => {
  const glow = new THREE.Color("#3e434b").lerp(new THREE.Color("#6a3320"), h * 0.7);
  return (
    <group>
      <mesh position={[0, -0.12, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[2.2, 2.05, 0.24, 64]} />
        <meshStandardMaterial color={glow} metalness={0.75} roughness={0.32} emissive={ACCENT} emissiveIntensity={0.02 + 0.12 * h} />
      </mesh>
      {/* cooking surface, a touch brighter */}
      <mesh position={[0, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[2.15, 64]} />
        <meshStandardMaterial color={glow} metalness={0.6} roughness={0.38} emissive={ACCENT} emissiveIntensity={0.03 + 0.18 * h} />
      </mesh>
      {/* rim wall */}
      <mesh position={[0, 0.18, 0]}>
        <cylinderGeometry args={[2.42, 2.2, 0.42, 64, 1, true]} />
        <meshStandardMaterial color="#5a6068" metalness={0.8} roughness={0.35} side={THREE.DoubleSide} emissive={ACCENT} emissiveIntensity={0.02 + 0.08 * h} />
      </mesh>
      <mesh position={[0, 0.39, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.42, 0.045, 10, 64]} />
        <meshStandardMaterial color="#c9ced6" metalness={0.9} roughness={0.2} />
      </mesh>
      {/* handle, back right */}
      <mesh position={[2.9, 0.25, -2.0]} rotation={[0, Math.atan2(2.0, 2.9), 0.15]} castShadow>
        <boxGeometry args={[2.2, 0.14, 0.3]} />
        <meshStandardMaterial color="#1b1b1d" roughness={0.6} />
      </mesh>
    </group>
  );
};

const WaterDrop: React.FC<{ d: Drop; flash: number }> = ({ d, flash }) => {
  if (!d.vis) return null;
  const r = R * d.size;
  const sy = d.squash;
  const sx = 1 / Math.sqrt(sy);
  const cy = d.y + d.gap + r * sy;
  return (
    <group position={[d.x, cy, d.z]}>
      <mesh scale={[sx, sy, sx]} castShadow>
        <sphereGeometry args={[r, 40, 28]} />
        <meshStandardMaterial color={WATER} roughness={0.05} metalness={0.15} emissive={WATER} emissiveIntensity={0.25 + flash} transparent opacity={0.9} />
      </mesh>
      <mesh position={[-r * 0.35 * sx, r * 0.45 * sy, r * 0.55]}>
        <sphereGeometry args={[r * 0.16, 12, 10]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
    </group>
  );
};

// steam cushion: a thin glowing sheet under the drop plus vapour jetting sideways out of the gap
const Cushion: React.FC<{ d: Drop; t: number; on: number }> = ({ d, t, on }) => {
  if (!d.vis || on < 0.02 || d.gap < 0.02) return null;
  const r = R * d.size / Math.sqrt(d.squash);
  return (
    <group position={[d.x, d.y, d.z]}>
      <mesh position={[0, d.gap * 0.5, 0]}>
        <cylinderGeometry args={[r * 0.95, r * 0.95, d.gap * 0.9, 40]} />
        <meshBasicMaterial color={STEAM} transparent opacity={0.35 * on} />
      </mesh>
      {Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * Math.PI * 2 + rand(i) * 0.3;
        const u = (t * 1.4 + rand(i + 9)) % 1;
        const rr = r * 0.6 + u * 0.9;
        return (
          <mesh key={i} position={[Math.cos(a) * rr, d.gap * 0.5 + u * 0.12, Math.sin(a) * rr]}>
            <sphereGeometry args={[0.035 + 0.03 * u, 8, 6]} />
            <meshBasicMaterial color={STEAM} transparent opacity={on * (1 - u) * 0.9} />
          </mesh>
        );
      })}
    </group>
  );
};

// violent hiss steam when the drop touches metal
const Hiss: React.FC<{ t: number; x: number; z: number; amt: number }> = ({ t, x, z, amt }) => {
  if (amt < 0.02) return null;
  return (
    <group position={[x, 0, z]}>
      {Array.from({ length: 40 }, (_, i) => {
        const u = (t * 1.1 + rand(i + 40)) % 1;
        const a = rand(i + 80) * Math.PI * 2;
        const spread = 0.2 + u * 0.9 * rand(i + 5);
        return (
          <mesh key={i} position={[Math.cos(a) * spread, 0.05 + u * 2.0, Math.sin(a) * spread]}>
            <sphereGeometry args={[0.06 + u * 0.22, 10, 8]} />
            <meshBasicMaterial color={STEAM} transparent opacity={amt * (1 - u) * 0.6} />
          </mesh>
        );
      })}
    </group>
  );
};

const Burst: React.FC<{ t: number; t0: number; x: number; z: number }> = ({ t, t0, x, z }) => {
  const a = t - t0;
  if (a < 0 || a > 0.6) return null;
  return (
    <mesh position={[x, 0.02, z]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.3 + a * 2.5, 0.42 + a * 2.5, 48]} />
      <meshBasicMaterial color={STEAM} transparent opacity={0.9 * (1 - a / 0.6)} side={THREE.DoubleSide} />
    </mesh>
  );
};

// heat rising from the pan: under the drop it stops dead at the cushion
const HeatRise: React.FC<{ t: number; d: Drop; on: number }> = ({ t, d, on }) => {
  const pts = useMemo(() => Array.from({ length: 36 }, (_, i) => [(rand(i + 500) - 0.5) * 1.6, (rand(i + 600) - 0.5) * 1.0, rand(i + 700)]), []);
  if (on < 0.02) return null;
  return (
    <group>
      {pts.map(([px, pz, ph], i) => {
        const u = (t * 0.9 + ph) % 1;
        const under = Math.hypot(px, pz) < 0.42;
        const top = under ? d.gap * 0.9 : 0.8;
        const y = Math.min(top, u * 0.8);
        const stopped = under && u * 0.8 >= top;
        return (
          <mesh key={i} position={[d.x + px, y + 0.02, d.z + pz]}>
            <sphereGeometry args={[stopped ? 0.05 : 0.04, 8, 6]} />
            <meshBasicMaterial color={stopped ? "#ffd27a" : ACCENT} transparent opacity={on * (stopped ? 1 : 1 - u)} />
          </mesh>
        );
      })}
    </group>
  );
};

// skate trail on the pan
const Trail: React.FC<{ t: number; on: number }> = ({ t, on }) => {
  if (on < 0.02) return null;
  return (
    <group>
      {Array.from({ length: 22 }, (_, i) => {
        const tt = t - i * 0.08;
        if (tt < SKATE.start) return null;
        const d = dropAt(tt);
        return (
          <mesh key={i} position={[d.x, 0.02, d.z]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.22 * (1 - i / 22), 20]} />
            <meshBasicMaterial color={WATER} transparent opacity={on * 0.45 * (1 - i / 22)} />
          </mesh>
        );
      })}
    </group>
  );
};

const Dropper: React.FC<{ t: number }> = ({ t }) => {
  if (t < HEAT.start || t > LIFT.start + 1.2) return null;
  const up = ramp(t, LAND2 - 0.5, LAND2 + 0.4) * 3 + (1 - ramp(t, HEAT.start, HEAT.start + 0.5)) * 3;
  return (
    <group position={[0, 1.55 + 2 * R + 1.7 + up, 0]}>
      <mesh>
        <cylinderGeometry args={[0.12, 0.05, 3.4, 20]} />
        <meshStandardMaterial color="#cfe8ff" transparent opacity={0.55} roughness={0.1} />
      </mesh>
      <mesh position={[0, 1.9, 0]}>
        <sphereGeometry args={[0.28, 20, 16]} />
        <meshStandardMaterial color={ACCENT} roughness={0.5} />
      </mesh>
    </group>
  );
};

const Label: React.FC<{ t: number }> = ({ t }) => {
  let text = "";
  if (t >= T_HISSES && t < HEAT.start) text = "COOLER PAN: GONE FAST";
  if (t >= T_TWO && t < LIFT.start) text = "PAST ABOUT 200 °C";
  if (t >= T_LIFTS - 0.2 && t < STRANGE.start) text = "STEAM CUSHION";
  if (t >= T_BLOCKS - 0.1 && t < SKATE.start) text = "STEAM BLOCKS THE HEAT";
  if (t >= T_LONGER - 0.3 && t < PAYOFF.start) text = "LASTS FAR LONGER";
  if (!text) return null;
  return (
    <div style={{ position: "absolute", top: 1250, width: "100%", textAlign: "center", zIndex: 45 }}>
      <span style={{ fontFamily: FONT, fontWeight: 700, fontSize: 50, letterSpacing: 1.5, color: "#fff", background: "rgba(20,14,10,0.88)", padding: "10px 26px", borderRadius: 20, border: `3px solid ${ACCENT}` }}>{text}</span>
    </div>
  );
};

// HUD thermometer with the 200 C line
const Thermo: React.FC<{ temp: number; vis: number }> = ({ temp, vis }) => {
  if (vis < 0.01) return null;
  const H = 440;
  const lo = 100;
  const hi = 280;
  const k = (v: number) => Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
  const past = temp >= 200;
  return (
    <div style={{ position: "absolute", top: 240, left: 46, width: 170, height: H + 120, opacity: vis, zIndex: 40 }}>
      <div style={{ position: "absolute", inset: 0, background: "rgba(20,14,10,0.75)", borderRadius: 24, border: "2px solid rgba(255,255,255,0.15)" }} />
      <div style={{ position: "absolute", top: 16, width: "100%", textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 34, color: "#ffe1c7", letterSpacing: 2 }}>PAN</div>
      <div style={{ position: "absolute", left: 60, top: 70, width: 50, height: H, borderRadius: 25, background: "rgba(255,255,255,0.1)", overflow: "hidden" }}>
        <div style={{ position: "absolute", bottom: 0, width: "100%", height: H * k(temp), background: past ? ACCENT : "#ffb36b", borderRadius: 25 }} />
      </div>
      <div style={{ position: "absolute", left: 40, top: 70 + H * (1 - k(200)) - 3, width: 90, height: 6, background: "#fff" }} />
      <div style={{ position: "absolute", left: 0, top: 70 + H * (1 - k(200)) - 50, width: "100%", textAlign: "center", fontFamily: FONT, fontWeight: 700, fontSize: 34, color: "#fff" }}>200°C</div>
    </div>
  );
};

// HUD: how long the drop lasts, cooler pan vs hot pan
const Lifetime: React.FC<{ t: number; vis: number }> = ({ t, vis }) => {
  if (vis < 0.01) return null;
  const grow = ramp(t, SKATE.start + 0.3, PAYOFF.start, (x) => x);
  return (
    <div style={{ position: "absolute", top: 240, left: 60, width: 820, height: 250, opacity: vis, zIndex: 40 }}>
      <div style={{ position: "absolute", inset: 0, background: "rgba(20,14,10,0.78)", borderRadius: 24, border: "2px solid rgba(255,255,255,0.15)" }} />
      <div style={{ position: "absolute", left: 28, top: 16, fontFamily: FONT, fontWeight: 700, fontSize: 34, color: "#ffe1c7", letterSpacing: 2 }}>HOW LONG A DROP LASTS</div>
      <div style={{ position: "absolute", left: 28, top: 80, fontFamily: FONT, fontWeight: 700, fontSize: 34, color: "#ffb36b" }}>COOLER</div>
      <div style={{ position: "absolute", left: 220, top: 86, width: 24, height: 34, borderRadius: 8, background: "#ffb36b" }} />
      <div style={{ position: "absolute", left: 28, top: 160, fontFamily: FONT, fontWeight: 700, fontSize: 34, color: WATER }}>HOT</div>
      <div style={{ position: "absolute", left: 220, top: 166, width: 24 + 540 * grow, height: 34, borderRadius: 8, background: WATER }} />
    </div>
  );
};

export const HotPanDrop: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const h = heatAt(t);
  const d = dropAt(t);
  const hiss = t >= T_HISSES - 0.05 && t < HEAT.start ? ramp(t, T_HISSES - 0.05, T_HISSES + 0.15) * (1 - ramp(t, T_VANISH + 0.4, T_VANISH + 1.2)) : 0;
  const cushionOn = t < HEAT.start ? 1 - ramp(t, T_HISSES - 0.3, T_HISSES) : ramp(t, T_BOILS - 0.2, T_BOILS + 0.3);
  const heatRise = ramp(t, STRANGE.start, STRANGE.start + 0.5) * (1 - ramp(t, SKATE.start + 0.2, SKATE.start + 0.6));
  const flash = Math.max(t > LAND0 ? Math.exp(-(t - LAND0) * 5) : 0, t > LAND2 ? Math.exp(-(t - LAND2) * 5) : 0) * 0.6;

  const shot = camAt(t);
  const kick = (t0: number, a: number) => (t > t0 ? a * Math.exp(-(t - t0) * 7) : 0);
  const shakeAmt = kick(LAND0, 0.05) + kick(T_HISSES, 0.06) + kick(LAND2, 0.04);
  const camPos = [shot.pos[0] + Math.sin(t * 71) * shakeAmt, shot.pos[1] + Math.cos(t * 67) * shakeAmt, shot.pos[2]];
  const look = t >= SKATE.start && t < PAYOFF.start + 1 ? [shot.look[0] + d.x * 0.3, shot.look[1], shot.look[2] + d.z * 0.3] : shot.look;
  const thermoVis = ramp(t, WARM.start, WARM.start + 0.4) * (1 - ramp(t, LIFT.start + 0.3, LIFT.start + 0.7));
  const lifeVis = ramp(t, SKATE.start + 0.2, SKATE.start + 0.6) * (1 - ramp(t, PAYOFF.start + 0.2, PAYOFF.start + 0.6));

  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage3D background={BG} dpr={0.6} camera={{ position: [0.2, 0.75, 2.6], fov: 50 }}>
        <Rig pos={camPos} look={look} fov={shot.fov} />
        <pointLight position={[0, -0.3, 0]} intensity={3 + 6 * h} distance={4} color="#ff7a30" />
        <pointLight position={[1.5, 2.2, 2.0]} intensity={10} distance={9} color="#fff4ea" />
        <Kitchen />
        <Burner h={h} t={t} />
        <Pan h={h} />
        <Trail t={t} on={ramp(t, SKATE.start + 0.3, SKATE.start + 0.8) * (1 - ramp(t, PAYOFF.start + 0.5, PAYOFF.start + 1))} />
        <HeatRise t={t} d={d} on={heatRise} />
        <Cushion d={d} t={t} on={cushionOn} />
        <Dropper t={t} />
        <WaterDrop d={d} flash={flash} />
        <Hiss t={t} x={d.x} z={d.z} amt={hiss} />
        <Burst t={t} t0={LAND0} x={dropAt(LAND0).x} z={dropAt(LAND0).z} />
        <Burst t={t} t0={T_HISSES} x={dropAt(T_HISSES).x} z={dropAt(T_HISSES).z} />
        <Burst t={t} t0={LAND2} x={0} z={0} />
      </Stage3D>
      <Thermo temp={tempAt(t)} vis={thermoVis} />
      <Lifetime t={t} vis={lifeVis} />
      {t >= T_LIFTS && t < SKATE.start && (
        <div style={{ position: "absolute", top: 250, right: 56, zIndex: 40, fontFamily: FONT, fontSize: 32, fontWeight: 700, letterSpacing: 2, color: "#ffe1c7", background: "rgba(20,14,10,0.75)", padding: "8px 18px", borderRadius: 14 }}>
          GAP DRAWN THICKER · MODEL
        </div>
      )}
      <Label t={t} />
      <HookTitle lines={["HOTTER PAN.", "SO WHY WON'T IT BOIL?"]} until={HOOK.end} accent={ACCENT} top={170} />
      <SeriesTag name="Why It Happens" n={39} accent={ACCENT} from={HOOK.end + 0.2} until={HOOK.end + 2} />
      <Captions lines={timeline.lines} top={1440} accent={ACCENT} from={HOOK.end + 0.2} />
      <SeriesOutro name="Why It Happens" next={40} accent={ACCENT} />
      <Audio src={staticFile("hot-pan-drop/narration.wav")} />
      <Audio src={staticFile("hot-pan-drop/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
