import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { useVideoConfig } from "remotion";

/**
 * Full-bleed 3D stage for a vertical Short (PLAYBOOK 2g, the 3D-look test).
 * Key + fill + rim light and soft shadows, so plain shapes read as a real 3D scene.
 * Drive every movement from useCurrentFrame(), never from useFrame() or a clock:
 * Remotion renders frames out of order.
 */
export const Stage3D: React.FC<{
  children: React.ReactNode;
  background?: string;
  camera?: { position: [number, number, number]; fov?: number };
  /** WebGL resolution scale; below 1 renders faster in software GL (HTML text on top stays sharp) */
  dpr?: number;
}> = ({ children, background = "#1b2a4a", camera = { position: [0, 1.2, 9], fov: 42 }, dpr = 1 }) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas width={width} height={height} dpr={dpr} shadows camera={{ position: camera.position, fov: camera.fov ?? 42 }} style={{ position: "absolute" }}>
      <color attach="background" args={[background]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[5, 9, 6]} intensity={2.4} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} />
      <directionalLight position={[-6, 3, 2]} intensity={0.7} color="#9cc4ff" />
      <directionalLight position={[0, 4, -8]} intensity={1.6} color="#ffd9a8" />
      {children}
    </ThreeCanvas>
  );
};
