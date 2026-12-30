# 단어 음성 후보 만들기 (edge-tts, ja-JP-NanamiNeural). 실행: PYTHONUTF8=1 python tools/_cand/gen.py
import asyncio, os, sys
import edge_tts
D = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(D, 'out'); os.makedirs(O, exist_ok=True)
async def main():
    for line in open(os.path.join(D, 'words.tsv'), encoding='utf-8'):
        n, kanji, kana, kata = line.rstrip('\n').split('\t')
        for tag, text, rate in (('a', kanji, '-20%'), ('b', kana + '。', '-20%'), ('c', kata, '-25%'), ('d', kanji + '。', '-30%')):
            p = os.path.join(O, f'{n}{tag}.mp3')
            for t in range(4):
                try:
                    await edge_tts.Communicate(text, 'ja-JP-NanamiNeural', rate=rate).save(p)
                    if os.path.getsize(p) > 1000: break
                except Exception as e:
                    print('retry', n, tag, e); await asyncio.sleep(2)
            print(n, tag, text, rate, os.path.getsize(p) if os.path.exists(p) else 'FAIL')
asyncio.run(main())
