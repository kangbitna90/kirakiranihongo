"""음성 후보 만들기 (임시). 실행: PYTHONUTF8=1 python tools/_cand/gen.py → tools/_cand/out/<번호>.mp3
words.tsv: 번호 \t 파일 키 \t 엔진에 넣을 글자 \t 속도"""
import asyncio, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import make_audio as m
import edge_tts
os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
for line in open(os.path.join(HERE, "words.tsv"), encoding="utf-8"):
    if not line.strip():
        continue
    cid, key, say, rate = line.rstrip("\n").split("\t")
    dst = os.path.join(HERE, "out", cid + ".mp3")
    if os.path.exists(dst):
        continue
    src = dst + ".raw.mp3"
    try:
        asyncio.run(edge_tts.Communicate(say, m.VOICE, rate=rate).save(src))
        dur, ss, se = m.analyse(src)
        a0, a1 = max(0.0, ss - 0.15), min(dur, se + m.TAIL)
        if a1 - a0 < 0.35:
            a0, a1 = 0.0, dur
        m.encode(src, dst, a0, a1)
        os.remove(src)
        print("ok", cid, say, rate)
    except BaseException as e:
        print("FAIL", cid, say, e)
