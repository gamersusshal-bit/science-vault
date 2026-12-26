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
import timelineJson from "../../../videos/phone-buzz/timeline.json";

// 3D look (PLAYBOOK 2g test, technology on even dates). Palette: plum night room, walnut table under a warm lamp,
// graphite phone, hot-pink accent for the moving weight, copper coil. A generic phone and motors drawn from simple
// shapes, not to scale and not any real product.
const timeline = timelineJson as { duration: number; lines: Line[] };
const line = (id: string) => timeline.lines.find((l) => l.id === id)!;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const at = (id: string, w: string) => line(id).words.find((x) => norm(x.text).startsWith(w))!.start;

const ACCENT = "#ff5fa2";
const BG = "#1a1224";
const WOOD = "#8a5a3b";
const COPPER = "#e08a4f";
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ease = Easing.inOut(Easing.cubic);
const ramp = (t: number, a: number, b: number, e: (x: number) => number = ease) => interpolate(t, [a, b], [0, 1], { ...clamp, easing: e });
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixV = (a: number[], b: number[], k: number) => a.map((v, i) => mix(v, b[i], k)) as [number, number, number];

const HOOK = line("hook");
const EDGE = line("edge");
const MOTOR = line("motor");
const BAL = line("balance");
const YANK = line("yank");
const COIL = line("coil");
const PAYOFF = line("payoff");
const END = timeline.duration;
const T_INSIDE = at("edge", "now");
const T_LOPSIDED = at("motor", "lopsided");
const T_BALANCE = at("balance", "balance");
const T_STOPS = at("balance", "stops");
const T_ONE = at("yank", "one");
const T_OTHER = at("yank", "other");
const T_OVER = at("yank", "over");
const T_MANY = at("coil", "many");
const T_WEIGHT = at("coil", "weight");
const T_SHOVED = at("coil", "shoved");
const T_COIL = at("coil", "coil");

// worlds (each cut hides behind a short flash)
const W_MOTOR1 = MOTOR.start - 0.08;
const W_TABLE2 = BAL.start + 0.55;
const W_MOTOR2 = YANK.start - 0.06;
const W_TABLE3 = COIL.start - 0.06;
const W_LRA = T_MANY - 0.1;
const W_TABLE4 = PAYOFF.start - 0.1;

// buzzing on/off over the whole video
const buzzing = (t: number) => {
  if (t < T_STOPS) return 1 - ramp(t, T_BALANCE + 0.6, T_STOPS + 0.1);
  if (t < YANK.start) return 0;
  if (t < END - 0.9) return ramp(t, T_OVER - 0.3, T_OVER + 0.2);
  return 1 - ramp(t, END - 0.9, END - 0.5);
};

// ---------- helpers ----------
const roundedRect = (w: number, h: number, r: number) => {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
};

const Rig: React.FC<{ pos: number[]; look: number[]; fov: number }> = ({ pos, look, fov }) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    camera.position.set(pos[0], pos[1], pos[2]);
    camera.up.set(0, 1, 0);
    camera.lookAt(look[0], look[1], look[2]);
    (camera as THREE.PerspectiveCamera).fov = fov;
    camera.updateProjectionMatrix();
  });
  return null;
};

// ---------- the eccentric weight motor (used inside the phone and in close-up) ----------
const ErmMotor: React.FC<{ angle: number; balanced: number; arrow?: number; shake?: number }> = ({ angle, balanced, arrow = 0 }) => (
  <group>
    {/* can */}
    <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[0.6, 0.6, 2.2, 40]} />
      <meshStandardMaterial color="#c9ced6" metalness={0.85} roughness={0.28} />
    </mesh>
    <mesh position={[-1.13, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.45, 0.45, 0.08, 32]} />
      <meshStandardMaterial color="#2c2f36" roughness={0.6} />
    </mesh>
    {/* wires */}
    <mesh position={[-1.35, 0.18, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.05, 0.05, 0.5, 8]} />
      <meshStandardMaterial color="#d33" />
    </mesh>
    <mesh position={[-1.35, -0.18, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.05, 0.05, 0.5, 8]} />
      <meshStandardMaterial color="#222" />
    </mesh>
    {/* shaft */}
    <mesh position={[1.35, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.07, 0.07, 0.6, 12]} />
      <meshStandardMaterial color="#e9ecf0" metalness={0.9} roughness={0.2} />
    </mesh>
    {/* the lopsided weight: a half disc on the shaft, plus its balancing twin */}
    <group position={[1.55, 0, 0]} rotation={[angle, 0, 0]}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.85, 0.85, 0.42, 40, 1, false, 0, Math.PI]} />
        <meshStandardMaterial color={ACCENT} metalness={0.4} roughness={0.35} emissive={ACCENT} emissiveIntensity={0.15} side={THREE.DoubleSide} />
      </mesh>
      {balanced > 0.01 && (
        <mesh rotation={[0, 0, Math.PI / 2]} position={[mix(1.6, 0, balanced), 0, 0]}>
          <cylinderGeometry args={[0.85, 0.85, 0.42, 40, 1, false, Math.PI, Math.PI]} />
          <meshStandardMaterial color="#9aa3b2" metalness={0.6} roughness={0.35} side={THREE.DoubleSide} transparent opacity={Math.min(1, balanced * 1.5)} />
        </mesh>
      )}
      {/* the pull, pointing at the heavy side */}
      {arrow > 0.01 && (
        <group>
          <mesh position={[0.32, 0, 1.15 * arrow]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.09, 0.09, 0.7 * arrow, 12]} />
            <meshBasicMaterial color="#fff3a8" />
          </mesh>
          <mesh position={[0.32, 0, 1.6 * arrow]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[0.26, 0.5, 20]} />
            <meshBasicMaterial color="#fff3a8" />
          </mesh>
        </group>
      )}
    </group>
  </group>
);

// direction of the heavy side for a given spin angle (in the y-z plane)
const pullDir = (angle: number) => [0, -Math.sin(angle), Math.cos(angle)];

// ---------- the phone on the table ----------
const PHONE_W = 1.5;
const PHONE_L = 3.1;
const PHONE_H = 0.16;
const TABLE_EDGE = 3.3;

const Phone: React.FC<{ t: number; xray: number; lift: number; ring: number; motorAngle: number; balanced: number; noGlass?: boolean }> = ({ t, xray, lift, ring, motorAngle, balanced, noGlass = false }) => {
  const shellGeo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(roundedRect(PHONE_W, PHONE_L, 0.22), { depth: PHONE_H, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 4, curveSegments: 12 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, -PHONE_H / 2, 0);
    return g;
  }, []);
  const screenGeo = useMemo(() => {
    const g = new THREE.ShapeGeometry(roundedRect(PHONE_W - 0.14, PHONE_L - 0.16, 0.17), 12);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const pulse = 0.5 + 0.5 * Math.sin(t * 9);
  const shellO = mix(1, 0.18, xray);
  return (
    <group>
      <mesh geometry={shellGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#2d3140" metalness={0.5} roughness={0.35} transparent={xray > 0.01} opacity={shellO} depthWrite={xray < 0.5} />
      </mesh>
      {/* glass + glowing screen, lifts off when we look inside */}
      <group visible={!noGlass} position={[0, PHONE_H / 2 + 0.045 + lift * 1.6, -lift * 0.4]} rotation={[-lift * 0.5, 0, 0]}>
        <mesh geometry={screenGeo}>
          <meshStandardMaterial color="#0d0f18" roughness={0.1} metalness={0.2} emissive={ACCENT} emissiveIntensity={0.18 * ring} transparent opacity={1 - lift * 0.85} />
        </mesh>
        {/* an abstract incoming-call pulse: rings, no real interface */}
        {[0, 1, 2].map((i) => {
          const k = (t * 0.9 + i / 3) % 1;
          return (
            <mesh key={i} position={[0, 0.006, -0.2]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.2 + k * 0.5, 0.25 + k * 0.5, 40]} />
              <meshBasicMaterial color={ACCENT} transparent opacity={(1 - k) * ring * (1 - lift)} />
            </mesh>
          );
        })}
        <mesh position={[0, 0.007, -0.2]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.2 + 0.03 * pulse, 32]} />
          <meshBasicMaterial color={ACCENT} transparent opacity={ring * (1 - lift)} />
        </mesh>
      </group>
      {/* insides, seen when the phone turns see-through */}
      {xray > 0.01 && (
        <group>
          <mesh position={[0, 0, 0.45]}>
            <boxGeometry args={[1.1, 0.1, 1.6]} />
            <meshStandardMaterial color="#3e4b6b" transparent opacity={xray} />
          </mesh>
          <mesh position={[0, 0.02, -0.95]}>
            <boxGeometry args={[1.2, 0.06, 0.9]} />
            <meshStandardMaterial color="#1f6b4a" transparent opacity={xray} />
          </mesh>
          <group position={[0.22, 0.08, -1.1]} scale={0.22}>
            <ErmMotor angle={motorAngle} balanced={balanced} />
          </group>
          {/* glow marking the motor */}
          <mesh position={[0.42, 0.1, -1.1]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.32, 32]} />
            <meshBasicMaterial color={ACCENT} transparent opacity={0.35 * xray * (0.6 + 0.4 * pulse)} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        </group>
      )}
    </group>
  );
};

const Table: React.FC<{ edgeGlow: number }> = ({ edgeGlow }) => (
  <group>
    <mesh position={[TABLE_EDGE - 8, -0.25, 0]} receiveShadow>
      <boxGeometry args={[16, 0.5, 12]} />
      <meshStandardMaterial color={WOOD} roughness={0.7} />
    </mesh>
    {/* wood grain stripes */}
    {Array.from({ length: 14 }, (_, i) => (
      <mesh key={i} position={[TABLE_EDGE - 8, 0.002, -5.5 + i * 0.85]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[16, 0.05]} />
        <meshBasicMaterial color="#6e4429" transparent opacity={0.5} />
      </mesh>
    ))}
    {/* the edge: glowing line */}
    <mesh position={[TABLE_EDGE - 0.05, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.1, 12]} />
      <meshBasicMaterial color={ACCENT} transparent opacity={0.25 + 0.6 * edgeGlow} />
    </mesh>
    {/* floor far below */}
    <mesh position={[0, -7, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[80, 80]} />
      <meshStandardMaterial color="#241a2c" roughness={1} />
    </mesh>
    {/* back wall */}
    <mesh position={[0, 4, -9]}>
      <planeGeometry args={[60, 30]} />
      <meshStandardMaterial color="#2b1d36" roughness={1} />
    </mesh>
  </group>
);

// phone position along the table (the physical meter: distance to the edge)
const phoneX = (t: number) => {
  const a = mix(-1.9, 0.4, ramp(t, 0, BAL.start, (x) => x)) + 0.5 * ramp(t, 0.35, 0.9, Easing.out(Easing.cubic)); // skids, then creeps until the weight is balanced
  const b = mix(0, 1.25, ramp(t, T_OVER, COIL.end, (x) => x)); // creeps again after it's unbalanced
  return Math.min(a + b, TABLE_EDGE - 0.35);
};

// ---------- world 3: the linear resonant actuator ----------
const LraWorld: React.FC<{ t: number }> = ({ t }) => {
  const drive = ramp(t, T_WEIGHT - 0.2, T_WEIGHT + 0.3);
  const slam = t > T_COIL ? Math.exp(-(t - T_COIL) * 4) : 0;
  const amp = 0.28 + 0.25 * slam;
  const y = 0.1 + Math.sin(t * 2 * Math.PI * 2.2) * amp * drive;
  const coilGlow = Math.max(0, -Math.sin(t * 2 * Math.PI * 2.2)) * drive + slam;
  const springGeo = useMemo(() => new THREE.BufferGeometry(), []);
  const top = 1.55;
  const bottom = y + 0.32;
  const helix = useMemo(() => {
    class Helix extends THREE.Curve<THREE.Vector3> {
      constructor(private y0: number, private y1: number) { super(); }
      getPoint(u: number) { const a = u * Math.PI * 2 * 6; return new THREE.Vector3(Math.cos(a) * 0.55, mix(this.y0, this.y1, u), Math.sin(a) * 0.55); }
    }
    return new THREE.TubeGeometry(new Helix(top, bottom), 220, 0.045, 8, false);
  }, [bottom]);
  springGeo.dispose();
  return (
    <group>
      {/* housing: a see-through puck */}
      <mesh>
        <cylinderGeometry args={[1.25, 1.25, 3.4, 48, 1, true]} />
        <meshStandardMaterial color="#cfd6e6" transparent opacity={0.13} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <mesh position={[0, 1.72, 0]}>
        <cylinderGeometry args={[1.3, 1.3, 0.1, 48]} />
        <meshStandardMaterial color="#9aa3b2" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, -1.72, 0]} receiveShadow>
        <cylinderGeometry args={[1.3, 1.3, 0.1, 48]} />
        <meshStandardMaterial color="#9aa3b2" metalness={0.7} roughness={0.3} />
      </mesh>
      {/* spring */}
      <mesh geometry={helix}>
        <meshStandardMaterial color="#e9ecf0" metalness={0.9} roughness={0.25} />
      </mesh>
      {/* the moving weight (a magnet) */}
      <mesh position={[0, y, 0]} castShadow>
        <cylinderGeometry args={[0.8, 0.8, 0.6, 40]} />
        <meshStandardMaterial color={ACCENT} metalness={0.4} roughness={0.35} emissive={ACCENT} emissiveIntensity={0.2 + 0.4 * coilGlow} />
      </mesh>
      {/* fixed coil below */}
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[0, -1.15 + i * 0.13, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.72, 0.07, 10, 40]} />
          <meshStandardMaterial color={COPPER} metalness={0.8} roughness={0.3} emissive="#ff9a4a" emissiveIntensity={1.2 * coilGlow} />
        </mesh>
      ))}
      {/* the one axis it moves along */}
      {[1, -1].map((s) => (
        <mesh key={s} position={[1.9, 0.1 + s * 0.9, 0]} rotation={[s > 0 ? 0 : Math.PI, 0, 0]}>
          <coneGeometry args={[0.2, 0.45, 20]} />
          <meshBasicMaterial color="#fff3a8" transparent opacity={drive} />
        </mesh>
      ))}
      <mesh position={[1.9, 0.1, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 1.5, 10]} />
        <meshBasicMaterial color="#fff3a8" transparent opacity={drive} />
      </mesh>
      <pointLight position={[0, -1, 1.5]} intensity={8 * coilGlow} distance={6} color="#ff9a4a" />
    </group>
  );
};

// ---------- cameras ----------
type Shot = { pos: number[]; look: number[]; fov: number };
const blend = (a: Shot, b: Shot, k: number): Shot => ({ pos: mixV(a.pos, b.pos, k), look: mixV(a.look, b.look, k), fov: mix(a.fov, b.fov, k) });

const camAt = (t: number, px: number): Shot => {
  const HERO: Shot = { pos: [px - 0.6, 1.5, 3.6], look: [px, 0.05, 0], fov: 46 };
  if (t < W_MOTOR1) {
    const close: Shot = { pos: [px - 2.4, 2.1, 3.6], look: [px, 0.1, -0.1], fov: 46 };
    const wide: Shot = { pos: [px - 3.6, 3.4, 5.4], look: [px + 1.2, 0, 0], fov: 46 };
    const inside: Shot = { pos: [px + 0.6, 2.0, 0.4], look: [px + 0.3, 0, -1.1], fov: 40 };
    let s = blend(close, HERO, ramp(t, 0.2, 1.4));
    s = blend(s, wide, ramp(t, EDGE.start - 0.1, EDGE.start + 1.0));
    s = blend(s, inside, ramp(t, T_INSIDE, W_MOTOR1, Easing.in(Easing.cubic)));
    return s;
  }
  if (t < W_TABLE2 || (t >= W_MOTOR2 && t < W_TABLE3)) {
    const a: Shot = { pos: [4.6, 2.3, 6.4], look: [0.5, -0.1, 0], fov: 40 };
    const b: Shot = { pos: [3.6, 3.0, 5.4], look: [0.8, -0.1, 0], fov: 38 };
    const c: Shot = { pos: [9.6, 1.9, 1.6], look: [1.3, -0.1, 0], fov: 40 }; // end-on, to see the weight swing
    if (t < W_TABLE2) return blend(a, b, ramp(t, W_MOTOR1, W_TABLE2, (x) => x));
    return blend(c, a, ramp(t, T_OVER, W_TABLE3));
  }
  if (t >= W_LRA && t < W_TABLE4) {
    const a: Shot = { pos: [1.6, 2.2, 7.0], look: [0, 0, 0], fov: 44 };
    const b: Shot = { pos: [-1.6, 1.1, 6.3], look: [0, 0, 0], fov: 42 };
    return blend(a, b, ramp(t, W_LRA, W_TABLE4, (x) => x));
  }
  // table worlds
  const top: Shot = { pos: [px + 0.2, 4.6, 1.4], look: [px, 0, -0.3], fov: 44 };
  if (t < W_MOTOR2) return blend(top, { ...top, pos: [px - 0.6, 4.0, 2.2] }, ramp(t, W_TABLE2, W_MOTOR2, (x) => x));
  const edgeShot: Shot = { pos: [TABLE_EDGE + 1.8, 0.9, 2.8], look: [px, 0, 0], fov: 46 };
  if (t < W_LRA) return blend(edgeShot, { ...edgeShot, pos: [TABLE_EDGE + 1.2, 0.5, 2.4] }, ramp(t, W_TABLE3, W_LRA, (x) => x));
  return blend(edgeShot, HERO, ramp(t, W_TABLE4, PAYOFF.start + 1.6));
};

// ---------- overlays ----------
const Label: React.FC<{ t: number }> = ({ t }) => {
  let text = "";
  let color = "#ffffff";
  if (t >= EDGE.start && t < T_INSIDE) { text = "WATCH THE EDGE"; color = ACCENT; }
  if (t >= MOTOR.start + 0.1 && t < T_LOPSIDED) text = "VIBRATION MOTOR";
  if (t >= T_LOPSIDED && t < BAL.start) { text = "LOPSIDED WEIGHT"; color = ACCENT; }
  if (t >= T_STOPS - 0.1 && t < YANK.start) text = "BALANCED = NO BUZZ";
  if (t >= T_ONE - 0.3 && t < T_OVER) { text = "IT PULLS THE PHONE"; color = "#fff3a8"; }
  if (t >= W_TABLE3 + 0.2 && t < W_LRA) { text = "ALMOST OVER THE EDGE"; color = ACCENT; }
  if (t >= W_LRA + 0.1 && t < T_WEIGHT) text = "NOTHING SPINS";
  if (t >= T_WEIGHT && t < W_TABLE4) { text = "WEIGHT · SPRING · COIL"; color = ACCENT; }
  if (!text) return null;
  return (
    <div style={{ position: "absolute", top: 1250, width: "100%", textAlign: "center", zIndex: 45 }}>
      <span style={{ fontFamily: FONT, fontWeight: 700, fontSize: 58, letterSpacing: 3, color, background: "rgba(20,10,28,0.78)", padding: "10px 30px", borderRadius: 20 }}>{text}</span>
    </div>
  );
};

const Simplified: React.FC<{ t: number }> = ({ t }) => {
  const on = (t >= W_MOTOR1 && t < W_TABLE2) || (t >= W_LRA && t < W_TABLE4);
  if (!on) return null;
  return (
    <div style={{ position: "absolute", top: 250, left: 56, zIndex: 40, fontFamily: FONT, fontSize: 34, fontWeight: 700, letterSpacing: 2, color: "#d9cfe6", background: "rgba(20,10,28,0.6)", padding: "8px 20px", borderRadius: 14 }}>
      SIMPLIFIED · NOT TO SCALE
    </div>
  );
};

export const PhoneBuzz: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const buzz = buzzing(t);
  // spin angle of the weight: fast while buzzing; slowed to a visible half turn on "one way, then the other"
  const slow = ramp(t, T_ONE - 0.6, T_ONE - 0.2) * (1 - ramp(t, T_OVER - 0.2, T_OVER + 0.1));
  const spinRate = 7.3; // rad per second of video, deliberately visible (real motors spin far faster)
  const stopAt = T_STOPS + 0.1;
  let motorAngle: number;
  if (t < stopAt) motorAngle = t * spinRate * (t < T_BALANCE ? 1 : 1);
  else if (t < YANK.start) motorAngle = stopAt * spinRate;
  else if (t < T_ONE - 0.2) motorAngle = stopAt * spinRate + (t - YANK.start) * spinRate * 0.7;
  else if (t < T_OVER) motorAngle = mix(0, Math.PI, ramp(t, T_ONE - 0.1, T_OTHER + 0.15)) + Math.PI * 20;
  else motorAngle = Math.PI * 21 + (t - T_OVER) * spinRate * 1.6;
  void slow;
  const balanced = ramp(t, T_BALANCE, T_BALANCE + 0.6, Easing.out(Easing.back(1.3))) * (1 - ramp(t, YANK.start - 0.05, YANK.start + 0.35));

  // phone jitter from the pull
  const dir = pullDir(motorAngle);
  const yankAmp = t >= T_ONE - 0.2 && t < T_OVER ? 0.3 : 0.04;
  const px = phoneX(t);
  const hopK = t < 2.6 ? Math.exp(-t * 0.9) : 0;
  const hop = Math.abs(Math.sin(t * 8.5 + 1.2)) * 0.32 * hopK;
  const tilt = Math.sin(t * 8.5 + 1.2) * 0.22 * hopK;
  const jx = (Math.sin(t * 61) * 0.025 + Math.sin(t * 37) * 0.015) * buzz;
  const jz = Math.cos(t * 53) * 0.025 * buzz;
  const yaw = 0.35 + Math.sin(t * 0.9) * 0.05 + Math.sin(t * 47) * 0.02 * buzz + 0.2 * ramp(t, 0, BAL.start, (x) => x);
  const xray = ramp(t, T_INSIDE - 0.2, T_INSIDE + 0.3) * (1 - ramp(t, W_TABLE3, W_TABLE3 + 0.3)) + ramp(t, W_TABLE2 - 0.01, W_TABLE2) * 0;
  const xrayVis = t < W_MOTOR1 ? xray : t >= W_TABLE2 && t < W_MOTOR2 ? 1 : 0;
  const lift = t < W_MOTOR1 ? ramp(t, T_INSIDE, W_MOTOR1) : 0;
  const ring = buzz;

  const shot = camAt(t, px);
  const shake = buzz * 0.012;
  const camPos = [shot.pos[0] + Math.sin(t * 71) * shake, shot.pos[1] + Math.cos(t * 67) * shake, shot.pos[2]];

  const flashAt = (c: number) => Math.max(0, 1 - Math.abs(t - c) / 0.13);
  const flash = Math.max(flashAt(W_MOTOR1), flashAt(W_TABLE2), flashAt(W_MOTOR2), flashAt(W_TABLE3), flashAt(W_LRA), flashAt(W_TABLE4), flashAt(T_STOPS + 0.1) * 0.0);

  const inMotor = (t >= W_MOTOR1 && t < W_TABLE2) || (t >= W_MOTOR2 && t < W_TABLE3);
  const inLra = t >= W_LRA && t < W_TABLE4;
  const motorShake = inMotor ? (t >= W_MOTOR2 ? yankAmp : 0.06) * (t < W_TABLE2 ? 1 - balanced : 1) * (t >= W_MOTOR2 && t < T_ONE - 0.2 ? ramp(t, W_MOTOR2, W_MOTOR2 + 0.3) * 0.3 : 1) : 0;
  const arrow = t >= W_MOTOR2 ? ramp(t, YANK.start + 0.1, YANK.start + 0.5) : 0;

  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage3D background={BG} dpr={0.6} camera={{ position: [0, 1.5, 3.6], fov: 46 }}>
        <Rig pos={camPos} look={shot.look} fov={shot.fov} />
        <fog attach="fog" args={[BG, 10, 30]} />
        <spotLight position={[0.5, 7, 2]} angle={0.7} penumbra={0.6} intensity={60} color="#ffd9b0" castShadow />
        <pointLight position={[-3, 2, 3]} intensity={6} distance={14} color="#c9a8ff" />
        {!inMotor && !inLra && (
          <group>
            <Table edgeGlow={ramp(t, EDGE.start, EDGE.start + 0.4) * (1 - ramp(t, T_INSIDE, T_INSIDE + 0.3)) + (t >= W_TABLE3 && t < W_LRA ? 1 : 0)} />
            <group position={[px + jx + dir[2] * (t >= W_MOTOR2 ? 0.02 : 0), PHONE_H / 2 + 0.04 + hop, jz]} rotation={[tilt * 0.6, yaw, tilt]}>
              <Phone t={t} xray={xrayVis} lift={lift} ring={ring} motorAngle={motorAngle} balanced={balanced} noGlass={t >= W_TABLE2 && t < W_MOTOR2} />
            </group>
            {/* buzz arcs */}
            {buzz > 0.05 &&
              [1, -1].map((s) =>
                [0, 1].map((i) => {
                  const k = (t * 3 + i * 0.5) % 1;
                  return (
                    <mesh key={`${s}${i}`} position={[px, 0.12, 0]} rotation={[-Math.PI / 2, 0, yaw + (s > 0 ? 0 : Math.PI)]}>
                      <ringGeometry args={[1.75 + k * 0.6, 1.83 + k * 0.6, 32, 1, -0.6, 1.2]} />
                      <meshBasicMaterial color="#ffffff" transparent opacity={(1 - k) * 0.6 * buzz} side={THREE.DoubleSide} />
                    </mesh>
                  );
                })
              )}
          </group>
        )}
        {inMotor && (
          <group>
            {/* a slab of the phone's frame the motor is fixed to */}
            <group position={[dir[0] * motorShake, dir[1] * motorShake, dir[2] * motorShake]}>
              <mesh position={[0.4, -0.75, 0]} receiveShadow>
                <boxGeometry args={[5, 0.3, 3.2]} />
                <meshStandardMaterial color="#2d3140" metalness={0.5} roughness={0.4} />
              </mesh>
              <mesh position={[-0.2, -0.6, 0]}>
                <boxGeometry args={[2.6, 0.06, 1.4]} />
                <meshStandardMaterial color="#1f6b4a" />
              </mesh>
              <ErmMotor angle={motorAngle} balanced={t < W_TABLE2 ? balanced : 0} arrow={arrow} />
            </group>
            {/* ghost of where the slab rests, so the yank is visible */}
            {t >= W_MOTOR2 && (
              <mesh position={[0.4, -0.75, 0]}>
                <boxGeometry args={[5.02, 0.31, 3.22]} />
                <meshBasicMaterial color="#ffffff" wireframe transparent opacity={0.18} />
              </mesh>
            )}
          </group>
        )}
        {inLra && <LraWorld t={t} />}
      </Stage3D>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 45%, #ffffff 0%, #ffb3d4 60%, rgba(0,0,0,0) 100%)", opacity: flash * 0.8 }} />
      <Simplified t={t} />
      <Label t={t} />
      <HookTitle lines={["IT'S BUZZING.", "WHAT'S MOVING", "INSIDE?"]} until={HOOK.end} accent={ACCENT} />
      <SeriesTag name="How It Works" n={36} accent={ACCENT} from={HOOK.end + 0.2} until={HOOK.end + 2} />
      <Captions lines={timeline.lines} top={1440} accent={ACCENT} from={HOOK.end + 0.2} />
      <SeriesOutro name="How It Works" next={37} accent={ACCENT} />
      <Audio src={staticFile("phone-buzz/narration.wav")} />
      <Audio src={staticFile("phone-buzz/bed.wav")} volume={0.6} />
    </AbsoluteFill>
  );
};
