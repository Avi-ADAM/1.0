"""Voices for a comic reel: promo/<name>/lines.js -> promo/<name>/assets/voice/<lang>/<id>.mp3 + timing.js

  ../../OpenMontage/.venv/Scripts/python.exe promo/_reel/voice.py r1-240 --lang he
  ../../OpenMontage/.venv/Scripts/python.exe promo/_reel/voice.py r1-240 --lang en --force h2 h3

Existing files are kept unless --force (name line ids to redo only those).
The narrator is the series' voice: Adam on ElevenLabs v3 in Hebrew, Gemini Charon in English.
Characters are Gemini TTS voices (the only multi-voice engine on our keys: ElevenLabs library voices 402).
Every file is loudness-normalised (loudnorm -16 LUFS) so ElevenLabs and Gemini lines sit together,
and its leading silence / speech length are measured into timing.js, which the page re-times itself from.
"""
import concurrent.futures as cf, json, os, re, subprocess, sys
OM = r"C:\Users\babay\Documents\GitHub\OpenMontage"
sys.path.insert(0, OM)
from dotenv import load_dotenv
load_dotenv(os.path.join(OM, ".env"))
from tools.tool_registry import registry

PROMO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FFMPEG = os.path.join(OM, "remotion-composer", "node_modules", "@remotion", "compositor-win32-x64-msvc", "ffmpeg.exe")
ADAM = "pNInz6obpgDQGcFmaJgB"

argv = sys.argv[1:]
name = argv[0]
def arg(k, d):
    return argv[argv.index(k) + 1] if k in argv else d
LANG = arg("--lang", "he")
force = "--force" in argv
flags = {"--lang"}
only = [a for i, a in enumerate(argv[1:], 1) if not a.startswith("--") and argv[i - 1] not in flags]

src = open(os.path.join(PROMO, name, "lines.js"), encoding="utf-8").read()
data, _ = json.JSONDecoder().raw_decode(src[src.index("{", src.index("window.LINES")):])
voices, lines = data["voices"], data["lines"]
OUT = os.path.join(PROMO, name, "assets", "voice", LANG)
os.makedirs(OUT, exist_ok=True)

registry.discover()
gem = registry._tools["gemini_tts"]
eleven = registry._tools["elevenlabs_tts"]

def measure(path):
    r = subprocess.run([FFMPEG, "-hide_banner", "-i", path, "-af", "silencedetect=noise=-38dB:d=0.12", "-f", "null", "-"],
                       capture_output=True, text=True, encoding="utf-8", errors="replace")
    err = r.stderr
    m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", err)
    total = int(m[1]) * 3600 + int(m[2]) * 60 + float(m[3])
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", err)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", err)]
    lead = ends[0] if starts and starts[0] < 0.05 and ends else 0.0
    tail = total
    if len(starts) > len(ends):           # silence runs to the end of the file
        tail = starts[-1]
    elif starts and ends and abs(ends[-1] - total) < 0.06:
        tail = starts[-1]
    return round(lead, 3), round(max(0.2, tail - lead), 3), round(total, 3)

timing_path = os.path.join(OUT, "timing.js")
timing = {}
if os.path.exists(timing_path):
    t = open(timing_path, encoding="utf-8").read()
    timing = json.loads(t[t.index("{"):t.rindex("}") + 1])

for lid, l in lines.items():
    path = os.path.join(OUT, lid + ".mp3")
    if (only and lid not in only) or (os.path.exists(path) and not force and not only):
        if os.path.exists(path) and lid not in timing:
            lead, speech, total = measure(path); timing[lid] = {"lead": lead, "speech": speech, "total": total}
        continue
    text = l.get(LANG + "_say") or l.get(LANG) or l["he"]
    v = voices[l["who"]]
    v = v.get(LANG, v) if isinstance(v, dict) and LANG in v else v
    if l["who"] == "narrator" and "--narrator-eleven" in argv:
        v = {"engine": "eleven"}          # Adam, when Gemini (Charon) is down
    raw = path[:-4] + ".raw" + (".mp3" if v.get("engine") == "eleven" else ".wav")
    if v.get("engine") == "eleven":
        job = lambda: eleven.execute({"text": text, "output_path": raw, "voice_id": v.get("voice", ADAM), "model_id": "eleven_v3", "language_code": LANG})
    else:
        style = l.get("style") or v.get("style") or ""
        job = lambda m="gemini-3.8-flash-tts": gem.execute({"text": text, "voice_id": v["voice"], "style": style, "output_path": raw, "model_id": m})
    # a Gemini call can hang with no timeout of its own: give each try 75 s; the second and third
    # tries go to the lite model, which answers when the full one is overloaded
    res = None
    for attempt in range(3):
        pool = cf.ThreadPoolExecutor(1)
        try:
            fut = pool.submit(job) if attempt == 0 or v.get("engine") == "eleven" else pool.submit(job, "gemini-3.8-flash-lite-tts")
            res = fut.result(timeout=75)
            if res.success:
                break
            print(lid, "try", attempt + 1, res.error)
        except cf.TimeoutError:
            print(lid, "try", attempt + 1, "timed out")
        finally:
            pool.shutdown(wait=False, cancel_futures=True)
    if not res or not res.success:
        print(lid, "FAIL"); continue
    subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", raw, "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "48000", "-b:a", "192k", path], check=True)
    os.remove(raw)
    lead, speech, total = measure(path)
    timing[lid] = {"lead": lead, "speech": speech, "total": total}
    print(lid, l["who"], f"lead {lead} speech {speech}")

# tempo: a voice (or a line) may ask to be played faster - Gemini acts its pauses generously, and a
# reel is 30 s. Applied to the finished mp3 once; timing remembers the tempo already applied, so a
# change of tempo re-times from the current file instead of compounding.
for lid, l in lines.items():
    path = os.path.join(OUT, lid + ".mp3")
    if not os.path.exists(path) or lid not in timing:
        continue
    v = voices[l["who"]]
    v = v.get(LANG, v) if isinstance(v, dict) and LANG in v else v
    want = float(l.get("tempo") or v.get("tempo") or 1)
    have = float(timing[lid].get("tempo", 1))
    if abs(want - have) < 1e-3:
        continue
    tmp = path[:-4] + ".tempo.mp3"
    subprocess.run([FFMPEG, "-y", "-loglevel", "error", "-i", path, "-af", f"atempo={want / have:.4f}", "-ar", "48000", "-b:a", "192k", tmp], check=True)
    os.replace(tmp, path)
    lead, speech, total = measure(path)
    timing[lid] = {"lead": lead, "speech": speech, "total": total, "tempo": want}
    print(lid, f"tempo {want} -> speech {speech}")

open(timing_path, "w", encoding="utf-8").write(
    "// written by promo/_reel/voice.py — do not edit; the page times its beats from it\nwindow.TIMING = "
    + json.dumps(timing, ensure_ascii=False, indent=1) + ";\n")
print("timing ->", timing_path)
sys.stdout.flush()
os._exit(0)   # a timed-out TTS thread must not keep the process alive
