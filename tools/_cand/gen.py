"""단어 음성 후보 만들기 (임시). 실행: python tools/_cand/gen.py  → tools/_cand/out/<번호><후보>.mp3
words.tsv: 번호후보 \t 읽기(파일 키) \t 엔진에 넣을 글자"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import make_audio as m
os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
for line in open(os.path.join(HERE, "words.tsv"), encoding="utf-8"):
    if not line.strip():
        continue
    cid, key, say = line.rstrip("\n").split("\t")
    dst = os.path.join(HERE, "out", cid + ".mp3")
    if os.path.exists(dst):
        continue
    src = dst + ".raw.mp3"
    try:
        m.synth(say, src)
        dur, ss, se = m.analyse(src)
        a0, a1 = max(0.0, ss - m.LEAD), min(dur, se + m.TAIL)
        if a1 - a0 < 0.35:
            a0, a1 = 0.0, dur
        m.encode(src, dst, a0, a1)
        os.remove(src)
        print("ok", cid, say)
    except BaseException as e:
        print("FAIL", cid, say, e)
