import React, { useEffect, useState } from "react";
import { AbsoluteFill, Audio, Img, continueRender, delayRender, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { FAMILY, clampOpts, ease, fontsReady } from "./Reel";

const GOLD = "#FFD27A";
const CYAN = "#6FE3F5";
const COLORS = [GOLD, CYAN, "#FF5A6E", "#4BE3A0", "#B79CFF", "#FFFFFF"];
// todas las marcas publicadas en cpnnetsecurity.com (public/marcas, logos a color del sitio)
const MARCAS = ["sophos", "aikido", "vicarius", "sonicwall", "action1", "algosec", "appgate", "cymulate", "faronics", "goto", "hacknoid", "ironchip", "kriptos", "lastpass", "ridge", "safetica", "seceon", "segura", "stellarcyber", "teramind", "veracode"];
// zona segura del reel: x 100-980, y 200-1550

const Fondo: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "radial-gradient(120% 80% at 50% 40%, #1d3f7d 0%, #0b1b42 48%, #040a1c 100%)" }}>
      <svg width={1080} height={1920}>
        {/* rayos de luz girando */}
        <g transform={`translate(540 820) rotate(${frame * 0.25})`} opacity={0.07}>
          {Array.from({ length: 18 }, (_, i) => (
            <path key={i} d="M0 0 L1500 -90 L1500 90 Z" fill={i % 2 ? GOLD : CYAN} transform={`rotate(${i * 20})`} />
          ))}
        </g>
        {/* polvo dorado que sube */}
        {Array.from({ length: 110 }, (_, i) => {
          const r = (k: string) => random(`p${i}${k}`);
          const y = 1960 - ((r("y") * 2000 + frame * (1 + r("v") * 3)) % 2000);
          return <circle key={i} cx={r("x") * 1080 + Math.sin(frame / 20 + i) * 18} cy={y} r={1.5 + r("s") * 4.5} fill={i % 4 ? GOLD : "#fff"} opacity={(0.2 + r("o") * 0.6) * (0.6 + 0.4 * Math.sin(frame / 7 + i))} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

const Fuegos: React.FC<{ shots: number[][] }> = ({ shots }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}>
        {shots.map(([from, x, y, size], s) => {
          const subida = interpolate(frame, [from - 14, from], [0, 1], clampOpts);
          const p = interpolate(frame, [from, from + 42], [0, 1], { ...clampOpts, easing: ease });
          const color = COLORS[s % 5];
          if (subida > 0 && subida < 1) return <line key={s} x1={x} y1={y + 420 * (1 - subida) + 90} x2={x} y2={y + 420 * (1 - subida)} stroke={color} strokeWidth={6} strokeLinecap="round" />;
          if (p <= 0 || p >= 1) return null;
          return (
            <g key={s} transform={`translate(${x} ${y + p * p * 70})`} opacity={1 - p ** 3}>
              {Array.from({ length: 34 }, (_, i) => {
                const a = (i / 34) * Math.PI * 2;
                const d = p * size * (i % 2 ? 0.65 : 1);
                return (
                  <g key={i}>
                    <line x1={Math.cos(a) * d * 0.7} y1={Math.sin(a) * d * 0.7} x2={Math.cos(a) * d} y2={Math.sin(a) * d} stroke={color} strokeWidth={4} strokeLinecap="round" />
                    <circle cx={Math.cos(a) * d} cy={Math.sin(a) * d} r={5} fill="#fff" />
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

const Confeti: React.FC<{ from: number }> = ({ from }) => {
  const frame = useCurrentFrame() - from;
  if (frame < 0) return null;
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}>
        {Array.from({ length: 90 }, (_, i) => {
          const r = (k: string) => random(`c${i}${k}`);
          const y = -100 - r("y") * 900 + frame * (9 + r("v") * 10);
          return <rect key={i} x={-8} y={-13} width={16} height={26} rx={3} fill={COLORS[i % 6]} opacity={0.9} transform={`translate(${r("x") * 1080 + Math.sin(frame / 9 + i) * 30} ${y}) rotate(${frame * (r("r") * 20 - 10)}) scale(${Math.cos(frame / 5 + i)} 1)`} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

const salida = (frame: number, fin: number) => ({
  opacity: interpolate(frame, [fin - 12, fin], [1, 0], clampOpts),
  scale: String(interpolate(frame, [fin - 12, fin], [1, 1.18], clampOpts)),
});

const sube = (frame: number, from: number) => ({
  opacity: interpolate(frame, [from, from + 16], [0, 1], clampOpts),
  translate: `0px ${interpolate(frame, [from, from + 24], [60, 0], { ...clampOpts, easing: ease })}px`,
});

const Gracias: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame >= 105) return null;
  return (
    <AbsoluteFill style={{ alignItems: "center", ...salida(frame, 105) }}>
      <div style={{ position: "absolute", top: 520, fontSize: 68, fontWeight: 700, color: "#fff", ...sube(frame, 8) }}>Gracias por este</div>
      <div style={{ position: "absolute", top: 640, display: "flex" }}>
        {"2026".split("").map((d, i) => {
          const k = spring({ frame: frame - 18 - i * 6, fps, config: { damping: 10 } });
          return (
            <span key={i} style={{ display: "inline-block", fontSize: 330, fontWeight: 800, lineHeight: 1, color: GOLD, translate: `0px ${(1 - k) * -500}px`, rotate: `${(1 - k) * 50}deg`, opacity: Math.min(1, k * 2), textShadow: "0 0 60px rgba(255,190,80,.75)" }}>
              {d}
            </span>
          );
        })}
      </div>
      <div style={{ position: "absolute", top: 1090, width: 820, textAlign: "center", fontSize: 46, fontWeight: 600, lineHeight: 1.35, color: "#fff", ...sube(frame, 55) }}>
        Cada proyecto, cada conversación y cada cliente protegido <span style={{ color: CYAN, fontWeight: 800 }}>sumó</span>.
      </div>
    </AbsoluteFill>
  );
};

const Partners: React.FC = () => {
  const frame = useCurrentFrame() - 105;
  const { fps } = useVideoConfig();
  if (frame < 0 || frame >= 150) return null;
  return (
    <AbsoluteFill style={salida(frame, 150)}>
      <div style={{ position: "absolute", top: 410, left: 100, width: 880, textAlign: "center", fontSize: 54, fontWeight: 800, lineHeight: 1.18, color: "#fff", ...sube(frame, 2) }}>
        Lo construimos junto a nuestras <span style={{ color: GOLD }}>marcas</span>
      </div>
      {MARCAS.map((m, i) => {
        const k = spring({ frame: frame - 12 - i * 2.4, fps, config: { damping: 13 } });
        const col = i % 3;
        const row = Math.floor(i / 3);
        return (
          <div key={m} style={{ position: "absolute", left: 100 + col * 300, top: 600 + row * 134 + Math.sin((frame + i * 9) / 14) * 4, width: 280, height: 116, borderRadius: 24, background: "#fff", boxShadow: "0 14px 34px rgba(0,0,0,.4)", display: "flex", alignItems: "center", justifyContent: "center", opacity: Math.min(1, k * 2), translate: `${(1 - k) * (col - 1) * 600}px ${(1 - k) * 320}px`, scale: String(0.4 + 0.6 * k) }}>
            <Img src={staticFile(`marcas/${m}.png`)} style={{ width: 232, height: m === "ridge" ? 80 : 64, objectFit: "contain" }} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

const Cuenta: React.FC = () => {
  const frame = useCurrentFrame() - 255;
  if (frame < 0 || frame >= 75) return null;
  const paso = Math.floor(frame / 25);
  const t = frame % 25;
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920}>
        <circle cx={540} cy={860} r={330} fill="none" stroke="#fff" strokeOpacity={0.12} strokeWidth={22} />
        <circle cx={540} cy={860} r={330} fill="none" stroke={paso === 2 ? GOLD : CYAN} strokeWidth={22} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={t / 25} transform="rotate(-90 540 860)" />
        <circle cx={540} cy={860} r={330 + t * 12} fill="none" stroke={GOLD} strokeWidth={4} opacity={1 - t / 25} />
      </svg>
      <div style={{ position: "absolute", left: 0, top: 640, width: 1080, textAlign: "center", fontSize: 400, fontWeight: 800, lineHeight: 1.1, color: "#fff", scale: String(interpolate(t, [0, 8, 25], [1.9, 1, 0.9], { ...clampOpts, easing: ease })), opacity: interpolate(t, [0, 5], [0, 1], clampOpts), textShadow: "0 0 70px rgba(111,227,245,.8)" }}>
        {3 - paso}
      </div>
    </AbsoluteFill>
  );
};

const Robot: React.FC = () => {
  const frame = useCurrentFrame() - 330;
  const { fps } = useVideoConfig();
  const h = 500;
  const w = h * (931 / 1451);
  const k = spring({ frame: frame - 12, fps, config: { damping: 11 } });
  const salto = Math.abs(Math.sin(Math.max(0, frame - 40) / 11)) * 38;
  return (
    <div style={{ position: "absolute", left: 540 - w / 2, top: 850, width: w, height: h, opacity: Math.min(1, k * 2), translate: `0px ${(1 - k) * 500 - salto}px`, rotate: `${Math.sin(frame / 10) * 3}deg` }}>
      <Img src={staticFile("mascota.png")} style={{ width: w, height: h }} />
      {/* gorro de fiesta */}
      <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }} width={w} height={h} viewBox="0 0 931 1451">
        <g transform="rotate(14 480 60)">
          <path d="M330 105 L500 -250 L660 105 Q495 40 330 105 Z" fill="#B79CFF" />
          <path d="M392 -24 L604 -18 L632 42 Q500 2 364 36 Z" fill={GOLD} />
          <path d="M453 -152 L548 -154 L576 -95 Q500 -112 427 -97 Z" fill={GOLD} />
          <circle cx={500} cy={-258} r={46} fill="#fff" />
        </g>
      </svg>
    </div>
  );
};

const Final: React.FC = () => {
  const frame = useCurrentFrame() - 330;
  const { fps } = useVideoConfig();
  if (frame < 0) return null;
  const k = spring({ frame, fps, config: { damping: 9, mass: 0.8 } });
  const latido = 1 + Math.sin(frame / 7) * 0.018;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 390, width: 1080, textAlign: "center", scale: String((0.2 + 0.8 * k) * latido) }}>
        <div style={{ fontSize: 112, fontWeight: 800, color: "#fff", lineHeight: 1, textShadow: "0 0 40px rgba(111,227,245,.7)" }}>¡Feliz</div>
        <div style={{ fontSize: 290, fontWeight: 800, color: GOLD, lineHeight: 1.05, textShadow: "0 0 70px rgba(255,190,80,.85)" }}>2027!</div>
      </div>
      <Robot />
      <div style={{ position: "absolute", left: 140, top: 1365, width: 800, textAlign: "center", fontSize: 36, fontWeight: 600, lineHeight: 1.35, color: "#fff", ...sube(frame, 30) }}>
        Que el nuevo año llegue con salud, grandes proyectos y todo <span style={{ color: CYAN, fontWeight: 800 }}>bien protegido</span>.
      </div>
      <div style={{ position: "absolute", left: 100, top: 1490, width: 880, display: "flex", justifyContent: "center", alignItems: "center", gap: 30, ...sube(frame, 45) }}>
        <div style={{ display: "flex", gap: 12 }}>
          {["cl", "pe", "us", "co"].map((c) => (
            <Img key={c} src={staticFile(`flags/${c}.svg`)} style={{ width: 48, height: 48, borderRadius: "50%", objectFit: "cover" }} />
          ))}
        </div>
        <div style={{ borderRadius: 999, padding: "10px 28px", border: `2px solid ${GOLD}`, color: "#fff", fontSize: 27, fontWeight: 700, background: "rgba(4,10,28,.6)" }}>#CPNnetPartners</div>
      </div>
    </AbsoluteFill>
  );
};

export const FinDeAno: React.FC = () => {
  const [handle] = useState(() => delayRender("fuentes"));
  useEffect(() => {
    fontsReady.then(() => continueRender(handle));
  }, [handle]);
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ fontFamily: FAMILY }}>
      <Audio src={staticFile("findeano.wav")} />
      <Fondo />
      <Fuegos shots={[[40, 190, 520, 170], [78, 890, 1330, 190], [332, 220, 560, 290], [344, 870, 470, 300], [362, 540, 330, 260], [382, 180, 1100, 250], [398, 910, 1010, 260], [418, 300, 340, 230], [430, 830, 700, 240]]} />
      <Gracias />
      <Partners />
      <Cuenta />
      <Final />
      <Img src={staticFile("logo-blanco.png")} style={{ position: "absolute", left: 445, top: 200, width: 190, opacity: interpolate(frame, [4, 24], [0, 1], clampOpts) }} />
      <Confeti from={330} />
      <AbsoluteFill style={{ background: "#fff", opacity: interpolate(frame, [329, 331, 346], [0, 0.85, 0], clampOpts) }} />
    </AbsoluteFill>
  );
};
