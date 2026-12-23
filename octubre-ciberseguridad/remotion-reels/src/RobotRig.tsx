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
  /** si está presente, corre de tres cuartos hacia la derecha. fase: 1 = dos pasos; fuerza: 0 a 1 */
  corre?: { fase: number; fuerza: number };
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

// Ciclo de carrera de una pierna: [fase, ángulo del muslo hacia adelante, flexión de rodilla]
const CICLO = [
  [0, 30, 14],
  [0.15, 6, 34],
  [0.35, -32, 18],
  [0.5, -26, 92],
  [0.68, 10, 112],
  [0.85, 42, 62],
];

// Catmull-Rom periódico, para que no haya tirones entre poses
const ciclo = (u: number, col: 1 | 2) => {
  const n = CICLO.length;
  const t = ((u % 1) + 1) % 1;
  let i = n - 1;
  while (CICLO[i][0] > t) i--;
  const en = (k: number) => CICLO[(k + n) % n];
  const fin = i === n - 1 ? 1 : en(i + 1)[0];
  const x = (t - en(i)[0]) / (fin - en(i)[0]);
  const [a, b, c, d] = [en(i - 1)[col], en(i)[col], en(i + 1)[col], en(i + 2)[col]];
  return 0.5 * (2 * b + (c - a) * x + (2 * a - 5 * b + 4 * c - d) * x * x + (3 * b - a - 3 * c + d) * x * x * x);
};

const rad = (g: number) => (g * Math.PI) / 180;
const girar = (x: number, y: number, g: number) => ({ x: x * Math.cos(rad(g)) - y * Math.sin(rad(g)), y: x * Math.sin(rad(g)) + y * Math.cos(rad(g)) });

// Posición de una pierna de perfil (siempre con las piezas derechas, que apuntan hacia donde corre)
const piernaLado = (fase: number, fuerza: number, caderaX: number) => {
  const muslo = ciclo(fase, 1) * fuerza;
  const flex = 6 + (ciclo(fase, 2) - 6) * fuerza;
  const giroMuslo = 16.7 - muslo; // 16,7° = apertura del muslo en el dibujo original
  const r = girar(50, 167, giroMuslo);
  const rodilla = { x: caderaX + r.x, y: 718 + r.y };
  const giroBota = flex - muslo;
  const suela = Math.max(...[[-50, 208], [42, 226], [145, 208]].map(([x, y]) => rodilla.y + girar(x, y, giroBota).y));
  return { caderaX, giroMuslo, rodilla, giroBota, suela };
};

const PiernaLado: React.FC<{ q: ReturnType<typeof piernaLado>; dy: number; lejos?: boolean }> = ({ q, dy, lejos }) => (
  <div style={{ position: "absolute", left: 0, top: 0, filter: lejos ? "brightness(.68)" : undefined }}>
    <Grupo x={608} y={885} dx={q.rodilla.x - 608} dy={q.rodilla.y - 885 + dy} giro={q.giroBota}>
      <Rotula x={608} y={885} r={40} />
      <Parte n="bota_der" />
    </Grupo>
    <Grupo x={558} y={718} dx={q.caderaX - 558} dy={dy} giro={q.giroMuslo}>
      <Parte n="muslo_der" />
    </Grupo>
  </div>
);

const BrazoLado: React.FC<{ x: number; angulo: number; fuerza: number; lejos?: boolean }> = ({ x, angulo, fuerza, lejos }) => (
  <div style={{ position: "absolute", left: 0, top: 0, filter: lejos ? "brightness(.68)" : undefined }}>
    <Grupo x={658} y={432} dx={x - 658} giro={26 - angulo}>
      <Parte n="brazo_der" />
      <Grupo x={730} y={580} giro={-20 - 62 * fuerza}>
        <Rotula x={730} y={580} r={34} />
        <Parte n="antebrazo_der" />
      </Grupo>
    </Grupo>
  </div>
);

// Cara girada hacia la derecha: tapa la de frente y la dibuja desplazada
const CaraLado: React.FC = () => (
  <>
    <div style={{ position: "absolute", left: 335, top: 158, width: 260, height: 145, borderRadius: 50, background: "#0a0a0b", filter: "blur(5px)" }} />
    <svg style={{ position: "absolute", left: 0, top: 0 }} width={LIENZO.w} height={LIENZO.h}>
      <rect x={414} y={172} width={44} height={86} rx={22} fill="#55b6fb" />
      <rect x={566} y={174} width={34} height={82} rx={17} fill="#55b6fb" />
      <path d="M472 266 Q508 302 544 266" fill="none" stroke="#55b6fb" strokeWidth={10} strokeLinecap="round" />
    </svg>
  </>
);

const RobotCorre: React.FC<{ fase: number; fuerza: number }> = ({ fase, fuerza }) => {
  const cerca = piernaLado(fase, fuerza, 425);
  const lejos = piernaLado(fase + 0.5, fuerza, 500);
  // el pie de apoyo siempre toca el suelo; entre paso y paso hay una fase de vuelo
  const paso = (((fase * 2) % 1) + 1) % 1;
  const vuelo = paso > 0.64 ? Math.sin(((paso - 0.64) / 0.36) * Math.PI) * 48 * fuerza : 0;
  const dy = SUELO - Math.max(cerca.suela, lejos.suela) - vuelo;
  const brazo = (f: number) => -8 - ciclo(f, 1) * 1.1 * fuerza;
  return (
    <div style={{ position: "relative", width: LIENZO.w, height: LIENZO.h }}>
      <PiernaLado q={lejos} dy={dy} lejos />
      <Grupo x={463} y={720} dy={dy} giro={11 * fuerza}>
        <BrazoLado x={578} angulo={brazo(fase + 0.5)} fuerza={fuerza} lejos />
      </Grupo>
      <PiernaLado q={cerca} dy={dy} />
      <Grupo x={463} y={720} dy={dy} giro={11 * fuerza}>
        <div style={{ position: "absolute", left: 0, top: 0, width: LIENZO.w, height: LIENZO.h, transformOrigin: "463px 600px", transform: "scaleX(.84)" }}>
          <Rotula x={340} y={450} r={44} />
          <Rotula x={586} y={450} r={44} />
          <Parte n="torso" />
        </div>
        <Grupo x={465} y={385} dx={16} giro={-6 * fuerza + Math.sin(fase * Math.PI * 4 - 1) * 1.8}>
          <Parte n="cabeza" />
          <CaraLado />
        </Grupo>
        <BrazoLado x={345} angulo={brazo(fase)} fuerza={fuerza} />
      </Grupo>
    </div>
  );
};

export const RobotRig: React.FC<{ pose: Pose }> = ({ pose }) => {
  if (pose.corre) return <RobotCorre {...pose.corre} />;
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
