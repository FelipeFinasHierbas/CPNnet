"""Auld Lang Syne (dominio público) con campanas, cuenta regresiva y fuegos. Salida: remotion-reels/public/findeano.wav"""
import wave
from pathlib import Path
import numpy as np

SR, DUR = 44100, 15.0
N = {"C": 261.63, "D": 293.66, "F": 349.23, "G": 392.0, "A": 440.0, "c": 523.25, "d": 587.33}
out = np.zeros(int(SR * DUR)); rng = np.random.default_rng(7)
def add(t0, sig):
    i = int(t0 * SR); n = min(len(sig), len(out) - i)
    if n > 0: out[i:i+n] += sig[:n]
def bell(f, d, a):
    t = np.arange(int(SR * d)) / SR
    s = sum(g * np.sin(2*np.pi*f*m*t) * np.exp(-t*k) for m, g, k in ((1, 1, 2.8), (2, .45, 4), (3.01, .2, 6)))
    return a * s * np.minimum(1, t / .005)
def melody(t, notes, q, a, octave=2):
    for n, b in notes:
        add(t, bell(N[n] * octave, 1.5, a)); add(t, bell(N[n], 1.2, a * .4)); t += b * q
melody(.3, [("C",1),("F",1.5),("F",.5),("F",1),("A",1),("G",1.5),("F",.5),("G",1),("A",1),("F",1.5),("F",.5),("A",1),("c",1),("d",3)], .485, .17)
for k, f in enumerate((880, 880, 1318.5)):  # 3, 2, 1
    add(8.5 + k * 25 / 30, bell(f, .7, .34))
for t0 in (11.0, 11.4, 12.0, 12.7, 13.2, 13.9, 14.3):  # fuegos
    t = np.arange(int(SR * .9)) / SR
    boom = np.sin(2*np.pi*(70*t - 20*t*t)) * np.exp(-t*7) * .28
    crack = np.diff(rng.standard_normal(len(t) + 1)) * np.exp(-t*4) * (rng.random(len(t)) < .08) * .16
    add(t0, boom + crack)
for f in (523.25, 659.25, 784, 1046.5):
    add(11.0, bell(f, 2.5, .12))
melody(11.3, [("d",1.5),("c",.5),("A",1),("A",1),("F",1.5),("G",.5),("F",1),("G",1),("A",1),("F",3)], .27, .15)
fade = int(SR * .9); out[-fade:] *= np.linspace(1, 0, fade)
out = out / np.abs(out).max() * .8
p = Path(__file__).resolve().parent.parent / "remotion-reels/public/findeano.wav"
with wave.open(str(p), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype("<i2").tobytes())
print("ok")
