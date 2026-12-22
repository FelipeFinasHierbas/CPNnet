import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Img, continueRender, delayRender, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { FAMILY, clampOpts, ease, fontsReady } from "./Reel";

const GOLD = "#FFD27A";
const CYAN = "#6FE3F5";
const RED = "#FF5A6E";
const GREEN = "#4BE3A0";
const LIGHTS = [GOLD, CYAN, RED, GREEN];

type Box = { x: number; y: number; w: number };
type Layout = {
  logo: Box;
  title: Box & { size: number; align: "center" | "left" };
  tree: Box;
  robot: { x: number; y: number; h: number };
  msg: Box & { size: number };
  foot: Box;
};

const layoutFor = (w: number, h: number): Layout => {
  if (w > h)
    return {
      logo: { x: 110, y: 60, w: 250 },
      title: { x: 110, y: 310, w: 900, size: 160, align: "left" },
      tree: { x: 1020, y: 40, w: 720 },
      robot: { x: 1560, y: 580, h: 450 },
      msg: { x: 114, y: 710, w: 800, size: 38 },
      foot: { x: 114, y: 930, w: 800 },
    };
  if (h > 1500)
    return {
      logo: { x: 410, y: 80, w: 260 },
      title: { x: 40, y: 310, w: 1000, size: 138, align: "center" },
      tree: { x: 180, y: 540, w: 720 },
      robot: { x: 735, y: 1090, h: 450 },
      msg: { x: 90, y: 1555, w: 900, size: 40 },
      foot: { x: 90, y: 1745, w: 900 },
    };
  return {
    logo: { x: 450, y: 26, w: 180 },
    title: { x: 40, y: 172, w: 1000, size: 118, align: "center" },
    tree: { x: 270, y: 318, w: 540 },
    robot: { x: 790, y: 700, h: 360 },
    msg: { x: 110, y: 1085, w: 860, size: 31 },
    foot: { x: 90, y: 1230, w: 900 },
  };
};

// ------------------------------------------------------------------ cielo y nieve
const Sky: React.FC = () => {
  const frame = useCurrentFrame();
  const { width: w, height: h } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "radial-gradient(120% 90% at 65% 35%, #1d4a8c 0%, #0d2250 45%, #050d24 100%)" }}>
      <svg width={w} height={h}>
        {/* aurora */}
        {[0, 1, 2].map((i) => {
          const y = h * (0.12 + i * 0.09);
          const s = Math.sin(frame / 40 + i * 2) * 60;
          return (
            <path
              key={i}
              d={`M -100 ${y + s} C ${w * 0.3} ${y - 160 - s}, ${w * 0.65} ${y + 190 + s}, ${w + 100} ${y - 40 - s}`}
              fill="none"
              stroke={[CYAN, GREEN, "#8f7bff"][i]}
              strokeWidth={120}
              opacity={0.09}
              style={{ filter: "blur(45px)" }}
            />
          );
        })}
        {/* rejilla de red en el suelo */}
        {Array.from({ length: 25 }, (_, i) => (
          <line key={`v${i}`} x1={w / 2 + (i - 12) * 45} y1={h * 0.74} x2={w / 2 + (i - 12) * 230} y2={h} stroke={CYAN} strokeOpacity={0.13} strokeWidth={2} />
        ))}
        {Array.from({ length: 9 }, (_, i) => {
          const p = ((i + (frame / 45)) % 9) / 9;
          const y = h * 0.74 + p * p * h * 0.26;
          return <line key={`h${i}`} x1={0} y1={y} x2={w} y2={y} stroke={CYAN} strokeOpacity={0.05 + p * 0.15} strokeWidth={2} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

const Snow: React.FC<{ count: number; layer: string; big?: boolean }> = ({ count, layer, big }) => {
  const frame = useCurrentFrame();
  const { width: w, height: h } = useVideoConfig();
  return (
    <AbsoluteFill>
      <svg width={w} height={h}>
        {Array.from({ length: count }, (_, i) => {
          const r = (k: string) => random(`${layer}-${i}-${k}`);
          const speed = (big ? 3.2 : 1.4) + r("v") * 2;
          const size = big ? 9 + r("s") * 12 : 2 + r("s") * 4;
          const x = r("x") * w + Math.sin(frame / 22 + i) * 22;
          const y = ((r("y") * (h + 80) + frame * speed) % (h + 80)) - 40;
          const o = 0.25 + r("o") * 0.6;
          if (!big) return <circle key={i} cx={x} cy={y} r={size} fill="#fff" opacity={o} />;
          return (
            <g key={i} transform={`translate(${x} ${y}) rotate(${frame * (r("r") - 0.5) * 3})`} stroke="#dff6ff" strokeWidth={2.4} strokeLinecap="round" opacity={o * 0.8}>
              {[0, 60, 120].map((a) => (
                <line key={a} x1={-size} y1={0} x2={size} y2={0} transform={`rotate(${a})`} />
              ))}
              {[0, 60, 120, 180, 240, 300].map((a) => (
                <circle key={a} cx={size} cy={0} r={2.2} fill="#dff6ff" transform={`rotate(${a})`} />
              ))}
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ arbol de circuitos (lienzo 600 x 760)
const TIERS = [150, 230, 310, 390, 470, 550, 630];
const BRANCHES = TIERS.flatMap((y, t) => {
  const half = 60 + t * 36;
  return [-1, 1].flatMap((side) => {
    const main = { d: `M300 ${y - 40} L${300 + side * half * 0.35} ${y} L${300 + side * half} ${y}`, x: 300 + side * half, y, t };
    const sub = { d: `M${300 + side * half * 0.55} ${y} L${300 + side * (half * 0.55 + 26)} ${y - 34} L${300 + side * (half * 0.55 + 44)} ${y - 34}`, x: 300 + side * (half * 0.55 + 44), y: y - 34, t };
    return t === 0 ? [main] : [main, sub];
  });
});

const Star: React.FC<{ r: number }> = ({ r }) => {
  const pts = Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 === 0 ? (i % 4 === 0 ? r : r * 0.62) : r * 0.22;
    return `${Math.cos(a) * rr},${Math.sin(a) * rr}`;
  }).join(" ");
  return <polygon points={pts} fill="#FFF3C4" stroke={GOLD} strokeWidth={3} />;
};

const Gift: React.FC<{ x: number; s: number; color: string; delay: number }> = ({ x, s, color, delay }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const k = spring({ frame: frame - delay, fps, config: { damping: 10 } });
  return (
    <g transform={`translate(${x} ${735}) scale(${k})`}>
      <rect x={-s / 2} y={-s * 0.8} width={s} height={s * 0.8} rx={8} fill={color} />
      <rect x={-s * 0.58} y={-s * 0.95} width={s * 1.16} height={s * 0.22} rx={5} fill={color} stroke="#fff" strokeOpacity={0.35} />
      <rect x={-7} y={-s * 0.95} width={14} height={s * 0.95} fill="#fff" opacity={0.85} />
      <path d={`M0 ${-s * 0.95} c -30 -34 -46 6 0 0 c 46 6 30 -34 0 0`} fill="none" stroke="#fff" strokeWidth={6} />
    </g>
  );
};

const Tree: React.FC<{ box: Box }> = ({ box }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const trunk = interpolate(frame, [20, 70], [0, 1], { ...clampOpts, easing: ease });
  const star = spring({ frame: frame - 125, fps, config: { damping: 9 } });
  const burst = interpolate(frame, [128, 175], [0, 1], clampOpts);
  const aura = interpolate(frame, [70, 150], [0, 1], clampOpts);
  return (
    <svg style={{ position: "absolute", left: box.x, top: box.y, overflow: "visible" }} width={box.w} height={(box.w * 760) / 600} viewBox="0 0 600 760">
      <defs>
        <radialGradient id="aura">
          <stop offset="0" stopColor={CYAN} stopOpacity="0.34" />
          <stop offset="1" stopColor={CYAN} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="halo">
          <stop offset="0" stopColor={GOLD} stopOpacity="0.9" />
          <stop offset="1" stopColor={GOLD} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={300} cy={420} rx={360} ry={390} fill="url(#aura)" opacity={aura} />
      <path d="M300 92 L590 650 L10 650 Z" fill={CYAN} opacity={aura * 0.06} />
      {/* tronco */}
      <line x1={300} y1={732} x2={300} y2={732 - trunk * 640} stroke={CYAN} strokeWidth={9} strokeLinecap="round" />
      {BRANCHES.map((b, i) => {
        const start = 45 + (6 - b.t) * 9;
        const p = interpolate(frame, [start, start + 26], [0, 1], { ...clampOpts, easing: ease });
        const on = spring({ frame: frame - start - 22, fps, config: { damping: 11 } });
        const color = LIGHTS[(i * 3 + b.t) % 4];
        const tw = 0.7 + 0.3 * Math.sin(frame / 6 + i * 1.7);
        const icon = i % 7 === 2 && b.t > 1;
        return (
          <g key={i}>
            <path d={b.d} fill="none" stroke={CYAN} strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - p} opacity={p > 0 ? 0.85 : 0} />
            {/* paquete de datos viajando por la rama */}
            {p >= 1 && (
              <path d={b.d} fill="none" stroke="#fff" strokeWidth={6} strokeLinecap="round" pathLength={1} strokeDasharray="0.07 1" strokeDashoffset={-(((frame + i * 13) % 60) / 60)} opacity={0.9} />
            )}
            <g transform={`translate(${b.x} ${b.y}) scale(${on})`}>
              <circle r={28} fill={color} opacity={0.2 * tw} />
              <circle r={icon ? 20 : 11} fill={color} opacity={tw} />
              {icon ? (
                <g fill="none" stroke="#08214a" strokeWidth={3.2} strokeLinecap="round">
                  <rect x={-8} y={-2} width={16} height={12} rx={2} fill="#08214a" />
                  <path d="M-5 -2 v-4 a5 5 0 0 1 10 0 v4" />
                </g>
              ) : (
                <circle r={4} cx={-3} cy={-3} fill="#fff" />
              )}
            </g>
          </g>
        );
      })}
      {/* guirnaldas */}
      {[[250, 70], [410, 130], [570, 195]].map(([y, half], g) =>
        Array.from({ length: 15 }, (_, i) => {
          const u = i / 14;
          const x = 300 - half + u * half * 2;
          const yy = y - 28 + Math.sin(u * Math.PI) * 46 + u * 18;
          const k = interpolate(frame, [120 + g * 8 + i, 130 + g * 8 + i], [0, 1], clampOpts);
          return <circle key={`${g}-${i}`} cx={x} cy={yy} r={4.5} fill={GOLD} opacity={k * (0.55 + 0.45 * Math.sin(frame / 4 - i * 0.9))} />;
        }),
      )}
      <Gift x={185} s={92} color="#D83A52" delay={130} />
      <Gift x={288} s={66} color="#1FA97A" delay={138} />
      <Gift x={400} s={104} color="#2F6FD0" delay={146} />
      {/* estrella */}
      <g transform={`translate(300 78)`}>
        <circle r={130 * star} fill="url(#halo)" opacity={0.75 + 0.25 * Math.sin(frame / 8)} />
        <g transform={`scale(${star}) rotate(${Math.sin(frame / 30) * 8})`}>
          <Star r={66} />
        </g>
        {burst > 0 && burst < 1 &&
          Array.from({ length: 28 }, (_, i) => {
            const a = (i / 28) * Math.PI * 2;
            const d = 60 + burst * (220 + random(`b${i}`) * 200);
            return <circle key={i} cx={Math.cos(a) * d} cy={Math.sin(a) * d} r={7 * (1 - burst) + 2} fill={LIGHTS[i % 4]} opacity={1 - burst} />;
          })}
      </g>
    </svg>
  );
};

// ------------------------------------------------------------------ mascota con gorro
const Robot: React.FC<{ x: number; y: number; h: number }> = ({ x, y, h }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const w = h * (931 / 1451);
  const k = spring({ frame: frame - 150, fps, config: { damping: 13 } });
  const hat = spring({ frame: frame - 180, fps, config: { damping: 8 } });
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: Math.min(1, k * 2), translate: `0px ${(1 - k) * 260 + Math.sin(frame / 18) * 5}px` }}>
      <Img src={staticFile("mascota.png")} style={{ width: w, height: h, filter: "drop-shadow(0 18px 34px rgba(0,0,0,.45))" }} />
      <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible", opacity: Math.min(1, hat * 3), translate: `0px ${(1 - hat) * -120}px` }} width={w} height={h} viewBox="0 0 931 1451">
        <path d="M250 108 C 290 -130, 560 -190, 720 -60 C 790 -5, 830 70, 838 140 C 790 70, 735 55, 690 115 C 560 40, 390 40, 250 108 Z" fill="#D7263D" />
        <path d="M232 128 C 360 30, 590 30, 712 128 C 722 150, 708 182, 682 176 C 560 108, 385 108, 262 176 C 236 184, 222 150, 232 128 Z" fill="#fff" />
        <circle cx={842} cy={158} r={52} fill="#fff" />
      </svg>
    </div>
  );
};

// ------------------------------------------------------------------ textos
const Words: React.FC<{ layout: Layout }> = ({ layout }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { title, msg, foot, logo } = layout;
  const center = title.align === "center";
  const word = (text: string, from: number, color: string, glow: string) => (
    <div style={{ display: "flex", justifyContent: center ? "center" : "flex-start", lineHeight: 1.04 }}>
      {text.split("").map((ch, i) => {
        const k = spring({ frame: frame - from - i * 2.5, fps, config: { damping: 11 } });
        return (
          <span key={i} style={{ display: "inline-block", color, opacity: Math.min(1, k * 1.6), translate: `0px ${(1 - k) * 60}px`, scale: String(0.5 + 0.5 * k), textShadow: `0 0 34px ${glow}, 0 8px 24px rgba(0,0,0,.5)` }}>
            {ch}
          </span>
        );
      })}
    </div>
  );
  const fadeUp = (from: number) => ({
    opacity: interpolate(frame, [from, from + 20], [0, 1], clampOpts),
    translate: `0px ${interpolate(frame, [from, from + 26], [40, 0], { ...clampOpts, easing: ease })}px`,
  });
  return (
    <AbsoluteFill style={{ fontFamily: FAMILY }}>
      <Img src={staticFile("logo-blanco.png")} style={{ position: "absolute", left: logo.x, top: logo.y, width: logo.w, opacity: interpolate(frame, [5, 30], [0, 1], clampOpts) }} />
      <div style={{ position: "absolute", left: title.x, top: title.y, width: title.w, fontSize: title.size, fontWeight: 800, letterSpacing: -3 }}>
        {center ? (
          <div style={{ display: "flex", justifyContent: "center", gap: title.size * 0.28 }}>
            {word("Feliz", 185, "#fff", "rgba(111,227,245,.55)")}
            {word("Navidad", 198, GOLD, "rgba(255,190,80,.7)")}
          </div>
        ) : (
          <>
            {word("Feliz", 185, "#fff", "rgba(111,227,245,.55)")}
            {word("Navidad", 198, GOLD, "rgba(255,190,80,.7)")}
          </>
        )}
      </div>
      <div style={{ position: "absolute", left: msg.x, top: msg.y, width: msg.w, textAlign: title.align, color: "#fff", fontSize: msg.size, fontWeight: 600, lineHeight: 1.36, textShadow: "0 4px 18px rgba(0,0,0,.7)", ...fadeUp(245) }}>
        Que la magia de estas fiestas te mantenga <span style={{ color: CYAN, fontWeight: 800 }}>conectado y protegido</span> junto a los tuyos.
      </div>
      <div style={{ position: "absolute", left: foot.x, top: foot.y, width: foot.w, display: "flex", alignItems: "center", justifyContent: center ? "center" : "flex-start", gap: 30, ...fadeUp(280) }}>
        <div style={{ display: "flex", gap: 12 }}>
          {["cl", "pe", "us", "co"].map((c) => (
            <Img key={c} src={staticFile(`flags/${c}.svg`)} style={{ width: 50, height: 50, borderRadius: "50%", objectFit: "cover" }} />
          ))}
        </div>
        <div style={{ borderRadius: 999, padding: "12px 30px", border: `2px solid ${GOLD}`, background: "rgba(5,13,36,.6)", color: "#fff", fontSize: 28, fontWeight: 700 }}>#CPNnetPartners</div>
      </div>
    </AbsoluteFill>
  );
};

export const Navidad: React.FC = () => {
  const [handle] = useState(() => delayRender("fuentes"));
  useEffect(() => {
    fontsReady.then(() => continueRender(handle));
  }, [handle]);
  const { width, height } = useVideoConfig();
  const layout = layoutFor(width, height);
  return (
    <AbsoluteFill>
      <Audio src={staticFile("navidad.wav")} />
      <Sky />
      <Snow count={130} layer="fondo" />
      <Tree box={layout.tree} />
      <Robot {...layout.robot} />
      <Words layout={layout} />
      <Snow count={22} layer="frente" big />
    </AbsoluteFill>
  );
};
