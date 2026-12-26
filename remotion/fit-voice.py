"""Fits the recorded narration to the reels, and tells the scenes when each word is said.

  ../../OpenMontage/.venv/Scripts/python.exe fit-voice.py        (from remotion/)

public/<reel>/assets/voice/he/<id>.mp3   what voice.py recorded (never changed here)
  -> public/<reel>/<id>.mp3              pauses capped, tempo applied
  -> src/reels/voice.json                length of every line and the start of every word, in seconds
"""
import difflib, json, os, re, subprocess
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
FFMPEG = os.path.join(HERE, "node_modules", "@remotion", "compositor-win32-x64-msvc", "ffmpeg.exe")
SR = 48000
PAUSE = 0.17                 # the longest silence left inside a line, before the tempo
TEMPO = {"reel1-drill": 1.28, "reel2-silence": 1.17, "reel3-sales": 1.14}


def decode(path, sr=SR):
    raw = subprocess.run([FFMPEG, "-v", "error", "-i", path, "-ac", "1", "-ar", str(sr), "-c:a", "pcm_s16le", "-f", "wav", "-"],
                         capture_output=True, check=True).stdout
    # Remotion's ffmpeg writes only wav; a piped wav has no lengths in its header, so take what follows "data"
    pcm = raw[raw.index(b"data") + 8 :]
    return np.frombuffer(pcm[: len(pcm) // 2 * 2], np.int16).astype(np.float32) / 32768


def cap_pauses(a):
    hop = SR // 100
    n = len(a) // hop
    rms = np.sqrt(np.mean(a[: n * hop].reshape(n, hop) ** 2, axis=1) + 1e-12)
    quiet = 20 * np.log10(rms) < -38
    keep, i = [], 0
    while i < n:
        j = i
        while j < n and quiet[j] == quiet[i]:
            j += 1
        if quiet[i]:
            edge = i == 0 or j == n
            room = int((0.03 if edge else PAUSE) * 100)
            if j - i > room:                       # keep both ends of the pause, drop its middle
                half = room // 2
                keep += [(i, i + half), (j - (room - half), j)]
            else:
                keep.append((i, j))
        else:
            keep.append((i, j))
        i = j
    out = []
    for s, e in keep:
        piece = a[s * hop : e * hop].copy()
        f = min(48, len(piece) // 2)               # 1 ms, so that a cut never clicks
        if f:
            piece[:f] *= np.linspace(0, 1, f)
            piece[-f:] *= np.linspace(1, 0, f)
        out.append(piece)
    return np.concatenate(out)


def lines_of(reel):
    s = open(os.path.join(HERE, "public", reel, "lines.js"), encoding="utf-8").read()
    return json.JSONDecoder().raw_decode(s[s.index("{", s.index("window.LINES")) :])[0]["lines"]


plain = lambda w: re.sub(r"[^\u05d0-\u05eaA-Za-z0-9]", "", w)

result, tracks = {}, {}
for reel, tempo in TEMPO.items():
    result[reel], track, at = {}, [], 0.0
    for lid, line in lines_of(reel).items():
        src = os.path.join(HERE, "public", reel, "assets", "voice", "he", lid + ".mp3")
        dst = os.path.join(HERE, "public", reel, lid + ".mp3")
        a = cap_pauses(decode(src))
        subprocess.run([FFMPEG, "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-",
                        "-af", f"atempo={tempo}", "-b:a", "192k", dst], input=(np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes(), check=True)
        b = decode(dst, 16000)
        dur = len(b) / 16000
        result[reel][lid] = {"dur": round(dur, 3), "at": at, "text": line["he"]}
        track += [b, np.zeros(int(0.35 * 16000), np.float32)]
        at += dur + 0.35
    tracks[reel] = np.concatenate(track)
    print(reel, "speech", round(sum(x["dur"] for x in result[reel].values()), 2), {k: x["dur"] for k, x in result[reel].items()}, flush=True)

# one pass over each reel's whole narration: it fits in Whisper's 30 s window
from faster_whisper import WhisperModel
model = WhisperModel(os.environ.get("WHISPER", "small"), device="cpu", compute_type="int8", cpu_threads=4)
for reel, lines in result.items():
    want = [(lid, w) for lid, x in lines.items() for w in x["text"].split()]
    segs, _ = model.transcribe(tracks[reel], language="he", word_timestamps=True, beam_size=3,
                               condition_on_previous_text=False)      # no initial_prompt: given the text, it hears digits
    heard = [(plain(w.word), w.start) for s in segs for w in s.words if plain(w.word)]
    starts = [None] * len(want)
    a, b = [plain(w) for _, w in want], [w for w, _ in heard]
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if tag in ("equal", "replace"):          # a word it spelled differently still starts where it starts
            for k in range(min(i2 - i1, j2 - j1)):
                starts[i1 + k] = heard[j1 + k][1]
    missed = []
    for lid, x in lines.items():
        idx = [k for k, (l, _) in enumerate(want) if l == lid]
        t = [None if starts[k] is None else float(starts[k] - x["at"]) for k in idx]
        t = [v if v is not None and -0.3 <= v <= x["dur"] else None for v in t]
        t[0] = 0.0
        words = []
        for n, k in enumerate(idx):
            if t[n] is None:                       # not heard at all: spread it between its neighbours
                nxt = next((m for m in range(n, len(t)) if t[m] is not None), None)
                stop, gap = (x["dur"], len(t) - n + 1) if nxt is None else (t[nxt], nxt - n + 1)
                t[n] = t[n - 1] + (stop - t[n - 1]) / gap
                missed.append(want[k][1])
            words.append([want[k][1], round(max(0, t[n]), 2)])
        x["words"] = words
        del x["at"], x["text"]
    print(reel, "words", len(want), "placed between neighbours:", missed or "none")

out = os.path.join(HERE, "src", "reels", "voice.json")
json.dump(result, open(out, "w", encoding="utf-8", newline="\n"), ensure_ascii=False, indent=1)
print("->", out)
for reel, lines in result.items():
    print(reel, *(f"\n  {lid} {x['dur']} " + " ".join(f"{i}:{w}@{t}" for i, (w, t) in enumerate(x["words"])) for lid, x in lines.items()))
