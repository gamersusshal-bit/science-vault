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
import timelineJson from "../../../videos/jupiter-fall/timeline.json";

// 3D look (PLAYBOOK 2g test). Palette: Jupiter creams and rusts, apricot accent, metallic-hydrogen ice blue.
const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

const ACCENT = "#ffb45c";
const METAL = "#9fd0ff";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e: (x: number) => number = ease) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

const HOOK = line("hook");
const CLOCK = line("clock");
const THICK = line("thick");
const DEEP = line("deep");
const STRANGE = line("strange");
const METALL = line("metal");
const PAYOFF = line("payoff");
const END = timeline.duration;
const T_JUP = at("hook", "jupiter");
const T_QUIET = at("deep", "quiet");
const T_STILL = at("deep", "still");
const T_ISNT = at("strange", "isn't");
const T_LIQ = at("metal", "liquid");
const T_MET = at("metal", "metal");
const T_DESCENT = CLOCK.start - 0.05; // cut from orbit to the parachute close-up
const T_PULL = STRANGE.start - 0.15; // cut to the cut-away planet
const T_BACK = PAYOFF.start + 1.3; // cut back to the opening orbit shot (loop)

// seeded random so every frame draws the same textures
const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

const useJupiterTexture = () =>
  useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 2048;
    c.height = 1024;
    const g = c.getContext("2d")!;
    const bands = ["#f4e6c8", "#d9a46a", "#f0dcb4", "#b86a3a", "#ecd2a2", "#c98450", "#f6ead2", "#9c5a34", "#e8c896", "#d4955c", "#f2e2c0", "#b0703e", "#eed8ac"];
    const r = rng(7);
    let y = 0;
    let i = 0;
    while (y < 1024) {
      const h = 40 + r() * 90;
      g.fillStyle = bands[i % bands.length];
      g.fillRect(0, y, 2048, h + 2);
      y += h;
      i++;
    }
    // turbulent edges
    for (let k = 0; k < 2600; k++) {
      const yy = r() * 1024;
      const xx = r() * 2048;
      g.fillStyle = bands[Math.floor(r() * bands.length)];
      g.globalAlpha = 0.25;
      g.beginPath();
      g.ellipse(xx, yy, 30 + r() * 120, 3 + r() * 8, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    // great red spot
    g.fillStyle = "#c0502e";
    g.beginPath();
    g.ellipse(1300, 650, 120, 56, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#d8774a";
    g.beginPath();
    g.ellipse(1300, 650, 80, 34, 0, 0, Math.PI * 2);
    g.fill();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }, []);

const useCloudTexture = (seed: number) =>
  useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1024;
    const g = c.getContext("2d")!;
    const r = rng(seed);
    for (let k = 0; k < 140; k++) {
      const x = r() * 1024;
      const y = r() * 1024;
      const rad = 40 + r() * 130;
      const grad = g.createRadialGradient(x, y, 0, x, y, rad);
      grad.addColorStop(0, "rgba(255,255,255,0.55)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = grad;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }, [seed]);

// a single soft cloud with faded edges, for the billboards
const usePuffTexture = () =>
  useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const g = c.getContext("2d")!;
    const r = rng(41);
    for (let k = 0; k < 26; k++) {
      const x = 256 + (r() - 0.5) * 220;
      const y = 256 + (r() - 0.5) * 120;
      const rad = 60 + r() * 70;
      const grad = g.createRadialGradient(x, y, 0, x, y, rad);
      grad.addColorStop(0, "rgba(255,255,255,0.5)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = grad;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    return new THREE.CanvasTexture(c);
  }, []);

const Rig: React.FC<{ pos: [number, number, number]; look: [number, number, number]; fov?: number }> = ({ pos, look, fov = 42 }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    camera.position.set(...pos);
    camera.lookAt(...look);
    (camera as THREE.PerspectiveCamera).fov = fov;
    camera.updateProjectionMatrix();
  });
  return null;
};

// ---------- the probe ----------
const Probe: React.FC<{ glow: number; chute: number; shield: number; shieldDrop: number; antenna: number; t: number }> = ({ glow, chute, shield, shieldDrop, antenna, t }) => (
  <group>
    {/* descent module */}
    <mesh castShadow position={[0, 0.15, 0]}>
      <cylinderGeometry args={[0.36, 0.42, 0.55, 40]} />
      <meshStandardMaterial color="#c9ccd4" metalness={0.75} roughness={0.32} />
    </mesh>
    <mesh castShadow position={[0, 0.14, 0]}>
      <cylinderGeometry args={[0.43, 0.43, 0.14, 40]} />
      <meshStandardMaterial color="#d8a531" metalness={0.9} roughness={0.25} emissive="#5a3a00" emissiveIntensity={0.3} />
    </mesh>
    <mesh castShadow position={[0, 0.5, 0]}>
      <sphereGeometry args={[0.36, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color="#e3e5ea" metalness={0.6} roughness={0.35} />
    </mesh>
    {/* antenna + its light */}
    <mesh position={[0.18, 0.92, 0]}>
      <cylinderGeometry args={[0.02, 0.02, 0.4, 8]} />
      <meshStandardMaterial color="#888" />
    </mesh>
    <mesh position={[0.18, 1.13, 0]}>
      <sphereGeometry args={[0.06, 16, 16]} />
      <meshStandardMaterial color="#7cf" emissive="#5cf" emissiveIntensity={antenna * 4} />
    </mesh>
    {/* heat shield */}
    {shield > 0 ? (
      <group position={[0.4 * shieldDrop, -0.18 - 6 * shieldDrop * shieldDrop, 0]} rotation={[0.9 * shieldDrop, 0, 1.4 * shieldDrop]}>
        <mesh castShadow rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.72, 0.42, 48]} />
          <meshStandardMaterial color="#4a3426" roughness={0.8} emissive="#ff6a1a" emissiveIntensity={glow * 2.2} />
        </mesh>
      </group>
    ) : null}
    {/* parachute */}
    {chute > 0 ? (
      <group position={[0, 1.1 + 2.3 * chute, 0]} scale={[chute, chute, chute]}>
        <mesh castShadow position={[0, 0.6, 0]} rotation={[0, t * 0.6, 0]}>
          <sphereGeometry args={[1.5, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2.4]} />
          <meshStandardMaterial color="#f07a2a" side={THREE.DoubleSide} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.62, 0]} rotation={[0, t * 0.6 + 0.4, 0]}>
          <sphereGeometry args={[1.505, 48, 16, 0, Math.PI / 3, 0, Math.PI / 2.4]} />
          <meshStandardMaterial color="#fff1dc" side={THREE.DoubleSide} roughness={0.7} />
        </mesh>
        {[0, 1, 2, 3, 4, 5].map((k) => {
          const a = (k / 6) * Math.PI * 2;
          const top = new THREE.Vector3(Math.cos(a) * 1.15, 0.62, Math.sin(a) * 1.15);
          const bot = new THREE.Vector3(0, -2.25, 0);
          const d = top.clone().sub(bot);
          const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
          const mid = top.clone().add(bot).multiplyScalar(0.5);
          return (
            <mesh key={k} position={[mid.x, mid.y, mid.z]} quaternion={q}>
              <cylinderGeometry args={[0.014, 0.014, d.length(), 4]} />
              <meshStandardMaterial color="#f4f4f4" />
            </mesh>
          );
        })}
      </group>
    ) : null}
    {/* entry plasma */}
    {glow > 0.01 ? (
      <mesh position={[0, -0.5, 0]} scale={[1 + glow, 1 + 3 * glow, 1 + glow]}>
        <sphereGeometry args={[0.7, 24, 24]} />
        <meshBasicMaterial color="#ffb060" transparent opacity={0.55 * glow} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    ) : null}
  </group>
);

// ---------- world 1: orbit, the probe streaks into the cloud tops ----------
const fireballPos = (u: number): [number, number, number] => {
  // u = seconds of the entry; u<0 further out (used by the loop at the end)
  const k = (u + 2.6) / 3.4; // 0 at u=-2.6, 1 at u=0.8
  return [mix(4.6, 0.3, k), mix(4.2, -0.15, k), mix(-1.5, 1.2, k)];
};
const OrbitWorld: React.FC<{ u: number; t: number }> = ({ u, t }) => {
  const tex = useJupiterTexture();
  const hit = ramp(u, 0.5, 1.1, Easing.out(Easing.cubic));
  const after = ramp(u, 1.1, 2.4);
  const p = fireballPos(Math.min(u, 0.8));
  const shake = u > 0.5 && u < 1.6 ? Math.sin(u * 90) * 0.05 * (1 - after) : 0;
  const trail = Array.from({ length: 18 }, (_, i) => fireballPos(Math.min(u, 0.8) - i * 0.06));
  return (
    <>
      <Rig pos={[0.4 + shake, -1.2 - 0.3 * after, 9 - 0.8 * after]} look={[0.5, 0.2, 0]} fov={50} />
      <mesh rotation={[0.08, t * 0.04, 0.1]} position={[0, -7.2, -1]} receiveShadow>
        <sphereGeometry args={[8, 128, 96]} />
        <meshStandardMaterial map={tex} roughness={0.9} />
      </mesh>
      {/* thin atmosphere glow on the limb */}
      <mesh position={[0, -7.2, -1]}>
        <sphereGeometry args={[8.25, 96, 64]} />
        <meshBasicMaterial color="#ffd9a0" transparent opacity={0.12} side={THREE.BackSide} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* stars */}
      <Stars />
      {/* trail */}
      {trail.map((q, i) => (
        <mesh key={i} position={q} scale={1 - i / 15}>
          <sphereGeometry args={[0.3, 12, 12]} />
          <meshBasicMaterial color={i < 4 ? "#fff3d0" : "#ff8a3a"} transparent opacity={(1 - i / 18) * (1 - hit * 0.7)} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
      <group position={p} rotation={[0.5, 0, 0.9]} scale={0.62}>
        <Probe glow={1} chute={0} shield={1} shieldDrop={0} antenna={0} t={t} />
      </group>
      {/* impact flare on the cloud tops */}
      {hit > 0 ? (
        <mesh position={[0.3, -0.15, 1.2]} scale={0.3 + 2.1 * hit}>
          <sphereGeometry args={[0.5, 24, 24]} />
          <meshBasicMaterial color="#ffc070" transparent opacity={0.75 * (1 - after)} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ) : null}
    </>
  );
};

const Stars: React.FC = () => {
  const pts = useMemo(() => {
    const r = rng(3);
    return Array.from({ length: 160 }, () => [(r() - 0.5) * 60, r() * 25 - 2, -20 - r() * 10] as [number, number, number]);
  }, []);
  return (
    <>
      {pts.map((q, i) => (
        <mesh key={i} position={q}>
          <sphereGeometry args={[0.05 + (i % 3) * 0.02, 6, 6]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      ))}
    </>
  );
};

// ---------- world 2: under the parachute, sinking through the decks ----------
const SKY = [
  [0, "#f2d9a8"],
  [0.25, "#d99a5a"],
  [0.5, "#a4532c"],
  [0.75, "#5a2014"],
  [1, "#1c0705"],
] as const;
const skyAt = (k: number) => {
  for (let i = 0; i < SKY.length - 1; i++) {
    const [a, ca] = SKY[i];
    const [b, cb] = SKY[i + 1];
    if (k <= b) return new THREE.Color(ca).lerp(new THREE.Color(cb), (k - a) / (b - a));
  }
  return new THREE.Color(SKY[SKY.length - 1][1]);
};
export const depthK = (t: number) => ramp(t, CLOCK.start + 0.3, T_QUIET, (x) => x);

const DescentWorld: React.FC<{ t: number }> = ({ t }) => {
  const c1 = useCloudTexture(11);
  const c2 = useCloudTexture(29);
  const puff = usePuffTexture();
  const k = depthK(t);
  const sky = skyAt(k);
  const chute = ramp(t, CLOCK.start + 0.25, CLOCK.start + 0.75, Easing.out(Easing.back(1.6)));
  const drop = ramp(t, CLOCK.start + 0.6, CLOCK.start + 1.9, (x) => x);
  const glow = 1 - ramp(t, CLOCK.start, CLOCK.start + 1.2);
  const ringsOn = t < T_QUIET;
  const fall = t * 9 + k * 120; // world units fallen
  const lookDown = ramp(t, T_STILL - 0.2, T_STILL + 0.7);
  const orbit = 0.5 + t * 0.3;
  const dist = mix(10.5, 9.2, ramp(t, THICK.start, DEEP.start));
  const camPos: [number, number, number] = [Math.sin(orbit) * dist, mix(2.2, 7.5, lookDown), Math.cos(orbit) * dist];
  const off = 0.6 * (1 - lookDown);
  const look: [number, number, number] = [-Math.cos(orbit) * off, mix(1.3, -2.2, lookDown), Math.sin(orbit) * off];
  const decks = 9;
  const spacing = 7;
  return (
    <>
      <Rig pos={camPos} look={look} fov={50} />
      <color attach="background" args={[sky.getStyle()]} />
      <fog attach="fog" args={[sky.getStyle(), mix(10, 4, k), mix(46, 20, k)]} />
      {/* decks rush up past the probe */}
      {Array.from({ length: decks }, (_, i) => {
        const y = ((i * spacing - fall) % (decks * spacing) + decks * spacing) % (decks * spacing) - (decks * spacing) / 2 - 4;
        const col = skyAt(Math.min(1, k + 0.08)).offsetHSL(0, 0.05, 0.12);
        return (
          <mesh key={i} position={[0, -y, 0]} rotation={[-Math.PI / 2, 0, i]}>
            <planeGeometry args={[70, 70]} />
            <meshBasicMaterial map={i % 2 ? c1 : c2} color={col} transparent opacity={0.75} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
      {/* cloud puffs rushing up past the probe */}
      {Array.from({ length: 10 }, (_, i) => {
        const r = rng(300 + i);
        const ang = r() * Math.PI * 2;
        const rad = 2.2 + r() * 3.5;
        const y = ((r() * 24 + fall * 0.9) % 24) - 12;
        return (
          <mesh key={`p${i}`} position={[Math.cos(ang) * rad, y, Math.sin(ang) * rad]} rotation={[0, orbit, 0]}>
            <planeGeometry args={[5, 5]} />
            <meshBasicMaterial map={puff} color={skyAt(Math.min(1, k + 0.05)).offsetHSL(0, 0, 0.18)} transparent opacity={0.8} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
      {/* wisps streaming upward for speed */}
      {Array.from({ length: 26 }, (_, i) => {
        const r = rng(100 + i);
        const x = (r() - 0.5) * 9;
        const z = (r() - 0.5) * 9;
        const y = ((r() * 30 + fall * 1.4) % 30) - 15;
        return (
          <mesh key={`w${i}`} position={[x, y, z]}>
            <boxGeometry args={[0.05, 1.6, 0.05]} />
            <meshBasicMaterial color="#fff2dc" transparent opacity={0.35 * (1 - k * 0.6)} />
          </mesh>
        );
      })}
      <group position={[0, Math.sin(t * 2.1) * 0.06, 0]} rotation={[0.05 * Math.sin(t * 1.3), t * 0.25, 0.05 * Math.cos(t * 1.1)]}>
        <Probe glow={glow} chute={chute} shield={drop < 1 ? 1 : 0} shieldDrop={drop} antenna={ringsOn ? 0.6 + 0.4 * Math.sin(t * 12) : 0} t={t} />
      </group>
      {/* radio rings until it goes quiet */}
      {ringsOn
        ? [0, 1, 2].map((n) => {
            const ph = ((t * 0.9 + n / 3) % 1 + 1) % 1;
            return (
              <mesh key={n} position={[0.18, 1.13, 0]} rotation={[Math.PI / 2, 0, 0]} scale={0.2 + ph * 5}>
                <torusGeometry args={[1, 0.02, 8, 64]} />
                <meshBasicMaterial color="#8fe3ff" transparent opacity={(1 - ph) * 0.85} />
              </mesh>
            );
          })
        : null}
    </>
  );
};

// ---------- world 3: the planet cut open ----------
const LAYERS = [
  { r: 6, color: "#e0a86a", name: "GAS" },
  { r: 5.4, color: "#b8582c", name: "LIQUID" },
  { r: 4.2, color: METAL, name: "METAL" },
  { r: 1.6, color: "#6a5a52", name: "" },
];
const CutWorld: React.FC<{ t: number }> = ({ t }) => {
  const tex = useJupiterTexture();
  const pull = ramp(t, T_PULL, T_ISNT + 0.4, Easing.out(Easing.cubic));
  const dive = ramp(t, PAYOFF.start, T_BACK, Easing.in(Easing.cubic));
  const hiL = ramp(t, T_LIQ - 0.1, T_LIQ + 0.4);
  const hiM = ramp(t, T_MET - 0.1, T_MET + 0.5);
  const hiG = ramp(t, METALL.start - 0.1, METALL.start + 0.4) * (1 - hiL);
  const rot = Math.PI - 0.55 + (t - T_PULL) * 0.05;
  const camD = mix(7.6, 23, pull) - 15 * dive;
  const camPos: [number, number, number] = [mix(0.6, 3, pull) * (1 - dive), mix(5.6, 4.5, pull), camD];
  const highlight = [hiG, hiL * (1 - hiM), hiM, 0];
  return (
    <>
      <Rig pos={camPos} look={[0, mix(5.4, -0.6, pull), 0]} fov={46} />
      <color attach="background" args={["#05060c"]} />
      <Stars />
      <group rotation={[0.25, rot, 0]}>
        {LAYERS.map((L, i) => (
          <mesh key={i} castShadow receiveShadow>
            <sphereGeometry args={[L.r, 96, 64, 0, Math.PI * 1.5]} />
            <meshStandardMaterial
              map={i === 0 ? tex : undefined}
              color={i === 0 ? "#ffffff" : L.color}
              side={THREE.DoubleSide}
              metalness={i === 2 ? 0.9 : 0.1}
              roughness={i === 2 ? 0.22 : 0.8}
              emissive={L.color}
              emissiveIntensity={(i === 0 ? 0 : 0.18) + highlight[i] * (i === 2 ? 1.1 : 0.7) + (i === 2 ? 0.25 * Math.sin(t * 6) * hiM : 0)}
            />
          </mesh>
        ))}
        {/* the probe's whole journey: a sliver at the top of the skin */}
        <mesh position={[0, 6.05, 0]}>
          <sphereGeometry args={[0.22, 16, 16]} />
          <meshBasicMaterial color="#9ff0ff" />
        </mesh>
        <mesh position={[0, 6.06, 0]} rotation={[Math.PI / 2, 0, 0]} scale={0.4 + ((t * 1.2) % 1) * 1.2}>
          <torusGeometry args={[0.5, 0.05, 8, 48]} />
          <meshBasicMaterial color="#9ff0ff" transparent opacity={1 - ((t * 1.2) % 1)} />
        </mesh>
      </group>
    </>
  );
};

const Hud: React.FC<{ t: number }> = ({ t }) => {
  const on = ramp(t, CLOCK.start + 0.2, CLOCK.start + 0.5) * (1 - ramp(t, T_PULL - 0.3, T_PULL));
  if (on <= 0) return null;
  const k = depthK(t);
  const secs = Math.round(58 * 60 * (1 - k));
  const mm = String(Math.floor(secs / 60)).padStart(2, "0");
  const ss = String(secs % 60).padStart(2, "0");
  const km = Math.round(180 * k);
  const dead = t >= T_QUIET;
  return (
    <div style={{ position: "absolute", top: 250, left: 60, opacity: on, fontFamily: FONT, color: "#fff", zIndex: 40 }}>
      <div style={{ background: "rgba(10,6,4,0.62)", borderRadius: 28, padding: "18px 30px", border: `4px solid ${dead ? "#ff5a4a" : ACCENT}` }}>
        <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: 2, color: dead ? "#ff8a7a" : ACCENT }}>{dead ? "RADIO LOST" : "DATA LEFT"}</div>
        <div style={{ fontSize: 96, fontWeight: 700, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
          {mm}:{ss}
        </div>
        <div style={{ fontSize: 44, fontWeight: 700, marginTop: 6, fontVariantNumeric: "tabular-nums" }}>{km} KM DOWN</div>
      </div>
    </div>
  );
};

const LayerLabel: React.FC<{ t: number }> = ({ t }) => {
  let text = "";
  let color = "#fff";
  if (t >= T_STILL + 0.1 && t < T_PULL) text = "NO GROUND";
  if (t >= STRANGE.start + 0.3 && t < METALL.start) {
    text = "THE PROBE GOT THIS FAR";
    color = "#9ff0ff";
  }
  if (t >= METALL.start && t < T_LIQ) { text = "GAS"; color = "#ffcf94"; }
  if (t >= T_LIQ && t < T_MET) { text = "LIQUID"; color = "#ff9a6a"; }
  if (t >= T_MET && t < PAYOFF.start + 0.6) { text = "METAL"; color = METAL; }
  if (!text) return null;
  return (
    <div style={{ position: "absolute", top: 1160, width: "100%", textAlign: "center", zIndex: 45 }}>
      <span style={{ fontFamily: FONT, fontWeight: 700, fontSize: 64, letterSpacing: 3, color, background: "rgba(5,6,12,0.7)", padding: "10px 34px", borderRadius: 20 }}>{text}</span>
    </div>
  );
};

export const JupiterFall: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const phase = t < T_DESCENT ? "orbit" : t < T_PULL ? "descent" : t < T_BACK ? "cut" : "orbit";
  const u = t < T_DESCENT ? t : t - END; // loop: the end replays the approach to frame 0
  const flash = Math.max(
    1 - Math.abs(t - T_DESCENT) / 0.22,
    1 - Math.abs(t - T_PULL) / 0.18,
    1 - Math.abs(t - T_BACK) / 0.18,
    0,
  );
  return (
    <AbsoluteFill style={{ background: "#05060c" }}>
      <Stage3D background="#05060c" dpr={0.6} camera={{ position: [0, 1.4, 8.2], fov: 48 }}>
        {phase === "orbit" ? <OrbitWorld u={u} t={t} /> : phase === "descent" ? <DescentWorld t={t} /> : <CutWorld t={t} />}
      </Stage3D>
      <AbsoluteFill style={{ background: "#fff6e4", opacity: Math.min(1, flash) * 0.85 }} />
      <Hud t={t} />
      <LayerLabel t={t} />
      <HookTitle lines={["INTO JUPITER.", "WHERE'S THE", "GROUND?"]} until={HOOK.end} accent={ACCENT} />
      <SeriesTag name="Why It Happens" n={30} accent={ACCENT} from={HOOK.end + 0.2} until={HOOK.end + 2} />
      <Captions lines={timeline.lines} top={1440} accent={ACCENT} from={HOOK.end + 0.2} />
      <SeriesOutro name="Why It Happens" next={31} accent={ACCENT} />
      <Audio src={staticFile("jupiter-fall/narration.wav")} />
      <Audio src={staticFile("jupiter-fall/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
