"""Fabrique les voix manquantes du vocabulaire (Kokoro), puis voices/index.json.
Usage : python3 scripts/voices.py kokoro.onnx voices.bin [part/total]"""
import hashlib, json, os, subprocess, sys
import numpy as np, soundfile as sf
key = lambda t: hashlib.sha1(t.strip().encode()).hexdigest()[:12]
spoken = lambda en: en.split(" (")[0].split(" / ")[0].strip()
todo = sorted({spoken(w["en"]) for d in json.load(open("data/vocab.json")).values() for w in d["words"]})
todo = [t for t in todo if not os.path.exists(f"voices/v_{key(t)}.mp3")]
i, n = map(int, (sys.argv[3] if len(sys.argv) > 3 else "0/1").split("/"))
if todo[i::n]:
    from kokoro_onnx import Kokoro
    k = Kokoro(sys.argv[1], sys.argv[2])
    for t in todo[i::n]:
        a, sr = k.create(t, voice="bf_emma", speed=0.95, lang="en-gb")
        pad = np.zeros(int(sr * 0.12), dtype=np.float32); wav = f"/tmp/voice{i}.wav"
        sf.write(wav, np.concatenate([pad, a.astype(np.float32), pad]), sr)
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", wav, "-ac", "1", "-ar", "24000", "-b:a", "48k", f"voices/v_{key(t)}.mp3"], check=True)
json.dump(sorted(f[2:-4] for f in os.listdir("voices") if f.startswith("v_")), open("voices/index.json", "w"))
print("voix faites :", len(todo[i::n]))
