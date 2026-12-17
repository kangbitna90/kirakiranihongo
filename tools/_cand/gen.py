# 가나 예시 단어 음성 후보: 번호_a(그대로) _b(다른 표기) _c(그대로+。, 느리게) 를 out/ 에 만든다. 실행: PYTHONUTF8=1 python tools/_cand/gen.py
import asyncio, os, edge_tts
D = os.path.dirname(os.path.abspath(__file__)); O = os.path.join(D, 'out'); os.makedirs(O, exist_ok=True)
async def one(text, path, rate):
    if os.path.exists(path) and os.path.getsize(path) > 500: return
    for t in range(4):
        try:
            await edge_tts.Communicate(text, 'ja-JP-NanamiNeural', rate=rate).save(path); return
        except Exception as e:
            print('retry', path, e); await asyncio.sleep(2 + 2 * t)
async def main():
    for line in open(os.path.join(D, 'words.tsv'), encoding='utf-8'):
        f = line.rstrip('\n').split('\t')
        if len(f) < 5: continue
        n, _, a, b, c = f
        await one(a, os.path.join(O, n + '_a.mp3'), '-10%')
        await one(b, os.path.join(O, n + '_b.mp3'), '-10%')
        await one(c, os.path.join(O, n + '_c.mp3'), '-25%')
    print('done', len(os.listdir(O)))
asyncio.run(main())
