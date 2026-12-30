"""Tema original de celebración (pop electrónico, 144 bpm) para el reel de fin de año. Salida: remotion-reels/public/findeano.wav"""
import wave
from pathlib import Path
import numpy as np

SR, DUR, B = 44100, 15.0, 60 / 144           # B = un tiempo; 2 tiempos = un número de la cuenta regresiva
DROP, CUENTA = 11.0, 8.5
T0 = DROP - 26 * B                           # la grilla cae exacta en 8,5 s y 11,0 s
N = int(SR * DUR)
drums, music = np.zeros(N), np.zeros(N)
rng = np.random.default_rng(12)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
tt = lambda d: np.arange(int(SR * d)) / SR
def add(buf, t0, sig):
    i = max(int(t0 * SR), 0); n = min(len(sig), N - i)
    if n > 0: buf[i:i+n] += sig[:n]
def env(t, a=.005, k=4): return np.minimum(1, t / a) * np.exp(-t * k)
def saw(f, t, h=10): return sum(np.sin(2*np.pi*f*n*t) / n for n in range(1, h + 1) if f * n < 9000)
def kick(a=.9):
    t = tt(.32); return a * np.sin(2*np.pi*(48*t + 90*(1 - np.exp(-t*28))/28)) * np.exp(-t*11)
def noise(d, k, a):
    t = tt(d); return a * np.diff(rng.standard_normal(len(t) + 1)) * env(t, .002, k)
def clap(a=.22):
    s = noise(.22, 22, a)
    for off in (.011, .022): s[int(off*SR):] += noise(.22, 22, a)[:len(s) - int(off*SR)]
    return s
def pluck(m, d=.45, a=.2):
    t = tt(d); return a * (np.sin(2*np.pi*hz(m)*t) + .45*np.sin(4*np.pi*hz(m)*t)*np.exp(-t*9) + .25*np.sin(6*np.pi*hz(m)*t)*np.exp(-t*16)) * env(t, .003, 7)
def pad(notes, d, a):
    t = tt(d); s = sum(saw(hz(m)*det, t, 8) for m in notes for det in (.996, 1.004))
    return a * s * np.minimum(1, t/.03) * np.minimum(1, (d - t)/.08) / len(notes)

ACORDES = [(48, [60,64,67]), (43, [59,62,67]), (45, [60,64,69]), (41, [60,65,69])]  # C  G  Am  F
MOTIVO = [(0,76),(.5,79),(1.5,84),(2,83),(2.5,79),(3,81)]
def compas(t, n, fuerza, con_bateria=True, con_melodia=True):
    raiz, notas = ACORDES[n % 4]
    add(music, t, pad(notas, 4*B, .10*fuerza))
    for k in range(8):                                   # arpegio y bajo en corcheas
        add(music, t + k*B/2, pluck(notas[(0,1,2,1)[k % 4]] + 12, .3, .075*fuerza))
        if k % 2: add(music, t + k*B/2, .17*fuerza * saw(hz(raiz), tt(B/2), 6) * env(tt(B/2), .006, 6))
    if con_melodia:
        for off, m in MOTIVO: add(music, t + off*B, pluck(m + (0,-1,0,-3)[n % 4], .55, .2*fuerza))
    if con_bateria:
        for k in range(4):
            add(drums, t + k*B, kick(.8*fuerza))
            add(drums, t + k*B + B/2, noise(.07, 60, .09*fuerza))
            if k % 2: add(drums, t + k*B, clap(.2*fuerza))

# intro (gracias) y marcas, hasta la cuenta regresiva
inicio = CUENTA - 20 * B
compas(inicio, 0, .7, con_bateria=False)
for n in range(1, 5): compas(inicio + n*4*B, n, .8 + .05*n)
# cuenta regresiva: golpe por número, redoble y subida
for k, m in enumerate((72, 76, 79)):
    t = CUENTA + k*2*B
    add(drums, t, kick(1.0)); add(music, t, pluck(m, .7, .42)); add(music, t, pluck(m + 12, .7, .2))
for k in range(24):
    add(drums, CUENTA + k*6*B/24, noise(.09, 40, .02 + .12*(k/24)**2))
    if k >= 16: add(drums, CUENTA + k*6*B/24 + 6*B/48, noise(.07, 50, .09))
t = tt(6*B); add(music, CUENTA, .10*np.sin(2*np.pi*(220*t + 700*t**3/(3*(6*B)**2))) * (t/(6*B))**2)
# estallido y celebración
t = tt(1.6); add(drums, DROP, .5*np.sin(2*np.pi*(60*t - 9*t*t))*np.exp(-t*3)); add(drums, DROP, noise(1.6, 3, .14))
for n in range(3): compas(DROP + n*4*B, n, 1.1)
add(music, DROP + 8*B, pad([60,64,67,72], DUR - DROP - 8*B, .14))
for t0 in (11.45, 12.05, 12.75, 13.25, 13.95, 14.3):     # fuegos artificiales
    add(drums, t0, noise(.8, 5, .10) * (rng.random(int(SR*.8)) < .07))

golpes = np.ones(N)                                      # la música "respira" con el bombo
for n in range(int((DUR - T0) / B) + 1):
    t = T0 + n*B
    if inicio + 4*B <= t < CUENTA or t >= DROP:
        i = int(t*SR); j = min(i + int(.2*SR), N)
        golpes[i:j] *= np.linspace(.55, 1, j - i)
eco = music.copy(); d = int(.75*B*SR); eco[d:] += .25*music[:-d]
out = eco*golpes + drums
out[-int(SR*1.0):] *= np.linspace(1, 0, int(SR*1.0))
out = np.tanh(out / np.percentile(np.abs(out), 99.5) * 1.1); out *= .89 / np.abs(out).max()
p = Path(__file__).resolve().parent.parent / "remotion-reels/public/findeano.wav"
with wave.open(str(p), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype("<i2").tobytes())
print("ok")
