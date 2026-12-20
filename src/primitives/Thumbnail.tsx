import React from "react";
import { AbsoluteFill } from "remotion";
import { FONT, useFonts } from "./useFonts";

export type ThumbSpec = { at: number; text: string[]; accent: string; /** move the scene down by this many px, when the hero sits high */ shiftY?: number };

/**
 * Thumbnail for a Short: one frame of the scene (scripts/thumb.sh picks it with --frame) with the scene's own title and
 * captions covered, and two big lines of text on top. YouTube crops Shorts thumbnails
 * toward the centre on some surfaces, so everything important stays between y=150 and y=1770.
 */
const fit = (line: string) => Math.min(176, Math.floor(980 / (line.length * 0.62)));

export const Thumbnail: React.FC<{ scene: React.FC; spec: ThumbSpec }> = ({ scene: Scene, spec }) => {
  useFonts();
  const [top, ...rest] = spec.text;
  const bottom = rest.join(" ");
  const base: React.CSSProperties = {
    position: "absolute",
    width: "100%",
    textAlign: "center",
    fontFamily: FONT,
    fontWeight: 700,
    lineHeight: 1,
    letterSpacing: -3,
    whiteSpace: "nowrap",
  };
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <AbsoluteFill style={{ transform: `translateY(${spec.shiftY ?? 0}px)` }}>
        <Scene />
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgb(6,8,14) 0px, rgb(6,8,14) 450px, rgba(6,8,14,0) 600px, rgba(6,8,14,0) 1290px, rgb(6,8,14) 1400px, rgb(6,8,14) 1920px)",
        }}
      />
      <div style={{ ...base, top: 330 - fit(top), fontSize: fit(top), color: "#ffffff" }}>{top}</div>
      <div style={{ ...base, top: 1450, fontSize: fit(bottom), color: spec.accent }}>{bottom}</div>
      <div style={{ ...base, top: 1680, fontSize: 52, letterSpacing: 14, color: "rgba(255,255,255,0.7)" }}>LEARNIT</div>
    </AbsoluteFill>
  );
};

/**
 * Thumbnail for a weekly long video (1920x1080, PLAYBOOK section 6): scene frame on the right,
 * two big lines of text on a dark panel on the left. Keep the hero visual in the right 60%.
 */
const fitWide = (line: string) => Math.min(150, Math.floor(820 / (line.length * 0.6)));

export const LandscapeThumbnail: React.FC<{ scene: React.FC; spec: ThumbSpec }> = ({ scene: Scene, spec }) => {
  useFonts();
  const [top, ...rest] = spec.text;
  const bottom = rest.join(" ");
  const base: React.CSSProperties = {
    position: "absolute",
    left: 70,
    width: 860,
    fontFamily: FONT,
    fontWeight: 700,
    lineHeight: 1,
    letterSpacing: -3,
    whiteSpace: "nowrap",
  };
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      <Scene />
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(90deg, rgb(6,8,14) 0px, rgb(6,8,14) 760px, rgba(6,8,14,0) 1000px)",
        }}
      />
      {/* Cover the caption band (top=880) so narration captions never show in the thumbnail. */}
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(6,8,14,0) 0px, rgba(6,8,14,0) 840px, rgb(6,8,14) 880px)" }} />
      <div style={{ ...base, top: 470 - fitWide(top), fontSize: fitWide(top), color: "#ffffff" }}>{top}</div>
      <div style={{ ...base, top: 520, fontSize: fitWide(bottom), color: spec.accent }}>{bottom}</div>
      <div style={{ ...base, top: 900, fontSize: 40, letterSpacing: 12, color: "rgba(255,255,255,0.7)" }}>LEARNIT</div>
    </AbsoluteFill>
  );
};
