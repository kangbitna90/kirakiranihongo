# は·と 추가 후보. 실행: PYTHONUTF8=1 python tools/_cand/gen4.py
import asyncio, os
import edge_tts
D = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(D, 'out4'); os.makedirs(O, exist_ok=True)
J = {'07': [('e', '次は、歯。', '-20%'), ('f', '単語、葉。', '-15%'), ('g', 'これは、歯、です。', '-20%'), ('h', '次は、ハ。', '-30%'), ('i', '単語、歯。', '-25%'), ('j', 'えーと、葉。', '-20%'), ('k', '答えは、歯。', '-20%'), ('l', '次は、刃。', '-20%')],
     '08': [('e', '次は、戸。', '-20%'), ('f', '単語、戸。', '-15%'), ('g', 'これは、戸、です。', '-20%'), ('h', '次は、ト。', '-30%'), ('i', '単語、ト。', '-25%'), ('j', 'えーと、戸。', '-20%'), ('k', '答えは、戸。', '-20%'), ('l', '単語、と。', '-30%')]}
async def main():
    for n, jobs in J.items():
        for tag, text, rate in jobs:
            p = os.path.join(O, f'{n}{tag}.mp3')
            for t in range(4):
                try:
                    await edge_tts.Communicate(text, 'ja-JP-NanamiNeural', rate=rate).save(p)
                    if os.path.getsize(p) > 1000: break
                except Exception as e:
                    print('retry', n, tag, e); await asyncio.sleep(2)
            print(n, tag, text, os.path.getsize(p) if os.path.exists(p) else 'FAIL')
asyncio.run(main())
