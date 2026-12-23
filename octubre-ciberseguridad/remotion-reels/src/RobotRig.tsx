import React from "react";
import { Img, random, staticFile } from "remotion";

// Lienzo original de la mascota; las botas tocan el suelo en y = SUELO
export const LIENZO = { w: 931, h: 1451 };
export const SUELO = 1108;

type Lado = { brazo: number; codo: number; pierna: number; alza: number };

export type Pose = {
  /** flexión de piernas en px (agacharse / aterrizar) */
  agacha: number;
  /** rebote vertical del cuerpo, sin mover los pies */
  rebote: number;
  inclina: number;
  cabeza: number;
  /** 0 = ojos abiertos, 1 = cerrados */
  parpadeo: number;
  /** izquierda y derecha según se ve en pantalla */
  izq: Lado;
  der: Lado;
};

export const quieto = (): Pose => ({
  agacha: 0,
  rebote: 0,
  inclina: 0,
  cabeza: 0,
  parpadeo: 0,
  izq: { brazo: 0, codo: 0, pierna: 0, alza: 0 },
  der: { brazo: 0, codo: 0, pierna: 0, alza: 0 },
});

const Parte: React.FC<{ n: string }> = ({ n }) => (
  <Img src={staticFile(`robot/${n}.png`)} style={{ position: "absolute", left: 0, top: 0, width: LIENZO.w, height: LIENZO.h }} />
);

// Disco oscuro que tapa el hueco que se abre al girar una articulación
const Rotula: React.FC<{ x: number; y: number; r: number }> = ({ x, y, r }) => (
  <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", background: "radial-gradient(circle at 35% 30%, #4a4a50, #0b0b0e 70%)" }} />
);

const Grupo: React.FC<{ x: number; y: number; giro?: number; dx?: number; dy?: number; sy?: number; children: React.ReactNode }> = ({ x, y, giro = 0, dx = 0, dy = 0, sy = 1, children }) => (
  <div style={{ position: "absolute", left: 0, top: 0, width: LIENZO.w, height: LIENZO.h, transformOrigin: `${x}px ${y}px`, transform: `translate(${dx}px, ${dy}px) rotate(${giro}deg) scaleY(${sy})` }}>{children}</div>
);

const Pierna: React.FC<{ lado: "izq" | "der"; l: Lado; agacha: number; rebote: number }> = ({ lado, l, agacha, rebote }) => {
  const s = lado === "izq" ? 1 : -1;
  const cadera = { x: lado === "izq" ? 368 : 558, y: 718 };
  const rodilla = { x: lado === "izq" ? 318 : 608, y: 885 };
  const baja = agacha - rebote;
  const largo = rodilla.y - cadera.y;
  const sy = Math.max(0.45, 1 - (agacha + l.alza * 0.6) / largo);
  const a = (l.pierna * Math.PI) / 180;
  // posición de la rodilla después de escalar y girar el muslo: la bota la sigue
  const vx = rodilla.x - cadera.x;
  const vy = largo * sy;
  const kx = cadera.x + vx * Math.cos(a) - vy * Math.sin(a);
  const ky = cadera.y + baja + vx * Math.sin(a) + vy * Math.cos(a);
  return (
    <>
      <Grupo x={rodilla.x} y={rodilla.y} dx={kx - rodilla.x} dy={ky - rodilla.y} giro={l.pierna * 0.45 + s * l.alza * 0.08}>
        <Rotula x={rodilla.x} y={rodilla.y} r={40} />
        <Parte n={`bota_${lado}`} />
      </Grupo>
      <Grupo x={cadera.x} y={cadera.y} dy={baja} giro={l.pierna} sy={sy}>
        <Parte n={`muslo_${lado}`} />
      </Grupo>
    </>
  );
};

const Brazo: React.FC<{ lado: "izq" | "der"; l: Lado }> = ({ lado, l }) => {
  const hombro = { x: lado === "izq" ? 268 : 658, y: 432 };
  const codo = { x: lado === "izq" ? 196 : 730, y: 580 };
  return (
    <>
      <Rotula x={hombro.x + (lado === "izq" ? 30 : -30)} y={hombro.y + 12} r={46} />
      <Grupo x={hombro.x} y={hombro.y} giro={l.brazo}>
        <Parte n={`brazo_${lado}`} />
        <Grupo x={codo.x} y={codo.y} giro={l.codo}>
          <Rotula x={codo.x} y={codo.y} r={34} />
          <Parte n={`antebrazo_${lado}`} />
        </Grupo>
      </Grupo>
    </>
  );
};

export const RobotRig: React.FC<{ pose: Pose }> = ({ pose }) => {
  const { agacha, rebote, inclina, cabeza, parpadeo } = pose;
  const baja = agacha - rebote;
  return (
    <div style={{ position: "relative", width: LIENZO.w, height: LIENZO.h }}>
      <Grupo x={463} y={SUELO} giro={inclina}>
        <Pierna lado="izq" l={pose.izq} agacha={agacha} rebote={rebote} />
        <Pierna lado="der" l={pose.der} agacha={agacha} rebote={rebote} />
        <Grupo x={463} y={720} dy={baja}>
          <Parte n="torso" />
          <Grupo x={465} y={385} giro={cabeza}>
            <Parte n="cabeza" />
            {parpadeo > 0.5 &&
              [381, 551].map((x) => (
                <React.Fragment key={x}>
                  <div style={{ position: "absolute", left: x - 26, top: 170, width: 50, height: 92, borderRadius: 25, background: "#0b0b0b", filter: "blur(1px)" }} />
                  <div style={{ position: "absolute", left: x - 23, top: 213, width: 46, height: 9, borderRadius: 5, background: "#55b6fb" }} />
                </React.Fragment>
              ))}
          </Grupo>
          <Brazo lado="izq" l={pose.izq} />
          <Brazo lado="der" l={pose.der} />
        </Grupo>
      </Grupo>
    </div>
  );
};

/** Polvo al aterrizar o al correr; t va de 0 a 1 */
export const Polvo: React.FC<{ x: number; y: number; t: number; s?: number; seed: string }> = ({ x, y, t, s = 1, seed }) => {
  if (t <= 0 || t >= 1) return null;
  return (
    <>
      {Array.from({ length: 12 }, (_, i) => {
        const lado = i % 2 ? 1 : -1;
        const r = (12 + random(`${seed}r${i}`) * 26) * s * (0.6 + t);
        const px = x + lado * (60 + random(`${seed}x${i}`) * 220) * s * Math.sqrt(t);
        const py = y - random(`${seed}y${i}`) * 70 * s * t;
        return <div key={i} style={{ position: "absolute", left: px - r, top: py - r, width: r * 2, height: r * 2, borderRadius: "50%", background: "#cfe9ff", opacity: (1 - t) * 0.4 }} />;
      })}
    </>
  );
};
