"""Villancico (Jingle Bells, dominio público) sintetizado con campanas. Salida: remotion-reels/public/navidad.wav"""
import wave
from pathlib import Path
import numpy as np

SR, DUR, Q = 44100, 15.0, 0.45
N = {"C": 523.25, "D": 587.33, "E": 659.25, "F": 698.46, "G": 783.99}
MEL = [("E",1),("E",1),("E",2),("E",1),("E",1),("E",2),("E",1),("G",1),("C",1.5),("D",.5),("E",4),
       ("F",1),("F",1),("F",1.5),("F",.5),("F",1),("E",1),("E",1),("E",.5),("E",.5),("G",1),("G",1),("F",1),("D",1),("C",4)]
out = np.zeros(int(SR * DUR))
def add(t0, sig):
    i = int(t0 * SR); n = min(len(sig), len(out) - i)
    if n > 0: out[i:i+n] += sig[:n]
def bell(f, d, a):
    t = np.arange(int(SR * d)) / SR
    s = sum(g * np.sin(2*np.pi*f*m*t) * np.exp(-t*k) for m, g, k in ((1, 1, 3.2), (2, .45, 4.5), (3.01, .22, 6), (4.2, .1, 9)))
    return a * s * np.minimum(1, t / .004)
t = 0.4
for note, beats in MEL:
    add(t, bell(N[note], 1.6, .22)); t += beats * Q * (15.0 - 1.6) / (32 * Q)
rng = np.random.default_rng(3)
for k in range(int((DUR - 1) / (Q * .5))):
    n = int(SR * .09); x = np.diff(rng.standard_normal(n + 1)) * np.exp(-np.arange(n) / SR * 45)
    add(.4 + k * Q * .5, x * (.020 if k % 2 == 0 else .010))
for i, f in enumerate([1046.5, 1318.5, 1568, 2093, 2637]):  # brillo al encenderse la estrella
    add(4.2 + i * .07, bell(f, 1.4, .10))
fade = int(SR * 1.2); out[-fade:] *= np.linspace(1, 0, fade)
out = out / np.abs(out).max() * .8
p = Path(__file__).resolve().parent.parent / "remotion-reels/public/navidad.wav"
with wave.open(str(p), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype("<i2").tobytes())
print("ok", p)
