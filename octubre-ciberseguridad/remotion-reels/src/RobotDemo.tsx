import React from "react";
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { LIENZO, Polvo, Pose, RobotRig, SUELO, quieto } from "./RobotRig";

export const DURACION_ROBOT = 450; // 15 s a 30 fps

const c = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const suave = Easing.inOut(Easing.cubic);
const tramo = (f: number, a: number, b: number, v0: number, v1: number, easing = suave) => interpolate(f, [a, b], [v0, v1], { ...c, easing });
const entre = (f: number, a: number, b: number) => f >= a && f < b;

// Recorrido con arranque o frenada: velocidad constante y rampa de n cuadros
const frenar = (f: number, ini: number, fin: number, n: number, dist: number) => {
  const v = dist / (fin - ini - n / 2);
  const t = Math.min(Math.max(f, ini), fin) - ini;
  const resto = Math.max(0, t - (fin - ini - n));
  return v * (t - (resto * resto) / (2 * n));
};
const arrancar = (f: number, ini: number, n: number, v: number) => {
  const t = Math.max(0, f - ini);
  return t < n ? (v * t * t) / (2 * n) : v * (t - n / 2);
};

// El paso depende de la distancia recorrida, así los pies no patinan
const ZANCADA = 1120; // px del lienzo por ciclo (dos pasos)

const saludar = (p: Pose, f: number, k: number) => {
  p.der.brazo = -112 * k;
  p.der.codo = (-48 + Math.sin(f / 2.6) * 30) * k;
  p.cabeza = 7 * k;
};

// Agacharse, volar y amortiguar; devuelve la altura sobre el suelo
const salto = (p: Pose, f: number, ini: number, alto: number) => {
  const despega = ini + 12;
  const aterriza = despega + 28;
  p.agacha = interpolate(f, [ini, despega - 2, despega + 3, aterriza - 1, aterriza + 4, aterriza + 16], [0, 75, 0, 0, 85, 0], c);
  const u = interpolate(f, [despega, aterriza], [0, 1], c);
  const vuelo = Math.sin(u * Math.PI);
  p.izq = { pierna: 16 * vuelo, alza: 70 * vuelo, brazo: 125 * vuelo, codo: 20 * vuelo };
  p.der = { pierna: -16 * vuelo, alza: 70 * vuelo, brazo: -125 * vuelo, codo: -20 * vuelo };
  return vuelo * alto;
};

const guion = (f: number, w: number, h: number, fps: number) => {
  const esc = Math.min((h * 0.66) / SUELO, (w * 0.72) / LIENZO.w);
  const suelo = h * 0.89;
  const fuera = w / 2 + 560 * esc + 200;
  const p = quieto();
  let x = 0; // desplazamiento desde el centro
  let alto = 0;
  let giro = 0;
  p.rebote = Math.sin(f / 9) * 5;
  p.parpadeo = [30, 33, 185, 188, 318, 400].some((b) => entre(f, b, b + 3)) ? 1 : 0;

  if (f < 84) {
    // 1. se asoma por el costado derecho y saluda
    x = interpolate(f, [6, 26, 66, 80], [fuera + 250, w / 2 + 130 * esc, w / 2 + 130 * esc, fuera + 250], { ...c, easing: suave });
    giro = -34;
    saludar(p, f, tramo(f, 24, 36, 0, 1));
  } else if (f < 144) {
    // 2. entra corriendo desde la izquierda
    const d = frenar(f, 90, 144, 16, fuera);
    x = -fuera + d;
    p.corre = { fase: (d - fuera) / (ZANCADA * esc) + 0.1, fuerza: tramo(f, 130, 144, 1, 0.25) };
  } else if (f < 222) {
    // 3. frena, se gira de frente y saluda
    p.inclina = tramo(f, 144, 160, -5, 0);
    p.agacha = interpolate(f, [144, 150, 162], [20, 60, 0], c);
    saludar(p, f, spring({ frame: f - 162, fps, config: { damping: 12 } }) * tramo(f, 204, 218, 1, 0));
  } else if (f < 282) {
    // 4. salta
    alto = salto(p, f, 224, h * 0.2);
  } else if (f < 322) {
    // 5. despega fuera de la pantalla
    p.agacha = interpolate(f, [282, 294, 298], [0, 90, 0], c);
    alto = tramo(f, 296, 316, 0, h * 1.25, Easing.in(Easing.quad));
    p.izq = { pierna: 5, alza: 0, brazo: tramo(f, 294, 302, 0, 160), codo: 0 };
    p.der = { pierna: -5, alza: 0, brazo: tramo(f, 294, 302, 0, -160), codo: 0 };
  } else if (f < 388) {
    // 6. baja desde arriba y aterriza
    alto = tramo(f, 326, 350, h * 1.25, 0, Easing.in(Easing.quad));
    const vuela = f < 350 ? 1 : tramo(f, 350, 366, 1, 0);
    p.agacha = interpolate(f, [349, 354, 372], [0, 105, 0], c);
    p.izq = { pierna: 14 * vuela, alza: f < 350 ? 50 : 0, brazo: 105 * vuela, codo: 25 * vuela };
    p.der = { pierna: -14 * vuela, alza: f < 350 ? 50 : 0, brazo: -105 * vuela, codo: -25 * vuela };
  } else {
    // 7. sale corriendo hacia la derecha
    x = arrancar(f, 392, 12, fuera / 40);
    p.corre = { fase: x / (ZANCADA * esc), fuerza: tramo(f, 388, 402, 0.2, 1) };
  }
  return { p, x, alto, giro, esc, suelo };
};

export const RobotDemo: React.FC<{ fondo?: boolean }> = ({ fondo = true }) => {
  const f = useCurrentFrame();
  const { width: w, height: h, fps } = useVideoConfig();
  const { p, x, alto, giro, esc, suelo } = guion(f, w, h, fps);
  const asoma = f < 84;
  const cx = w / 2 + x;
  const sombra = Math.max(0, 1 - alto / (h * 0.6));
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {fondo && (
        <AbsoluteFill style={{ background: "radial-gradient(110% 80% at 50% 40%, #1d4a8c 0%, #0d2250 50%, #050d24 100%)" }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: suelo, bottom: 0, background: "linear-gradient(rgba(111,227,245,.22), rgba(111,227,245,0))", borderTop: "3px solid rgba(111,227,245,.55)" }} />
          <Img src={staticFile("logo-blanco.png")} style={{ position: "absolute", left: (w - 260) / 2, top: h * 0.07, width: 260 }} />
        </AbsoluteFill>
      )}
      {!asoma && <div style={{ position: "absolute", left: cx - 300 * esc, top: suelo - 28 * esc, width: 600 * esc, height: 56 * esc, borderRadius: "50%", background: "rgba(0,0,0,.45)", filter: "blur(14px)", opacity: sombra, scale: String(0.5 + 0.5 * sombra) }} />}
      <div style={{ position: "absolute", left: cx - 463 * esc, top: (asoma ? h * 0.93 : suelo - alto) - SUELO * esc, width: LIENZO.w, height: LIENZO.h, transformOrigin: "0 0", transform: `scale(${esc})` }}>
        <div style={{ transformOrigin: `463px ${SUELO}px`, rotate: `${giro}deg` }}>
          <div style={{ transformOrigin: "463px 0", scale: `${interpolate(f, [140, 144, 149, 384, 388, 392], [1, 0.8, 1, 1, 0.8, 1], c)} 1` }}>
            <RobotRig pose={p} />
          </div>
        </div>
      </div>
      {[100, 109, 118, 127, 136].map((b) => (
        <Polvo key={b} seed={`c${b}`} x={w / 2 - (w / 2 + 560 * esc + 200) + frenar(b, 90, 144, 16, w / 2 + 560 * esc + 200)} y={suelo} t={(f - b) / 14} s={esc * 0.7} />
      ))}
      <Polvo seed="freno" x={w / 2} y={suelo} t={(f - 143) / 18} s={esc} />
      <Polvo seed="salto" x={w / 2} y={suelo} t={(f - 264) / 18} s={esc * 1.3} />
      <Polvo seed="despegue" x={w / 2} y={suelo} t={(f - 296) / 20} s={esc * 1.3} />
      <Polvo seed="baja" x={w / 2} y={suelo} t={(f - 350) / 24} s={esc * 1.9} />
      {[398, 408, 418].map((b) => (
        <Polvo key={b} seed={`s${b}`} x={w / 2 + arrancar(b, 392, 12, (w / 2 + 560 * esc + 200) / 40)} y={suelo} t={(f - b) / 14} s={esc * 0.7} />
      ))}
    </AbsoluteFill>
  );
};
