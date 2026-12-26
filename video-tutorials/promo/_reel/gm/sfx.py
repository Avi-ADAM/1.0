"""The few sounds of the golden-meetings reels, made here from scratch (no samples, no rights to clear):
  ../../OpenMontage/.venv/Scripts/python.exe promo/_reel/gm/sfx.py   -> promo/_reel/gm/sfx/*.mp3 (not in git, like the voices)
"""
import os, subprocess, wave
import numpy as np
SR = 48000; HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "sfx"); os.makedirs(OUT, exist_ok=True)
FFMPEG = r"C:\Users\babay\Documents\GitHub\OpenMontage\remotion-composer\node_modules\@remotion\compositor-win32-x64-msvc\ffmpeg.exe"
rng = np.random.default_rng(7)
T = lambda d: np.arange(int(SR * d)) / SR
def put(buf, x, at):
    i = int(at * SR); n = min(len(x), len(buf) - i)
    if n > 0: buf[i:i + n] += x[:n]
def save(name, x, peak=.8):
    x = x / (np.abs(x).max() + 1e-9) * peak; f = min(400, len(x)); x[-f:] *= np.linspace(1, 0, f)
    tmp = os.path.join(OUT, name + ".wav")
    with wave.open(tmp, "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype("<i2").tobytes())
    subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", tmp, "-b:a", "160k", os.path.join(OUT, name + ".mp3")], check=True); os.remove(tmp)
def bell(f, d, a=1): t = T(d); return a * sum(k * np.sin(2 * np.pi * f * m * t) * np.exp(-t * r) for m, k, r in ((1, 1, 4), (2.01, .45, 6), (3.9, .2, 10)))
def low(x, k): c = np.cumsum(np.insert(x, 0, 0)); return (c[k:] - c[:-k]) / k

x = np.zeros(int(SR * 1.7)); [put(x, bell(f, 1.3, a), at) for f, a, at in ((1318.5, .8, 0), (1661.2, .8, .11), (1975.5, 1, .22))]; save("ding", x)       # everyone is available
t = T(.13); save("pop", np.sin(2 * np.pi * (420 + 900 * t / .13) * t) * np.exp(-t * 28), .5)                                                          # a message
t = T(.07); save("tick", (np.sin(2 * np.pi * 1900 * t) + .5 * rng.standard_normal(len(t))) * np.exp(-t * 90), .5)                                     # a switch, a tap
x = np.zeros(int(SR * .95)); t = T(.32); b = np.sign(np.sin(2 * np.pi * 155 * t)) * np.sin(np.pi * t / .32) ** .4; [put(x, b, a) for a in (0, .5)]; save("buzz", low(x, 24), .5)  # a phone in a pocket
t = T(.2); save("strike", np.diff(rng.standard_normal(len(t) + 1)) * np.sin(np.pi * t / .2), .35)                                                     # a red pen
# a wedding dance floor: kick, claps and a small minor tune of our own
beat = 60 / 132; x = np.zeros(int(SR * beat * 32))
for i in range(32):
    t = T(.25); put(x, 1.1 * np.sin(2 * np.pi * (52 * t + 9 * (1 - np.exp(-t * 30)))) * np.exp(-t * 14), i * beat)
    if i % 2: t = T(.12); put(x, .35 * rng.standard_normal(len(t)) * np.exp(-t * 35), i * beat)
    t = T(.05); put(x, .16 * np.diff(rng.standard_normal(len(t) + 1)) * np.exp(-t * 80), (i + .5) * beat)
tune = [0, 2, 3, 2, 3, 5, 7, 7, 8, 7, 5, 3, 5, 3, 2, 0, 0, 2, 3, 5, 7, 8, 11, 12, 11, 8, 7, 5, 3, 2, 0, 0]
for i, n in enumerate(tune * 2):
    f = 293.7 * 2 ** (n / 12); t = T(beat * .46); put(x, .2 * (np.sign(np.sin(2 * np.pi * f * t)) * .5 + np.sin(2 * np.pi * f * t)) * np.exp(-t * 5), i * beat / 2)
save("party", low(x, 6), .7); save("party-far", low(low(x, 90), 90), .6)
print(sorted(os.listdir(OUT)))
