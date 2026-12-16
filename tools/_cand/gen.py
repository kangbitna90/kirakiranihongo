"""다른 목소리로 단어 음성 후보 만들기 (임시). 실행: PYTHONUTF8=1 python tools/_cand/gen.py
→ tools/_cand/out/v<단어번호>_<목소리>_<입력번호>.mp3, tools/_cand/out/list.tsv"""
import asyncio, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import make_audio as m
import edge_tts
WORDS = [("いおう", ["硫黄", "いおう"]), ("うもう", ["羽毛", "うもう"]), ("ど", ["ど", "ド"]),
         ("におう", ["匂う", "におう"]), ("らん", ["欄", "らん"]), ("けっしゅつ", ["傑出", "けっしゅつ"])]
OUT = os.path.join(HERE, "out")
os.makedirs(OUT, exist_ok=True)
voices = [v["ShortName"] for v in asyncio.run(edge_tts.list_voices())
          if v["ShortName"].startswith("ja-JP") and v["ShortName"] != m.VOICE]
print("voices:", voices)
rows = []
for wi, (key, says) in enumerate(WORDS, 1):
    for v in voices:
        short = v.replace("ja-JP-", "").replace("Neural", "")
        for si, say in enumerate(says, 1):
            cid = "v%d_%s_%d" % (wi, short, si)
            dst = os.path.join(OUT, cid + ".mp3")
            rows.append("%s\t%s\t%s\t%s" % (cid, key, v, say))
            if os.path.exists(dst):
                continue
            src = dst + ".raw.mp3"
            try:
                asyncio.run(edge_tts.Communicate(say, v, rate="-10%").save(src))
                dur, ss, se = m.analyse(src)
                a0, a1 = max(0.0, ss - 0.15), min(dur, se + m.TAIL)
                if a1 - a0 < 0.35:
                    a0, a1 = 0.0, dur
                m.encode(src, dst, a0, a1)
                os.remove(src)
                print("ok", cid, say)
            except BaseException as e:
                print("FAIL", cid, say, e)
open(os.path.join(OUT, "list.tsv"), "w", encoding="utf-8").write("\n".join(rows) + "\n")
