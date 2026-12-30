# 2차 후보: 앞뒤에 말을 붙여 읽게 한 뒤 단어만 잘라 쓴다. 실행: PYTHONUTF8=1 python tools/_cand/gen2.py
import asyncio, os
import edge_tts
D = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(D, 'out2'); os.makedirs(O, exist_ok=True)
W = [('08', '竜', 'りゅう', 'リュウ', '龍'), ('12', '肥沃', 'ひよく', 'ヒヨク', '肥沃'), ('13', '言及', 'げんきゅう', 'ゲンキュウ', '言及')]
async def main():
    for n, kanji, kana, kata, alt in W:
        jobs = [('e', f'えーと、{kanji}。', '-20%'), ('f', f'これは、{kanji}、です。', '-20%'), ('g', f'えーと、{kana}。', '-20%'), ('h', f'これは、{kana}、です。', '-25%'),
                ('i', f'次は、{kata}。', '-20%'), ('j', f'{alt}。', '-10%'), ('k', f'えーと、{kanji}。', '-30%'), ('l', f'単語、{kanji}。', '-15%')]
        for tag, text, rate in jobs:
            p = os.path.join(O, f'{n}{tag}.mp3')
            for t in range(4):
                try:
                    await edge_tts.Communicate(text, 'ja-JP-NanamiNeural', rate=rate).save(p)
                    if os.path.getsize(p) > 1000: break
                except Exception as e:
                    print('retry', n, tag, e); await asyncio.sleep(2)
            print(n, tag, text, rate, os.path.getsize(p) if os.path.exists(p) else 'FAIL')
asyncio.run(main())
