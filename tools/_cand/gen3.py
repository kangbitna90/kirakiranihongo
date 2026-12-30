# 가나 한 글자로 읽는 단어의 음성 후보. 실행: PYTHONUTF8=1 python tools/_cand/gen3.py
import asyncio, os
import edge_tts
D = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(D, 'out3'); os.makedirs(O, exist_ok=True)
async def main():
    for line in open(os.path.join(D, 'kana1.tsv'), encoding='utf-8'):
        n, kana, kata = line.rstrip('\n').split('\t')
        for tag, text, rate in (('a', f'次は、{kata}。', '-20%'), ('b', f'これは、{kana}、です。', '-20%'), ('c', f'単語、{kana}。', '-15%'), ('d', f'次は、{kana}。', '-25%')):
            p = os.path.join(O, f'{n}{tag}.mp3')
            for t in range(4):
                try:
                    await edge_tts.Communicate(text, 'ja-JP-NanamiNeural', rate=rate).save(p)
                    if os.path.getsize(p) > 1000: break
                except Exception as e:
                    print('retry', n, tag, e); await asyncio.sleep(2)
            print(n, tag, text, os.path.getsize(p) if os.path.exists(p) else 'FAIL')
asyncio.run(main())
