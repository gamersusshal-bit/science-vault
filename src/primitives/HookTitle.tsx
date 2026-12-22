import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { FONT } from "./useFonts";

/**
 * The hook question in big text, fully readable on frame 0 (PLAYBOOK 2g). No entrance animation on purpose:
 * viewers decide in the first second, so the words must already be there. Fades out just after `until`.
 * Pass two or three short lines (about 14 characters each). Pair with <Captions from={until} />.
 */
export const HookTitle: React.FC<{ lines: string[]; until: number; accent: string; top?: number }> = ({ lines, until, accent, top = 200 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const o = interpolate(frame / fps, [until, until + 0.2], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (o <= 0) return null;
  const longest = Math.max(...lines.map((l) => l.length));
  const size = Math.min(132, Math.floor(940 / (longest * 0.62)));
  return (
    <div style={{ position: "absolute", top, width: "100%", textAlign: "center", opacity: o, zIndex: 55 }}>
      {lines.map((l, i) => (
        <div
          key={i}
          style={{
            fontFamily: FONT,
            fontWeight: 700,
            fontSize: size,
            lineHeight: 1.04,
            letterSpacing: -2,
            whiteSpace: "nowrap",
            color: i === lines.length - 1 ? accent : "#ffffff",
            WebkitTextStroke: "14px #07080f",
            paintOrder: "stroke fill",
          }}
        >
          {l}
        </div>
      ))}
    </div>
  );
};
