"""여자 목소리(Nanami) 단어 음성 후보 (임시). 실행: PYTHONUTF8=1 python tools/_cand/gen.py
'3' 방식은 「X、X、X。」를 읽힌 뒤 가운데 것만 잘라 낸다(낱말만 넣을 때보다 또렷하게 읽힘)."""
import asyncio, os, re, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import make_audio as m
import edge_tts
OUT = os.path.join(HERE, "out")
os.makedirs(OUT, exist_ok=True)
ROWS = [  # 번호, 방식(1 한 번 / 3 세 번 읽혀 가운데), 넣을 글자, 속도
 ("f1a", 3, "硫黄", "-10%"), ("f1b", 3, "いおう", "-10%"), ("f1c", 1, "イオー", "-10%"), ("f1d", 1, "硫黄", "+0%"),
 ("f2a", 3, "羽毛", "-10%"), ("f2b", 3, "うもう", "-10%"), ("f2c", 1, "ウモー", "-10%"), ("f2d", 1, "羽毛", "+0%"),
 ("f3a", 3, "ど", "-10%"), ("f3b", 3, "ド", "-10%"), ("f3c", 3, "度", "-10%"), ("f3d", 1, "ど", "+0%"),
 ("f4a", 3, "匂う", "-10%"), ("f4b", 3, "におう", "-10%"), ("f4c", 1, "ニオー", "-10%"), ("f4d", 1, "匂う", "+0%"),
 ("f6a", 3, "傑出", "-10%"), ("f6b", 3, "けっしゅつ", "-10%"), ("f6c", 1, "ケッシュツ", "-10%"), ("f6d", 1, "傑出", "+0%"),
]
def segments(src):
    r = subprocess.run(["ffmpeg", "-i", src, "-af", "silencedetect=noise=-45dB:d=0.12", "-f", "null", "-"],
                       capture_output=True, text=True, encoding="utf-8", errors="replace")
    err = r.stderr
    mm = re.search(r"Duration: (\d+):(\d+):([\d.]+)", err)
    dur = int(mm.group(1)) * 3600 + int(mm.group(2)) * 60 + float(mm.group(3))
    st = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", err)]
    en = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", err)]
    cuts, pos = [], 0.0
    for i, s in enumerate(st):
        if s > pos + 0.05:
            cuts.append((pos, s))
        pos = en[i] if i < len(en) else dur
    if pos < dur - 0.05:
        cuts.append((pos, dur))
    return dur, cuts
for cid, mode, say, rate in ROWS:
    dst = os.path.join(OUT, cid + ".mp3")
    if os.path.exists(dst):
        continue
    src = dst + ".raw.mp3"
    try:
        text = say if mode == 1 else "%s、%s、%s。" % (say, say, say)
        asyncio.run(edge_tts.Communicate(text, m.VOICE, rate=rate).save(src))
        dur, cuts = segments(src)
        if mode == 1:
            a0, a1 = cuts[0][0], cuts[-1][1]
        else:
            if len(cuts) != 3:
                raise RuntimeError("segments=%d" % len(cuts))
            a0, a1 = cuts[1]
        m.encode(src, dst, max(0.0, a0 - 0.12), min(dur, a1 + 0.2))
        os.remove(src)
        print("ok", cid, say, "%.2f~%.2f" % (a0, a1))
    except BaseException as e:
        print("FAIL", cid, say, e)
